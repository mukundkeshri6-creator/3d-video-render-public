// Sets for "How Amazon Will Win the AI Race?" — shared by the look sheet (lookdev.js) and the video (video.js).
// awsHall(): the AWS server hall, the story's busiest set (house look: saturated wall + band + wainscot, title sign,
// readable wall items, visible lights, patterned floor with an emblem, ceiling, lacquer over everything).
import { THREE, V3, rng, canvas, ctex } from 'engine/core.js';
import { addRoom } from 'engine/sets/room.js';
import { flat, box, lacquer } from 'engine/materials.js';
import { sign, pendant, panel, screen, readable, laptop, drawLabel, cashPile, plant } from 'engine/props.js';
import { MOODS } from 'engine/stage.js';

export const LOOK = {
  indoor: { ink: 1.0, inkWidth: [3.6, 1.6], inkCrease: [48, 62], inkId: 0.6, ao: 0.7, aoRadius: 0.4, bloom: 0.9, vignette: [0.18, 0.42] },
  outdoor: { ink: 0.95, inkWidth: [3.0, 1.4], inkCrease: null, vignette: [0.14, 0.45] },
};
export const withLook = (mood, where = 'indoor') => ({ ...MOODS[mood], name: mood, paint: { ...MOODS[mood].paint, ...LOOK[where] } });

const INK = '#1b1712', ORANGE = '#ff9a1f';

