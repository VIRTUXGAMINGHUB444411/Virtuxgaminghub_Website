// Scroll positions where glass shatters, tickets burn, stamps scatter and the tunnel opens.
export const beats = [20, 40, 60, 80];
export const chapters = [
  { name: "VIRTUX Gaming", start: 0, hash: "gaming" },
  { name: "The arena", start: 23, hash: "arena" },
  { name: "Café", start: 43, hash: "cafe-floor" },
  { name: "Rewards", start: 63, hash: "loyalty" },
  { name: "Visit", start: 100, hash: "visit" },
];

export type Point = { x: number; y: number };
export function closedLoop(points: Point[], size: number) {
  if (points.length < 6) return false;
  const first = points[0], last = points[points.length - 1];
  let left = first.x, right = first.x, top = first.y, bottom = first.y, area = 0, length = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i-1], b = points[i];
    left = Math.min(left,b.x); right = Math.max(right,b.x);
    top = Math.min(top,b.y); bottom = Math.max(bottom,b.y);
    area += (a.x - first.x) * (b.y - first.y) - (b.x - first.x) * (a.y - first.y);
    length += Math.hypot(b.x - a.x,b.y - a.y);
  }
  const w = right - left, h = bottom - top;
  if (Math.min(w,h) < Math.min(size * .125, 80) || Math.max(w,h) > Math.min(w,h)*3) return false;
  if (Math.hypot(last.x-first.x,last.y-first.y) > Math.max(w,h) * .43) return false;
  if (Math.abs(area) < w * h * .84 || length > (w+h)*2.95) return false;
  return { x: (right+left)*.5, y: (top+bottom)*.5 };
}

export function timeline() {
  return {
    pointer: { x: .5, y: .5 }, center: { x: .5, y: .5 }, strokes: [] as Point[][],
    drawing: false, progress: 0, target: 0, speed: 0, melt: 0, charge: 0, burst: 0, calm: false,
    map: { x: 0, y: 0, zoom: 1 }, width: 0, height: 0,
  };
}
export type Timeline = ReturnType<typeof timeline>;
export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min,v));
export const smooth = (a: number, b: number, x: number) => {
  const k = clamp((x-a)/(b-a));
  return k*k*(3-2*k);
};
export const between = (p: number, start: number, end: number, fade = 2) =>
  smooth(start-fade,start,p) * (1-smooth(end,end+fade,p));

// Tension builds into each beat and lets go just after it.
export const tension = (p: number) =>
  beats.reduce((sum,beat) => sum + smooth(beat-4,beat,p) * (1-smooth(beat,beat+1.5,p)),0);
