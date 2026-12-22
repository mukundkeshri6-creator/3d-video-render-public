// How Amazon Will Win the AI Race? — the video. Shots are built on sentence numbers and word times (script.json +
// audio/vo.words.json), so the edit follows the voice.
// Opening (v2, faster): throne office swoop -> cash rain -> record scratch -> karts blast past -> one quick cut per rival
// with speed lines -> Bezos alone with his cart -> smug "secret" punch-in.
import { THREE, V3, clamp, lerp, ease, smooth, DEG, rng, track, run } from 'engine/core.js';
import { makeStage } from 'engine/stage.js';
import { makeChar, stand, sitOn, exprAt, PRE } from 'engine/chars.js';
PRE.gasp = { ...PRE.worried, eo: 0.8, ba: -0.5, by: 0.12, mw: 0.22, mc: -0.08, mo: 0.3, mt: 0, mg: 0, sw: 1 };
PRE.starry = { ...PRE.grin, star: 1 };   // star eyes for the big wins   // panic: dot eyes, brows up, mouth open
import { captionsFromWords, sentenceStarts, wordTime, estimateWords } from 'engine/captions.js';
import { billTex } from 'engine/transitions.js';
import SCRIPT from './script.json' with { type: 'json' };
import CAST from './cast.json' with { type: 'json' };
import { withLook, bezosOffice, cashRain } from './sets.js';
import { addLogo } from './logos.js';
import { raceTrack, goKart, shoppingCart, LANES } from './race.js';
import { buildRest } from './rest.js';
import { makeCrown } from './crown.js';
import { gestureArms } from 'engine/gestures.js';

let WORDS; try { WORDS = (await import('./audio/vo.words.json', { with: { type: 'json' } })).default; }
catch { WORDS = estimateWords(SCRIPT, 2.8); }
const S = sentenceStarts(WORDS);
const WT = (w, from) => wordTime(WORDS, w, from);
const person = (spec) => { const ch = makeChar(spec); addLogo(ch, spec.logo); return ch; };

// key times (seconds, from the voice)
const T_RICH = WT('one', S[0]), T_LOSE = WT('losing', S[0]), T_OPENAI = S[1], T_GOOGLE = S[2], T_ELON = S[3], T_YOU = S[4];
const T_SHOP = WT('shopping', S[4]), T_BUT = WT('but', S[4]), T_NEVER = WT('you', T_BUT + 0.3), T_END = WT('first', T_BUT);

// camera helpers: place, aim, roll, and a 7-frame impact kick (flips sign every frame, decays)
function aimCam(cam, p, l, roll = 0, fov = 40, kick = 0) {
  cam.position.copy(p); cam.fov = fov; cam.near = 0.05; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); cam.lookAt(l); cam.rotateZ(roll * DEG);
  if (kick) cam.translateX(kick); cam.updateMatrixWorld(true);
}
const kickAt = (t, t0, amp = 0.014) => { const f = Math.floor((t - t0) * 30); return f >= 0 && f < 7 ? amp * (1 - f / 7) * (f % 2 ? 1 : -1) : 0; };
const lerpV = (a, b, u) => a.clone().lerp(b, u);

