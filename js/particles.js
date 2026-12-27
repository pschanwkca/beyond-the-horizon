// Beyond the Horizon · fire that flies: burning gas, sparks and broken stone, simulated and drawn by three.quarks. One set for a whole scene and one draw for each
// kind, however many meteors are in the air; whoever burns asks for a few more particles where it is now and says how the air carries them away.
// Gas is soot and heat, not neon: white only where it is hottest, orange for a moment, then a red that goes out.
import * as THREE from 'three';
import { BatchedRenderer, ParticleSystem, RenderMode, PointEmitter, ConstantValue, IntervalValue, ConstantColor, RandomQuatGenerator, ColorOverLife, SizeOverLife, SpeedOverLife, RotationOverLife, ApplyForce, Gradient, PiecewiseBezier, Bezier, Vector3, Vector4 } from './lib/quarks.js';
import { rockGeo, rockAlbedo } from './rock.js';

const R = Math.random, zero = new ConstantValue(0), between = (a, b) => new IntervalValue(a, b), curve = (...k) => new PiecewiseBezier([[new Bezier(...k), 0]]), I = new THREE.Matrix4(), NONE = new THREE.Vector3();
// [r, g, b, where in its life]: above 1 it is brighter than white paper and glows in the lens
const ramp = (c, a) => new ColorOverLife(new Gradient(c.map(([r, g, b, t]) => [new Vector3(r, g, b), t]), a));
let flameT = null; const flame = () => flameT || ((flameT = new THREE.TextureLoader().load(new URL('../tex/fx/flame.webp', import.meta.url).href)), flameT);
let dotT = null; const dot = () => { if (dotT) return dotT; const S = 32, d = new Uint8Array(S * S * 4); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const r = Math.hypot(x - 15.5, y - 15.5) / 15.5, k = Math.max(0, 1 - r) ** 1.6 * 255; d.set([k, k, k, 255], (y * S + x) * 4); } dotT = new THREE.DataTexture(d, S, S); dotT.magFilter = dotT.minFilter = THREE.LinearFilter; dotT.needsUpdate = true; return dotT; };
const light = (map) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });

