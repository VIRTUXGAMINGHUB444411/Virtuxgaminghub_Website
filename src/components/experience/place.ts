// Remembers where the visitor was on the home journey, so coming back from a page
// lands on the same spot instead of replaying the entrance.
export type Place = { position: number; map: { x: number; y: number; zoom: number }; muted: boolean; poster?: string; pins?: string[] };

const key = "virtux-place";
const wholeMap: Place = { position: 100, map: { x: 0, y: 0, zoom: 1 }, muted: false };
let kept: Place | undefined;

export function keepPlace(place: Place) {
  // Leaving before the scene is rebuilt keeps the earlier still.
  kept = { ...place, poster: place.poster ?? kept?.poster, pins: place.pins ?? kept?.pins };
  const { position, map, muted } = place;
  try { sessionStorage.setItem(key, JSON.stringify({ position, map, muted })); } catch { /* Memory still covers in-app navigation. */ }
}
export const hasPlace = () => !!kept;

export function recallPlace(): Place | undefined {
  if (location.hash === "#map") {
    // Used once: a later Back should return to wherever the visitor went from here.
    history.replaceState(history.state, "", location.pathname);
    return { ...wholeMap, muted: kept?.muted ?? false };
  }
  if (kept) return kept;
  // A fresh visit or a reload of the home page still plays the entrance.
  const entry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (!entry || (new URL(entry.name).pathname === "/" && entry.type !== "back_forward")) return;
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) || "null") as Place | null;
    if (saved && Number.isFinite(saved.position) && Number.isFinite(saved.map?.zoom)) return saved;
  } catch { /* Start from the entrance. */ }
}
