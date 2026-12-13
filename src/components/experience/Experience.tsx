"use client";

import Link from "@virtex/shared/components/Link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Minus, Plus, X } from "lucide-react";
import { useHub } from "@virtex/shared/components/hub/client";
import { comingSoon } from "@virtex/shared/lib/services";
import { useCountdown } from "../useCountdown";
import { chapters } from "./timeline";
import { initialScreen, runExperience } from "./controls";
import { HeadsetIntro } from "./HeadsetIntro";
import { hasPlace, keepPlace, recallPlace, type Place } from "./place";
import "./experience.css";

const destinations = [
  ["/book","Book a station"], ["/arena","Gaming"], ["/cafe","Café"], ["/rewards","Rewards"], ["/pricing","Passes"]
];

function Opening() {
  const {left,parts}=useCountdown();
  if (left===0) return null;
  return <div data-beat="-4 1.25 2.25" className="vx-opening">
    <p>Opening 1 January 2027, 10 AM</p>
    <div role="timer" aria-label="Time left until 1 January 2027, 10:00 AM">
      {parts.map(({name,value})=><span key={name}><strong>{value}</strong>{name}</span>)}
    </div>
  </div>;
}

function Captions() {
  return <div className="vx-captions">
    <h1 data-beat="-4 1.25 2.25" className="vx-title" aria-label="VIRTUX Gaming">
      <span>Virtux</span><span><i>G</i>aming</span>
    </h1>
    <Opening />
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
    <h2 data-beat="86 91 3" className="vx-center"><i>V</i>irtux</h2>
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
  const [entered, setEntered] = useState(hasPlace);
  const [poster, setPoster] = useState("");
  const place = useRef<Place>(undefined);
  useLayoutEffect(()=>{
    const saved = recallPlace();
    if (saved) {
      place.current = saved;
      setEntered(true);
      setPoster(saved.poster ?? "");
      root.current!.querySelectorAll<HTMLElement>("[data-map-pin]").forEach((pin,i)=>{ pin.style.cssText = saved.pins?.[i] ?? ""; });
    }
    const keep = (still: boolean) => {
      const here = api.current?.place(still);
      if (here) keepPlace(here);
    };
    const leave = () => keep(false);
    window.addEventListener("pagehide",leave);
    // Runs before the canvas leaves the page, while it can still be drawn.
    return ()=>{ window.removeEventListener("pagehide",leave); keep(true); };
  },[]);
  useEffect(()=>{
    const view=runExperience(root.current!,canvas.current!,setScreen,place.current);
    api.current=view;
    return ()=>{view.dispose();api.current=null;};
  },[]);
  useEffect(()=>{
    if(!menu)return;
    const close=(e:KeyboardEvent)=>{if(e.key==="Escape")setMenu(false);};
    window.addEventListener("keydown",close);
    return ()=>window.removeEventListener("keydown",close);
  },[menu]);
  const {phase,map,muted,chapter}=screen;
  const free=data.stations.filter(s=>s.status==="Available").length;
  const actions=[
    [ready&&online?`${free} stations available.`:"VIRTUX Gaming, Ranaghat.","Explore","/arena"],
    ["Gaming passes & hourly rates.","View rates","/pricing"],
    ["Hungry between rounds?",comingSoon?"Café, coming soon":"Café menu","/cafe"],
    [data.settings.loyalty?`Collect ${data.settings.rewardSize} stamps for a gift.`:"Visit the café.","Rewards","/rewards"],
    ["VIRTUX Gaming, Ranaghat.","Directions",data.settings.maps]
  ][chapter];
  return <div ref={root} className="vx" data-phase={phase} data-entering={!entered} data-menu={menu} data-fallback={screen.fallback} data-map={map} data-chapter={chapter}>
    {poster && <img className="vx-poster" src={poster} alt="" />}
    <canvas ref={canvas} className="vx-world" role="img" aria-label="VIRTUX Gaming interactive 3D experience" />
    {!entered && <HeadsetIntro ready={phase !== "loading"} onEntered={() => setEntered(true)} />}
    <div className="vx-draw">
      <button type="button" aria-label="Draw a zero or press Enter to begin" onClick={()=>api.current?.enter()}>Draw a zero</button>
    </div>
    <Captions />
    <div className="vx-map" inert={!entered} hidden={!map} aria-label="Explore VIRTUX Gaming">
      {destinations.map(([url,name])=><Link key={url} href={url} data-map-pin="">{name} <ArrowUpRight size={12}/></Link>)}
      <div className="vx-zoom">
        <button aria-label="Zoom in" onClick={()=>api.current?.zoom(.24)}><Plus size={16}/></button>
        <button aria-label="Zoom out" onClick={()=>api.current?.zoom(-.24)}><Minus size={16}/></button>
      </div>
    </div>
    <div className="vx-overlay" inert={!entered} hidden={phase!=="story"}>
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
            <Link href="/cafe">{comingSoon?"Café (soon)":"Café menu"}</Link>{!comingSoon&&<Link href="/dine">Table ordering</Link>}
            <Link href="/rewards">Rewards</Link><Link href="/dashboard">{comingSoon?"Login (soon)":"My account"}</Link>
            <Link href="/contact">Contact</Link>{!comingSoon&&<Link href="/admin">Staff access</Link>}
          </nav>
          <div className="vx-dock-row">
            <button type="button" className="vx-emblem" aria-label="VIRTUX Gaming home" onClick={()=>{api.current?.jump(0);setMenu(false);}}><img alt="" src="/icon-64.png"/></button>
            <Link href="/book" className="vx-book">Book a station</Link>
            <button type="button" className="vx-menu" aria-label="Menu" aria-controls="vx-nav" aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X size={20}/>:<span/>}</button>
          </div>
        </div>
      </div>
    </div>
  </div>;
}
