import * as T from "three";
import { createHand } from "@virtux/shared/lib/hand";
import { fragment, vertex } from "./composite";
import { smooth, type Timeline } from "./timeline";
import { createStory } from "./story";
import { gesture } from "./gestures";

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
    uCharge: { value: 0 }, uBurst: { value: 0 }, uSpeed: { value: 0 },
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
    uniforms.uCharge.value = state.charge;
    uniforms.uSpeed.value = Math.tanh(state.speed/26);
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
      story ??= createStory(world,canvas.parentElement!,renderer,view);
      story.root.visible = true;
      story.update(state,nowSec,uniforms.uSky.value,uniforms.uGlow.value);
      if (hand) {
        const pose = gesture(p);
        hand.object.visible = pose.visible;
        if (pose.visible) {
          const size = Math.min(1,aspect*1.32);
          // On tall screens the supporting gestures sit under the centrepiece.
          const below = p > 27 ? Math.min(.16,Math.max(0,1.45-aspect)*.36) * (p > 44.5 && p < 60 ? .4 : 1) : 0;
          const drag = Math.tanh(state.speed/26);
          // Idle breathing, plus the wrist and fingers trailing the scroll.
          hand.shape(pose.curl.map((curl,i) => curl + .035*Math.sin(nowSec*1.1+i*.75) + Math.abs(drag)*.12*(1-curl)),
            pose.spread, pose.thumb + .03*Math.sin(nowSec*.9));
          hand.object.rotation.set(pose.turn[0] + drag*.2 + (.5-pointerY)*.16,
            pose.turn[1] + (pointerX-.5)*.3, pose.turn[2] + drag*.1 + .03*Math.cos(nowSec*.8));
          hand.object.scale.setScalar(size*pose.size);
          hand.object.position.set(pose.at[0]*Math.min(1.15,aspect/1.6) + (pointerX-.5)*.05,
            pose.at[1]*(.6+.4*size) - below - drag*.05 + .012*Math.sin(nowSec*1.1),0);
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