// ------------------------------------------------------------------ the throne office (0 -> "losing")
const office = makeStage({ mood: withLook('day', 'indoor') });
const OFF = bezosOffice(office.scene, { worth: (t) => 198.6e9 + clamp((t - T_RICH) / 2.4) * 41.4e9 + Math.max(0, t - T_RICH) * 3.1e6 });
const king = person(CAST.characters.bezos), kg = new THREE.Group(); kg.add(king); kg.position.copy(OFF.seat).setY(OFF.seat.y - 0.34); kg.rotation.y = -Math.PI / 2; office.scene.add(kg);
const rain = cashRain(office.scene, billTex(), { n: 220, area: [-1.8, 1.8, OFF.throneZ - 0.6, OFF.throneZ + 2.4], top: 3.3 });
const crown = makeCrown(office.scene);
const KING_EXPR = [[0, 'smug'], [T_RICH - 0.05, 'starry'], [WT('and', S[0]) - 0.05, 'smug']];
const HEAD = () => king.headWorld();
function updOffice(t) {
  const cam = office.camera, h = V3(0, 1.08, OFF.throneZ);
  kg.position.copy(OFF.seat).setY(OFF.seat.y - 0.34); kg.rotation.set(0, -Math.PI / 2, 0); kg.updateMatrixWorld(true); REST.officeReset();
  if (t < T_RICH) {           // swoop: high and wide over the carpet, diving down to the throne
    const u = smooth(clamp(t / T_RICH));
    aimCam(cam, lerpV(V3(-0.6, 2.75, 2.4), V3(0.25, 1.05, OFF.throneZ + 2.25), u), lerpV(V3(0, 0.9, OFF.throneZ - 0.6), h, u), lerp(-6, 0, u), lerp(56, 40, u));
  } else {                    // low hero angle while the cash rains, creeping in, roll on "richest"
    const u = clamp((t - T_RICH) / (T_LOSE - T_RICH)), r = ease(WT('richest', S[0]) - 0.1, WT('richest', S[0]) + 0.5, t) * 4;
    aimCam(cam, lerpV(V3(0.55, 0.62, OFF.throneZ + 2.15), V3(0.4, 0.72, OFF.throneZ + 1.6), u), V3(0, 1.0, OFF.throneZ), r, 40, kickAt(t, T_RICH));
  }
  office.frame(); office.follow(0, 0, -2); OFF.tick(t); rain.update(t - T_RICH);
  const p = sitOn(king, { x: 0.04, z: 0, seat: 0.46, arms: 'down', face: V3(1, 0, 0), expr: exprAt(KING_EXPR, t) });
  // acting hands: relaxed, both fists up as the cash rains, money-rub on "planet", an open palm into "and you're losing"
  p.arms = gestureArms(king, p, [[0, 'rest', 'rest'], [T_RICH - 0.12, 'rest', 'fistPump!'], [WT('planet', S[0]) - 0.1, 'money', 'money'], [WT('and', S[0]) - 0.15, 'rest', 'palmUp']], t);
  king.pose(p, cam); crown.wear(king, cam, t);
}

// ------------------------------------------------------------------ the race track
const race = makeStage({ mood: withLook('day', 'outdoor') });
raceTrack(race.scene);
const bezos = person(CAST.characters.bezos), bz = new THREE.Group(); bz.add(bezos); race.scene.add(bz);
const cart = shoppingCart(); race.scene.add(cart);
const BZ = LANES[0], VB = 0.9;
const kartSpec = [
  ['openai', { color: 0xf4f4f2, text: 'ChatGPT', bg: '#ffffff', fg: '#111111', stripes: [0x111111] }, LANES[1], -24.0, 10.5],
  ['google', { color: 0x2f6fd6, text: 'GEMINI', bg: '#2f6fd6', fg: '#ffffff', stripes: [0xea4335, 0xfbbc05, 0x34a853] }, LANES[2], -33.3, 11.5],
  ['elon', { color: 0x16161a, text: 'GROK', bg: '#111111', fg: '#ffffff', stripes: [0xf4f4f2] }, LANES[3], -41.5, 12.0],
];
const karts = kartSpec.map(([who, spec, z, x0, v]) => { const k = goKart(spec), d = person(CAST.characters[who]); k.add(d); race.scene.add(k); return { k, d, z, x0, v, who }; });
const KART = Object.fromEntries(karts.map((K) => [K.who, K]));

function poseKart(K, x, t, cam, arms = null, expr = 'smug') {
  K.k.position.set(x, 0.015 * Math.sin(t * 31 + K.z), K.z); for (const w of K.k.wheels) w.rotation.y = -(K.v * t) / 0.14;
  const dp = sitOn(K.d, { x: K.k.driverX, z: 0, seat: K.k.seat, arms: 'down', face: V3(1, 0, 0.6), expr });
  dp.arms = arms || [[V3(0.1, 0.5, -0.12), V3(0.3, 0.46, -0.09)], [V3(0.1, 0.5, 0.12), V3(0.3, 0.46, 0.09)]];
  K.d.pose(dp, cam);
}
function poseBezos(x, t, cam, o) {
  bz.position.set(x, 0, BZ); if (o.cartSide) cart.position.set(x - 0.15, 0, BZ - 0.78); else cart.position.set(x + 0.62, 0, BZ); cart.flag.rotation.y = 0.25 * Math.sin(t * 7);
  const p = stand(bezos, { x: 0, z: 0, walk: o.walk ? x / 0.16 : 0, arms: o.arms || 'down', target: o.target, face: o.face || V3(1, 0, 0.35), expr: o.expr });
  if (o.push) { const h = V3(0.19, 0.71, 0); p.arms = [[V3(0.12, 0.66, -0.12), h.clone().add(V3(0, 0, -0.1))], [V3(0.12, 0.66, 0.12), h.clone().add(V3(0, 0, 0.1))]]; p.neck.x += 0.04; }
  if (o.armsP) p.arms = o.armsP;
  if (o.gest) p.arms = gestureArms(bezos, p, o.gest, t);
  bezos.pose(p, cam);
}

