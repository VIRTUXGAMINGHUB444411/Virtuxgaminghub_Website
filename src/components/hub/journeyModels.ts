import * as THREE from "three";

const material = (color: number, roughness = 0.38, metalness = 0.4) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });
const graphite = material(0x262124, 0.44, 0.55);
const shell = material(0x51474a, 0.34, 0.55);
const rubber = material(0x171416, 0.72, 0.08);
const red = new THREE.MeshStandardMaterial({ color: 0xa91d1d, emissive: 0x870303, emissiveIntensity: 0.43, roughness: 0.32, metalness: 0.55 });
const lettering = material(0xe4cfcb, 0.36, 0.2);
function part(parent: THREE.Object3D, geometry: THREE.BufferGeometry, surface: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, surface);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
function facedCylinder(parent: THREE.Group, radius: number, depth: number, surface: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = part(parent, new THREE.CylinderGeometry(radius, radius, depth, 32), surface, x, y, z);
  mesh.rotation.x = Math.PI / 2;
  return mesh;
}
function extrusion(shape: THREE.Shape, depth: number, bevel = 0.06) {
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 18 });
}
function controller() {
  const group = new THREE.Group();
  const outline = new THREE.Shape();
  outline.moveTo(-1.68, 0.9);
  outline.bezierCurveTo(-2.06, 0.82, -2.32, 0.10, -2.42, -0.64);
  outline.bezierCurveTo(-2.56, -1.55, -2.02, -1.70, -1.58, -1.28);
  outline.bezierCurveTo(-1.30, -1.00, -1.06, -0.77, -0.75, -0.77);
  outline.lineTo(0.75, -0.77);
  outline.bezierCurveTo(1.06, -0.77, 1.30, -1.00, 1.58, -1.28);
  outline.bezierCurveTo(2.02, -1.70, 2.56, -1.55, 2.42, -0.64);
  outline.bezierCurveTo(2.32, 0.10, 2.06, 0.82, 1.68, 0.9);
  outline.quadraticCurveTo(0.16, 1.18, -1.68, 0.9);
  part(group, extrusion(outline, 0.46, 0.15), graphite, 0, 0.18, -0.25);
  const edge = part(group, extrusion(outline, 0.045, 0.04), red, 0, 0.18, 0.24);
  const top = part(group, extrusion(outline, 0.05, 0.08), shell, 0, 0.18, 0.32);
  edge.scale.set(0.973, 0.97, 1);
  top.scale.set(0.94, 0.94, 1);
  for (const x of [-0.73, 0.73]) {
    facedCylinder(group, 0.32, 0.095, rubber, x, -0.27, 0.48);
    facedCylinder(group, 0.095, 0.16, graphite, x, -0.27, 0.57);
    facedCylinder(group, 0.235, 0.112, rubber, x, -0.27, 0.66);
    const trim = part(group, new THREE.TorusGeometry(0.2, 0.014, 8, 32), red, x, -0.27, 0.729);
    trim.rotation.z = Math.PI / 4;
  }
  const dpad = new THREE.Shape();
  dpad.moveTo(-0.095, 0.32);
  for (const [x, y] of [[0.095, 0.32], [0.095, 0.095], [0.32, 0.095], [0.32, -0.095], [0.095, -0.095], [0.095, -0.32], [-0.095, -0.32], [-0.095, -0.095], [-0.32, -0.095], [-0.32, 0.095], [-0.095, 0.095]]) dpad.lineTo(x, y);
  dpad.closePath();
  part(group, extrusion(dpad, 0.075, 0.026), rubber, -1.43, 0.41, 0.46);
  for (const [i, [x, y]] of [[1.43, 0.69], [1.71, 0.41], [1.43, 0.13], [1.15, 0.41]].entries()) {
    facedCylinder(group, 0.122, 0.11, i === 1 ? red : rubber, x, y, 0.52);
    facedCylinder(group, 0.035, 0.02, lettering, x, y, 0.58);
  }
  part(group, new THREE.BoxGeometry(0.93, 0.37, 0.07), rubber, 0, 0.72, 0.49);
  part(group, new THREE.BoxGeometry(0.72, 0.025, 0.03), red, 0, 0.46, 0.55);
  for (const x of [-1.47, 1.47]) {
    const shoulder = part(group, new THREE.CapsuleGeometry(0.16, 0.53, 4, 14), rubber, x, 1.06, -0.03);
    shoulder.rotation.z = Math.PI / 2;
  }
  group.rotation.z = -0.16;
  return group;
}
function coffee() {
  const group = new THREE.Group();
  const porcelain = material(0x302526, 0.26, 0.24);
  const saucer = part(group, new THREE.LatheGeometry([[0, -0.1], [1.16, -0.1], [1.38, 0.1], [1.19, 0.07], [0.83, -0.02], [0, -0.02]].map(point => new THREE.Vector2(...point)), 72), porcelain, 0, -0.79);
  saucer.rotation.y = 0.2;
  const profile = [[0, -0.75], [0.61, -0.75], [0.69, -0.58], [0.77, -0.25], [0.88, 0.43], [0.90, 0.63], [0.875, 0.67], [0.81, 0.67], [0.77, 0.54], [0.67, -0.41], [0.59, -0.54], [0, -0.55]];
  part(group, new THREE.LatheGeometry(profile.map(point => new THREE.Vector2(...point)), 80), porcelain);
  const rim = part(group, new THREE.TorusGeometry(0.863, 0.028, 12, 80), red, 0, 0.657);
  rim.rotation.x = Math.PI / 2;
  const handle = part(group, new THREE.TorusGeometry(0.45, 0.085, 15, 48), porcelain, 0.93, 0.09, 0);
  handle.scale.set(1, 1.12, 1);
  const drink = part(group, new THREE.CircleGeometry(0.8, 64), material(0x5c2a21, 0.49, 0.05), 0, 0.54);
  drink.rotation.x = -Math.PI / 2;
  const crema = part(group, new THREE.RingGeometry(0.21, 0.46, 60), material(0xaa6b47, 0.5, 0.02), 0, 0.543);
  crema.rotation.x = -Math.PI / 2;
  const steam = new THREE.Group();
  steam.name = "steam";
  group.add(steam);
  for (let i = 0; i < 3; i++) {
    const points = Array.from({ length: 16 }, (_, j) => new THREE.Vector3((i - 1) * 0.29 + Math.sin(j / 4 + i) * 0.095, 0.79 + j * 0.065 + i * 0.07, Math.cos(j / 5) * 0.06));
    const curve = new THREE.CatmullRomCurve3(points);
    part(steam, new THREE.TubeGeometry(curve, 32, 0.013, 6), new THREE.MeshBasicMaterial({ color: 0xe7ac9e, transparent: true, opacity: 0.22 - i * 0.042 }));
  }
  return group;
}
function token() {
  const group = new THREE.Group();
  const edge = material(0x746264, 0.32, 0.73);
  facedCylinder(group, 1.28, 0.21, edge);
  facedCylinder(group, 1.14, 0.23, graphite);
  for (const side of [-1, 1]) {
    part(group, new THREE.TorusGeometry(1.16, 0.028, 10, 80), red, 0, 0, side * 0.13);
    part(group, new THREE.TorusGeometry(0.89, 0.013, 8, 80), edge, 0, 0, side * 0.133);
    for (let i = 0; i < 26; i++) {
      const angle = i * Math.PI * 2 / 26;
      part(group, new THREE.CircleGeometry(i % 2 === 0 ? 0.026 : 0.015, 8), red, Math.cos(angle) * 1.01, Math.sin(angle) * 1.01, side * 0.128).rotation.y = side === -1 ? Math.PI : 0;
    }
  }
  const crest = new THREE.Shape();
  crest.moveTo(-0.61, 0.48);
  for (const [x, y] of [[-0.31, 0.48], [0, -0.06], [0.32, 0.48], [0.61, 0.48], [0.12, -0.51], [-0.12, -0.51]]) crest.lineTo(x, y);
  crest.closePath();
  part(group, extrusion(crest, 0.09, 0.035), red, 0, 0, 0.146);
  part(group, extrusion(crest, 0.072, 0.028), edge, 0, 0, -0.223);
  return group;
}
export function journeyObjects() {
  return [
    { art: controller(), size: 0.86, tilt: new THREE.Euler(-0.14, -0.27, -0.14) },
    { art: coffee(), size: 1.28, tilt: new THREE.Euler(0.1, -0.36, -0.12) },
    { art: token(), size: 1.28, tilt: new THREE.Euler(-0.05, -0.37, 0.12) },
  ];
}
