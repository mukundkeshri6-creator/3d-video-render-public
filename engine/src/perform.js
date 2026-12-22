// Performance: direct a character with ACTIONS on a timeline instead of one held pose per shot.
//   import { performer, prop } from 'engine/perform.js';
//   const bo = performer(stage, spec, { t: 45.5, pos: V3(-2, 0, 0), face: V3(0, 0, -1) });   // or { actor: A }
//   bo.walk(45.5, [V3(0.5, 0, -1.1)], { to: 46.8 })      // accelerates, plants its feet, slows down; the body follows the path
//     .turn(46.8, V3(0.5, 0, -3))                        // the head leads, the body follows on a spring, the feet step
//     .look(46.6, (t) => baker.headAt(t))                // head only (up to 75 degrees), the body helps past that
//     .gest(46.9, 'point!', 'rest')                      // gestures.js names
//     .reach(47.6, 1, (t) => box.at(t), { dur: 0.35 })   // hand 1 really travels to a world point (elbow IK, the torso leans in)
//     .free(48.4, 1).expr(47, 'grin').act(48, 'hop');
//   const box = prop(obj).at(0, V3(...)).hand(47.95, bo, 1).to(48.4, V3(...), { dur: 0.3 }).drop(49, 0);
//   update(t) { playCam(...); bo.update(t, stage.camera); box.update(t); }      // camera, then performers, then props
// A performer must not reach for or look at a prop that hangs from its own hand (that is circular): freeze the target just
// before the grab, (t) => box.posAt(Math.min(t, tGrab - 0.01)).
// Every result is a pure function of t (frames are drawn in any order): springs are baked into tables on first use.
import { THREE, V3, clamp, lerp, smooth } from './core.js';
import { PRE, exprAt, talkAt } from './chars.js';
import { actor } from './acting.js';
import { gestureArms } from './gestures.js';

const DT = 1 / 120, TAU = Math.PI * 2, wrap = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const yawOf = (d) => Math.atan2(-d.z, d.x), val = (x, t) => (typeof x === 'function' ? x(t) : x);
// a move with a small wind-up and a small overshoot
const actEase = (u) => { u = clamp(u); const c = 1.1; return u < 0.5 ? ((2 * u) ** 2 * ((c + 1) * 2 * u - c)) / 2 : ((2 * u - 2) ** 2 * ((c + 1) * (2 * u - 2) + c) + 2) / 2; };
const lastAt = (keys, t) => { let k = null; for (const x of keys) if (x.t <= t) k = x; return k; };

