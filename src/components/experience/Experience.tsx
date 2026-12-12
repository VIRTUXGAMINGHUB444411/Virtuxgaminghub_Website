"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Minus, Plus, X } from "lucide-react";
import { useHub } from "../hub/client";
import { chapters } from "./timeline";
import { initialScreen, runExperience } from "./controls";
import "./experience.css";

const gates = ["Hold to shatter", "Hold to ignite", "Hold to collect", "Hold to launch"];
const destinations = [
  ["/book","Book a station"], ["/arena","Gaming"], ["/cafe","Café"], ["/rewards","Rewards"], ["/pricing","Passes"]
];

function Captions() {
  return <div className="vx-captions">
    <h1 data-beat="-4 1.25 2.25" className="vx-title" aria-label="Vertex Gaming">
      <span>Vertex</span><span><i>G</i>aming</span>
    </h1>
    <h2 data-beat="7 13.1 2.4" className="vx-nw"><i>O</i>ne more</h2>
    <h2 data-beat="10 14.5 2.4" className="vx-se">round<span>?</span></h2>
    <h2 data-beat="17 18.2 1.7" className="vx-center">Press <i>S</i>tart</h2>
    <h2 data-beat="24 28.9 2" className="vx-nw"><i>P</i>ick your</h2>
    <h2 data-beat="26 30 2" className="vx-se">side.</h2>
    <h2 data-beat="33 37 2" className="vx-nw"><i>P</i>C or PS5<span>?</span></h2>
    <h2 data-beat="34 38 2" className="vx-se">Or race.</h2>
    <h2 data-beat="44 48 2" className="vx-nw"><i>H</i>alf-time</h2>
    <h2 data-beat="46 49 2" className="vx-se">coffee.</h2>
    <h2 data-beat="52 57 2" className="vx-nw">From the <i>C</i>afé</h2>
    <h2 data-beat="54 57 2" className="vx-se">to your seat.</h2>
    <h2 data-beat="64 68 2" className="vx-nw"><i>E</i>very visit</h2>
    <h2 data-beat="66 69 2" className="vx-se">counts.</h2>
    <h2 data-beat="72 78 2" className="vx-nw">Collect <i>S</i>tamps.</h2>
    <h2 data-beat="74 79 2" className="vx-se">Earn rewards.</h2>
    <h2 data-beat="86 91 3" className="vx-center"><i>V</i>ertex</h2>
    <h2 data-beat="94 98 1.7" className="vx-nw">In <i>R</i>anaghat.</h2>
  </div>;
}

