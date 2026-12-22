// Camera grammar: every angle has a purpose. Pick the shot by what the line MEANS, not by habit.
//   import { shotCam, playCam, PURPOSE } from 'engine/camera.js';
//   const plan = shotCam('heroLow', { at: hero.head(), face: V3(0, 0, 1), dur: 3.2 });
//   update(t) { playCam(stage, t, t0, t1, plan); ...pose characters after the camera... }
// A plan is a pure description: plan.pose(u) -> { p, l, fov, roll } for u = 0..1 across the shot. The move always
// keeps going (push-ins zoom about 8 % a second, so `film.mjs check` never flags a slow camera).
// Sizes are in head radii (R, default 0.2 m), so presets work for any character scale.
import { THREE, V3, clamp, lerp, smooth, DEG } from './core.js';

// What each angle says. The direction pass (SKILL.md) picks the preset from the line's meaning.
export const PURPOSE = {
  power:    'heroLow',     // winning, confidence, a boss move: low camera looking up
  losing:   'highSmall',   // overwhelmed, small, outnumbered: high and wide, pulling away
  secret:   'ots',         // spying, a hidden plan, watching someone: over the shoulder
  thing:    'insert',      // the object, number or document the line is about: a close-up of it
  scale:    'scale',       // "huge", "tiny", "a billion": the subject small against the big thing
  reveal:   'reveal',      // a twist, "but actually": start tight, pull back to show the truth
  explain:  'medium',      // explaining with the hands: waist-up, both hands in frame
  punch:    'talker',      // a punchline or direct address: close and centred, pushing in
  tension:  'dutch',       // danger, wrongness, chaos: tilted frame
  journey:  'follow',      // going somewhere, a process: tracking beside the moving subject
  compare:  'orbit',       // two sides, a choice: an arc around the subject
};
// The `type` each preset gives the shot (film.mjs check face-size ranges, see core.js TYPE_W).
export const PRESET_TYPE = { talker: 'talker', medium: 'interior', heroLow: 'talker', highSmall: 'wide', insert: 'insert',
  ots: 'ots', reveal: 'tracking', scale: 'scale', follow: 'tracking', orbit: 'twoshot', dutch: 'talker' };

const pushK = (dur, rate = 0.08, min = 0.55) => Math.max(min, 1 - rate * (dur || 3));   // 8 %/s push-in by default
const flatDir = (v) => { const d = V3(v.x, 0, v.z); return d.lengthSq() < 1e-8 ? V3(0, 0, 1) : d.normalize(); };

