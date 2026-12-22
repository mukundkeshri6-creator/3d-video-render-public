// Promoted from examples/amazon_ai_race/race.js (Dec 2026). Sponsor board texts are options of raceTrack().
// Race track (setups 1–5): a red running track along +x, a packed grandstand on the far (-z) side, sponsor boards,
// a finish gantry, floodlights and trees. Plus the go-kart and the shopping cart props.
import { THREE, V3, rng, canvas, ctex } from '../core.js';
import { flat, box, lacquer, M, grassTex, blobShadow } from '../materials.js';
import { panel, drawLabel } from '../props.js';
import { forest } from '../scenery.js';

const INK = '#1b1712';
export const LANES = [2.1, 0.7, -0.7, -2.1];   // lane centres (z); camera side is +z

function trackTex() {
  const W = 512, H = 1024, c = canvas(W, H), g = c.getContext('2d'), r = rng(5);
  g.fillStyle = '#c4543c'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(90,25,15,0.18)' : 'rgba(255,190,160,0.14)'; g.fillRect(r() * W, r() * H, 2, 2); }
  g.fillStyle = '#f4f1ea'; for (let k = 1; k < 4; k++) g.fillRect(0, (H / 4) * k - 5, W, 10);   // lane lines (H spans the 6 m width)
  g.fillRect(0, 0, W, 12); g.fillRect(0, H - 12, W, 12);
  return ctex(c, [40, 1]);
}
function crowd(scene, { x0, x1, z0, rows, seed }) {
  const r = rng(seed), n = Math.floor((x1 - x0) / 0.42) * rows;
  const bodyG = new THREE.CapsuleGeometry(0.11, 0.16, 4, 8), headG = new THREE.SphereGeometry(0.11, 12, 10);
  const bodies = new THREE.InstancedMesh(bodyG, new THREE.MeshStandardMaterial({ roughness: 0.6 }), n), heads = new THREE.InstancedMesh(headG, flat(0xf6efe0, 0.7), n);
  const cols = [0xe0574a, 0x2f7de0, 0xf2c230, 0x31a36b, 0x7a45e0, 0xff9a1f, 0xf4f1ea, 0x2b2f3a], m = new THREE.Matrix4(), col = new THREE.Color();
  let i = 0;
  for (let row = 0; row < rows; row++) for (let x = x0; x < x1 && i < n; x += 0.42, i++) {
    const y = 0.55 + row * 0.45, z = z0 - row * 0.7, jx = x + (r() - 0.5) * 0.12;
    m.makeTranslation(jx, y + 0.2, z); bodies.setMatrixAt(i, m); bodies.setColorAt(i, col.setHex(cols[Math.floor(r() * cols.length)]));
    m.makeTranslation(jx, y + 0.5 + r() * 0.03, z); heads.setMatrixAt(i, m);
  }
  bodies.count = heads.count = i; bodies.castShadow = true; scene.add(bodies, heads);
}
function board(text, bg, fg, w = 2.4, h = 0.5) { return panel(w, h, { draw: (g, W, H) => { drawLabel(g, W, H, text, { bg, fg, border: false }); g.strokeStyle = INK; g.lineWidth = H * 0.06; g.strokeRect(0, 0, W, H); } }); }

