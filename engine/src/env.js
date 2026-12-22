// Environment kit: rich, layered, living locations.
//   1. Prop packs   dressArea / dressWall / dressRoom: dense, varied dressing per location kind, from one call.
//   2. Depth        foreground(): a framing object between the lens and the subject (parallax on every push).
//   3. Motion       extras, flags, steam, drift, birds, traffic, blinkers, liveScreen: the world keeps moving.
// Every animated thing is instanced or shared and a pure function of time: update(t, camera). Combine them with
// ambience(a, b, ...) and call .update(t, cam) once per frame in the shot (after the camera is placed).
// Rule of the house look: every location shows foreground + middle + background and at least two moving things.
import { THREE, V3, rng, clamp, lerp, canvas, ctex } from './core.js';
import { flat, box, puffTex, lacquer } from './materials.js';
import * as P from './props.js';

// ------------------------------------------------------------------ shared materials (one per colour, never per call)
const MATS = new Map();
export function mat(color, rough = 0.7, o = {}) {
  const key = `${color}|${rough}|${o.metal ?? 0}`;
  if (!MATS.has(key)) MATS.set(key, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: o.metal ?? 0 }));
  return MATS.get(key);
}
const GLOWS = new Map();
export function glow(color, k = 1.6) {
  const key = `${color}|${k}`;
  if (!GLOWS.has(key)) GLOWS.set(key, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false }));
  return GLOWS.get(key);
}
// big centred text on a canvas (the explainer's sign and poster lettering)
export const txt = (g, W, H, s, y, size, col, font = 800, x) => { g.fillStyle = col; g.font = `${font} ${Math.round(size)}px Cap, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x ?? W / 2, y); };
const shadowed = (g) => { g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; };
const cylM = (rt, rb, h, m, seg = 16) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
const put = (m, x, y, z) => { m.position.set(x, y, z); return m; };

// ------------------------------------------------------------------ new props the packs need (y = 0, front +z)
export const EXTRA_PROPS = {
  serverRack(o = {}) {   // tall dark rack with LED rows (blinkers() animates every rack's .leds)
    const s = o.s ?? 1, g = new THREE.Group(), h = 1.5 * s;
    g.add(box(0.7 * s, h, 0.6 * s, mat(0x1b1f2a, 0.4), 0, h / 2, 0, 0.03));
    for (let i = 0; i < 9; i++) g.add(box(0.56 * s, 0.1 * s, 0.01, mat(0x2a3040, 0.5), 0, 0.2 * s + i * 0.14 * s, 0.302 * s));
    const n = 9 * 6, leds = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03 * s, 0.03 * s, 0.01), new THREE.MeshBasicMaterial({ toneMapped: false }), n);
    const M = new THREE.Matrix4(); let k = 0;
    for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) { M.makeTranslation(-0.22 * s + j * 0.04 * s, 0.2 * s + i * 0.14 * s, 0.31 * s); leds.setMatrixAt(k, M); leds.setColorAt(k++, new THREE.Color(j % 3 ? 0x3fb6ff : 0x4dff8a).multiplyScalar(1.6)); }
    leds.userData.seed = o.seed ?? Math.floor(Math.random() * 1e6); leds.userData.noHit = true; g.add(leds); g.leds = leds;
    return shadowed(g);
  },
  coolingUnit() { const g = new THREE.Group(); g.add(box(0.9, 1.1, 0.5, mat(0xd8dde3, 0.5), 0, 0.55, 0, 0.03)); for (let i = 0; i < 6; i++) g.add(box(0.7, 0.03, 0.01, mat(0x6b7480), 0, 0.3 + i * 0.1, 0.252)); return shadowed(g); },
  crates(o = {}) { const g = new THREE.Group(), r = rng(o.seed ?? 3), n = o.n ?? 3; let y = 0; for (let i = 0; i < n; i++) { const w = 0.35 + r() * 0.15; g.add(P.parcel({ w, h: 0.25 + r() * 0.1, d: w, color: [0xc8955a, 0xb98a50, 0xd6a468][i % 3] })); g.children[i].position.set((r() - 0.5) * 0.08, y, (r() - 0.5) * 0.08); g.children[i].rotation.y = (r() - 0.5) * 0.4; y += 0.27; } return g; },
  pallet(o = {}) { const g = new THREE.Group(), m = mat(0xb08a5a, 0.9); for (let i = 0; i < 5; i++) g.add(box(0.12, 0.03, 0.9, m, -0.4 + i * 0.2, 0.11, 0)); for (const z of [-0.4, 0, 0.4]) g.add(box(0.95, 0.09, 0.1, m, 0, 0.045, z)); if (o.load !== false) { const c = EXTRA_PROPS.crates({ seed: o.seed, n: 2 }); c.position.y = 0.125; g.add(c); } return shadowed(g); },
  rackShelf(o = {}) {   // warehouse racking with boxes
    const g = new THREE.Group(), m = mat(0x2f6fe0, 0.5, { metal: 0.3 }), r = rng(o.seed ?? 5), w = o.w ?? 1.8, h = o.h ?? 2.2;
    for (const x of [-w / 2, w / 2]) for (const z of [-0.25, 0.25]) g.add(box(0.05, h, 0.05, m, x, h / 2, z));
    for (let l = 0; l < 3; l++) { const y = 0.15 + l * (h - 0.3) / 2; g.add(box(w, 0.04, 0.55, mat(0xff8a1f, 0.5), 0, y, 0)); for (let x = -w / 2 + 0.25; x < w / 2 - 0.15; x += 0.42) if (r() > 0.2) g.add(box(0.36, 0.22 + r() * 0.15, 0.4, mat([0xc8955a, 0xd6a468, 0xe8e2d2][Math.floor(r() * 3)], 0.9), x, y + 0.14, 0)); }
    return shadowed(g);
  },
  waterCooler() { const g = new THREE.Group(); g.add(box(0.3, 0.9, 0.3, mat(0xeef1f4, 0.4), 0, 0.45, 0, 0.03)); const b = cylM(0.13, 0.13, 0.4, new THREE.MeshPhysicalMaterial({ color: 0x8fd0ff, roughness: 0.05, transmission: 0.5, transparent: true, opacity: 0.75 })); b.position.y = 1.12; g.add(b); return shadowed(g); },
  whiteboard(o = {}) {
    const g = new THREE.Group(); g.add(box(1.4, 0.9, 0.03, mat(0xbfc6d0, 0.3, { metal: 0.4 }), 0, 0, 0));
    const p = P.panel(1.34, 0.84, { draw: o.draw ?? ((c, W, H) => { c.fillStyle = '#fbfbf8'; c.fillRect(0, 0, W, H); c.strokeStyle = '#2f6fe0'; c.lineWidth = 6; c.beginPath(); c.moveTo(40, H - 50); for (let i = 1; i < 7; i++) c.lineTo(40 + i * (W - 80) / 6, H - 50 - Math.pow(i, 1.6) * 14); c.stroke(); txt(c, W, H, o.title ?? 'PLAN', 46, 38, '#d9342b'); }) });
    p.position.z = 0.017; g.add(p); g.board = p; return g;
  },
  clock() { const g = new THREE.Group(); const f = cylM(0.17, 0.17, 0.04, mat(0xffffff, 0.4), 32); f.rotation.x = Math.PI / 2; g.add(f); const r = cylM(0.185, 0.185, 0.035, mat(0x1b1712, 0.4), 32); r.rotation.x = Math.PI / 2; r.position.z = -0.005; g.add(r); g.add(box(0.012, 0.11, 0.01, mat(0x1b1712), 0, 0.05, 0.025)); const mn = box(0.01, 0.14, 0.01, mat(0xd9342b), 0, 0.06, 0.03); g.add(mn); g.hand = mn; return g; },
  poster(o = {}) {
    const w = o.w ?? 0.5, h = o.h ?? 0.7, g = new THREE.Group(), bg = o.bg ?? '#ffd400', fg = o.fg ?? '#16161a';
    g.add(P.panel(w, h, { px: 256, draw: o.draw ?? ((c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = fg; c.fillRect(W * 0.1, H * 0.12, W * 0.8, H * 0.42); txt(c, W, H, o.text ?? 'GO!', H * 0.72, W * 0.2, fg); }) })); return g;
  },
  bench() { const g = new THREE.Group(), w = mat(0xa0683a, 0.8), m = mat(0x2a2d33, 0.5, { metal: 0.4 }); for (let i = 0; i < 3; i++) g.add(box(1.5, 0.04, 0.1, w, 0, 0.42, -0.12 + i * 0.12)); for (let i = 0; i < 2; i++) g.add(box(1.5, 0.1, 0.03, w, 0, 0.6 + i * 0.13, -0.2)); for (const x of [-0.65, 0.65]) g.add(box(0.06, 0.42, 0.4, m, x, 0.21, -0.02)); return shadowed(g); },
  hydrant() { const g = new THREE.Group(), m = mat(0xd9342b, 0.4); g.add(put(cylM(0.1, 0.12, 0.5, m), 0, 0.25, 0)); g.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), m), 0, 0.5, 0)); const n = cylM(0.045, 0.045, 0.3, m); n.rotation.z = Math.PI / 2; n.position.y = 0.35; g.add(n); return shadowed(g); },
  planter(o = {}) { const g = new THREE.Group(); g.add(box(0.9, 0.4, 0.5, mat(0x8a8f98, 0.9), 0, 0.2, 0, 0.03)); const b = P.bush({ r: 0.32, seed: o.seed ?? 1 }); b.position.y = 0.38; g.add(b); return shadowed(g); },
  floorLamp() { const g = new THREE.Group(), m = mat(0x2a2d33, 0.4, { metal: 0.5 }); g.add(put(cylM(0.14, 0.16, 0.03, m), 0, 0.015, 0)); g.add(put(cylM(0.015, 0.015, 1.4, m), 0, 0.72, 0)); g.add(put(cylM(0.12, 0.2, 0.25, glow(0xfff0c8, 1.3), 24), 0, 1.45, 0)); return shadowed(g); },
  labBench(o = {}) {
    const g = new THREE.Group(); g.add(box(1.4, 0.06, 0.6, mat(0x2a2d33, 0.3), 0, 0.82, 0)); g.add(box(1.36, 0.78, 0.56, mat(0xeef1f4, 0.5), 0, 0.4, 0, 0.02));
    const r = rng(o.seed ?? 9), liq = [0x4dff8a, 0x3fb6ff, 0xff4fa3, 0xffd400];
    for (let i = 0; i < 5; i++) { const x = -0.55 + i * 0.27, hh = 0.12 + r() * 0.12; g.add(put(cylM(0.045, 0.06, hh, new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.35 }), 20), x, 0.85 + hh / 2, (r() - 0.5) * 0.2)); g.add(put(cylM(0.04, 0.055, hh * 0.55, glow(liq[i % 4], 1.3), 20), x, 0.85 + hh * 0.28, g.children[g.children.length - 1].position.z)); }
    return shadowed(g);
  },
  speakerStack() { const g = new THREE.Group(); for (let i = 0; i < 2; i++) { g.add(box(0.7, 0.7, 0.55, mat(0x16161a, 0.6), 0, 0.35 + i * 0.72, 0, 0.02)); for (const [y, r] of [[0.48, 0.2], [0.18, 0.09]]) { const c = cylM(r, r, 0.02, mat(0x3a3d44, 0.3), 24); c.rotation.x = Math.PI / 2; c.position.set(0, y + i * 0.72, 0.28); g.add(c); } } return shadowed(g); },
  spotRig(o = {}) { const g = new THREE.Group(), m = mat(0x2a2d33, 0.4, { metal: 0.6 }); g.add(box(2.4, 0.08, 0.08, m, 0, 0, 0)); for (let i = 0; i < 4; i++) { const c = cylM(0.09, 0.13, 0.25, m); c.rotation.x = 0.9; c.position.set(-0.9 + i * 0.6, -0.15, 0.05); g.add(c); g.add(put(cylM(0.085, 0.085, 0.01, glow(o.color ?? 0xfff0c8, 2.2)), -0.9 + i * 0.6, -0.24, 0.15)); } return g; },
  micStand() { const g = new THREE.Group(), m = mat(0x16161a, 0.4, { metal: 0.5 }); g.add(put(cylM(0.15, 0.15, 0.02, m), 0, 0.01, 0)); g.add(put(cylM(0.012, 0.012, 1.35, m), 0, 0.68, 0)); g.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8), mat(0x3a3d44, 0.6)), 0, 1.38, 0.02)); return g; },
  monitorDesk(o = {}) { const g = P.desk(); const top = g.top ?? 0.52; const s = P.screen({ w: 0.42, h: 0.26, lines: o.lines ?? ['DATA'], bg: o.bg ?? '#16243a', fg: '#4dff8a' }); s.position.set(0, top + 0.08, -0.12); g.add(s); g.screen = s; const l = P.laptop(); l.position.set(0.25, top, 0.05); g.add(l); return g; },
};

// ------------------------------------------------------------------ prop packs per location kind
// floor: things that stand on the floor; wall: things that hang on a wall (front +z); words: poster/screen text.
export const PACKS = {
  office:     { floor: ['monitorDesk', 'chair', 'cabinet', 'plant', 'waterCooler', 'shelf', 'bin'], wall: ['whiteboard', 'clock', 'poster', 'frame', 'poster'], words: ['GOALS', 'Q4', 'TEAM', 'GROW', 'FOCUS'] },
  datacenter: { floor: ['serverRack', 'serverRack', 'serverRack', 'coolingUnit', 'crates', 'monitorDesk'], wall: ['screen', 'poster', 'clock'], words: ['ONLINE', 'ZONE A', 'NO FOOD', '99.9%', 'COOL'] },
  street:     { floor: ['streetLamp', 'bench', 'hydrant', 'bin', 'planter', 'mailbox', 'tree', 'bush', 'cone'], wall: ['poster', 'poster', 'clock'], words: ['SALE', 'OPEN', 'CAFE', 'BUS', 'NEW'] },
  home:       { floor: ['sofa', 'tv', 'plant', 'shelf', 'floorLamp', 'table', 'rug'], wall: ['frame', 'frame', 'clock', 'poster'], words: ['HOME', 'LOVE', 'RELAX'] },
  lab:        { floor: ['labBench', 'labBench', 'cabinet', 'monitorDesk', 'shelf', 'plant'], wall: ['whiteboard', 'poster', 'clock', 'screen'], words: ['TEST', 'SAFETY', 'H2O', 'BETA'] },
  stage:      { floor: ['speakerStack', 'micStand', 'speakerStack', 'plant'], wall: ['screen', 'poster', 'poster'], words: ['LIVE', 'LAUNCH', 'NEW', 'WOW'] },
  warehouse:  { floor: ['rackShelf', 'rackShelf', 'pallet', 'pallet', 'crates', 'cone'], wall: ['poster', 'clock', 'poster'], words: ['SHIP IT', 'DOCK 3', 'FAST', 'SAFETY'] },
};
export const PACK_KINDS = Object.keys(PACKS);
const POSTER_COLS = [['#ffd400', '#16161a'], ['#2f6fe0', '#ffffff'], ['#d9342b', '#ffffff'], ['#3fa26b', '#ffffff'], ['#ff8a1f', '#16161a'], ['#7a45e0', '#ffffff']];

// makeItem(name, { seed, words }) -> Group (y = 0, front +z)
export function makeItem(name, o = {}) {
  const r = rng(o.seed ?? 1), words = o.words ?? ['NEW'], word = words[Math.floor(r() * words.length)], pc = POSTER_COLS[Math.floor(r() * POSTER_COLS.length)];
  if (EXTRA_PROPS[name]) {
    if (name === 'poster') return EXTRA_PROPS.poster({ text: word, bg: pc[0], fg: pc[1], w: 0.45 + r() * 0.15, h: 0.6 + r() * 0.2 });
    if (name === 'whiteboard') return EXTRA_PROPS.whiteboard({ title: word });
    if (name === 'monitorDesk') return EXTRA_PROPS.monitorDesk({ lines: [word] });
    return EXTRA_PROPS[name]({ seed: o.seed });
  }
  if (name === 'screen') return P.screen({ w: 0.8, h: 0.46, lines: [word], bg: pc[0], fg: pc[1] });
  if (name === 'frame') return P.frame({ photoOf: { shirt: [0x2f6fe0, 0xd9342b, 0x3fa26b, 0x7a45e0][Math.floor(r() * 4)] } });
  if (name === 'tree' || name === 'bush') return P[name]({ seed: o.seed, h: name === 'tree' ? 3 + r() * 1.5 : undefined });
  if (name === 'streetLamp') return P.streetLamp({ on: o.night ?? false });
  if (!P[name]) throw new Error(`env: no prop '${name}'`);
  return P[name]({ seed: o.seed });
}
const footprint = (g) => { const b = new THREE.Box3().setFromObject(g), s = b.getSize(V3()); return Math.max(0.2, Math.hypot(s.x, s.z) / 2); };

// dressArea(scene, kind, { x0, x1, z0, z1, n, seed, avoid(x, z), yaw: radians toward the camera side, spread, list })
// Scatters the pack's floor items without overlaps. Items face +z (the camera side) +-spread. Returns the items.
export function dressArea(scene, kind, o = {}) {
  const pk = PACKS[kind] || PACKS.office, list = o.list ?? pk.floor, r = rng(o.seed ?? 11), n = o.n ?? 8, out = [], placed = [];
  const holder = new THREE.Group(); holder.name = `${kind} dressing`; scene.add(holder);
  for (let i = 0, tries = 0; out.length < n && tries < n * 30; tries++) {
    const name = list[i % list.length], x = lerp(o.x0 ?? -4, o.x1 ?? 4, r()), z = lerp(o.z0 ?? -4, o.z1 ?? 0, r());
    if (o.avoid && o.avoid(x, z)) continue;
    const it = makeItem(name, { seed: Math.floor(r() * 1e6), words: o.words ?? pk.words, night: o.night }), rad = footprint(it);
    if (placed.some(([px, pz, pr]) => Math.hypot(px - x, pz - z) < pr + rad + 0.08)) continue;
    it.position.set(x, o.y ?? 0, z); it.rotation.y = (o.yaw ?? 0) + (r() - 0.5) * 2 * (o.spread ?? 0.35); it.name = name;
    holder.add(it); out.push(it); placed.push([x, z, rad]); i++;
  }
  if (o.lacquer !== false && kind !== 'street') lacquer(holder);   // one pass: shared materials stay shared
  return out;
}
// dressWall(scene, kind, { x0, x1, z, y: [lo, hi], n, seed, rotY, list }): hangs the pack's wall items on a wall plane
// at depth z (front +z), spaced along x with jittered heights. rotY turns the wall (side walls: +-PI/2 and use x as z).
export function dressWall(scene, kind, o = {}) {
  const pk = PACKS[kind] || PACKS.office, list = o.list ?? pk.wall, r = rng(o.seed ?? 21), n = o.n ?? 5, out = [];
  const x0 = o.x0 ?? -3, x1 = o.x1 ?? 3, [ylo, yhi] = o.y ?? [1.25, 1.9], step = (x1 - x0) / n, grp = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const it = makeItem(list[i % list.length], { seed: Math.floor(r() * 1e6), words: o.words ?? pk.words });
    it.position.set(x0 + step * (i + 0.5) + (r() - 0.5) * step * 0.3, lerp(ylo, yhi, r()), 0.03); it.name = list[i % list.length];
    grp.add(it); out.push(it);
  }
  grp.position.set(o.at?.x ?? 0, 0, o.z ?? -4); grp.rotation.y = o.rotY ?? 0; scene.add(grp);
  return out;
}
// dressRoom(scene, kind, { w, d, h, x, z, seed, density: 0.5..1.5, avoid }): floor along the back and side walls (the
// middle stays free for the action), wall items on the back wall. Pairs with sets/room.js addRoom (same w, d, x, z).
export function dressRoom(scene, kind, o = {}) {
  const w = o.w ?? 8, d = o.d ?? 6, x = o.x ?? 0, z = o.z ?? 0, k = o.density ?? 1, seed = o.seed ?? 31;
  const keepFree = (px, pz) => (Math.abs(px - x) < w * 0.22 && pz > z - d * 0.62) || (o.avoid && o.avoid(px, pz));
  const back = dressArea(scene, kind, { x0: x - w / 2 + 0.5, x1: x + w / 2 - 0.5, z0: z - d + 0.45, z1: z - d + 1.2, n: Math.round(6 * k), seed, avoid: keepFree });
  const left = dressArea(scene, kind, { x0: x - w / 2 + 0.4, x1: x - w / 2 + 1.1, z0: z - d + 1.4, z1: z - 1.2, n: Math.round(2 * k), seed: seed + 1, yaw: Math.PI / 2, avoid: keepFree });
  const right = dressArea(scene, kind, { x0: x + w / 2 - 1.1, x1: x + w / 2 - 0.4, z0: z - d + 1.4, z1: z - 1.2, n: Math.round(2 * k), seed: seed + 2, yaw: -Math.PI / 2, avoid: keepFree });
  const wall = dressWall(scene, kind, { x0: x - w / 2 + 0.4, x1: x + w / 2 - 0.4, z: z - d + 0.02, at: V3(0, 0, 0), n: Math.round(5 * k), seed: seed + 3 });
  return { floor: [...back, ...left, ...right], wall };
}

// ------------------------------------------------------------------ depth: a foreground framing object
// foreground(scene, item | kind name, { side: -1 | 1, dist: 2.3, drop: 0.35, scale }) -> { obj, setFor(plan | {p, l}) }
// Puts the object near one frame edge, `dist` metres in front of the lens at the START of the shot, so every camera
// move gives parallax. Call setFor(plan) once per frame in the shot's update (cheap) when a stage serves several shots.
// Keep it recognisable (film.mjs warns about blobs closer than ~2 m): a plant, a lamp, a railing, a rack, a crate.
export function foreground(scene, item, o = {}) {
  const obj = typeof item === 'string' ? makeItem(item, { seed: o.seed ?? 7 }) : item; scene.add(obj);
  if (o.scale) obj.scale.setScalar(o.scale);
  const fw = V3(), right = V3(), up = V3(0, 1, 0);
  const api = {
    obj,
    setFor(plan, fov = 40) {
      const k = plan.pose ? plan.pose(0) : plan, p = k.p, l = k.l;
      fw.copy(l).sub(p).setY(0).normalize(); right.copy(fw).cross(up).normalize();
      const dist = o.dist ?? 2.3, halfW = Math.tan(((k.fov ?? fov) / 2) * Math.PI / 180) * (9 / 16) * dist;
      obj.position.copy(p).addScaledVector(fw, dist).addScaledVector(right, (o.side ?? 1) * halfW * 0.92); obj.position.y = Math.max(0, p.y - (o.drop ?? 0.35) - 1.0);
      obj.rotation.y = Math.atan2(-fw.x, -fw.z) + (o.turn ?? 0); obj.updateMatrixWorld(true);
      return api;
    },
  };
  if (o.plan) api.setFor(o.plan);
  return api;
}

// ------------------------------------------------------------------ motion: background people (cheap, instanced)
// extras(scene, { paths: [[x0, z0, x1, z1], ...], n, seed, R: 0.2, colors, speed: [0.7, 1.3] })
// Simple far-away walkers in the house shapes (a capsule body in a shirt colour, a white head, two ink legs). They pace
// their path back and forth. Keep them 8 m+ from the lens and behind the action, where the haze and lens blur sit;
// closer extras should be real makeChar() characters.
export function extras(scene, o = {}) {
  const n = o.n ?? 16, r = rng(o.seed ?? 41), R = o.R ?? 0.2, k = R / 0.2, paths = o.paths ?? [[-10, -8, 10, -8]];
  const cols = o.colors ?? [0x2f6fe0, 0xd9342b, 0x3fa26b, 0xffbf0a, 0x7a45e0, 0xff8a1f, 0x1b1d22, 0x5ab0e8, 0xe85a9a];
  const body = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.17 * k, 0.32 * k, 4, 10), new THREE.MeshStandardMaterial({ roughness: 0.7 }), n);
  const head = new THREE.InstancedMesh(new THREE.SphereGeometry(R, 16, 10), mat(0xf8f3ea, 0.6), n);
  const leg = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.025 * k, 0.025 * k, 0.5 * k, 6).translate(0, -0.25 * k, 0), mat(0x2b1a12, 0.8), n * 2);
  for (const m of [body, head, leg]) { m.castShadow = true; m.frustumCulled = false; scene.add(m); }
  const walkers = Array.from({ length: n }, (_, i) => ({ path: paths[i % paths.length], ph: r(), sp: lerp(...(o.speed ?? [0.7, 1.3]), r()), off: (r() - 0.5) * 0.8 }));
  walkers.forEach((w, i) => body.setColorAt(i, new THREE.Color(cols[Math.floor(r() * cols.length)])));
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), S = V3(1, 1, 1), Y = V3(0, 1, 0);
  return {
    update(t) {
      walkers.forEach((w, i) => {
        const [x0, z0, x1, z1] = w.path, L = Math.hypot(x1 - x0, z1 - z0) || 1, s = (w.ph * 2 * L + t * w.sp) % (2 * L), fwd = s < L, u = fwd ? s / L : 2 - s / L;
        const dx = (x1 - x0) / L, dz = (z1 - z0) / L, x = lerp(x0, x1, u) - dz * w.off, z = lerp(z0, z1, u) + dx * w.off, yaw = Math.atan2(fwd ? dx : -dx, fwd ? dz : -dz);
        const ph = t * w.sp * 7 + i, bob = Math.abs(Math.sin(ph)) * 0.03 * k, hip = 0.55 * k + bob;
        q.setFromEuler(e.set(0, yaw, 0)); M.compose(V3(x, hip + 0.3 * k, z), q, S); body.setMatrixAt(i, M);
        M.compose(V3(x, hip + 0.82 * k, z), q, S); head.setMatrixAt(i, M);
        for (const sgn of [-1, 1]) { const qq = new THREE.Quaternion().setFromEuler(e.set(Math.sin(ph) * 0.45 * sgn, yaw, 0, 'YXZ')); M.compose(V3(x + Math.cos(yaw) * 0.08 * sgn * k, hip, z - Math.sin(yaw) * 0.08 * sgn * k), qq, S); leg.setMatrixAt(i * 2 + (sgn > 0 ? 1 : 0), M); }
      });
      for (const m of [body, head, leg]) m.instanceMatrix.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ motion: flags and banners waving
// flags(scene, [{ pos: V3, h: pole height, w, fh, color | draw(g, W, H), yaw }]) -> { update(t) }
export function flags(scene, list = []) {
  const uni = { uTime: { value: 0 } }, items = [];
  for (const f of list) {
    const g = new THREE.Group(), w = f.w ?? 0.9, fh = f.fh ?? 0.55, h = f.h ?? 3;
    g.add(put(cylM(0.03, 0.03, h, mat(0xd8dde3, 0.3, { metal: 0.6 })), 0, h / 2, 0));
    let map = null; if (f.draw) { const c = canvas(256, Math.round(256 * fh / w)); f.draw(c.getContext('2d'), c.width, c.height); map = ctex(c); }
    const m = new THREE.MeshStandardMaterial({ color: map ? 0xffffff : (f.color ?? 0xd9342b), map, roughness: 0.8, side: THREE.DoubleSide });
    m.userData.matte = true;
    m.onBeforeCompile = (sh) => { sh.uniforms.uTime = uni.uTime; sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float k = (position.x + ${(w / 2).toFixed(3)}) / ${w.toFixed(3)}; transformed.z += sin(position.x * 6.0 - uTime * 5.0 + ${(f.seed ?? 0).toFixed(1)}) * 0.08 * k; transformed.y -= k * k * 0.04;`); };
    m.customProgramCacheKey = () => 'flag' + w;
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(w, fh, 16, 4), m); cloth.userData.matte = true; cloth.position.set(w / 2 + 0.03, h - fh / 2 - 0.05, 0); cloth.castShadow = true; g.add(cloth);
    g.position.copy(f.pos); g.rotation.y = f.yaw ?? 0; scene.add(g); items.push(g);
  }
  return { items, update(t) { uni.uTime.value = t; } };
}

