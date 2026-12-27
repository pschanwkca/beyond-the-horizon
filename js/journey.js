// Beyond the Horizon · 無縫: one flight from between the planets down to a boot print, and back. While you are still coming in, the ground you are heading
// for is made ready out of sight; where the air (or the last fifty kilometres) begins, both pictures are drawn from the same eye behind the same ship and one
// melts into the other. Nothing to press, nothing black. Going up is the same thing the other way round.
import * as THREE from 'three';
import { crossfade } from './post.js';
import { input, endFrame } from './input.js';
import { HAND, placeFrame, toGround, toSpace, latLon } from './cruise.js';
import { clamp, smooth } from './util.js';

const MELT = 1.3, NEAR = 0.38;        // seconds; how far (radians) round a world one measured place still counts as "there"
// hooks: { q(), sol(): options for startSol, world(): options for startWorld, mode('sol'|'world') }
export function createJourney({ renderer, hooks }) {
  const X = crossfade(renderer), V = () => new THREE.Vector3(), a1 = V(), a2 = V(); let sol = null, world = null, getting = null, melt = null, WM = null, SM = null, cool = 0, solComing = false, epoch = 0;
  const wm = async () => WM || (WM = await import('./world/world.js')), sm = async () => SM || (SM = await import('./sol.js'));
  const dropWorld = () => { epoch++; getting = null; if (world && !world.live) { world.stop(); world = null; } };
  const dirOf = (F) => a2.set(0, 1, 0).applyQuaternion(F);

  // ---------------- on the way in ----------------
  function space(S, dt) {
    if (S !== sol || melt || !WM) return; const st = S.st, A = st.anchor, hand = HAND[A.id]; cool -= dt; st.open = false; if (!hand || st.mode !== 'fly') { if (getting || world) dropWorld(); return; }
    const r = st.rel.length(), alt = r - A.R; if (alt > A.R * 3) { if (getting || world) dropWorld(); return; }
    if (alt < A.R * 1.8 && !st.shift) {
      // where this course meets the ground; or, low down, what is underneath
      a1.set(0, 0, -1).applyQuaternion(st.q); const b = st.rel.dot(a1), D = b * b - (r * r - A.R * A.R); let aim = null; if (b < 0 && D > 0) aim = st.rel.clone().addScaledVector(a1, -b - Math.sqrt(D)).normalize(); else if (alt < A.R * 0.3) aim = st.rel.clone().normalize();
      if (aim && cool <= 0) { const have = getting || (world && world.job); if (!have) fetchGround(S, A, aim); else { a2.copy(have.dir).applyQuaternion(A.q); const off = Math.acos(clamp(a2.dot(aim), -1, 1)); if (have.body !== A.id || off > (have.site ? NEAR + 0.08 : 0.42)) { dropWorld(); fetchGround(S, A, aim); } } }
    }
    st.open = !!(world && world.job && world.job.body === A.id && !world.live);
    if (st.open && alt <= hand) down(S, A);
  }
  async function fetchGround(S, A, aim) {
    cool = 1.2; const me = ++epoch, sites = Object.entries(WM ? WM.SITES : {}).filter(([, s]) => s.body === A.id && !s.hidden && !s.swim); let site = null, best = NEAR;
    for (const [id, s] of sites) { const d = Math.acos(clamp(dirOf(placeFrame(A.q, s.lat, s.lon)).dot(aim), -1, 1)); if (d < best) { best = d; site = id; } }
    const [lat, lon] = site ? [WM.SITES[site].lat, WM.SITES[site].lon] : latLon(aim, A.q), dir = dirOf(placeFrame(A.q, lat, lon)).clone().applyQuaternion(A.q.clone().invert()), job = { body: A.id, site, lat, lon, dir }; getting = job; S.st.rate = 1;
    try {
      const m = await wm(), w = await m.startWorld({ renderer, q: hooks.q(), seam: J, spot: site ? { site } : { body: A.id, lat, lon }, day: S.st.day, ...hooks.world() }); w.job = job; if (me !== epoch) { w.stop(); return; }
      await w.warm(X); if (me !== epoch) { w.stop(); return; } world = w; getting = null;
    } catch (e) { console.error(e); if (me === epoch) { getting = null; cool = 6; } }
  }
  const frameOf = (A) => placeFrame(A.q, world.S.lat, world.S.lon);
  function down(S, A) {
    const F = frameOf(A), g = toGround(F, S.st.rel, S.st.q, A.R), c = toGround(F, S.st.rel, S.pose().camQ, A.R); if (g.away > 0.55) { dropWorld(); return; }
    world.ship.enter({ ...S.pose(), pos: g.pos, q: g.q, camQ: c.q, v: S.st.v * 1000 }); world.ship.s.ext = S.held; world.ship.s.ready = true; S.hold(); S.leave(); world.show(); hooks.mode('world'); start('down', A);
  }
  // ---------------- on the way out ----------------
  function ground(w, dt) {
    if (melt || !w.ship) return; if (w !== world) { world = w; w.job = { body: w.S.body, site: w.id, lat: w.S.lat, lon: w.S.lon, dir: V() }; } const s = w.ship.s; if (!s.on) { return; }
    const top = HAND[w.S.body] * 1000, y = s.pos.y; s.ready = !!(sol && sol.asleep !== 'loading'); if (!sol && !solComing && s.phase === 'fly' && w.st.vel.y > 0 && y > top * 0.02) fetchSky(w);
    if (sol && sol.asleep === true && w.st.vel.y > 0 && y > top * 0.05) sol.wake(w.S.body);
    if (sol && s.phase === 'fly' && y > top * 1.22 && w.st.vel.y > 0) up(w);
  }
  async function fetchSky(w) { solComing = true; try { const m = await sm(), s = await m.startSol({ renderer, ...hooks.sol(), seam: J, quiet: true, day: w.day, at: w.S.body }); if (!world || !world.live) { s.stop(); return; } await s.warm(X); sol = s; } catch (e) { console.error(e); } finally { solComing = false; } }
  function mirror() { const w = world, A = sol.by[w.S.body], F = frameOf(A), p = w.ship.pose(); sol.mirror({ ...toSpace(F, p.pos, p.q, A.R), camQ: toSpace(F, p.pos, p.camQ, A.R).q, v: p.v / 1000, sx: p.sx, sy: p.sy, boost: p.boost, fov: p.fov, anchor: A }); }
  function up(w) { sol.setDay(w.day); w.job.dir.copy(dirOf(frameOf(sol.by[w.S.body]))).applyQuaternion(sol.by[w.S.body].q.clone().invert()); mirror(); sol.arrive(); hooks.mode('sol'); w.box(); start('up', sol.by[w.S.body]); }

  // ---------------- both at once ----------------
  function start(way) { melt = { way, t: 0, last: performance.now() }; requestAnimationFrame(loop); }
  function loop(now) {
    if (!melt || !world || !sol) return; const dt = clamp((now - melt.last) / 1000, 1e-3, 0.05); melt.last = now; melt.t += dt; const m = melt, k = smooth(0, 1, m.t / MELT); world.tick(dt); endFrame(); mirror();
    const te = renderer.toneMappingExposure, pr = world.ratio; renderer.toneMappingExposure = 1; X.keep(); sol.draw(pr); renderer.toneMappingExposure = te; X.over(m.way === 'down' ? 1 - k : k); world.draw(pr);
    if (k < 1) { requestAnimationFrame(loop); return; } melt = null; X.done();
    if (m.way === 'down') { sol.sleep(); world.go(); } else { world.rest(); sol.resume(); }
  }
  const J = { opts: hooks, space, ground, get melting() { return !!melt; }, get state() { return { sol, world, getting, melt }; }, held: () => ({ x: input.move.x, y: -input.move.y, b: input.held.has('dodge') || input.held.has('jump') }),
    setSol(s) { sol = s; wm().then(() => sol === s && s.places && s.places(WM)); }, setWorld(w) { world = w; },
    // one of the two is leaving for somewhere that is not the other: nothing stays behind
    clear() { epoch++; getting = null; melt = null; X.done(); const w = world, s = sol; world = sol = null; if (w) w.stop(); if (s) s.stop(); } };
  return J;
}