export function performer(stage, spec, o = {}) {
  const A = o.actor || actor(stage, spec, o), ch = A.ch, k = ch.R / 0.2, LEG = 0.64 * k * (ch.opts?.legs || 1), TOR = 0.36 * k * (ch.opts?.torso || 1);
  const t00 = o.t ?? 0, K = { moves: [], turns: [], looks: [], hands: [[], []], expr: [[t00 - 9, o.expr || 'calm']], gest: [[t00 - 9, 'rest', 'rest']], lean: [], acts: [], seat: [] };
  const pos0 = (o.pos || V3(0, 0, 0)).clone(), yaw0 = o.face ? yawOf(o.face.clone().sub(pos0)) : 0, seed = o.seed ?? (spec ? JSON.stringify(spec).length * 1.7 : 1);
  let T = null; const dirty = () => { T = null; };

  // ---- where the feet go: position and speed along the walks
  const posAt = (t) => {
    let p = pos0, moving = null;
    for (const m of K.moves) { if (t < m.t) break; if (t >= m.t1) p = m.path[m.path.length - 1]; else { p = null; moving = m; break; } }
    if (!moving) return { p, dir: null, v: 0 };
    const m = moving, u = clamp((t - m.t) / (m.t1 - m.t)), acc = m.run ? 0.15 : 0.22;   // trapezoid speed: ease in, cruise, ease out
    const s = u < acc ? (u * u) / (2 * acc) : u > 1 - acc ? 1 - acc - ((1 - u) ** 2) / (2 * acc) + 0 : u - acc / 2, d = clamp(s / (1 - acc)) * m.L;
    const sp = (u < acc ? u / acc : u > 1 - acc ? (1 - u) / acc : 1) / (1 - acc) * m.L / (m.t1 - m.t);
    let a = 0; for (let i = 0; i < m.path.length - 1; i++) { const l = m.seg[i]; if (d <= a + l || i === m.path.length - 2) return { p: m.path[i].clone().lerp(m.path[i + 1], clamp((d - a) / l)), dir: m.back ? m.path[i].clone().sub(m.path[i + 1]) : m.path[i + 1].clone().sub(m.path[i]), v: sp }; a += l; }
  };
  // ---- bake: turning, head, lean and stride springs at 120 Hz
  const bake = (tEnd) => {
    const n = Math.ceil((tEnd - t00) / DT) + 2; T = { n, end: tEnd, f: new Float32Array(n * 8) };
    let yaw = yaw0, vy = 0, hy = yaw0, vh = 0, hp = 0, lean = 0, vl = 0, dist = 0, amt = 0, pv = 0, steps = 0;
    for (let i = 0; i < n; i++) {
      const t = t00 + i * DT, P = posAt(t), tk = lastAt(K.turns, t), lk = lastAt(K.looks, t), mv = lastAt(K.moves, t);
      let ty = yaw0; if (P.dir) ty = yawOf(P.dir); else { const mEnd = mv ? mv.t1 : -1; if (tk && tk.t >= mEnd - 0.4) ty = yawOf(val(tk.to, t).clone().sub(P.p)); else if (mv) { const q = mv.path; ty = yawOf(q[q.length - 1].clone().sub(q[q.length - 2])) + (mv.back ? Math.PI : 0); } else if (tk) ty = yawOf(val(tk.to, t).clone().sub(P.p)); }
      let th = ty, tp = 0;
      if (lk && lk.to) { const d = val(lk.to, t).clone().sub(P.p.clone().setY((P.p.y || 0) + A.headY)); th = yawOf(d); tp = clamp(d.y / Math.max(0.3, Math.hypot(d.x, d.z)), -0.7, 0.7); const off = wrap(th - ty); if (Math.abs(off) > 1.25 && !P.dir) ty += off - Math.sign(off) * 1.0; }
      if (i === 0) { yaw = ty; hy = th; hp = tp; }
      const w = 11, wh = 19, wl = 12;
      vy += (w * w * wrap(ty - yaw) - 2 * w * vy) * DT; yaw += vy * DT;                                     // body: ~0.35 s, critically damped
      vh += (wh * wh * wrap(th - hy) - 2 * 0.8 * wh * vh) * DT; hy += vh * DT; hp += (tp - hp) * 14 * DT;    // head: leads, small overshoot
      const rel = wrap(hy - yaw); if (Math.abs(rel) > 1.35) hy = yaw + Math.sign(rel) * 1.35;
      const lnk = lastAt(K.lean, t), tl = (lnk ? lnk.v : 0) + P.v * 0.07 * (mv && mv.back ? -1 : 1) + clamp((P.v - pv) / DT * 0.02, -0.16, 0.16);
      vl += (wl * wl * (tl - lean) - 2 * 0.7 * wl * vl) * DT; lean += vl * DT; pv = P.v; dist += P.v * DT;
      amt += (clamp(P.v / 0.5) - amt) * 14 * DT; steps += Math.abs(vy) * DT;
      T.f.set([P.p.x, P.p.z, yaw, hy, hp, lean, dist * (mv && mv.back ? -1 : 1), amt], i * 8);
      if (!T.s) T.s = new Float32Array(n * 2); T.s[i * 2] = steps; T.s[i * 2 + 1] = vy;
    }
  };
  const sample = (t) => {
    const need = Math.max(t00 + 1, ...K.moves.map((m) => m.t1), ...K.turns.map((x) => x.t), ...K.looks.map((x) => x.t), ...K.lean.map((x) => x.t), t) + 3;
    if (!T || t > T.end - 0.1) bake(need);
    const x = clamp((t - t00) / DT, 0, T.n - 2), i = Math.floor(x), u = x - i, g = (c) => lerp(T.f[i * 8 + c], T.f[i * 8 + 8 + c], u);
    return { x: g(0), z: g(1), yaw: g(2), hy: g(3), hp: g(4), lean: g(5), dist: g(6), amt: g(7), steps: lerp(T.s[i * 2], T.s[i * 2 + 2], u), vy: T.s[i * 2 + 1] };
  };
  // ---- one-off body actions, added on top: [dy (hips), lean, headRoll, headYaw, headPitch, side]
  const ACTS = {
    hop: (x) => [x < 0.12 ? -0.07 * Math.sin((x / 0.12) * Math.PI / 2) : x < 0.4 ? -0.07 + 0.2 * Math.sin(((x - 0.12) / 0.28) * Math.PI) : -0.07 * Math.exp(-(x - 0.4) * 9) * Math.cos((x - 0.4) * 16), x < 0.12 ? 0.1 : -0.08 * Math.exp(-(x - 0.12) * 5), 0, 0, 0, 0],
    recoil: (x) => { const e = x < 0.07 ? x / 0.07 : Math.exp(-(x - 0.07) * 2.6); return [-0.05 * e, -0.42 * e, 0.22 * e, 0, 0.25 * e, 0]; },
    stagger: (x) => { const e = Math.exp(-x * 1.5); return [-0.05 * e * Math.abs(Math.sin(x * 9)), -0.3 * e * Math.cos(x * 7), 0.2 * e * Math.sin(x * 9), 0, 0, 0.09 * e * Math.sin(x * 9)]; },
    laugh: (x, d) => { const e = smooth(x / 0.15) * (1 - smooth((x - d) / 0.25)); return [0.022 * e * Math.sin(x * 26), -0.16 * e + 0.03 * e * Math.sin(x * 26), 0.1 * e * Math.sin(x * 5), 0, 0.3 * e, 0]; },
    nod: (x) => { const e = Math.exp(-x * 2.2); return [-0.012 * e * Math.sin(x * 14), 0.07 * e * Math.max(0, Math.sin(x * 14)), 0, 0, -0.4 * e * Math.sin(x * 14), 0]; },
    shake: (x) => { const e = Math.exp(-x * 1.8); return [0, 0, 0, 0.6 * e * Math.sin(x * 17), 0, 0]; },
    slump: (x, d) => { const e = smooth(x / 0.45) * (1 - smooth((x - d) / 0.4)); return [-0.06 * e, 0.22 * e, 0.12 * e, 0, -0.35 * e, 0]; },
    heave: (x, d) => { const u = clamp(x / d); const c = Math.sin(clamp(u / 0.35) * Math.PI); return [-0.1 * c, 0.3 * c - 0.2 * smooth((u - 0.35) / 0.3) * (1 - smooth((u - 0.8) / 0.2)), 0, 0, 0, 0]; },
    shiver: (x, d) => { const e = 1 - smooth((x - d) / 0.2); return [0, 0, 0.03 * e * Math.sin(x * 60), 0, 0, 0.012 * e * Math.sin(x * 55)]; },
    tilt: (x, d) => { const e = smooth(x / 0.22) * (1 - smooth((x - d) / 0.3)); return [0, 0, 0.28 * e, 0, 0, 0]; },
  };
  // ---- the pose at t, without a camera (so props can ask where a hand is at any time)
  const M = new THREE.Matrix4(), solve = (t) => {
    const s = sample(t), b = [0, 0, 0, 0, 0, 0];
    for (const a of K.acts) if (t >= a.t && t < a.t + a.dur + 2) ACTS[a.name](t - a.t, a.dur).forEach((v, i) => { b[i] += v * a.amp; });
    const lf = o.still ? 0 : 1, ph = (s.dist / (0.8 * LEG / 0.64)) * TAU;
    let sit = 0, seatH = 0; for (const q of K.seat) if (t >= q.t) { const e = smooth((t - q.t) / q.dur); sit = lerp(sit, q.h === null ? 0 : 1, e); if (q.h !== null) seatH = q.h; }
    const hipY = lerp(LEG, seatH + 0.06 * k, sit) + b[0] * k * (1 - sit) - 0.02 * k * s.amt * Math.cos(2 * ph) + lf * 0.006 * k * Math.sin(t * 2.3 + seed);
    const origin = V3(s.x, K.y ?? (pos0.y || 0), s.z); M.makeRotationY(s.yaw).setPosition(origin);
    const toLocal = (w) => w.clone().sub(origin).applyAxisAngle(V3(0, 1, 0), -s.yaw), toWorld = (l) => l.clone().applyMatrix4(M);
    let lean = s.lean + b[1] + lf * 0.014 * Math.sin(t * 0.85 + seed), side = b[5] * k + s.amt * 0.018 * k * Math.sin(ph) + lf * 0.008 * k * Math.sin(t * 0.6 + seed), hx = 0;
    // reaching far: the hips and chest go toward the hand's target first
    const R = [0, 1].map((i) => K.hands[i].filter((h) => h.t <= t && (h.to || t < h.t + h.dur)));
    let want = 0; [0, 1].forEach((i) => { let w = 0; for (const h of K.hands[i]) if (h.t <= t) w = lerp(w, h.to ? 1 : 0, smooth((t - h.t) / h.dur)); const h = [...K.hands[i]].reverse().find((q) => q.t <= t && q.to); if (h && w > 0.01) { const L = toLocal(val(h.to, t)); const d = V3(L.x, L.y - (hipY + TOR), L.z).length(); want = Math.max(want, w * clamp((d - 0.46 * k) / (0.4 * k)) * (L.x > -0.05 ? 1 : 0)); } });
    lean += 0.55 * want; hx += 0.1 * k * want;
    const hip = V3(hx, hipY, side), neck = hip.clone().add(V3(Math.sin(lean) * TOR, Math.cos(lean) * TOR, side * 0.4)), sh = neck.y - 0.12 * ch.R;
    const a = clamp(s.hy - s.yaw + b[3], -1.45, 1.45), pitch = clamp(s.hp + b[4], -0.8, 0.8);
    const p = { hip, neck, face: V3(Math.cos(a), pitch, -Math.sin(a)).normalize(), body: V3(1, 0, 0), headRoll: b[2] - a * 0.06 + s.amt * 0.035 * Math.sin(ph) + lf * 0.02 * Math.sin(t * 1.1 + seed) };
    // legs: the planted foot stays on its spot while the body passes over it; turning on the spot takes little steps
    const turn = clamp(Math.abs(s.vy) / 2.2) * (1 - s.amt);
    p.legs = [-1, 1].map((sd, i) => {
      const f = (((ph / TAU + i * 0.5) % 1) + 1) % 1, st = LEG / 0.64 * 0.2, sw = f < 0.5 ? lerp(st, -st, f * 2) : lerp(-st, st, smooth((f - 0.5) * 2)), up = f < 0.5 ? 0 : Math.sin((f - 0.5) * 2 * Math.PI) * 0.1 * k;
      const x = sw * s.amt + 0.3 * k * sit, y = up * s.amt + turn * 0.06 * k * Math.max(0, Math.sin(s.steps * 4 + i * Math.PI)), z = sd * 0.1 * k, bend = Math.max(0, LEG - hipY) * (1 - sit);
      return [V3(lerp(x * 0.5 + (y * 0.9 + bend * 0.9) , 0.3 * k, sit), lerp(hipY * 0.5 + y * 0.8, hipY - 0.02 * k, sit), z * 0.95), V3(x, 0.03 * k + y, z)];
    });
    // arms: the gesture, swung by the walk, then pulled to any reach target
    const arms = gestureArms(ch, p, K.gest, t), gk = [...K.gest].reverse().find((q) => q[0] <= t) || K.gest[0];
    p.arms = arms.map((arm, i) => {
      const sd = i ? 1 : -1; let [e, h, shape] = [arm[0].clone(), arm[1].clone(), arm[2]];
      if (String(gk[1 + i] ?? gk[1]).startsWith('rest')) { const sw = -Math.sin(ph + Math.PI * i) * s.amt; h.x += 0.17 * k * sw; h.y += 0.05 * k * Math.abs(sw); e.x += 0.04 * k * sw; h.z -= sd * 0.05 * k * sit; h.x += 0.14 * k * sit; h.y += 0.12 * k * sit; }
      for (const q of K.hands[i]) {
        if (t < q.t) break; const u = clamp((t - q.t) / q.dur), w = q.to ? actEase(u) : smooth(u);
        if (!q.to) { if (q.done !== undefined) {} e.lerp(arm[0], w); h.lerp(arm[1], w); if (u > 0.5) shape = arm[2]; continue; }
        const S = V3(neck.x, sh, neck.z + sd * 0.13 * k), tg = toLocal(val(q.to, t)); if (q.off) tg.add(q.off);
        const d = tg.clone().sub(S), max = 0.64 * k; if (d.length() > max) d.setLength(max);
        const hd = S.clone().add(d), bow = Math.sqrt(Math.max(0, (0.33 * k) ** 2 - (d.length() / 2) ** 2)), pq = q.shape === 'type' ? V3(-0.75, -0.1, sd * 0.75) : V3(-0.25, -0.85, sd * 0.6), pole = pq.clone().addScaledVector(d.clone().normalize(), -pq.dot(d.clone().normalize())).normalize();
        const el = S.clone().addScaledVector(d, 0.5).addScaledVector(pole, bow);
        h.lerp(hd, w); h.y += Math.sin(clamp(u) * Math.PI) * 0.05 * k; e.lerp(el, clamp(w * 1.15)); if (u > 0.35) shape = q.shape === 'type' ? { shape: 'type', t, i } : u < 0.85 && q.grab ? 'open' : q.shape || 'claw';
      }
      return [e, h, shape];
    });
    return { s, p, origin, toWorld };
  };
  const cache = { t: NaN, r: null }, at = (t) => { if (cache.t !== t) { cache.r = solve(t); cache.t = t; } return cache.r; };

  const P = {
    A, ch, R: ch.R, headY: A.headY,
    // path: points after the current spot. { to: arrival time } or { speed }. run: harder start. back: walks backwards
    walk(t, pts, x = {}) { const last = K.moves.length ? K.moves[K.moves.length - 1].path.slice(-1)[0] : pos0, path = [last.clone(), ...pts.map((q) => q.clone())], seg = path.slice(1).map((q, i) => Math.max(1e-4, q.distanceTo(path[i]))), L = seg.reduce((a, b) => a + b, 0); K.moves.push({ t, t1: x.to ?? t + L / (x.speed ?? 1.2), path, seg, L, run: x.run, back: x.back }); dirty(); return P; },
    turn(t, to) { K.turns.push({ t, to }); dirty(); return P; },                         // to: world point (or (t) => point)
    look(t, to) { K.looks.push({ t, to }); dirty(); return P; },                         // null = look ahead again
    reach(t, i, to, x = {}) { K.hands[i].push({ t, to, dur: x.dur ?? 0.35, shape: x.shape, grab: x.grab ?? true, off: x.off }); cache.t = NaN; return P; },
    free(t, i, dur = 0.35) { K.hands[i].push({ t, to: null, dur }); cache.t = NaN; return P; },
    both(t, to, x = {}) { const w = x.width ?? 0.28; for (const i of [0, 1]) P.reach(t, i, to, { ...x, shape: x.shape || 'claw', off: V3(0, 0, (i ? 1 : -1) * w / 2) }); return P; },
    freeBoth(t, d) { P.free(t, 0, d); return P.free(t, 1, d); },
    gest(t, l, r = l) { K.gest.push([t, l, r]); return P; },
    expr(t, name) { K.expr.push([t, name]); return P; },
    lean(t, v) { K.lean.push({ t, v }); dirty(); return P; },
    act(t, name, dur = 0.6, amp = 1) { if (!ACTS[name]) throw new Error(`perform: unknown act '${name}' (${Object.keys(ACTS).join(' ')})`); K.acts.push({ t, name, dur, amp }); return P; },
    sit(t, h, dur = 0.5) { K.seat.push({ t, h, dur }); cache.t = NaN; return P; }, rise(t, dur = 0.5) { K.seat.push({ t, h: null, dur }); cache.t = NaN; return P; },   // a low h (0.15) is a squat
    talk(words) { K.talk = words; return P; },
    // where the head is, from the path and the seat only: cheap, and safe for two performers who look at each other
    headAt(t) { const q = posAt(t).p; let y = A.headY; for (const s of K.seat) if (t >= s.t) y = lerp(y, s.h === null ? A.headY : A.headY - LEG + s.h + 0.06 * k, smooth((t - s.t) / s.dur)); return V3(q.x, (q.y || 0) + y, q.z); },
    handAt(t, i = 1) { const r = at(t); return r.toWorld(i === 'both' ? r.p.arms[0][1].clone().add(r.p.arms[1][1]).multiplyScalar(0.5) : r.p.arms[i][1]); },
    posAt(t) { return at(t).origin.clone(); }, yawAt(t) { return at(t).s.yaw; },
    mark: (x) => A.mark(x), hide() { A.hide(); },
    update(t, cam) {
      const r = at(t); A.g.position.copy(r.origin); A.g.rotation.set(0, r.s.yaw, 0); A.g.updateMatrixWorld(true);
      let e = exprAt(K.expr, t); if (K.talk) e = talkAt(e, K.talk, t); r.p.expr = e; ch.pose(r.p, cam); A.lastPose = r.p; return r.p;
    },
  };
  return P;
}

