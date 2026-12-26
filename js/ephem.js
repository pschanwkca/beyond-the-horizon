// Beyond the Horizon · where every world is, and which way it is turned, on any day.
// Planets: JPL's Keplerian elements. Poles and spin: the IAU rotation model. Moons: JPL mean elements. World axes: x = vernal
// equinox, y = ecliptic north. A body's own axes: prime meridian +x, north +y, 90° east −z.
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const AU = 149597870.7, D2R = Math.PI / 180, OB = 23.43928 * D2R;
export const eq = (x, y, z) => { const ye = y * Math.cos(OB) + z * Math.sin(OB), ze = -y * Math.sin(OB) + z * Math.cos(OB); return V(x, ze, -ye); };
export const radec = (ra, de) => eq(Math.cos(de * D2R) * Math.cos(ra * D2R), Math.cos(de * D2R) * Math.sin(ra * D2R), Math.sin(de * D2R));
export const poleBasis = (ra, de) => { const P = radec(ra, de), Q = radec(ra + 90, 0), M = V().crossVectors(P, Q); return { P, Q, M }; };
export const kepler = (M, e) => { M = ((M + 180) % 360 + 360) % 360 - 180; M *= D2R; let E = M + e * Math.sin(M); for (let i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); return E; };
export const daysNow = (ms = Date.now()) => ms / 86400000 + 2440587.5 - 2451545.0;
export function planetPos(k, d, o) {
  const T = d / 36525, [a, e, I, L, wp, N] = k[0].map((v, i) => v + k[1][i] * T), E = kepler(L - wp, e), x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E), w = (wp - N) * D2R, n = N * D2R, i = I * D2R;
  const xe = (Math.cos(w) * Math.cos(n) - Math.sin(w) * Math.sin(n) * Math.cos(i)) * x + (-Math.sin(w) * Math.cos(n) - Math.cos(w) * Math.sin(n) * Math.cos(i)) * y;
  const ye = (Math.cos(w) * Math.sin(n) + Math.sin(w) * Math.cos(n) * Math.cos(i)) * x + (-Math.sin(w) * Math.sin(n) + Math.cos(w) * Math.cos(n) * Math.cos(i)) * y, ze = Math.sin(w) * Math.sin(i) * x + Math.cos(w) * Math.sin(i) * y;
  return o.set(xe * AU, ze * AU, -ye * AU);
}
export function moonPos(d, o) {                                  // the largest terms of the lunar theory: good to about a third of a degree
  const r = (v) => v * D2R, Lm = 218.316 + 13.176396 * d, M = 134.963 + 13.064993 * d, F = 93.272 + 13.229350 * d, D = 297.850 + 12.190749 * d, Ms = 357.529 + 0.98560028 * d;
  const lon = r(Lm + 6.289 * Math.sin(r(M)) + 1.274 * Math.sin(r(2 * D - M)) + 0.658 * Math.sin(r(2 * D)) - 0.186 * Math.sin(r(Ms)) + 0.214 * Math.sin(r(2 * M))), lat = r(5.128 * Math.sin(r(F)) + 0.281 * Math.sin(r(M + F))), R = 385001 - 20905 * Math.cos(r(M)) - 3699 * Math.cos(r(2 * D - M)) - 2956 * Math.cos(r(2 * D));
  return o.set(R * Math.cos(lat) * Math.cos(lon), R * Math.sin(lat), -R * Math.cos(lat) * Math.sin(lon));
}
export function satPos(b, B, d, o) { const [a, e, w, M, i, n, P] = b.sat, E = kepler(M + 360 / Math.abs(P) * d, e), x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E), W = w * D2R, N = n * D2R, I = i * D2R, cu = Math.cos(W) * x - Math.sin(W) * y, su = Math.sin(W) * x + Math.cos(W) * y;
  return o.set(0, 0, 0).addScaledVector(B.Q, Math.cos(N) * cu - Math.sin(N) * Math.cos(I) * su).addScaledVector(B.M, Math.sin(N) * cu + Math.cos(N) * Math.cos(I) * su).addScaledVector(B.P, Math.sin(I) * su); }

// a locked moon spins about the normal of its own orbit (Triton goes round backwards; its north is still the northern side)
const _u = V(), _w = V();
export function lockPole(b, B, day, off) { satPos(b, B, day + 0.02 * Math.min(1, Math.abs(b.sat[6]) / 4), _u); _w.crossVectors(off, _u).normalize(); if (_w.y < 0) _w.negate(); return _w; }

// the whole table of bodies at once, for scenes that only need directions
export function makeEphem(data) {
  const bodies = data.bodies.map((b) => ({ ...b, p: V(), q: new THREE.Quaternion(), basis: b.pole ? poleBasis(...b.pole) : null })), by = Object.fromEntries(bodies.map((b) => [b.id, b])), t1 = V(), t2 = V(), m = new THREE.Matrix4();
  bodies.forEach((b) => { if (b.sat) b.basis = b.frame ? poleBasis(...b.frame) : by[b.parent].basis; if (b.id === 'moon') b.basis = { P: V(0, 1, 0) }; });
  function at(day) {
    for (const b of bodies) { if (b.id === 'sun') { b.p.set(0, 0, 0); continue; } if (b.kep) planetPos(b.kep, day, b.p); }
    for (const b of bodies) if (b.parent) { if (b.id === 'moon') moonPos(day, b.p); else satPos(b, b.basis, day, b.p); b.off = (b.off || V()).copy(b.p); b.p.add(by[b.parent].p); }
    for (const b of bodies) { if (b.id === 'sun') continue; const P = b.id === 'triton' ? lockPole(b, b.basis, day, b.off) : b.basis.P; if (b.W) { const w = ((b.W[0] + b.W[1] * day) % 360) * D2R; t1.copy(b.basis.Q).multiplyScalar(Math.cos(w)).addScaledVector(b.basis.M, Math.sin(w)); } else t1.copy(b.off).negate().addScaledVector(P, b.off.dot(P)).normalize(); t2.crossVectors(t1, P); b.q.setFromRotationMatrix(m.makeBasis(t1, P, t2)); }
    return by; }
  const surfDir = (b, lat, lon, o = V()) => o.set(Math.cos(lat * D2R) * Math.cos(lon * D2R), Math.sin(lat * D2R), -Math.cos(lat * D2R) * Math.sin(lon * D2R)).applyQuaternion(b.q);
  // axes of a place: x east, y up, z south, in world axes
  function local(b, lat, lon) { const U = surfDir(b, lat, lon), N0 = V(0, 1, 0).applyQuaternion(b.q), E = V().crossVectors(N0, U).normalize(), S = V().crossVectors(E, U); return { E, U, S, to: (v, o = V()) => o.set(v.dot(E), v.dot(U), v.dot(S)) }; }
  return { bodies, by, at, surfDir, local };
}
