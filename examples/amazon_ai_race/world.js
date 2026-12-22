// Sets for the rest of "How Amazon Will Win the AI Race?" (after the opening). Every builder adds to a scene at an
// x offset and returns anchors + the animated parts; every animation is a pure function of time (set from update).
import { THREE, V3, rng, clamp, lerp, ease, smooth, canvas, ctex } from 'engine/core.js';
import { addRoom } from 'engine/sets/room.js';
import { addHouse } from 'engine/sets/house.js';
import { forest, houseRow, grassTufts, bushRow } from 'engine/scenery.js';
import { flat, box, lacquer } from 'engine/materials.js';
import { sign, panel, screen, readable, laptop, drawLabel, parcel, camBox, paper, deskPlate, desk, chair, table, sofa, plant, pendant, streetLamp, cashPile, tv } from 'engine/props.js';

const INK = '#1b1712', ORANGE = '#ff9a1f';
const txt = (g, W, H, s, y, size, col, font = 800) => { g.fillStyle = col; g.font = `${font} ${Math.round(size)}px Cap, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, W / 2, y); };
const glowMat = (hex, k = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), toneMapped: false });
function groundPlane(scene, x, z, w, d, col, rough = 0.95) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), flat(col, rough)); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.001, z); m.receiveShadow = true; scene.add(m); return m; }
function texPlane(w, h, draw, rep, basic = false) { const c = canvas(1024, Math.round(1024 * Math.min(2, h / w))), g = c.getContext('2d'); draw(g, c.width, c.height); const t = ctex(c, rep); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })); }

// ------------------------------------------------------------------ the outdoor "land" (day): street, Rainier, nuclear, warehouse, Zoox, river
export function land(scene) {
  const out = {};
  // grass everywhere + trees far back
  const gc = canvas(512, 512), gg = gc.getContext('2d'); gg.fillStyle = '#6fbf4a'; gg.fillRect(0, 0, 512, 512); const r0 = rng(5);
  for (let i = 0; i < 900; i++) { gg.fillStyle = r0() < 0.5 ? '#63b043' : '#7fcb58'; gg.fillRect(r0() * 512, r0() * 512, 3, 9); }
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(900, 300), new THREE.MeshStandardMaterial({ map: ctex(gc, [180, 60]), roughness: 0.95 })); grass.rotation.x = -Math.PI / 2; grass.position.set(250, -0.01, -60); grass.receiveShadow = true; scene.add(grass);
  forest(scene, { area: [-30, 560, -120, -45], count: 190, seed: 12 });

  // --- NVIDIA street (x 0): shop front facing +z, a queue on the sidewalk
  { const X = 0, G = new THREE.Group(); G.position.x = X; scene.add(G);
    groundPlane(G, 0, 2.2, 40, 4.4, 0xb9b4aa, 0.8); groundPlane(G, 0, 7, 40, 5.2, 0x3a3d44, 0.7);
    for (let x = -20; x < 20; x += 1.6) G.add(box(0.8, 0.012, 0.12, flat(0xf4f1ea, 0.5), x, 0.006, 7));
    G.add(box(40, 0.14, 0.2, flat(0x8d939d, 0.6), 0, 0.07, 4.45));
    const shopM = flat(0x23262d, 0.4); G.add(box(6.4, 3.6, 3, shopM, 0, 1.8, -1.5));
    const win = texPlane(4.2, 1.9, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#8cff5a'); gr.addColorStop(1, '#2e9e22'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = 40; x < W; x += 180) g.fillRect(x, H * 0.55, 120, H * 0.4); txt(g, W, H, 'GPUs  ·  SOLD OUT', H * 0.25, H * 0.2, '#0d2a08'); }, null, true);
    win.position.set(0.9, 1.35, 0.01); G.add(win);
    G.add(box(1.0, 2.0, 0.05, flat(0x111111, 0.3), -2.2, 1.0, 0.03));
    const nv = sign('NVIDIA', { post: false, w: 3.4, h: 0.7, bg: '#0b0b0b', fg: '#76b900', key: false }); nv.position.set(0, 3.0, 0.05); G.add(nv);
    const serving = sign(['NOW SERVING', '12'], { post: false, w: 0.9, h: 0.55, bg: '#111111', fg: '#ff3b30' }); serving.position.set(-2.2, 2.35, 0.06); G.add(serving);
    // stanchions + rope along the queue
    for (let x = -1.6; x <= 3.2; x += 0.8) { G.add(box(0.05, 0.7, 0.05, flat(0xd9b45a, 0.3), x, 0.35, 1.45)); }
    G.add(box(4.8, 0.03, 0.03, flat(0xb3182c, 0.6), 0.8, 0.62, 1.45));
    // buildings either side
    const cols = [0xd96b4a, 0x4a7fd9, 0xe8c25a, 0x6bb38a, 0xb06bd9];
    for (let i = 0; i < 8; i++) { const x = (i < 4 ? -4.5 - i * 4 : 4.5 + (i - 4) * 4), h = 3 + (i * 1.7) % 3; G.add(box(3.8, h, 3, flat(cols[i % 5], 0.6), x, h / 2, -1.5));
      for (let k = 0; k < 3; k++) G.add(box(0.7, 0.8, 0.02, glowMat(0xbfe6ff, 0.9), x - 1.1 + k * 1.1, h * 0.6, 0.01)); }
    for (const x of [-7, 7]) { const l = streetLamp({ h: 3.2 }); l.position.set(x, 0, 4.2); l.rotation.y = Math.PI; G.add(l); }
    lacquer(G); out.street = { X, door: V3(X - 2.2, 0, 0.6), queue: [V3(X - 1.0, 0, 1.0), V3(X - 0.25, 0, 1.0), V3(X + 0.5, 0, 1.0)] };
  }

  // --- Project Rainier (x 60): a monster data centre rising out of a cornfield, trucks of Trainium crates
  { const X = 60, G = new THREE.Group(); G.position.x = X; scene.add(G);
    const corn = texPlane(60, 40, (g, W, H) => { g.fillStyle = '#c9b24a'; g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 16) { g.fillStyle = (y / 16) % 2 ? '#7fae3a' : '#a8c04a'; g.fillRect(0, y, W, 9); } }, [6, 4]);
    corn.rotation.x = -Math.PI / 2; corn.position.set(0, 0.003, -8); corn.receiveShadow = true; G.add(corn);
    groundPlane(G, 0, 6, 60, 5, 0x55585f, 0.7);
    const dc = new THREE.Group(); G.add(dc); out.rainierDC = dc;
    const wallT = texPlane(26, 6, (g, W, H) => { g.fillStyle = '#d9dde4'; g.fillRect(0, 0, W, H); for (let x = 0; x < W; x += 24) { g.fillStyle = '#c2c8d2'; g.fillRect(x, 0, 4, H); }
      for (let i = 0; i < 14; i++) { g.fillStyle = '#3fb6ff'; g.fillRect(30 + i * 70, H * 0.35, 40, H * 0.12); } g.fillStyle = '#39414f'; g.fillRect(0, H * 0.82, W, H * 0.18); });
    wallT.position.set(0, 3, 0.01); const body = box(26, 6, 12, flat(0xd9dde4, 0.5), 0, 3, -6); dc.add(body); dc.add(wallT); wallT.position.z = 0.02;
    for (let i = 0; i < 8; i++) dc.add(box(1.6, 0.9, 1.6, flat(0x9aa3b2, 0.5), -10.5 + i * 3, 6.45, -6));
    const rs = sign('PROJECT RAINIER', { post: false, w: 9, h: 1.3, bg: ORANGE, fg: '#16243a', key: false }); rs.position.set(0, 7.6, -0.3); dc.add(rs); out.rainierSign = rs;
    out.trucks = [];
    for (let i = 0; i < 3; i++) { const T = new THREE.Group(); T.add(box(1.2, 1.3, 1.2, flat(0x2f6fd6, 0.4), 1.9, 0.75, 0)); T.add(box(2.8, 0.25, 1.2, flat(0x39414f, 0.5), 0, 0.3, 0));
      for (let k = 0; k < 3; k++) { const c = box(0.8, 0.7, 1.0, flat(ORANGE, 0.5), -1.0 + k * 0.9, 0.8, 0); T.add(c); const l = panel(0.7, 0.22, { draw: (g, W, H) => drawLabel(g, W, H, 'TRAINIUM', { bg: '#16243a', fg: ORANGE, border: false }) }); l.position.set(-1.0 + k * 0.9, 0.85, 0.51); T.add(l); }
      for (const x of [-1.0, 0.9, 1.9]) for (const z of [-0.62, 0.62]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 16), flat(0x16161a, 0.6)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.28, z); T.add(w); }
      T.position.set(-14 + i * 7, 0, 6); G.add(T); out.trucks.push(T); }
    lacquer(G); out.rainier = { X };
  }

  // --- nuclear (x 120): two cooling towers, steam, a desk with the contract in front
  { const X = 120, G = new THREE.Group(); G.position.x = X; scene.add(G);
    groundPlane(G, 0, -4, 50, 30, 0x9aa3a0, 0.9);
    const prof = []; for (let i = 0; i <= 20; i++) { const y = i / 20 * 9; const r = 2.6 + 1.1 * Math.pow((y - 6.2) / 6.2, 2); prof.push(new THREE.Vector2(r, y)); }
    const tw = new THREE.LatheGeometry(prof, 40), twM = flat(0xe9e6df, 0.7); twM.side = THREE.DoubleSide;
    out.towers = [];
    for (const x of [-4, 4]) { const m = new THREE.Mesh(tw, twM); m.position.set(x, 0, -12); m.castShadow = true; G.add(m); G.add(box(0.1, 0.5, 0.1, flat(0xd9342b, 0.5), x, 9.2, -12));
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(3.14, 3.18, 0.6, 40, 1, true), flat(0xd9342b, 0.5)); stripe.position.set(x, 8.3, -12); G.add(stripe); out.towers.push(V3(X + x, 9, -12)); }
    G.add(box(10, 3, 5, flat(0xcfd6dd, 0.5), 0, 1.5, -5)); const ns = sign('NUCLEAR POWER', { post: false, w: 3.6, h: 0.55, bg: '#ffd400', fg: '#111111' }); ns.position.set(0, 2.5, -2.45); G.add(ns);
    const d = desk({ w: 1.3, color: 0x6b4a2e }); d.position.set(0, 0, 1.2); G.add(d);
    const contract = panel(0.62, 0.8, { draw: (g, W, H) => { g.fillStyle = '#fbf9f2'; g.fillRect(0, 0, W, H); txt(g, W, H, 'NUCLEAR', H * 0.1, H * 0.085, '#16243a'); txt(g, W, H, 'POWER DEAL', H * 0.19, H * 0.085, '#16243a');
      g.fillStyle = '#b9c2cf'; for (let y = H * 0.3; y < H * 0.78; y += H * 0.05) g.fillRect(W * 0.1, y, W * 0.78, H * 0.014); g.strokeStyle = '#16243a'; g.lineWidth = 3; g.beginPath(); g.moveTo(W * 0.55, H * 0.9); g.bezierCurveTo(W * 0.65, H * 0.82, W * 0.75, H * 0.95, W * 0.9, H * 0.86); g.stroke(); } });
    contract.rotation.x = -Math.PI / 2; contract.position.set(0, d.top + 0.004, 1.2); G.add(contract); readable(contract, 'NUCLEAR POWER DEAL', { key: false });
    const stamp = panel(0.42, 0.18, { draw: (g, W, H) => { g.strokeStyle = '#d9342b'; g.lineWidth = H * 0.1; g.strokeRect(H * 0.08, H * 0.08, W - H * 0.16, H * 0.84); txt(g, W, H, 'APPROVED', H * 0.53, H * 0.52, '#d9342b'); } });
    stamp.material.transparent = true; stamp.rotation.x = -Math.PI / 2; stamp.rotation.z = 0.25; stamp.position.set(0.05, d.top + 0.008, 1.32); G.add(stamp);
    lacquer(G); out.nuclear = { X, desk: V3(X, d.top, 1.2), stamp, deskTop: d.top };
  }

  // --- warehouse (x 180): concrete floor, yellow racks, a sea of orange robots
  { const X = 180, G = new THREE.Group(); G.position.x = X; scene.add(G);
    const fl = texPlane(60, 40, (g, W, H) => { g.fillStyle = '#b8bcc4'; g.fillRect(0, 0, W, H); g.strokeStyle = '#f2c230'; g.lineWidth = 6; for (let x = 0; x < W; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } }, [6, 4]);
    fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.004, -6); fl.receiveShadow = true; G.add(fl);
    for (const z of [-26]) G.add(box(60, 6, 0.3, flat(0x8d98a8, 0.6), 0, 3, z));
    const N = 260, rob = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.22, 0.62), flat(ORANGE, 0.45), N), shelf = new THREE.InstancedMesh(new THREE.BoxGeometry(0.56, 0.9, 0.56), flat(0x2f6fd6, 0.5), N);
    rob.castShadow = shelf.castShadow = true; G.add(rob); G.add(shelf); const r = rng(8), B = [];
    for (let i = 0; i < N; i++) B.push({ lane: Math.floor(r() * 26), x0: r() * 56, v: 0.8 + r() * 0.8, dir: r() < 0.5 ? 1 : -1, sh: r() < 0.7 });
    const M = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
    out.robots = (t) => { for (let i = 0; i < N; i++) { const b = B[i], x = ((b.x0 + b.dir * b.v * t) % 56 + 56) % 56 - 28, z = -24 + b.lane * 1.4; M.makeTranslation(x, 0.11, z); rob.setMatrixAt(i, M); M.makeTranslation(x, 0.67, z); shelf.setMatrixAt(i, b.sh ? M : Z); } rob.instanceMatrix.needsUpdate = shelf.instanceMatrix.needsUpdate = true; };
    out.robots(0);
    const cnt = sign('1,000,000+ ROBOTS', { post: false, w: 6.5, h: 1.0, bg: '#16243a', fg: ORANGE, key: false }); cnt.position.set(0, 4.6, -25.7); G.add(cnt); out.robotSign = cnt;
    lacquer(G); out.warehouse = { X };
  }

  // --- Zoox street (x 240): road, buildings, the robotaxi with no steering wheel
  { const X = 300, G = new THREE.Group(); G.position.x = X; scene.add(G);
    groundPlane(G, 0, 0, 120, 7, 0x3a3d44, 0.7); groundPlane(G, 0, -5, 120, 3, 0xb9b4aa, 0.8);
    for (let x = -60; x < 60; x += 2) G.add(box(1, 0.012, 0.12, flat(0xf4f1ea, 0.5), x, 0.006, 0));
    const cols = [0xd96b4a, 0x4a7fd9, 0xe8c25a, 0x6bb38a, 0xb06bd9, 0xf4f1ea];
    for (let i = 0; i < 26; i++) { const h = 3 + (i * 2.3) % 6, x = -60 + i * 4.6; G.add(box(4.2, h, 4, flat(cols[i % 6], 0.6), x, h / 2, -8.6)); for (let k = 0; k < Math.floor(h / 1.4); k++) for (let j = 0; j < 3; j++) G.add(box(0.7, 0.6, 0.02, glowMat(0xbfe6ff, 0.8), x - 1.2 + j * 1.2, 1 + k * 1.3, -6.58)); }
    for (let x = -50; x < 60; x += 12) { const l = streetLamp({ h: 3.4 }); l.position.set(x, 0, -4.2); G.add(l); }
    const Zx = new THREE.Group(), body = flat(0xf4f1ea, 0.35), glass = new THREE.MeshStandardMaterial({ color: 0x1b2a3a, roughness: 0.1, transparent: true, opacity: 0.55 });
    Zx.add(box(2.6, 1.1, 1.5, body, 0, 0.75, 0, 0.2)); Zx.add(box(2.2, 0.55, 1.52, glass, 0, 1.0, 0, 0.1)); Zx.add(box(2.62, 0.08, 1.52, glowMat(0x3fb6ff, 1.4), 0, 0.55, 0));
    for (const x of [-0.5, 0.5]) { Zx.add(box(0.4, 0.45, 1.2, flat(0x2b3445, 0.6), x, 0.6, 0)); Zx.add(box(0.12, 0.5, 1.2, flat(0x2b3445, 0.6), x + (x < 0 ? -0.18 : 0.18), 0.85, 0)); }   // two benches facing each other, no wheel
    for (const x of [-0.85, 0.85]) for (const z of [-0.72, 0.72]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 20), flat(0x16161a, 0.6)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.3, z); Zx.add(w); }
    const zl = panel(1.0, 0.3, { draw: (g, W, H) => { g.clearRect(0, 0, W, H); txt(g, W, H, 'zoox', H * 0.55, H * 0.8, '#16243a'); } }); zl.material.transparent = true; zl.position.set(0, 0.62, 0.77); Zx.add(zl); readable(zl, 'ZOOX', { key: false });
    const nw = sign('NO DRIVER', { post: false, w: 0.9, h: 0.26, bg: '#d9342b', fg: '#ffffff' }); nw.position.set(0, 1.36, 0.0); Zx.add(nw);
    Zx.position.set(0, 0, 1.6); G.add(Zx); lacquer(G); out.zoox = { X, car: Zx };
  }

  // --- the river (x 300-420): a glowing river shaped like a smile flowing through towns, parcels riding it
  { const X = 470, G = new THREE.Group(); G.position.x = X; scene.add(G);
    const L = 120, N = 160, W = 7, path = (u) => V3(-L / 2 + u * L, 0.02, -10 + 9 * Math.sin(u * Math.PI) - 4 * Math.sin(u * 7));
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) { const u = i / N, p = path(u), q = path(Math.min(1, u + 1e-3)), dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l;
      pos.push(p.x + nx * W / 2, 0.03, p.z + nz * W / 2, p.x - nx * W / 2, 0.03, p.z - nz * W / 2); uv.push(u * 20, 0, u * 20, 1); if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const wc = canvas(256, 128), wg = wc.getContext('2d'); wg.fillStyle = '#2f8fe8'; wg.fillRect(0, 0, 256, 128); wg.fillStyle = '#7fd1ff'; for (let i = 0; i < 18; i++) wg.fillRect((i * 53) % 256, (i * 37) % 128, 40, 5);
    const wt = ctex(wc, [1, 1]); wt.wrapS = wt.wrapT = THREE.RepeatWrapping;
    const river = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: wt, roughness: 0.2, emissive: 0x1a5fb0, emissiveIntensity: 0.35, side: THREE.DoubleSide })); G.add(river);
    for (const s of [-1, 1]) houseRow(G, { x0: -L / 2, x1: L / 2, z: s < 0 ? -26 : 6, face: s < 0 ? 1 : -1, spacing: 7, seed: s + 30 });
    forest(G, { area: [-L / 2, L / 2, -40, -30], count: 50, seed: 31 });
    const NP = 40, pm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.5, 0.6), flat(0xc8955a, 0.8), NP); G.add(pm);
    const tp = new THREE.InstancedMesh(new THREE.BoxGeometry(0.72, 0.04, 0.16), flat(0xd9c49a, 0.5), NP); G.add(tp);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s1 = V3(1, 1, 1);
    out.flow = (t) => { wt.offset.x = -t * 0.6; for (let i = 0; i < NP; i++) { const u = ((i / NP + t * 0.012) % 1), p = path(u); e.set(0, i * 1.3 + Math.sin(t + i) * 0.2, 0.08 * Math.sin(t * 2 + i)); q.setFromEuler(e);
      M.compose(V3(p.x + Math.sin(i * 2.1) * 1.8, 0.28 + 0.04 * Math.sin(t * 3 + i), p.z + Math.cos(i * 1.7) * 1.8), q, s1); pm.setMatrixAt(i, M); M.compose(V3(p.x + Math.sin(i * 2.1) * 1.8, 0.54 + 0.04 * Math.sin(t * 3 + i), p.z + Math.cos(i * 1.7) * 1.8), q, s1); tp.setMatrixAt(i, M); }
      pm.instanceMatrix.needsUpdate = tp.instanceMatrix.needsUpdate = true; };
    out.flow(0); out.river = { X, path: (u) => path(u).add(V3(X, 0, 0)) };
  }
  return out;
}

// ------------------------------------------------------------------ night town: lit houses, a parcel on every porch, and the Ring house
export function nightTown(scene) {
  const out = {};
  const H = addHouse(scene, { x: 0, z: 0, storeys: 2, roof: 'front', lights: true, porch: true, seed: 41 }); out.house = H;
  for (const s of [-1, 1]) houseRow(scene, { x0: s < 0 ? -90 : 28, x1: s < 0 ? -28 : 90, z: 0, face: 1, spacing: 12, seed: 50 + s, lights: true });
  houseRow(scene, { x0: -60, x1: 60, z: 16, face: -1, spacing: 12, seed: 60, lights: true });
  for (let x = -84; x <= 84; x += 12) { if (Math.abs(x) < 20) continue; const p = parcel({ w: 0.45, h: 0.32, d: 0.35 }); p.position.set(x + 0.6, 0, 1.6); scene.add(p); }
  const p0 = parcel({ w: 0.5, h: 0.36, d: 0.4 }); p0.position.copy(H.at.door).add(V3(0.55, 0, 0.6)); scene.add(p0); out.parcel = p0;
  for (let x = -80; x <= 80; x += 16) { const l = streetLamp({ on: true, h: 3.6 }); l.position.set(x, 0, 7.4); l.rotation.y = Math.PI; scene.add(l); }
  // the Ring doorbell beside the door, a blue ring around the lens
  const bell = camBox({ on: false, color: 0x16161a }); bell.scale.setScalar(1.4); bell.position.set(H.at.door.x + 0.62, 1.15, 0.06); scene.add(bell);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 8, 24), glowMat(0x3fb6ff, 2.2)); ring.position.copy(bell.position).add(V3(0, 0, 0.065)); scene.add(ring);
  out.bell = bell; out.ring = ring; return out;
}

// ------------------------------------------------------------------ night interiors: one room per beat, spaced along x
export function rooms(scene) {
  const out = {};
  // living room with Prime Video on the TV (x 0)
  { const R = addRoom(scene, { kind: 'living', x: 0, w: 4.6, d: 3.8, view: 'skylineNight', night: true, wall: 0x2e3a5c, seed: 71, tvText: [''] });
    const tvp = R.items.tv; tvp.draw((g, W, H) => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#0f2a4a'); gr.addColorStop(1, '#1a6fb0'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      txt(g, W, H, 'prime video', H * 0.3, H * 0.2, '#ffffff'); txt(g, W, H, 'CONTINUE WATCHING', H * 0.62, H * 0.12, '#7fd1ff'); g.fillStyle = '#7fd1ff'; g.fillRect(W * 0.1, H * 0.82, W * 0.55, H * 0.05); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(W * 0.65, H * 0.82, W * 0.25, H * 0.05); });
    readable(tvp.children[1], 'PRIME VIDEO', { key: false });
    const tl = new THREE.PointLight(0x5fb3ff, 6, 4, 1.5); tl.position.copy(tvp.position).add(V3(-0.4, 0.2, 0)); R.group.add(tl); out.living = R; }
  // bedroom: a bed, a lamp, a Kindle on the blanket (x 10)
  { const R = addRoom(scene, { kind: 'empty', x: 10, w: 4.4, d: 3.6, view: 'skylineNight', night: true, wall: 0x3a2e5c, seed: 72, light: false });
    const G = R.group; G.add(box(1.6, 0.4, 2.0, flat(0x6b4a2e, 0.6), 0, 0.2, -2.3)); G.add(box(1.5, 0.14, 1.9, flat(0xf4f1ea, 0.8), 0, 0.47, -2.3)); G.add(box(1.52, 0.1, 1.2, flat(0x5a7ae8, 0.8), 0, 0.56, -1.95)); G.add(box(0.6, 0.12, 0.35, flat(0xffffff, 0.8), -0.35, 0.6, -3.05)); G.add(box(0.6, 0.12, 0.35, flat(0xffffff, 0.8), 0.35, 0.6, -3.05));
    G.add(box(1.6, 0.9, 0.08, flat(0x6b4a2e, 0.6), 0, 0.85, -3.3));
    const lamp = pendant({ color: 0xffc46b, intensity: 5, range: 4 }); lamp.position.set(1.3, 2.4, -2.9); G.add(lamp);
    const k = new THREE.Group(); k.add(box(0.2, 0.28, 0.02, flat(0x16161a, 0.4), 0, 0, 0, 0.01));
    const ks = panel(0.165, 0.22, { draw: (g, W, H) => { g.fillStyle = '#f2efe6'; g.fillRect(0, 0, W, H); g.fillStyle = '#9a968c'; for (let y = H * 0.1; y < H * 0.62; y += H * 0.06) g.fillRect(W * 0.1, y, W * 0.8, H * 0.02);
      g.fillStyle = '#16243a'; g.fillRect(0, H * 0.66, W, H * 0.34); txt(g, W, H, 'YOU STOPPED AT', H * 0.75, H * 0.07, '#ffffff'); txt(g, W, H, 'PAGE 112', H * 0.88, H * 0.1, ORANGE); } });
    ks.position.z = 0.011; k.add(ks); readable(ks, 'PAGE 112', { key: false }); k.rotation.x = -0.9; k.position.set(0.2, 0.68, -1.6); G.add(k); out.kindle = k; out.bed = R; }
  // home office: a laptop with the order history (x 20)
  { const R = addRoom(scene, { kind: 'empty', x: 20, w: 4.0, d: 3.2, view: 'skylineNight', night: true, wall: 0x24324a, seed: 73, light: false });
    const d = desk({ w: 1.2 }); d.position.set(0, 0, -1.6); R.group.add(d);
    const lp = laptop({}); lp.scale.setScalar(1.6); lp.position.set(0, d.top, -1.6); R.group.add(lp);
    const lamp = pendant({ color: 0x2f6b4a, intensity: 5, range: 4 }); lamp.position.set(-0.6, 2.4, -1.6); R.group.add(lamp);
    const rows = ['1995 · Book: Fluid Concepts', '1998 · CD: Titanic Soundtrack', '2003 · DVD: Matrix', '2007 · Kindle', '2011 · Coffee maker', '2014 · Fire TV', '2016 · Echo Dot', '2019 · Cat food x 12', '2021 · Air fryer', '2023 · Phone case', '2025 · Running shoes', '2026 · Headphones'];
    out.orders = (t) => lp.draw((g, W, H) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = '#16243a'; g.fillRect(0, 0, W, H * 0.2); txt(g, W, H, 'YOUR ORDERS · SINCE 1995', H * 0.1, H * 0.1, ORANGE);
      const off = (t * 60) % (rows.length * 40); g.save(); g.beginPath(); g.rect(0, H * 0.2, W, H * 0.8); g.clip();
      for (let i = 0; i < rows.length * 2; i++) { const y = H * 0.26 + i * 40 - off; g.fillStyle = i % 2 ? '#eef2f7' : '#ffffff'; g.fillRect(0, y - 18, W, 40); g.fillStyle = '#16243a'; g.font = `600 22px Cap, sans-serif`; g.textAlign = 'left'; g.fillText(rows[i % rows.length], W * 0.06, y + 4); } g.restore(); });
    out.orders(0); readable(lp.children[1].children[1], 'ORDERS SINCE 1995', { key: false }); out.office = { R, laptop: lp, top: d.top }; }
  // kitchen at midnight: Audible phone + headphones, a Whole Foods bag, the Alexa speaker, a 00:00 clock (x 30)
  { const R = addRoom(scene, { kind: 'kitchen', x: 30, w: 4.6, d: 3.6, view: 'skylineNight', night: true, wall: 0x2c4a4a, seed: 74 });
    const ct = R.at.counterTop, G = scene;
    const ph = new THREE.Group(); ph.add(box(0.16, 0.012, 0.3, flat(0x16161a, 0.3), 0, 0, 0, 0.01)); const ps = panel(0.14, 0.27, { glow: true, draw: (g, W, H) => { g.fillStyle = '#f39a1f'; g.fillRect(0, 0, W, H); txt(g, W, H, 'audible', H * 0.2, H * 0.09, '#111111');
      g.fillStyle = '#111111'; g.fillRect(W * 0.2, H * 0.32, W * 0.6, W * 0.6); txt(g, W, H, '▶  2:14:07', H * 0.82, H * 0.07, '#111111'); } }); ps.rotation.x = -Math.PI / 2; ps.position.y = 0.007; ph.add(ps); readable(ps, 'AUDIBLE', { key: false });
    ph.position.copy(ct).add(V3(-0.9, 0, 0.05)); G.add(ph); out.phone = ph;
    const hp = new THREE.Group(); const band = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.02, 8, 24, Math.PI), flat(0x16161a, 0.4)); hp.add(band); for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 20), flat(ORANGE, 0.4)); c.rotation.z = Math.PI / 2; c.position.set(s * 0.13, 0, 0); hp.add(c); }
    hp.position.copy(ct).add(V3(-0.55, 0.13, 0.02)); G.add(hp);
    const bag = new THREE.Group(); bag.add(box(0.42, 0.5, 0.26, flat(0xc8a46b, 0.9), 0, 0.25, 0)); const bl = panel(0.36, 0.2, { draw: (g, W, H) => drawLabel(g, W, H, ['WHOLE', 'FOODS'], { bg: '#00674b', fg: '#ffffff', border: false }) }); bl.position.set(0, 0.28, 0.131); bag.add(bl); readable(bl, 'WHOLE FOODS', { key: false });
    for (let i = 0; i < 5; i++) { const lf = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.22, 6), flat(0x3f9a4a, 0.7)); lf.position.set(-0.12 + i * 0.06, 0.58, -0.03 + (i % 2) * 0.05); lf.rotation.z = (i - 2) * 0.2; bag.add(lf); }
    bag.position.copy(ct).add(V3(0.2, 0, 0.0)); G.add(bag); out.bag = bag;
    const ax = new THREE.Group(); ax.add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.22, 28), flat(0x1b1d22, 0.6))); ax.children[0].position.y = 0.11;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.014, 8, 32), glowMat(0x2fd0ff, 2.4)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.222; ax.add(ring); out.alexaRing = ring;
    ax.position.copy(ct).add(V3(0.95, 0, 0.0)); G.add(ax); out.alexa = ax;
    const clock = panel(0.5, 0.22, { glow: true, draw: (g, W, H) => { g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, W, H); txt(g, W, H, '00:00', H * 0.55, H * 0.75, '#ff3b30'); } }); clock.position.copy(ct).add(V3(0.95, 0.95, -0.24)); G.add(clock); readable(clock, '00:00', { key: false });
    const dev = sign(['600,000,000', 'DEVICES'], { post: false, w: 0.95, h: 0.4, bg: '#16243a', fg: '#2fd0ff', key: false }); dev.position.copy(ct).add(V3(-0.25, 1.0, -0.22)); G.add(dev); out.devices = dev;
    const glow = new THREE.PointLight(0x2fd0ff, 3, 2.5, 1.6); glow.position.copy(ax.position).add(V3(0, 0.35, 0.2)); G.add(glow);
    out.kitchen = R; }
  // clinic waiting room (x 40)
  { const R = addRoom(scene, { kind: 'empty', x: 40, w: 4.6, d: 3.6, window: false, wall: 0xd6e6ee, floor: 'tile', seed: 75 });
    const s = sign('ONE MEDICAL', { post: false, w: 1.1, h: 0.3, bg: '#0a4a3c', fg: '#ffffff', key: false }); s.position.set(0, 2.2, -3.55); R.group.add(s);
    for (let i = 0; i < 4; i++) { const c = chair({ color: 0x4a9a8a }); c.position.set(-1.2 + i * 0.8, 0, -2.9); R.group.add(c); }
    const pl = plant(); pl.position.set(1.9, 0, -3.1); R.group.add(pl); out.clinic = R; out.clinicSeat = V3(40 - 0.4, chair().seat, -2.9); }
  // gamer room, purple (x 50)
  { const R = addRoom(scene, { kind: 'empty', x: 50, w: 4.0, d: 3.2, window: false, wall: 0x2a1a4a, seed: 76, light: false });
    const d = desk({ w: 1.4, color: 0x16161a }); d.position.set(0, 0, -2.0); R.group.add(d);
    const mon = screen({ w: 0.9, h: 0.5, draw: (g, W, H) => { g.fillStyle = '#18122b'; g.fillRect(0, 0, W, H); g.fillStyle = '#9146ff'; g.fillRect(0, 0, W, H * 0.18); txt(g, W, H, 'twitch', H * 0.09, H * 0.13, '#ffffff');
      g.fillStyle = '#e91916'; g.fillRect(W * 0.06, H * 0.3, W * 0.18, H * 0.14); txt(g, W * 0.3, H, 'LIVE', H * 0.37, H * 0.09, '#ffffff'); txt(g, W, H, '1.2M WATCHING', H * 0.62, H * 0.15, '#c8a8ff'); } });
    mon.position.set(0, d.top + 0.05, -2.2); R.group.add(mon); readable(mon.children[1], '1.2M WATCHING', { key: false });
    const gl = new THREE.PointLight(0x9146ff, 9, 4, 1.4); gl.position.set(0, 1.2, -1.6); R.group.add(gl); out.gamer = R; out.gamerSeat = V3(50, 0, -1.25); }
  // cinema lobby: a 007 poster and the MGM sign (x 60)
  { const R = addRoom(scene, { kind: 'empty', x: 60, w: 4.6, d: 3.4, window: false, wall: 0x5a0f1a, floor: 'carpet', seed: 77 });
    const post = panel(1.2, 1.7, { draw: (g, W, H) => { g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, W, H); txt(g, W, H, '007', H * 0.42, H * 0.3, '#f2c14e'); g.strokeStyle = '#f2c14e'; g.lineWidth = 8; g.beginPath(); g.arc(W * 0.5, H * 0.42, W * 0.38, 0, 6.29); g.stroke(); txt(g, W, H, 'JAMES BOND', H * 0.8, H * 0.07, '#ffffff'); } });
    post.position.set(-0.9, 1.4, -3.38); R.group.add(post); readable(post, '007', { key: false });
    const mgm = sign('MGM', { post: false, w: 1.3, h: 0.5, bg: '#f2c14e', fg: '#2a1a08', key: false }); mgm.position.set(0.9, 2.1, -3.37); R.group.add(mgm);
    const rug = box(1.2, 0.01, 3.4, flat(0xb3182c, 0.8), 0, 0.006, -1.7); R.group.add(rug);
    for (const x of [-1.9, 1.9]) { const p = pendant({ color: 0xf2c14e, intensity: 6 }); p.position.set(x, 3.2, -2.4); R.group.add(p); }
    out.cinema = R; }
  return out;
}

// ------------------------------------------------------------------ space: Earth, a cluster of satellites, beams
export function space(scene) {
  const c = canvas(2048, 1024), g = c.getContext('2d'); g.fillStyle = '#1f6fd6'; g.fillRect(0, 0, 2048, 1024); const r = rng(3);
  g.fillStyle = '#3fae4a'; for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(r() * 2048, 200 + r() * 620, 60 + r() * 180, 40 + r() * 120, r() * 3, 0, 6.29); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(r() * 2048, r() * 1024, 40 + r() * 120, 10 + r() * 20, 0, 0, 6.29); g.fill(); }
  const earth = new THREE.Mesh(new THREE.SphereGeometry(30, 64, 48), new THREE.MeshStandardMaterial({ map: ctex(c), roughness: 0.7 })); earth.position.set(0, -34, -10); scene.add(earth);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(30.8, 64, 48), new THREE.MeshBasicMaterial({ color: 0x7fd1ff, transparent: true, opacity: 0.18, side: THREE.BackSide })); atm.position.copy(earth.position); scene.add(atm);
  const pc = canvas(256, 128), pg = pc.getContext('2d'); pg.fillStyle = '#1a3a8a'; pg.fillRect(0, 0, 256, 128); pg.strokeStyle = '#7fb0ff'; pg.lineWidth = 3; for (let x = 0; x <= 256; x += 32) { pg.beginPath(); pg.moveTo(x, 0); pg.lineTo(x, 128); pg.stroke(); } for (let y = 0; y <= 128; y += 32) { pg.beginPath(); pg.moveTo(0, y); pg.lineTo(256, y); pg.stroke(); }
  const pm = new THREE.MeshStandardMaterial({ map: ctex(pc), roughness: 0.3, metalness: 0.4, side: THREE.DoubleSide }), bm = flat(0xd9dde4, 0.3);
  const sats = [], beams = [];
  for (let i = 0; i < 14; i++) { const S = new THREE.Group(); S.add(box(0.35, 0.35, 0.5, bm, 0, 0, 0, 0.03)); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.35), pm); p.position.set(s * 0.65, 0, 0); S.add(p); }
    const a = (i / 14) * Math.PI * 2, rr = 3 + (i % 3) * 1.2; S.userData = { a, rr, y: 0.5 + (i % 4) * 0.6, sp: 0.06 + (i % 5) * 0.012 }; scene.add(S); sats.push(S);
    const bmesh = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 6), new THREE.MeshBasicMaterial({ color: 0x7fffd4, transparent: true, opacity: 0.6, toneMapped: false })); scene.add(bmesh); beams.push(bmesh); }
  const up = V3(0, 1, 0), tmp = V3();
  const update = (t) => { earth.rotation.y = t * 0.03; sats.forEach((S, i) => { const d = S.userData, a = d.a + t * d.sp; S.position.set(Math.cos(a) * d.rr, d.y, -3 + Math.sin(a) * d.rr * 0.6); S.rotation.y = -a;
    const b = beams[i], top = S.position, bot = V3(top.x * 1.4, -4.2, top.z * 1.1 - 3), mid = top.clone().add(bot).multiplyScalar(0.5), L = top.distanceTo(bot); b.position.copy(mid); b.scale.set(1, L, 1); b.quaternion.setFromUnitVectors(up, tmp.copy(top).sub(bot).normalize()); b.material.opacity = 0.35 + 0.3 * Math.sin(t * 6 + i); }); };
  update(0); return { update, earth };
}

// ------------------------------------------------------------------ four big screens (indoor, x offset): GOOGLE / OPENAI / META / AMAZON
export function screensWall(scene, X = 80) {
  const R = addRoom(scene, { kind: 'empty', x: X, w: 7.6, d: 4.4, window: false, wall: 0x14161c, floor: 'tile', seed: 81, light: true });
  const S = [['GOOGLE', 'knows what you', 'SEARCH', '#ffffff', '#4285f4'], ['OPENAI', 'knows what you', 'ASK', '#ffffff', '#111111'], ['META', 'knows', 'WHO YOU ARE', '#ffffff', '#0866ff'], ['AMAZON', 'knows what you\'ll', 'BUY NEXT', '#16243a', ORANGE]];
  const scr = S.map(([a, b, cc, fg, bg], i) => { const p = panel(1.6, 1.0, { glow: true, draw: (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); txt(g, W, H, a, H * 0.22, H * 0.17, fg); txt(g, W, H, b, H * 0.5, H * 0.1, fg, 600); txt(g, W, H, cc, H * 0.72, H * (cc.length > 8 ? 0.13 : 0.17), fg); g.strokeStyle = '#000'; g.lineWidth = 8; g.strokeRect(0, 0, W, H); } });
    p.position.set(X - 2.7 + i * 1.8, 1.55, -4.36); scene.add(p); readable(p, a, { key: false }); return p; });
  const glow = new THREE.PointLight(0xff9a1f, 0, 5, 1.4); glow.position.set(X + 2.7, 1.6, -3.4); scene.add(glow);
  return { R, scr, glow, X, set: (t, on) => scr.forEach((p, i) => { p.material.color.setScalar(on[i] ? 1.0 : 0.25); }) };
}
