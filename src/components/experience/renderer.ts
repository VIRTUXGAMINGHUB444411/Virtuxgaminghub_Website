import * as T from "three";
import { createHand } from "./hand";
import { fragment, vertex } from "./composite";
import { smooth, type Timeline } from "./timeline";
import { createStory } from "./story";

export async function createRenderer(canvas: HTMLCanvasElement, state: Timeline, signal: AbortSignal) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: false, antialias: false, powerPreference: "high-performance" });
  renderer.setClearColor(0,0);
  const [hand,ice] = await Promise.all([
    createHand().catch(() => null),
    new T.TextureLoader().loadAsync("/arena/frost.webp").catch(() => new T.DataTexture(new Uint8Array([99,99,99,255]),1,1))
  ]);
  if (signal.aborted) {
    renderer.dispose(); hand?.dispose(); ice.dispose(); return;
  }
  ice.needsUpdate = true;
  const world = new T.Scene();
  if (hand) world.add(hand.object);
  const view = new T.OrthographicCamera(-1,1,.5,-.5,.01,45);
  view.position.z = 8;
  const target = new T.WebGLRenderTarget(1,1, { depthBuffer: true, samples: renderer.capabilities.isWebGL2 ? 2 : 0 });
  const sheet = new T.Scene();
  const mask = document.createElement("canvas");
  const ctx = mask.getContext("2d")!;
  const trail = new T.CanvasTexture(mask);
  trail.generateMipmaps = false;
  trail.minFilter = T.LinearFilter;
  const uniforms = {
    uWorld: { value: target.texture }, uIce: { value: ice }, uTrail: { value: trail },
    uTime: { value: 0 }, uAspect: { value: 1 }, uMelt: { value: 0 },
    uCenter: { value: new T.Vector2(.5,.5) }, uProgress: { value: 0 },
    uSky: { value: new T.Vector3() }, uGlow: { value: new T.Vector3() },
    uHold: { value: 0 }, uBurst: { value: 0 },
  };
  const post = new T.ShaderMaterial({ uniforms, vertexShader:vertex, fragmentShader:fragment, depthTest:false, depthWrite:false });
  const quad = new T.Mesh(new T.PlaneGeometry(2,2),post);
  quad.frustumCulled = false;
  sheet.add(quad);
  let story: ReturnType<typeof createStory> | undefined;
  let lastCount = -1, w = 0, h = 0, pointerX = .5, pointerY = .5, last = 0;
  let quality = Math.min(devicePixelRatio,1.75), slow = 0;
  function updateTrail() {
    const count = state.strokes.reduce((total,stroke) => total + stroke.length,0);
    if (count === lastCount) return;
    lastCount = count;
    ctx.clearRect(0,0,mask.width,mask.height);
    const radius = Math.min(mask.width*.13,mask.height*.082);
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.strokeStyle = "white";
    for (const stroke of state.strokes) {
      ctx.beginPath();
      stroke.forEach((q,i) => {
        const x = q.x*mask.width, y = q.y*mask.height;
        if (!i) { ctx.moveTo(x,y); ctx.lineTo(x+.1,y); }
        else ctx.lineTo(x,y);
      });
      for (let i=1; i<=12; i++) {
        ctx.globalAlpha = 1 / (13-i);
        ctx.lineWidth = radius * (1.97-i*.124);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    trail.needsUpdate = true;
  }
  function resize() {
    w = state.width; h = state.height;
    const aspect = w/h;
    const scale = Math.min(quality, Math.sqrt(2800000/(w*h)));
    const width = Math.max(1,Math.round(w*scale)), height = Math.max(1,Math.round(h*scale));
    renderer.setSize(width,height,false);
    target.setSize(width,height);
    uniforms.uAspect.value = aspect;
    view.left = -aspect/2; view.right = aspect/2;
    view.updateProjectionMatrix();
    mask.height = 480;
    mask.width = Math.ceil(mask.height * aspect);
    lastCount = -1;
  }
  const draw = (now: number) => {
    if (!state.width || !state.height) return;
    const elapsed = now - last;
    if (elapsed > 34 && elapsed < 180 && !state.calm) slow++; else slow = Math.max(0,slow-1);
    if (slow > 32 && quality > .85) { quality = Math.max(.85,quality*.8); slow = 0; w = 0; }
    if (state.width !== w || state.height !== h) resize();
    const aspect = w/h;
    const nowSec = state.calm ? .08 : now/1000;
    const lag = state.calm ? 1 : 1-Math.exp(-elapsed/59);
    pointerX += (state.pointer.x-pointerX)*lag;
    pointerY += (state.pointer.y-pointerY)*lag;
    last = now;
    const p = state.progress;
    uniforms.uTime.value = nowSec;
    uniforms.uMelt.value = state.melt;
    uniforms.uProgress.value = p;
    uniforms.uHold.value = state.hold;
    uniforms.uBurst.value = state.burst;
    uniforms.uCenter.value.set(state.center.x,1-state.center.y);
    if (state.melt < 1) {
      updateTrail();
      if (story) story.root.visible = false;
      if (hand) {
        const size = Math.min(1,aspect * 1.55);
        const m = smooth(.04,.82,state.melt);
        hand.object.visible = true;
        hand.pose(1-m,0);
        hand.object.scale.set(4.11,3.79,3.8).multiplyScalar(size * (1-.69*m));
        hand.object.rotation.set(.58-m*.44 + (.5-pointerY)*.19, -.12 + (pointerX-.5)*.44, -.06-(pointerX-.5)*.83 + Math.sin(nowSec*1.2)*.018);
        hand.pointAt((pointerX-.5)*aspect - .022*size, .5-pointerY + .003*Math.sin(nowSec*1.8) - m*.52);
      }
    } else {
      story ??= createStory(world,canvas.parentElement!);
      story.root.visible = true;
      story.update(state,nowSec,uniforms.uSky.value,uniforms.uGlow.value);
      if (hand) {
        const show = smooth(1.4,4,p) * (1-smooth(19.8,24,p));
        hand.object.visible = show > 0;
        if (show > 0) {
          const reach = smooth(4,16,p);
          const size = Math.min(1,aspect*1.32);
          hand.pose(0,.34 + .22*Math.sin(nowSec*.8) + reach*.43);
          hand.object.rotation.set(.43 + Math.sin(p*.4)*.22, -.45 + .78*reach, -.52 - reach*.95 + .06*Math.cos(nowSec));
          hand.object.scale.setScalar(size*(5.45-reach*1.56)*show);
          hand.object.position.set(size*(.075 - reach*.15)+(pointerX-.5)*.075, -.05+Math.cos(p*.39)*.05-.21*(1-show),0);
        }
      }
    }
    renderer.setRenderTarget(target);
    renderer.render(world,view);
    renderer.setRenderTarget(null);
    renderer.render(sheet,view);
  };
  signal.addEventListener("abort", () => {
    hand?.dispose();
    story?.dispose();
    target.dispose(); trail.dispose(); ice.dispose(); post.dispose(); quad.geometry.dispose();
    renderer.dispose();
  },{once:true});
  return draw;
}
