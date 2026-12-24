import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

/**
 * The five places on the closing map. The café itself follows its floor plan: washroom and a glass
 * kitchen at the back, the PlayStation lounge back right, café tables front right, six PCs on the left
 * with the merchandise wall, and reception by the roll-up front. It has no roof, so the camera looks in,
 * and the café's real signboard stands over the front between red pillars.
 */
const ink = 0x120b0d, shell = 0x161012, red = 0xff2316, deep = 0x8e0c14, ivory = 0xf1e2d6;
const mat = {
  floor: new T.MeshStandardMaterial({ color: 0x4d4647, roughness: .22, metalness: .2 }),
  wall: new T.MeshStandardMaterial({ color: shell, roughness: .55, metalness: .25 }),
  dark: new T.MeshStandardMaterial({ color: ink, roughness: .35, metalness: .5 }),
  red: new T.MeshStandardMaterial({ color: 0xd8141e, roughness: .32, metalness: .45 }),
  deep: new T.MeshStandardMaterial({ color: deep, roughness: .4, metalness: .4 }),
  ivory: new T.MeshStandardMaterial({ color: ivory, roughness: .38, metalness: .15 }),
  white: new T.MeshStandardMaterial({ color: 0xf5f1ee, roughness: .3, metalness: .1 }),
  tile: new T.MeshStandardMaterial({ color: 0xb9b2ae, roughness: .45, metalness: .05 }),
  steel: new T.MeshStandardMaterial({ color: 0xb8b4b2, roughness: .25, metalness: .85 }),
  wood: new T.MeshStandardMaterial({ color: 0x6b4128, roughness: .55, metalness: .05 }),
  stone: new T.MeshStandardMaterial({ color: 0x77706d, roughness: .85 }),
  neon: new T.MeshBasicMaterial({ color: red }),
  warm: new T.MeshBasicMaterial({ color: 0xffb347 }),
  cool: new T.MeshBasicMaterial({ color: 0xbfe6ff }),
  glass: new T.MeshPhysicalMaterial({ color: 0xffb3a8, transparent: true, opacity: .14, roughness: .05, metalness: 0, depthWrite: false }),
  smoke: new T.MeshPhysicalMaterial({ color: 0x2a1416, transparent: true, opacity: .45, roughness: .1, metalness: .2, depthWrite: false }),
  coffee: new T.MeshStandardMaterial({ color: 0x3b1a10, roughness: .2 }),
};
function box(parent: T.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, material: T.Material) {
  const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
/** A screen that glows by itself, drawn once on a small canvas. */
function screen(kind: "pc" | "tv", seed: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 128; canvas.height = 72;
  const ctx = canvas.getContext("2d")!;
  const sky = ctx.createLinearGradient(0, 0, 128, 72);
  sky.addColorStop(0, "#120507"); sky.addColorStop(.6, kind === "pc" ? "#7a0d12" : "#5a0a1a"); sky.addColorStop(1, "#ff3b2a");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 128, 72);
  // A red wave, like the café's wallpaper.
  ctx.strokeStyle = "#ff5a44"; ctx.lineWidth = 2;
  for (let line = 0; line < 3; line++) {
    ctx.beginPath();
    for (let x = 0; x <= 128; x += 4) ctx.lineTo(x, 44 + line * 6 + Math.sin(x / 18 + seed + line) * 9);
    ctx.stroke();
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map: texture, color: 0xd8d8d8 });
}
const ring = (parent: T.Object3D, w: number, d: number, x: number, y: number, z: number) => {
  // A thin neon outline, like the strips along the café's black panels.
  box(parent, w, .008, .008, x, y, z - d / 2, mat.neon);
  box(parent, w, .008, .008, x, y, z + d / 2, mat.neon);
  box(parent, .008, .008, d, x - w / 2, y, z, mat.neon);
  box(parent, .008, .008, d, x + w / 2, y, z, mat.neon);
};
function chair(parent: T.Object3D, x: number, z: number, turn: number, seat: T.Material = mat.dark, size = .07) {
  const c = new T.Group();
  c.position.set(x, .066, z); c.rotation.y = turn;
  box(c, size, .012, size, 0, .05, 0, seat);
  box(c, size, size * 1.1, .012, 0, .05 + size * .55, -size / 2, seat);
  box(c, .012, .05, .012, 0, .025, 0, mat.dark);
  parent.add(c);
  return c;
}