// ------------------------------------------------------------------ motion: steam, smoke, dust puffs (soft sprites)
// steam(scene, [{ pos: V3, rate: puffs/s, size, rise: m/s, color, life: s }], { n }) -> { update(t, cam) }
export function steam(scene, sources = [], o = {}) {
  const n = o.n ?? 120, geo = new THREE.PlaneGeometry(1, 1), alpha = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
  geo.setAttribute('aAlpha', alpha);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: puffTex } },
    vertexShader: 'attribute float aAlpha; varying float vA; varying vec2 vUv; void main(){ vA = aAlpha; vUv = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D map; varying float vA; varying vec2 vUv; void main(){ vec4 c = texture2D(map, vUv); gl_FragColor = vec4(vec3(1.0), c.a * vA); }' });
  const mesh = new THREE.InstancedMesh(geo, m, n); mesh.frustumCulled = false; mesh.userData.noHit = true; scene.add(mesh);
  const M = new THREE.Matrix4(), S = V3(), pos = V3();
  return {
    update(t, cam) {
      let i = 0; const per = Math.max(1, Math.floor(n / Math.max(1, sources.length)));
      for (const s of sources) {
        const life = s.life ?? 2.2, rate = s.rate ?? 6, cnt = Math.min(per, Math.ceil(life * rate));
        for (let j = 0; j < cnt && i < n; j++, i++) {
          const age = ((t * rate - j) / rate) % life, a = age < 0 ? age + life : age, u = a / life, sd = j * 12.9898;
          pos.copy(s.pos).add(V3(Math.sin(sd) * 0.15 * u + Math.sin(t + sd) * 0.05, a * (s.rise ?? 0.5), Math.cos(sd) * 0.15 * u));
          const sz = (s.size ?? 0.35) * (0.4 + u * 1.4); S.set(sz, sz, sz);
          M.compose(pos, cam.quaternion, S); mesh.setMatrixAt(i, M); alpha.setX(i, (s.opacity ?? 0.55) * Math.sin(Math.PI * u));
        }
      }
      for (; i < n; i++) { alpha.setX(i, 0); mesh.setMatrixAt(i, M.makeScale(0, 0, 0)); }
      mesh.instanceMatrix.needsUpdate = true; alpha.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ motion: falling or drifting bits
// drift(scene, { area: [x0, x1, y0, y1, z0, z1], n, kind: 'leaves' | 'paper' | 'confetti' | 'dust' | 'snow', seed, speed })
const DRIFT = { leaves: [[0xe0902a, 0xc8642a, 0x9ab84a], 0.09, 0.6], paper: [[0xffffff, 0xf4efe2], 0.12, 0.45], confetti: [[0xffd400, 0xd9342b, 0x2f6fe0, 0x3fa26b, 0xe85a9a], 0.05, 0.9], dust: [[0xfff4d8], 0.015, 0.08], snow: [[0xffffff], 0.03, 0.5] };
export function drift(scene, o = {}) {
  const [cols, size, fall] = DRIFT[o.kind ?? 'leaves'], n = o.n ?? 60, r = rng(o.seed ?? 51), [x0, x1, y0, y1, z0, z1] = o.area ?? [-5, 5, 0, 4, -5, 2];
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(size, size * (o.kind === 'paper' ? 1.3 : 0.7)), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), n);
  mesh.frustumCulled = false; mesh.userData.noHit = true; scene.add(mesh);
  const P0 = Array.from({ length: n }, (_, i) => { mesh.setColorAt(i, new THREE.Color(cols[i % cols.length])); return [lerp(x0, x1, r()), r(), lerp(z0, z1, r()), r() * 6.28, 0.6 + r() * 0.8]; });
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), S = V3(1, 1, 1), sp = o.speed ?? 1;
  return { update(t) {
    P0.forEach(([x, y, z, ph, v], i) => {
      const H = y1 - y0, yy = y1 - (((y * H + t * fall * v * sp) % H) + H) % H;
      e.set(t * 2 * v + ph, t * 1.3 + ph, t * 1.7 * v); q.setFromEuler(e);
      M.compose(V3(x + Math.sin(t * 1.1 * v + ph) * 0.35, yy, z + Math.cos(t * 0.9 + ph) * 0.25), q, S); mesh.setMatrixAt(i, M);
    }); mesh.instanceMatrix.needsUpdate = true;
  } };
}

