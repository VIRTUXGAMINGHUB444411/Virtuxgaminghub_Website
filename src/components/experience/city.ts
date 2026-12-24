import * as T from "three";
import { smooth, type Timeline } from "./timeline";
import { createLandmarks } from "./landmarks";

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
  const locations = [[0,1.55,-.2],[-2.48,1.12,.82],[1.65,1.05,-2.13],[2.32,.92,1.8],[-1.7,1.05,-2.33]];
  const landmarks = createLandmarks(locations);
  root.add(landmarks.root);
  blocks.count=index;
  const point = new T.Vector3();
  function update(s:Timeline,t:number) {
    const show = smooth(88,100,s.progress);
    root.visible=show>0;
    if(!root.visible)return;
    landmarks.update(t);
    root.rotation.set(.69+show*.18,.48+(1-show)*1.59+.012*Math.sin(t*.62),0);
    const scale = Math.min(1,s.width/s.height*1.04)*(.03+.092*show) * s.map.zoom;
    root.scale.setScalar(scale*show);
    root.position.set(s.map.x,s.map.y-.05-(1-show)*.44,-.36);
    root.updateMatrixWorld();
    // Read each frame: a pin can be swapped for its locked version after the map is built.
    container.querySelectorAll<HTMLElement>("[data-map-pin]").forEach((pin,i)=>{
      point.fromArray(locations[i]).applyMatrix4(root.matrixWorld);
      pin.style.left = (s.width*.5+point.x*s.height)+"px";
      pin.style.top = (s.height*(.5-point.y))+"px";
    });
  }
  return { root,update };
}
