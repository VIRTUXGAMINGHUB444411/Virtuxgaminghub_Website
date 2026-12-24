import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { journeyObjects } from "../hub/journeyModels";
import { between, smooth, type Timeline } from "./timeline";
import { makeTickets } from "./tickets";
import { createCity } from "./city";
import { loadController } from "./controller";
import { buildShield } from "@virtux/shared/lib/shield3d";

function labelTexture(label: string, fg: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = fg;
  ctx.font = "600 128px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label,128,137,184);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

function fragments() {
  const glass = new T.Group();
  for (let i=0; i<30; i++) {
    const h = .05 + .05*Math.sin(i*4);
    const shape = new T.Shape();
    shape.moveTo(-.13,-.042); shape.lineTo(.075,-h); shape.lineTo(.142,.081); shape.lineTo(-.012,h*.73);
    shape.closePath();
    const geo = new T.ExtrudeGeometry(shape,{depth:.001,bevelThickness:.002,bevelSize:.0017,bevelSegments:1});
    const faces = new T.MeshPhongMaterial({color:0xffb7b0, specular:0xffded8, transparent:true, opacity:.18, depthWrite:false});
    const edges = new T.MeshBasicMaterial({color:0xffb3a3,transparent:true, opacity:.64,depthWrite:false});
    glass.add(new T.Mesh(geo,[faces,edges]));
  }
  return glass;
}
function tunnel() {
  const root = new T.Group();
  for (let i=0;i<22;i++) {
    const loop = new T.Group();
    for (let side=0;side<3;side++) {
      const mat = new T.MeshStandardMaterial({ color:0x5e080d,roughness:.26,metalness:.72,emissive:0xf5160b });
      const rail = new T.Mesh(new T.TorusGeometry(1,.106,14,48,1.79),mat);
      rail.rotation.z = side*Math.PI*2/3;
      loop.add(rail);
    }
    root.add(loop);
  }
  return root;
}
const palette = [
  [0, .009,.005,.009, .12,.009,.012],
  [5, .052,.006,.013, .98,.13,.08],
  [15, .12,.009,.011, 1,.26,.135],
  [22, .043,.003,.007, .72,.013,.006],
  [32, .012,.009,.013, .57,.045,.025],
  [43, .079,.017,.011, .65,.118,.052],
  [54, .016,.009,.011, .64,.081,.012],
  [61, .012,.006,.004, .51,.056,.006],
  [72, .014,.005,.009, .22,.008,.013],
  [80, .003,.002,.003, .063,.003,.003],
  [93, .10,.025,.02, .69,.16,.083],
  [100, .022,.01,.012, .34,.041,.015],
];
export function createStory(scene: T.Scene, container: HTMLElement, renderer: T.WebGLRenderer, view: T.Camera) {
  const root = new T.Group();
  scene.add(root);
  root.add(new T.HemisphereLight(0xffeee9,0x801311,1.88));
  const key = new T.DirectionalLight(0xffefe7,3.28), back = new T.DirectionalLight(0xff2c1a,6);
  key.position.set(-4,5,3); back.position.set(4,3,-4);
  root.add(key,back);
  const objects = journeyObjects().map(({art})=> {root.add(art);return art;});
  // Fetched while the opening plays; it is compiled before the scroll reaches it.
  const pad = new T.Group();
  pad.visible = false;
  root.add(pad);
  let controller: Awaited<ReturnType<typeof loadController>> | undefined;
  let disposed = false;
  loadController(renderer).then(loaded => {
    if (disposed) { loaded.dispose(); return; }
    controller = loaded;
    pad.add(loaded.object);
    pad.visible = true;
    renderer.compile(scene,view);
  }).catch(error => console.error("Unable to load the controller",error));
  const discs = new T.Group();
  const textures: T.Texture[] = [];
  const buttons = ["×","V","○","R2","△","□","X","A","B","Y","L1","V"];
  const discGeo = new T.CylinderGeometry(.063,.063,.013,48);
  discGeo.rotateX(Math.PI/2);
  const chip = new T.MeshStandardMaterial({ color:0xfde7da,roughness:.27,metalness:.24 });
  const stamp = new T.PlaneGeometry(.112,.112);
  // Wherever a "V" would float by, the VIRTUX shield turns instead.
  const spinners: T.Object3D[] = [];
  const shieldModel = buildShield(.45);
  const emblem = (size: number) => {
    const holder = new T.Group(), spin = shieldModel.clone();
    spin.scale.setScalar(size);
    spinners.push(spin);
    holder.add(spin);
    return holder;
  };
  for (const [i,symbol] of buttons.entries()) {
    if (symbol === "V") { discs.add(emblem(.078)); continue; }
    const disc = new T.Mesh(discGeo,chip);
    const texture = labelTexture(symbol,i%2 ? "#d51109" : "#210c13");
    textures.push(texture);
    const sign = new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false});
    for(const side of [-1,1]) {
      const face = new T.Mesh(stamp,sign);
      face.rotation.y = side === 1 ? 0 : Math.PI; face.position.z = .007*side;
      disc.add(face);
    }
    discs.add(disc);
  }
  const shards = fragments(), portal = tunnel();
  root.add(discs,shards,portal);
  const tickets = makeTickets(); root.add(tickets.root);
  const extras = new T.Group();
  const keycap = new RoundedBoxGeometry(.112,.112,.062,3,.013);
  const body = new T.MeshStandardMaterial({color:0x170e10,roughness:.28});
  const ruby = new T.MeshStandardMaterial({color:0xfb190c,roughness:.32});
  for (const [i,symbol] of Array.from("WASD1234ZXCV").entries()) {
    if (symbol === "V") { extras.add(emblem(.07)); continue; }
    const node = new T.Mesh(keycap,i%4 === 0 ? ruby : body);
    const texture = labelTexture(symbol,"#fff6ea");
    textures.push(texture);
    const face = new T.Mesh(stamp,new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));
    face.position.z = .032;
    node.add(face); extras.add(node);
  }
  root.add(extras);
  const beans = new T.Group();
  const bean = new T.SphereGeometry(.025,16,12), beanMat = new T.MeshStandardMaterial({color:0x421611,roughness:.33});
  for (let i=0;i<42;i++){
    const pair=new T.Group();
    for(const side of [-1,1]){
      const lobe=new T.Mesh(bean,beanMat);
      lobe.scale.set(.5,1.29,.68); lobe.position.x=side*.011;
      lobe.rotation.y=.4*side;pair.add(lobe);
    }
    beans.add(pair);
  }
  root.add(beans);
  const dustGeometry = new T.BufferGeometry();
  const dust = new Float32Array(520*3);
  for(let i=0;i<dust.length;i++) dust[i] = Math.sin(i*833.11+Math.sin(i)*3.4)*1.53;
  dustGeometry.setAttribute("position", new T.BufferAttribute(dust,3));
  const embers = new T.Points(dustGeometry, new T.PointsMaterial({size:1.8, color:0xff7c58, transparent:true, opacity:.71, depthWrite:false}));
  root.add(embers);
  let city: ReturnType<typeof createCity> | undefined;
  function update(state: Timeline, t: number, sky: T.Vector3, glow: T.Vector3) {
    const p = state.progress;
    const aspect = state.width/state.height;
    const scale = Math.min(1,aspect*1.18);
    const mouse = state.calm ? 0 : state.pointer.x-.5;
    let idx = 1;
    while (p > palette[idx][0] && idx < palette.length-1) idx++;
    const start = palette[idx-1], end = palette[idx];
    const blend = smooth(start[0],end[0],p);
    const tone = (i: number) => T.MathUtils.lerp(start[i],end[i],blend);
    sky.set(tone(1),tone(2),tone(3));
    glow.set(tone(4),tone(5),tone(6));
    embers.visible = p>1 && p<96;
    embers.rotation.set(t*.015+p*.06,p*.11+t*.02, t*.012);
    embers.material.opacity = between(p,3,90,4)*.55;
    const rush = Math.tanh(state.speed/26);
    const orbit = (group:T.Group, amount:number, phase:number, behind = 0) => {
      group.visible = amount>.001;
      if (!group.visible) return;
      group.rotation.z = rush*.22;
      group.children.forEach((part,i)=>{
        const theta = i*2.4 + phase*.13 + t*.09;
        const depth = Math.sin(theta*.91 + i + phase*.32);
        const r = (.26+behind*.3+.071*(i%5)) * (1.42 - .42*amount);
        part.position.set(Math.cos(theta)*r*scale+mouse*.04, Math.sin(theta)*r+.08*Math.sin(t*.4+i),depth*.52*(1-behind*.6)-behind);
        part.scale.setScalar(amount * (.92+depth*.48) * scale);
        part.rotation.set(.8*Math.sin(theta)+i*.25+rush*.9,theta,Math.cos(i*.7+t*.31));
      });
    };
    orbit(discs,between(p,4,14,4),p);
    orbit(extras,between(p,26,35,4),p,1);
    orbit(beans,between(p,45,57,4),p);
    spinners.forEach((spin,i)=>{ spin.rotation.set(Math.sin(t*.8+i)*.12, t*1.6+i, 0); });
    // The controller waits for the first hand to leave, then makes room for the second.
    const padShow = smooth(23.4,27,p) * (1-smooth(36,39,p));
    pad.visible = padShow>.001;
    if (pad.visible) {
      const offset = (p-30)/8, share = smooth(28.5,32,p), wide = smooth(1.15,1.6,aspect);
      const fit = Math.min(1,aspect*.92);
      pad.position.set(share*(wide*.17+(1-wide)*smooth(.8,1.1,aspect)*.12)+mouse*.03,
        -.02+share*(1-wide)*(.17-.13*smooth(.8,1.1,aspect))+Math.sin(t*.95)*.015,0);
      pad.scale.setScalar(.168*fit*padShow*(1-share*(.1+.12*(1-wide))));
      pad.rotation.set(-.3+Math.sin(t*.86)*.05+offset*.12+rush*.2,
        mouse*.5+offset*.42+.12*Math.sin(t*.51),-.07+offset*.1);
    }
    for (let i=0;i<objects.length;i++){
      const obj = objects[i], center=50+20*i, offset = (p-center)/10;
      const show = between(p,center-5,center+5,5);
      obj.visible = show>.001;
      if (!obj.visible) continue;
      obj.position.set(scale*(.061*Math.sin(p*.34) + .22*offset),.015+Math.sin(t*.95+i)*.023,0);
      obj.scale.setScalar(scale*[.20,.206][i]*show*(1+.09*Math.cos(offset*5)));
      obj.rotation.set([.52,-.16][i]+Math.sin(t*.86)*.09+offset*.35,
        mouse*.52+offset*[1.43,5.85][i]+.29*Math.sin(t*.51),offset*.67-.19);
    }
    tickets.update(state,t);
    // Panes gather before the beat, tighten, then fly apart with the scroll.
    const gather = smooth(14.5,19.5,p), scatter = smooth(20,26.5,p);
    const glass = gather*(1-smooth(22.5,26.5,p));
    shards.visible = glass>.001;
    if (shards.visible) {
      shards.children.forEach((pane,i)=>{
        const angle=i*2.4 + Math.sin(t*.28+i)*.14 + scatter*.5;
        const radius=(.12+.063*(i%8)) * (1+(1-gather)*1.4-state.charge*.3+scatter*(2.6+i%4*.5));
        pane.position.set(Math.cos(angle)*radius*Math.max(1,aspect*.75),Math.sin(angle)*radius-scatter*scatter*.25,.33+.021*i);
        pane.rotation.set(i*.47+(1-gather)*2+scatter*(3+i%3),t*.24+i+scatter*2,angle*.71+scatter*(1.5+i%2));
        pane.scale.setScalar(glass*(.74+i%3*.32));
      });
    }
    portal.visible=p>72 && p<94;
    if(portal.visible) {
      portal.children.forEach((loop,i)=>{
        const travel = (i/22 + (p-72)*.073 + t*.025)%1;
        const r = Math.pow(travel,3) * 1.28;
        loop.position.set(Math.sin(travel*7+p*.24)*r*.18, Math.cos(travel*6+p*.38)*r*.24, travel*2);
        loop.scale.setScalar(r * between(p,77,89,5));
        loop.rotation.set(.21*Math.sin(travel*4),.28*Math.cos(travel*3), travel*3.14 + t*.21);
        const pulse = Math.pow(Math.max(0,Math.cos(travel*15.7 - t*2.7)),8);
        for(const rail of loop.children) ((rail as T.Mesh).material as T.MeshStandardMaterial).emissiveIntensity = .055+1.1*pulse;
      });
    }
    if (p>88 && !city) { city = createCity(container); root.add(city.root); }
    city?.update(state,t);
  }
  function dispose() {
    disposed = true;
    controller?.dispose();
    const materials = new Set<T.Material>(), geometries = new Set<T.BufferGeometry>();
    root.traverse(obj => {
      if (obj instanceof T.Mesh || obj instanceof T.Points || obj instanceof T.Line) {
        geometries.add(obj.geometry);
        [obj.material].flat().forEach(m=>materials.add(m));
      }
    });
    materials.forEach(m=>{ (m as T.MeshStandardMaterial).map?.dispose(); m.dispose(); });
    geometries.forEach(g=>g.dispose());
    textures.forEach(t=>t.dispose());
    tickets.dispose();
    scene.remove(root);
  }
  return { root, update, dispose };
}