// ------------------------------------------------------------------ motion: birds circling far away
export function birds(scene, o = {}) {
  const n = o.n ?? 9, r = rng(o.seed ?? 61), c = o.center ?? V3(0, 14, -40), rad = o.radius ?? 8;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0.15, 0, 0, 0, 0, 0, 0, 0.12, 0.5, 0.15, 0, 0, 0, 0, 0, 0, 0.12], 3)); g.computeVertexNormals();
  const mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0x2b2b33, side: THREE.DoubleSide }), n); mesh.frustumCulled = false; mesh.userData.noHit = true; scene.add(mesh);
  const B = Array.from({ length: n }, () => [r() * 6.28, rad * (0.6 + r() * 0.6), (r() - 0.5) * 3, 0.25 + r() * 0.2, r() * 6.28]);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), S = V3();
  return { update(t) { B.forEach(([a0, rr, dy, w, ph], i) => { const a = a0 + t * w; e.set(0, -a, 0); q.setFromEuler(e); const flap = 0.35 + 0.65 * Math.abs(Math.sin(t * 9 + ph)); S.set(0.9, flap, 0.9).multiplyScalar(o.size ?? 0.8); M.compose(V3(c.x + Math.cos(a) * rr, c.y + dy + Math.sin(t * 0.7 + ph) * 0.4, c.z + Math.sin(a) * rr), q, S); mesh.setMatrixAt(i, M); }); mesh.instanceMatrix.needsUpdate = true; } };
}