// Raised data-centre floor: 60 cm grey tiles, every other one perforated.
function raisedFloor() {
  const S = 1024, c = canvas(S, S), g = c.getContext('2d'), n = 4, t = S / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    g.fillStyle = (i + j) % 2 ? '#8fb0d8' : '#a9c3e6'; g.fillRect(i * t, j * t, t, t);
    if ((i + j) % 2) { g.fillStyle = 'rgba(60,70,85,0.45)'; for (let x = 18; x < t - 10; x += 22) for (let y = 18; y < t - 10; y += 22) { g.beginPath(); g.arc(i * t + x, j * t + y, 4, 0, 6.29); g.fill(); } }
  }
  g.strokeStyle = '#8d939d'; g.lineWidth = 6; for (let k = 0; k <= S; k += t) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, S); g.moveTo(0, k); g.lineTo(S, k); g.stroke(); }
  return ctex(c, [4, 6]);
}
function ceilingTiles() {
  const c = canvas(512, 512), g = c.getContext('2d'); g.fillStyle = '#c9daf0'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#b9bec8'; g.lineWidth = 6; for (let k = 0; k <= 512; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); }
  return ctex(c, [4, 6]);
}
// Front of a server rack: 1U servers with vents and blinking LEDs (seeded, so each rack differs).
function rackFace(seed, tag) {
  return (g, W, H) => {
    const r = rng(seed); g.fillStyle = '#151a24'; g.fillRect(0, 0, W, H);
    const top = H * 0.07, units = 14, uh = (H * 0.9) / units;
    g.fillStyle = '#f4f1ea'; g.font = `800 ${Math.round(H * 0.035)}px Cap, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(tag, W / 2, top / 2);
    for (let u = 0; u < units; u++) {
      const y = top + u * uh;
      g.fillStyle = u % 5 === 4 ? '#2b3445' : '#222a38'; g.fillRect(W * 0.06, y + uh * 0.08, W * 0.88, uh * 0.84);
      g.fillStyle = '#0d1118'; for (let x = W * 0.3; x < W * 0.86; x += W * 0.035) g.fillRect(x, y + uh * 0.3, W * 0.018, uh * 0.4);   // vents
      const cols = ['#33e07a', '#33e07a', '#3fb6ff', ORANGE];
      for (let k = 0; k < 3; k++) { g.fillStyle = r() < 0.82 ? cols[Math.floor(r() * cols.length)] : '#3a4250'; g.beginPath(); g.arc(W * (0.11 + k * 0.05), y + uh / 2, uh * 0.13, 0, 6.29); g.fill(); }
      g.strokeStyle = INK; g.lineWidth = W * 0.008; g.strokeRect(W * 0.06, y + uh * 0.08, W * 0.88, uh * 0.84);
    }
    g.strokeStyle = INK; g.lineWidth = W * 0.03; g.strokeRect(0, 0, W, H);
  };
}

export function awsHall(scene, o = {}) {
  const w = o.w ?? 4.6, d = o.d ?? 8.5, h = o.h ?? 2.8, KEY = o.key ?? true, KEY2 = o.keyProp ?? true;
  const room = addRoom(scene, { kind: 'empty', w, d, h, wall: 0x1f5fae, floor: 'tile', window: false, light: false, seed: 11 });
  const G = room.group, at = room.at, items = room.items;
  G.traverse((m) => { if (m.isMesh && m.geometry.type === 'PlaneGeometry' && Math.abs(m.rotation.x + Math.PI / 2) < 0.01) m.material = new THREE.MeshStandardMaterial({ map: raisedFloor(), roughness: 0.3 }); });
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d + 0.6), new THREE.MeshStandardMaterial({ map: ceilingTiles(), roughness: 0.9 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, h - 0.002, -d / 2 + 0.3); G.add(ceil);

  // wall layers (back + sides): grey wainscot, orange band, white stripe
  const wain = flat(0x39414f, 0.5), band = flat(0xff9a1f, 0.45), stripe = flat(0xf4f1ea, 0.5);
  G.add(box(w, 0.7, 0.04, wain, 0, 0.35, -d + 0.02)); G.add(box(w, 0.12, 0.02, band, 0, 0.8, -d + 0.012)); G.add(box(w, 0.025, 0.022, stripe, 0, 0.875, -d + 0.013));
  for (const s of [-1, 1]) { G.add(box(0.04, 0.7, d, wain, s * (w / 2 - 0.02), 0.35, -d / 2)); G.add(box(0.02, 0.12, d, band, s * (w / 2 - 0.012), 0.8, -d / 2)); }

  // two rows of racks facing the aisle
  const rackM = flat(0x1c2230, 0.35), RH = 1.55, RD = 0.62, RW = 0.78, AX = 0.95, n = 6;
  const tags = ['NETFLIX-01', 'BANK-07', 'CIA-SECURE', 'AI-TRAIN-3', 'SHOP-42', 'STREAM-9'];
  items.racks = [];
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const z = -1.5 - i * (RW + 0.06), x = s * (AX + RD / 2);
    const rk = box(RD, RH, RW, rackM, x, RH / 2, z, 0.02); G.add(rk);
    G.add(box(RD + 0.02, 0.05, RW + 0.02, flat(0x2b3445, 0.3), x, RH + 0.025, z));
    const f = panel(RW * 0.92, RH * 0.94, { glow: true, px: 384, draw: rackFace(i * 7 + (s > 0 ? 50 : 3), tags[(i + (s > 0 ? 3 : 0)) % tags.length]) });
    f.material.color.setScalar(1.25); f.rotation.y = -s * Math.PI / 2; f.position.set(s * (AX - 0.005), RH / 2, z); G.add(f); items.racks.push(f);
  }
  // cable trays (yellow) and glowing strip lights along the aisle
  const tray = flat(0xf2c230, 0.4);
  for (const s of [-1, 1]) G.add(box(0.28, 0.05, d - 1.2, tray, s * (AX + RD / 2), RH + 0.45, -d / 2 - 0.3));
  for (let i = 0; i < 4; i++) { const strip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 1.1), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xeaf2ff).multiplyScalar(1.7), toneMapped: false })); strip.position.set(0, h - 0.03, -1.4 - i * 1.7); G.add(strip); }
  for (const z of [-2.0, -3.4]) { const p = pendant({ color: 0xff9a1f, r: 0.22, cord: 0.35, intensity: 6, range: 5 }); p.position.set(0, h, z); G.add(p); }
  const fill = new THREE.PointLight(0xeaf0ff, 9, 10, 1.2); fill.position.set(0, h * 0.6, -0.6); G.add(fill);

  // hanging row signs (the "who runs on AWS" gag), readable down the aisle
  items.signs = [];
  [['NETFLIX', -1, -2.2, '#d9342b'], ['BANKS', 1, -2.2, '#2f7d4a'], ['CIA', -1, -4.6, '#1d2f6b'], ['AI TRAINING', 1, -4.6, '#7a45e0']].forEach(([t, s, z, bg]) => {
    const sg = sign(t, { post: false, w: 0.62, h: 0.2, bg, fg: '#ffffff', key: KEY }); sg.position.set(s * 0.58, RH + 0.32, z); G.add(sg); items.signs.push(sg);
  });

  // back wall: title, big screen with the globe stat, the master plan poster, door, clock, alarm
  const title = sign('AWS · THE CLOUD', { post: false, w: 1.6, h: 0.28, bg: ORANGE, fg: '#1b1712', key: KEY }); title.position.set(0, h - 0.18, -d + 0.03); G.add(title); items.title = title;
  const scr = screen({ w: 1.3, h: 0.72, draw: (g, W, H) => {
    g.fillStyle = '#0e1a33'; g.fillRect(0, 0, W, H);
    const cx = W * 0.27, cy = H * 0.5, R = H * 0.36; g.fillStyle = '#1f6fd6'; g.beginPath(); g.arc(cx, cy, R, 0, 6.29); g.fill();
    g.fillStyle = '#33c07a'; [[-0.3, -0.2, 0.32, 0.22], [0.25, 0.1, 0.28, 0.35], [-0.1, 0.45, 0.22, 0.14]].forEach(([dx, dy, rx, ry]) => { g.beginPath(); g.ellipse(cx + dx * R, cy + dy * R, rx * R, ry * R, 0.4, 0, 6.29); g.fill(); });
    g.strokeStyle = ORANGE; g.lineWidth = H * 0.02; g.beginPath(); g.ellipse(cx, cy, R * 1.25, R * 0.35, -0.3, 0, 6.29); g.stroke();
    g.fillStyle = ORANGE; g.font = `800 ${Math.round(H * 0.2)}px Cap, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('1/3', W * 0.56, H * 0.36);
    g.fillStyle = '#ffffff'; g.font = `800 ${Math.round(H * 0.075)}px Cap, sans-serif`; g.fillText("OF THE WORLD'S", W * 0.56, H * 0.56); g.fillText('CLOUD', W * 0.56, H * 0.66);
  } });
  scr.position.set(0.55, 1.35, -d + 0.04); G.add(scr); items.screen = scr; readable(scr.children[1], '1/3 OF THE WORLD\'S CLOUD', { key: KEY });
  const plan = panel(0.5, 0.66, { draw: (g, W, H) => {
    g.fillStyle = '#f4ead2'; g.fillRect(0, 0, W, H); g.fillStyle = '#d9342b'; g.fillRect(0, 0, W, H * 0.16);
    g.fillStyle = '#fff'; g.font = `800 ${Math.round(H * 0.07)}px Cap, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('THE MASTER PLAN', W / 2, H * 0.08);
    g.textAlign = 'left'; g.fillStyle = INK; g.font = `800 ${Math.round(H * 0.06)}px Cap, sans-serif`;
    ['1. SELL BOOKS', '2. SELL EVERYTHING', '3. RENT THE INTERNET', '4. WIN AI'].forEach((l, i) => { g.fillText(l, W * 0.08, H * (0.28 + i * 0.16)); g.strokeStyle = i < 3 ? '#2f9e4a' : '#d9342b'; g.lineWidth = W * 0.02;
      if (i < 3) { g.beginPath(); g.moveTo(W * 0.84, H * (0.28 + i * 0.16)); g.lineTo(W * 0.88, H * (0.31 + i * 0.16)); g.lineTo(W * 0.95, H * (0.23 + i * 0.16)); g.stroke(); } else { g.strokeRect(W * 0.83, H * (0.24 + i * 0.16), W * 0.11, H * 0.08); } });
    g.strokeStyle = INK; g.lineWidth = W * 0.03; g.strokeRect(0, 0, W, H); } });
  plan.position.set(-0.4, 1.55, -d + 0.03); G.add(plan); items.plan = readable(plan, 'THE MASTER PLAN', { key: KEY });
  const jamb = flat(0x39414f, 0.4); G.add(box(0.7, 1.45, 0.03, flat(0xdfe6ea, 0.4), 1.45, 0.725, -d + 0.03));
  G.add(box(0.05, 1.5, 0.06, jamb, 1.08, 0.75, -d + 0.04)); G.add(box(0.05, 1.5, 0.06, jamb, 1.82, 0.75, -d + 0.04)); G.add(box(0.79, 0.05, 0.06, jamb, 1.45, 1.48, -d + 0.04));
  const auth = sign('AUTHORIZED ONLY', { post: false, w: 0.5, h: 0.12, bg: '#d9342b', fg: '#ffffff' }); auth.position.set(1.45, 1.2, -d + 0.05); G.add(auth);
  G.add(box(0.1, 0.13, 0.05, new THREE.MeshStandardMaterial({ color: 0xd9342b, roughness: 0.3 }), -1.0, 1.25, -d + 0.04));
  const clock = panel(0.3, 0.3, { draw: (g, W) => { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(W / 2, W / 2, W * 0.47, 0, 6.29); g.fill(); g.strokeStyle = INK; g.lineWidth = W * 0.05; g.stroke();
    g.lineWidth = W * 0.035; g.lineCap = 'round'; g.beginPath(); g.moveTo(W / 2, W / 2); g.lineTo(W / 2, W * 0.2); g.moveTo(W / 2, W / 2); g.lineTo(W * 0.7, W * 0.58); g.stroke(); } });
  clock.material.transparent = true; clock.position.set(-1.0, 1.95, -d + 0.03); G.add(clock);

  // foreground: an engineer's cart with a laptop (UPTIME) and a crate of TRAINIUM chips; a fire extinguisher
  const cart = new THREE.Group(), cartM = flat(0x9aa3b0, 0.3);
  cart.add(box(0.5, 0.03, 0.34, cartM, 0, 0.5, 0)); cart.add(box(0.5, 0.03, 0.34, cartM, 0, 0.18, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cart.add(box(0.025, 0.5, 0.025, cartM, sx * 0.23, 0.27, sz * 0.15));
  const lap = laptop ? laptop() : null; if (lap) { lap.position.set(-0.08, 0.515, 0); lap.rotation.y = 0.25; cart.add(lap); }
  const crate = box(0.2, 0.12, 0.16, flat(0xff9a1f, 0.4), 0.15, 0.58, 0.02); cart.add(crate);
  const lbl = panel(0.18, 0.08, { draw: (g, W, H) => drawLabel(g, W, H, 'TRAINIUM', { bg: '#1b1712', fg: ORANGE, border: false, fit: 0.86 }) });
  lbl.position.set(0.15, 0.58, 0.101); cart.add(lbl); readable(lbl, 'TRAINIUM', { key: KEY2, on: crate }); items.trainium = lbl;
  cart.position.set(0.3, 0, -1.2); cart.rotation.y = -0.3; G.add(cart); items.cart = cart;
  const ext = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.38, 20), new THREE.MeshStandardMaterial({ color: 0xd9342b, roughness: 0.3 })); ext.position.set(-AX + 0.08, 0.19, -1.0); G.add(ext);

  // floor emblem: an orange ring with AWS in the aisle
  const em = canvas(512, 512), eg = em.getContext('2d'); eg.fillStyle = ORANGE; eg.beginPath(); eg.arc(256, 256, 250, 0, 6.29); eg.fill(); eg.fillStyle = '#1b1712'; eg.beginPath(); eg.arc(256, 256, 205, 0, 6.29); eg.fill();
  eg.fillStyle = ORANGE; eg.font = '800 150px Cap, sans-serif'; eg.textAlign = 'center'; eg.textBaseline = 'middle'; eg.fillText('AWS', 256, 236);
  const decal = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshStandardMaterial({ map: ctex(em), transparent: true, roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -4 })); decal.rotation.x = -Math.PI / 2; decal.position.set(0, 0.003, -3.3); G.add(decal);

  at.aisle = V3(0, 0, -2.4); at.cart = cart.getWorldPosition(V3()); at.screen = scr.getWorldPosition(V3());
  lacquer(G);
  return room;
}

// ------------------------------------------------------------------ Bezos's throne office at Amazon HQ (Seattle)
// Glass wall onto the Spheres and the Amazon towers, a gold throne on a dais, red carpet, cash piles, a NET WORTH
// screen that ticks up (o.worth(t) -> dollars), a gold AMAZON wall logo, pendants. Throne seat at `at.seat` (world).
function hqView() {
  const W = 2048, H = 1024, c = canvas(W, H), g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#5fb3ff'); sky.addColorStop(1, '#cfeaff'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,0.9)'; for (const [x, y, s] of [[300, 160, 1], [1250, 120, 1.3], [1750, 220, 0.9]]) { for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x + k * 60 * s, y + (k % 2) * 14, 80 * s, 44 * s, 0, 0, 6.29); g.fill(); } }
  // distant skyline
  const r = rng(21); g.fillStyle = '#9cc4e8'; for (let x = 0; x < W; x += 70) { const h = 180 + r() * 260; g.fillRect(x, H * 0.72 - h, 62, h + 300); }
  // Space Needle (left)
  g.fillStyle = '#7ea6cc'; g.fillRect(250, 330, 14, 460); g.fillRect(236, 470, 42, 10); g.beginPath(); g.ellipse(257, 320, 120, 24, 0, 0, 6.29); g.fill(); g.beginPath(); g.moveTo(257, 210); g.lineTo(270, 296); g.lineTo(244, 296); g.fill();
  // two Amazon towers with the logo
  for (const [x, w, h] of [[1380, 300, 640], [1720, 240, 520]]) {
    g.fillStyle = '#3d6f9e'; g.fillRect(x, H - h, w, h); g.fillStyle = '#9fd0f5';
    for (let yy = H - h + 90; yy < H; yy += 44) for (let xx = x + 16; xx < x + w - 20; xx += 34) g.fillRect(xx, yy, 22, 28);
    g.fillStyle = '#16243a'; g.fillRect(x + 10, H - h + 12, w - 20, 62); g.fillStyle = '#ffffff'; g.font = `800 ${Math.round(w * 0.17)}px Cap, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('amazon', x + w / 2, H - h + 40);
    g.strokeStyle = ORANGE; g.lineWidth = 6; g.beginPath(); g.arc(x + w / 2, H - h + 20, w * 0.3, 0.75, 2.4); g.stroke();
  }
  // the Spheres: three glass domes with a pentagon grid and jungle inside
  for (const [x, rr] of [[700, 300], [1000, 380], [1260, 260]]) {
    const cy = H + 40; g.save(); g.beginPath(); g.arc(x, cy, rr, Math.PI, 0); g.closePath(); g.clip();
    g.fillStyle = '#a8e0e8'; g.fillRect(x - rr, cy - rr, rr * 2, rr); g.fillStyle = '#3f9a4a'; for (let k = 0; k < 14; k++) { g.beginPath(); g.arc(x - rr + k * rr / 7, cy - 30 - (k % 3) * 40, 70, 0, 6.29); g.fill(); }
    g.strokeStyle = '#e8f6fa'; g.lineWidth = 5; for (let a = 0; a < 12; a++) { g.beginPath(); g.moveTo(x, cy); g.lineTo(x + Math.cos(Math.PI + a * Math.PI / 11) * rr, cy + Math.sin(Math.PI + a * Math.PI / 11) * rr); g.stroke(); }
    for (let k = 1; k < 5; k++) { g.beginPath(); g.arc(x, cy, rr * k / 5, Math.PI, 0); g.stroke(); }
    g.restore(); g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.arc(x, cy, rr, Math.PI, 0); g.stroke();
  }
  return ctex(c);
}

export function bezosOffice(scene, o = {}) {
  const w = 5.6, d = 5.0, h = 3.4;
  const room = addRoom(scene, { kind: 'empty', w, d, h, wall: 0x1d2b45, floor: 'wood', window: false, light: true, seed: 31 });
  const G = room.group;
  const gold = flat(0xe2ac2e, 0.25), velvet = flat(0xb3182c, 0.7), dark = flat(0x16161c, 0.4), marble = flat(0xece6dc, 0.2);
  // glass wall: painted view + mullions
  const view = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.2, h - 0.35), new THREE.MeshBasicMaterial({ map: hqView(), toneMapped: false })); view.position.set(0, h / 2 + 0.05, -d + 0.03); G.add(view);
  for (let x = -w / 2 + 0.1; x <= w / 2; x += (w - 0.2) / 4) G.add(box(0.07, h, 0.06, dark, x, h / 2, -d + 0.07));
  G.add(box(w, 0.08, 0.06, dark, 0, 0.2, -d + 0.07)); G.add(box(w, 0.08, 0.06, dark, 0, h - 0.12, -d + 0.07));
  // dais + red carpet
  const zc = -d + 1.5;
  G.add(box(2.6, 0.12, 2.0, marble, 0, 0.06, zc - 0.1)); G.add(box(1.9, 0.12, 1.4, marble, 0, 0.18, zc - 0.2));
  G.add(box(2.62, 0.03, 2.02, gold, 0, 0.125, zc - 0.1)); G.add(box(1.92, 0.03, 1.42, gold, 0, 0.245, zc - 0.2));
  G.add(box(1.0, 0.012, 4.2, velvet, 0, 0.006, zc + 2.6));
  // throne (seat top at dais + 0.36, facing +z)
  const T = new THREE.Group(); T.position.set(0, 0.24, zc); G.add(T);
  T.add(box(0.78, 0.1, 0.62, gold, 0, 0.27, 0)); T.add(box(0.7, 0.08, 0.56, velvet, 0, 0.34, 0.01));
  for (const x of [-0.34, 0.34]) for (const z of [-0.26, 0.26]) T.add(box(0.07, 0.24, 0.07, gold, x, 0.12, z));
  for (const x of [-0.42, 0.42]) { T.add(box(0.1, 0.08, 0.6, gold, x, 0.55, 0.02)); T.add(box(0.08, 0.26, 0.08, gold, x, 0.41, 0.26)); }
  T.add(box(0.86, 1.3, 0.1, gold, 0, 0.95, -0.33)); T.add(box(0.66, 1.05, 0.06, velvet, 0, 0.92, -0.27));
  const crest = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 10, 40, Math.PI * 0.8), flat(0xff9a1f, 0.3)); crest.rotation.z = Math.PI * 1.1; crest.position.set(0, 1.72, -0.33); T.add(crest);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), gold); for (const x of [-0.43, 0.43]) { const b = ball.clone(); b.position.set(x, 1.62, -0.33); T.add(b); }
  // AMAZON gold wall logo (right wall) and NET WORTH screen (left wall)
  const logo = panel(1.9, 0.62, { draw: (g, W, H) => { g.fillStyle = '#16161c'; g.fillRect(0, 0, W, H); g.fillStyle = '#f2c14e'; g.font = `800 ${H * 0.5}px Cap, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('amazon', W / 2, H * 0.42);
    g.strokeStyle = ORANGE; g.lineWidth = H * 0.07; g.beginPath(); g.arc(W / 2, H * 0.2, W * 0.3, 0.75, 2.4); g.stroke(); g.strokeStyle = '#f2c14e'; g.lineWidth = H * 0.05; g.strokeRect(0, 0, W, H); } });
  logo.position.set(w / 2 - 0.03, 2.05, -2.6); logo.rotation.y = -Math.PI / 2; G.add(logo);
  const worth = o.worth || (() => 200e9);
  let shown = -1;
  const scr = screen({ w: 1.7, h: 0.9, draw: (g, W, H) => {} });
  const paint = (v) => scr.draw((g, W, H) => {
    g.fillStyle = '#0b1a2e'; g.fillRect(0, 0, W, H); g.fillStyle = '#7fd1ff'; g.font = `800 ${H * 0.13}px Cap, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('NET WORTH', W / 2, H * 0.22);
    g.fillStyle = '#4dff8a'; g.font = `800 ${H * 0.2}px Cap, sans-serif`; g.fillText('$' + Math.round(v).toLocaleString('en-US'), W / 2, H * 0.55);
    g.fillStyle = '#4dff8a'; g.font = `800 ${H * 0.11}px Cap, sans-serif`; g.fillText('▲ RICHEST ON EARTH', W / 2, H * 0.82); });
  paint(worth(0)); scr.position.set(-w / 2 + 0.05, 1.45, -2.4); scr.rotation.y = Math.PI / 2; G.add(scr);
  readable(scr.children[1], 'NET WORTH', { key: o.key ?? true });
  // cash piles, parcels, plants, pendants
  for (const [x, z, s] of [[-1.1, zc + 0.1, 1], [1.15, zc + 0.05, 0.85]]) { const p = cashPile({ r: 0.32 * s, h: 0.5 * s, n: 60 }); p.position.set(x, 0.12, z); G.add(p); }
  for (const x of [-2.2, 2.2]) { const pl = plant(); pl.position.set(x, 0, -d + 0.5); G.add(pl); }
  for (const x of [-1.3, 1.3]) { const pd = pendant({ color: 0xf2c14e, on: true, intensity: 7 }); pd.position.set(x, h, -2.2); G.add(pd); }
  lacquer(G);
  return { group: G, seat: V3(0, 0.24 + 0.36, zc + 0.02), throneZ: zc, tick: (t) => { const v = worth(t); if (Math.abs(v - shown) > 1e6) { shown = v; paint(v); } } };
}