// "losing the AI race": Bezos pushing his cart, the three karts blast past (the v1 move, sped up)
const CAM1 = track([
  [1.6, 1.60, 1.00, 3.00, 0.55, 0.78, -0.6, 0, 44], [2.4, 1.15, 1.10, 4.00, 0.50, 0.62, -1.6, 0, 46],
  [3.2, 0.95, 1.15, 3.80, 0.35, 0.62, -1.6, 0, 44], [4.4, 0.75, 1.15, 3.40, 0.20, 0.62, -1.6, 0, 41],
]);
const TC0 = 2.15;                              // race clock at the cut
const tcOf = (t) => t - T_LOSE + TC0;
const bx = (tc) => -1.5 + VB * tc;
const RACE_EXPR = [[0, 'gasp'], [T_LOSE + 0.7, 'worried']];
function updPass(t) {
  const tc = tcOf(t), x = bx(tc), k = CAM1(tc), cam = race.camera;
  aimCam(cam, V3(x + k[0], k[1], BZ + k[2]), V3(x + k[3], k[4], BZ + k[5]), k[6], k[7], kickAt(t, T_LOSE, 0.02));
  race.frame(); race.follow(x + 3, 0, 0);
  poseBezos(x, tc, cam, { walk: true, push: true, expr: exprAt(RACE_EXPR, t) });
  for (const K of karts) poseKart(K, K.x0 + K.v * tc, tc, cam);
}

// one quick tracking shot per rival: camera rides alongside, 3/4 front, pushing in; everything behind streaks past
function updRival(who, t0, t1, roll, arms, expr) {
  return (t) => {
    const K = KART[who], u = clamp((t - t0) / (t1 - t0)), x = 2 + K.v * (t - t0), cam = race.camera;
    for (const O of karts) if (O !== K) O.k.position.set(-200, 0, O.z);
    bz.position.set(-200, 0, BZ); cart.position.set(-200, 0, BZ);
    const hd = V3(x - 0.05, 0.66, K.z);
    aimCam(cam, V3(x + lerp(2.15, 1.6, smooth(u)), lerp(0.9, 0.8, u), K.z + lerp(1.45, 1.1, smooth(u))), hd.clone().add(V3(0, -0.12, 0)), roll * ease(0, 0.4, u), 42, kickAt(t, t0, 0.012));
    race.frame(); race.follow(x, 0, 0);
    poseKart(K, x, t, cam, arms && arms(t), expr);
  };
}
const waveArms = (t) => [[V3(0.1, 0.5, -0.12), V3(0.3, 0.46, -0.09)], [V3(0.1, 0.62, 0.16), V3(0.14 + 0.06 * Math.sin(t * 16), 0.98, 0.3)]];
const pointArms = (t) => [[V3(0.1, 0.5, -0.12), V3(0.3, 0.46, -0.09)], [V3(0.1, 0.62, 0.16), V3(0.42, 0.74, 0.42)]];

