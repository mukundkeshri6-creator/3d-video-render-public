// Worked demo of the direction + environment kit (camera.js presets, env.js dressing and life, acting.js actor).
// Film it: node film.mjs sheet <copy of template> out.jpg 0.8 2.4 4.0 5.6 7.2 8.8 10.4 12.0 --page explainer_demo.html --w 270 --cols 4
// The last two shots are deliberately empty: film.mjs check FAILs the first (empty-frame) and skips the second (flat).
import { THREE, V3, run } from 'engine/core.js';
import { makeStage } from 'engine/stage.js';
import { addRoom } from 'engine/sets/room.js';
import { flat } from 'engine/materials.js';
import { shotCam, playCam } from 'engine/camera.js';
import { dressRoom, dressArea, foreground, extras, steam, flags, drift, birds, blinkers, clocks, ambience, EXTRA_PROPS, liveScreen } from 'engine/env.js';
import { actor, autoGest, lineWords } from 'engine/acting.js';
import { dataStream, brickWall } from 'engine/sets/explainer.js';
import { shoppingCart } from 'engine/sets/race.js';

const WORDS = []; { let t = 0.2; for (const w of 'so here is the thing nobody tells you about computers they rent everything to everybody and nobody notices until the lights go out tonight'.split(' ')) { const d = 0.12 + w.length * 0.035; WORDS.push({ w, s: t, e: t + d }); t += d + 0.06; } }
const GEST = autoGest(WORDS, { seed: 3 });

// ---- an office interior, dressed by the office pack
const off = makeStage({ mood: 'day' });
addRoom(off.scene, { kind: 'empty', w: 8, d: 6, h: 3.2, x: 0, z: 0, seed: 4 });
const dressed = dressRoom(off.scene, 'office', { w: 8, d: 6, x: 0, z: 0, seed: 9 });
const boss = actor(off, { R: 0.2, shirt: 0x2f6fe0, hair: '#1c1c24', hair2: '#3a3a48', style: 'side', build: 'average', outfit: 'suit' });
const spy = actor(off, { R: 0.2, shirt: 0xd9342b, hair: '#6b3a1a', hair2: '#8a5226', style: 'curly', build: 'slim', outfit: 'hoodie' });
const cup = EXTRA_PROPS.crates({ n: 1 }); cup.scale.setScalar(0.35); off.scene.add(cup);
const offAmb = ambience(steam(off.scene, [{ pos: V3(-2.2, 0.9, -4.6), rate: 5, size: 0.25 }]), blinkers(off.scene), clocks(dressed.wall.filter((w) => w.hand)));
const BP = V3(0, 0, -2.2);

// ---- a street / plaza outside, dressed by the street pack, with life
const out = makeStage({ mood: 'day' });
{ const g = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), flat(0x8fb87a, 0.95)); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; out.scene.add(g);
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(30, 16), flat(0xc9c2b4, 0.8)); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.005, -4); out.scene.add(plaza); }
const tower = new THREE.Mesh(new THREE.BoxGeometry(8, 22, 8), flat(0x2f4a6b, 0.4)); tower.position.set(0, 11, -22); out.scene.add(tower);
dressArea(out.scene, 'street', { x0: -12, x1: 12, z0: -12, z1: -1, n: 40, seed: 5, avoid: (x, z) => Math.hypot(x, z + 4) < 1.8 || (z > -3.8 && z < 1.5 && Math.abs(x) < 7.5) });
const wall = brickWall(3, 2.4, { title: 'NO ENTRY', sub: 'LIMIT' }); wall.position.set(5, 0, -8); out.scene.add(wall);
const cart = shoppingCart({ flag: 'SHOP' }); cart.position.set(-1.4, 0, -2); out.scene.add(cart);
const walker = actor(out, { R: 0.2, shirt: 0xffbf0a, hair: '#2a1a10', hair2: '#40281a', style: 'mess', build: 'short', outfit: 'tee' });
const ds = dataStream(out.scene, 80);
const outAmb = ambience(extras(out.scene, { paths: [[-14, -12, 14, -12], [-12, -15, 12, -15], [-10, -9, 10, -9.5], [-8, -6.2, 8, -6]], n: 26 }),
  flags(out.scene, [{ pos: V3(-6, 0, -10), color: 0xd9342b }, { pos: V3(6.5, 0, -10.5), color: 0x2f6fe0, seed: 2 }]), birds(out.scene, { center: V3(0, 16, -30) }), drift(out.scene, { kind: 'leaves', area: [-6, 6, 0, 4, -6, 1] }));
