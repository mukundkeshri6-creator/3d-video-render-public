// Acting: a character that is never a statue. Promoted from the Amazon video's actor() and extended.
//   import { actor, autoGest, lineWords } from 'engine/acting.js';
//   const bez = actor(stage, CAST.characters.bezos);
//   update(t) {
//     playCam(stage, t, t0, t1, plan);                                   // camera FIRST (faces draw toward it)
//     const p = bez.stand(V3(0, 0, 0), stage.camera.position, stage.camera, {
//       t, talk: lineWords(WORDS, S[4], S[5]), exprKeys: [[0, 'smug'], [WT('but'), 'shock']],
//       gest: autoGest(lineWords(WORDS, S[4], S[5]), { seed: 4 }) });      // or your own gesture keys
//     bez.hold(phone, p, 1);                                             // a prop stays in the right hand
//   }
// Built in on every stand/sit when `t` is passed: breathing (chest rise), a slow weight sway, blinks and expression pops
// (exprAt), lip-sync (talkAt) while the actor's words are spoken, and gestures (gestureArms).
// Walking: walkAlong(path, t, t0, speed) gives the position AND the walk phase from the distance travelled, so the
// planted foot does not slide.
import { THREE, V3, clamp } from './core.js';
import { makeChar, stand, sitOn, exprAt, talkAt, PRE } from './chars.js';
import { gestureArms } from './gestures.js';

const yawTo = (from, to) => Math.atan2(-(to.z - from.z), to.x - from.x);

// actor(stage, spec, { make: (spec) => character }) -> A
export function actor(stage, spec, o = {}) {
  const ch = (o.make || makeChar)(spec), g = new THREE.Group(); g.add(ch); stage.scene.add(g); g.position.set(0, -80, 0);
  const k = ch.R / 0.2, legs = ch.opts?.legs || 1, torso = ch.opts?.torso || 1;
  const headY = (0.64 * legs + 0.36 * torso) * k + 0.86 * ch.R;   // head centre above the feet when standing (chars.js stand)
  const seed = (spec.seed ?? JSON.stringify(spec).length * 7.31) % 6.28;
  const local = (dirW) => dirW.clone().applyAxisAngle(V3(0, 1, 0), -g.rotation.y);
  const faceOf = (o) => {
    if (o.lookAt) { const h = A.head(); const d = o.lookAt.clone().sub(h); return local(V3(d.x, 0, d.z).normalize()).setY(clamp(d.y / Math.max(0.3, Math.hypot(d.x, d.z)), -0.6, 0.6)); }
    return o.faceW ? local(o.faceW).setY(o.faceW.y) : (o.face || V3(1, 0, 0));
  };
  const exprOf = (o) => {
    let e = o.exprKeys ? exprAt(o.exprKeys, o.t ?? 0, o.exprOpts) : (o.expr ?? PRE.calm);
    if (typeof e === 'string') e = PRE[e] || PRE.calm;
    if (o.talk && o.t !== undefined) e = talkAt(e, o.talk, o.t, { rate: o.talkRate });
    return e;
  };
  const life = (o) => {   // breathing and weight sway: never a frozen statue
    if (o.t === undefined || o.still) return { bob: o.bob || 0, lean: o.lean || 0 };
    const t = o.t;
    return { bob: (o.bob || 0) + 0.006 * k * Math.sin(t * 2.3 + seed), lean: (o.lean || 0) + 0.018 * Math.sin(t * 0.85 + seed) + 0.008 * Math.sin(t * 2.3 + seed) };
  };
  const finish = (p, o, cam) => {
    if (o.armsP) p.arms = o.armsP;
    if (o.gest) p.arms = gestureArms(ch, p, o.gest, o.gt ?? o.t ?? 0);
    ch.pose(p, cam); A.lastPose = p; return p;
  };
  const A = {
    ch, g, R: ch.R, headY,
    // world position of the head centre while standing at the group's place (use it to aim shotCam BEFORE posing)
    head: () => g.localToWorld(V3(0, headY, 0)),
    mark: (o2 = {}) => ({ get: () => ch.headWorld(), R: ch.R, hero: true, ...o2 }),
    hide() { g.position.set(0, -80, 0); g.updateMatrixWorld(true); },
    place(pos, look) { g.position.set(pos.x, pos.y || 0, pos.z); g.rotation.set(0, look ? yawTo(pos, look) : g.rotation.y, 0); g.updateMatrixWorld(true); },
    // stand(pos, look, cam, { t, talk, exprKeys | expr, gest, gt, arms, armsP, lookAt, faceW, face, lean, bob, walk, target, tilt, still })
    stand(pos, look, cam, o2 = {}) {
      A.place(pos, look); if (o2.tilt) { g.rotateZ(o2.tilt); g.updateMatrixWorld(true); }
      const lf = life(o2), tg = o2.target ? g.worldToLocal(o2.target.clone()) : undefined;
      const p = stand(ch, { arms: o2.arms || 'down', target: tg, walk: o2.walk, face: faceOf(o2), expr: exprOf(o2), lean: lf.lean, bob: lf.bob });
      return finish(p, o2, cam);
    },
    // sit(pos, look, seat, cam, { y, ...same as stand })
    sit(pos, look, seat, cam, o2 = {}) {
      g.position.set(pos.x, o2.y || 0, pos.z); g.rotation.set(0, yawTo(pos, look), 0); g.updateMatrixWorld(true);
      const lf = life(o2);
      const p = sitOn(ch, { seat, arms: o2.arms || 'down', face: faceOf(o2), expr: exprOf(o2), lean: (o2.lean ?? 0.05) + (lf.lean - (o2.lean || 0)) });
      return finish(p, o2, cam);
    },
    // walk along a path of world points at `speed` m/s from t0: returns { pos, look, walk } for stand()
    walkAlong(path, t, t0, speed = 1.1) {
      const d = Math.max(0, (t - t0) * speed); let acc = 0;
      for (let i = 0; i < path.length - 1; i++) {
        const a = path[i], b = path[i + 1], L = a.distanceTo(b);
        if (d <= acc + L || i === path.length - 2) { const u = clamp((d - acc) / L); const pos = a.clone().lerp(b, u); return { pos, look: pos.clone().add(b.clone().sub(a)), walk: (Math.min(d, acc + L) / (0.48 * k)) * Math.PI * 2, done: d >= acc + L && i === path.length - 2 }; }
        acc += L;
      }
      return { pos: path[0].clone(), look: path[1].clone(), walk: 0, done: true };
    },
    handW(p = A.lastPose, i = 1) { return g.localToWorld(p.arms[i][1].clone()); },
    // hold(obj, p, i = 1, { offset: V3 world, align: true }): put a world-space prop in hand i after posing
    hold(obj, p = A.lastPose, i = 1, o2 = {}) {
      const h = A.handW(p, i); if (o2.offset) h.add(o2.offset);
      obj.position.copy(obj.parent && obj.parent !== stage.scene ? obj.parent.worldToLocal(h) : h);
      if (o2.align !== false) obj.rotation.y = g.rotation.y + (o2.turn ?? 0);
      obj.updateMatrixWorld(true); return h;
    },
    // throwTo(obj, from, to, t, t0, dur, { arc: m, spin }): a thrown prop on an arc (pure function of t)
    throwTo(obj, from, to, t, t0, dur = 0.6, o2 = {}) {
      const u = clamp((t - t0) / dur); obj.position.copy(from).lerp(to, u); obj.position.y += Math.sin(u * Math.PI) * (o2.arc ?? 0.6);
      obj.rotation.set(u * (o2.spin ?? 6), 0, u * (o2.spin ?? 6) * 0.5); obj.updateMatrixWorld(true); return u;
    },
  };
  return A;
}