// ------------------------------------------------------------------ motion: passing cars
// traffic(scene, { lanes: [{ z, dir: 1 | -1, speed: m/s }], x0, x1, perLane, seed, make: (i) => car }) -> { update(t) }
// make defaults to a small tinted-glass car from cars.js (import cost only when used).
export async function traffic(scene, o = {}) {
  const { buildCar, tintGlass, rollWheels, CAR_TYPES } = await import('./cars.js');
  const r = rng(o.seed ?? 71), x0 = o.x0 ?? -60, x1 = o.x1 ?? 60, L = x1 - x0, types = Object.keys(CAR_TYPES), cols = [0x2f6fe0, 0xf2f2f2, 0xd9342b, 0x1b1d22, 0x8f97a6, 0xffbf0a, 0x3fa26b];
  const cars = [];
  for (const ln of o.lanes ?? [{ z: 3, dir: 1, speed: 12 }, { z: 6, dir: -1, speed: 11 }]) for (let i = 0; i < (o.perLane ?? 3); i++) {
    const car = o.make ? o.make(cars.length) : buildCar({ type: types[Math.floor(r() * types.length)], color: cols[Math.floor(r() * cols.length)], interior: false });
    if (!o.make) tintGlass(car); scene.add(car); cars.push({ car, ln, ph: (i + r() * 0.5) / (o.perLane ?? 3) });
  }
  return { cars, update(t) { for (const { car, ln, ph } of cars) { const s = ((ph * L + t * ln.speed) % L + L) % L; car.position.set(ln.dir > 0 ? x0 + s : x1 - s, 0, ln.z); car.rotation.y = ln.dir > 0 ? 0 : Math.PI; rollWheels(car, t * ln.speed); } } };
}

