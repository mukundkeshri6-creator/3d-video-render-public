// How Amazon Will Win the AI Race? — everything after the opening (18 s -> end). Fast cuts on the voice: each line gets
// its own shot, every shot moves, impacts get a camera kick + a sound. buildRest() is called from video.js.
import { THREE, V3, clamp, lerp, ease, smooth, rng } from 'engine/core.js';
import { makeStage } from 'engine/stage.js';
import { stand, sitOn, exprAt, PRE } from 'engine/chars.js';
import { puffs } from 'engine/fx.js';
import { gestureArms } from 'engine/gestures.js';
import { panel, readable, drawLabel, sign, chair, parcel } from 'engine/props.js';
import { flat, box } from 'engine/materials.js';
import { withLook, awsHall } from './sets.js';
import { land, nightTown, rooms, space, screensWall } from './world.js';
import { cloudCity, ergoPlaza, dataStream, deviceDots, brickWall, crankGen } from './world2.js';

const ORANGE = '#ff9a1f';
const lerpV = (a, b, u) => a.clone().lerp(b, u);
const txt = (g, W, H, s, y, size, col, font = 800, x) => { g.fillStyle = col; g.font = `${font} ${Math.round(size)}px Cap, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x ?? W / 2, y); };
const bounce = (t, t0, d = 0.35) => { const k = (t - t0) / d; return k < 0 ? 0 : k > 1 ? 1 : 1 + Math.sin(k * Math.PI * 1.5) * (1 - k) * 0.6 - (1 - k) * (1 - k) * 0.0; };
const pop = (t, t0, d = 0.3) => { const k = (t - t0) / d; if (k <= 0) return 0; if (k >= 1) return 1; return k < 0.6 ? (k / 0.6) * 1.2 : 1.2 - 0.2 * ((k - 0.6) / 0.4); };

export function buildRest(X) {
  const { person, aimCam, kickAt, WT, CAST, office, OFF, king, kg, rain, crown } = X;
  // the Ergo line is spliced in before "Then you hit the wall": every time after 54.4 s (old voice) moves by SH
  const SH = Math.max(0, (WT('hit', 50) ?? 54.8) - 54.8), T = (x) => (x >= 54.4 ? x + SH : x);
  const W = (w, near) => { near = T(near); const v = WT(w, near - 0.4); return v != null && Math.abs(v - near) < 1.0 ? v : near; };
  const plain = (base, o) => ({ ...CAST.characters[base], logo: null, ...o });
  const shots = [], sound = [], flashes = [], lines = [];
  const SND = (t, name, why, o = {}) => sound.push([t, name, { why, ...o }]);

  // -------------------------------------------------------------- helpers
  const yaw = (from, to) => Math.atan2(-(to.z - from.z), to.x - from.x);
  function actor(stage, spec) {
    const ch = person(spec), g = new THREE.Group(); g.add(ch); stage.scene.add(g); g.position.set(0, -80, 0);
    const local = (g, dirW) => dirW.clone().applyAxisAngle(V3(0, 1, 0), -g.rotation.y);
    const A = {
      ch, g,
      mark: (o = {}) => ({ get: () => ch.headWorld(), R: ch.R, hero: true, ...o }),
      hide() { g.position.set(0, -80, 0); g.updateMatrixWorld(true); },
      stand(pos, look, cam, o = {}) {
        g.position.set(pos.x, pos.y || 0, pos.z); g.rotation.set(0, yaw(pos, look), 0); if (o.tilt) g.rotateZ(o.tilt); g.updateMatrixWorld(true);
        const tg = o.target ? g.worldToLocal(o.target.clone()) : undefined;
        const face = o.faceW ? local(g, o.faceW).setY(o.faceW.y) : (o.face || V3(1, 0, 0));
        const p = stand(ch, { arms: o.arms || 'down', target: tg, walk: o.walk, face, expr: o.expr || PRE.calm, lean: o.lean, bob: o.bob });
        if (o.armsP) p.arms = o.armsP; if (o.gest) p.arms = gestureArms(ch, p, o.gest, o.gt ?? 0); ch.pose(p, cam); return p;
      },
      sit(pos, look, seat, cam, o = {}) {
        g.position.set(pos.x, o.y || 0, pos.z); g.rotation.set(0, yaw(pos, look), 0); g.updateMatrixWorld(true);
        const face = o.faceW ? local(g, o.faceW).setY(o.faceW.y) : (o.face || V3(1, 0, 0));
        const p = sitOn(ch, { seat, arms: o.arms || 'down', face, expr: o.expr || PRE.calm, lean: o.lean });
        if (o.armsP) p.arms = o.armsP; if (o.gest) p.arms = gestureArms(ch, p, o.gest, o.gt ?? 0); ch.pose(p, cam); return p;
      },
      handW(p, i = 1) { return g.localToWorld(p.arms[i][1].clone()); },
    };
    return A;
  }
  // camera move: p0->p1 looking l0->l1, mostly linear (keeps the move alive from the first frame), kick on the cut
  function cam(stage, t, t0, t1, p0, p1, l0, l1, o = {}) {
    const k = clamp((t - t0) / (t1 - t0)), u = 0.55 * k + 0.45 * smooth(k);
    const L = lerpV(l0, l1, u);
    aimCam(stage.camera, lerpV(p0, p1, u), L, (o.roll0 || 0) + (o.roll || 0) * u, o.fov ?? 40, o.kick === false ? 0 : kickAt(t, o.kt ?? t0, o.kick ?? 0.012));
    stage.frame(); stage.follow(L.x, 0, L.z); return u;
  }
  const twice = (f) => (t) => { f(t); f(t); };
  const add = (start, end, stage, update, o = {}) => { shots.push({ start, end, stage, update: twice(update), grade: stage.grade, type: o.type || 'tracking', bed: o.bed || 'room', marks: o.marks || {}, ...(o.dof ? { dof: o.dof } : {}) }); };
  const E = (list, t) => exprAt(list, t);
  const flash = (t0, a = 0.55) => flashes.push([t0, a]);
  const speed = (t0, t1, a = 0.25) => lines.push([t0, t1, a]);
  const nums = [];   // big 2D pop numbers: [t0, t1, text, sub, fill]
  const NUM = (t0, t1, text, sub = '', fill = '#ffd400') => nums.push([t0, t1, text, sub, fill]);
  // arms in the actor's local frame (faces +x): l/r hand targets
  const hands = (L, Rr, k = 1) => [[V3(0.06, 0.6, -0.18), L], [V3(0.06, 0.6, 0.18), Rr]];

  // ============================================================== the AWS hall (act 1, day indoor)
  const hall = makeStage({ mood: withLook('day', 'indoor') });
  const HALL = awsHall(hall.scene, { key: false, keyProp: false });
  hall.scene.updateMatrixWorld(true);
  const HI = HALL.items, hallLights = []; hall.scene.traverse((o) => { if (o.isLight) hallLights.push([o, o.intensity]); });
  const power = (k) => { for (const [l, i] of hallLights) l.intensity = i * k; };
  const racks = (f) => HI.racks.forEach((r, i) => r.material.color.setScalar(f(i)));
  const hb = actor(hall, CAST.characters.bezos);
  const scrDraw = HI.screen.draw;
  let scrState = '';
  const screenTo = (state, fn) => { if (state !== scrState) { scrState = state; scrDraw(fn); } };
  const drawRent = (n) => (g, Wd, Hd) => { g.fillStyle = '#0e1a33'; g.fillRect(0, 0, Wd, Hd); txt(g, Wd, Hd, 'RENT A COMPUTER', Hd * 0.16, Hd * 0.11, '#7fd1ff');
    txt(g, Wd, Hd, '$0.10 / MINUTE', Hd * 0.42, Hd * 0.2, ORANGE); txt(g, Wd, Hd, 'COMPANIES RENTING:', Hd * 0.66, Hd * 0.08, '#ffffff', 600); txt(g, Wd, Hd, n.toLocaleString('en-US'), Hd * 0.82, Hd * 0.15, '#4dff8a'); };
  const drawThird = (u) => (g, Wd, Hd) => { g.fillStyle = '#0e1a33'; g.fillRect(0, 0, Wd, Hd); const cx = Wd * 0.27, cy = Hd * 0.5, R = Hd * 0.36;
    g.fillStyle = '#2b3a5c'; g.beginPath(); g.arc(cx, cy, R, 0, 6.29); g.fill(); g.fillStyle = ORANGE; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + u * Math.PI * 2 / 3); g.closePath(); g.fill();
    txt(g, Wd, Hd, '1/3', Hd * 0.34, Hd * 0.24, ORANGE, 800, Wd * 0.72); txt(g, Wd, Hd, "OF THE WORLD'S", Hd * 0.6, Hd * 0.08, '#ffffff', 800, Wd * 0.72); txt(g, Wd, Hd, 'CLOUD', Hd * 0.72, Hd * 0.08, '#ffffff', 800, Wd * 0.72); };
  const drawHungry = (ph) => (g, Wd, Hd) => { g.fillStyle = '#1a0b10'; g.fillRect(0, 0, Wd, Hd);
    txt(g, Wd, Hd, 'FEED ME DATA', Hd * 0.12, Hd * 0.12, '#ff5a4f');
    const open = [0.25, 0.9, 0.55, 1.0][ph % 4], ex = Wd * 0.5, ey = Hd * 0.42;
    for (const s of [-1, 1]) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex + s * Hd * 0.2, ey - Hd * 0.06, Hd * 0.11, Hd * 0.13, 0, 0, 6.29); g.fill();
      g.fillStyle = '#111'; g.beginPath(); g.arc(ex + s * Hd * 0.2 - Hd * 0.03, ey - Hd * 0.03 + (ph % 2) * Hd * 0.01, Hd * 0.05, 0, 6.29); g.fill();
      g.strokeStyle = '#ff5a4f'; g.lineWidth = Hd * 0.025; g.beginPath(); g.moveTo(ex + s * Hd * 0.32, ey - Hd * 0.24); g.lineTo(ex + s * Hd * 0.1, ey - Hd * 0.18); g.stroke(); }
    const mw = Hd * 0.32, mh = Hd * 0.2 * open, my = ey + Hd * 0.2; g.fillStyle = '#3a0a10'; g.beginPath(); g.ellipse(ex, my, mw, Math.max(Hd * 0.02, mh), 0, 0, 6.29); g.fill();
    g.fillStyle = '#ffffff'; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(ex + i * mw * 0.26 - mw * 0.1, my - mh * 0.95); g.lineTo(ex + i * mw * 0.26 + mw * 0.1, my - mh * 0.95); g.lineTo(ex + i * mw * 0.26, my - mh * 0.95 + Hd * 0.06 * open); g.fill(); }
    g.fillStyle = '#f2899a'; g.beginPath(); g.ellipse(ex, my + mh * 0.5, mw * 0.5, mh * 0.35, 0, 0, 6.29); g.fill();
    txt(g, Wd, Hd, 'DATA: 0%', Hd * 0.9, Hd * 0.08, '#ffb3b3'); };
  const drawData = (blink) => (g, Wd, Hd) => { g.fillStyle = '#1a0b10'; g.fillRect(0, 0, Wd, Hd); txt(g, Wd, Hd, 'TRAINING DATA', Hd * 0.2, Hd * 0.12, '#ffb3b3');
    g.strokeStyle = '#ff3b30'; g.lineWidth = Hd * 0.03; g.strokeRect(Wd * 0.1, Hd * 0.38, Wd * 0.8, Hd * 0.2); g.fillStyle = '#ff3b30'; g.fillRect(Wd * 0.1, Hd * 0.38, Wd * 0.012, Hd * 0.2);
    txt(g, Wd, Hd, blink ? '0%  EMPTY' : '0%', Hd * 0.76, Hd * 0.18, '#ff3b30'); };
  // LOW POWER sign hanging in the aisle, the TRAINIUM chip, a thinking "?"
  const low = sign('LOW POWER', { post: false, w: 0.9, h: 0.24, bg: '#d9342b', fg: '#ffffff' }); low.position.set(0, 2.05, -4.0); hall.scene.add(low);
  const chip = new THREE.Group(); chip.add(box(0.34, 0.34, 0.04, flat(0x1b1712, 0.3), 0, 0, 0, 0.01)); chip.add(box(0.26, 0.26, 0.05, flat(ORANGE, 0.35), 0, 0, 0, 0.01));
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { chip.add(box(0.02, 0.05, 0.01, flat(0xe2ac2e, 0.2), -0.14 + i * 0.04, s * 0.19, 0)); chip.add(box(0.05, 0.02, 0.01, flat(0xe2ac2e, 0.2), s * 0.19, -0.14 + i * 0.04, 0)); }
  const chipL = panel(0.24, 0.1, { glow: true, draw: (g, Wd, Hd) => drawLabel(g, Wd, Hd, 'TRAINIUM', { bg: '#1b1712', fg: ORANGE, border: false }) }); chipL.position.z = 0.027; chip.add(chipL); readable(chipL, 'TRAINIUM', { key: false });
  const chipLight = new THREE.PointLight(0xff9a1f, 0, 3, 1.5); chip.add(chipLight); hall.scene.add(chip);
  const qm = panel(0.26, 0.32, { glow: true, draw: (g, Wd, Hd) => { g.clearRect(0, 0, Wd, Hd); g.fillStyle = '#ffffff'; g.strokeStyle = '#1b1712'; g.lineWidth = Hd * 0.05; g.font = `800 ${Hd * 0.9}px Cap, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText('?', Wd / 2, Hd * 0.55); g.fillText('?', Wd / 2, Hd * 0.55); } });
  qm.material.transparent = true; hall.scene.add(qm);
  function hallPre(t, o = {}) {
    hb.hide(); low.scale.setScalar(o.low ? Math.max(0.001, pop(t, o.low)) : 0.001); chip.position.set(0, -50, 0); chipLight.intensity = 0; qm.position.set(0, -50, 0);
    power(o.power ?? 1); racks(o.racks || (() => 1.25)); for (const s of HI.signs) { s.scale.setScalar(1); s.children[1].material.emissiveIntensity = 0; }
    wallB.visible = false; gen.visible = false; if (!o.keepScreen) screenTo('aws', drawAws);
  }
  const drawAws = (g, Wd, Hd) => { g.fillStyle = '#0e1a33'; g.fillRect(0, 0, Wd, Hd); txt(g, Wd, Hd, 'AWS', Hd * 0.42, Hd * 0.36, ORANGE); txt(g, Wd, Hd, 'THE CLOUD', Hd * 0.74, Hd * 0.12, '#ffffff'); };
  const AISLE = V3(0, 0, -2.6), SCRB = V3(-0.3, 0, -7.4), SCR = V3(0.55, 1.71, -8.46);

  // 18.0 "First, you need computers. Millions of them." — the hall lights up rack by rack, fast push down the aisle
  const tA = 18.0, tMil = W('Millions', 19.9), tBut = W('But', 21.0), tAWS = W('AWS', 23.1), tGiant = W('a', 24.1);
  add(tA, tBut, hall, (t) => {
    hallPre(t, { racks: (i) => lerp(0.12, 1.4, ease(18.1 + (i % 6) * 0.2 + (i < 6 ? 0 : 0.1), 18.35 + (i % 6) * 0.2 + (i < 6 ? 0 : 0.1), t)) });
    power(lerp(0.35, 1, ease(18.0, 19.0, t)));
    cam(hall, t, tA, tBut, V3(0.15, 1.85, 1.3), V3(0, 1.15, -1.0), V3(0, 1.2, -6.5), V3(0, 1.05, -6.5), { roll0: -4, roll: 4 + 3 * ease(tMil, tMil + 0.3, t) - 3, fov: 50, kick: 0.015 });
  }, { bed: 'room' });
  SND(tA, 'whoosh', 'into the AWS hall'); [18.15, 18.55, 18.95, 19.35].forEach((x, i) => SND(x, 'pop', 'racks light up', { gain: -3 + i })); SND(tMil, 'whoosh_soft', 'millions');
  speed(tA, tA + 0.5, 0.3);

  // 21.0 "But you already have them, because you built AWS" — Bezos in the aisle, arms up on AWS
  add(tBut, tGiant, hall, (t) => {
    hallPre(t); const c = hall.camera;
    cam(hall, t, tBut, tGiant, V3(0.85, 1.05, -0.35), V3(0.5, 1.0, -0.95), V3(0, 1.0, -2.6), V3(0, 1.02, -2.6), { roll: tAWS < t ? -3 : 0, kick: 0.012 });
    const up = ease(tAWS - 0.15, tAWS + 0.1, t);
    hb.stand(AISLE, c.position, c, { gt: t, gest: [[tBut, 'hips', 'hips'], [tBut + 0.35, 'rest', 'palmUp'], [tAWS - 0.15, 'hips', 'thumbsUp!'], [tAWS + 0.9, 'hips', 'present']], expr: E([[0, 'smug'], [tAWS - 0.1, 'grin']], t), bob: 0.03 * Math.sin(Math.min(1, Math.max(0, (t - tAWS) / 0.3)) * Math.PI) });
  }, { type: 'talker', marks: { bezos: hb.mark({ w: [0.2, 0.62] }) }, dof: { cInf: 6, focus: 'bezos' } });
  SND(tBut, 'whoosh', 'cut to Bezos'); SND(tAWS, 'ding', 'AWS'); flash(tAWS, 0.35);

  const tNet = W('Netflix', 27.8), tBanks = W('Banks', 29.0), tCIA = W('Even', 30.2), tThird = W('About', 31.8), tChips = W('Now', 35.0);
  const SG = HI.signs;


  // ============================================================== the land (outdoor day): NVIDIA street, Rainier, nuclear, warehouse, Zoox, river
  const out = makeStage({ mood: withLook('day', 'outdoor') });
  const LD = land(out.scene), P = puffs(out.scene, 220);
  const lb = actor(out, CAST.characters.bezos), rv = ['openai', 'google', 'elon'].map((w) => actor(out, CAST.characters[w]));
  const tickets = ['#847', '#848', '#849'].map((s) => { const p = panel(0.11, 0.07, { px: 128, draw: (g, Wd, Hd) => { g.fillStyle = '#fff6c8'; g.fillRect(0, 0, Wd, Hd); txt(g, Wd, Hd, s, Hd * 0.55, Hd * 0.6, '#1b1712'); } }); p.material.side = THREE.DoubleSide; out.scene.add(p); return p; });
  function outPre(t) {
    lb.hide(); rv.forEach((r) => r.hide()); tickets.forEach((p) => p.position.set(0, -50, 0));
    LD.robots(t); LD.flow(t);
    LD.rainierDC.position.y = -7.2 * (1 - ease(W('Project', 49.4) - 0.1, W('monster', 50.8), t));
    LD.trucks.forEach((T, i) => T.position.set(-26 + i * 7 + Math.max(0, t - 50.0) * 7.5, 0, 6));
    LD.zoox.car.position.set(-22 + Math.max(0, t - T(103.0)) * 5.5, 0, 1.6);
    LD.nuclear.stamp.position.y = LD.nuclear.deskTop + 0.008 + 0.6 * (1 - ease(W('sign', 59.9), W('sign', 59.9) + 0.12, t)); LD.nuclear.stamp.scale.setScalar(1 + 0.8 * (1 - ease(W('sign', 59.9), W('sign', 59.9) + 0.12, t)));
    P.begin();
    for (const top of LD.towers) for (let i = 0; i < 14; i++) { const a = ((t * 0.35 + i / 14) % 1); P.add(top.x + Math.sin(i * 2.3 + t * 0.4) * (0.5 + a * 2), top.y + 0.3 + a * 7, top.z + Math.cos(i * 1.7) * (0.4 + a * 1.5), 2.5 + a * 6, 0.75 * (1 - a), 0xf4f4f4); }
    const rise = ease(W('Project', 49.4) - 0.1, W('monster', 50.8), t);
    if (rise > 0 && t < 53) for (let i = 0; i < 40; i++) { const a = (i * 0.618) % 1, x = 60 - 13 + a * 26, s = 1.5 + (i % 5) * 0.5; P.add(x, 0.6 + (i % 3) * 0.6 + (t - 49.3) * 0.4, -0.5 + (i % 4) * 0.3, s * (1 + (t - 49.3) * 0.5), 0.8 * clamp(1 - (t - 50.9) / 2) * (rise < 1 ? 1 : 1), 0xd8cfb8); }
    P.end();
  }

  // ============================================================== the AWS cloud: racks rain down on Netflix, a bank, the CIA; money flows back up
  const CC = cloudCity(out.scene, -70), CX = CC.X;
  const drops = [W('rents', 25.1) + 0.1, W('to', 26.0), W('companies', 26.3) + 0.2], flowT = [tNet + 0.15, tBanks + 0.15, tCIA + 0.4];
  add(tGiant, tNet, out, (t) => {
    outPre(t); CC.update(t, { drops, flow: t > W('minute', 27.1) - 0.1 ? [W('minute', 27.1) - 0.1, W('minute', 27.1), W('minute', 27.1) + 0.1] : null }); const c = out.camera;
    cam(out, t, tGiant, tNet, V3(CX + 4, 1.6, 27), V3(CX - 1.5, 8.0, 9.5), V3(CX, 7.0, -3), V3(CX, 11.2, -2), { roll0: -6, roll: 8, fov: 52, kick: 0.02 });
    lb.stand(CC.top(t), c.position, c, { gt: t, gest: [[tGiant, 'hips', 'hips'], [drops[0] - 0.3, 'rest', 'present!'], [drops[1] - 0.2, 'present!', 'rest'], [drops[2] - 0.2, 'hips', 'money!']], expr: E([[0, 'smug'], [drops[0], 'grin']], t), bob: 0.03 * Math.abs(Math.sin(t * 7)) });
  }, { bed: 'day', marks: { bezos: lb.mark({ w: [0.03, 0.3] }) } });
  SND(tGiant, 'whoosh', 'the AWS cloud'); drops.forEach((d, i) => { SND(d - 0.45, 'whoosh_soft', 'rack falls', { gain: -4 }); SND(d, 'thud', 'rack lands', { gain: -2 + i }); });
  SND(W('minute', 27.1), 'cash_register', 'by the minute'); NUM(W('minute', 27.1) - 0.05, tNet, '$0.10', 'PER MINUTE');
  add(tNet, tThird, out, (t) => {
    outPre(t); CC.update(t, { flow: flowT });
    const k = (a) => ease(a - 0.1, a + 0.12, t), F = CC.B.map((b) => b.roof.clone().add(V3(0, -1.1, 0)));
    const look = lerpV(lerpV(F[0], F[1], k(tBanks)), F[2], k(tCIA)), u = clamp((t - tNet) / (tThird - tNet));
    aimCam(out.camera, look.clone().add(V3(lerp(2.0, -2.0, u), 0.2, 12.5)), look.clone().add(V3(0, 2.6, 0)), 4 * Math.sin(u * 7), 46, kickAt(t, tNet) + kickAt(t, tBanks) + kickAt(t, tCIA));
    out.frame(); out.follow(look.x, 0, look.z);
    CC.B.forEach((b, i) => b.sign.scale.setScalar(1 + 0.3 * Math.max(0, Math.sin(clamp((t - [tNet, tBanks, tCIA][i]) / 0.3) * Math.PI))));
  }, { bed: 'road' });
  SND(tNet, 'ding', 'NETFLIX'); SND(tNet + 0.2, 'coins', 'money flows up', { gain: -5 }); SND(tBanks, 'ding', 'BANKS', { gain: 1 }); SND(tBanks + 0.2, 'coins', 'bank money', { gain: -4 }); SND(tCIA, 'ding', 'CIA', { gain: 2 }); SND(W('pays', 31.1), 'cash_burst', 'the CIA pays you');
  add(tThird, tChips, out, (t) => {
    outPre(t); CC.update(t, { flow: [tThird - 3, tThird - 2.5, tThird - 2] }); const c = out.camera, B = CC.top(t), hd = B.clone().add(V3(0, 0.95, 0));
    cam(out, t, tThird, tChips, hd.clone().add(V3(2.6, -0.2, 3.4)), hd.clone().add(V3(1.6, 0.0, 2.2)), hd.clone().add(V3(0, 0.3, 0)), hd.clone().add(V3(0, 0.4, 0)), { roll0: 4, roll: -6, fov: 46, kick: 0.02, kt: W('third', 32.2) });
    lb.stand(B, c.position, c, { gt: t, gest: [[tThird, 'rest', 'chin'], [W('third', 32.2) - 0.15, 'rest', 'pointUp!'], [W('cloud', 33.0), 'hips', 'money']], expr: E([[0, 'smug'], [W('third', 32.2) - 0.05, 'starry']], t), bob: 0.03 * Math.abs(Math.sin(t * 8)) });
  }, { type: 'talker', bed: 'day', marks: { bezos: lb.mark({ w: [0.12, 0.55] }) }, dof: { cInf: 5, focus: 'bezos' } });
  SND(tThird, 'whoosh', 'on the cloud'); SND(W('third', 32.2), 'cash_register', 'a third'); SND(W('cloud', 33.0), 'coins', 'cloud money'); flash(W('third', 32.2), 0.35);
  NUM(W('third', 32.2) - 0.05, tChips, '1/3', "OF THE WORLD'S CLOUD");
  const Q = LD.street.queue, DOOR = LD.street.door;
  const queue = (t, c, o = {}) => rv.forEach((r, i) => {
    const turn = o.turn != null ? ease(o.turn + i * 0.08, o.turn + 0.2 + i * 0.08, t) : 0, lookAt = turn > 0.5 && o.bz ? o.bz : DOOR;
    const p = r.stand(Q[i], DOOR.clone().setZ(Q[i].z), c, { armsP: [[V3(0.04, 0.6, -0.2), V3(0.02, 0.36, -0.21)], [V3(0.1, 0.62, 0.16), V3(0.3, 0.76, 0.1)]], faceW: lookAt.clone().sub(Q[i]).setY(0).normalize().add(V3(0, 0, 0.25)).normalize(),
      expr: turn > 0.5 ? PRE.stern : E([[0, 'flat'], [0.7 + i * 0.4, 'worried']], (t * 1.7) % 3), bob: 0.01 * Math.sin(t * 3 + i) });
    const h = r.handW(p); tickets[i].position.copy(h).add(V3(0.02, 0.05, 0)); tickets[i].lookAt(c.position);
  });

  // 35.0 "Now you need chips." — the NVIDIA shop: SOLD OUT, a queue, NOW SERVING 12
  const tWait = W('But', 36.5), tSo = W('So', 38.6), tTrain = W('Trainium,', 40.0);
  add(tChips, tWait, out, (t) => {
    outPre(t); const c = out.camera;
    cam(out, t, tChips, tWait, V3(1.6, 3.4, 10.5), V3(0.9, 2.2, 8.2), V3(-0.2, 2.0, 0), V3(-0.4, 1.6, 0.5), { roll0: -3, roll: 3, fov: 42 });
    queue(t, c);
  }, { bed: 'road' });
  SND(tChips, 'whoosh', 'to the NVIDIA shop'); SND(W('chips', 35.7), 'ding', 'chips', { gain: -4 });
  // 36.5 "But you don't want to wait in line for Nvidia." — Bezos strolls straight past the queue
  add(tWait, tSo, out, (t) => {
    outPre(t); const c = out.camera, x = -3.6 + (t - tWait) * 1.6, z = 2.5, b = V3(x, 0, z);
    cam(out, t, tWait, tSo, V3(x + 1.9, 1.2, z + 2.4), V3(x + 1.5, 1.15, z + 2.0), V3(x - 0.3, 0.95, z - 0.8), V3(x - 0.2, 0.95, z - 0.7), { roll: -3 });
    queue(t, c, { turn: W('Nvidia.', 37.8) - 0.4, bz: b });
    lb.stand(b, V3(x + 3, 0, z + 0.6), c, { walk: x / 0.16, faceW: V3(0.6, 0, 1).normalize(), expr: PRE.smug });
  }, { type: 'twoshot', bed: 'road', marks: { bezos: lb.mark({ w: [0.1, 0.45] }) } });
  SND(tWait, 'whoosh_soft', 'Bezos walks past'); SND(W('Nvidia.', 37.8), 'record_scratch', 'the queue turns', { gain: -6 });

  // ============================================================== back in the hall: Trainium, "smartest AI"
  const CRATE = V3(0.44, 0.66, -1.25), TB = V3(-0.3, 0, -1.75);
  add(tSo, tTrain, hall, (t) => {
    hallPre(t); const c = hall.camera;
    cam(hall, t, tSo, tTrain, V3(1.05, 1.0, 0.55), V3(0.75, 0.92, 0.0), V3(0.05, 0.8, -1.5), V3(0.05, 0.85, -1.5), { roll: 2 });
    hb.stand(TB, c.position, c, { gt: t, gest: [[tSo, 'rest', 'chin'], [W('design', 38.9), 'rest', 'temple!'], [W('own', 39.4), 'hips', 'point!']], faceW: CRATE.clone().sub(TB).setY(-0.6).normalize(), expr: E([[0, 'stern'], [W('own,', 39.4), 'smug']], t) });
  }, { type: 'twoshot', marks: { bezos: hb.mark({ w: [0.12, 0.6] }) } });
  SND(tSo, 'whoosh', 'back to the hall'); SND(W('design', 38.9), 'keyboard', 'designing');
  add(tTrain, W('Then', 42.8), hall, (t) => {
    hallPre(t); const c = hall.camera, u = ease(tTrain, tTrain + 0.35, t);
    cam(hall, t, tTrain, 42.8, V3(1.0, 0.62, 0.35), V3(0.45, 0.7, 0.15), V3(0.1, 1.1, -1.4), V3(0.0, 1.12, -1.5), { roll0: 4, roll: -6, kick: 0.02 });
    chip.position.copy(lerpV(CRATE, V3(0.5, 1.3, -1.35), u)); chip.rotation.set(0, 0.5 * Math.sin((t - tTrain) * 3), 0.15 * Math.sin((t - tTrain) * 5)); chip.scale.setScalar(lerp(0.3, 0.75, u)); chipLight.intensity = 4 * u;
    hb.stand(TB, c.position, c, { gt: t, gest: [[tTrain - 0.01, 'rest', 'rest'], [tTrain + 0.05, 'rest', 'present!'], [tTrain + 1.1, 'hips', 'present']], expr: PRE.starry, bob: 0.02 * Math.abs(Math.sin((t - tTrain) * 9)) });
  }, { type: 'twoshot', marks: { bezos: hb.mark({ w: [0.12, 0.6] }) } });
  SND(tTrain, 'pop', 'chip pops out'); SND(tTrain + 0.05, 'ding', 'TRAINIUM'); flash(tTrain, 0.5);
  const tThen = W('Then', 42.8), tInvest = W('So', 44.6);
  add(tThen, tInvest, hall, (t) => {
    hallPre(t); const c = hall.camera, Bp = V3(0, 0, -3.0);
    cam(hall, t, tThen, tInvest, V3(0.6, 1.15, -0.75), V3(0.4, 1.08, -1.2), V3(0, 1.05, -3.0), V3(0, 1.08, -3.0), { roll: -4 });
    const p = hb.stand(Bp, c.position, c, { gt: t, gest: [[tThen, 'rest', 'chin'], [W('smartest', 43.4), 'rest', 'temple!'], [W('smartest', 43.4) + 0.9, 'hips', 'chin']], faceW: V3(0.3, 0.25, 1).normalize(), expr: PRE.stern });
    qm.position.copy(hb.ch.headWorld()).add(V3(0.22, 0.32 + 0.03 * Math.sin(t * 8), 0)); qm.scale.setScalar(Math.max(0.001, pop(t, W('smartest', 43.4)))); qm.lookAt(c.position);
  }, { type: 'talker', marks: { bezos: hb.mark({ w: [0.2, 0.65] }) }, dof: { cInf: 6, focus: 'bezos' } });
  SND(tThen, 'whoosh_soft', 'thinking'); SND(W('smartest', 43.4), 'pop', 'question mark');

  // ============================================================== the throne office: the $8B cheque
  const zc = OFF.throneZ, CHQ = V3(-0.55, 1.12, zc + 1.95);
  const cheq = new THREE.Group(); office.scene.add(cheq);
  for (const s of [-1, 1]) { const l = box(0.04, 1.2, 0.04, flat(0xe2ac2e, 0.25), s * 0.3, 0.6, -0.05); l.rotation.x = -0.08; cheq.add(l); }
  const chqP = panel(0.8, 0.38, { draw: (g, Wd, Hd) => { g.fillStyle = '#eaf5ea'; g.fillRect(0, 0, Wd, Hd); g.strokeStyle = '#2f7d4a'; g.lineWidth = Hd * 0.03; g.strokeRect(Hd * 0.03, Hd * 0.03, Wd - Hd * 0.06, Hd - Hd * 0.06);
    g.textAlign = 'left'; g.fillStyle = '#16243a'; g.font = `800 ${Hd * 0.1}px Cap, sans-serif`; g.textBaseline = 'middle'; g.fillText('amazon', Wd * 0.06, Hd * 0.15); g.font = `600 ${Hd * 0.07}px Cap, sans-serif`; g.fillText('PAY TO THE ORDER OF', Wd * 0.06, Hd * 0.36);
    g.font = `800 ${Hd * 0.13}px Cap, sans-serif`; g.fillText('ANTHROPIC', Wd * 0.06, Hd * 0.5); g.fillStyle = '#fff'; g.fillRect(Wd * 0.56, Hd * 0.4, Wd * 0.4, Hd * 0.18); g.strokeStyle = '#16243a'; g.lineWidth = 2; g.strokeRect(Wd * 0.56, Hd * 0.4, Wd * 0.4, Hd * 0.18);
    g.fillStyle = '#16243a'; g.font = `800 ${Hd * 0.1}px Cap, sans-serif`; g.textAlign = 'center'; g.fillText('$8,000,000,000', Wd * 0.76, Hd * 0.49); g.textAlign = 'left'; g.font = `600 ${Hd * 0.07}px Cap, sans-serif`; g.fillText('MEMO:', Wd * 0.06, Hd * 0.8);
    g.fillStyle = '#d97757'; g.font = `800 ${Hd * 0.11}px Cap, sans-serif`; g.fillText('CLAUDE', Wd * 0.2, Hd * 0.8); g.strokeStyle = '#16243a'; g.lineWidth = 3; g.beginPath(); g.moveTo(Wd * 0.6, Hd * 0.84); g.bezierCurveTo(Wd * 0.7, Hd * 0.7, Wd * 0.78, Hd * 0.92, Wd * 0.93, Hd * 0.78); g.stroke(); } });
  cheq.add(chqP); readable(chqP, 'ANTHROPIC $8,000,000,000', { key: true });
  cheq.position.set(CHQ.x, 0, CHQ.z); cheq.visible = false;
  const tEight = W('eight', 45.3), tAnth = W('Anthropic,', 46.4), tComp = W('the', 47.3), tBuild = W('Then', 48.9);
  const KB = V3(0.38, 0, zc + 2.0);
  function offPre(t, show) {
    cheq.visible = show; const d = 1 - ease(tEight, tEight + 0.22, t); chqP.position.set(0, 1.12 + d * 2.4 + 0.05 * Math.sin(clamp((t - tEight - 0.22) / 0.3) * Math.PI), 0); chqP.rotation.z = d * 0.6;
    OFF.tick(1e9);
  }
  add(tInvest, tComp, office, (t) => {
    offPre(t, true); const c = office.camera;
    cam(office, t, tInvest, tComp, V3(0.75, 1.3, 1.6), V3(0.35, 1.2, 0.75), V3(-0.15, 1.05, zc + 1.95), V3(-0.15, 1.08, zc + 1.95), { roll: -3 });
    kg.rotation.set(0, 0, 0); kg.position.set(0, 0, 0); rain.update(t - tEight);
    const p = stand(king, { arms: t > tEight + 0.2 ? ['down', 'point'] : 'hips', target: CHQ.clone().sub(KB).applyAxisAngle(V3(0, 1, 0), -yaw(KB, c.position)), expr: E([[0, 'smug'], [tEight + 0.15, 'starry']], t) });
    kg.position.copy(KB); kg.rotation.y = yaw(KB, c.position); kg.updateMatrixWorld(true); king.pose(p, c); crown.wear(king, c, t);
  }, { type: 'twoshot', marks: { bezos: { get: () => king.headWorld(), R: king.R, hero: true, w: [0.1, 0.45] } } });
  SND(tInvest, 'whoosh', 'to the office'); SND(tEight, 'thud', 'cheque slams down'); SND(tEight + 0.05, 'cash_burst', 'eight billion'); SND(W('dollars', 45.9), 'cash_register', 'dollars'); SND(tAnth, 'stamp', 'Anthropic');
  flash(tEight, 0.45);
  add(tComp, tBuild, office, (t) => {
    offPre(t, true); const c = office.camera;
    cam(office, t, tComp, tBuild, V3(-0.4, 1.2, zc + 4.15), V3(-0.5, 1.16, zc + 3.85), V3(CHQ.x, 1.13, CHQ.z), V3(CHQ.x, 1.12, CHQ.z), { fov: 40, roll0: -2, roll: 3 });
    rain.update(t - tEight); kg.position.set(0, -50, 0); kg.updateMatrixWorld(true); crown.hide();
  });
  SND(tComp, 'whoosh_soft', 'close on the cheque'); SND(W('Claude.', 48.0), 'ding', 'Claude');

  // ============================================================== Project Rainier rising out of the corn
  const tProj = W('Project', 49.4), tMon = W('monster', 50.8), tOwn = W('chips,', 52.6), tHit = W('Then', 54.5);
  add(tBuild, W('data', 51.2), out, (t) => {
    outPre(t); const c = out.camera;
    cam(out, t, tBuild, 51.2, V3(67, 1.2, 24), V3(64.5, 5.5, 20.5), V3(60, 3.2, -4), V3(60, 4.5, -5), { roll0: 4, roll: -5, fov: 42, kick: 0.02, kt: tProj });
    lb.stand(V3(57.5, 0, 9.0), V3(60, 0, 0), c, { gt: t, gest: [[tBuild, 'hips', 'hips'], [tProj, 'present!', 'present!'], [tMon, 'rest', 'present']], faceW: V3(0.4, 0.1, 1).normalize(), expr: PRE.grin });
  }, { bed: 'day' });
  SND(tBuild, 'whoosh', 'to the cornfield'); SND(tProj, 'thud', 'data centre bursts up'); SND(tProj + 0.4, 'crunch', 'earth breaks', { gain: -6 }); SND(tMon, 'thud', 'lands'); speed(tProj, tProj + 0.6, 0.3); flash(tMon, 0.3);
  const tErgo = SH > 0.5 ? (WT('Then', 53.8) ?? tHit) : tHit;
  add(W('data', 51.2), tErgo, out, (t) => {
    outPre(t); const c = out.camera, tx = LD.trucks[1].position.x + 60;
    cam(out, t, 51.2, tErgo, V3(66.5, 0.75, 11.2), V3(63.5, 0.9, 10.6), V3(61.5, 0.95, 6), V3(59.5, 1.1, 6), { roll: -3, fov: 44 });
    lb.stand(V3(63.0, 0, 8.6), V3(tx, 0, 6), c, { gt: t, gest: [[51.2, 'hips', 'hips'], [tOwn - 0.1, 'hips', 'point!'], [W('just', 53.3), 'rub', 'rub']], faceW: V3(0.3, 0, 1).normalize(), expr: PRE.smug });
  }, { type: 'twoshot', bed: 'road', marks: { bezos: lb.mark({ w: [0.06, 0.4] }) } });
  SND(W('data', 51.2), 'engine_pass', 'Trainium trucks'); SND(tOwn, 'engine_pass', 'more trucks', { pan: -0.4 }); SND(W('train', 53.7), 'horn_short', 'truck horn');

  // ============================================================== ERGO: "Then you build your own AI, Ergo. You give it away for free... but it runs fastest on your chips."
  const drawErgo = (k, free, tril) => (g, Wd, Hd) => { const gr = g.createLinearGradient(0, 0, Wd, Hd); gr.addColorStop(0, '#16243a'); gr.addColorStop(1, '#0b3a5c'); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd);
    txt(g, Wd, Hd, 'ERGO', Hd * 0.27, Hd * 0.3, ORANGE); txt(g, Wd, Hd, 'OPEN WEIGHTS  ·  by amazon', Hd * 0.47, Hd * 0.07, '#ffffff', 600);
    g.fillStyle = '#2b3a5c'; g.fillRect(Wd * 0.12, Hd * 0.6, Wd * 0.76, Hd * 0.08); g.fillStyle = '#4dff8a'; g.fillRect(Wd * 0.12, Hd * 0.6, Wd * 0.76 * k, Hd * 0.08);
    txt(g, Wd, Hd, free ? 'PRICE: $0  ·  FREE' : tril ? '1,000,000,000,000 PARAMETERS' : 'DOWNLOADING ' + Math.round(k * 100) + '%', Hd * 0.82, Hd * (tril && !free ? 0.075 : 0.1), free ? '#4dff8a' : tril ? ORANGE : '#ffffff'); };
  {
    const EP = ergoPlaza(out.scene, -150), EX = EP.X;
    const looks = [['openai', 0xd9342b, 'curly', '#2a1a12', 'hoodie'], ['google', 0x3fa26b, 'bun', '#4a2a1a', 'tee'], ['elon', 0xe8c25a, 'spiky', '#1a1a1f', 'hoodie'], ['openai', 0x5ab0e8, 'side', '#6b4a2a', 'tee'],
      ['google', 0xb06bd9, 'long', '#2a1a12', 'cardigan'], ['elon', 0x4a7fd9, 'buzz', '#1a1a1f', 'jacket'], ['openai', 0xf4f1ea, 'mess', '#3a2a1a', 'hoodie'], ['google', 0xd96b4a, 'ponytail', '#1a1a1f', 'tee'], ['elon', 0x6bb38a, 'flattop', '#2a1a12', 'polo']];
    const crowd = looks.map(([b, shirt, style, hair, outfit]) => actor(out, plain(b, { shirt, style, hair, outfit })));
    const tE = WT('Ergo.', tErgo) ?? tErgo + 1.9, tTril = WT('trillion', tErgo) ?? tErgo + 2.5, tGive = WT('And', tTril) ?? tTril + 1.5, tFree = WT('free...', tGive) ?? tGive + 1, tFast = WT('fastest', tGive) ?? tHit - 1.6;
    const throws = crowd.slice(0, 8).map((_, i) => [tGive + 0.15 + i * 0.22, i]);
    const holdW = (ci) => crowd[ci].g.localToWorld(V3(0.27, 0.8, 0));
    const ergoPre = (t) => { outPre(t); EP.update(t, { rise: tE - 0.35, pop: tTril, throws, held: holdW, chip: tFast - 0.05 }); };
    const crowdPose = (t, c, mode) => crowd.forEach((A, i) => {
      const P = EP.crowd[i], has = throws[i] && t > throws[i][0] + 0.6, hop = 0.04 * Math.max(0, Math.sin(t * 9 + i * 1.7));
      const up = mode === 'cheer' || (mode === 'catch' && !has && t > throws[i]?.[0]);
      const arms = has ? (mode === 'raise' ? [[V3(0.04, 0.72, -0.16), V3(0.1, 1.2, -0.09)], [V3(0.04, 0.72, 0.16), V3(0.1, 1.2, 0.09)]] : [[V3(0.1, 0.62, -0.16), V3(0.27, 0.8, -0.1)], [V3(0.1, 0.62, 0.16), V3(0.27, 0.8, 0.1)]]) : undefined;
      if (has && mode === 'raise') EP.smalls[i].position.copy(A.g.localToWorld(V3(0.1, 1.32, 0)).sub(V3(EX, 0, 0)));
      A.stand(P, V3(EX + 0.3, 0, -4), c, { arms: up ? 'up' : 'down', armsP: arms, bob: hop, expr: E([[0, 'calm'], [tE - 0.1, 'grin'], [tTril, i % 2 ? 'gasp' : 'starry'], [tFast, 'starry']], t), faceW: mode === 'face' ? c.position.clone().sub(P).setY(0).normalize() : undefined });
    });
    const BZ = EP.BZ;
    // "Then you build your own AI, Ergo." — over the crowd, the gift box rises out of the stage
    add(tErgo, tTril, out, (t) => {
      ergoPre(t); const c = out.camera;
      cam(out, t, tErgo, tTril, V3(EX + 2.0, 2.5, 4.2), V3(EX + 0.9, 2.0, 1.4), V3(EX + 0.1, 1.6, -4), V3(EX + 0.2, 1.6, -4), { roll0: -5, roll: 6, fov: 46, kick: 0.02, kt: tE });
      crowdPose(t, c, t > tE ? 'cheer' : 'down');
      lb.stand(BZ, c.position, c, { gt: t, gest: [[tErgo, 'rest', 'point'], [tE - 0.1, 'present!', 'present!']], target: EP.giftW().add(V3(0, 1, 0)), expr: E([[0, 'smug'], [tE - 0.1, 'grin']], t) });
    }, { bed: 'day', marks: { bezos: lb.mark({ w: [0.05, 0.4] }) } });
    SND(tErgo, 'whoosh', 'the Ergo launch'); SND(tE - 0.35, 'whoosh_soft', 'gift rises'); SND(tE, 'ding', 'ERGO'); SND(tE + 0.1, 'cash_burst', 'crowd cheers', { gain: -8 }); flash(tE, 0.35); speed(tE, tE + 0.4, 0.25);
    // "A trillion parameters." — punch in, the lid pops
    add(tTril, tGive, out, (t) => {
      ergoPre(t); const c = out.camera, hd = BZ.clone().add(V3(0, 0.95, 0));
      cam(out, t, tTril, tGive, hd.clone().add(V3(0.9, 0.0, 3.2)), hd.clone().add(V3(0.6, 0.0, 2.3)), hd.clone().add(V3(0.45, 0.1, 0)), hd.clone().add(V3(0.4, 0.15, 0)), { roll0: 6, roll: -8, fov: 44, kick: 0.03 });
      crowdPose(t, c, 'cheer');
      lb.stand(BZ, c.position, c, { gt: t, gest: [[tTril - 0.01, 'present', 'present'], [tTril + 0.05, 'headGrab!', 'headGrab!']], expr: PRE.starry, bob: 0.03 * Math.abs(Math.sin(t * 9)) });
    }, { type: 'twoshot', bed: 'day', marks: { bezos: lb.mark({ w: [0.12, 0.6] }) } });
    SND(tTril, 'pop', 'lid pops'); SND(tTril + 0.05, 'cash_register', 'a trillion'); flash(tTril, 0.4); NUM(tTril - 0.05, tGive, '1,000,000,000,000', 'PARAMETERS');
    // "And you give it away for free..." — over Bezos' shoulder, boxes fly into the crowd
    add(tGive, tFast, out, (t) => {
      ergoPre(t); const c = out.camera, ph = ((t - tGive - 0.05) / 0.22) % 1, throwing = t > tGive && t < throws[7][0] + 0.2;
      cam(out, t, tGive, tFast, V3(EX - 2.6, 2.3, -5.4), V3(EX - 2.2, 2.0, -4.9), V3(EX + 0.2, 0.9, 0.6), V3(EX + 0.3, 1.0, 0.8), { roll0: -4, roll: 5, fov: 48, kick: 0.015 });
      crowdPose(t, c, 'catch');
      const sw = throwing ? Math.sin(ph * Math.PI * 2) : 0;
      lb.stand(BZ, V3(EX + 0.2, 0, 0.5), c, { armsP: [[V3(0.04, 0.6, -0.2), V3(0.02, 0.36, -0.21)], [V3(0.06, 0.66, 0.16), V3(0.15 + 0.25 * sw, 0.85 + 0.2 * sw, 0.25)]], expr: E([[0, 'grin']], t) });
    }, { bed: 'day', marks: { bezos: { ...lb.mark(), hero: false } } });
    throws.forEach(([t0], i) => SND(t0, 'whoosh_soft', 'box thrown', { gain: -6 - i * 0.5, pan: i % 2 ? 0.3 : -0.3 })); SND(tFree, 'ding', 'free'); NUM(tFree - 0.05, tFast, 'FREE', '', '#4dff8a');
    // "but it runs fastest on your chips." — the giant Trainium chip slams down behind him, everyone raises their box
    add(tFast, tHit, out, (t) => {
      ergoPre(t); const c = out.camera;
      cam(out, t, tFast, tHit, V3(EX + 1.5, 2.5, 3.0), V3(EX + 1.0, 2.4, 2.0), V3(EX - 0.5, 2.1, -4.5), V3(EX - 0.5, 1.95, -4.5), { roll0: 5, roll: -6, fov: 50, kick: 0.035, kt: tFast + 0.3 });
      crowdPose(t, c, 'raise');
      const rub = 0.03 * Math.sin(t * 22);
      lb.stand(BZ, c.position, c, { gt: t, gest: [[tFast, 'rub', 'rub'], [tFast + 0.35, 'hips', 'thumbsUp!']], expr: E([[0, 'smug'], [tFast + 0.35, 'starry']], t) });
    }, { type: 'twoshot', bed: 'day', marks: { bezos: lb.mark({ w: [0.06, 0.45] }) } });
    SND(tFast - 0.05, 'whoosh', 'chip falls'); SND(tFast + 0.3, 'thud', 'TRAINIUM lands'); SND(tFast + 0.35, 'crunch', 'impact', { gain: -6 }); SND(W('chips.', 61.9) ?? tHit - 0.5, 'ding', 'your chips'); flash(tFast + 0.3, 0.45);
  }

  // ============================================================== hit the wall: the hall browns out
  const tWall = W('wall.', 55.1), tPow = W('Your', 55.7), tNuc = W('So', 58.6);
  const dark = (t) => (t < tWall ? 1 : 0.14 + 0.1 * (Math.sin(t * 23) > 0.6 ? 1 : 0));
  const wallB = brickWall(2.8, 2.7); wallB.position.set(0, 0, -4.7); wallB.visible = false; hall.scene.add(wallB);
  const gen = crankGen(); gen.position.set(0.2, 0, -3.25); gen.visible = false; hall.scene.add(gen);
  // "Then you hit the wall." — he sprints down the aisle and smacks into a POWER LIMIT brick wall, falls flat
  const tImp = tWall - 0.06;
  add(tHit, tPow, hall, (t) => {
    hallPre(t, { power: dark(t), racks: (i) => (t < tWall ? 1.25 : (i * 7 + Math.floor(t * 9)) % 5 === 0 ? 0.6 : 0.08) }); wallB.visible = true; gen.visible = false;
    const run = clamp((t - tHit) / (tImp - tHit)), zr = lerp(0.4, -4.3, run), back = t > tImp ? 0.5 * ease(tImp, tImp + 0.35, t) : 0, z = zr + back, X0 = -0.45;
    const fall = t > tImp ? 1.4 * ease(tImp + 0.08, tImp + 0.45, t) : 0, c = hall.camera, u = clamp((t - tHit) / (tPow - tHit));
    if (t < tImp) aimCam(c, V3(0.3, 1.45, zr + 2.3), V3(X0 + 0.1, 1.05, zr - 2.2), -3, 50, 0);   // chasing him toward the wall
    else aimCam(c, V3(0.85, 2.2 - 0.15 * ease(tImp, tPow, t), -0.6), V3(X0 + 0.05, 0.45, -3.7), 6, 50, kickAt(t, tImp, 0.045));   // hard cut on the smack
    hall.frame(); hall.follow(0, 0, -3);
    const ph = (t - tHit) * 16, B = V3(X0, 0, z);
    hb.stand(B, V3(X0, 0, z - 3), c, { walk: t < tImp ? ph : undefined, lean: t < tImp ? 0.2 : 0, tilt: fall, arms: t < tImp ? 'down' : 'up', expr: t < tImp ? PRE.grin : PRE.gasp,
      faceW: t < tImp ? V3(0, 0, -1) : c.position.clone().sub(B).setY(0).normalize().add(V3(0, 0.4, 0)) });
  }, { type: 'twoshot', marks: { bezos: { ...hb.mark(), hero: false } } });
  SND(tHit, 'whoosh', 'sprint down the aisle'); SND(tImp, 'thud', 'SMACK into the wall', { gain: 3 }); SND(tImp + 0.02, 'crunch', 'bricks', { gain: -2 }); SND(tImp + 0.4, 'boing', 'falls over'); SND(tWall + 0.1, 'record_scratch', 'power dies', { gain: -4 }); speed(tHit, tImp, 0.25); flash(tImp, 0.5);
  // "Your AI needs power. A lot of power." — in the dark, cranking a hand generator, the racks flicker with every turn
  const tLot = W('A', 56.9) > tPow + 0.5 ? W('A', 56.9) : tPow + 1.5;
  add(tPow, tNuc, hall, (t) => {
    const fast = t > tLot, ang = (t - tPow) * 7 + (fast ? (t - tLot) * 9 : 0), pulse = Math.abs(Math.sin(ang));
    hallPre(t, { low: tWall - 0.4, power: 0.12 + 0.3 * pulse, racks: (i) => 0.08 + 0.9 * pulse * ((i * 5) % 3 === 0 ? 1 : 0.4) }); wallB.visible = false; gen.visible = true;
    gen.wheel.rotation.z = ang; const c = hall.camera;
    cam(hall, t, tPow, tNuc, V3(0.85, 1.5, 0.3), V3(0.6, 1.35, -0.6), V3(-0.1, 0.85, -2.9), V3(-0.1, 0.88, -2.9), { roll0: -4, roll: 6 + (fast ? 0.6 * Math.sin(t * 30) : 0), fov: 44 });
    const B = V3(-0.35, 0, -2.7), hW = gen.localToWorld(V3(-Math.sin(ang) * 0.3, 0.55 + Math.cos(ang) * 0.3, 0.46));
    hb.stand(B, V3(0.2, 0, -2.75), c, { faceW: c.position.clone().sub(B).setY(0).normalize(), lean: 0.12, bob: 0.02 * pulse,
      armsP: (() => { const L = hb.g.worldToLocal(hW.clone()); return [[V3(0.1, 0.62, -0.16), L.clone().add(V3(0, 0, -0.03))], [V3(0.1, 0.62, 0.16), L.clone().add(V3(0, 0, 0.03))]]; })(),
      expr: fast ? PRE.gasp : PRE.worried });
  }, { type: 'twoshot', marks: { bezos: hb.mark({ w: [0.1, 0.55] }) } });
  SND(tPow, 'whoosh_soft', 'cranking'); for (let x = tPow + 0.2; x < tNuc - 0.2; x += x > tLot ? 0.22 : 0.42) SND(x, 'keyboard', 'crank', { gain: -8 }); SND(tLot, 'camera_beep', 'alarm', { gain: 2 }); SND(tLot + 0.6, 'camera_beep', 'alarm', { gain: 2 });

  // ============================================================== go nuclear
  const tSign = W('sign', 59.9), tRe = W('invest', 61.8), tStarve = W('Now', 63.8);
  const NX = LD.nuclear.X;
  const tYou = W('You', 59.8);
  add(tNuc, tYou, out, (t) => {
    outPre(t); const c = out.camera;
    cam(out, t, tNuc, tYou, V3(NX + 3.5, 0.6, 9.5), V3(NX + 2.2, 1.4, 7.2), V3(NX, 4.0, -8), V3(NX, 3.4, -6), { roll0: -5, roll: 5, fov: 46, kick: 0.02, kt: W('nuclear.', 59.0) });
    lb.stand(V3(NX + 0.6, 0, 3.6), c.position, c, { gt: t, gest: [[tNuc, 'hips', 'hips'], [W('nuclear', 59.0) - 0.1, 'hips', 'present!']], expr: PRE.grin, bob: 0.03 * Math.abs(Math.sin(t * 8)) });
  }, { type: 'twoshot', bed: 'day', marks: { bezos: lb.mark({ w: [0.06, 0.4] }) } });
  SND(tNuc, 'whoosh', 'to the cooling towers'); SND(W('nuclear.', 59.0), 'thud', 'NUCLEAR'); flash(W('nuclear.', 59.0), 0.4);
  add(tYou, tStarve, out, (t) => {
    outPre(t); const c = out.camera, D = LD.nuclear.desk;
    const u = cam(out, t, tYou, tStarve, V3(NX + 0.35, 1.75, 3.0), V3(NX + 0.25, 1.35, 2.35), V3(NX, 0.85, 1.15), V3(NX, 1.0, 0.8), { roll: 3, kick: 0.02, kt: tSign });
    lb.stand(V3(NX, 0, 0.45), c.position, c, { gt: t, gest: [[tYou, 'rest', 'point'], [tSign + 0.25, 'rest', 'thumbsUp!'], [tRe, 'hips', 'present!']], expr: E([[0, 'smug'], [tSign + 0.25, 'starry']], t) });
  }, { type: 'twoshot', bed: 'day', marks: { bezos: lb.mark({ w: [0.1, 0.55] }) } });
  SND(tSign, 'stamp', 'APPROVED'); SND(tSign + 0.3, 'cash_register', 'deal'); SND(tRe, 'ding', 'reactors', { gain: -4 }); flash(tSign, 0.3);

  // ============================================================== "starving for data" (act 2 turns to night)
  const tWorry = W('But', 66.3), tKnow = W('You', 69.4);
  add(tStarve, tWorry, hall, (t) => {
    hallPre(t, { power: 0.45, racks: () => 0.35, keepScreen: true }); screenTo('hungry' + (Math.floor(t * 8) % 4), drawHungry(Math.floor(t * 8) % 4));
    const c = hall.camera;
    cam(hall, t, tStarve, tWorry, V3(0.35, 1.35, -3.5), V3(0.2, 1.3, -4.4), V3(0.15, 1.3, -8.3), V3(0.2, 1.3, -8.3), { roll0: 3, roll: -5, fov: 44 });
    hb.stand(V3(-0.05, 0, -6.9), SCR, c, { gt: t, gest: [[tStarve, 'shrug', 'shrug'], [W('starving', 64.9), 'headGrab!', 'headGrab!'], [W('data', 65.6) + 0.3, 'shrug', 'palmUp']], faceW: V3(0.5, 0, 1).normalize(), expr: E([[0, 'worried'], [W('starving', 64.9), 'gasp']], t), lean: -0.1 });
  }, { type: 'twoshot', marks: { bezos: hb.mark({ w: [0.1, 0.5] }) } });
  SND(tStarve, 'whoosh_soft', 'data screen'); SND(W('starving', 64.9), 'crunch', 'chomp', { gain: -4 }); SND(W('data.', 65.6), 'crunch', 'chomp chomp', { gain: -2 }); SND(W('data.', 65.6) + 0.3, 'boing', 'hungry');

  // ============================================================== night town: everybody's porch has a parcel
  const town = makeStage({ mood: withLook('night', 'outdoor') });
  const TW = nightTown(town.scene); town.scene.updateMatrixWorld(true); const door = TW.house.at.door, vis = actor(town, plain('openai', { shirt: 0xd9342b, style: 'curly', hair: '#2a1a12', outfit: 'hoodie' }));
  const mat = box(0.9, 0.015, 0.55, flat(0x6b4a2e, 0.9), door.x, 0.008, 0.75); town.scene.add(mat);
  const P0 = TW.parcel; const p0rest = P0.position.clone();
  function townPre(t) { vis.hide(); if (typeof DD !== 'undefined') DD.update(-1, 0); const d = W('package', 128.3); P0.visible = t >= d - 0.6 || t < T(120); const k = t < T(120) ? 1 : ease(d - 0.45, d, t); P0.position.set(door.x + 0.4, (1 - k) * 2.6 + (t > d ? 0.04 * Math.max(0, Math.sin(clamp((t - d) / 0.25) * Math.PI)) : 0), 1.0); P0.rotation.y = (1 - k) * 1.2; }
  add(tWorry, tKnow, town, (t) => {
    townPre(t);
    cam(town, t, tWorry, tKnow, V3(-14, 9, 26), V3(-6, 5.5, 19), V3(-4, 0.5, 0), V3(0, 0.8, 0), { roll0: -4, roll: 6, fov: 44 });
  }, { bed: 'night' });
  SND(tWorry, 'whoosh', 'over the town'); SND(W('worry.', 67.1), 'ding', "don't worry", { gain: -4 }); SND(W('own', 67.8), 'pop', 'parcels', { gain: -4 });

  // ============================================================== the data montage (rooms at night)
  const rs = makeStage({ mood: withLook('night', 'indoor') });
  const RM = rooms(rs.scene), SW = screensWall(rs.scene, 80); rs.scene.updateMatrixWorld(true);
  const viewer = actor(rs, plain('google', { shirt: 0x5ab0e8, style: 'bun', hair: '#4a2a1a', outfit: 'hoodie' }));
  const patient = actor(rs, plain('openai', { shirt: 0x8a5a9a, style: 'side', hair: '#6b4a2a', outfit: 'cardigan' }));
  const asker = actor(rs, plain('openai', { shirt: 0x3fa26b, style: 'mess', hair: '#1a1a1f', outfit: 'tee' }));
  const gamer = actor(rs, plain('elon', { shirt: 0x1b1d22, style: 'spiky', hair: '#2a2a33', outfit: 'hoodie', acc: ['headset'] }));
  const suit = actor(rs, { ...CAST.characters.bezos, outfit: 'suit', shirt: 0x16161a, shirt2: 0xffffff, acc: ['sunglasses'], logo: null });
  const gch = chair({ office: true, color: 0x9146ff }); gch.position.set(50, 0, -1.15); gch.rotation.y = Math.PI; rs.scene.add(gch);
  const spy = actor(rs, CAST.characters.bezos), doc = actor(rs, { ...CAST.characters.bezos, outfit: 'labcoat', shirt: 0xf4f4f2, logo: null }), helpB = actor(rs, { ...CAST.characters.bezos, acc: ['headset'] });
  const reader = actor(rs, plain('google', { shirt: 0xe8c25a, style: 'ponytail', hair: '#2a1a12', outfit: 'sweater' })), listener = actor(rs, plain('elon', { shirt: 0xd96b4a, style: 'afro', hair: '#1a1a1f', outfit: 'tee', acc: ['headset:#ff9a1f'] }));
  const DS = dataStream(rs.scene, 140);
  const bino = new THREE.Group(); for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.12, 14), flat(0x16161a, 0.4)); c.rotation.x = Math.PI / 2; c.position.x = s * 0.045; bino.add(c); const l = new THREE.Mesh(new THREE.CircleGeometry(0.03, 14), new THREE.MeshBasicMaterial({ color: 0x7fd1ff })); l.position.set(s * 0.045, 0, 0.061); bino.add(l); } rs.scene.add(bino);
  const clip = new THREE.Group(); clip.add(box(0.2, 0.28, 0.012, flat(0x8a5a2e, 0.6))); { const pp = panel(0.17, 0.22, { px: 256, draw: (g, Wd, Hd) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, Wd, Hd); g.fillStyle = '#16243a'; g.font = `800 ${Hd * 0.1}px Cap, sans-serif`; g.textAlign = 'center'; g.fillText('DATA', Wd / 2, Hd * 0.14); g.fillStyle = '#9a968c'; for (let y = Hd * 0.26; y < Hd * 0.95; y += Hd * 0.09) g.fillRect(Wd * 0.1, y, Wd * (0.5 + 0.3 * Math.sin(y)), Hd * 0.025); } }); pp.position.z = 0.008; clip.add(pp); } rs.scene.add(clip);
  const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16, 6), flat(0x3f9a4a, 0.7)); rs.scene.add(leaf);
  const och = chair({ office: true, color: 0x2f3a4a }); och.position.set(20, 0, -0.95); och.rotation.y = 0; rs.scene.add(och);
  // hold a prop in front of an actor's face / chest: local point in the actor's frame -> world
  const atLocal = (A, p) => A.g.localToWorld(p.clone());
  const headOf = (A) => A.ch.headWorld();
  function roomsPre(t) { RM.devices.scale.setScalar(0.001); if (typeof RIV !== 'undefined') RIV.forEach((a) => a.hide()); for (const a of [viewer, patient, asker, gamer, suit, spy, doc, helpB, reader, listener]) a.hide(); bino.position.set(0, -50, 0); clip.position.set(0, -50, 0); leaf.position.set(0, -50, 0); DS.update(t, []); }
  // binoculars up to the eyes (hands on them)
  const binoArms = () => [[V3(0.1, 0.62, -0.16), V3(0.3, 1.0, -0.07)], [V3(0.1, 0.62, 0.16), V3(0.3, 1.0, 0.07)]];
  const placeBino = (A, c) => { bino.position.copy(atLocal(A, V3(0.33, 1.02, 0))); bino.quaternion.copy(A.g.quaternion); bino.rotateY(Math.PI / 2); };
  const clipArms = (t) => [[V3(0.1, 0.62, -0.16), V3(0.26, 0.72, -0.02)], [V3(0.1, 0.62, 0.16), V3(0.27, 0.76 + 0.02 * Math.sin(t * 18), 0.06 + 0.03 * Math.sin(t * 9))]];
  const placeClip = (A) => { clip.position.copy(atLocal(A, V3(0.3, 0.76, 0))); clip.quaternion.copy(A.g.quaternion); clip.rotateY(Math.PI / 2); clip.rotateX(-0.6); };
  const tEvery = W('every', 70.6), tWatch = W('What', 72.8), tRead = W('What', 75.0), tListen = W('What', 78.5), tEat = W('What', 80.6), tHealth = W('Their', 82.6), tAsk = W('What', 84.6), tNow = W('now', 87.4), tSix = W('six', 88.1), tDoor = W('And', 90.0), tStill = W('Still', 92.7), tTwitch = W('You', 94.0), tMGM = W('You', 96.9), tReal = W('Now', 99.7);
  const OF = RM.office;
  // "You know what they buy, every order since 1995" — someone shopping; Bezos leans over their shoulder, the orders stream into him
  const LT = V3(20, OF.top + 0.22, -1.68);
  add(tKnow, tWatch, rs, (t) => {
    roomsPre(t); RM.orders(Math.max(0, t - tEvery)); const c = rs.camera;
    cam(rs, t, tKnow, tWatch, V3(20.75, 1.45, 0.35), V3(20.6, 1.4, -0.05), V3(20.15, 1.05, -1.9), V3(20.15, 1.08, -1.9), { roll0: 3, roll: -5, fov: 46 });
    asker.sit(V3(20, 0, -0.95), V3(20, 0, -2), och.seat ?? 0.45, c, { armsP: [[V3(0.1, 0.5, -0.16), V3(0.42, 0.33, -0.1)], [V3(0.1, 0.5, 0.16), V3(0.42, 0.33 + 0.01 * Math.sin(t * 25), 0.1)]], expr: PRE.innocent, faceW: V3(0, -0.1, -1) });
    const B = V3(20.4, -0.25 + 0.25 * ease(tKnow, tKnow + 0.35, t), -2.4); spy.stand(B, V3(20, 0, -0.95), c, { lean: 0.1, armsP: binoArms(),
      faceW: c.position.clone().sub(B).setY(0).normalize(), expr: E([[0, 'smug'], [tEvery, 'grin']], t) });
    placeBino(spy, c); DS.update(t, [{ from: LT.clone().add(V3(0, 0.1, 0.1)), to: headOf(spy), t0: tEvery - 0.3, h: 0.45, n: 30 }]);
  }, { type: 'twoshot', bed: 'room', marks: { bezos: spy.mark({ w: [0.06, 0.45] }) } });
  SND(tKnow, 'whoosh', 'laptop'); SND(tEvery, 'keyboard', 'scrolling orders'); SND(W('ninety-five.', 72.3), 'ding', '1995', { gain: -4 }); NUM(W('ninety-five.', 72.3) - 0.3, tWatch, 'SINCE 1995', 'EVERY ORDER');
  // Prime Video: someone binge-watching; Bezos crouched by the sofa with binoculars, the show streams into him
  const LV = RM.living.at.sofaSeat, TVp = RM.living.items.tv.getWorldPosition(V3());
  add(tWatch, tRead, rs, (t) => {
    roomsPre(t); const c = rs.camera;
    cam(rs, t, tWatch, tRead, V3(LV.x + 0.6, 1.2, LV.z + 3.5), V3(LV.x + 0.45, 1.1, LV.z + 2.95), V3(LV.x + 0.35, 0.82, LV.z), V3(LV.x + 0.35, 0.8, LV.z), { roll: 3, fov: 46 });
    viewer.sit(V3(LV.x - 0.2, 0, LV.z), V3(LV.x - 0.2, 0, 2), LV.y, c, { faceW: V3(0.2, -0.05, 1).normalize(), expr: E([[0, 'flat'], [W('Prime', 73.9), 'innocent']], t), armsP: [[V3(0.1, 0.5, -0.16), V3(0.3, 0.4, -0.1)], [V3(0.1, 0.5, 0.16), V3(0.25, 0.62 + 0.15 * Math.max(0, Math.sin(t * 4)), 0.1)]] });
    const B = V3(LV.x + 0.9, -0.32 + 0.3 * ease(tWatch, tWatch + 0.4, t), LV.z + 0.15); spy.stand(B, V3(LV.x - 0.2, 0, LV.z + 0.3), c, { armsP: binoArms(), expr: PRE.smug }); placeBino(spy, c);
    DS.update(t, [{ from: TVp, to: headOf(spy), t0: tWatch + 0.3, h: 0.4, n: 30, size: 0.04 }]);
  }, { type: 'twoshot', bed: 'tv', marks: { viewer: viewer.mark({ w: [0.06, 0.4] }), bezos: { ...spy.mark(), hero: false } } });
  SND(tWatch, 'whoosh', 'living room'); SND(W('Prime', 73.9), 'pop', 'Prime Video'); SND(tWatch + 0.35, 'whoosh_soft', 'Bezos pops up');
  // Kindle: reading in bed; Bezos stands on the bed behind them reading over their shoulder
  add(tRead, tListen, rs, (t) => {
    roomsPre(t); const c = rs.camera;
    cam(rs, t, tRead, tListen, V3(10.5, 1.5, 1.0), V3(10.4, 1.45, 0.5), V3(10.2, 1.2, -1.8), V3(10.2, 1.25, -1.8), { roll0: -5, roll: 7, fov: 46 });
    reader.sit(V3(10.0, 0, -1.45), V3(10.0, 0, 2), 0.5, c, { armsP: [[V3(0.1, 0.55, -0.16), V3(0.3, 0.72, -0.08)], [V3(0.1, 0.55, 0.16), V3(0.3, 0.72, 0.08)]], faceW: V3(0, -0.35, 1).normalize(), expr: PRE.calm });
    RM.kindle.position.copy(reader.g.localToWorld(V3(0.33, 0.76, 0))).sub(V3(10, 0, 0)); RM.kindle.rotation.set(-0.55, 0, 0);
    const B = V3(10.45, 0.61, -2.15); spy.stand(B, V3(10.0, 0, -1.2), c, { lean: 0.3, armsP: binoArms(), expr: E([[0, 'smug'], [W('stopped', 76.7), 'grin']], t) }); placeBino(spy, c);
    DS.update(t, [{ from: RM.kindle.getWorldPosition(V3()), to: headOf(spy), t0: tRead + 0.4, h: 0.15, n: 20, size: 0.03 }]);
  }, { type: 'twoshot', bed: 'room', marks: { reader: reader.mark({ w: [0.06, 0.4] }), bezos: { ...spy.mark(), hero: false } } });
  SND(tRead, 'whoosh', 'bedroom'); SND(W('stopped', 76.7), 'paper_flutter', 'page'); SND(W('Kindle.', 77.7), 'ding', 'Kindle', { gain: -4 }); NUM(W('page', 76.2), tListen, 'PAGE 112', 'SAVED');
  // Audible: dancing in the kitchen with headphones — and Bezos dancing right behind them
  const PH = RM.phone.position, BG = RM.bag.position, AX = RM.alexa.position;
  add(tListen, tEat, rs, (t) => {
    roomsPre(t); const c = rs.camera, beat = Math.sin(t * 9), b2 = Math.sin(t * 9 + 1.5);
    cam(rs, t, tListen, tEat, V3(PH.x + 0.55, 1.25, PH.z + 2.6), V3(PH.x + 0.4, 1.2, PH.z + 2.1), V3(PH.x + 0.45, 1.0, PH.z + 0.6), V3(PH.x + 0.45, 1.0, PH.z + 0.6), { roll0: 5, roll: -8, fov: 46 });
    const L = V3(PH.x + 0.15, 0, PH.z + 0.75); listener.stand(L, c.position, c, { bob: 0.04 * Math.abs(beat), arms: beat > 0 ? ['wave', 'up'] : ['up', 'wave'], expr: PRE.grin, lean: 0.08 * beat });
    const B = V3(PH.x + 0.75, 0, PH.z + 0.35); helpB.stand(B, c.position, c, { bob: 0.04 * Math.abs(b2), arms: b2 > 0 ? ['up', 'wave'] : ['wave', 'up'], expr: E([[0, 'smug'], [tListen + 0.6, 'grin']], t), lean: -0.08 * b2 });
    DS.update(t, [{ from: PH.clone().add(V3(0, 0.05, 0)), to: headOf(helpB), t0: tListen + 0.2, h: 0.5, n: 24 }]);
  }, { type: 'twoshot', bed: 'room', marks: { listener: listener.mark({ w: [0.05, 0.4] }), bezos: helpB.mark({ w: [0.05, 0.4] }) } });
  SND(tListen, 'whoosh', 'kitchen dance'); SND(W('Audible.', 79.8), 'pop', 'Audible'); SND(tListen + 0.3, 'boing', 'dance', { gain: -8 });
  // Whole Foods: snacking from the bag; Bezos takes notes on a clipboard
  add(tEat, tHealth, rs, (t) => {
    roomsPre(t); const c = rs.camera;
    cam(rs, t, tEat, tHealth, V3(BG.x + 0.3, 1.3, BG.z + 3.4), V3(BG.x + 0.15, 1.25, BG.z + 2.9), V3(BG.x, 0.95, BG.z + 0.5), V3(BG.x, 0.97, BG.z + 0.5), { roll: -5, fov: 46 });
    const L = V3(BG.x - 0.6, 0, BG.z + 0.75), chew = 0.05 * Math.max(0, Math.sin(t * 10));
    const p = asker.stand(L, c.position, c, { armsP: [[V3(0.1, 0.62, -0.16), V3(0.02, 0.36, -0.21)], [V3(0.1, 0.62, 0.16), V3(0.22, 1.08 - chew, 0.04)]], expr: E([[0, 'grin']], t) });
    leaf.position.copy(asker.handW(p)).add(V3(0, 0.07, 0)); leaf.rotation.set(0, 0, 0.3);
    const B = V3(BG.x + 0.55, 0, BG.z + 0.8); doc.hide(); spy.stand(B, c.position, c, { armsP: clipArms(t), expr: PRE.smug, faceW: c.position.clone().sub(B).setY(0).normalize().add(V3(-0.6, -0.2, 0)).normalize() }); placeClip(spy);
    DS.update(t, [{ from: BG.clone().add(V3(0, 0.5, 0)), to: clip.position.clone(), t0: tEat + 0.2, h: 0.2, n: 20 }]);
  }, { type: 'twoshot', bed: 'room', marks: { bezos: spy.mark({ w: [0.05, 0.45] }) } });
  SND(tEat, 'whoosh', 'grocery bag'); SND(W('Whole', 81.5), 'paper_flutter', 'bag rustles'); SND(tEat + 0.5, 'crunch', 'munch', { gain: -6 }); SND(W('Foods.', 81.9), 'keyboard', 'scribbling', { gain: -6 });
  // One Medical: the doctor walks in ... it's Bezos
  const CS = RM.clinicSeat;
  add(tHealth, tAsk, rs, (t) => {
    roomsPre(t); const c = rs.camera;
    cam(rs, t, tHealth, tAsk, V3(40.5, 1.35, 0.4), V3(40.2, 1.3, -0.3), V3(39.9, 1.1, -2.7), V3(39.85, 1.1, -2.7), { roll: 4, fov: 46 });
    patient.sit(V3(CS.x, 0, CS.z), V3(CS.x, 0, 3), CS.y, c, { faceW: V3(0.6, 0, 1).normalize(), expr: E([[0, 'worried'], [W('One', 83.4) + 0.2, 'gasp']], t) });
    const k = ease(tHealth, tHealth + 0.7, t), B = V3(lerp(41.6, 40.45, k), 0, -2.15); doc.stand(B, V3(CS.x, 0, CS.z), c, { walk: k < 1 ? B.x / 0.16 : undefined, armsP: k < 1 ? undefined : clipArms(t), expr: E([[0, 'smug'], [W('One', 83.4), 'grin']], t), faceW: c.position.clone().sub(B).setY(0).normalize().add(V3(-0.8, 0, 0)).normalize() });
    if (k >= 1) placeClip(doc);
    DS.update(t, [{ from: headOf(patient), to: clip.position.clone(), t0: tHealth + 0.8, h: 0.2, n: 18, col: 0 }]);
  }, { type: 'twoshot', bed: 'room', marks: { patient: patient.mark({ w: [0.06, 0.4] }), bezos: doc.mark({ w: [0.06, 0.45] }) } });
  SND(tHealth, 'whoosh', 'clinic'); SND(tHealth + 0.1, 'knock', 'the doctor walks in', { gain: -4 }); SND(W('One', 83.4), 'ding', 'One Medical', { gain: -4 });
  // Alexa at midnight: the question goes in ... and Bezos pops up in a headset to answer
  add(tAsk, tNow, rs, (t) => {
    roomsPre(t); const c = rs.camera, ring = RM.alexaRing, on = t > W('Alexa,', 86.6) - 0.1;
    ring.material.color.setRGB(0.2, 0.8 * (on ? 1.8 + Math.sin(t * 12) * 0.6 : 0.5), on ? 2.2 : 0.6);
    cam(rs, t, tAsk, tNow, V3(29.0, 1.4, -0.5), V3(29.2, 1.35, -0.95), V3(30.45, 1.1, -3.0), V3(30.45, 1.12, -3.0), { roll0: -3, roll: 5, fov: 46 });
    asker.stand(V3(30.95, 0, -2.45), AX, c, { arms: ['down', 'phone'], faceW: AX.clone().sub(V3(30.95, 1.0, -2.45)).normalize(), expr: E([[0, 'flat'], [W('midnight,', 85.8), 'innocent'], [W('Alexa,', 86.6) + 0.3, 'gasp']], t) });
    const up = ease(W('Alexa,', 86.6) - 0.1, W('Alexa,', 86.6) + 0.25, t), B = V3(AX.x - 0.65, -1.1 + 1.1 * up, AX.z + 0.6);
    helpB.stand(B, V3(30.95, 0, -2.45), c, { gt: t, gest: [[tAsk, 'rest', 'rest'], [W('Alexa', 86.6) + 0.1, 'rest', 'present!'], [W('Alexa', 86.6) + 0.9, 'hips', 'thumbsUp!']], expr: PRE.grin, faceW: c.position.clone().sub(B).setY(0).normalize() });
  }, { type: 'twoshot', bed: 'room', marks: { asker: asker.mark({ w: [0.08, 0.5] }), bezos: { ...helpB.mark(), hero: false } } });
  SND(tAsk, 'whoosh_soft', 'kitchen at midnight'); SND(W('Alexa,', 86.6), 'ding', 'Alexa chime'); SND(W('Alexa,', 86.6) + 0.1, 'boing', 'Bezos pops up');
  // 600 million devices: blue Alexa rings pop on across the whole night town
  const DD = deviceDots(town.scene);
  add(tNow, tDoor, town, (t) => {
    townPre(t); DD.update(t, tSix - 0.3);
    cam(town, t, tNow, tDoor, V3(-30, 22, 46), V3(-12, 16, 38), V3(0, 0, 8), V3(4, 0, 6), { roll0: -6, roll: 8, fov: 48, kick: 0.02, kt: tSix });
  }, { bed: 'night' });
  SND(tNow, 'whoosh', 'over the town'); SND(tSix, 'pop', '600 million'); SND(tSix + 0.1, 'coins', 'devices'); flash(tSix, 0.35); NUM(tSix - 0.05, tDoor, '600,000,000', 'DEVICES', '#2fd0ff');

  // Ring: a visitor walks up — seen from the doorbell
  const BELL = TW.bell.getWorldPosition(V3());
  const ringCam = (t, t0, t1, fov = 92) => cam(town, t, t0, t1, BELL.clone().add(V3(0, -0.02, 0.12)), BELL.clone().add(V3(0, -0.02, 0.14)), V3(door.x + 0.4, 0.75, 5), V3(door.x + 0.2, 0.7, 5), { fov, kick: false, roll0: 0, roll: 0 });
  add(tDoor, tStill, town, (t) => {
    townPre(t); const c = town.camera; ringCam(t, tDoor, tStill);
    const k = clamp((t - tDoor) / 1.7), z = lerp(7.0, 1.25, k), vp = V3(door.x + 0.1, 0, z);
    vis.stand(vp, V3(door.x, 0, 0), c, { walk: k < 1 ? z / 0.16 : undefined, faceW: k < 1 ? V3(0, 0, -1) : V3(0.15, 0.1, 1).normalize(), arms: k >= 1 ? ['down', 'wave'] : 'down', expr: k < 1 ? PRE.calm : PRE.innocent });
  }, { bed: 'night', marks: { visitor: { ...vis.mark(), hero: false } } });
  SND(tDoor, 'whoosh', 'doorbell view'); SND(W('walks', 90.3), 'camera_beep', 'motion detected'); SND(W('Ring.', 91.9), 'knock', 'knock knock');

  // "Still not enough?" — throne punch-in
  add(tStill, tTwitch, office, (t) => {
    offPre(t, false); rain.update(-1); const c = office.camera;
    kg.position.copy(OFF.seat).setY(OFF.seat.y - 0.34); kg.rotation.set(0, -Math.PI / 2, 0); kg.updateMatrixWorld(true);
    cam(office, t, tStill, tTwitch, V3(0.55, 1.1, zc + 3.4), V3(0.25, 1.06, zc + 1.95), V3(0, 1.06, zc), V3(0, 1.08, zc), { roll: 6, kick: 0.02 });
    const p = sitOn(king, { x: 0.04, z: 0, seat: 0.46, arms: 'down', face: V3(1, 0, 0), expr: PRE.smug }); p.arms = gestureArms(king, p, [[tStill, 'hips', 'chin'], [W('enough', 93.2) - 0.1, 'hips', 'wag!']], t); king.pose(p, c); crown.wear(king, c, t);
  }, { type: 'talker', marks: { bezos: { get: () => king.headWorld(), R: king.R, hero: true, w: [0.15, 0.65] } }, dof: { cInf: 6, focus: 'bezos' } });
  SND(tStill, 'whoosh', 'punch in'); SND(W('enough?', 93.2), 'boing', 'not enough?'); speed(tStill, tStill + 0.35, 0.35);

  // Twitch: the gamer
  add(tTwitch, tMGM, rs, (t) => {
    roomsPre(t); const c = rs.camera;
    cam(rs, t, tTwitch, tMGM, V3(50.85, 1.45, 0.65), V3(50.5, 1.3, 0.1), V3(50, 0.95, -2.1), V3(50.0, 0.95, -2.1), { roll0: 5, roll: -8, fov: 46 });
    const s = gch.seat;
    gamer.sit(V3(50, 0, -1.25), V3(50, 0, -3), s, c, { armsP: [[V3(0.2, s + 0.3, -0.18), V3(0.42, s + 0.32, -0.13 + 0.01 * Math.sin(t * 30))], [V3(0.2, s + 0.3, 0.18), V3(0.42, s + 0.32, 0.13 + 0.01 * Math.sin(t * 27))]], face: V3(1, 0.05, 0), expr: PRE.grit });
  }, { type: 'twoshot', bed: 'room', marks: { gamer: { ...gamer.mark({ w: [0.05, 0.4] }), hero: false } } });
  SND(tTwitch, 'whoosh', 'gamer room'); SND(W('Twitch,', 94.4), 'pop', 'Twitch'); SND(W('watch', 96.0), 'keyboard', 'button mashing');

  // MGM: Bezos as 007
  add(tMGM, tReal, rs, (t) => {
    roomsPre(t); const c = rs.camera, B0 = V3(60.25, 0, -1.9);
    cam(rs, t, tMGM, tReal, V3(60.7, 0.95, 0.75), V3(60.45, 1.0, 0.15), V3(60.05, 1.15, -2.4), V3(60.1, 1.1, -2.3), { roll0: -6, roll: 10, kick: 0.02, kt: W('James', 98.6) });
    suit.stand(B0, c.position, c, { arms: t > W('James', 98.6) ? ['cross', 'point'] : 'cross', target: c.position.clone(), expr: PRE.smug });
  }, { type: 'talker', bed: 'room', marks: { bezos: suit.mark({ w: [0.12, 0.6] }) }, dof: { cInf: 6, focus: 'bezos' } });
  SND(tMGM, 'whoosh', 'cinema lobby'); SND(W('bought', 97.0), 'cash_register', 'bought MGM'); SND(W('James', 98.6), 'whoosh_soft', 'Bond'); SND(W('Bond.', 98.9), 'ding', 'Bond');

  // ============================================================== act 3: the real world (day again)
  const tRob = W('So', 101.1), tZoox = W('You', 103.9), tWheel = W('no', 106.3), tSat = W('And', 107.5), tBeam = W('so', 109.4), tGoog = W('Google', 111.8);
  const WX = LD.warehouse.X;
  const bot = new THREE.Group(); bot.add(box(0.7, 0.24, 0.7, flat(0xff9a1f, 0.45), 0, 0.12, 0, 0.03)); bot.add(box(0.5, 0.02, 0.02, new THREE.MeshBasicMaterial({ color: 0x4dff8a }), 0, 0.2, 0.36)); out.scene.add(bot);
  const botAt = (t) => { const u = clamp((t - tReal) / (tZoox - tReal)); return V3(WX + lerp(1.5, -4.5, Math.min(1, u * 1.6)), 0, lerp(-7, 3.2, Math.min(1, u * 1.6))); };
  const ride = (t, c, arms) => { const p = botAt(t), q = botAt(t + 0.05); bot.position.copy(p); bot.rotation.y = yaw(p, q.distanceTo(p) > 1e-4 ? q : p.clone().add(V3(-1, 0, 1)));
    lb.stand(p.clone().setY(0.24), q.distanceTo(p) > 1e-4 ? q : p.clone().add(V3(-1, 0, 1)), c, { gt: t, gest: arms, expr: PRE.grin, bob: 0.02 * Math.sin(t * 20), faceW: c.position.clone().sub(p).setY(0).normalize() }); };
  add(tReal, tRob, out, (t) => {
    outPre(t); const c = out.camera, p = botAt(t);
    cam(out, t, tReal, tRob, V3(WX - 5.5, 0.6, 7.5), V3(WX - 4.0, 0.7, 6.0), V3(WX + 0.5, 0.7, -4), p.clone().add(V3(0, 0.9, 0)), { roll0: -5, roll: 6, fov: 46 });
    ride(t, c, [[tReal, 'hips', 'present'], [tReal + 0.8, 'hips', 'thumbsUp!']]);
  }, { bed: 'road', marks: { bezos: lb.mark({ w: [0.04, 0.4] }) } });
  SND(tReal, 'whoosh', 'warehouse floor'); speed(tReal, tReal + 0.4, 0.25);
  add(tRob, tZoox, out, (t) => {
    outPre(t); LD.robotSign.scale.setScalar(Math.max(0.001, pop(t, W('million', 102.0))));
    cam(out, t, tRob, tZoox, V3(WX - 2.5, 2.2, 7.5), V3(WX, 13, 16), V3(WX - 3.5, 0.8, 1.5), V3(WX, 2.5, -16), { roll0: 4, roll: -4, fov: 44, kick: 0.02, kt: W('million', 102.0) });
    ride(t, out.camera, [[tRob, 'hips', 'present'], [W('million', 102.0), 'present!', 'present!']]);
  }, { bed: 'road' });
  SND(tRob, 'whoosh', 'crane up'); SND(W('million', 102.0), 'pop', 'million robots'); SND(W('robots', 102.3), 'coins', 'robots', { gain: -3 }); flash(W('million', 102.0), 0.3);
  const ZX = LD.zoox.X;
  add(tZoox, tWheel - 0.1, out, (t) => {
    outPre(t); const cx = ZX + LD.zoox.car.position.x, c = out.camera;
    cam(out, t, tZoox, tWheel - 0.1, V3(cx + 3.8, 1.6, 9.0), V3(cx + 2.4, 1.5, 7.6), V3(cx, 1.4, 1.6), V3(cx, 1.4, 1.6), { roll0: 4, roll: -6, fov: 46 });
    lb.stand(V3(cx - 0.75, 1.3, 1.6), V3(cx + 3, 1.3, 1.6), c, { gt: t, gest: [[tZoox, 'hips', 'present'], [tZoox + 0.9, 'present!', 'present']], expr: PRE.grin, lean: -0.1, bob: 0.015 * Math.sin(t * 14), faceW: c.position.clone().sub(V3(cx, 0, 1.6)).setY(0).normalize() });
  }, { bed: 'road' });
  SND(tZoox, 'whoosh', 'Zoox'); SND(tZoox + 0.1, 'engine_pass', 'robotaxi', { gain: -6 });
  add(tWheel - 0.1, tSat, out, (t) => {
    outPre(t); const cx = ZX + LD.zoox.car.position.x, c = out.camera;
    cam(out, t, tWheel - 0.1, tSat, V3(cx + 1.2, 1.9, 6.6), V3(cx + 0.8, 1.8, 5.6), V3(cx - 0.3, 1.5, 1.6), V3(cx - 0.3, 1.55, 1.6), { roll: 5, kick: 0.02 });
    lb.stand(V3(cx - 0.75, 1.3, 1.6), V3(cx + 3, 1.3, 1.6), c, { gt: t, gest: [[tWheel - 0.1, 'present', 'present'], [tWheel, 'stop!', 'stop!'], [tWheel + 0.6, 'shrug', 'shrug']], expr: E([[0, 'grin'], [tWheel, 'gasp'], [tWheel + 0.5, 'grin']], t), faceW: c.position.clone().sub(V3(cx, 0, 1.6)).setY(0).normalize() });
  }, { bed: 'road' });
  SND(tWheel, 'boing', 'no steering wheel'); NUM(tWheel - 0.05, tSat, '0 DRIVERS', '', '#ff5a4f');

  // space: satellites beam the internet down
  const sp = makeStage({ mood: withLook('night', 'outdoor') }), SPC = space(sp.scene);
  const ranger = actor(sp, { ...CAST.characters.bezos, acc: ['ranger'] });
  add(tSat, tBeam, sp, (t) => {
    SPC.update(t); ranger.hide();
    cam(sp, t, tSat, tBeam, V3(2, 6, 14), V3(0.5, 3.5, 8.5), V3(0, -1, -4), V3(0, 0.2, -3.5), { roll0: -6, roll: 8, fov: 46 });
  }, { bed: 'none' });
  SND(tSat, 'whoosh', 'to orbit'); SND(W('satellites,', 108.7), 'whoosh_soft', 'satellites');
  add(tBeam, tGoog, sp, (t) => {
    SPC.update(t); const c = sp.camera, B = V3(0, 0.6 + 0.08 * Math.sin(t * 2), -2.6);
    cam(sp, t, tBeam, tGoog, V3(1.6, 1.6, 1.4), V3(0.9, 1.45, 0.4), V3(0, 1.4, -2.6), V3(0, 1.45, -2.6), { roll0: 6, roll: -10 });
    ranger.stand(B, c.position, c, { gt: t, gest: [[tBeam, 'rest', 'present'], [W('beam', 109.9), 'pointUp!', 'present'], [W('space', 111.0), 'hips', 'thumbsUp!']], expr: PRE.grin });
  }, { type: 'twoshot', bed: 'none', marks: { bezos: ranger.mark({ w: [0.1, 0.55] }) } });
  SND(W('beam', 109.9), 'ding', 'beam'); SND(W('space.', 111.0), 'whoosh_soft', 'space');

  // the four screens: GOOGLE / OPENAI / META ... AMAZON — each rival boss stands smug at their own screen
  const RIV = [actor(rs, CAST.characters.google), actor(rs, CAST.characters.openai), actor(rs, plain('google', { shirt: 0x0866ff, style: 'buzz', hair: '#3a2a1a', outfit: 'tee' }))];
  let t2iv = 0; const t2i = () => t2iv;
  const tOAI = W('OpenAI', 113.4), tMeta = W('Meta', 115.1), tAmz = W('But', 116.9), tRiver = W("That's", 119.2);
  const SX = [77.3, 79.1, 80.9, 82.7];
  add(tGoog, tAmz, rs, (t) => {
    roomsPre(t); const i = t < tOAI ? 0 : t < tMeta ? 1 : 2; t2iv = i; const whip = (a) => ease(a - 0.1, a + 0.1, t);
    const x = lerp(lerp(SX[0], SX[1], whip(tOAI)), SX[2], whip(tMeta));
    SW.set(t, SX.map((_, j) => j === i)); SW.scr.forEach((p, j) => p.scale.setScalar(j === i ? 1 + 0.08 * Math.max(0, Math.sin(clamp((t - [tGoog, tOAI, tMeta][i]) / 0.25) * Math.PI)) : 1));
    aimCam(rs.camera, V3(x - 0.2, 1.45, -0.2 - (t - tGoog) * 0.12), V3(x, 1.55, -4.36), 4 * Math.sin((t - tGoog) * 1.3), 40, kickAt(t, tGoog) + kickAt(t, tOAI) + kickAt(t, tMeta));
    rs.frame(); rs.follow(x, 0, -3);
    RIV.forEach((A, j) => { const P = V3(SX[j] + 0.3, 0, -3.95), ti = [tGoog, tOAI, tMeta][j], on = t > ti + 0.1; A.stand(P, rs.camera.position, rs.camera, { arms: on ? ['cross', 'point'] : 'cross', target: SW.scr[j].getWorldPosition(V3()).add(V3(0, 0.3, 0)), expr: j === i ? PRE.smug : PRE.flat, faceW: rs.camera.position.clone().sub(P).setY(0).normalize(), bob: j === i ? 0.03 * Math.max(0, Math.sin(clamp((t - ti) / 0.3) * Math.PI)) : 0 }); });
  }, { bed: 'room', marks: { rival: { get: () => RIV[t2i()].ch.headWorld(), R: 0.2, hero: false } } });
  SND(tGoog, 'whoosh', 'screens'); SND(tGoog + 0.05, 'pop', 'GOOGLE'); SND(tOAI, 'pop', 'OPENAI'); SND(tMeta, 'pop', 'META');
  add(tAmz, tRiver, rs, (t) => {
    roomsPre(t); const c = rs.camera, on = t > W('Amazon', 117.0) - 0.05;
    SW.set(t, [false, false, false, on]); SW.glow.intensity = on ? 8 : 0; SW.scr[3].scale.setScalar(1 + 0.1 * Math.max(0, Math.sin(clamp((t - tAmz - 0.1) / 0.3) * Math.PI)));
    cam(rs, t, tAmz, tRiver, V3(81.5, 1.3, 1.2), V3(81.8, 1.3, 0.3), V3(81.8, 1.3, -3.6), V3(81.85, 1.32, -3.6), { roll: -5, kick: 0.02, kt: W('Amazon', 117.0) });
    suit.stand(V3(81.5, 0, -3.0), c.position, c, { arms: t > W('buy', 118.2) ? ['down', 'point'] : 'hips', target: SW.scr[3].position, expr: PRE.smug });
    RIV.forEach((A, j) => { const P = V3(80.15 + j * 0.42, 0, -2.6 - j * 0.25); A.stand(P, SW.scr[3].getWorldPosition(V3()), c, { arms: on ? 'neck' : 'cross', expr: on ? PRE.gasp : PRE.smug, faceW: V3(0.7, 0, 0.7).normalize() }); });
  }, { type: 'twoshot', bed: 'room', marks: { bezos: suit.mark({ w: [0.08, 0.45] }) } });
  SND(tAmz, 'ding', 'AMAZON lights up'); SND(W('buy', 118.2), 'cash_register', "what you'll buy next"); flash(W('Amazon', 117.0), 0.4);

  // the river
  const surfBox = parcel({ w: 0.9, h: 0.5, d: 0.6, label: ['amazon'] }); out.scene.add(surfBox); surfBox.position.set(0, -20, 0);
  const RV = LD.river, tFlow = W('It', 122.7), tWon = W('Now', 126.0), tOh = W('Oh', 127.5), tRing = W('Ring', 129.8);
  add(tRiver, tFlow, out, (t) => {
    outPre(t);
    cam(out, t, tRiver, tFlow, V3(432, 30, 34), V3(452, 24, 26), V3(460, 0, -8), V3(478, 0, -6), { roll0: -4, roll: 6, fov: 46 });
  }, { bed: 'day' });
  SND(tRiver, 'whoosh', 'the river'); SND(W('river', 121.5), 'whoosh_soft', 'biggest river');
  add(tFlow, tWon, out, (t) => {
    outPre(t); const u = lerp(0.42, 0.58, clamp((t - tFlow) / (tWon - tFlow))), S = RV.path(u + 0.03), S2 = RV.path(u + 0.031), c = out.camera;
    surfBox.position.copy(S).setY(0.05 + 0.05 * Math.sin(t * 5)); surfBox.rotation.set(0.06 * Math.sin(t * 4), yaw(S, S2), 0.05 * Math.sin(t * 3));
    aimCam(c, S.clone().add(V3(-2.6, 1.7, 2.4)), S.clone().add(V3(0.3, 0.8, -0.2)), 3 * Math.sin((t - tFlow) * 1.5), 46, kickAt(t, tFlow));
    out.frame(); out.follow(S.x, 0, S.z);
    lb.stand(S.clone().setY(surfBox.position.y + 0.5), S2, c, { armsP: [[V3(0.02, 0.62, -0.2), V3(0.1, 0.95, -0.55)], [V3(0.02, 0.62, 0.2), V3(-0.05, 0.75, 0.55)]], lean: 0.08, expr: PRE.grin, faceW: c.position.clone().sub(S).setY(0).normalize(), bob: 0.02 * Math.sin(t * 6) });
  }, { bed: 'day', marks: { bezos: lb.mark({ w: [0.06, 0.45] }) } });
  SND(tFlow, 'whoosh', 'along the river'); SND(tFlow + 0.2, 'whoosh_soft', 'surfing'); SND(W('flows', 124.6), 'paper_flutter', 'parcels flow');

  // "Now you have won." — the throne, cash rain. The video ends here (the Ring "package" twist was cut on the user's ask).
  const END = tOh + 0.85;
  add(tWon, END, office, (t) => {
    offPre(t, false); const c = office.camera; rain.update(t - tWon + 0.6);
    kg.position.copy(OFF.seat).setY(OFF.seat.y - 0.34); kg.rotation.set(0, -Math.PI / 2, 0); kg.updateMatrixWorld(true);
    cam(office, t, tWon, END, V3(-0.7, 0.65, zc + 2.7), V3(-0.35, 0.8, zc + 1.95), V3(0, 1.0, zc), V3(0, 1.05, zc), { roll0: -5, roll: 7, kick: 0.02 });
    const p = sitOn(king, { x: 0.04, z: 0, seat: 0.46, arms: 'down', face: V3(1, 0, 0), expr: PRE.starry }); p.arms = gestureArms(king, p, [[tWon, 'present', 'present'], [W('won', 126.7) - 0.1, 'fistPump!', 'fistPump!']], t); king.pose(p, c); crown.wear(king, c, t);
  }, { type: 'talker', marks: { bezos: { get: () => king.headWorld(), R: king.R, hero: true, w: [0.15, 0.65] } } });
  SND(tWon, 'cash_burst', 'you have won'); SND(W('won.', 126.7), 'cash_register', 'won'); speed(tWon, tWon + 0.4, 0.35);


  // -------------------------------------------------------------- 2D overlay: flashes, speed lines, power-cut alarm, Ring HUD
  function hud(ctx, t, label, col) {
    const Wd = ctx.canvas.width, Hd = ctx.canvas.height; ctx.save();
    const g = ctx.createRadialGradient(Wd / 2, Hd / 2, Hd * 0.32, Wd / 2, Hd / 2, Hd * 0.62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.85)'); ctx.fillStyle = g; ctx.fillRect(0, 0, Wd, Hd);
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, Wd, Hd * 0.1);
    ctx.fillStyle = Math.floor(t * 2) % 2 ? '#ff3b30' : '#8a1a14'; ctx.beginPath(); ctx.arc(Wd * 0.08, Hd * 0.05, Wd * 0.018, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = `800 ${Math.round(Wd * 0.042)}px Cap, sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('LIVE · FRONT DOOR', Wd * 0.12, Hd * 0.05);
    ctx.textAlign = 'right'; ctx.fillText('ring', Wd * 0.94, Hd * 0.05);
    if (label) { const k = clamp((t - label[1]) / 0.2); ctx.globalAlpha = k; ctx.fillStyle = col; const bw = Wd * 0.84, bh = Hd * 0.06, y = Hd * 0.14; ctx.beginPath(); ctx.roundRect((Wd - bw) / 2, y, bw, bh, bh * 0.3); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.font = `800 ${Math.round(Wd * 0.05)}px Cap, sans-serif`; ctx.fillText(label[0], Wd / 2, y + bh / 2); }
    ctx.restore();
  }
  function speedLines(ctx, t, alpha) {
    const Wd = ctx.canvas.width, Hd = ctx.canvas.height, r = rng(1 + Math.floor(t * 30)), cx = Wd / 2, cy = Hd * 0.45, R = Math.hypot(Wd, Hd) * 0.6;
    ctx.save(); ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    for (let i = 0; i < 46; i++) { const a = r() * 6.283, w = 0.006 + r() * 0.012, r0 = R * (0.55 + r() * 0.25);
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a - w) * R * 1.2, cy + Math.sin(a - w) * R * 1.2); ctx.lineTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a + w) * R * 1.2, cy + Math.sin(a + w) * R * 1.2); ctx.fill(); }
    ctx.restore();
  }
  function bigNum(ctx, t, [t0, t1, text, sub, fill]) {
    const Wd = ctx.canvas.width, Hd = ctx.canvas.height, k = pop(t, t0, 0.28), out = 1 - clamp((t - (t1 - 0.12)) / 0.12); if (k <= 0 || out <= 0) return;
    const size = Math.min(Wd * 0.2, (Wd * 0.88) / (text.length * 0.62)), wob = Math.sin((t - t0) * 9) * 0.015 * Math.max(0, 1 - (t - t0));
    ctx.save(); ctx.globalAlpha = out; ctx.translate(Wd / 2, Hd * 0.16); ctx.rotate(-0.05 + wob); ctx.scale(k, k);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.font = `900 ${Math.round(size)}px Cap, sans-serif`; ctx.lineWidth = size * 0.18; ctx.strokeStyle = '#16161a'; ctx.strokeText(text, 0, 0);
    ctx.fillStyle = fill; ctx.fillText(text, 0, 0); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillText(text, 0, -size * 0.04);
    ctx.fillStyle = fill; ctx.fillText(text, 0, 0);
    if (sub) { const ss = Math.min(size * 0.34, Wd * 0.075); ctx.font = `900 ${Math.round(ss)}px Cap, sans-serif`; ctx.lineWidth = ss * 0.22; ctx.strokeText(sub, 0, size * 0.72); ctx.fillStyle = '#ffffff'; ctx.fillText(sub, 0, size * 0.72); }
    ctx.restore();
  }
  function overlay(ctx, t) {
    const Wd = ctx.canvas.width, Hd = ctx.canvas.height;
    for (const n of nums) if (t >= n[0] && t < n[1]) bigNum(ctx, t, n);
    for (const [a, b, al] of lines) if (t >= a && t < b) speedLines(ctx, t, al * (1 - (t - a) / (b - a)));
    if (t >= tWall && t < tNuc) { const p = 0.5 + 0.5 * Math.sin(t * 9); ctx.save(); ctx.fillStyle = `rgba(255,20,20,${0.16 * p})`; ctx.fillRect(0, 0, Wd, Hd); ctx.restore(); }
    if (t >= tDoor && t < tStill) hud(ctx, t, t > W('walks', 90.3) ? ['MOTION DETECTED', W('walks', 90.3)] : null, '#1f6fd6');
    if (t >= tRing && t < END) hud(ctx, t, t > W('watched', 130.4) - 0.2 ? ['PACKAGE DELIVERED ✓', W('watched', 130.4) - 0.2] : null, '#2f9e4a');
    for (const [a, al] of flashes) if (t >= a && t < a + 0.12) { ctx.save(); ctx.fillStyle = `rgba(255,255,255,${al * (1 - (t - a) / 0.12)})`; ctx.fillRect(0, 0, Wd, Hd); ctx.restore(); }
  }
  const fast = [[tA, tA + 0.6], [tProj, tMon], [tStill, tStill + 0.4], [tReal, tRob + 0.6], [tWon, tWon + 0.5]];
  return { officeReset: () => { cheq.visible = false; }, shots, sound, overlay, fast, stops: [tWall, tStill, tAmz], end: END, tWon, tCut: tOh };
}
