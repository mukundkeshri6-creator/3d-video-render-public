// v2 middle-section sets: the AWS cloud over Netflix / a bank / the CIA, the Ergo launch plaza, glowing data streams,
// Alexa device dots over the night town, a brick "power limit" wall and a hand-crank generator for the hall.
// All animation is a pure function of time.
import { THREE, V3, rng, clamp, lerp, ease, canvas, ctex } from 'engine/core.js';
import { forest } from 'engine/scenery.js';
import { flat, box, lacquer } from 'engine/materials.js';
import { sign, panel, readable, drawLabel, streetLamp } from 'engine/props.js';

const ORANGE = '#ff9a1f';
const txt = (g, W, H, s, y, size, col, font = 800) => { g.fillStyle = col; g.font = `${font} ${Math.round(size)}px Cap, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, W / 2, y); };
const glowMat = (hex, k = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), toneMapped: false });
const arc = (a, b, u, h) => a.clone().lerp(b, u).add(V3(0, Math.sin(u * Math.PI) * h, 0));

// a server rack: dark box, blue LED rows, AWS plate
export function rack(s = 1) {
  const g = new THREE.Group(); g.add(box(0.7 * s, 1.5 * s, 0.6 * s, flat(0x1b1f2a, 0.4), 0, 0.75 * s, 0, 0.03));
  for (let i = 0; i < 7; i++) g.add(box(0.5 * s, 0.03 * s, 0.01, glowMat(i % 3 ? 0x3fb6ff : 0x4dff8a, 1.6), 0, 0.25 * s + i * 0.17 * s, 0.305 * s));
  const p = panel(0.4 * s, 0.14 * s, { draw: (c, W, H) => drawLabel(c, W, H, 'AWS', { bg: '#16243a', fg: ORANGE, border: false }) }); p.position.set(0, 1.38 * s, 0.306 * s); g.add(p);
  return g;
}

// ------------------------------------------------------------------ the AWS cloud over three buildings (x = X)
export function cloudCity(scene, X = -70) {
  const G = new THREE.Group(); G.position.x = X; scene.add(G);
  // plaza + road
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(44, 30), flat(0xc9c3b6, 0.85)); pl.rotation.x = -Math.PI / 2; pl.position.set(0, 0.003, -2); pl.receiveShadow = true; G.add(pl);
  const rd = new THREE.Mesh(new THREE.PlaneGeometry(44, 5), flat(0x3a3d44, 0.7)); rd.rotation.x = -Math.PI / 2; rd.position.set(0, 0.006, 6); G.add(rd);
  for (let x = -20; x < 20; x += 2) G.add(box(1, 0.012, 0.12, flat(0xf4f1ea, 0.5), x, 0.01, 6));
  forest(G, { area: [-60, 60, -60, -22], count: 50, seed: 31 });
  // buildings
  const B = [
    { name: 'NETFLIX', x: -6.5, w: 4.2, h: 5.2, col: 0x1a1a1a, bg: '#e50914', fg: '#ffffff' },
    { name: 'BANK', x: 0, w: 4.8, h: 6.4, col: 0xe8e1d0, bg: '#1f4a8a', fg: '#ffffff' },
    { name: 'CIA', x: 6.5, w: 4.2, h: 5.6, col: 0x3a4a3a, bg: '#111111', fg: '#ffffff' },
  ].map((b) => {
    const g = new THREE.Group(); g.position.set(b.x, 0, -4); G.add(g);
    g.add(box(b.w, b.h, 3.6, flat(b.col, 0.55), 0, b.h / 2, 0));
    for (let k = 0; k < Math.floor((b.h - 1.6) / 1.2); k++) for (let j = 0; j < 3; j++) g.add(box(0.7, 0.7, 0.02, glowMat(0xbfe6ff, 0.9), -b.w / 2 + 0.8 + j * (b.w - 1.6) / 2, 1.9 + k * 1.2, 1.81));
    g.add(box(1.1, 1.4, 0.04, flat(0x2a2f3a, 0.3), 0, 0.7, 1.81));
    if (b.name === 'BANK') { for (let i = 0; i < 4; i++) g.add(box(0.32, 3.2, 0.32, flat(0xf4f1ea, 0.5), -1.5 + i, 1.6, 2.0)); g.add(box(4.8, 0.4, 0.8, flat(0xf4f1ea, 0.5), 0, 3.4, 1.9)); }
    const sg = sign(b.name, { post: false, w: b.w * 0.8, h: 0.9, bg: b.bg, fg: b.fg, key: false }); sg.position.set(0, b.h - 0.9, 1.86); g.add(sg);
    const r = rack(1.2); r.position.set(0, b.h, 0); g.add(r);
    return { ...b, g, sign: sg, rack: r, roof: V3(X + b.x, b.h, -4), front: V3(X + b.x, 1.6, -2.2) };
  });
  // the cloud: a cluster of glossy white puffs with an AWS sign
  const cloud = new THREE.Group(); G.add(cloud);
  const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, emissive: 0xbfd8ff, emissiveIntensity: 0.25 }), r = rng(4);
  for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = Math.sqrt(r()), s = 1.0 + r() * 1.1; const m = new THREE.Mesh(new THREE.SphereGeometry(s, 24, 16), cm); m.position.set(Math.cos(a) * d * 5.5, (r() - 0.5) * 0.5, Math.sin(a) * d * 2.2); m.scale.y = 0.6; cloud.add(m); }
  const cs = sign('AWS CLOUD', { post: false, w: 3.6, h: 0.9, bg: '#16243a', fg: ORANGE, key: false }); cs.position.set(0, -0.1, 4.3); cloud.add(cs);
  const top = V3(0, 1.5, 1.4);   // where Bezos stands, cloud-local
  const coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.3, 0.07, 18), new THREE.MeshStandardMaterial({ color: 0xffc83a, metalness: 0.8, roughness: 0.25, emissive: 0x7a4a00, emissiveIntensity: 0.6 }), 90); G.add(coins);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s1 = V3(1, 1, 1), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  lacquer(G);
  const CL = V3(0, 11, -3);
  return {
    X, B, cloud, coins,
    cloudAt: (t) => V3(X + CL.x, CL.y + 0.25 * Math.sin(t * 1.3), CL.z),
    top: (t) => V3(X + top.x, CL.y + top.y + 0.25 * Math.sin(t * 1.3), CL.z + top.z),
    // o.drops: [tDrop per building] (rack falls from the cloud onto the roof), o.flow: [tStart per building] coins stream up
    update(t, o = {}) {
      cloud.position.set(CL.x + (o.drift ? (1 - ease(o.drift[0], o.drift[1], t)) * -30 : 0), CL.y + 0.25 * Math.sin(t * 1.3), CL.z);
      cloud.rotation.y = 0.05 * Math.sin(t * 0.7);
      B.forEach((b, i) => {
        const td = o.drops ? o.drops[i] : -1e9, k = ease(td - 0.45, td, t), yTop = CL.y - 1;
        b.rack.visible = o.drops ? t > td - 0.45 : true;
        b.rack.position.set(lerp(-b.x, 0, k), lerp(yTop, b.h, k * k), lerp(1.0, 0, k));
        b.rack.rotation.y = (1 - k) * 2.5; const sq = t > td ? 1 - 0.25 * Math.max(0, Math.sin(clamp((t - td) / 0.25) * Math.PI)) : 1; b.rack.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
        const m = b.sign.children[1]?.material; if (m) { m.emissive = m.emissive || new THREE.Color(); m.emissive.set(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = t > td ? 0.6 : 0; m.needsUpdate = true; }
      });
      let n = 0; const to = V3(CL.x, CL.y + 0.6, CL.z + 0.9);
      if (o.flow) B.forEach((b, i) => { if (t < o.flow[i]) return; const from = V3(b.x, b.h + 1.2, -4);
        for (let j = 0; j < 30 && n < 90; j++) { const u = ((t - o.flow[i]) * 0.9 + j / 30) % 1; if ((t - o.flow[i]) * 0.9 < j / 30) continue; const p = arc(from, to, u, 2.5);
          e.set(t * 6 + j, j, 0); q.setFromEuler(e); M.compose(p, q, s1); coins.setMatrixAt(n++, M); } });
      for (let i = n; i < 90; i++) coins.setMatrixAt(i, Z); coins.instanceMatrix.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ the Ergo launch plaza (x = X): stage, giant gift box, small boxes, crowd marks
export function ergoPlaza(scene, X = -150) {
  const G = new THREE.Group(); G.position.x = X; scene.add(G);
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), flat(0xd9d2c2, 0.85)); pl.rotation.x = -Math.PI / 2; pl.position.set(0, 0.003, 0); pl.receiveShadow = true; G.add(pl);
  forest(G, { area: [-40, 40, -50, -16], count: 40, seed: 33 });
  // stage: platform, backdrop with ERGO banner, spotlights
  G.add(box(6, 0.6, 3, flat(0x16243a, 0.5), 0, 0.3, -4));
  G.add(box(7, 0.08, 3.1, glowMat(0xff9a1f, 1.3), 0, 0.62, -4));
  const bd = panel(7, 3.2, { draw: (g, W, H) => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#16243a'); gr.addColorStop(1, '#0b3a5c'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    txt(g, W, H, 'ERGO', H * 0.42, H * 0.42, ORANGE); txt(g, W, H, 'by amazon', H * 0.75, H * 0.1, '#ffffff', 600); } });
  bd.position.set(0, 2.3, -5.45); G.add(bd); readable(bd, 'ERGO', { key: false });
  for (const s of [-1, 1]) { const tr = box(0.2, 4, 0.2, flat(0x2a2f3a, 0.4), s * 3.6, 2, -5.4); G.add(tr); }
  const spots = [-1, 1].map((s) => { const l = new THREE.SpotLight(0xffe2a8, 25, 18, 0.5, 0.5, 1.2); l.position.set(s * 4, 6, 1); l.target.position.set(0, 1, -4); G.add(l); G.add(l.target); return l; });
  // giant gift box (rises out of the stage)
  const gift = new THREE.Group(); const gm = flat(0xff9a1f, 0.35);
  gift.add(box(1.3, 1.3, 1.3, gm, 0, 0.65, 0, 0.03)); gift.add(box(1.32, 1.32, 0.2, flat(0xffffff, 0.4), 0, 0.65, 0)); gift.add(box(0.2, 1.32, 1.32, flat(0xffffff, 0.4), 0, 0.65, 0));
  const lid = box(1.42, 0.24, 1.42, gm, 0, 1.4, 0, 0.03); gift.add(lid);
  for (const s of [-1, 1]) { const bow = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.07, 10, 24), flat(0xffffff, 0.4)); bow.position.set(s * 0.2, 1.62, 0); bow.rotation.y = Math.PI / 2; bow.rotation.x = s * 0.5; gift.add(bow); }
  const gl = panel(1.0, 0.36, { draw: (c, W, H) => drawLabel(c, W, H, 'ERGO', { bg: '#16243a', fg: ORANGE, border: false }) }); gl.position.set(0, 0.7, 0.661); gift.add(gl); readable(gl, 'ERGO', { key: false });
  const gLight = new THREE.PointLight(0xffb84d, 0, 6, 1.4); gLight.position.set(0, 1.2, 1.2); gift.add(gLight);
  gift.position.set(0.9, 0.62, -4); G.add(gift);
  // small boxes thrown to the crowd
  const smalls = []; for (let i = 0; i < 8; i++) { const b = new THREE.Group(); b.add(box(0.3, 0.3, 0.3, gm, 0, 0, 0, 0.02)); b.add(box(0.31, 0.31, 0.06, flat(0xffffff, 0.4), 0, 0, 0)); b.add(box(0.06, 0.31, 0.31, flat(0xffffff, 0.4), 0, 0, 0));
    const lb = panel(0.24, 0.09, { px: 128, draw: (c, W, H) => drawLabel(c, W, H, 'ERGO', { bg: '#16243a', fg: ORANGE, border: false }) }); lb.position.set(0, 0, 0.156); b.add(lb); b.visible = false; G.add(b); smalls.push(b); }
  // giant Trainium chip that drops behind
  const chip = new THREE.Group(); chip.add(box(2.4, 2.4, 0.2, flat(0x1b1712, 0.3), 0, 0, 0, 0.03)); chip.add(box(1.8, 1.8, 0.24, flat(0xff9a1f, 0.35), 0, 0, 0, 0.03));
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { chip.add(box(0.1, 0.34, 0.06, flat(0xe2ac2e, 0.2), -1.0 + i * 0.25, s * 1.35, 0)); chip.add(box(0.34, 0.1, 0.06, flat(0xe2ac2e, 0.2), s * 1.35, -1.0 + i * 0.25, 0)); }
  const cl = panel(1.5, 0.45, { glow: true, draw: (c, W, H) => drawLabel(c, W, H, 'TRAINIUM', { bg: '#1b1712', fg: ORANGE, border: false }) }); cl.position.z = 0.13; chip.add(cl); readable(cl, 'TRAINIUM', { key: false });
  const chLight = new THREE.PointLight(0xff9a1f, 0, 10, 1.3); chLight.position.set(0, 0, 1.5); chip.add(chLight);
  chip.position.set(-1.6, 30, -5.0); G.add(chip);
  lacquer(G);
  // crowd marks: two loose rows in front of the stage
  const crowd = []; const rr = rng(9); for (let i = 0; i < 9; i++) { const row = i < 5 ? 0 : 1; crowd.push(V3(X - 3.2 + (row ? 0.7 : 0) + (i % 5) * 1.6 + (rr() - 0.5) * 0.4, 0, -0.6 + row * 1.6 + (rr() - 0.5) * 0.3)); }
  return {
    X, gift, smalls, chip, crowd, stageTop: 0.62, BZ: V3(X - 0.4, 0.62, -3.5), giftW: () => gift.getWorldPosition(V3()),
    update(t, o = {}) {
      const k = o.rise ? ease(o.rise, o.rise + 0.5, t) : 1; gift.position.y = 0.62 - 1.6 * (1 - k); gift.scale.setScalar(o.rise ? Math.max(0.001, k * (1 + 0.15 * Math.max(0, Math.sin(clamp((t - o.rise - 0.5) / 0.3) * Math.PI)))) : 1);
      lid.position.y = 1.4 + (o.pop ? 0.35 * ease(o.pop, o.pop + 0.15, t) : 0); gLight.intensity = 6 * k;
      spots.forEach((s, i) => { s.target.position.set(Math.sin(t * 1.6 + i * 2) * 2.5, 1, -4 + Math.cos(t * 1.3 + i) * 1.5); });
      // throws: [tThrow, crowdIndex]
      smalls.forEach((b, i) => { const th = o.throws && o.throws[i]; if (!th) { b.visible = false; return; } const [t0, ci] = th, from = V3(-0.2, 1.95, -3.3), dst = crowd[ci].clone().sub(V3(X, 0, 0)).add(V3(0.12, 1.25, 0)), u = clamp((t - t0) / 0.6);
        b.visible = t >= t0; b.position.copy(arc(from, dst, u, 1.6)); b.rotation.set(u * 6, u * 4, 0); if (o.held && t > t0 + 0.6) b.position.copy(o.held(ci).sub(V3(X, 0, 0))); });
      const kc = o.chip ? ease(o.chip, o.chip + 0.35, t) : 0; chip.position.y = lerp(14, 2.6, kc) + (t > (o.chip || 1e9) + 0.35 ? 0.08 * Math.max(0, Math.sin(clamp((t - o.chip - 0.35) / 0.3) * Math.PI)) : 0); chip.visible = kc > 0; chLight.intensity = 12 * kc; chip.rotation.z = 0.05 * Math.sin(t * 2);
    },
  };
}

// ------------------------------------------------------------------ glowing data cubes flying along arcs (from -> to)
export function dataStream(scene, n = 120, col = 0xff9a1f) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.8), toneMapped: false }), n); m.frustumCulled = false; scene.add(m);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), Z = new THREE.Matrix4().makeScale(0, 0, 0), S = V3();
  return {
    // streams: [{ from, to, t0, h (arc height), n, size, rate }]
    update(t, streams = []) {
      let i = 0;
      for (const s of streams) { if (t < s.t0) continue; const N = s.n || 24, rate = s.rate || 1.2;
        for (let j = 0; j < N && i < n; j++) { const life = (t - s.t0) * rate - j / N; if (life < 0) continue; const u = life % 1;
          const p = arc(s.from, s.to, u, s.h ?? 0.3).add(V3(Math.sin(j * 7.1) * 0.05, Math.cos(j * 3.3) * 0.05, Math.sin(j * 2.7) * 0.05));
          e.set(t * 4 + j, t * 3 + j * 2, 0); q.setFromEuler(e); const sz = (s.size || 0.035) * (0.6 + 0.4 * Math.sin(u * Math.PI)); S.set(sz, sz, sz); M.compose(p, q, S); m.setMatrixAt(i++, M); } }
      for (; i < n; i++) m.setMatrixAt(i, Z); m.instanceMatrix.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ Alexa dots: blue glows popping on across the night town
export function deviceDots(scene) {
  const P = []; const r = rng(17);
  for (let x = -88; x <= 88; x += 4) for (const z of [-2, 14, 30, 46, 62]) for (let k = 0; k < 2; k++) P.push(V3(x + (r() - 0.5) * 3, 1.2 + r() * 3.5, z + 2.2 + (r() - 0.5) * 2 - (z > 0 ? 0 : 0)));
  P.sort((a, b) => Math.hypot(a.x + 4, a.z) - Math.hypot(b.x + 4, b.z));
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.45, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x2fd0ff).multiplyScalar(2.4), toneMapped: false }), P.length); m.frustumCulled = false; scene.add(m);
  const M = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  const upd = (t, t0) => { P.forEach((p, i) => { const k = clamp((t - t0) * 2.2 - i / P.length * 3.2); if (k <= 0) { m.setMatrixAt(i, Z); return; } const s = (k < 1 ? k * 1.4 : 1) * (0.85 + 0.15 * Math.sin(t * 6 + i)); M.makeScale(s, s, s).setPosition(p); m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true; };
  upd(-1, 0); return { update: upd };
}

// ------------------------------------------------------------------ hall gags: a brick wall in the aisle, a hand-crank generator
export function brickWall(w = 2.6, h = 2.6) {
  const c = canvas(1024, 1024), g = c.getContext('2d'); g.fillStyle = '#8a4a32'; g.fillRect(0, 0, 1024, 1024); const r = rng(2);
  for (let y = 0; y < 1024; y += 64) for (let x = (y / 64) % 2 ? -64 : 0; x < 1024; x += 128) { g.fillStyle = ['#b2583a', '#a5503a', '#c0623f', '#9a4a32'][Math.floor(r() * 4)]; g.fillRect(x + 4, y + 4, 120, 56); }
  g.fillStyle = '#ffd400'; g.fillRect(150, 380, 724, 250); g.fillStyle = '#16161a'; g.fillRect(170, 400, 684, 210); txt(g, 1024, 1024, 'POWER LIMIT', 470, 92, '#ffd400'); txt(g, 1024, 1024, '⚡ 0 WATTS LEFT ⚡', 560, 48, '#ffffff');
  const W = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.3), [flat(0x8a4a32), flat(0x8a4a32), flat(0x8a4a32), flat(0x8a4a32), new THREE.MeshStandardMaterial({ map: ctex(c), roughness: 0.9 }), flat(0x8a4a32)]);
  m.position.y = h / 2; m.castShadow = true; W.add(m); return W;
}
export function crankGen() {
  const G = new THREE.Group(); G.add(box(0.7, 0.8, 0.5, flat(0xd9342b, 0.5), 0, 0.4, 0, 0.04)); G.add(box(0.5, 0.18, 0.02, glowMat(0x4dff8a, 1.2), 0, 0.6, 0.26));
  const wheel = new THREE.Group(); wheel.position.set(0, 0.55, 0.32); G.add(wheel);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 24), flat(0x16161a, 0.4)); disc.rotation.x = Math.PI / 2; wheel.add(disc);
  wheel.add(box(0.05, 0.3, 0.04, flat(0xbfc6d0, 0.3), 0, 0.15, 0.04)); const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.18, 12), flat(0x16161a, 0.4)); hd.rotation.x = Math.PI / 2; hd.position.set(0, 0.3, 0.12); wheel.add(hd);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 3, 8), flat(0x16161a, 0.6)); cable.rotation.z = Math.PI / 2; cable.position.set(-1.6, 0.05, 0); G.add(cable);
  G.wheel = wheel; G.handle = (a) => V3(0, 0.55 + Math.cos(a) * 0.3, 0.32 + 0.16).applyAxisAngle(V3(0, 0, 1), 0).add(V3(Math.sin(a) * 0.3 * 0, 0, 0));
  return G;
}