// ------------------------------------------------------------------ motion: blinking LEDs, flickering screens and signs
// blinkers(root): every serverRack .leds under root twinkles (pure function of t)
export function blinkers(root) {
  const L = []; root.traverse((o) => { if (o.isInstancedMesh && o.userData.seed !== undefined && o.instanceColor) L.push([o, o.instanceColor.array.slice()]); });
  return { update(t) { for (const [m, base] of L) { const s = m.userData.seed, a = m.instanceColor.array; for (let i = 0; i < m.count; i++) { const h = Math.sin((i * 12.9898 + s) * 43758.5453 + Math.floor(t * (3 + (i % 5))) * 7.13); const on = (h - Math.floor(h)) > 0.25 ? 1 : 0.15; a[i * 3] = base[i * 3] * on; a[i * 3 + 1] = base[i * 3 + 1] * on; a[i * 3 + 2] = base[i * 3 + 2] * on; } m.instanceColor.needsUpdate = true; } } };
}
// flicker([materials], { seed, rate, min }): neon / screen brightness wobble (MeshBasic colour or Standard emissive)
export function flicker(mats, o = {}) {
  const base = mats.map((m) => (m.emissive && m.emissiveIntensity !== undefined ? m.emissiveIntensity : m.color.clone()));
  return { update(t) { mats.forEach((m, i) => { const h = Math.sin(Math.floor(t * (o.rate ?? 12)) * 91.7 + i * 13 + (o.seed ?? 0)) * 43758.5; const k = (o.min ?? 0.85) + (1 - (o.min ?? 0.85)) * (h - Math.floor(h)); if (typeof base[i] === 'number') m.emissiveIntensity = base[i] * k; else m.color.copy(base[i]).multiplyScalar(k); }); } };
}
// liveScreen(screenProp, draw(g, W, H, t), fps = 6): a screen whose picture keeps changing (tickers, charts, feeds).
// Redraws only when the quantised time changes, so it costs nothing on held frames.
export function liveScreen(scr, draw, fps = 6) {
  let last = null; return { update(t) { const q = Math.floor(t * fps) / fps; if (q === last) return; last = q; scr.draw((g, W, H) => draw(g, W, H, q)); } };
}
// clocks(list of EXTRA_PROPS.clock()): the red hand turns
export function clocks(list) { return { update(t) { for (const c of list) if (c.hand) { c.hand.rotation.z = -t * 0.8; c.hand.position.set(Math.sin(t * 0.8) * 0.06, Math.cos(t * 0.8) * 0.06, 0.03); } } }; }

// ambience(a, b, ...) -> { update(t, cam) }: one call per frame for every moving thing of a location
export function ambience(...items) { const L = items.flat().filter(Boolean); return { items: L, update(t, cam) { for (const it of L) it.update(t, cam); } }; }
