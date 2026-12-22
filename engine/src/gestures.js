// Gestures: arms with real elbows and hand shapes, timed like animation (a small wind-up before the move, an
// overshoot, a settle) and never frozen (a slow idle sway while held).
//   import { GEST, gestureArms } from 'engine/gestures.js';
//   const p = stand(ch, { x, z, arms: 'down', face, expr });
//   p.arms = gestureArms(ch, p, [[0, 'rest', 'rest'], [1.2, 'point', 'rest'], [2.0, 'palmUp', 'palmUp']], t);
//   ch.pose(p, cam);
// Each gesture is [elbow, hand, shape] in the character's space (faces +x, side z: s = -1 left arm, +1 right arm),
// relative to the shoulder line `sh` (y) and sized by k = R / 0.2. Keys: [time, leftName, rightName] (or a name for
// both). A name may end in '!' to make that change snappier (a beat on a stressed word).
import { V3, clamp } from './core.js';

const P = (x, y, z) => [x, y, z];
// [elbow xyz, hand xyz, shape] at k = 1, y relative to the shoulder line, z multiplied by the side sign
export const GEST = {
  rest:     [P(0.0, -0.26, 0.27), P(0.03, -0.52, 0.29), 'dot'],
  hips:     [P(-0.08, -0.2, 0.36), P(0.0, -0.36, 0.2), 'fist'],
  point:    [P(0.05, -0.1, 0.39), P(0.13, 0.0, 0.64), 'point'],
  pointUp:  [P(0.05, -0.1, 0.35), P(0.1, 0.2, 0.37), { shape: 'point', dir: V3(0.1, 1, 0) }],
  thumbsUp: [P(0.04, -0.24, 0.41), P(0.1, -0.04, 0.53), 'thumb'],
  fistPump: [P(0.02, 0.04, 0.37), P(0.06, 0.32, 0.33), 'fist'],
  palmUp:   [P(0.05, -0.3, 0.3), P(0.27, -0.24, 0.42), { shape: 'open', dir: V3(0.3, 0.25, 1) }],
  shrug:    [P(0.0, -0.22, 0.37), P(0.12, -0.04, 0.52), { shape: 'open', dir: V3(0.2, 0.6, 1) }],
  stop:     [P(0.05, -0.12, 0.41), P(0.12, 0.05, 0.62), { shape: 'open', dir: V3(0, 1, 0.15), spread: 0.8 }],
  count1:   [P(0.04, -0.2, 0.41), P(0.09, 0.07, 0.5), { shape: 'point', dir: V3(0.05, 1, 0) }],
  count2:   [P(0.04, -0.2, 0.41), P(0.09, 0.07, 0.5), { shape: 'two', dir: V3(0.05, 1, 0) }],
  count3:   [P(0.04, -0.2, 0.41), P(0.09, 0.07, 0.5), { shape: 'three', dir: V3(0.05, 1, 0) }],
  wag:      [P(0.04, -0.2, 0.41), P(0.1, 0.08, 0.5), { shape: 'point', dir: V3(0.05, 1, 0) }],
  chin:     [P(0.22, -0.26, 0.2), P(0.2, -0.04, 0.09), 'fist'],
  temple:   [P(0.06, -0.06, 0.38), P(0.06, 0.26, 0.3), { shape: 'point', dir: V3(0, 0.3, -1) }],
  headGrab: [P(0.04, 0.02, 0.4), P(0.03, 0.27, 0.31), { shape: 'open', dir: V3(0, 1, -0.3) }],
  rub:      [P(0.1, -0.3, 0.33), P(0.3, -0.28, 0.08), { shape: 'claw', dir: V3(0.3, 0.6, -1) }],
  money:    [P(0.04, -0.22, 0.41), P(0.1, -0.02, 0.52), { shape: 'pinch', dir: V3(0.1, 1, 0.1) }],
  present:  [P(0.04, -0.22, 0.4), P(0.1, -0.12, 0.66), { shape: 'open', dir: V3(0.1, 0.3, 1) }],
};

