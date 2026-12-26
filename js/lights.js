// Beyond the Horizon · a scene may hold thirty lamps, but every pixel of every wall would have to ask all thirty. Here the lamps stay where they are
// and keep flickering, unseen by the renderer; a handful of real lights walk about and stand in for whichever matter most to what is on screen.
import * as THREE from 'three';

export function poolLights(scene, { points = 5, spots = 2 } = {}) {
  const src = [], slots = [], w = new THREE.Vector3(), f = new THREE.Vector3(), q = new THREE.Vector3();
  const take = (o) => { if (!(o.isPointLight || o.isSpotLight) || o.userData.keep || o.userData.slot || o.castShadow || src.some((s) => s.o === o)) return; o.layers.mask = 0; src.push({ o, p: new THREE.Vector3(), s: 0, spot: !!o.isSpotLight }); };
  const scan = () => scene.traverse(take); scan();
  for (let i = 0; i < points + spots; i++) { const spot = i >= points, l = spot ? new THREE.SpotLight(0xffffff, 0, 10, 0.5, 0.6, 2) : new THREE.PointLight(0xffffff, 0, 10, 2); l.userData.slot = true; scene.add(l); if (spot) scene.add(l.target); slots.push({ l, spot, from: null, k: 0 }); }
  const lit = (o) => { for (let a = o; a; a = a.parent) if (!a.visible) return false; return true; };
  function update(focus, cam, dt) {
    cam.getWorldDirection(f);
    for (const s of src) { const o = s.o; if (o.intensity <= 0.001 || !lit(o)) { s.s = 0; continue; }
      s.p.setFromMatrixPosition(o.matrixWorld); const R = o.distance || 60, d = Math.min(s.p.distanceTo(focus), s.p.distanceTo(q.copy(cam.position).addScaledVector(f, 5))), a = w.copy(s.p).sub(cam.position), ahead = a.dot(f) / Math.max(a.length(), 1e-3);
      const c = o.color, L = o.intensity * (c.r * 0.3 + c.g * 0.5 + c.b * 0.2); s.s = d > R * 1.9 + 14 ? 0 : L / (d * d + 6) * (ahead > -0.1 || d < R * 0.7 ? 1 : 0.15) * (s.spot ? 0.5 : 1); }
    for (const kind of [false, true]) {
      const mine = slots.filter((x) => x.spot === kind), held = new Set(mine.map((x) => x.from)); const best = src.filter((s) => s.spot === kind && s.s > 0.0004).sort((a, b) => b.s * (held.has(b) ? 1.4 : 1) - a.s * (held.has(a) ? 1.4 : 1)).slice(0, mine.length), want = new Set(best);
      for (const x of mine) { if (x.from && !want.has(x.from)) { x.k -= dt * 5; if (x.k <= 0) { x.from = null; x.k = 0; } } }
      const free = best.filter((s) => !mine.some((x) => x.from === s)); for (const x of mine) if (!x.from && free.length) x.from = free.shift();
      for (const x of mine) { const s = x.from, l = x.l; if (!s) { l.intensity = 0; continue; } if (want.has(s)) x.k = Math.min(1, x.k + dt * 5); const o = s.o; l.color.copy(o.color); l.intensity = o.intensity * x.k; l.distance = o.distance; l.decay = o.decay; l.position.copy(s.p); if (l.parent !== scene) scene.add(l); if (kind) { l.angle = o.angle; l.penumbra = o.penumbra; l.target.position.setFromMatrixPosition(o.target.matrixWorld); } }
    }
  }
  return { update, scan, src, slots };
}