function arena(textures: T.Texture[]) {
  const root = new T.Group();
  const W = 1.9, D = 1.5, H = .46, floor = .066;
  /** A spot on the floor plan, from the back left corner: fx across, fz towards the street. */
  const at = (fx: number, fz: number): [number, number] => [-W / 2 + fx * W, -D / 2 + fz * D];
  const y = (h: number) => floor + h;
  box(root, W + .16, .06, D + .16, 0, .03, 0, mat.dark);
  box(root, W, .012, D, 0, floor - .006, 0, mat.floor);
  // The street steps in front of the middle gate.
  for (const [i, depth] of [.06, .12].entries()) box(root, .62 + i * .08, .03 - i * .012, depth, at(.49, 0)[0], .015 - i * .006, D / 2 + .08 + depth / 2 - .03, mat.stone);

  // Black walls with a red line along the top, and red diagonals like the café's wall art.
  box(root, W, H, .04, 0, y(H / 2), -D / 2, mat.wall);
  for (const side of [-1, 1]) box(root, .04, H, D, side * W / 2, y(H / 2), 0, mat.wall);
  box(root, W, .012, .05, 0, y(H), -D / 2, mat.neon);
  for (const side of [-1, 1]) box(root, .05, .012, D, side * W / 2, y(H), 0, mat.neon);
  for (const [fx, n] of [[.07, 3], [.73, 3]]) for (let i = 0; i < n; i++) {
    const stripe = box(root, .006, .2, .006, at(fx + i * .025, 0)[0], y(.3), -D / 2 + .025, mat.neon);
    stripe.rotation.z = -.7;
  }
  // A neon controller over the PCs and a PS sign in the lounge, as simple glowing outlines.
  const controller = new T.Mesh(new T.TorusGeometry(.045, .005, 6, 24, Math.PI), mat.neon);
  controller.position.set(-W / 2 + .025, y(.36), at(0, .45)[1]); controller.rotation.y = Math.PI / 2; root.add(controller);

  // Columns: grey inside, red outside like the real front.
  for (const [fx, fz] of [[.34, .56], [.65, .56]]) { const [x, z] = at(fx, fz); box(root, .05, H, .05, x, y(H / 2), z, mat.tile); }
  for (const fx of [0, .33, .655, 1]) { const [x] = at(fx, 1); box(root, .07, H + .05, .07, x, y((H + .05) / 2), D / 2, mat.red); }
  // The front: glass doors in the middle bay, rolled-up shutters over all three.
  for (const [a, b] of [[0, .33], [.33, .655], [.655, 1]]) {
    const x = at((a + b) / 2, 1)[0], w = (b - a) * W - .07;
    box(root, w, H * .6, .012, x, y(H * .3), D / 2 - .01, mat.glass);
    const roll = new T.Mesh(new T.CylinderGeometry(.03, .03, w, 16), mat.steel);
    roll.rotation.z = Math.PI / 2; roll.position.set(x, y(H - .3), D / 2 + .03); root.add(roll);
  }
  box(root, .006, H * .56, .006, at(.49, 1)[0], y(H * .28), D / 2 - .004, mat.steel);

  // Washroom, back left: pale tiles, a toilet and a basin.
  {
    const [x0, z0] = at(0, 0), [x1, z1] = at(.24, .2);
    box(root, x1 - x0, .004, z1 - z0, (x0 + x1) / 2, y(.002), (z0 + z1) / 2, mat.tile);
    box(root, x1 - x0 - .08, H * .9, .02, (x0 + x1) / 2 - .04, y(H * .45), z1, mat.tile);
    box(root, .02, H * .9, z1 - z0, x1, y(H * .45), (z0 + z1) / 2, mat.tile);
    box(root, .06, .05, .08, x0 + .06, y(.025), z0 + .08, mat.white);
    box(root, .07, .03, .05, x1 - .08, y(.13), z0 + .04, mat.white);
  }

  // Kitchen, back centre: black panels below, glass above, red neon on every edge, steel inside.
  {
    const [x0, z0] = at(.4, 0), [x1, z1] = at(.66, .43);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
    box(root, w, .17, .02, cx, y(.085), z1, mat.dark);
    box(root, .02, .17, d, x0, y(.085), cz, mat.dark);
    box(root, .02, .17, d, x1, y(.085), cz, mat.dark);
    box(root, w, H - .17, .012, cx, y(.17 + (H - .17) / 2), z1, mat.smoke);
    box(root, .012, H - .17, d, x0, y(.17 + (H - .17) / 2), cz, mat.smoke);
    box(root, .012, H - .17, d, x1, y(.17 + (H - .17) / 2), cz, mat.smoke);
    for (const h of [.005, .17, H]) ring(root, w, d, cx, y(h), cz);
    box(root, w - .06, .14, .1, cx, y(.07), z0 + .07, mat.dark);
    box(root, w - .06, .01, .11, cx, y(.145), z0 + .07, mat.steel);
    box(root, .14, .05, .08, cx + .05, y(.33), z0 + .05, mat.steel);
    box(root, .2, .06, .07, cx - .02, y(.08), cz + .08, mat.steel);
    for (const sx of [-.05, .02]) { const pot = new T.Mesh(new T.CylinderGeometry(.02, .02, .03, 12), mat.steel); pot.position.set(cx + sx, y(.165), z0 + .07); root.add(pot); }
  }

  // PlayStation 5 lounge, back right: two big screens on the right wall, black sofas with red cushions.
  for (const [i, fz] of [.16, .42].entries()) {
    const [, z] = at(1, fz), wallX = W / 2 - .03;
    const tv = box(root, .012, .15, .27, wallX, y(.27), z, mat.dark);
    const picture = new T.Mesh(new T.PlaneGeometry(.25, .135), screen("tv", i + 3));
    picture.rotation.y = -Math.PI / 2; picture.position.x = -.008; tv.add(picture);
    box(root, .06, .05, .3, wallX - .02, y(.025), z, mat.dark);
    box(root, .004, .004, .3, wallX - .052, y(.05), z, mat.neon);
    const ps5 = new T.Group();
    ps5.position.set(wallX - .02, y(.1), z + .11);
    box(ps5, .05, .1, .01, 0, 0, -.012, mat.white);
    box(ps5, .05, .1, .01, 0, 0, .012, mat.white);
    box(ps5, .045, .09, .014, 0, 0, 0, mat.dark);
    root.add(ps5);
    const sofaX = at(.78, 0)[0];
    const sofa = box(root, .1, .05, .26, sofaX, y(.035), z, mat.dark);
    box(sofa, .03, .08, .26, -.05, .05, 0, mat.dark);
    for (const s of [-1, 1]) box(sofa, .1, .06, .02, 0, .02, s * .13, mat.dark);
    for (const s of [-.06, .06]) box(sofa, .015, .04, .05, -.03, .05, s, mat.red);
    box(root, .1, .003, .28, sofaX, y(.001), z, mat.neon).scale.set(1.05, 1, 1.05);
    box(root, .06, .03, .1, at(.88, 0)[0], y(.03), z, mat.dark);
    const pad = box(root, .025, .008, .015, at(.88, 0)[0], y(.05), z - .02, mat.white);
    pad.rotation.y = .4;
  }
  const lounge = new T.Mesh(new T.TorusGeometry(.035, .005, 6, 20), mat.cool);
  lounge.position.set(W / 2 - .025, y(.4), at(0, .29)[1]); lounge.rotation.y = Math.PI / 2; root.add(lounge);

  // Café dining, front right: four wooden tables with four chairs each.
  for (const fx of [.76, .92]) for (const fz of [.7, .9]) {
    const [x, z] = at(fx, fz);
    box(root, .12, .012, .07, x, y(.1), z, mat.wood);
    box(root, .012, .1, .012, x, y(.05), z, mat.dark);
    for (const s of [-1, 1]) for (const cx of [-.03, .03]) chair(root, x + cx, z + s * .07, s > 0 ? Math.PI : 0, mat.wood, .045);
    box(root, .02, .006, .02, x, y(.11), z, mat.ivory);
  }

  // Six gaming PCs on the left: one long desk with a lit partition, three seats each side.
  {
    const [dx] = at(.2, 0), [, z0] = at(0, .26), [, z1] = at(0, .72);
    const len = z1 - z0, cz = (z0 + z1) / 2;
    box(root, .22, .012, len, dx, y(.12), cz, mat.dark);
    box(root, .2, .11, .012, dx, y(.06), z0, mat.dark);
    box(root, .2, .11, .012, dx, y(.06), z1, mat.dark);
    box(root, .01, .16, len, dx, y(.2), cz, mat.dark);
    box(root, .012, .006, len, dx, y(.285), cz, mat.neon);
    box(root, .23, .004, len + .01, dx, y(.126), cz, mat.neon).scale.y = .5;
    for (let i = 0; i < 3; i++) {
      const z = z0 + len * (i + .5) / 3;
      for (const side of [-1, 1]) {
        const monitor = box(root, .012, .085, .13, dx + side * .02, y(.18), z, mat.dark);
        const glow = new T.Mesh(new T.PlaneGeometry(.12, .075), screen("pc", i * 2 + side));
        glow.rotation.y = side * Math.PI / 2; glow.position.x = side * .007; monitor.add(glow);
        const tower = box(root, .05, .09, .035, dx + side * .07, y(.17), z + .055, mat.dark);
        box(tower, .002, .07, .025, -side * .026, 0, 0, mat.neon);
        box(root, .035, .004, .09, dx + side * .06, y(.128), z, mat.dark);
        chair(root, dx + side * .17, z, side > 0 ? -Math.PI / 2 : Math.PI / 2, mat.dark, .065);
        box(root, .02, .02, .002, dx + side * .2, y(.07), z + .033, mat.neon);
      }
    }
  }

  // Merchandise wall on the far left, a small mandir below it, and reception with the cold drinks.
  {
    const x = -W / 2 + .03, [, z0] = at(0, .23), [, z1] = at(0, .52);
    box(root, .04, .3, z1 - z0, x, y(.15), (z0 + z1) / 2, mat.white);
    const colours = [0xd8141e, 0x2f6fd6, 0xffc23a, 0x1d1d1d, 0x3cbf6a, 0xff7a2a];
    for (let row = 0; row < 4; row++) for (let i = 0; i < 6; i++) {
      box(root, .02, .03, .028, x + .012, y(.05 + row * .07), z0 + .03 + i * ((z1 - z0 - .06) / 5), new T.MeshStandardMaterial({ color: colours[(row + i) % colours.length], roughness: .5 }));
    }
    const [, mz] = at(0, .7);
    box(root, .05, .06, .06, x + .01, y(.15), mz, mat.wood);
    box(root, .03, .03, .03, x + .012, y(.195), mz, mat.warm);
    const [rx, rz] = at(.18, .88);
    box(root, .24, .11, .06, rx, y(.055), rz, mat.white);
    box(root, .06, .11, .14, rx - .12, y(.055), rz - .04, mat.white);
    box(root, .25, .004, .065, rx, y(.112), rz, mat.neon).scale.y = .5;
    box(root, .04, .03, .005, rx + .04, y(.13), rz - .01, mat.dark);
    chair(root, rx, rz - .1, 0, mat.dark, .05);
    const [fx, fz] = at(.03, .86);
    const fridge = box(root, .06, .26, .08, fx, y(.13), fz, mat.dark);
    box(fridge, .002, .22, .06, .031, 0, 0, mat.cool);
  }

  // The signboard sits on the facade over the shutters, as on the street, between the red pillars.
  const sign = new T.Group();
  sign.position.set(0, y(H - .05), D / 2 + .05);
  sign.scale.setScalar(.92);
  const loader = new T.TextureLoader();
  const art = loader.load("/brand/signboard.jpg");
  art.colorSpace = T.SRGBColorSpace;
  art.anisotropy = 4;
  textures.push(art);
  const board = new T.Mesh(new T.PlaneGeometry(2.04, .44), new T.MeshBasicMaterial({ map: art, color: 0xe4e4e4 }));
  board.position.z = .016;
  box(sign, 2.1, .5, .03, 0, 0, 0, mat.dark);
  sign.add(board);
  box(sign, 2.12, .03, .05, 0, .262, 0, mat.red);
  box(sign, 2.1, .01, .04, 0, -.257, 0, mat.neon);
  root.add(sign);
  // Soft light from above, so the room reads from the map without washing out.
  const lamp = new T.PointLight(0xffe4da, .45, 2.6, 2);
  lamp.position.set(0, .7, 0);
  root.add(lamp);
  return root;
}

