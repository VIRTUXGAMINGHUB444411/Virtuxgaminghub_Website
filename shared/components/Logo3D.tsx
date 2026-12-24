"use client";

import { useEffect, useRef } from "react";
import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { buildShield, shiny } from "../lib/shield3d";

/**
 * The VIRTUX shield and the round sticker in 3D. One WebGL renderer draws every copy on the page into
 * its own small canvas, so a navigation bar, a footer and an About page cost one GPU context, not three.
 * Light comes from a soft room and one moving highlight, with filmic tone mapping, so the red shines
 * without washing out.
 */
type Kind = "shield" | "sticker";
interface Copy { canvas: HTMLCanvasElement; kind: Kind; motion: "idle" | "show"; born: number; visible: boolean; hover: number; target: number }

let renderer: T.WebGLRenderer | null = null;
let camera: T.PerspectiveCamera;
const scenes = new Map<Kind, { scene: T.Scene; model: T.Group; light: T.PointLight }>();
const copies = new Set<Copy>();
let frame = 0;
const still = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function buildSticker() {
  const model = new T.Group();
  const texture = new T.TextureLoader().load("/brand/sticker.webp", () => draw(true));
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  const face = new T.MeshPhysicalMaterial({ map: texture, transparent: true, roughness: .35, metalness: .1, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: .5 });
  const coin = new T.CylinderGeometry(.98, .98, .08, 96, 1, true);
  coin.rotateX(Math.PI / 2);
  model.add(new T.Mesh(coin, shiny({ color: 0xb8141c, metalness: .7, roughness: .3 })));
  for (const side of [1, -1]) {
    const disc = new T.Mesh(new T.CircleGeometry(.985, 96), side === 1 ? face : shiny({ color: 0x170b0c, metalness: .4 }));
    disc.position.z = .04 * side;
    if (side === -1) disc.rotation.y = Math.PI;
    model.add(disc);
  }
  return model;
}
function setup() {
  if (renderer) return true;
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "low-power" });
  } catch { return false; }
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .9;
  renderer.setClearColor(0x000000, 0);
  const environment = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  camera = new T.PerspectiveCamera(26, 1, .1, 20);
  camera.position.set(0, 0, 4.6);
  for (const kind of ["shield", "sticker"] as Kind[]) {
    const scene = new T.Scene();
    scene.environment = environment;
    scene.add(new T.HemisphereLight(0xffe9e4, 0x2a0606, .7));
    const key = new T.DirectionalLight(0xffffff, 1.4);
    key.position.set(-2, 3, 4);
    const light = new T.PointLight(0xffd2c8, 3.5, 6, 2);
    scene.add(key, light);
    const model = kind === "shield" ? buildShield() : buildSticker();
    scene.add(model);
    scenes.set(kind, { scene, model, light });
  }
  return true;
}
function draw(force = false) {
  if (!renderer) return;
  const now = performance.now();
  for (const copy of copies) {
    if (!copy.visible && !force) continue;
    const { canvas } = copy;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) continue;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pixels = [Math.round(width * ratio), Math.round(height * ratio)];
    if (canvas.width !== pixels[0] || canvas.height !== pixels[1]) [canvas.width, canvas.height] = pixels;
    if (renderer.domElement.width < pixels[0] || renderer.domElement.height < pixels[1]) renderer.setSize(Math.max(pixels[0], renderer.domElement.width), Math.max(pixels[1], renderer.domElement.height), false);
    renderer.setViewport(0, 0, pixels[0], pixels[1]);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const { scene, model, light } = scenes.get(copy.kind)!;
    const t = (now - copy.born) / 1000;
    copy.hover += (copy.target - copy.hover) * .08;
    // "show" flies in once and then keeps turning slowly; "idle" sways, like a badge catching the light.
    const enter = copy.motion === "show" ? Math.min(1, t / 1.6) : 1;
    const ease = 1 - Math.pow(1 - enter, 3);
    const sway = still ? 0 : copy.motion === "show" ? Math.sin(t * .6) * .45 : Math.sin(t * .9) * .32;
    model.rotation.set(still ? 0 : Math.sin(t * .7) * .08, sway + (1 - ease) * Math.PI * 1.5 + copy.hover * .6, 0);
    model.scale.setScalar((copy.kind === "shield" ? .93 : 1) * (.6 + .4 * ease));
    // The highlight crosses the face every few seconds.
    const sweep = still ? .3 : ((t * .28) % 1.6) - .3;
    light.position.set(-1.6 + sweep * 2.4, .9 - sweep * .6, 1.8);
    renderer.render(scene, camera);
    const context = canvas.getContext("2d")!;
    context.clearRect(0, 0, pixels[0], pixels[1]);
    context.drawImage(renderer.domElement, 0, renderer.domElement.height - pixels[1], pixels[0], pixels[1], 0, 0, pixels[0], pixels[1]);
  }
}
function loop() {
  frame = 0;
  draw();
  if (!still && [...copies].some(copy => copy.visible)) frame = requestAnimationFrame(loop);
}
const wake = () => { if (!frame) frame = requestAnimationFrame(loop); };

/** A 3D logo that fills its box. Falls back to the flat artwork when WebGL is unavailable. */
export function Logo3D({ kind = "shield", motion = "idle", className = "", label }: { kind?: Kind; motion?: "idle" | "show"; className?: string; label?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current!;
    if (!setup()) { element.replaceWith(Object.assign(new Image(), { src: kind === "shield" ? "/brand/shield.svg" : "/brand/sticker.webp", alt: "", className })); return; }
    const copy: Copy = { canvas: element, kind, motion, born: performance.now(), visible: true, hover: 0, target: 0 };
    copies.add(copy);
    const watch = new IntersectionObserver(([entry]) => { copy.visible = entry.isIntersecting; if (copy.visible) wake(); });
    watch.observe(element);
    const over = () => { copy.target = 1; wake(); }, out = () => { copy.target = 0; };
    element.addEventListener("pointerenter", over);
    element.addEventListener("pointerleave", out);
    wake();
    if (still) requestAnimationFrame(() => draw(true));
    return () => { copies.delete(copy); watch.disconnect(); element.removeEventListener("pointerenter", over); element.removeEventListener("pointerleave", out); };
  }, [kind, motion, className]);
  return <canvas ref={canvas} className={`logo-3d ${className}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}