export default function Experience() {
  const {data,ready,online}=useHub();
  const root=useRef<HTMLDivElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const api=useRef<ReturnType<typeof runExperience> | null>(null);
  const [screen,setScreen]=useState(initialScreen);
  const [menu,setMenu]=useState(false);
  useEffect(()=>{
    const view=runExperience(root.current!,canvas.current!,setScreen);
    api.current=view;
    return ()=>{view.dispose();api.current=null;};
  },[]);
  useEffect(()=>{
    if(!menu)return;
    const close=(e:KeyboardEvent)=>{if(e.key==="Escape")setMenu(false);};
    window.addEventListener("keydown",close);
    return ()=>window.removeEventListener("keydown",close);
  },[menu]);
  const {phase,gate,map,muted,chapter}=screen;
  const free=data.stations.filter(s=>s.status==="Available").length;
  const account=!data.user?"/login":data.user.role==="Customer"?"/dashboard":"/admin";
  const actions=[
    [ready&&online?`${free} stations available.`:"Vertex Gaming, Ranaghat.","Explore","/arena"],
    ["Gaming passes & hourly rates.","View rates","/pricing"],
    ["Hungry between rounds?","Café menu","/cafe"],
    [data.settings.loyalty?`Collect ${data.settings.rewardSize} stamps for a gift.`:"Visit the café.","Rewards","/rewards"],
    ["Vertex Gaming, Ranaghat.","Directions",data.settings.maps]
  ][chapter];
  return <div ref={root} className="vx" data-phase={phase} data-menu={menu} data-fallback={screen.fallback} data-map={map} data-chapter={chapter}>
    <canvas ref={canvas} className="vx-world" role="img" aria-label="Vertex Gaming interactive 3D experience" />
    <div className="vx-count" aria-hidden="true">99</div>
    <div className="vx-draw">
      <button type="button" aria-label="Draw a zero or press Enter to begin" onClick={()=>api.current?.enter()}>Draw a zero</button>
    </div>
    <Captions />
    <div className="vx-map" hidden={!map} aria-label="Explore Vertex Gaming">
      {destinations.map(([url,name])=><Link key={url} href={url} data-map-pin="">{name} <ArrowUpRight size={12}/></Link>)}
      <div className="vx-zoom">
        <button aria-label="Zoom in" onClick={()=>api.current?.zoom(.24)}><Plus size={16}/></button>
        <button aria-label="Zoom out" onClick={()=>api.current?.zoom(-.24)}><Minus size={16}/></button>
      </div>
    </div>
    <div className="vx-overlay" hidden={phase!=="story"}>
      <button type="button" aria-label="Toggle audio" aria-pressed={!muted} className="vx-sound vx-glass" onClick={()=>api.current?.toggleSound()}>
        <svg viewBox="0 0 22 12" width="21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d={muted?"M2 6H20":"M2 6 Q6 -1 11 6 T20 6"} /></svg>
      </button>
      <nav className="vx-ruler" aria-label="Story chapters">
        <div className="vx-ticks">
          {chapters.map(({name,start},i)=><button type="button" aria-label={name} key={name} style={{left: i*281.25}} onClick={()=>api.current?.jump(start)}>{i*25-100} VX</button>)}
        </div>
      </nav>
      <div className="vx-score vx-glass" title="Story progress">
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M10 0 Q11 8 20 10 Q12 11 10 20 Q9 12 0 10 Q8 9 10 0" fill="#ffce47" stroke="#ffdb72"/></svg>
        <span className="vx-points">0</span> XP
      </div>
      <div className="vx-hold" hidden={gate<0 || menu}>
        <button type="button" onPointerDown={()=>api.current?.hold()} onPointerUp={()=>api.current?.release()} onPointerCancel={()=>api.current?.release()}
          onKeyDown={e=>{if(e.key===" "||e.key==="Enter")api.current?.hold();}} onKeyUp={()=>api.current?.release()}>{gates[gate]}</button>
      </div>
      <div className="vx-scroll" aria-hidden="true"><ArrowDown size={14}/> Scroll</div>
      <div className="vx-backdrop" hidden={!menu} onClick={()=>setMenu(false)} />
      <div className="vx-footer">
        <div className="vx-info">{actions[0]}
          {chapter===4?<a href={actions[2]} rel="noreferrer" target="_blank">{actions[1]}</a>:<Link href={actions[2]}>{actions[1]}</Link>}
        </div>
        <div className="vx-dock vx-glass">
          <nav id="vx-nav" hidden={!menu} aria-label="Main navigation">
            <button onClick={()=>{api.current?.restart();setMenu(false);}}>Replay from start</button>
            <button onClick={()=>{api.current?.jump(100);setMenu(false);}}>Explore the map</button>
            <Link href="/arena">Gaming arena</Link><Link href="/pricing">Pricing & passes</Link>
            <Link href="/cafe">Café menu</Link><Link href="/dine">Table ordering</Link>
            <Link href="/rewards">Rewards</Link><Link href={account}>{data.user?"My account":"Sign in"}</Link>
            <Link href="/contact">Contact</Link><Link href="/admin">Staff access</Link>
          </nav>
          <div className="vx-dock-row">
            <button type="button" className="vx-emblem" aria-label="Vertex Gaming home" onClick={()=>{api.current?.jump(0);setMenu(false);}}><img alt="" src="/icon-64.png"/></button>
            <Link href="/book" className="vx-book">Book a station</Link>
            <button type="button" className="vx-menu" aria-label="Menu" aria-controls="vx-nav" aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X size={20}/>:<span/>}</button>
          </div>
        </div>
      </div>
    </div>
  </div>;
}