function gaming() {
  const root = new T.Group();
  // A tall PC tower with a glass side and red fans.
  const tower = box(root, .34, .7, .66, -.3, .35, 0, mat.dark);
  const side = box(tower, .005, .6, .56, .172, 0, 0, mat.glass);
  side.renderOrder = 2;
  for (const y of [.18, -.02, -.22]) {
    const fan = new T.Mesh(new T.TorusGeometry(.085, .016, 8, 28), mat.neon);
    fan.position.set(.15, y, .18); fan.rotation.y = Math.PI / 2; tower.add(fan);
  }
  box(tower, .2, .12, .3, .05, .2, -.08, mat.red);
  box(tower, .344, .02, .664, 0, .36, 0, mat.neon);
  // A PlayStation 5 standing beside it: two white wings round a black core.
  const ps = new T.Group();
  ps.position.set(.3, .46, .05);
  for (const s of [-1, 1]) {
    const wing = new T.Mesh(new RoundedBoxGeometry(.06, .9, .52, 3, .025), mat.white);
    wing.position.x = s * .06; ps.add(wing);
  }
  box(ps, .07, .84, .46, 0, 0, 0, mat.dark);
  box(ps, .01, .7, .006, .075, 0, .26, new T.MeshBasicMaterial({ color: 0x8fb5ff }));
  box(root, .34, .04, .3, .3, .02, .05, mat.dark);
  root.add(ps);
  // A controller resting in front.
  const pad = new T.Group();
  pad.position.set(.05, .06, .48); pad.rotation.set(-.2, .4, 0);
  box(pad, .22, .05, .1, 0, 0, 0, mat.white);
  for (const s of [-1, 1]) { const grip = box(pad, .07, .05, .1, s * .1, 0, .06, mat.white); grip.rotation.y = s * .4; }
  box(pad, .08, .052, .05, 0, .002, -.01, mat.dark);
  root.add(pad);
  return root;
}