// fall with gravity onto `floor`, with two dying bounces: returns [y, landed time after t0 (s)]
export function fallY(y0, floor, x, bounce = 0.35) {
  const g = 9.8, t1 = Math.sqrt(Math.max(0, 2 * (y0 - floor) / g)); if (x < t1) return [y0 - 0.5 * g * x * x, 0];
  let v = g * t1 * bounce, q = x - t1; for (let i = 0; i < 2; i++) { const d = (2 * v) / g; if (q < d) return [floor + v * q - 0.5 * g * q * q, x - t1]; q -= d; v *= bounce; }
  return [floor, x - t1];
}
// prop(obj): an object with a life. Keys in time order; each state starts exactly where the last one left it.
//   .at(t, V3, rotY) rests there   .hand(t, performer, 0 | 1 | 'both', { off: V3 in the holder's frame, turn }) is held
//   .to(t, V3 | (t) => V3, { dur, arc, spin }) slides / is handed / is thrown   .drop(t, floorY, { vx, vz, spin, bounce }) falls
export function prop(obj, o = {}) {
  const K = [];
  const state = (j, t) => {
    const q = K[j]; if (!q) return { p: V3(0, -99, 0), ry: 0, rx: 0 };
    const prev = () => state(j - 1, q.t), x = t - q.t;
    if (q.k === 'at') return { p: q.p.clone(), ry: q.ry || 0, rx: 0 };
    if (q.k === 'hand') {
      const yaw = q.who.yawAt(t), h = q.who.handAt(t, q.i).add(q.off.clone().applyAxisAngle(V3(0, 1, 0), yaw)), b = j > 0 && K[j - 1].k !== undefined ? smooth(x / 0.12) : 1, s = { p: h, ry: yaw + q.turn, rx: 0 };
      if (b < 1) { const a = prev(); s.p = a.p.lerp(h, b); s.ry = a.ry + wrap(s.ry - a.ry) * b; } return s;
    }
    const a = prev();
    if (q.k === 'to') { const u = clamp(x / q.dur), e = q.arc ? u : smooth(u), g = val(q.p, t), s = { p: a.p.lerp(g, e), ry: a.ry + (q.ry !== undefined ? wrap(q.ry - a.ry) * e : q.spin * e), rx: q.tumble * e }; s.p.y += Math.sin(u * Math.PI) * q.arc; return s; }
    const [y, l] = fallY(a.p.y, q.floor, x, q.bounce), m = Math.min(x, x - l * 0.75); return { p: V3(a.p.x + q.vx * m, y, a.p.z + q.vz * m), ry: a.ry + q.spin * m, rx: 0 };
  };
  const B = {
    obj,
    at(t, p, ry) { K.push({ k: 'at', t, p, ry }); return B; },
    hand(t, who, i = 1, x = {}) { K.push({ k: 'hand', t, who, i, off: x.off || V3(0, 0, 0), turn: x.turn || 0 }); return B; },
    to(t, p, x = {}) { K.push({ k: 'to', t, p, dur: x.dur ?? 0.35, arc: x.arc ?? 0, spin: x.spin ?? 0, tumble: x.tumble ?? 0, ry: x.ry }); return B; },
    drop(t, floor = 0, x = {}) { K.push({ k: 'drop', t, floor, vx: x.vx || 0, vz: x.vz || 0, spin: x.spin || 0, bounce: x.bounce ?? 0.35 }); return B; },
    state(t) { let j = -1; for (let i = 0; i < K.length; i++) if (K[i].t <= t) j = i; return state(Math.max(0, j), t); },
    posAt(t) { return B.state(t).p; },
    update(t) { const s = B.state(t); obj.visible = true; obj.position.copy(s.p); obj.rotation.set(s.rx, s.ry + (o.ry || 0), 0); obj.updateMatrixWorld(true); },
  };
  return B;
}