// "And you have... a shopping website?": alone on the track, dust settling, shrug on "shopping website"
const XS = 6.0;
// arm points from the facing direction f: fwd along f, up, side across the body (+1 = toward the camera's side)
const bodyPt = (f, fwd, up, side) => { const F = f.clone().setY(0).normalize(), Sd = V3(-F.z, 0, F.x); return F.multiplyScalar(fwd).add(Sd.multiplyScalar(side)).setY(up); };
function updAlone(t) {
  const u = clamp((t - T_YOU) / (T_BUT - T_YOU)), cam = race.camera, hd = V3(XS + 0.02, 0.95, BZ);
  for (const K of karts) K.k.position.set(-200, 0, K.z);
  aimCam(cam, lerpV(V3(XS + 3.1, 1.05, BZ + 1.9), V3(XS + 2.3, 0.98, BZ + 1.35), smooth(u)), hd.clone().setY(0.78), lerp(0, -3, u), 40);
  race.frame(); race.follow(XS, 0, 0);
  const shrug = WT('shopping', S[4]) - 0.15;
  const sh = ease(shrug, shrug + 0.2, t), out = (z) => [V3(0.04, 0.6, z * 0.2), lerpV(V3(0.02, 0.36, z * 0.21), V3(0.1, 0.84, z * 0.5), sh)];
  poseBezos(XS, t, cam, { cartSide: true, gest: [[T_YOU, 'rest', 'rest'], [WT('have', S[4]), 'rest', 'palmUp'], [shrug, 'shrug!', 'shrug!']], face: V3(1, 0, 0.9), expr: exprAt([[T_YOU, 'worried'], [WT('have', S[4]), 'flat'], [shrug, 'worried']], t) });
}
// "But they don't know your secret." / "You were never a shopping website.": smug, then a punch-in with a point
const F1 = V3(1, 0, 0.62);
function updSecret(close) {
  return (t) => {
    const t0 = close ? T_NEVER : T_BUT, t1 = close ? T_END : T_NEVER, u = clamp((t - t0) / (t1 - t0)), cam = race.camera;
    for (const K of karts) K.k.position.set(-200, 0, K.z);
    const hd = V3(XS + 0.02, 0.95, BZ), d0 = close ? 1.75 : 2.8, d1 = close ? 1.5 : 2.25, dir = V3(1, 0.02, 0.62).normalize();
    aimCam(cam, hd.clone().add(dir.clone().multiplyScalar(lerp(d0, d1, smooth(u)))), hd.clone().add(V3(0, -0.04, 0)), close ? 4.5 * ease(0, 0.3, u) : 0, 40, close ? kickAt(t, t0, 0.01) : 0);
    race.frame(); race.follow(XS, 0, 0);
    poseBezos(XS, t, cam, { cartSide: true, gest: close ? [[T_NEVER - 0.01, 'hips', 'temple'], [T_NEVER, 'hips', 'wag!'], [(WT('website', T_NEVER) ?? T_END - 0.6) - 0.1, 'hips', 'point!']] : [[T_BUT, 'hips', 'chin'], [(WT('secret', T_BUT) ?? T_NEVER - 0.6) - 0.15, 'hips', 'temple!']], face: V3(1, 0, 0.62),
      expr: exprAt([[t0 - 0.05, 'smug']], t) });
  };
}

// ------------------------------------------------------------------ 2D effects over the picture: anime speed lines
function speedLines(ctx, t, alpha) {
  const W = ctx.canvas.width, H = ctx.canvas.height, r = rng(1 + Math.floor(t * 30)), cx = W / 2, cy = H * 0.45, R = Math.hypot(W, H) * 0.6;
  ctx.save(); ctx.fillStyle = `rgba(255,255,255,${alpha})`;
  for (let i = 0; i < 46; i++) { const a = r() * 6.283, w = 0.006 + r() * 0.012, r0 = R * (0.55 + r() * 0.25);
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a - w) * R * 1.2, cy + Math.sin(a - w) * R * 1.2); ctx.lineTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a + w) * R * 1.2, cy + Math.sin(a + w) * R * 1.2); ctx.fill(); }
  ctx.restore();
}
function overlay(ctx, t) {
  if (t < T_RICH * 0.6) speedLines(ctx, t, 0.35 * (1 - t / (T_RICH * 0.6)));
  if (t >= T_LOSE && t < T_OPENAI) speedLines(ctx, t, 0.22);
  if (t >= T_OPENAI && t < T_YOU) speedLines(ctx, t, 0.3);
  if (t >= T_NEVER && t < T_NEVER + 0.25) speedLines(ctx, t, 0.4 * (1 - (t - T_NEVER) / 0.25));
}

// ------------------------------------------------------------------ the rest of the video (18 s -> end): rest.js
const REST = buildRest({ person, aimCam, kickAt, WT, CAST, office, OFF, king, kg, rain, crown });

