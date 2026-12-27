// Beyond the Horizon · what the ship and both skies agree on: how fast it flies at any height, where the picture from space gives way to the ground
// you can land on, and how a place in the Solar System (kilometres round a world's middle) becomes a place on that ground (metres east, up, south).
import * as THREE from 'three';
import { lerp, smooth } from './util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
// kilometres above the ground where one picture hands over to the other: above the haze where there is any
export const HAND = { moon: 52, mercury: 60, venus: 118, mars: 60, io: 52, europa: 46, ganymede: 60, callisto: 60, enceladus: 12, titan: 420, triton: 40 };
// speed for a height and a world's radius (same unit): always a few seconds from where you are to what is under you, whatever the scale
export const cruise = (alt, R, boost) => (alt * lerp(0.05, 0.12, smooth(8 * R, 40 * R, alt)) + Math.min(0.006 * R, 0.12 * alt)) * (1 + lerp(1.4, 9, smooth(0.08 * R, R, alt)) * boost);

// axes of a place on a turned world, as world axes: x east, y up, z south
export function placeFrame(q, lat, lon) {
  const k = Math.PI / 180, U = V(Math.cos(lat * k) * Math.cos(lon * k), Math.sin(lat * k), -Math.cos(lat * k) * Math.sin(lon * k)).applyQuaternion(q), E = V().crossVectors(V(0, 1, 0).applyQuaternion(q), U).normalize(), S = V().crossVectors(E, U);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(E, U, S));
}
// how the ground's own "up" has turned at (x, z) metres from the place, in the place's axes
export function turnAt(x, z, R, o = new THREE.Quaternion()) { const r = Math.hypot(x, z); if (r < 1e-3) return o.identity(); const t = r / R, s = Math.sin(t) / r; return o.setFromUnitVectors(UP, V(x * s, Math.cos(t), z * s)); }
// space to ground and back. F: placeFrame; rel: km from the world's middle; Rk: its radius in km
export function toGround(F, rel, q, Rk) {
  const n = rel.clone().applyQuaternion(F.clone().invert()), d = n.length(); n.divideScalar(d); const t = Math.acos(Math.min(1, Math.max(-1, n.y))), h = Math.hypot(n.x, n.z), k = h > 1e-9 ? t * Rk * 1000 / h : 0, pos = V(n.x * k, (d - Rk) * 1000, n.z * k);
  return { pos, away: t, q: turnAt(pos.x, pos.z, Rk * 1000).invert().multiply(F.clone().invert()).multiply(q) };
}
export function toSpace(F, pos, q, Rk) { const T = turnAt(pos.x, pos.z, Rk * 1000), FT = F.clone().multiply(T); return { rel: UP.clone().applyQuaternion(FT).multiplyScalar(Rk + pos.y / 1000), q: FT.multiply(q) }; }
export function latLon(dir, q) { const v = dir.clone().applyQuaternion(q.clone().invert()).normalize(); return [Math.asin(Math.min(1, Math.max(-1, v.y))) * 180 / Math.PI, Math.atan2(-v.z, v.x) * 180 / Math.PI]; }
