import { JourneySound } from "./sound";
import { between, chapters, clamp, closedLoop, gates, smooth, timeline, type Point } from "./timeline";

export type Phase = "loading" | "draw" | "melt" | "story";
export type Screen = { phase: Phase; gate: number; chapter: number; map: boolean; fallback: boolean; muted: boolean };
export const initialScreen: Screen = { phase:"loading", gate:-1, chapter:0, map:false, fallback:false, muted:false };

export function runExperience(root: HTMLElement, canvas: HTMLCanvasElement, display:(next:Screen)=>void) {
  const controller = new AbortController(), {signal} = controller;
  const sound = new JourneySound();
  const state = timeline();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const screen = { ...initialScreen };
  const get = (selector:string) => root.querySelector<HTMLElement>(selector)!;
  const load = get(".vx-count"), xp = get(".vx-points"), track = get(".vx-ticks");
  const captions = [...root.querySelectorAll<HTMLElement>("[data-beat]")].map(el => {
    const [from,to,fade] = el.dataset.beat!.split(" ").map(Number);
    return {el,from,to,fade};
  });
  const set = (delta:Partial<Screen>) => {
    if (!Object.entries(delta).some(([key,v])=>screen[key as keyof Screen]!==v)) return;
    Object.assign(screen,delta); display({...screen});
  };
  function measure() { state.width = root.clientWidth; state.height = root.clientHeight; }
  measure();
  const resize = new ResizeObserver(measure);
  resize.observe(root);
  let render: ((time:number)=>void) | undefined;
  let frame = 0, last = performance.now(), opened = 0, meltStart = 0, burstStart = -10000;
  let holdStart = 0, points = 0, retry = 0, wheelDistance = 0;
  let drag: {id:number; x:number; y:number; startX:number; startY:number; path:Point[]} | undefined;
  let activeKey = false;
  let lastScroll = 0;
  const menuOpen = () => root.dataset.menu === "true";
  function enter(x=.5, y=.5) {
    if (screen.phase !== "draw") return;
    sound.unlock();
    state.center = {x,y};
    meltStart = performance.now();
    state.drawing = false;
    set({phase:"melt"});
  }
  function jump(position:number) {
    holdStart = 0; state.hold = 0;
    state.unlocked = gates.filter(g=>g<position).length;
    state.progress = state.target = position;
    lastScroll=performance.now();
    state.melt = 1;
    opened = performance.now();
    set({phase:"story", gate:-1});
  }
  function restart() {
    retry = 0; points = 0; wheelDistance = 0;
    state.melt = 0; state.strokes.length = 0;
    state.progress = state.target = state.unlocked = state.hold = holdStart = 0;
    state.map = {x:0,y:0,zoom:1};
    state.pointer = {x:.5,y:.5};
    sound.stopBed();
    set({phase:"draw",gate:-1,chapter:0,map:false});
  }
  function goToHash() {
    const hash = location.hash.slice(1);
    const destination = chapters.find(c=>c.hash===hash);
    if (destination) jump(destination.start);
    else if (hash==="entrance") restart();
  }
  function advance(delta:number) {
    if (screen.phase !== "story" || menuOpen()) return;
    if (delta<0) { holdStart = 0; activeKey = false; }
    lastScroll = performance.now();
    const limit = gates[state.unlocked] ?? 100;
    state.target = clamp(state.target + delta,0,limit);
  }
  function hold() {
    if (screen.gate<0 || holdStart || menuOpen()) return;
    holdStart=performance.now();
    sound.start(); sound.hold();
  }
  function onWheel(event:WheelEvent) {
    if (event.ctrlKey || menuOpen()) return;
    event.preventDefault();
    const distance = event.deltaY * (event.deltaMode===1 ? 16 : event.deltaMode===2 ? state.height : 1);
    if (screen.phase==="draw") {
      wheelDistance=Math.max(0,wheelDistance+distance);
      if(wheelDistance>state.height*.78) enter();
    } else if (screen.map && event.shiftKey) {
      zoom(-distance*.001);
    } else advance(clamp(distance/171,-5,5));
  }
  function zoom(step:number) { state.map.zoom=clamp(state.map.zoom+step,.72,2.75); }
  function pointer(event: PointerEvent) {
    const x=event.clientX/state.width, y=event.clientY/state.height;
    state.pointer = {x,y};
    return state.pointer;
  }
  const control = (event: Event) => (event.target as HTMLElement)?.closest("a,button,nav,input");
  function down(event:PointerEvent) {
    if (!event.isPrimary || event.button!==0 || menuOpen() || control(event)) return;
    const q=pointer(event);
    if (screen.phase==="loading" || screen.phase==="melt") return;
    sound.start();
    canvas.setPointerCapture(event.pointerId);
    drag = {id:event.pointerId,x:q.x,y:q.y,startX:q.x,startY:q.y,path:[q]};
    if(screen.phase==="draw"){
      if(state.strokes.length>=3) state.strokes.shift();
      state.drawing=true;
      state.strokes.push(drag.path);
      sound.scratch();
    } else if(screen.gate>=0) hold();
  }
  function move(event:PointerEvent) {
    if (!event.isPrimary || menuOpen()) return;
    const q=pointer(event);
    if (!drag || drag.id!==event.pointerId) return;
    const dx=(q.x-drag.x)*state.width, dy=(q.y-drag.y)*state.height;
    if (screen.phase==="draw" && state.drawing) {
      if(Math.hypot(dx,dy)<1.8) return;
      drag.path.push(q);
      sound.scratch();
      if (drag.path.length % 3===0) checkLoop(drag.path);
    } else if (screen.phase==="story") {
      if(screen.map){
        state.map.x=clamp(state.map.x+dx/state.height,-.48,.48);
        state.map.y=clamp(state.map.y-dy/state.height,-.4,.4);
      } else if (!holdStart || dy>5) advance(-dy*6.7/state.height);
    }
    drag.x=q.x; drag.y=q.y;
  }
  function checkLoop(path: Point[]) {
    const loop = closedLoop(path.map(v=>({x:v.x*state.width,y:v.y*state.height})),Math.min(state.width,state.height));
    if(loop) enter(loop.x/state.width,loop.y/state.height);
    return !!loop;
  }
  function up(event:PointerEvent) {
    if(!activeKey) holdStart=0;
    if (!drag || drag.id!==event.pointerId) return;
    if (state.drawing && screen.phase==="draw" && event.type!=="pointercancel") {
      if(!checkLoop(drag.path)) {
        const tap = drag.path.length<5 && Math.hypot((drag.x-.5)*state.width,(drag.y-.5)*state.height)<Math.min(state.height*.18,state.width*.28);
        if(tap || ++retry>=3) enter();
      }
    }
    state.drawing=false;
    drag=undefined;
  }
  function keydown(event:KeyboardEvent) {
    if (menuOpen() || event.altKey || event.metaKey || event.ctrlKey) return;
    if (control(event) && ["Enter"," "].includes(event.key)) return;
    if (!["ArrowUp","ArrowDown","ArrowRight","ArrowLeft","PageUp","PageDown"," ","Enter","Home","End"].includes(event.key)) return;
    event.preventDefault();
    if (screen.phase==="draw") { enter(); return; }
    if (screen.phase!=="story") return;
    if (event.key==="Home") jump(0);
    else if (event.key==="End") jump(100);
    else if (screen.gate>=0 && (event.key===" " || event.key==="Enter")) {
      if (!event.repeat) { activeKey=true; hold(); }
    } else advance(["PageUp","ArrowUp","ArrowLeft"].includes(event.key)?-4:4);
  }
  function release() { activeKey=false; holdStart=0; }
  function keyup(e:KeyboardEvent) { if (e.key===" " || e.key==="Enter") release(); }
  function updateStory(now:number,dt:number) {
    const blend = state.calm ? 1 : 1-Math.exp(-dt/128);
    state.progress += (state.target-state.progress)*blend;
    if(Math.abs(state.target-state.progress)<.045) state.progress=state.target;
    const p=state.progress;
    const gate=gates[state.unlocked]===p && p===state.target ? state.unlocked : -1;
    const chapter=chapters.reduce((current,c,i)=>p>=c.start?i:current,0);
    set({gate, chapter, map:p>=99.94});
    if (gate<0) holdStart=0;
    state.hold = holdStart ? clamp((now-holdStart)/(state.calm?290:980)) : 0;
    if (state.hold>=1) {
      sound.breakGlass();
      burstStart=now; holdStart=0; state.hold=0;
      state.unlocked++;
      state.target=p+4;
      set({gate:-1});
    }
    state.burst=state.calm ? 0 : 1-smooth(0,590,now-burstStart);
    sound.scroll(p);
    const score = (1+state.unlocked)*100;
    points=state.calm?score:points+(score-points)*(1-Math.exp(-dt/290));
    xp.textContent=String(Math.round(points));
    track.style.transform="translateX("+(-p*11.25)+"px)";
    root.style.setProperty("--charge",state.hold*360+"deg");
    root.dataset.scroll = String(p<.25 && now-opened>2000);
    for (const {el,from,to,fade} of captions) {
      const value = between(p,from,to,fade);
      const visible = value>.002;
      el.style.visibility=visible?"visible":"hidden";
      if(!visible) continue;
      const settle = smooth(220,560,now-lastScroll);
      const focus = state.calm ? Number(value>.49) : value+(Number(value>.48)-value)*settle;
      el.style.opacity=String(focus);
      el.style.filter = focus>.999?"none":"blur("+ (1-focus)*17 +"px)";
      el.style.transform="scale("+(1+(1-focus)*(p>to?.21:-.125))+")";
    }
  }
  function draw(now:number) {
    const dt=clamp(now-last,0,85);
    last=now;
    state.calm=reduced.matches;
    if(screen.phase==="melt"){
      state.melt=clamp((now-meltStart)/(state.calm?90:1470));
      if(state.melt===1) jump(0);
    }
    if(screen.phase==="story") updateStory(now,dt);
    if (render) {
      try { render(now); } catch (error) {
        console.error("Unable to draw Vertex scene",error);
        render=undefined; set({ fallback:true });
      }
    }
    frame=requestAnimationFrame(draw);
  }
  root.addEventListener("wheel",onWheel,{passive:false,signal});
  root.addEventListener("pointerdown",down,{signal});
  root.addEventListener("pointermove",move,{signal});
  window.addEventListener("pointerup",up,{signal});
  window.addEventListener("pointercancel",up,{signal});
  window.addEventListener("keydown",keydown,{signal});
  window.addEventListener("keyup",keyup,{signal});
  window.addEventListener("blur",release,{signal});
  window.addEventListener("hashchange",goToHash,{signal});
  document.addEventListener("visibilitychange",()=>sound.mute(document.hidden || screen.muted),{signal});
  const start=performance.now();
  const counter=window.setInterval(()=>{load.textContent=String(Math.max(1,Math.ceil(99*Math.exp((start-performance.now())/350)))).padStart(2,"0");},32);
  function ready() {
    if (signal.aborted || screen.phase!=="loading") return;
    window.clearInterval(counter);
    load.textContent="00";
    set({phase:"draw",fallback:!render});
    goToHash();
  }
  const timeout=window.setTimeout(ready,5500);
  void import("./renderer").then(m=>signal.aborted?undefined:m.createRenderer(canvas,state,signal)).then(fn=>{
    if(!fn || signal.aborted)return;
    render=fn;set({fallback:false});
  }).catch(error=>console.error("Unable to load WebGL scene",error)).finally(ready);
  frame=requestAnimationFrame(draw);
  return {
    enter, jump, restart, zoom, hold, release,
    toggleSound() { sound.mute(!screen.muted); set({muted:!screen.muted}); },
    dispose() {
      controller.abort(); resize.disconnect(); cancelAnimationFrame(frame);
      window.clearInterval(counter); window.clearTimeout(timeout); sound.dispose();
    }
  };
}