// home: what the particles live in (a scene, or a group that is carried along with something). stone: also thrown, tumbling pieces of rock; threads: also air on fire
export function createBurning(home, { stone = false, threads = false, gravity = 0 } = {}) {
  const batch = new BatchedRenderer(); batch.frustumCulled = false; home.add(batch); const kinds = {}, one = { waitEmiting: 0, time: 0, burstIndex: 0, travelDistance: 0 };
  const kind = (name, o) => {
    const s = new ParticleSystem({ looping: true, duration: 1, worldSpace: true, onlyUsedByOther: true, shape: new PointEmitter(), startSpeed: zero, emissionOverTime: zero, startColor: new ConstantColor(new Vector4(1, 1, 1, 1)), ...o });
    s.emitter.matrixAutoUpdate = false; home.add(s.emitter); batch.addSystem(s); kinds[name] = s;
  };
  const down = (g) => (g ? [new ApplyForce(new Vector3(0, -1, 0), new ConstantValue(g))] : []);
  // gas torn off and left behind: it swells as it cools
  kind('gas', { startLife: between(0.20, 0.52), startSize: between(0.7, 1.3), startRotation: between(0, 6.283), startTileIndex: between(0, 3.99), uTileCount: 2, vTileCount: 2, renderMode: RenderMode.BillBoard, renderOrder: 5, material: light(flame()),
    behaviors: [ramp([[3.4, 2.3, 1.35, 0], [2.6, 1.02, 0.26, 0.16], [1.15, 0.27, 0.045, 0.48], [0.22, 0.03, 0.006, 1]], [[0.0, 0], [0.75, 0.07], [0.5, 0.5], [0, 1]]), new SizeOverLife(curve(0.55, 1.0, 1.5, 2.1)), new SpeedOverLife(curve(1, 0.6, 0.35, 0.25)), new RotationOverLife(between(-2.2, 2.2))] });
  // droplets of melted stone
  kind('spark', { startLife: between(0.35, 1.25), startSize: between(0.018, 0.05), renderMode: RenderMode.StretchedBillBoard, rendererEmitterSettings: { speedFactor: 0.22, lengthFactor: 2 }, renderOrder: 6, material: light(dot()),
    behaviors: [ramp([[7, 4.4, 2.2, 0], [5.0, 2.0, 0.5, 0.3], [1.8, 0.4, 0.06, 1]], [[1, 0], [0.9, 0.6], [0, 1]]), new SpeedOverLife(curve(1, 0.75, 0.6, 0.5)), ...down(gravity)] });
  // air drawn out into threads by its own speed
  if (threads) kind('thread', { startLife: between(0.1, 0.3), startSize: between(0.05, 0.17), renderMode: RenderMode.StretchedBillBoard, rendererEmitterSettings: { speedFactor: 0.9, lengthFactor: 1 }, renderOrder: 6, material: light(dot()),
    behaviors: [ramp([[2.6, 1.7, 1.0, 0], [2.2, 0.84, 0.24, 0.25], [1.0, 0.24, 0.07, 0.65], [0.3, 0.06, 0.05, 1]], [[0, 0], [0.4, 0.15], [0.2, 0.6], [0, 1]])] });
  if (stone) kind('stone', { startLife: between(1.1, 2.4), startSize: between(0.05, 0.24), startRotation: new RandomQuatGenerator(), renderMode: RenderMode.Mesh, instancingGeometry: rockGeo(77, { detail: 1, sharp: 1 }), material: new THREE.MeshStandardMaterial({ color: 0x6a5a4e, map: rockAlbedo(), roughness: 0.95 }),
    behaviors: [new SizeOverLife(curve(1, 1, 1, 0.0)), ...down(gravity)] });
  // n new ones; each is handed to `set(p, v, i)` to be placed and sent off. Quarks looks after them from there
  function add(name, n, set, size = 1) {
    const s = kinds[name], from = s.particleNum; if (n < 1) return; one.waitEmiting = Math.floor(n); one.time = 0; s.emit(0, one, I);
    for (let i = from; i < s.particleNum; i++) { const p = s.particles[i]; set(p.position, p.velocity, i - from); if (size !== 1) { p.startSize.multiplyScalar(size); p.size.copy(p.startSize); } }
  }
  const due = (rate, dt) => { const n = rate * dt; return Math.floor(n) + (R() < n % 1 ? 1 : 0); };
  return {
    batch, add, due, kinds,
    // a stone on fire that went from a to b in this step, at `vel`. air: how the air itself moves in this scene's frame; w: the stone's size in metres.
    // Gas it loses still runs after it for a while, slowed by the air
    trail(a, b, vel, w, dt, { gas = 210, spark = 50, air = NONE } = {}) {
      const at = (p, k, r) => p.set(a.x + (b.x - a.x) * k + (R() - 0.5) * r, a.y + (b.y - a.y) * k + (R() - 0.5) * r, a.z + (b.z - a.z) * k + (R() - 0.5) * r), rx = vel.x - air.x, ry = vel.y - air.y, rz = vel.z - air.z, L = Math.hypot(rx, ry, rz);
      const n = due(gas, dt); add('gas', n, (p, v, i) => { at(p, (i + R()) / n, w * 0.7); const d = 0.10 + R() * 0.28, q = L * 0.05 + 1.5; v.set(air.x + rx * d + (R() - 0.5) * q, air.y + ry * d + (R() - 0.5) * q, air.z + rz * d + (R() - 0.5) * q); }, w);
      add('spark', due(spark, dt), (p, v) => { at(p, R(), w * 0.5); const d = 0.08 + R() * 0.5, q = L * 0.10 + 3; v.set(air.x + rx * d + (R() - 0.5) * q, air.y + ry * d + (R() - 0.5) * q, air.z + rz * d + (R() - 0.5) * q); });
    },
    // it breaks. up: 1 on the ground, where everything can only go upwards; 0 in the air
    burst(c, { w = 1, up = 1, gas = 34, spark = 90, stones = 26, speed = 1 } = {}) {
      const out = (v, s) => { const a = R() * 6.283, y = up ? 0.15 + R() * 0.95 : R() * 2 - 1, h = Math.sqrt(Math.max(0, 1 - Math.min(1, y * y))); v.set(Math.cos(a) * (h + 0.25 * up) * s, y * s, Math.sin(a) * (h + 0.25 * up) * s); };
      add('gas', gas, (p, v) => { p.set(c.x + (R() - 0.5) * w, c.y + R() * 0.6 * w, c.z + (R() - 0.5) * w); out(v, (2 + R() * 9) * speed); }, w * 1.9);
      add('spark', spark, (p, v) => { p.set(c.x, c.y + 0.2, c.z); out(v, (7 + R() * 22) * speed); });
      if (kinds.stone) add('stone', stones, (p, v) => { p.set(c.x + (R() - 0.5) * w, c.y + 0.3, c.z + (R() - 0.5) * w); out(v, (4 + R() * 11) * speed); });
    },
    // cam: nothing burns against the lens
    update(dt, cam = null, clear = 1.6) {
      if (cam) for (const k in kinds) { const s = kinds[k]; if (k === 'stone') continue; for (let i = 0; i < s.particleNum; i++) { const p = s.particles[i], r = clear * (k === 'spark' ? 2.2 : 1) + p.size.x; if ((p.position.x - cam.x) ** 2 + (p.position.y - cam.y) ** 2 + (p.position.z - cam.z) ** 2 < r * r) p.age = p.life; } }
      batch.update(dt);
    },
    clear() { for (const k in kinds) kinds[k].particleNum = 0; },
  };
}

