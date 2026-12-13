import * as THREE from "three";

const material = (color: number, roughness = 0.38, metalness = 0.4) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });
const graphite = material(0x262124, 0.44, 0.55);
const red = new THREE.MeshStandardMaterial({ color: 0xa91d1d, emissive: 0x870303, emissiveIntensity: 0.43, roughness: 0.32, metalness: 0.55 });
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
function coffee() {
  const group = new THREE.Group();
  const porcelain = material(0x302526, 0.26, 0.24);
  const saucer = part(group, new THREE.LatheGeometry([[0, -0.1], [1.16, -0.1], [1.38, 0.1], [1.19, 0.07], [0.83, -0.02], [0, -0.02]].map(point => new THREE.Vector2(...point)), 72), porcelain, 0, -0.79);
  saucer.rotation.y = 0.2;
  const profile = [[0, -0.75], [0.61, -0.75], [0.69, -0.58], [0.77, -0.25], [0.88, 0.43], [0.90, 0.63], [0.875, 0.67], [0.81, 0.67], [0.77, 0.54], [0.67, -0.41], [0.59, -0.54], [0, -0.55]];
  part(group, new THREE.LatheGeometry(profile.map(point => new THREE.Vector2(...point)), 80), porcelain);
  const rim = part(group, new THREE.TorusGeometry(0.863, 0.028, 12, 80), red, 0, 0.657);
  rim.rotation.x = Math.PI / 2;
  const handle = part(group, new THREE.TorusGeometry(0.45, 0.085, 15, 48, Math.PI * 1.17), porcelain, 0.93, 0.09, 0);
  // Open arc: both ends stop inside the cup wall.
  handle.rotation.z = -Math.PI * 0.62;
  // Poured cappuccino: the surface domes slightly and climbs the cup wall at the edge.
  const pour = new THREE.TextureLoader().load("/models/cappuccino.webp");
  pour.colorSpace = THREE.SRGBColorSpace;
  pour.anisotropy = 8;
  const foam = new THREE.LatheGeometry([[0, 0.612], [0.3, 0.609], [0.55, 0.6], [0.7, 0.592], [0.76, 0.594], [0.79, 0.608], [0.803, 0.628]].map(point => new THREE.Vector2(...point)).reverse(), 80);
  const at = foam.attributes.position, uv = foam.attributes.uv;
  for (let i = 0; i < at.count; i++) uv.setXY(i, 0.5 + at.getX(i) / 1.64, 0.5 - at.getZ(i) / 1.64);
  const drink = part(group, foam, new THREE.MeshStandardMaterial({ color: 0xc4b5a6, map: pour, bumpMap: pour, bumpScale: 0.6, roughness: 0.46, metalness: 0, side: THREE.DoubleSide }));
  drink.rotation.y = -0.35;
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
    { art: coffee(), size: 1.28, tilt: new THREE.Euler(0.1, -0.36, -0.12) },
    { art: token(), size: 1.28, tilt: new THREE.Euler(-0.05, -0.37, 0.12) },
  ];
}
