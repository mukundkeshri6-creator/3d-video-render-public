// Gesture preview: Bezos on the race track doing each new gesture (1 s per gesture: rest -> gesture at 0.2 s, settled
// by ~0.7 s), then a wind-up strip of one "point". Render stills at i + 0.9 (and the strip times).
import { THREE, V3, clamp, lerp, smooth, DEG, run } from 'engine/core.js';
import { makeStage } from 'engine/stage.js';
import { makeChar, stand, exprAt } from 'engine/chars.js';
import { gestureArms } from 'engine/gestures.js';
import CAST from './cast.json' with { type: 'json' };
import { withLook } from './sets.js';
import { addLogo } from './logos.js';
import { raceTrack, LANES } from './race.js';

export const LIST = [
  ['POINT', 'rest', 'point', 'smug'],
  ['IDEA', 'hips', 'pointUp', 'grin'],
  ['THUMBS UP', 'rest', 'thumbsUp', 'grin'],
  ['FIST PUMP', 'fistPump', 'fistPump', 'starry'],
  ['EXPLAIN', 'palmUp', 'palmUp', 'talk'],
  ['SHRUG', 'shrug', 'shrug', 'innocent'],
  ['COUNT 3', 'rest', 'count3', 'talk'],
  ['FINGER WAG', 'hips', 'wag', 'stern'],
  ['THINKING', 'hips', 'chin', 'flat'],
  ['GREEDY RUB', 'rub', 'rub', 'smug'],
  ['MONEY', 'rest', 'money', 'smug'],
  ['PANIC', 'headGrab', 'headGrab', 'shock'],
  ['STOP', 'rest', 'stop', 'stern'],
  ['SMART', 'hips', 'temple', 'smug'],
  ['PRESENT', 'rest', 'present', 'grin'],
  ['BOSS', 'hips', 'hips', 'smug'],
];
const STRIP = LIST.length;   // shot index of the wind-up strip

const race = makeStage({ mood: withLook('day', 'outdoor') });
raceTrack(race.scene);
const bz = makeChar(CAST.characters.bezos); addLogo(bz, CAST.characters.bezos.logo);
const G = new THREE.Group(); G.add(bz); race.scene.add(G);
const X = 6, Z = LANES[0];

function aimCam(cam, p, l, fov = 38) { cam.position.copy(p); cam.fov = fov; cam.near = 0.05; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); cam.lookAt(l); cam.updateMatrixWorld(true); }

function shot(i) {
  return (t) => {
    const u = t - i, cam = race.camera;
    G.position.set(X, 0, Z); G.updateMatrixWorld(true);
    const hd = V3(X, 0.82, Z), dir = V3(1, 0.05, 0.38).normalize();
    aimCam(cam, hd.clone().addScaledVector(dir, 2.75), hd.clone().add(V3(0, 0.02, 0)));
    race.frame(); race.follow(X, 0, 0);
    let keys, expr;
    if (i < STRIP) { const [, L, R, e] = LIST[i]; keys = [[0, 'rest', 'rest'], [0.2, L, R]]; expr = e; }
    else { keys = [[0, 'rest', 'rest'], [0.3, 'rest', 'point']]; expr = 'smug'; }
    const p = stand(bz, { x: 0, z: 0, arms: 'down', face: V3(1, 0, 0.55), expr: exprAt([[0, 'calm'], [0.25, expr]], u, { pop: false, blink: false }) });
    p.arms = gestureArms(bz, p, keys, u);
    bz.pose(p, cam);
  };
}
const twice = (f) => (t) => { f(t); f(t); };
const shots = Array.from({ length: STRIP + 1 }, (_, i) => ({ start: i, end: i + 1, stage: race, update: twice(shot(i)), grade: race.grade }));

function overlay(ctx, t) {
  const i = Math.floor(t), W = ctx.canvas.width;
  const label = i < STRIP ? LIST[i][0] : `WIND-UP  ${Math.round((t - i - 0.3) * 30)}f`;
  ctx.save(); ctx.font = '800 92px Cap, sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.lineWidth = 16; ctx.strokeStyle = '#14100e'; ctx.strokeText(label, W / 2, 190); ctx.fillStyle = '#ffd23a'; ctx.fillText(label, W / 2, 190); ctx.restore();
}
run({ shots, captions: [], overlay, sound: [], samples: () => 1 });
void clamp; void lerp; void smooth; void DEG;
