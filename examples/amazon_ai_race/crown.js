// A royal crown in 3D: polished gold band with alternating tall/short points topped with pearls, red velvet cap, a gold
// orb + cross on top, jewels round the band (big ruby at the front), and twinkling star sparkles. Sits on a 2D head:
// crown.wear(ch, cam, t) every frame after ch.pose().
import { THREE, V3, CHAR_LAYER } from 'engine/core.js';

const gold = () => new THREE.MeshPhysicalMaterial({ color: 0xffd447, metalness: 0.85, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0xc98a00, emissiveIntensity: 0.6, envMapIntensity: 2.2 });
const gem = (c, e) => new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.1, roughness: 0.05, transmission: 0, clearcoat: 1, emissive: e, emissiveIntensity: 0.9 });
let starTex = null;
function star() {
  if (!starTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 60); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(0.18, 'rgba(255,240,170,0.9)'); gr.addColorStop(1, 'rgba(255,220,120,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#fffbe6'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 9 : 62; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.closePath(); g.fill();
    starTex = new THREE.CanvasTexture(c); starTex.colorSpace = THREE.SRGBColorSpace;
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, blending: THREE.AdditiveBlending }));
  s.renderOrder = 10; return s;
}

export function makeCrown(scene) {
  const G = new THREE.Group(), C = new THREE.Group(); G.add(C); scene.add(G);
  const Au = gold(), N = 10, r0 = 0.62, r1 = 0.7, h = 0.3;
  // velvet cap inside
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb3122c, roughness: 0.55, emissive: 0x3a0008, emissiveIntensity: 0.6 }));
  cap.scale.set(1, 0.62, 1); cap.position.y = h * 0.55; C.add(cap);
  // band (slight flare), rims
  const band = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 48, 1, true), Au); band.material.side = THREE.DoubleSide; band.position.y = h / 2; C.add(band);
  for (const [y, r, t] of [[0.01, r0 + 0.01, 0.05], [h, r1 + 0.005, 0.04]]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(r, t, 12, 64), Au); ring.rotation.x = Math.PI / 2; ring.position.y = y; C.add(ring); }
  // points: alternating tall fleur-ish spikes with pearls / short ones with gems
  const pearl = new THREE.MeshPhysicalMaterial({ color: 0xfff6e6, roughness: 0.15, clearcoat: 1, emissive: 0x554a3a, emissiveIntensity: 0.5 });
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, tall = i % 2 === 0, L = tall ? 0.42 : 0.24;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(tall ? 0.13 : 0.1, L, 4), Au);
    sp.position.set(Math.sin(a) * r1 * 0.98, h + L / 2 - 0.01, Math.cos(a) * r1 * 0.98); sp.rotation.y = a + Math.PI / 4; sp.rotation.x = 0; C.add(sp);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(tall ? 0.07 : 0.055, 16, 12), tall ? pearl : Au); tip.position.set(Math.sin(a) * r1 * 0.98, h + L + 0.02, Math.cos(a) * r1 * 0.98); C.add(tip);
  }
  // jewels round the band: big ruby front, sapphires/emeralds alternating
  const cols = [[0xe0102e, 0x6a0010], [0x1f5cff, 0x0a1f70], [0x18c25a, 0x064a20], [0x1f5cff, 0x0a1f70], [0xb84dff, 0x3a0a6a]];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, front = i === 0, [c, e] = cols[i % cols.length];
    const j = new THREE.Mesh(new THREE.SphereGeometry(front ? 0.12 : 0.075, 20, 14), gem(c, e)); j.scale.set(1, front ? 1.25 : 1, 0.55);
    const rr = r0 + (r1 - r0) * 0.5 + 0.02; j.position.set(Math.sin(a) * rr, h * 0.5, Math.cos(a) * rr); j.rotation.y = a; C.add(j);
    if (front) { const set = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 24), Au); set.position.copy(j.position); set.rotation.y = a; set.scale.set(1, 1.25, 1); C.add(set); }
  }
  // orb + cross on top
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), Au); orb.position.y = h * 0.55 + 0.6 * 0.62 + 0.06; C.add(orb);
  const cr1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.05), Au), cr2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.05), Au);
  cr1.position.y = orb.position.y + 0.18; cr2.position.y = orb.position.y + 0.2; C.add(cr1, cr2);
  // warm glow so the gold reads in any room, and sparkles
  const lt = new THREE.PointLight(0xffd27a, 0, 1.2, 1.6); lt.position.set(0, 0.6, 0.6); G.add(lt);
  const stars = [0, 1, 2, 3].map(() => { const s = star(); G.add(s); return s; });
  const SP = [[-0.62, 0.72, 0.35], [0.7, 0.55, 0.3], [0.1, 1.05, 0.4], [0.5, 0.95, 0.2]];
  // ink outline like the characters: an inverted hull behind every solid part
  const ink = new THREE.MeshBasicMaterial({ color: 0x2b1a12, side: THREE.BackSide });
  for (const m of [...C.children]) if (m.isMesh && m !== cap) { const o = m.clone(); o.material = ink; o.scale.multiplyScalar(1.07); if (m === band) o.scale.set(1.04, 1.06, 1.04); C.add(o); }
  G.traverse((ob) => { if (ob.isSprite) ob.layers.set(CHAR_LAYER); else if (ob.isLight) ob.layers.enableAll(); else { ob.layers.set(0); ob.layers.enable(CHAR_LAYER); } });
  G.visible = false;
  return {
    group: G,
    hide() { G.visible = false; },
    // ch: character, cam: camera, t: time (for twinkle), o.tilt: rakish tilt in radians
    wear(ch, cam, t = 0, o = {}) {
      const R = ch.R, hw = ch.headWorld(); G.visible = true;
      G.scale.setScalar(R * (o.size ?? 1.12));
      G.position.copy(hw).add(V3(0, R * (o.lift ?? 0.56), 0));
      const d = cam.position.clone().sub(hw).setY(0); const yaw = Math.atan2(d.x, d.z);
      G.rotation.set(0, 0, 0); G.rotateY(yaw); G.rotateZ(o.tilt ?? -0.12); G.rotateX(-0.08);
      lt.intensity = 0.6;
      stars.forEach((s, i) => { const [x, y, z] = SP[i], k = Math.max(0, Math.sin(t * 5.5 + i * 1.9)); s.position.set(x, y, z); s.scale.setScalar(k * k * (i === 2 ? 0.75 : 0.55)); s.material.opacity = k; });
      G.updateMatrixWorld(true);
    },
  };
}