const empty = makeStage({ mood: 'day' });
{ const g = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), flat(0x8fb87a, 0.95)); g.rotation.x = -Math.PI / 2; empty.scene.add(g); }

const D = 1.6, shots = [];
const add = (stage, plan, upd, o = {}) => { const i = shots.length, t0 = i * D, t1 = t0 + D; shots.push({ start: t0, end: t1, stage, type: plan.type, grade: stage.grade, marks: o.marks || {}, ...(o.dof ? { dof: o.dof } : {}), ...(o.flat ? { flat: o.flat } : {}),
  update: (t) => { for (let k = 0; k < 2; k++) { playCam(stage, t, t0, t1, plan); upd(t, t0, t1); } } }); };
const offBase = (t, look) => { spy.hide(); const p = boss.stand(BP, look ?? off.camera.position, off.camera, { t, talk: lineWords(WORDS, 0), exprKeys: [[0, 'smug'], [1.6, 'grin'], [4, 'shock']], gest: GEST }); boss.hold(cup, p, 1, { offset: V3(0, 0.02, 0) }); offAmb.update(t, off.camera); return p; };
boss.place(BP, V3(0, 0, 5));
const H = boss.head(), FACE = V3(0, 0, 1);
add(off, shotCam('talker', { at: H, face: FACE, dur: D }), (t) => offBase(t), { marks: { boss: boss.mark() }, dof: { cInf: 10, focus: 'boss' } });
add(off, shotCam('heroLow', { at: H, face: FACE, dur: D }), (t) => offBase(t), { marks: { boss: boss.mark() } });
add(off, shotCam('medium', { at: H, face: FACE, dur: D }), (t) => offBase(t), { marks: { boss: boss.mark() } });
const wb = dressed.wall[0], wbP = wb.getWorldPosition(V3());
add(off, shotCam('insert', { at: wbP, target: wbP, face: V3(0, 0, 1), size: 1.4, dur: D }), (t) => offBase(t));
add(off, shotCam('ots', { at: V3(1.6, H.y, -0.6), target: H, dur: D }), (t) => { offBase(t, V3(1.6, 0, -0.6)); spy.stand(V3(1.6, 0, -0.6), BP, off.camera, { t, expr: 'stern', gest: [[0, 'chin', 'rest']] }); }, { marks: { boss: boss.mark() } });
const outBase = (t) => { outAmb.update(t, out.camera); ds.update(t, [{ from: V3(-1, 1, -3), to: V3(0, 8, -18), t0: 0, h: 2, n: 30 }]); };
walker.place(V3(0, 0, -4), V3(0, 0, 5)); const WH = walker.head();
add(out, shotCam('highSmall', { at: WH, face: FACE, dur: D }), (t) => { outBase(t); walker.stand(V3(0, 0, -4), out.camera.position, out.camera, { t, expr: 'worried', gest: [[0, 'shrug', 'shrug']] }); }, { marks: { w: walker.mark() } });
add(out, shotCam('scale', { at: WH, target: V3(0, 20, -22), face: FACE, dur: D }), (t) => { outBase(t); walker.stand(V3(0, 0, -4), V3(0, 5, -22), out.camera, { t, expr: 'shock', lookAt: V3(0, 15, -22), gest: [[0, 'rest', 'pointUp']] }); }, { marks: { w: walker.mark() } });
const PATH = [V3(-3, 0, -3), V3(4, 0, -3)];
add(out, { type: 'tracking', pose: (u) => { const t = 7 * D + u * D, w = walker.walkAlong(PATH, t, 7 * D, 1.3); return shotCam('follow', { at: w.pos.clone().setY(WH.y), face: V3(1, 0, 0), side: -1, dur: D }).pose(u); } },
  (t) => { outBase(t); const w = walker.walkAlong(PATH, t, 7 * D, 1.3); walker.stand(w.pos, w.look, out.camera, { t, walk: w.walk, expr: 'grin', faceW: V3(1, 0, 0.6) }); }, { marks: { w: walker.mark() } });
add(empty, shotCam('reveal', { at: V3(0, 1.1, 0), face: FACE, dur: D }), () => {});
add(empty, shotCam('orbit', { at: V3(0, 1.1, 0), face: FACE, dur: D }), () => {}, { flat: 'test of the exemption' });
run({ shots, captions: [] });