// lineWords(WORDS, t0, t1): the words spoken between t0 and t1 (one actor's lines, for talk)
export const lineWords = (words, t0, t1 = Infinity) => words.filter((w) => w.s >= t0 - 0.02 && w.s < t1);

// autoGest(words, { seed, palette, every: [min, max] s, lead: s, start }) -> gesture keys for gestureArms
// A new gesture on a stressed word (the longest word in each 1.1-1.9 s window), a few frames early, never repeating the
// previous one, alternating one-hand and two-hand moves. Arms-up moves (fistPump, headGrab) are left out on purpose:
// put those in by hand, at most twice a video. Use it as the default and hand-key the beats that matter.
const PALETTE = [['palmUp', 'rest'], ['rest', 'point'], ['present', 'present'], ['hips', 'palmUp'], ['chin', 'rest'], ['rest', 'count1'],
  ['shrug', 'shrug'], ['rest', 'thumbsUp'], ['temple', 'rest'], ['rest', 'wag'], ['palmUp', 'palmUp'], ['hips', 'hips'], ['rest', 'money'], ['stop', 'rest']];
export function autoGest(words, o = {}) {
  if (!words.length) return [[0, 'rest', 'rest']];
  const pal = o.palette ?? PALETTE, [lo, hi] = o.every ?? [1.1, 1.9], lead = o.lead ?? 0.12;
  let s = Math.floor(((o.seed ?? 1) * 9301 + 49297) % 233280), last = -1;
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const keys = [[o.start ?? words[0].s - 0.5, 'rest', 'rest']];
  let tNext = words[0].s;
  while (tNext < words[words.length - 1].e) {
    const win = words.filter((w) => w.s >= tNext && w.s < tNext + lo + (hi - lo) * rnd());
    if (!win.length) { tNext += lo; continue; }
    const w = win.reduce((a, b) => (String(b.w).length > String(a.w).length ? b : a));
    let i; do { i = Math.floor(rnd() * pal.length); } while (i === last && pal.length > 1); last = i;
    keys.push([w.s - lead, pal[i][0] + (String(w.w).length > 6 ? '!' : ''), pal[i][1]]);
    tNext = w.e + lo * 0.6;
  }
  keys.push([words[words.length - 1].e + 0.3, 'rest', 'rest']);
  return keys;
}
