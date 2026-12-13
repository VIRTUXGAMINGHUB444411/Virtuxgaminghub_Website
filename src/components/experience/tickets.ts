import * as T from "three";
import { smooth, type Timeline } from "./timeline";

function artwork(name:string, number:string) {
  const sheet = document.createElement("canvas");
  sheet.width=1024; sheet.height=400;
  const c=sheet.getContext("2d")!;
  c.fillStyle="#f5dbb8";
  c.fillRect(0,0,sheet.width,sheet.height);
  c.fillStyle="#2a0f0c";
  c.lineWidth=4; c.strokeStyle="#471c17"; c.strokeRect(19,19,986,362);
  c.font='600 27px "Google Sans Code", monospace';
  c.fillText("VIRTUX  /  GAMING",56,81);
  c.fillText("RANAGHAT",586,81);
  c.strokeRect(53,106,677,2);
  c.font='300 137px Newsreader, serif';
  c.fillText(name,48,261,683);
  c.font='500 31px "Google Sans Code", monospace';
  c.fillText("VX  —  "+number,56,341);
  for(let i=0;i<36;i++) c.fillRect(396+i*9,309,2+Math.sin(i*.8)*2+2,35);
  c.setLineDash([10,7]); c.beginPath(); c.moveTo(778,4); c.lineTo(778,396); c.stroke();
  c.save();c.translate(930,336); c.rotate(-Math.PI/2);
  c.font='600 96px Inter, sans-serif'; c.fillStyle="#c51c0f"; c.fillText("PLAY",0,0,273);c.restore();
  const tex = new T.CanvasTexture(sheet);
  tex.colorSpace=T.SRGBColorSpace;
  return tex;
}

export function makeTickets() {
  const root = new T.Group();
  const geometry = new T.PlaneGeometry(.53,.207,40,12);
  const art = [artwork("Arena Pass","02"),artwork("Café Club","03")];
  const tickets = Array.from({length:11},(_,i)=>{
    const mat = new T.ShaderMaterial({
      side:T.DoubleSide,
      uniforms:{uPage:{value:art[0]},uTime:{value:0},uBurn:{value:0}},
      vertexShader:`
        varying vec2 vUv;
        varying float vShade;
        uniform float uTime;
        void main() {
          vUv=uv;
          vec3 pos=position;
          float wave = uv.x*5.8 + uv.y*1.4 + uTime;
          pos.z += .036*sin(wave) + .024*cos(uv.y*2.8+uTime);
          pos.y += .025*sin(wave+.86);
          vShade=.57+.34*cos(wave-.76);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
        }`,
      fragmentShader:`
        varying vec2 vUv;
        varying float vShade;
        uniform sampler2D uPage;
        uniform float uBurn;
        float hash(vec2 p) { return fract(sin(dot(p,vec2(14.23,94.42)))*43128.33); }
        float noise(vec2 p) {
          vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
        }
        void main(){
          vec2 st=vUv*vec2(8.,3.);
          float n=.22*noise(st)+.11*noise(st*2.5)+.053*noise(st*5.7)+.029*noise(st*13.8);
          float edge=vUv.x*.6+n-uBurn;
          if (edge < 0. || length(vec2((vUv.x-.76)*2.56,min(vUv.y,1.-vUv.y)))<.061) discard;
          vec3 albedo=texture2D(uPage,vUv).rgb*vShade;
          vec3 face=albedo*vec3(.96,.73,.61)*smoothstep(.016,.09,edge);
          face+=vec3(1.6,.38,.034)*exp(-edge*86.);
          gl_FragColor=vec4(face,1.);
        }`
    });
    const mesh=new T.Mesh(geometry,mat);root.add(mesh);return mesh;
  });
  function update(s:Timeline,t:number){
    const mode=s.progress<50?0:1;
    const delta=s.progress-(mode?60:40);
    const show=smooth(-3.5,-.5,delta)*(1-smooth(1,6,delta));
    root.visible=show>0;
    if(!root.visible)return;
    const width=s.width/s.height, scale=Math.min(1,width*1.3);
    tickets.forEach((page,i)=>{
      const angle=i*2.399+t*.07+delta*.18;
      const a=angle+t*.55;
      const r=(.235+.068*(i%5))*(1+(1-show)*.73);
      page.position.set(Math.cos(angle)*r*Math.max(.77,width*.81),Math.sin(angle)*r+.04*Math.sin(a)+delta*.035,.36-i*.082);
      page.rotation.set(.51*Math.cos(angle*2.8)+delta*.13,.74*Math.sin(a),.51*Math.sin(angle*1.41));
      page.scale.setScalar(scale*(1.11-.057*i)*show);
      const u=page.material.uniforms;
      u.uPage.value=art[mode];
      u.uTime.value=i*1.42+t*1.26;
      u.uBurn.value=-.05+(.12+.14*Math.sin(i)*.64)*show+s.charge*.12+smooth(0,5,delta);
    });
  }
  return {root,update,dispose:()=>art.forEach(tex=>tex.dispose())};
}
