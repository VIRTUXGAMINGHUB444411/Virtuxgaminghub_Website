import * as T from "three";
import { smooth, type Timeline } from "./timeline";

// All windows, towers and street markings share one instanced draw call.
export function createCity(container: HTMLElement) {
  const root = new T.Group();
  const blocks = new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.45,metalness:.31}),13000);
  root.add(blocks);
  let index = 0;
  const temp = new T.Object3D(), color = new T.Color();
  function block(x:number,y:number,z:number,w:number,h:number,d:number,tint:number) {
    temp.position.set(x,y,z);
    temp.scale.set(w,h,d); temp.updateMatrix();
    blocks.setMatrixAt(index,temp.matrix); blocks.setColorAt(index++,color.setHex(tint));
  }
  const dark = 0x211d22, ink = 0x100f12, stone = 0x665858, red = 0xff2316, light = 0xffdac0;
  block(0,-.08,0,36,.12,36,ink);
  let seed = 8086;
  const random = () => {seed = seed * 16807 % 2147483647; return seed/2147483647;};
  for(let i=-7;i<=7;i++) {
    for(let j=-7;j<=7;j++) {
      const x=i*2, z=j*2;
      if(Math.abs(i)<2 && Math.abs(j)<2) continue;
      block(x,0,z,1.78,.08,1.78,0x44383b);
      block(x+.98,.012,z,.027,.01,1.64,random()>.5?red:stone);
      block(x,.012,z+.98,1.68,.01,.022,0xbc655a);
      for (let n=0;n<2;n++) {
        const w=.53+random()*.22, d=.72+random()*.64;
        const towerX=x+(n===0?-.44:.44);
        const h=(.18+random()*1.68)*Math.min(1,Math.hypot(x,z)/9);
        block(towerX,h/2,z,w,h,d,random()>.5?dark:0x48383b);
        block(towerX,h+.014,z,w+.03,.05,d+.03,random()>.95?red:stone);
        block(towerX,h+.068,z,w*.5,.07,d*.57,dark);
        for(let floor=.15; floor<h; floor+=.16){
          block(towerX,floor,z+d*.5,w*.89,.032,.014,random()>.83?light:ink);
          block(towerX+w*.5,floor,z,.014,.032,d*.9,random()>.75?red:ink);
        }
      }
    }
  }
  const rings = new T.Group();
  const neon = new T.MeshBasicMaterial({color:red});
  const slate = new T.MeshStandardMaterial({color:dark,metalness:.58,roughness:.33});
  const ivory = new T.MeshStandardMaterial({color:0xf0d8c8,metalness:.36,roughness:.45});
  const cylinder = (x:number,z:number,y:number,r:number,h:number,mat:T.Material) => {
    const obj=new T.Mesh(new T.CylinderGeometry(r,r,h,48),mat);
    obj.position.set(x,y,z); rings.add(obj);
  };
  for (let j=0;j<6;j++) {
    cylinder(0,0,j*.15,1.64-j*.073,.146,j%2?slate:ivory);
    cylinder(0,0,j*.15+.075,1.65-j*.073,.026,neon);
  }
  cylinder(0,0,.86,1.2,.16,slate);
  for(const dir of [1,-1]){
    const v = new T.Mesh(new T.BoxGeometry(.24,.28,1.3),neon);
    v.rotation.y=.47*dir; v.position.set(-dir*.29,1.05,0);
    rings.add(v);
  }
  for(const radius of [1.88,2.1,2.22,2.83]){
    const ring = new T.Mesh(new T.TorusGeometry(radius,.023,5,96),neon);
    ring.rotation.x=Math.PI/2;
    rings.add(ring);
  }
  root.add(rings);
  const locations = [[0,1.33,0],[-2.48,1.15,.82],[1.65,1.29,-2.13],[2.32,.84,1.8],[-1.7,1.04,-2.33]];
  const pins = [...container.querySelectorAll<HTMLElement>("[data-map-pin]")];
  locations.slice(1).forEach(([x,h,z],i)=>{
    const w = 1.13, d = .83;
    if (i===1 || i===2) {
      cylinder(x,z,h*.45,.57,h*.87,slate);
      for(let j=0;j<5;j++) cylinder(x,z,h*(.19+j*.17),.59,.06,j===4?neon:ivory);
    } else {
      block(x,h*.42,z,w,h*.87,d,dark);
      for(let j=0;j<5;j++) block(x,h*(.19+j*.17),z,w+.04,.048,d+.04,j===4?red:stone);
    }
  });
  blocks.count=index;
  const point = new T.Vector3();
  function update(s:Timeline,t:number) {
    const show = smooth(88,100,s.progress);
    root.visible=show>0;
    if(!root.visible)return;
    root.rotation.set(.69+show*.18,.48+(1-show)*1.59+.012*Math.sin(t*.62),0);
    const scale = Math.min(1,s.width/s.height*1.04)*(.03+.092*show) * s.map.zoom;
    root.scale.setScalar(scale*show);
    root.position.set(s.map.x,s.map.y-.05-(1-show)*.44,-.36);
    root.updateMatrixWorld();
    pins.forEach((pin,i)=>{
      point.fromArray(locations[i]).applyMatrix4(root.matrixWorld);
      pin.style.left = (s.width*.5+point.x*s.height)+"px";
      pin.style.top = (s.height*(.5-point.y))+"px";
    });
  }
  return { root,update };
}