export function raceTrack(scene, o = {}) {
  const G = new THREE.Group(); scene.add(G);
  const x0 = o.x0 ?? -60, x1 = o.x1 ?? 120, len = x1 - x0, xc = (x0 + x1) / 2;
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(400, 160), new THREE.MeshStandardMaterial({ map: ctex(grassTex({ hue: 105, light: 46, seed: 3 }), [60, 24]), roughness: 0.95 }));
  grass.rotation.x = -Math.PI / 2; grass.position.set(xc, -0.01, 0); grass.receiveShadow = true; grass.userData.matte = true; scene.add(grass);
  const track = new THREE.Mesh(new THREE.PlaneGeometry(len, 6.4), new THREE.MeshStandardMaterial({ map: trackTex(), roughness: 0.7 }));
  track.rotation.x = -Math.PI / 2; track.position.set(xc, 0.002, 0); track.receiveShadow = true; G.add(track);
  // kerbs: red/white blocks on both edges
  const kR = flat(0xd9342b, 0.4), kW = flat(0xf4f1ea, 0.4);
  for (const z of [3.35, -3.35]) for (let x = x0, k = 0; x < x1; x += 1, k++) G.add(box(1, 0.06, 0.3, k % 2 ? kR : kW, x + 0.5, 0.03, z));
  // fence with sponsor boards along the far edge
  // o.boards: [[text, bg, fg], ...] sponsor boards; o.banner: the finish banner text
  const SP = o.boards ?? [['RACE', '#f4f1ea', '#111111'], ['GO', '#2f6fd6', '#ffffff'], ['FAST', '#111111', '#ffffff'], ['FINISH', '#f2c230', '#1d2f6b'], ['WIN', '#ff9a1f', '#16243a']];
  for (let x = x0 + 2, k = 0; x < x1; x += 2.6, k++) { const b = board(...SP[k % SP.length]); b.position.set(x, 0.42, -3.9); G.add(b); G.add(box(2.5, 0.06, 0.06, flat(0x39414f, 0.4), x, 0.7, -3.92)); }
  // grandstand: stepped tiers, a roof, a packed crowd
  const tierM = flat(0x8a93a3, 0.5), seatM = flat(0x2f7de0, 0.45);
  for (let row = 0; row < 7; row++) { G.add(box(len * 0.6, 0.45, 0.7, tierM, 20, 0.225 + row * 0.45, -4.8 - row * 0.7)); G.add(box(len * 0.6, 0.08, 0.5, seatM, 20, 0.5 + row * 0.45, -4.75 - row * 0.7)); }
  G.add(box(len * 0.6, 0.12, 6, flat(0xf4f1ea, 0.4), 20, 4.6, -7.2)); for (let x = -30; x <= 70; x += 10) G.add(box(0.14, 4.6, 0.14, flat(0x39414f, 0.4), x, 2.3, -9.6));
  crowd(scene, { x0: -32, x1: 72, z0: -4.8, rows: 7, seed: 9 });
  const banner = board(o.banner ?? 'THE RACE', '#1d2f6b', '#f2c230', 6, 0.9); banner.position.set(12, 4.1, -4.1); G.add(banner);
  // finish gantry over the track
  const gx = o.finish ?? 34, post = flat(0x39414f, 0.4);
  for (const z of [3.7, -3.7]) G.add(box(0.25, 3.4, 0.25, post, gx, 1.7, z));
  const fin = panel(7.6, 0.9, { draw: (g, W, H) => { const s = H / 2; for (let i = 0; i < W / s; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#fff'; g.fillRect(i * s, j * s, s, s); }
    g.fillStyle = '#f2c230'; g.fillRect(W * 0.3, 0, W * 0.4, H); g.fillStyle = '#1d2f6b'; g.font = `800 ${H * 0.6}px Cap, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FINISH', W / 2, H / 2 + 3);
    g.strokeStyle = INK; g.lineWidth = H * 0.08; g.strokeRect(0, 0, W, H); } });
  fin.position.set(gx - 0.14, 3.2, 0); fin.rotation.y = -Math.PI / 2; G.add(fin);
  const fin2 = fin.clone(); fin2.rotation.y = Math.PI / 2; fin2.position.x = gx + 0.14; G.add(fin2);
  // floodlight towers with glowing lamp heads
  for (const x of [-20, 10, 40, 70]) {
    G.add(box(0.2, 7, 0.2, post, x, 3.5, -11)); G.add(box(1.6, 0.8, 0.2, flat(0x2b3445, 0.4), x, 7.2, -10.9));
    for (let k = 0; k < 4; k++) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.15, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff4d6).multiplyScalar(1.6), toneMapped: false })); l.position.set(x - 0.55 + k * 0.37, 7.2, -10.78); G.add(l); }
  }
  forest(scene, { area: [x0, x1, -40, -14], count: 90, seed: 4 });
  forest(scene, { area: [x0, x1, 14, 40], count: 40, seed: 7 });
  lacquer(G);
  return { group: G };
}

// Go-kart: body colour, nose text, stripe colours. Driver sits at seat (local), facing +x.
export function goKart({ color = 0xf2f2f2, text = 'KART', fg = '#111', bg = '#fff', stripes = [] } = {}) {
  const g = new THREE.Group(), body = flat(color, 0.35);
  g.add(box(1.3, 0.16, 0.8, body, 0, 0.17, 0, 0.05));
  g.add(box(0.45, 0.14, 0.62, body, 0.78, 0.15, 0, 0.05));                    // nose
  g.add(box(0.12, 0.42, 0.56, flat(0x2b2f3a, 0.4), -0.42, 0.4, 0, 0.04));     // seat back
  stripes.forEach((c, i) => g.add(box(1.32, 0.02, 0.07, flat(c, 0.4), 0, 0.255, -0.18 + i * 0.12)));
  const plate = panel(0.6, 0.16, { draw: (c, W, H) => drawLabel(c, W, H, text, { bg, fg, border: false }) });
  plate.position.set(1.005, 0.16, 0); plate.rotation.y = Math.PI / 2; g.add(plate);
  const side = panel(0.62, 0.14, { draw: (c, W, H) => drawLabel(c, W, H, text, { bg, fg, border: false }) });
  side.position.set(0.1, 0.17, 0.402); g.add(side);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 24), M.dark); wheel.position.set(0.3, 0.46, 0); wheel.rotation.y = Math.PI / 2; wheel.rotation.x = 0.5; g.add(wheel);
  g.add(box(0.03, 0.03, 0.22, M.dark, 0.3, 0.38, 0)); g.add(box(0.2, 0.03, 0.03, M.dark, 0.38, 0.33, 0));
  g.wheels = [];
  for (const [x, z] of [[0.48, 0.45], [0.48, -0.45], [-0.4, 0.47], [-0.4, -0.47]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.14, 20), M.tyre); w.rotation.x = Math.PI / 2; w.position.set(x, 0.14, z); g.add(w); g.wheels.push(w);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.15, 12), M.chrome || flat(0xcfd3da, 0.2)); hub.rotation.x = Math.PI / 2; hub.position.copy(w.position); g.add(hub);
  }
  g.add(blobShadow(1.8, 1.1)); g.seat = 0.24; g.driverX = -0.12;
  lacquer(g, { coat: 0.9 });
  return g;
}

// Shopping cart (wire basket, orange handle, a flag (o.flag), a few parcels). Pushed along +x from its handle at -x.
export function shoppingCart(o = {}) {   // o.flag: flag text (null = no text)
  const g = new THREE.Group(), wire = flat(0xc9ced6, 0.25), L = 0.62, W = 0.42, H = 0.32, y0 = 0.32;
  const grid = (w, h) => { const p = panel(w, h, { px: 256, draw: (c, Wc, Hc) => { c.clearRect(0, 0, Wc, Hc); c.strokeStyle = '#c9ced6'; c.lineWidth = 5; for (let x = 0; x <= Wc; x += Wc / 8) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, Hc); c.stroke(); } for (let y = 0; y <= Hc; y += Hc / 4) { c.beginPath(); c.moveTo(0, y); c.lineTo(Wc, y); c.stroke(); } } });
    p.material.transparent = true; p.material.alphaTest = 0.3; p.material.side = THREE.DoubleSide; return p; };
  for (const s of [-1, 1]) { const p = grid(L, H); p.position.set(0, y0 + H / 2, s * W / 2); g.add(p); }
  for (const s of [-1, 1]) { const p = grid(W, H); p.rotation.y = Math.PI / 2; p.position.set(s * L / 2, y0 + H / 2, 0); g.add(p); }
  const bot = grid(L, W); bot.rotation.x = -Math.PI / 2; bot.position.set(0, y0, 0); g.add(bot);
  for (const [x, z] of [[L / 2, W / 2], [L / 2, -W / 2], [-L / 2, W / 2], [-L / 2, -W / 2]]) { g.add(box(0.025, H, 0.025, wire, x, y0 + H / 2, z)); g.add(box(0.025, y0, 0.025, wire, x * 0.9, y0 / 2, z * 0.9));
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 14), M.tyre); w.rotation.x = Math.PI / 2; w.position.set(x * 0.9, 0.045, z * 0.9); g.add(w); }
  for (const s of [-1, 1]) { g.add(box(L, 0.025, 0.025, wire, 0, y0 + H, s * W / 2)); }
  const handle = box(0.05, 0.05, W + 0.08, flat(0xff9a1f, 0.3), -L / 2 - 0.12, y0 + H + 0.06, 0, 0.02); g.add(handle);
  for (const s of [-1, 1]) g.add(box(0.14, 0.025, 0.025, wire, -L / 2 - 0.06, y0 + H + 0.03, s * W / 2));
  g.handle = V3(-L / 2 - 0.12, y0 + H + 0.06, 0);
  // parcels and the flag
  const brown = flat(0xc99a62, 0.5), tape = flat(0xe8d5a8, 0.5);
  [[0.1, 0.12, 0.2, 0.14, 0.18, 0.08], [-0.12, 0.1, 0.16, 0.12, 0.16, -0.08], [0.02, 0.09, 0.14, 0.12, 0.13, 0.02]].forEach(([x, yy, l, h, w, z], i) => { const b = box(l, h, w, brown, x, y0 + 0.02 + h / 2 + (i === 2 ? 0.12 : 0), z); g.add(b); g.add(box(l + 0.005, 0.02, w + 0.005, tape, x, y0 + 0.02 + h + (i === 2 ? 0.12 : 0), z)); });
  g.add(box(0.015, 0.55, 0.015, wire, L / 2 - 0.03, y0 + H + 0.25, -W / 2 + 0.02));
  const flag = panel(0.3, 0.18, { draw: (c, Wc, Hc) => { c.fillStyle = '#ff9a1f'; c.fillRect(0, 0, Wc, Hc); c.fillStyle = '#16243a'; c.font = `800 ${Hc * 0.42}px Cap, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; if (o.flag !== null) c.fillText(o.flag ?? 'SHOP', Wc / 2, Hc / 2); c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(0, 0, Wc, Hc); } });
  flag.material.side = THREE.DoubleSide; flag.position.set(L / 2 - 0.03 - 0.15, y0 + H + 0.43, -W / 2 + 0.02); g.add(flag); g.flag = flag;
  g.add(blobShadow(0.9, 0.6));
  lacquer(g);
  return g;
}
