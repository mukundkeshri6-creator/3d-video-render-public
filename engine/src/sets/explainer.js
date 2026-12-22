// Explainer set pieces promoted from "How Amazon Will Win the AI Race" (examples/amazon_ai_race/world2.js).
// dataStream: glowing bits flowing along arcs between two points (connections, money, data); brickWall: a wall to run
// into (a limit, a ban); crankGen: a hand-crank generator (power, effort). All animation is a pure function of time.
import { THREE, V3, rng } from '../core.js';
import { flat, box } from '../materials.js';
import { txt } from '../env.js';

const arc = (a, b, u, h) => a.clone().lerp(b, u).add(V3(0, Math.sin(u * Math.PI) * h, 0));
const glowMat = (hex, k = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), toneMapped: false });
import { canvas, ctex } from '../core.js';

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

export function brickWall(w = 2.6, h = 2.6, o = {}) {   // o: { title, sub } (null title = plain wall)
  const c = canvas(1024, 1024), g = c.getContext('2d'); g.fillStyle = '#8a4a32'; g.fillRect(0, 0, 1024, 1024); const r = rng(2);
  for (let y = 0; y < 1024; y += 64) for (let x = (y / 64) % 2 ? -64 : 0; x < 1024; x += 128) { g.fillStyle = ['#b2583a', '#a5503a', '#c0623f', '#9a4a32'][Math.floor(r() * 4)]; g.fillRect(x + 4, y + 4, 120, 56); }
  if (o.title !== null) { g.fillStyle = '#ffd400'; g.fillRect(150, 380, 724, 250); g.fillStyle = '#16161a'; g.fillRect(170, 400, 684, 210); txt(g, 1024, 1024, o.title ?? 'POWER LIMIT', 470, 92, '#ffd400'); txt(g, 1024, 1024, o.sub ?? '', 560, 48, '#ffffff'); }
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
