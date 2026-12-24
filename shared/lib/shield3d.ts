import * as T from "three";
import { shield, type Points } from "./shield";

/** The VIRTUX shield as a 3D model, two units tall and centred, for any three.js scene. */
const toShape = (points: Points) => {
  const shape = new T.Shape();
  points.forEach(([x, y], index) => index ? shape.lineTo((x - 390) / 390, (390 - y) / 390) : shape.moveTo((x - 390) / 390, (390 - y) / 390));
  shape.closePath();
  return shape;
};
/** Colours every vertex by its height, from `top` to `bottom`, like the artwork's gradients. */
function gradient(geometry: T.BufferGeometry, top: string, bottom: string, from = .9, to = -.9) {
  const position = geometry.getAttribute("position"), colors = new Float32Array(position.count * 3);
  const a = new T.Color(top), b = new T.Color(bottom), mixed = new T.Color();
  for (let i = 0; i < position.count; i++) {
    mixed.copy(a).lerp(b, T.MathUtils.clamp((from - position.getY(i)) / (from - to), 0, 1));
    colors.set([mixed.r, mixed.g, mixed.b], i * 3);
  }
  geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
  return geometry;
}
const extrude = (points: Points, depth: number, bevel: number) => {
  const geometry = new T.ExtrudeGeometry(toShape(points), { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * .8, bevelSegments: 3, curveSegments: 1 });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
};
export const shiny = (options: T.MeshPhysicalMaterialParameters) => new T.MeshPhysicalMaterial({ metalness: .55, roughness: .28, clearcoat: 1, clearcoatRoughness: .18, envMapIntensity: .75, ...options });

/** `glow` lifts the red with its own light, for scenes without an environment map. */
export function buildShield(glow = 0) {
  const model = new T.Group();
  const lit = (options: T.MeshPhysicalMaterialParameters) => shiny(glow ? { emissive: 0x5a0606, emissiveIntensity: glow, ...options } : options);
  const rim = new T.Mesh(gradient(extrude(shield.outer, .1, .03), "#ff4a3e", "#7e0c16"), lit({ vertexColors: true }));
  const plate = new T.Mesh(extrude(shield.plate, .2, .01), shiny({ color: 0x150b0c, metalness: .3, roughness: .45, clearcoat: .6 }));
  const edge = new T.LineLoop(new T.BufferGeometry().setFromPoints(shield.line.map(([x, y]) => new T.Vector3((x - 390) / 390, (390 - y) / 390, .116))), new T.LineBasicMaterial({ color: 0x6a5759 }));
  const left = new T.Mesh(gradient(extrude(shield.left, .12, .025), "#ff6152", "#b50e1c", .53, -.57), lit({ vertexColors: true }));
  const right = new T.Mesh(gradient(extrude(shield.right, .12, .025), "#d8141f", "#6e0711", .53, -.57), lit({ vertexColors: true }));
  const gem = new T.Mesh(extrude(shield.gem, .1, .02), shiny({ color: 0xff7a6c, emissive: 0x6a0d08, emissiveIntensity: .6 + glow }));
  for (const part of [left, right, gem]) part.position.z = .12;
  model.add(rim, plate, edge, left, right, gem);
  return model;
}