// ------------------------------------------------------------------ the edit
const twice = (f) => (t) => { f(t); f(t); };
const kingMark = { get: HEAD, R: king.R, hero: true };
const bzMark = { get: () => bezos.headWorld(), R: bezos.R, hero: true };
const kartMark = (who) => ({ get: () => KART[who].d.headWorld(), R: KART[who].d.R, hero: true });
const shots = [
  { start: 0, end: T_RICH, stage: office, update: twice(updOffice), grade: office.grade, type: 'tracking', bed: 'room', marks: { bezos: kingMark } },
  { start: T_RICH, end: T_LOSE, stage: office, update: twice(updOffice), grade: office.grade, type: 'talker', bed: 'room', dof: { cInf: 6, focus: 'bezos' }, marks: { bezos: { ...kingMark, w: [0.2, 0.6] } } },
  { start: T_LOSE, end: T_OPENAI, stage: race, update: twice(updPass), grade: race.grade, type: 'tracking', dof: { cInf: 7, focus: 'bezos' },
    marks: { bezos: bzMark, ...Object.fromEntries(karts.map((K) => [K.who, { get: () => K.d.headWorld(), R: K.d.R, caption: false, when: { openai: [T_LOSE + 0.1, T_LOSE + 0.36], google: [T_LOSE + 0.76, T_LOSE + 0.98], elon: [T_LOSE + 1.27, T_LOSE + 1.5] }[K.who] }])) } },
  { start: T_OPENAI, end: T_GOOGLE, stage: race, update: twice(updRival('openai', T_OPENAI, T_GOOGLE, 0, waveArms, 'smug')), grade: race.grade, type: 'tracking', marks: { openai: kartMark('openai') } },
  { start: T_GOOGLE, end: T_ELON, stage: race, update: twice(updRival('google', T_GOOGLE, T_ELON, -3, null, 'grin')), grade: race.grade, type: 'tracking', marks: { google: kartMark('google') } },
  { start: T_ELON, end: T_YOU, stage: race, update: twice(updRival('elon', T_ELON, T_YOU, 4.5, pointArms, 'smug')), grade: race.grade, type: 'tracking', marks: { elon: kartMark('elon') } },
  { start: T_YOU, end: T_BUT, stage: race, update: twice(updAlone), grade: race.grade, type: 'twoshot', marks: { bezos: { ...bzMark, w: [0.12, 0.4] } } },
  { start: T_BUT, end: T_NEVER, stage: race, update: twice(updSecret(false)), grade: race.grade, type: 'talker', dof: { cInf: 6, focus: 'bezos' }, marks: { bezos: bzMark } },
  { start: T_NEVER, end: T_END, stage: race, update: twice(updSecret(true)), grade: race.grade, type: 'talker', dof: { cInf: 6, focus: 'bezos' }, marks: { bezos: bzMark } },
  ...REST.shots,
];

const pass = (who, dt) => [T_LOSE + dt, 'engine_pass', { gain: -2, pan: 0.5, why: who + ' kart passes' }];
run({
  shots,
  captions: captionsFromWords(WORDS.filter((w) => w.s < REST.tCut - 0.02)),   // the Ring twist after "won." was cut
  overlay: (ctx, t) => { overlay(ctx, t); REST.overlay(ctx, t); },
  samples: (t) => (t < T_RICH || (t >= T_LOSE && t < T_YOU) || REST.fast.some(([a, b]) => t >= a && t < b) ? 5 : 3),
  sound: [
    [0.0, 'whoosh', { why: 'swoop into the throne room' }],
    [T_RICH, 'cash_burst', { why: 'cash starts raining' }], [T_RICH + 0.3, 'cash_register', { why: 'richest' }], [WT('planet', S[0]), 'coins', { why: 'money keeps coming' }],
    [T_LOSE - 0.05, 'record_scratch', { why: 'losing the AI race' }],
    pass('openai', 0.15), pass('google', 0.7), pass('elon', 1.3),
    [T_OPENAI, 'engine_rev', { why: 'ChatGPT kart' }], [T_OPENAI, 'whoosh'],
    [T_GOOGLE, 'engine_rev', { why: 'Gemini kart' }], [T_GOOGLE, 'whoosh'],
    [T_ELON, 'engine_rev', { why: 'Grok kart' }], [T_ELON, 'whoosh'],
    [T_YOU, 'whoosh_soft', { why: 'back to Bezos, alone' }], [WT('website', S[4]) + 0.2, 'boing', { why: 'a shopping website?' }],
    [T_BUT, 'ding', { why: 'the secret' }], [T_NEVER, 'whoosh', { why: 'punch-in' }],
    ...REST.sound,
  ].filter((e) => !/^(cash_burst|cash_register|coins)$/.test(e[1])),   // the user asked for no cash / coin sounds
  music: { stops: [T_BUT, ...REST.stops], tag: REST.tWon },
});