// shotCam(kind, o) -> { kind, type, pose(u) }
//   o.at: world point of the subject (the hero's head, or the centre of the thing)
//   o.face: the direction the subject faces (the camera goes on that side), default +z
//   o.target: second point (ots: what the character looks at; insert: the object; scale: the big thing)
//   o.R: head radius (0.2); o.side: -1 | 1 (which shoulder / which side, default 1); o.dur: shot length in s
//   o.dist, o.height, o.fov, o.roll: multiply / override the preset's numbers; o.size: object size in m (insert)
export function shotCam(kind, o = {}) {
  const at = o.at.clone ? o.at.clone() : V3(...o.at), R = o.R ?? 0.2, s = o.side ?? 1, dur = o.dur ?? 3;
  const F = flatDir(o.face || V3(0, 0, 1)), UP = V3(0, 1, 0), SIDE = F.clone().cross(UP).normalize();   // SIDE = right of the camera
  const dm = o.dist ?? 1, hm = o.height ?? 1;
  const pt = (d, side, h, base = at) => base.clone().addScaledVector(F, d * R * dm).addScaledVector(SIDE, side * R * s).addScaledVector(UP, h * R * hm);
  const make = (p0, p1, l0, l1, fov0, fov1 = fov0, roll0 = 0, roll1 = roll0) => ({ kind, type: PRESET_TYPE[kind] || 'tracking',
    pose: (u) => ({ p: p0.clone().lerp(p1, u), l: l0.clone().lerp(l1, u), fov: o.fov ?? lerp(fov0, fov1, u), roll: (o.roll ?? 0) + lerp(roll0, roll1, u) }) });
  const k = pushK(dur);
  switch (kind) {
    case 'talker': return make(pt(10, 1.2, 0.2), pt(10 * k, 0.8, 0.1), pt(0, 0, -0.4), pt(0, 0, -0.3), 40);
    case 'medium': return make(pt(17, 1.8, -0.6), pt(17 * k, 1.2, -0.6), pt(0, 0, -1.8), pt(0, 0, -1.5), 40);
    case 'heroLow': return make(pt(10, 2.2, -3.2), pt(10 * k, 1.6, -2.8), pt(0, 0, -0.2), pt(0, 0, -0.1), 44, 42, 0, 3 * s);
    case 'highSmall': return make(pt(26, 4, 22), pt(30 / k, 5, 30 / k), pt(0, 0, -2), pt(0, 0, -3), 46, 50);
    case 'dutch': return make(pt(11, 1.5, 0.6), pt(11 * k, 1, 0.4), pt(0, 0, -0.4), pt(0, 0, -0.3), 40, 38, 8 * s, 10 * s);
    case 'reveal': { const far = o.far ?? Math.min(46, 8 + 10 * dur); return make(pt(8, 0.8, 0), pt(far, 6, far * 0.25), pt(0, 0, -0.3), pt(0, 0, -3), 38, 46); }
    case 'orbit': {
      const deg = (o.deg ?? 40) * DEG, d = 15 * R * dm;
      return { kind, type: PRESET_TYPE.orbit, pose: (u) => {
        const a = (u - 0.5) * deg * s, dir = F.clone().applyAxisAngle(UP, a);
        return { p: at.clone().addScaledVector(dir, d * lerp(1, 0.9, u)).addScaledVector(UP, R * hm), l: at.clone().addScaledVector(UP, -0.8 * R), fov: o.fov ?? 40, roll: o.roll ?? 0 };
      } };
    }
    case 'follow': {   // call shotCam every frame with the moving subject's current point; `face` = its travel direction
      const side = SIDE.clone().multiplyScalar(-s), base = at.clone().addScaledVector(side, 16 * R * dm).addScaledVector(F, 3 * R).addScaledVector(UP, 0.5 * R * hm);
      const look = at.clone().addScaledVector(F, 2 * R).addScaledVector(UP, -0.6 * R);
      return make(base, base.clone().addScaledVector(F, 0.4 * R * dur).addScaledVector(side, -R * dur * 0.5), look, look.clone().addScaledVector(F, 0.4 * R * dur), 42);
    }
    case 'ots': {   // at = the watcher's head, target = what they watch; the camera sits behind the watcher's shoulder
      const tg = o.target.clone ? o.target.clone() : V3(...o.target), back = flatDir(at.clone().sub(tg));
      const sd = back.clone().cross(UP).normalize();
      const p0 = at.clone().addScaledVector(back, 11 * R * dm).addScaledVector(sd, 3.5 * R * s).addScaledVector(UP, 0.6 * R * hm);
      const p1 = p0.clone().lerp(tg, Math.min(0.3, 0.07 * dur)).addScaledVector(sd, 0.4 * R * s);
      const l0 = tg.clone().addScaledVector(sd, 0.8 * R * s);   // the target sits off-centre, the watcher's shoulder at the other edge
      return make(p0, p1, l0, tg.clone().addScaledVector(sd, 0.5 * R * s), o.fov ?? 36);
    }
    case 'insert': {   // target = the object (default: at); size = its width in metres; the camera comes from `face`
      const tg = o.target ? (o.target.clone ? o.target.clone() : V3(...o.target)) : at.clone(), size = o.size ?? 0.4;
      const tanH = Math.tan(((o.fov ?? 32) / 2) * DEG) * (9 / 16), d0 = (size * 0.65) / tanH;   // the object fills ~75 % of the width
      const p0 = tg.clone().addScaledVector(F, d0 * dm).addScaledVector(UP, d0 * 0.35 * hm).addScaledVector(SIDE, d0 * 0.15 * s);
      return make(p0, tg.clone().lerp(p0, k), tg, tg, o.fov ?? 32, (o.fov ?? 32) - 2);
    }
    case 'scale': {   // at = the small subject, target = the big thing; low and far, looking up between them
      const tg = o.target.clone ? o.target.clone() : V3(...o.target);
      const mid = at.clone().lerp(tg, 0.3), d = (o.far ?? 40) * R * dm;   // the subject low in the frame, the big thing towering
      const p0 = at.clone().addScaledVector(F, d).addScaledVector(SIDE, 4 * R * s).setY(Math.max(0.25, at.y - 4 * R * hm));
      return make(p0, p0.clone().lerp(at, Math.min(0.35, 0.1 * dur)).setY(p0.y), mid, mid.clone().lerp(tg, 0.08), o.fov ?? 60);
    }
    default: throw new Error(`shotCam: unknown preset '${kind}' (${Object.keys(PRESET_TYPE).join(' ')})`);
  }
}

