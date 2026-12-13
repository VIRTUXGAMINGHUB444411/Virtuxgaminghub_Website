"use client";

import { useEffect, useState } from "react";
import { opening } from "@virtex/shared/lib/services";

/** Time left until the doors open. `left` is null until the page runs, because the built HTML cannot know the time. */
export function useCountdown() {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, opening - Date.now()));
    tick();
    const clock = window.setInterval(tick, 1000);
    return () => clearInterval(clock);
  }, []);
  const seconds = Math.floor((left ?? 0) / 1000);
  const parts = ([["Days", Math.floor(seconds / 86400)], ["Hours", Math.floor(seconds / 3600) % 24], ["Minutes", Math.floor(seconds / 60) % 60], ["Seconds", seconds % 60]] as const)
    .map(([name, value]) => ({ name, value: left === null ? "--" : String(value).padStart(2, "0") }));
  return { left, parts };
}
