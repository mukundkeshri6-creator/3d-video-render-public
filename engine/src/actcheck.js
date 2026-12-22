// Acting check: how much do the characters really DO? (the geometry check cannot see a statue.)
//   node film.mjs eval <project> "import('/_engine/src/actcheck.js').then(m=>m.actcheck())"
// For every shot, at 15 samples a second, it reads each on-screen character's hands, head and feet from the posed rig:
//   idle   share of the shot where NO on-screen character moves (hands under 0.06 m/s relative to the body, root under
//          0.06 m/s; breathing and idle sway stay below that)
//   run    the longest unbroken idle stretch, in seconds
//   snap   turns of more than 35 degrees, or hands that jump more than 0.35 m, inside one 1/30 s frame (a pop, not a move)
//   reach  how many characters in the shot are on screen
import { THREE } from './core.js';
export function actcheck(o = {}) {
  const V = (m) => m.getWorldPosition(new THREE.Vector3()), D = 1 / 15, F = 1 / 30, out = [];
  const charsOf = (scene) => { const a = []; scene.traverse((x) => { if (typeof x.pose === 'function' && x.headWorld) a.push(x); }); return a; };
  const handsOf = (c) => c._hands || (c._hands = c.children.filter((x) => x.userData.fingers));
  const snap = (c) => { const h = c.headWorld(), hands = handsOf(c).map(V), q = c.getWorldQuaternion(new THREE.Quaternion()); const f = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    return { h, hands, rel: hands.map((v) => v.clone().sub(h)), yaw: Math.atan2(f.z, f.x) }; };
  const seen = (h, cam) => { const p = h.clone().project(cam); return p.z < 1 && p.z > -1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05; };
  const at = (s, t, cs) => { s.update(t, t - s.start); s.stage.scene.updateMatrixWorld(true); s.stage.camera.updateMatrixWorld(true); return cs.map(snap); };
  window.__shots.forEach((s, i) => {
    const cs = charsOf(s.stage.scene); let idle = 0, n = 0, run = 0, best = 0, most = 0, snaps = [], handTravel = 0;
    for (let t = s.start + F; t < s.end - D; t += D) {
      const a = at(s, t, cs), vis = a.map((x) => seen(x.h, s.stage.camera)), b = at(s, t + F, cs);
      const on = cs.map((_, k) => k).filter((k) => vis[k]); if (!on.length) continue;
      most = Math.max(most, on.length); n++; let busy = false;
      for (const k of on) {
        const hs = Math.max(0, ...a[k].rel.map((v, j) => v.distanceTo(b[k].rel[j]))) / F, rs = a[k].h.distanceTo(b[k].h) / F;
        handTravel += hs * D; if (hs > 0.06 || rs > 0.06) busy = true;
        let dy = Math.abs(a[k].yaw - b[k].yaw) % (2 * Math.PI); if (dy > Math.PI) dy = 2 * Math.PI - dy;
        if (dy > 0.61 || hs * F > 0.35) snaps.push(+t.toFixed(2));
      }
      if (busy) run = 0; else { idle++; run += D; best = Math.max(best, run); }
    }
    out.push({ shot: i + 1, t: +s.start.toFixed(1), dur: +(s.end - s.start).toFixed(1), chars: most, idle: n ? Math.round(100 * idle / n) : null, run: +best.toFixed(1), snaps });
  });
  const acted = out.filter((x) => x.chars), dur = acted.reduce((a, x) => a + x.dur, 0);
  const tot = acted.reduce((a, x) => a + x.dur * x.idle / 100, 0);
  return out.map((x) => `shot ${String(x.shot).padStart(2)}  ${String(x.t).padStart(5)}s +${x.dur}s  chars ${x.chars}  idle ${x.idle === null ? '  -' : String(x.idle).padStart(3) + '%'}  longest still ${x.run}s${x.snaps.length ? '  SNAP at ' + x.snaps.slice(0, 4).join(', ') : ''}`).join('\n')
    + `\nTOTAL: no character is doing anything for ${tot.toFixed(1)} s of ${dur.toFixed(1)} s with characters on screen (${Math.round(100 * tot / dur)}%)`;
}