// air torn into fire round someone falling at kilometres a second. It lives in a frame that is carried along with him, so it is as steady 500 km from the
// middle of the map as beside it; the gas comes off the edge of the shield's nose and is gone a few metres behind him
export function createFriction() {
  const home = new THREE.Group(); let burn = null; const side = new THREE.Vector3(), over = new THREE.Vector3(), at = new THREE.Vector3();
  const rim = (p, v, d, r0, r1, z0, z1, s, reach, q) => { const a = R() * 6.283, r = r0 + (r1 - r0) * R(), z = z0 + (z1 - z0) * R(), x = Math.cos(a), y = Math.sin(a), out = s * 0.09; p.copy(at).addScaledVector(side, x * r).addScaledVector(over, y * r).addScaledVector(d, z); v.copy(d).multiplyScalar(-s).addScaledVector(side, x * out + (R() - 0.5) * q).addScaledVector(over, y * out + (R() - 0.5) * q); return reach / s; };
  return {
    home,
    // k: 0..1 how hard it burns; d: unit vector of travel; chest: the middle of him, from his feet; eye: where the camera is, from his feet
    update(dt, k, d, chest, eye) {
      if (k <= 0.01) { if (burn) burn.clear(); home.visible = false; return; }
      if (!burn) burn = createBurning(home, { threads: true }); home.visible = true; at.copy(chest);
      side.set(d.y, -d.x, 0); if (side.lengthSq() < 0.01) side.set(1, 0, 0); side.normalize(); over.crossVectors(d, side).normalize();
      const shed = (name, n, size, ...how) => { const S = burn.kinds[name], from = S.particleNum, L = []; burn.add(name, burn.due(n, dt), (p, v) => L.push(rim(p, v, d, ...how.map((f) => (typeof f === 'function' ? f() : f)))), size); for (let i = from; i < S.particleNum; i++) S.particles[i].life = L[i - from]; };
      shed('thread', 300 * k, 1, 0.55, 1.18, -0.2, 0.85, () => 9 + R() * 12, () => 1.4 + R() * 3.4 * k, 1.1);
      shed('gas', 90 * k, 0.36, 0.5, 1.0, 0.1, 0.85, () => 6 + R() * 6, () => 0.7 + R() * 1.3 * k, 0.8);
      shed('spark', 110 * k * k, 0.7, 0.7, 1.25, 0, 0.8, () => 18 + R() * 20, () => 4 + R() * 9, 3);
      burn.update(dt, eye, 1.5);
    },
  };
}