// Place a camera: position, look point, roll (degrees), fov, plus an optional sideways kick (impacts).
export function aimCam(cam, p, l, roll = 0, fov = 40, kick = 0) {
  cam.position.copy(p); cam.fov = fov; cam.near = Math.min(cam.near, 0.05); cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); cam.lookAt(l); cam.rotateZ(roll * DEG);
  if (kick) cam.translateX(kick); cam.updateMatrixWorld(true);
}
// A 7-frame impact kick that flips sign every frame and decays (reference: about 4 px, not a long wobble).
export const kickAt = (t, t0, amp = 0.014) => { const f = Math.floor((t - t0) * 30); return f >= 0 && f < 7 ? amp * (1 - f / 7) * (f % 2 ? 1 : -1) : 0; };
// Shot progress that is moving from the very first frame (part linear, part eased), so no shot opens on a dead hold.
export const moveU = (t, t0, t1) => { const k = clamp((t - t0) / (t1 - t0)); return 0.55 * k + 0.45 * smooth(k); };

// playCam(stage, t, t0, t1, plan, { kick?: amp | false, kickAt?: t }) -> u. Aims the stage camera, moves the sky,
// keeps the sun's shadow box on the look point. Call it BEFORE posing characters (faces draw toward the camera).
export function playCam(stage, t, t0, t1, plan, o = {}) {
  const u = moveU(t, t0, t1), k = plan.pose(u, t);
  aimCam(stage.camera, k.p, k.l, k.roll, k.fov, o.kick ? kickAt(t, o.kickAt ?? t0, o.kick) : 0);
  stage.frame(); stage.follow(k.l.x, 0, k.l.z); return u;
}
// The old free move (from the Amazon video): p0 -> p1 looking l0 -> l1. o: { fov, roll0, roll, kick, kt }.
export function camMove(stage, t, t0, t1, p0, p1, l0, l1, o = {}) {
  const u = moveU(t, t0, t1), L = l0.clone().lerp(l1, u);
  aimCam(stage.camera, p0.clone().lerp(p1, u), L, (o.roll0 || 0) + (o.roll || 0) * u, o.fov ?? 40, o.kick === false ? 0 : kickAt(t, o.kt ?? t0, o.kick ?? 0.012));
  stage.frame(); stage.follow(L.x, 0, L.z); return u;
}
// camTrack(type, keys): a directed camera move through several key frames, with no stops between them (Hermite).
//   keys: [{ t, p: V3 | (t) => V3, l: V3 | (t) => V3, fov, roll }, ...] in absolute time. A function follows a moving
//   subject (l: (t) => hero.headAt(t)). Returns a plan for playCam. Change the angle by cutting; change the distance by moving.
export function camTrack(type, keys) {
  const N = keys.length, ev = (i, t) => { const k = keys[i], v = (x) => (typeof x === 'function' ? x(t) : x); return { p: v(k.p), l: v(k.l), fov: k.fov ?? 40, roll: k.roll ?? 0 }; };
  return { type, pose: (u, t) => {
    let i = 0; while (i < N - 2 && t >= keys[i + 1].t) i++;
    if (N === 1) return ev(0, t);
    const t0 = keys[i].t, t1 = keys[i + 1].t, d = t1 - t0, x = clamp((t - t0) / d), A = ev(i, t), B = ev(i + 1, t), Z = i > 0 ? ev(i - 1, t) : null, C = i < N - 2 ? ev(i + 2, t) : null;
    const h0 = 2 * x ** 3 - 3 * x * x + 1, h1 = x ** 3 - 2 * x * x + x, h2 = 3 * x * x - 2 * x ** 3, h3 = x ** 3 - x * x;
    const f = (g) => { const a = g(A), b = g(B), s = (b - a) / d, m0 = Z ? (b - g(Z)) / (t1 - keys[i - 1].t) : s * 0.8, m1 = C ? (g(C) - a) / (keys[i + 2].t - t0) : s * 0.8; return h0 * a + h1 * d * m0 + h2 * b + h3 * d * m1; };
    return { p: V3(f((q) => q.p.x), f((q) => q.p.y), f((q) => q.p.z)), l: V3(f((q) => q.l.x), f((q) => q.l.y), f((q) => q.l.z)), fov: f((q) => q.fov), roll: f((q) => q.roll) };
  } };
}
export const lerpV = (a, b, u) => a.clone().lerp(b, u);
export { THREE };