// Falling banknotes inside a scene (a pure function of time): u = seconds since the rain started.
export function cashRain(scene, tex, o = {}) {
  const n = o.n ?? 160, area = o.area ?? [-1.6, 1.6, -4.6, -1.2], top = o.top ?? 3.2;
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.17, 0.075), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, toneMapped: false, transparent: true, alphaTest: 0.05 }), n);
  m.frustumCulled = false; scene.add(m);
  const r = rng(o.seed ?? 3), B = []; for (let i = 0; i < n; i++) B.push({ x: area[0] + r() * (area[1] - area[0]), z: area[2] + r() * (area[3] - area[2]), d: r() * 1.2, v: 0.9 + r() * 0.7, ax: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), ph: r() * 6.28, sw: r() * 6.28 });
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  return { update(u) {
    for (let i = 0; i < n; i++) { const b = B[i], k = u - b.d;
      if (u < 0 || k < 0) { M.makeScale(0, 0, 0); m.setMatrixAt(i, M); continue; }
      const y = Math.max(0.02, top - b.v * k); p.set(b.x + 0.12 * Math.sin(k * 3 + b.sw), y, b.z + 0.08 * Math.cos(k * 2.4 + b.sw));
      q.setFromAxisAngle(b.ax, b.ph + (y > 0.03 ? k * 5 : 0)); s.setScalar(y > 0.03 ? 1 : 0.9); M.compose(p, q, s); m.setMatrixAt(i, M); }
    m.instanceMatrix.needsUpdate = true; } };
}