// idle life per gesture: [amplitude (m at k=1), speed (rad/s)] for the hand, plus animated finger params
const LIFE = {
  wag: (t) => ({ wag: 22 * Math.sin(t * 9) }),
  rub: (t, s) => ({ dz: s * 0.035 * Math.sin(t * 10), dy: 0.012 * Math.sin(t * 20) }),
  money: (t) => ({ wag: 10 * Math.sin(t * 14) }),
  fistPump: (t) => ({ dy: 0.03 * Math.max(0, Math.sin(t * 7)) }),
};

const lerp3 = (a, b, u) => a.clone().lerp(b, u);
// anticipation + overshoot: a ~6% wind-up the other way, then past the target by ~7%, settling
const BACK = 1.25;
const animEase = (u) => {
  u = clamp(u);
  if (u < 0.5) { const x = 2 * u; return (x * x * ((BACK + 1) * x - BACK)) / 2; }
  const x = 2 * u - 2; return (x * x * ((BACK + 1) * x + BACK) + 2) / 2;
};

function place(name, s, k, sh, x, z, t) {
  const g = GEST[name] || GEST.rest;
  // keep reach inside a vertical frame: sideways distance past 0.3 is compressed (a hand never flies off-screen)
  const side = (v) => (v > 0.3 ? 0.3 + (v - 0.3) * 0.5 : v);
  const at = (p) => V3(x + p[0] * k, sh + p[1] * k, z + s * side(p[2]) * k);
  let e = at(g[0]), h = at(g[1]), shape = g[2];
  const life = LIFE[name] ? LIFE[name](t, s) : {};
  if (life.dz) h.z += life.dz * k; if (life.dy) h.y += life.dy * k;
  if (life.wag !== undefined) shape = { ...(typeof shape === 'object' ? shape : { shape }), wag: life.wag };
  // idle sway so a held pose is never frozen
  const ph = s * 1.7 + name.length;
  h.y += Math.sin(t * 1.9 + ph) * 0.006 * k; h.x += Math.sin(t * 1.3 + ph) * 0.005 * k; e.y += Math.sin(t * 1.9 + ph - 0.6) * 0.004 * k;
  // a mirrored dir for the left arm
  if (typeof shape === 'object' && shape.dir && s < 0) shape = { ...shape, dir: V3(shape.dir.x, shape.dir.y, -shape.dir.z) };
  return [e, h, shape];
}

/** arms for pose p (from stand/sitOn) at time t, from gesture keys [[time, left, right], ...] */
export function gestureArms(ch, p, keys, t, o = {}) {
  const k = ch.R / 0.2, sh = p.neck.y - ch.R * 0.12, x = p.neck.x, z = p.neck.z;
  const dur = o.dur ?? 0.38;
  return [0, 1].map((i) => {
    const s = i ? 1 : -1;
    const names = keys.map((kk) => (Array.isArray(kk[1]) ? kk[1][i] : kk.length > 2 ? kk[1 + i] : kk[1]));
    let j = 0; while (j < keys.length - 1 && keys[j + 1][0] <= t) j++;
    const cur = names[j].replace('!', '');
    if (j === 0 && t < keys[0][0]) return place(cur, s, k, sh, x, z, t);
    const prev = j > 0 ? names[j - 1].replace('!', '') : cur;
    const d = names[j].endsWith('!') ? dur * 0.7 : dur;
    const u = (t - keys[j][0]) / d;
    if (prev === cur || u >= 1) return place(cur, s, k, sh, x, z, t);
    const A = place(prev, s, k, sh, x, z, t), B = place(cur, s, k, sh, x, z, t), e = animEase(u);
    // the elbow leads, the hand follows a few frames behind (overlapping action)
    const eu = animEase(Math.min(1, u * 1.25));
    return [lerp3(A[0], B[0], eu), lerp3(A[1], B[1], e), u < 0.45 ? A[2] : B[2]];
  });
}