function mug() {
  const root = new T.Group();
  // Turned like a real mug: an outside, a lip and an inside wall.
  const profile = [[0, 0], [.42, 0], [.46, .04], [.48, .7], [.5, .74], [.46, .76], [.43, .72], [.41, .1], [0, .1]].map(([x, y]) => new T.Vector2(x, y));
  const body = new T.Mesh(new T.LatheGeometry(profile, 48), mat.ivory);
  root.add(body);
  const band = new T.Mesh(new T.CylinderGeometry(.485, .475, .14, 48, 1, true), mat.red);
  band.position.y = .42; root.add(band);
  const coffee = new T.Mesh(new T.CircleGeometry(.415, 48), mat.coffee);
  coffee.rotation.x = -Math.PI / 2; coffee.position.y = .62; root.add(coffee);
  const handle = new T.Mesh(new T.TorusGeometry(.2, .055, 12, 32, Math.PI * 1.2), mat.ivory);
  handle.position.set(.47, .4, 0); handle.rotation.z = -Math.PI * .6; root.add(handle);
  const saucer = new T.Mesh(new T.CylinderGeometry(.7, .6, .05, 48), mat.deep);
  saucer.position.y = -.02; root.add(saucer);
  // Three rings of steam rise and fade, drawn in update().
  const steam = new T.Group();
  for (let i = 0; i < 3; i++) {
    const puff = new T.Mesh(new T.TorusGeometry(.12, .02, 8, 24), new T.MeshBasicMaterial({ color: 0xffe6dc, transparent: true, opacity: .5, depthWrite: false }));
    puff.rotation.x = Math.PI / 2; steam.add(puff);
  }
  steam.position.y = .7; root.add(steam);
  return { root, steam };
}

