"use client";

import { useEffect, useRef, useState } from "react";
import { clamp, smooth } from "./timeline";

const sequence = 3000; // ms, profile to page
const profileHold = 350; // ms the profile is always visible before it turns
const modelWait = 4000; // ms before giving up on WebGL and using the CSS headset

export function HeadsetIntro({ ready, onEntered }: { ready: boolean; onEntered: () => void }) {
  const overlay = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hasHero = useRef(false);
  const onEnteredRef = useRef(onEntered);
  const [finished, setFinished] = useState(false);

  useEffect(() => { hasHero.current = ready; }, [ready]);
  useEffect(() => { onEnteredRef.current = onEntered; }, [onEntered]);

  useEffect(() => {
    const layer = overlay.current!;
    const page = layer.parentElement!;
    const surface = canvas.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let model: ReturnType<typeof import("./headset").mountHeadset> | undefined;
    let live = true;
    let frame = 0;
    let started = false;
    let progress = 0;
    let shownAt: number | undefined;
    const mounted = performance.now();
    let last = mounted;

    // Hero loading continues in parallel. The CSS headset covers WebGL failures.
    let modelPending = !motion.matches;
    if (modelPending) {
      void import("./headset").then(async ({ loadHeadset, mountHeadset }) => {
        if (!live) return;
        const asset = await loadHeadset();
        if (!live || started) {
          asset.dispose();
          return;
        }
        try {
          model = mountHeadset(surface, asset);
        } catch {
          asset.dispose();
        }
      }).catch(() => {}).finally(() => { modelPending = false; });
    }

    function draw(now: number) {
      const elapsed = now - mounted;
      // Cap each step so a slow frame while the hero compiles cannot skip the turn.
      const step = Math.min(now - last, 50);
      last = now;
      const modelShown = shownAt !== undefined && now - shownAt >= profileHold;
      const modelMissing = !model && (!modelPending || elapsed >= modelWait);
      if (!started && hasHero.current && (motion.matches || modelShown || modelMissing)) {
        started = true;
        if (!model && !motion.matches) layer.dataset.still = "true";
      }
      if (started) progress = motion.matches ? 1 : clamp(progress + step / sequence);
      if (progress === 1) {
        live = false;
        model?.dispose();
        model = undefined;
        page.style.removeProperty("--vx-enter");
        setFinished(true);
        onEnteredRef.current();
        return;
      }

      const lens = model?.draw(elapsed / 1000, progress);
      if (lens && shownAt === undefined) {
        shownAt = now;
        layer.dataset.rendered = "true";
      }
      if (started) {
        const aperture = smooth(.84, .96, progress);
        // The page is revealed slightly oversized and settles as the overlay clears.
        page.style.setProperty("--vx-enter", String(1 + .2 * (1 - smooth(.84, 1, progress))));
        const width = layer.clientWidth;
        const height = layer.clientHeight;
        const fallbackZoom = smooth(.3, .96, progress);
        const x = lens?.x ?? width * (.5 + .129 * (1 - fallbackZoom));
        const y = lens?.y ?? height / 2;
        const radius = lens?.radius ?? Math.min(width, height) * (.078 + 2 * fallbackZoom ** 3);
        layer.style.setProperty("--lens-x", x + "px");
        layer.style.setProperty("--lens-y", y + "px");
        layer.style.setProperty("--lens-radius", radius * aperture + "px");
        layer.style.opacity = String(1 - smooth(.88, 1, progress));
        if (!lens) {
          layer.style.setProperty("--vr-scale", String(1 + fallbackZoom * 17));
          layer.style.setProperty("--vr-shift", -12.9 * fallbackZoom + "%");
        }
      }
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      model?.dispose();
      page.style.removeProperty("--vx-enter");
    };
  }, []);

  if (finished) return null;
  return <div ref={overlay} className="vx-headset-intro" role="status" aria-label="Loading VIRTUX Gaming">
    <div className="vx-headset-still" aria-hidden="true"><i /><i /></div>
    <span className="vx-headset-wait" aria-hidden="true">Loading</span>
    <canvas ref={canvas} aria-hidden="true" />
  </div>;
}
