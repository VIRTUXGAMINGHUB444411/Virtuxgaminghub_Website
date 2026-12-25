import { JourneySound } from "./sound";
import type { Place } from "./place";
import { beats, between, chapters, clamp, closedLoop, smooth, tension, timeline, type Point } from "./timeline";

export type Phase = "loading" | "draw" | "melt" | "story";
export type Screen = { phase: Phase; chapter: number; map: boolean; fallback: boolean; muted: boolean };
export const initialScreen: Screen = { phase:"loading", chapter:0, map:false, fallback:false, muted:false };

export function runExperience(root: HTMLElement, canvas: HTMLCanvasElement, display:(next:Screen)=>void, place?: Place) {
  const controller = new AbortController(), {signal} = controller;
  const sound = new JourneySound();
  const state = timeline();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const screen = { ...initialScreen };
  const get = (selector:string) => root.querySelector<HTMLElement>(selector)!;
  const xp = get(".vx-points"), track = get(".vx-ticks");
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
  let points = 100, retry = 0, wheelDistance = 0, settle = 0, fling = 0, lastMove = 0;
  let drag: {id:number; x:number; y:number; startX:number; startY:number; path:Point[]} | undefined;
  const entering = () => root.dataset.entering === "true";
  const menuOpen = () => root.dataset.menu === "true";
  const viewingVisit = () => ["#plan-your-visit", "#visit-faq"].includes(location.hash);
  const matchSound = () => sound.mute(document.hidden || screen.muted || viewingVisit());
  function enter(x=.5, y=.5) {
    if (screen.phase !== "draw") return;
    sound.unlock();
    state.center = {x,y};
    meltStart = performance.now();
    state.drawing = false;
    set({phase:"melt"});
  }
  function jump(position:number) {
    state.progress = state.target = position;
    state.speed = 0;
    state.melt = 1;
    opened = performance.now();
    set({phase:"story"});
  }
  function restart() {
    retry = 0; points = 100; wheelDistance = 0;
    state.melt = 0; state.strokes.length = 0;
    state.progress = state.target = state.speed = state.charge = state.burst = 0;
    state.map = {x:0,y:0,zoom:1};
    state.pointer = {x:.5,y:.5};
    sound.stopBed();
    set({phase:"draw",chapter:0,map:false});
  }
  function goToHash() {
    matchSound();
    if (viewingVisit()) return;
    const hash = location.hash.slice(1);
    const destination = chapters.find(c=>c.hash===hash);
    if (hash==="map") jump(100);
    else if (destination) jump(destination.start);
    else if (screen.phase === "loading") jump(0);
    else if (hash==="entrance") restart();
  }
  function advance(delta:number) {
    if (screen.phase !== "story" || menuOpen()) return;
    // A change of direction answers at once instead of finishing the old glide.
    const from = delta*(state.target-state.progress) < 0 ? state.progress : state.target;
    state.target = clamp(from + delta,0,100);
  }
  function onWheel(event:WheelEvent) {
    if (event.ctrlKey || entering() || menuOpen()) return;
    event.preventDefault();
    const distance = event.deltaY * (event.deltaMode===1 ? 16 : event.deltaMode===2 ? state.height : 1);
    if (screen.phase==="draw") {
      wheelDistance=Math.max(0,wheelDistance+distance);
      if(wheelDistance>state.height*.78) enter();
    } else if (screen.map && event.shiftKey) {
      zoom(-distance*.001);
    } else advance(clamp(distance/150,-6,6));
  }
  function zoom(step:number) { state.map.zoom=clamp(state.map.zoom+step,.72,2.75); }
  function pointer(event: PointerEvent) {
    const x=event.clientX/state.width, y=event.clientY/state.height;
    state.pointer = {x,y};
    return state.pointer;
  }
  const control = (event: Event) => (event.target as HTMLElement)?.closest("a,button,nav,input");
  function down(event:PointerEvent) {
    if (!event.isPrimary || event.button!==0 || entering() || menuOpen() || control(event)) return;
    const q=pointer(event);
    if (screen.phase==="loading" || screen.phase==="melt") return;
    if (screen.phase === "story") sound.startBed();
    else sound.start();
    canvas.setPointerCapture(event.pointerId);
    fling = 0; lastMove = performance.now();
    drag = {id:event.pointerId,x:q.x,y:q.y,startX:q.x,startY:q.y,path:[q]};
    if(screen.phase==="draw"){
      if(state.strokes.length>=3) state.strokes.shift();
      state.drawing=true;
      state.strokes.push(drag.path);
      sound.scratch();
    }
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
      } else {
        const step = -dy*15/state.height, now = performance.now();
        fling += (step/Math.max(8,now-lastMove)-fling)*.4;
        lastMove = now;
        advance(step);
      }
    }
    drag.x=q.x; drag.y=q.y;
  }
  function checkLoop(path: Point[]) {
    const loop = closedLoop(path.map(v=>({x:v.x*state.width,y:v.y*state.height})),Math.min(state.width,state.height));
    if(loop) enter(loop.x/state.width,loop.y/state.height);
    return !!loop;
  }
  function up(event:PointerEvent) {
    if (!drag || drag.id!==event.pointerId) return;
    if (state.drawing && screen.phase==="draw" && event.type!=="pointercancel") {
      if(!checkLoop(drag.path)) {
        const tap = drag.path.length<5 && Math.hypot((drag.x-.5)*state.width,(drag.y-.5)*state.height)<Math.min(state.height*.18,state.width*.28);
        if(tap || ++retry>=3) enter();
      }
    }
    // A quick swipe keeps gliding after the finger lifts.
    if (screen.phase==="story" && !screen.map && performance.now()-lastMove<70) advance(clamp(fling*240,-9,9));
    state.drawing=false;
    drag=undefined;
  }
  function keydown(event:KeyboardEvent) {
    if (viewingVisit() || entering() || menuOpen() || event.altKey || event.metaKey || event.ctrlKey) return;
    if (control(event) && ["Enter"," "].includes(event.key)) return;
    if (!["ArrowUp","ArrowDown","ArrowRight","ArrowLeft","PageUp","PageDown"," ","Enter","Home","End"].includes(event.key)) return;
    event.preventDefault();
    if (screen.phase==="draw") { enter(); return; }
    if (screen.phase!=="story") return;
    sound.startBed();
    if (event.key==="Home") jump(0);
    else if (event.key==="End") jump(100);
    else {
      const back = ["PageUp","ArrowUp","ArrowLeft"].includes(event.key) || (event.key===" " && event.shiftKey);
      advance(back?-4:4);
    }
  }
  function updateStory(now:number,dt:number) {
    const before = state.progress;
    if (state.calm) { state.progress = state.target; state.speed = 0; }
    else {
      // Critically damped spring: progress eases in as well as out, whatever the wheel sends.
      const rate = 7.5, seconds = dt/1000, gap = before-state.target;
      const pull = (state.speed+rate*gap)*seconds, decay = Math.exp(-rate*seconds);
      state.speed = (state.speed-rate*pull)*decay;
      state.progress = clamp(state.target+(gap+pull)*decay,0,100);
      if (Math.abs(state.target-state.progress)<.004 && Math.abs(state.speed)<.03) {
        state.progress = state.target; state.speed = 0;
      }
    }
    const p=state.progress;
    const chapter=chapters.reduce((current,c,i)=>p>=c.start?i:current,0);
    set({chapter, map:p>=99.94});
    state.charge = tension(p);
    if (beats.some(beat=>before<beat && p>=beat) && now-burstStart>700) {
      burstStart = now;
      sound.breakGlass();
    }
    const flash = now-burstStart;
    state.burst = state.calm ? 0 : .5*smooth(0,90,flash)*(1-smooth(90,800,flash));
    sound.scroll(p);
    const score = 100+p*4;
    points=state.calm?score:points+(score-points)*(1-Math.exp(-dt/290));
    xp.textContent=String(Math.round(points));
    track.style.transform="translateX("+(-p*11.25)+"px)";
    root.dataset.scroll = String(p<.25 && now-opened>2000);
    settle += (Number(Math.abs(state.speed)<.8)-settle)*(1-Math.exp(-dt/170));
    for (const {el,from,to,fade} of captions) {
      const value = between(p,from,to,fade);
      const visible = value>.002;
      el.style.visibility=visible?"visible":"hidden";
      if(!visible) continue;
      const focus = state.calm ? Number(value>.49) : value+(Number(value>.48)-value)*settle;
      el.style.opacity=String(focus);
      el.style.filter = focus>.999?"none":"blur("+ (1-focus)*17 +"px)";
      el.style.transform="scale("+(1+(1-focus)*(p>to?.21:-.125))+")";
    }
  }
  function draw(now:number) {
    const dt=clamp(now-last,0,85);
    last=now;
    if (viewingVisit()) {
      frame=requestAnimationFrame(draw);
      return;
    }
    state.calm=reduced.matches;
    if(screen.phase==="melt"){
      state.melt=clamp((now-meltStart)/(state.calm?90:1470));
      if(state.melt===1) jump(0);
    }
    if(screen.phase==="story") updateStory(now,dt);
    if (render) {
      try {
        render(now);
        if (!root.dataset.drawn) root.dataset.drawn = "true";
      } catch (error) {
        console.error("Unable to draw VIRTUX scene",error);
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
  window.addEventListener("hashchange",goToHash,{signal});
  document.addEventListener("visibilitychange",matchSound,{signal});
  function ready() {
    if (signal.aborted) return;
    window.clearTimeout(timeout);
    set({ fallback: !render });
    if (screen.phase === "loading") goToHash();
  }
  if (place) {
    state.map = { ...place.map };
    points = 100+place.position*4;
    sound.mute(place.muted);
    set({ muted: place.muted });
    jump(place.position);
  }
  const timeout = window.setTimeout(ready, 5500);
  const hero = import("./renderer")
    .then(module => signal.aborted ? undefined : module.createRenderer(canvas, state, signal))
    .then(drawHero => {
      if (!drawHero || signal.aborted) return;
      render = drawHero;
      set({ fallback: false });
    })
    .catch(error => console.error("Unable to load WebGL scene", error));
  const fonts = Promise.allSettled([
    document.fonts.load('300 24px Newsreader'),
    document.fonts.load('400 24px "Pinyon Script"'),
  ]);
  void Promise.all([hero, fonts]).then(ready);
  frame=requestAnimationFrame(draw);
  return {
    enter, jump, restart, zoom,
    toggleSound() {
      const muted = !screen.muted;
      sound.mute(muted);
      if (!muted) sound.startBed();
      set({ muted });
    },
    /** Where the visitor is now, with a still of the scene to show while it is rebuilt. */
    place(still = false): Place | undefined {
      if (screen.phase !== "story" || entering()) return;
      const here: Place = { position: state.target, map: { ...state.map }, muted: screen.muted };
      if (!still || !render) return here;
      try {
        render(performance.now());
        const copy = document.createElement("canvas"), scale = Math.min(1,1280/canvas.width);
        copy.width = Math.round(canvas.width*scale); copy.height = Math.round(canvas.height*scale);
        copy.getContext("2d")!.drawImage(canvas,0,0,copy.width,copy.height);
        here.poster = copy.toDataURL("image/jpeg",.82);
        here.pins = [...root.querySelectorAll<HTMLElement>("[data-map-pin]")].map(pin => pin.style.cssText);
      } catch { /* The scene simply fades in from the backdrop. */ }
      return here;
    },
    dispose() {
      delete root.dataset.drawn;
      controller.abort(); resize.disconnect(); cancelAnimationFrame(frame);
      window.clearTimeout(timeout); sound.dispose();
    }
  };
}