function stamp() {
  const root = new T.Group();
  const press = new T.Group();
  const base = new T.Mesh(new RoundedBoxGeometry(.66, .16, .66, 3, .03), mat.red);
  base.position.y = .14; press.add(base);
  box(press, .62, .05, .62, 0, .04, 0, mat.dark);
  const neck = new T.Mesh(new T.CylinderGeometry(.09, .13, .3, 24), mat.dark);
  neck.position.y = .37; press.add(neck);
  const knob = new T.Mesh(new T.SphereGeometry(.17, 24, 16), mat.red);
  knob.scale.y = .82; knob.position.y = .62; press.add(knob);
  root.add(press);
  // The mark it left: a red ring with the V, flat on the ground beside it.
  const mark = new T.Group();
  mark.position.set(.68, .01, .32); mark.rotation.x = -Math.PI / 2;
  mark.add(new T.Mesh(new T.RingGeometry(.2, .25, 40), mat.neon));
  for (const s of [-1, 1]) { const arm = box(mark, .05, .26, .004, s * .055, 0, 0, mat.neon); arm.rotation.z = s * .38; }
  root.add(mark);
  return { root, press };
}

function pass() {
  const root = new T.Group();
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 320;
  const ctx = canvas.getContext("2d")!;
  const fill = ctx.createLinearGradient(0, 0, 512, 320);
  fill.addColorStop(0, "#ff4636"); fill.addColorStop(.55, "#b8101b"); fill.addColorStop(1, "#3a0508");
  ctx.fillStyle = fill; ctx.fillRect(0, 0, 512, 320);
  ctx.strokeStyle = "#ffffff33"; ctx.lineWidth = 2;
  for (let i = -320; i < 512; i += 36) { ctx.beginPath(); ctx.moveTo(i, 320); ctx.lineTo(i + 320, 0); ctx.stroke(); }
  ctx.fillStyle = "#fff"; ctx.font = "bold 54px sans-serif"; ctx.fillText("VIRTUX", 34, 86);
  ctx.font = "600 26px sans-serif"; ctx.fillStyle = "#ffe0d8"; ctx.fillText("GAMING PASS", 36, 124);
  ctx.font = "24px monospace"; ctx.fillStyle = "#fff"; ctx.fillText("•••• •••• 2027", 36, 262);
  ctx.fillStyle = "#ffd58a"; ctx.fillRect(400, 150, 72, 54);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const card = new T.Mesh(new RoundedBoxGeometry(1.1, .68, .035, 4, .05), [mat.deep, mat.deep, mat.deep, mat.deep,
    new T.MeshStandardMaterial({ map: texture, roughness: .25, metalness: .35 }), mat.dark]);
  root.add(card);
  const shadow = new T.Mesh(new T.CircleGeometry(.45, 32), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .45, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  return { root, card, shadow, texture };
}

export function createLandmarks(locations: number[][]) {
  const root = new T.Group();
  const textures: T.Texture[] = [];
  // Neon rings still circle the arena, now at street level.
  for (const radius of [1.45, 1.62, 1.74, 2.3]) {
    const ring = new T.Mesh(new T.TorusGeometry(radius, .02, 5, 96), mat.neon);
    ring.rotation.x = Math.PI / 2; ring.position.y = .02;
    root.add(ring);
  }
  root.add(arena(textures));
  const place = (object: T.Object3D, [x, , z]: number[], turn = 0) => { object.position.set(x, 0, z); object.rotation.y = turn; root.add(object); };
  place(gaming(), locations[1], .5);
  const cup = mug(); place(cup.root, locations[2], -.6);
  const press = stamp(); place(press.root, locations[3], .3);
  const card = pass();
  place(card.root, locations[4]);
  card.shadow.position.set(locations[4][0], .012, locations[4][2]);
  root.add(card.shadow);
  textures.push(card.texture);
  function update(t: number) {
    card.card.position.y = .55 + Math.sin(t * 1.3) * .08;
    card.card.rotation.set(-.25 + Math.sin(t * .9) * .06, .4 + Math.sin(t * .5) * .25, .08);
    card.shadow.scale.setScalar(1 - Math.sin(t * 1.3) * .12);
    cup.steam.children.forEach((puff, i) => {
      const k = (t * .35 + i / 3) % 1;
      puff.position.set(Math.sin(k * 6 + i) * .05, k * .55, 0);
      puff.scale.setScalar(.6 + k * .9);
      ((puff as T.Mesh).material as T.MeshBasicMaterial).opacity = .5 * Math.sin(k * Math.PI);
    });
    // The stamp lifts, then presses down every few seconds.
    const beat = (t * .45) % 1;
    press.press.position.y = beat < .8 ? .12 * Math.sin(beat / .8 * Math.PI) : 0;
  }
  function dispose() { textures.forEach(texture => texture.dispose()); }
  return { root, update, dispose };
}
