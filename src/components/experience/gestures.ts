import { smooth } from "./timeline";

// One row per pose along the scroll. Curl runs from 0 (straight) to 1 (closed).
// Position is in screen heights from the centre; x widens with the viewport.
type Key = {
  p: number; curl: [number, number, number, number]; spread: number; thumb: number;
  turn: [number, number, number]; at: [number, number]; size: number;
};
const keys: Key[] = [
  // Rise with an open palm, catch a token, press Start, flick the glass apart.
  { p: 1, curl: [.3,.36,.42,.48], spread: .6, thumb: .4, turn: [.43,-.45,-.3], at: [.1,-1.05], size: 4.6 },
  { p: 6, curl: [.04,.02,.04,.08], spread: 1.5, thumb: -.1, turn: [.3,-.3,-.45], at: [.06,-.06], size: 4.7 },
  { p: 9, curl: [.1,.08,.1,.14], spread: 1.2, thumb: .05, turn: [.46,-.1,-.75], at: [.02,-.04], size: 4.5 },
  { p: 13, curl: [.72,.8,.86,.92], spread: .2, thumb: .8, turn: [.5,.1,-.7], at: [-.02,-.1], size: 4.2 },
  { p: 17, curl: [.06,.94,1,1.04], spread: 0, thumb: .95, turn: [.34,.05,-.5], at: [-.06,-.22], size: 4.2 },
  { p: 19.9, curl: [0,.96,1,1.04], spread: 0, thumb: 1, turn: [.62,.1,-.42], at: [-.04,-.14], size: 4.5 },
  { p: 21.8, curl: [0,0,.02,.04], spread: 1.7, thumb: -.15, turn: [.3,.2,-.2], at: [-.1,-.2], size: 4.5 },
  { p: 24.6, curl: [.3,.36,.42,.5], spread: .5, thumb: .4, turn: [.5,.3,.1], at: [-.2,-1.15], size: 4.2 },
  // Two fingers for "PC or PS5?", then a closing grip for the wheel.
  { p: 29, curl: [.3,.4,.8,.9], spread: .6, thumb: .6, turn: [.3,-.2,.35], at: [-.52,-1.1], size: 3.3 },
  { p: 33.5, curl: [0,0,.98,1.04], spread: 1.9, thumb: 1, turn: [.25,-.2,.12], at: [-.5,-.24], size: 3.3 },
  { p: 36.5, curl: [.02,.02,.98,1.04], spread: 1.9, thumb: 1, turn: [.25,.1,-.1], at: [-.5,-.22], size: 3.3 },
  { p: 39.5, curl: [.86,.9,.94,1], spread: .1, thumb: .85, turn: [.4,.2,-.3], at: [-.5,-.26], size: 3.3 },
  { p: 43, curl: [.5,.5,.6,.6], spread: .4, thumb: .4, turn: [.5,.2,-.3], at: [-.55,-1.1], size: 3.3 },
  // An offered palm for the café.
  { p: 46, curl: [.3,.35,.4,.45], spread: .5, thumb: .3, turn: [.5,-.2,-.5], at: [-.5,-1.1], size: 3.4 },
  { p: 50.5, curl: [.16,.2,.26,.34], spread: 1.1, thumb: .05, turn: [.85,-.1,-.75], at: [-.46,-.3], size: 3.4 },
  { p: 54.5, curl: [.36,.4,.46,.5], spread: .7, thumb: .35, turn: [.7,.15,-.6], at: [-.46,-.28], size: 3.4 },
  { p: 59, curl: [.5,.5,.5,.5], spread: .4, thumb: .4, turn: [.6,.2,-.4], at: [-.5,-1.1], size: 3.4 },
  // Thumbs up for loyalty rewards.
  { p: 62, curl: [.5,.6,.7,.8], spread: .2, thumb: .3, turn: [.2,.3,.5], at: [-.5,-1.1], size: 3.4 },
  { p: 66, curl: [1,1.02,1.04,1.06], spread: 0, thumb: -.3, turn: [.1,.4,-1.2], at: [-.52,-.2], size: 3.4 },
  { p: 71, curl: [1,1.02,1.04,1.06], spread: 0, thumb: -.3, turn: [.2,.3,-1.4], at: [-.5,-.16], size: 3.5 },
  { p: 75, curl: [.5,.5,.5,.5], spread: .4, thumb: .2, turn: [.4,.2,-.8], at: [-.6,-1.1], size: 3.4 },
];

const mix = (a: number, b: number, k: number) => a + (b-a)*k;
function segment(p: number): [Key, Key, number] {
  let i = 1;
  while (i < keys.length-1 && p > keys[i].p) i++;
  return [keys[i-1], keys[i], smooth(keys[i-1].p,keys[i].p,p)];
}

export function gesture(p: number) {
  const [a,b,k] = segment(p);
  return {
    visible: p > keys[0].p && p < keys[keys.length-1].p && Math.max(a.at[1],b.at[1]) > -1,
    // Each finger follows slightly after the one before it.
    curl: a.curl.map((_,i) => {
      const [from,to,blend] = segment(p-i*.28);
      return mix(from.curl[i],to.curl[i],blend);
    }),
    spread: mix(a.spread,b.spread,k),
    thumb: mix(a.thumb,b.thumb,k),
    turn: a.turn.map((v,i) => mix(v,b.turn[i],k)),
    at: a.at.map((v,i) => mix(v,b.at[i],k)),
    size: mix(a.size,b.size,k),
  };
}
