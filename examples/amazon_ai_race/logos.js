// Company logos printed on the characters' shirts (simplified cartoon versions, drawn on a canvas).
// addLogo(ch, spec.logo) after makeChar: the badge is parented to the torso, so it follows every pose.
//   logo: { kind: 'amazon' | 'openai' | 'google' | 'x', size: metres, angle: radians off the chest centre, y: 0..0.5 of torso height }
import { THREE, canvas, ctex, CHAR_LAYER } from 'engine/core.js';

const INK = '#1b1712';
const DRAW = {
  amazon(g, S, W, o = {}) {   // wordmark (o.color, default white) with an orange smile-arrow (canvas W x S, W = 2S)
    g.fillStyle = o.color ?? '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; let px = S * 0.62;
    g.font = `800 ${px}px Cap, sans-serif`; const tw = g.measureText('amazon').width; if (tw > W * 0.9) px *= W * 0.9 / tw; g.font = `800 ${px}px Cap, sans-serif`;
    g.fillText('amazon', W / 2, S * 0.4);
    g.strokeStyle = '#ff9a1f'; g.lineWidth = S * 0.11; g.lineCap = 'round'; g.beginPath(); g.moveTo(W * 0.22, S * 0.7); g.quadraticCurveTo(W * 0.48, S * 0.92, W * 0.74, S * 0.7); g.stroke();
    g.fillStyle = '#ff9a1f'; g.beginPath(); g.moveTo(W * 0.8, S * 0.6); g.lineTo(W * 0.68, S * 0.64); g.lineTo(W * 0.77, S * 0.8); g.closePath(); g.fill();
  },
  openai(g, S) {   // black six-loop knot on a white disc
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(S / 2, S / 2, S * 0.46, 0, 6.29); g.fill(); g.strokeStyle = INK; g.lineWidth = S * 0.04; g.stroke();
    g.strokeStyle = '#111111'; g.lineWidth = S * 0.065;
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.beginPath(); g.ellipse(S / 2 + Math.cos(a) * S * 0.12, S / 2 + Math.sin(a) * S * 0.12, S * 0.2, S * 0.09, a + 0.6, 0, 6.29); g.stroke(); }
  },
  google(g, S) {   // four-colour G on a white disc
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(S / 2, S / 2, S * 0.46, 0, 6.29); g.fill(); g.strokeStyle = INK; g.lineWidth = S * 0.04; g.stroke();
    const c = S / 2, r = S * 0.25; g.lineWidth = S * 0.12; g.lineCap = 'butt';
    [['#ea4335', -2.45, -0.75], ['#fbbc05', 2.45, 3.85], ['#34a853', 0.75, 2.45], ['#4285f4', 0, 0.75]].forEach(([col, a0, a1]) => { g.strokeStyle = col; g.beginPath(); g.arc(c, c, r, a0, a1); g.stroke(); });
    g.fillStyle = '#4285f4'; g.fillRect(c, c - S * 0.06, r + S * 0.06, S * 0.12);
  },
  x(g, S) {   // bold white X
    g.strokeStyle = '#ffffff'; g.lineCap = 'butt'; g.lineWidth = S * 0.13; g.beginPath(); g.moveTo(S * 0.25, S * 0.2); g.lineTo(S * 0.75, S * 0.8); g.stroke();
    g.lineWidth = S * 0.07; g.beginPath(); g.moveTo(S * 0.75, S * 0.2); g.lineTo(S * 0.25, S * 0.8); g.stroke();
  },
};

export function addLogo(ch, logo) {
  if (!logo || !DRAW[logo.kind]) return null;
  const torso = ch.children.find((c) => c.isMesh && c.userData.rAt);
  if (!torso) return null;
  if (!torso.geometry.boundingBox) torso.geometry.computeBoundingBox();
  const bb = torso.geometry.boundingBox, TH = bb.max.y - bb.min.y, y = (logo.y ?? 0.18) * TH;
  const S = 256, asp = logo.aspect ?? 1, c = canvas(Math.round(S * asp), S), g = c.getContext('2d'); DRAW[logo.kind](g, S, c.width, logo);
  const size = logo.size ?? ch.R * 0.5, a = logo.angle ?? 0, r = torso.userData.rAt(y) * (logo.lift ?? 1.06) + 0.004;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size * asp, size), new THREE.MeshBasicMaterial({ map: ctex(c), transparent: true, alphaTest: 0.05, toneMapped: false, depthWrite: false }));
  // torso frame: +x = facing direction, +y = spine, +z = side
  m.position.set(Math.cos(a) * r, y, Math.sin(a) * r); m.rotation.y = Math.PI / 2 - a;
  m.renderOrder = 2; m.layers.set(CHAR_LAYER); torso.add(m); ch.logo = m;
  return m;
}
