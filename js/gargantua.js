// Beyond the Horizon · the black hole. One renderer for every place it is seen: the title, the observatory,
// the sky over Earth and the flight along the horizon.
//
// Each pixel follows a real light path (Schwarzschild null geodesic, units of Rs = 1) through a disc of hot gas that has
// thickness: noise clouds sheared by Kepler rotation, white-hot inside, deep orange outside, dark where the gas is thin.
// The path is traced at reduced size with a little jitter and accumulated over frames; stars and nebula are drawn
// afterwards at full size along the bent directions, so they stay sharp.
import * as THREE from 'three';
import './shading.js';
import { mulberry } from './util.js';

export const RIN = 2.55, ROUT = 14;
export const discH = (r) => 0.035 + 0.026 * r;

// ---------------- a tiling noise volume (4 different fields) ----------------
let vol = null;
export function noiseVolume() {
  if (vol) return vol;
  const N = 64, out = new Uint8Array(N * N * N * 4), F = new Float32Array(N * N * N), R = mulberry(77031);
  const layer = (f, amp, billow) => {
    const L = new Float32Array(f * f * f); for (let i = 0; i < L.length; i++) L[i] = R();
    const i0 = new Int32Array(N), i1 = new Int32Array(N), w = new Float32Array(N);
    for (let i = 0; i < N; i++) { const x = i * f / N, k = Math.floor(x), t = x - k; i0[i] = k % f; i1[i] = (k + 1) % f; w[i] = t * t * t * (t * (t * 6 - 15) + 10); }
    let o = 0;
    for (let z = 0; z < N; z++) { const za = i0[z] * f * f, zb = i1[z] * f * f, wz = w[z];
      for (let y = 0; y < N; y++) { const ya = i0[y] * f, yb = i1[y] * f, wy = w[y];
        for (let x = 0; x < N; x++) { const a = i0[x], b = i1[x], wx = w[x];
          const c00 = L[za + ya + a] * (1 - wx) + L[za + ya + b] * wx, c10 = L[za + yb + a] * (1 - wx) + L[za + yb + b] * wx;
          const c01 = L[zb + ya + a] * (1 - wx) + L[zb + ya + b] * wx, c11 = L[zb + yb + a] * (1 - wx) + L[zb + yb + b] * wx;
          let v = (c00 * (1 - wy) + c10 * wy) * (1 - wz) + (c01 * (1 - wy) + c11 * wy) * wz;
          if (billow) v = 1 - Math.abs(2 * v - 1);
          F[o++] += v * amp; } } }
  };
  const channel = (c, octaves, billow) => {
    F.fill(0); octaves.forEach(([f, a]) => layer(f, a, billow));
    // stretch to the 1%..99% range so thresholds mean the same thing in every channel
    const s = Float32Array.from(F).sort(), lo = s[Math.floor(s.length * 0.01)], hi = s[Math.floor(s.length * 0.99)];
    for (let i = 0; i < F.length; i++) out[i * 4 + c] = Math.max(0, Math.min(255, (F[i] - lo) / (hi - lo) * 255));
  };
  channel(0, [[4, 1], [8, 0.55], [16, 0.32], [32, 0.2]], false);
  channel(1, [[5, 1], [10, 0.6], [20, 0.38], [32, 0.2]], true);
  channel(2, [[8, 1], [16, 0.65], [32, 0.45]], false);
  channel(3, [[2, 1], [4, 0.6], [8, 0.3]], false);
  vol = new THREE.Data3DTexture(out, N, N, N);
  vol.format = THREE.RGBAFormat; vol.type = THREE.UnsignedByteType;
  vol.wrapS = vol.wrapT = vol.wrapR = THREE.RepeatWrapping;
  vol.magFilter = THREE.LinearFilter; vol.minFilter = THREE.LinearMipmapLinearFilter; vol.generateMipmaps = true;
  vol.unpackAlignment = 1; vol.needsUpdate = true;
  return vol;
}

const VS = 'out vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const TRACE = `
precision highp float; precision highp int; precision highp sampler3D;
layout(location = 0) out vec4 oCol;     // light gathered, and how much of the sky still shows through
layout(location = 1) out vec4 oFront;   // the same, for the gas nearer than the ship
layout(location = 2) out vec4 oDir;     // how far the ray was bent, and how far away the gas is
in vec2 vUv;
uniform sampler3D uN; uniform vec3 uCam, uRt, uUp, uFw; uniform vec2 uTan, uCenter, uJit; uniform vec2 uRes;
uniform float uTime, uSci, uFrame, uFrontD; uniform int uSteps; uniform vec4 uPlanet; uniform vec3 uPlanetN;
const float RIN = ${RIN.toFixed(2)}, ROUT = ${ROUT.toFixed(1)}, TAU = 6.2831853;

float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float discH(float r){ return 0.035 + 0.026 * r; }

// one phase of the flow: noise carried round by Kepler rotation, inner gas overtaking outer
float flow(vec3 p, float r, float phi, float tau, float seed, float dist){
  float a = phi - 2.1 * inversesqrt(r * r * r) * tau;
  float u = a / TAU; float lf = log2(1.0 + dist * 0.30);
  float bands  = textureLod(uN, vec3(r * 0.16 + seed, u * 1.0, p.y * 0.35 + seed), lf * 0.5).r;
  float strand = textureLod(uN, vec3(r * 0.62 - seed, u * 3.0 + bands * 0.10, p.y * 0.9), lf).b;
  vec2 q = vec2(cos(a), sin(a)) * r;
  float puff   = textureLod(uN, vec3(q * 0.21, p.y * 0.8 + seed) + strand * 0.03, lf).g;
  // threads: gas combed out along its orbit, hundreds of turns of shear deep. They wander a little, so they fray and cross
  float rw = r + (bands - 0.5) * 0.9 + (puff - 0.5) * 0.35, k1 = 1.0 + smoothstep(4.0, 11.0, r) * 1.5;
  float th1 = textureLod(uN, vec3(rw * 1.05 + seed, u * 1.0 + rw * 0.05, p.y * 1.6), lf + 0.3).b;
  float th2 = textureLod(uN, vec3(rw * 3.1 - seed, u * 2.0 + strand * 0.10, p.y * 3.4 + 0.3), lf + 1.0).b;
  float fr = smoothstep(3.2, 7.5, r);
  float d = bands * mix(0.40, 0.24, fr) + strand * 0.22 + puff * mix(0.12, 0.20, fr) + (th1 - 0.5) * mix(0.30, 0.62, fr) + (th2 - 0.5) * mix(0.26, 0.50, fr) + mix(0.23, 0.225, fr);
  // up close the clouds break into finer and finer wisps
  if (dist < 5.0){ vec4 n = textureLod(uN, vec3(q * 0.72 + strand * 0.05, p.y * 2.0), lf * 0.6); d += ((n.g - 0.5) * 0.26 + (n.b - 0.5) * 0.16) * (1.0 - dist / 5.0); }
  if (dist < 1.8) d += (textureLod(uN, vec3(q * 2.6 + bands * 0.1, p.y * 5.0), 0.0).g - 0.5) * 0.17 * (1.0 - dist / 1.8);
  return d;
}
float density(vec3 p, float r, float dist){
  float H = discH(r), h = p.y / H;
  float T = 22.0, f0 = fract(uTime / T), f1 = fract(uTime / T + 0.5);
  float w = abs(2.0 * f0 - 1.0), phi = atan(p.z, p.x);
  float s0 = floor(uTime / T) * 0.37, s1 = floor(uTime / T + 0.5) * 0.37 + 0.53;
  float d = 0.0;
  // the pattern winds up as it turns, so two copies half a cycle apart take over from each other
  if (w < 0.98) d += (1.0 - w) * flow(p, r, phi, (f0 + 0.45) * T, s0, dist);
  if (w > 0.02) d += w * flow(p, r, phi, (f1 + 0.45) * T, s1, dist);
  float mixGain = 1.0 / sqrt(w * w + (1.0 - w) * (1.0 - w));   // two averaged noises are flatter than one: restore the contrast
  d = 0.57 + (d - 0.57) * mixGain * 1.12;
  float cut = 0.36 + 0.20 * h * h + 0.10 * smoothstep(3.8, 7.0, r) + 0.24 * smoothstep(8.5, ROUT, r) + 0.42 * smoothstep(RIN + 0.55, RIN - 0.1, r);
  return smoothstep(cut, cut + mix(0.27, 0.42, smoothstep(4.0, 9.0, r)), d) * smoothstep(1.0, 0.55, abs(h));
}
// what a hot body looks like to the eye (linear RGB of a Planck spectrum, brightness taken out): ember, amber, warm white, white, blue-white
vec3 planck(float T){
  float x = log2(T);
  vec3 c = mix(vec3(1.0, 0.24, 0.02), vec3(1.0, 0.50, 0.17), smoothstep(10.97, 11.7, x));     // 2000 -> 3300 K
  c = mix(c, vec3(1.0, 0.76, 0.54), smoothstep(11.7, 12.3, x));                             // 5000 K
  c = mix(c, vec3(1.0, 0.95, 0.96), smoothstep(12.3, 12.67, x));                            // 6500 K: white
  c = mix(c, vec3(0.62, 0.75, 1.0), smoothstep(12.67, 13.3, x));                            // 10000 K
  return mix(c, vec3(0.40, 0.55, 1.0), smoothstep(13.3, 14.9, x));                          // 30000 K and up: it stops getting bluer
}
// Temperature falls as a power of the radius; g is the Doppler and gravity shift, which moves it up on the side coming at
// you and down on the side going away. Film mode is a cool, starved disc (7000 K at the inner edge, embers at the rim), the
// kind a ship could survive beside. Science mode is the true heat of gas this deep: past white, into blue.
vec3 heat(float r, float g){
  float T = mix(7400.0, 36000.0, uSci) * pow(2.8 / max(r, 2.6), mix(0.66, 0.75, uSci));
  float film = 0.62 + 9.5 * exp(-(r - 2.6) * 1.25) + 2.0 * exp(-(r - 2.6) * 0.30);
  float true1 = 0.80 + 5.0 * exp(-(r - 2.6) * 1.2) + 1.2 * exp(-(r - 2.6) * 0.30);
  return planck(T * mix(pow(g / 0.72, 0.45), g / 0.8, uSci)) * mix(vec3(1.08, 0.83, 0.70) * film, vec3(true1), uSci);
}

vec4 planetHit(vec3 p){
  vec3 n = normalize(p - uPlanet.xyz), L = normalize(-uPlanet.xyz);
  float lat = dot(n, uPlanetN); vec3 t = normalize(cross(uPlanetN, vec3(0.3, 0.2, 0.9))), b = cross(uPlanetN, t);
  vec3 q = vec3(dot(n, t), lat, dot(n, b));
  float swirl = textureLod(uN, q * vec3(0.5, 0.9, 0.5), 0.0).r, fine = textureLod(uN, q * vec3(0.9, 3.4, 0.9) + swirl * 0.12, 0.0).b;
  float band = 0.5 + 0.5 * sin(lat * 17.0 + swirl * 4.5);
  vec3 c = mix(vec3(0.10, 0.20, 0.36), vec3(0.62, 0.70, 0.78), band * 0.6 + fine * 0.4);
  c = mix(c, vec3(0.80, 0.70, 0.60), smoothstep(0.62, 0.95, fine) * 0.6); c *= c * 0.75;
  float day = smoothstep(-0.12, 0.5, dot(n, L));
  return vec4(c * (day * vec3(1.5, 1.12, 0.82) + 0.012), 1.0);
}

void main(){
  vec2 px = gl_FragCoord.xy + uJit;
  vec2 s = (px / uRes - uCenter) * 2.0;
  vec3 dir = normalize(uFw + s.x * uTan.x * uRt + s.y * uTan.y * uUp);
  float R = length(uCam); vec3 rh = uCam / R;
  float lapse = sqrt(max(1.0 - 1.0 / R, 1e-4)), cr = dot(dir, rh);
  vec3 pos = uCam, vel = cr * rh * lapse + (dir - cr * rh);      // what a hovering observer sees, turned into a light path
  vec3 hv = cross(pos, vel); float h2 = dot(hv, hv);
  float jit = ign(gl_FragCoord.xy + 5.588238 * uFrame);
  vec3 col = vec3(0.0), fc = vec3(0.0); float tr = 1.0, trv = 1.0, ft = 1.0, path = 0.0, wd = 0.0, wsum = 0.0; bool fdone = false;

  for (int i = 0; i < 420; i++){
    if (i >= uSteps) break;
    float r2 = dot(pos, pos), r = sqrt(r2), rc = length(pos.xz);
    float ds = clamp(0.085 * (r - 0.93), 0.006, 6.0);
    bool near = rc > RIN - 0.6 && rc < ROUT + 0.6; float H = discH(rc);
    if (near){
      float gap = abs(pos.y) - H, inside = clamp(0.014 + 0.05 * path, 0.0, H * 0.26);
      ds = min(ds, gap > 0.0 ? max(gap * 0.75, inside) : inside);
    } else if (abs(pos.y) < 1.5 && rc >= ROUT + 0.6) ds = min(ds, max(rc - ROUT - 0.4, 0.2));
    vec3 acc = -1.5 * h2 * pos / (r2 * r2 * r);
    vec3 np = pos + vel * ds + 0.5 * acc * ds * ds;
    float n2 = dot(np, np), nr = sqrt(n2);
    vec3 nv = vel + 0.5 * (acc - 1.5 * h2 * np / (n2 * n2 * nr)) * ds;

    if (near){
      vec3 p = mix(pos, np, jit); float pr = length(p.xz);
      if (abs(p.y) < discH(pr) && pr > RIN - 0.15 && pr < ROUT){
        float d = density(p, pr, path);
        if (d > 0.003){
          float dn = 0.02 + mix(0.30 * d + 1.05 * d * d * d, 1.9 * d * d * d + 0.10 * d, smoothstep(3.6, 7.5, pr));                    // thin gas is dark smoke, thick gas glows
          // the side turning toward us is brighter and whiter: gently in film mode, by the full law in science mode
          vec3 orb = vec3(-p.z, 0.0, p.x) / pr; float beta = sqrt(0.5 / max(pr - 1.0, 0.6));
          float g = sqrt(1.0 - 1.0 / pr) * sqrt(max(1.0 - beta * beta, 0.02)) / (1.0 + beta * dot(orb, normalize(vel)));
          vec3 e = heat(pr, g) * dn * mix(pow(g / 0.72, 0.6), pow(g / 0.8, 3.4), uSci);
          float a = 1.0 - exp(-d * ds * (mix(2.8, 0.85, smoothstep(3.4, 8.0, pr)) / H));      // the rim is thin enough to see through
          vec3 add = tr * a * e; col += add; wd += tr * a * path; wsum += tr * a; tr *= 1.0 - a;
          if (!fdone && path < uFrontD){ fc = col; ft = tr; } else fdone = true;
        }
      }
    }
    if (uPlanet.w > 0.0){
      vec3 c0 = pos - uPlanet.xyz; float seg = length(np - pos);
      if (length(c0) < uPlanet.w * 3.0 + seg){
        vec3 sd = (np - pos) / seg; float bq = dot(c0, sd), cq = dot(c0, c0) - uPlanet.w * uPlanet.w, dq = bq * bq - cq;
        float tHit = dq > 0.0 ? -bq - sqrt(dq) : -1.0; bool body = tHit >= 0.0 && tHit <= seg;
        float pa = dot(c0, uPlanetN), pb = dot(np - uPlanet.xyz, uPlanetN);
        if (pa * pb < 0.0){
          float k = pa / (pa - pb); vec3 rp = mix(pos, np, k); float rr = length(rp - uPlanet.xyz) / uPlanet.w;
          if (rr > 1.45 && rr < 2.5 && !(body && tHit < k * seg)){
            float g1 = textureLod(uN, vec3(rr * 1.1, 0.3, 0.7), 0.0).r, g2 = textureLod(uN, vec3(rr * 5.0, 0.1, 0.2), 0.0).b;
            float ra = smoothstep(1.45, 1.55, rr) * smoothstep(2.5, 2.3, rr) * smoothstep(0.25, 0.7, g1 * 0.6 + g2 * 0.5) * 0.8;
            // the planet's own shadow falls across the ring
            vec3 L = normalize(-uPlanet.xyz), o = rp - uPlanet.xyz; float ol = dot(o, L);
            float sh = ol < 0.0 ? smoothstep(uPlanet.w * 0.9, uPlanet.w * 1.05, length(o - L * ol)) : 1.0;
            col += tr * ra * vec3(0.58, 0.45, 0.33) * (0.08 + 0.92 * sh) * (0.25 + 0.6 * g2); tr *= 1.0 - ra;
          }
        }
        if (body){ col += tr * planetHit(pos + sd * tHit).rgb; tr = 0.0; break; }
      }
    }
    if (nr > 1.9 && dot(np, vel) < 0.0) trv = tr;          // what still gets past the gas in front
    path += ds; pos = np; vel = nv;
    if (nr < 1.02){ tr = 0.0; break; }
    if (nr > 46.0 && dot(pos, vel) > 0.0) break;
    if (tr < 0.012){ tr = 0.0; break; }
  }
  // light that circled the hole once or more before leaving piles up at one impact parameter, 3*sqrt(3)/2: a hair-thin ring.
  // Higher turns are far below a pixel, so their sum is added here at the width of the beam instead of sampled
  { float b = sqrt(h2) / lapse, bc = 2.598076, pw = R * uTan.y * 2.0 / uRes.y, w = max(0.010, pw * 0.75), x = (b - bc - 0.012) / w;
    if (dot(dir, rh) < 0.0) col += trv * mix(vec3(1.0, 0.86, 0.68) * 3.4, vec3(0.62, 0.76, 1.0) * 3.0, uSci) * exp(-x * x) * min(1.0, 0.016 / w) * 1.6; }
  oCol = vec4(min(col, vec3(60.0)), tr);
  oFront = vec4(fc, ft);
  oDir = vec4(normalize(vel) - dir, wsum > 0.02 ? wd / wsum : 200.0);
}`;

// steady the picture: last frame, moved to where the gas is now, blended with this one
const RESOLVE = `
precision highp float; out vec4 o; in vec2 vUv;
uniform sampler2D uCur, uHist, uAux; uniform vec2 uRes, uTan, uCenter, uPTan; uniform vec3 uCam, uRt, uUp, uFw, uPCam, uPRt, uPUp, uPFw; uniform float uKeep;
vec3 sq(vec3 c){ return c / (1.0 + max(c.r, max(c.g, c.b))); }
void main(){
  vec4 c = texture(uCur, vUv); vec2 e = 1.0 / uRes;
  vec4 m1 = vec4(0.0), m2 = vec4(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec4 s = texture(uCur, vUv + vec2(x, y) * e); s.rgb = sq(s.rgb); m1 += s; m2 += s * s; }
  m1 /= 9.0; vec4 sg = sqrt(max(m2 / 9.0 - m1 * m1, 0.0));
  float dist = texture(uAux, vUv).a;
  vec2 s = (vUv - uCenter) * 2.0;
  vec3 wp = uCam + normalize(uFw + s.x * uTan.x * uRt + s.y * uTan.y * uUp) * dist - uPCam;
  float z = dot(wp, uPFw); vec2 pu = vec2(dot(wp, uPRt) / uPTan.x, dot(wp, uPUp) / uPTan.y) / max(z, 1e-3) * 0.5 + uCenter;
  float keep = uKeep * step(0.0, pu.x) * step(pu.x, 1.0) * step(0.0, pu.y) * step(pu.y, 1.0) * step(1e-3, z);
  vec4 h = texture(uHist, pu); h.rgb = sq(h.rgb); h = clamp(h, m1 - sg * 1.8, m1 + sg * 1.8);
  vec4 r = mix(vec4(sq(c.rgb), c.a), h, keep); r.rgb = max(r.rgb, 0.0); r.rgb /= max(1.0 - max(r.r, max(r.g, r.b)), 0.004);
  if (any(isnan(r))) r = vec4(0.0, 0.0, 0.0, 1.0);
  o = vec4(r.rgb, clamp(r.a, 0.0, 1.0));
}`;

export const SKY_GLSL = `
float h31(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 h33(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
vec3 deepSky(vec3 d, float px){
  vec3 col = vec3(0.0);
  for (int l = 0; l < 3; l++){
    float N = l == 0 ? 34.0 : (l == 1 ? 78.0 : 150.0);
    vec3 p = d * N, c = floor(p), h = h33(c) * 0.7 + 0.15; float q = length(p - c - h) / N;
    float m = pow(h31(c + 11.7), l == 0 ? 16.0 : 17.0), rad = px * (0.68 + 0.8 * m * (l == 0 ? 1.0 : 0.3));
    col += mix(vec3(1.0, 0.80, 0.62), vec3(0.70, 0.83, 1.0), h31(c + 3.3)) * exp(-q * q / (rad * rad)) * m * (l == 0 ? 4.0 : (l == 1 ? 1.1 : 0.5));
  }
  // nebula: hydrogen rose and oxygen teal, torn by dust, along one wide band; elsewhere space stays nearly black, a breath of teal
  vec3 w = d + (texture(uN, d * 0.27).rgb - 0.5) * 0.46;
  float a = texture(uN, w * 0.33 + 0.17).a, b = texture(uN, w * 0.62 + 0.4).r, f = texture(uN, w * 1.7).b, f2 = texture(uN, w * 3.9 + f * 0.1).b;
  float lat = dot(d, normalize(vec3(0.42, 0.75, -0.51))), band = exp(-lat * lat * 5.0), fine = 0.25 + 0.75 * f * (0.55 + 0.9 * f2);
  float rose = smoothstep(0.50, 0.98, a * 0.62 + b * 0.48) * fine, teal = smoothstep(0.55, 1.0, texture(uN, w * 0.41 + 0.71).a * 0.65 + b * 0.45) * fine;
  float dust = smoothstep(0.42, 0.72, texture(uN, w * 0.9 + 0.23).g * 0.7 + f2 * 0.3);
  col *= mix(1.0, 0.35, dust * band);
  col += (vec3(0.40, 0.095, 0.105) * rose + vec3(0.30, 0.20, 0.17) * rose * rose * 1.6 + vec3(0.020, 0.36, 0.42) * teal) * (0.03 + 0.97 * band) * mix(1.0, 0.22, dust) * 0.27;
  col += vec3(0.012, 0.016, 0.020) * band * (0.4 + b) + vec3(0.0012, 0.0036, 0.0046);
  return col;
}`;

const COMPOSE = `
precision highp float; precision highp sampler3D; out vec4 o; in vec2 vUv;
uniform sampler2D uTr, uFront, uAux, uObj; uniform sampler3D uN; uniform vec2 uTan, uCenter, uFull; uniform vec3 uRt, uUp, uFw; uniform float uObjOn;
${SKY_GLSL}
// one bad pixel would be smeared over the whole picture by the bloom, so nothing invalid gets past here
vec4 safe(vec4 c){ return any(isnan(c)) || any(isinf(c)) ? vec4(0.0) : clamp(c, vec4(0.0), vec4(60.0, 60.0, 60.0, 1.0)); }
void main(){
  vec2 s = (vUv - uCenter) * 2.0; vec3 dir = normalize(uFw + s.x * uTan.x * uRt + s.y * uTan.y * uUp);
  vec4 t = texture(uTr, vUv); vec3 col = t.rgb;
  if (t.a > 0.004) col += t.a * deepSky(normalize(dir + texture(uAux, vUv).xyz), uTan.y * 2.0 / uFull.y);
  if (uObjOn > 0.5){ vec4 b = safe(texture(uObj, vUv)), f = texture(uFront, vUv); col = col * (1.0 - b.a) + b.rgb * f.a + f.rgb * b.a; }
  o = safe(vec4(col, 1.0));
}`;

const DOWN = `precision highp float; out vec4 o; in vec2 vUv; uniform sampler2D uT; uniform vec2 uE; uniform float uFirst;
void main(){ vec3 a = vec3(0.0); float w = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec3 c = texture(uT, vUv + vec2(x, y) * uE).rgb; float k = (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0);
    if (uFirst > 0.5){ float l = max(c.r, max(c.g, c.b)); c *= smoothstep(0.75, 2.6, l); k /= 1.0 + l * 0.25; } a += c * k; w += k; }
  o = vec4(a / w, 1.0); }`;
const UPS = `precision highp float; out vec4 o; in vec2 vUv; uniform sampler2D uT, uB; uniform vec2 uE; uniform float uK;
void main(){ vec3 a = vec3(0.0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) a += texture(uT, vUv + vec2(x, y) * uE).rgb * (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0);
  o = vec4(texture(uB, vUv).rgb + a / 16.0 * uK, 1.0); }`;
const FINAL = `precision highp float; out vec4 o; in vec2 vUv; uniform sampler2D uT, uB, uW; uniform float uExpo, uBloom, uRush, uTime, uFade; uniform vec2 uFocus, uFull;
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 q = vUv - uFocus; float asp = uFull.x / uFull.y, e = smoothstep(0.12, 0.75, length(q * vec2(asp, 1.0)));
  vec3 c = vec3(0.0); float n = h(gl_FragCoord.xy + uTime);
  if (uRush > 0.004){ for (int i = 0; i < 9; i++) c += texture(uT, vUv - q * uRush * e * (float(i) + n) / 9.0).rgb; c /= 9.0; } else {
    // the light paths are traced small and drawn large: put back the edge contrast that loses, held inside the local range so nothing rings
    vec2 px = 1.6 / uFull; c = texture(uT, vUv).rgb; vec3 n1 = texture(uT, vUv + vec2(0.0, px.y)).rgb, s1 = texture(uT, vUv - vec2(0.0, px.y)).rgb, e1 = texture(uT, vUv + vec2(px.x, 0.0)).rgb, w1 = texture(uT, vUv - vec2(px.x, 0.0)).rgb;
    vec3 lo = min(c, min(min(n1, s1), min(e1, w1))), hi = max(c, max(max(n1, s1), max(e1, w1))); c = clamp(c + (c - (n1 + s1 + e1 + w1) * 0.25) * 1.1, lo, hi); }
  // glare: a tight glow, then the widest one as a cool veil over everything, the shadow included, the way a real lens fails
  float m = 0.0; for (int i = 0; i < 9; i++) m += dot(texture(uW, vec2(float(i % 3), float(i / 3)) * 0.36 + 0.14).rgb, vec3(0.2126, 0.7152, 0.0722)); m /= 9.0;
  float gk = 1.0 / (1.0 + m * 0.55);          // when the whole frame is bright the veil would only be fog: let it go
  vec3 wide = texture(uW, vUv).rgb * gk; c += texture(uB, vUv).rgb * vec3(1.08, 0.95, 0.84) * uBloom * 0.85 * gk + mix(wide, vec3(dot(wide, vec3(0.333))) * vec3(0.74, 0.94, 1.22), 0.9) * uBloom * 0.95;
  // the iris: metered from the widest glow. Far off it opens and the thin gas shines; close in it stops down and the threads come back
  c *= uExpo * clamp(1.75 / (0.70 + m * 0.50 + m * m * 1.0 + m * m * m * 0.25), 0.02, 1.75);
  vec2 v = vUv - 0.5; c *= 1.0 - 0.34 * smoothstep(0.12, 0.62, dot(v, v) * 1.5);
  // film response: bright gas goes to cream and white instead of flat orange
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(c, vec3(l) * vec3(1.04, 1.0, 0.93), smoothstep(2.0, 16.0, l) * 0.4);
  c = pow(aces(c * 0.82), vec3(1.0 / 2.2)) + (n - 0.5) * 0.016;
  o = vec4(c * uFade, 1.0); }`;

export class Gargantua {
  constructor(renderer) {
    this.r = renderer; this.quad = new THREE.Mesh(new THREE.BufferGeometry(), null);
    this.quad.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad); this.oc = new THREE.Camera();
    this.frame = 0; this.cut = true; this.w = this.h = this.W = this.H = 0;
    const V3 = () => ({ value: new THREE.Vector3() }), V2 = () => ({ value: new THREE.Vector2() }), T = () => ({ value: null }), F = (v = 0) => ({ value: v });
    const v = this.view = { uCam: V3(), uRt: V3(), uUp: V3(), uFw: V3(), uTan: V2(), uCenter: { value: new THREE.Vector2(0.5, 0.5) } };
    this.prev = { uPCam: V3(), uPRt: V3(), uPUp: V3(), uPFw: V3(), uPTan: V2() };
    const mk = (fs, u) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false });
    this.uN = { value: noiseVolume() };
    this.mT = mk(TRACE, { ...v, uN: this.uN, uJit: V2(), uRes: V2(), uTime: F(), uSci: F(), uFrame: F(), uFrontD: F(0.4), uSteps: F(200), uPlanet: { value: new THREE.Vector4(0, 0, 0, 0) }, uPlanetN: { value: new THREE.Vector3(0.25, 0.93, 0.28).normalize() } });
    this.mR = mk(RESOLVE, { ...v, ...this.prev, uCur: T(), uHist: T(), uAux: T(), uRes: V2(), uKeep: F(0.88) });
    this.mC = mk(COMPOSE, { ...v, uN: this.uN, uTr: T(), uFront: T(), uAux: T(), uObj: T(), uFull: V2(), uObjOn: F() });
    this.mD = mk(DOWN, { uT: T(), uE: V2(), uFirst: F() }); this.mU = mk(UPS, { uT: T(), uB: T(), uE: V2(), uK: F(1) });
    this.mF = mk(FINAL, { uT: T(), uB: T(), uW: T(), uExpo: F(1), uBloom: F(0.55), uRush: F(), uTime: F(), uFade: F(1), uFocus: { value: new THREE.Vector2(0.5, 0.5) }, uFull: V2() });
  }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.sc, this.oc); }
  sizeTrace(w, h) {
    if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.cut = true;
    const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    [this.tr, this.ha, this.hb].forEach((t) => t && t.dispose());
    this.tr = new THREE.WebGLRenderTarget(w, h, { ...o, count: 3 }); this.ha = new THREE.WebGLRenderTarget(w, h, o); this.hb = new THREE.WebGLRenderTarget(w, h, o);
    this.tr.textures.forEach((t) => { t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; });
  }
  sizeFull(W, H) {
    if (W === this.W && H === this.H) return; this.W = W; this.H = H;
    const o = { type: THREE.HalfFloatType, depthBuffer: false };
    [this.full, this.obj, ...(this.bl || []), ...(this.bu || [])].forEach((t) => t && t.dispose());
    this.full = new THREE.WebGLRenderTarget(W, H, o); this.obj = null;
    this.bl = []; this.bu = []; let w = W >> 1, h = H >> 1;
    for (let i = 0; i < 6; i++) { w = Math.max(2, w); h = Math.max(2, h); this.bl.push(new THREE.WebGLRenderTarget(w, h, o)); this.bu.push(new THREE.WebGLRenderTarget(w, h, o)); w >>= 1; h >>= 1; }
  }
  // basis vectors + tangents of the half field of view; `tan` is [x, y]
  setView(cam, right, up, fwd, tan, center) {
    const v = this.view; v.uCam.value.copy(cam); v.uRt.value.copy(right); v.uUp.value.copy(up); v.uFw.value.copy(fwd); v.uTan.value.set(tan[0], tan[1]); if (center) v.uCenter.value.set(center[0], center[1]);
  }
  setCamera(c) {
    c.updateMatrixWorld(); const m = c.matrixWorld.elements, t = Math.tan(c.fov * Math.PI / 360);
    this.setView(_a.setFromMatrixPosition(c.matrixWorld), _b.set(m[0], m[1], m[2]), _c.set(m[4], m[5], m[6]), _d.set(-m[8], -m[9], -m[10]), [t * c.aspect, t]);
  }
  trace(w, h, o = {}) {
    this.sizeTrace(w, h); const u = this.mT.uniforms, f = this.frame++;
    u.uRes.value.set(w, h); u.uTime.value = o.time || 0; u.uSci.value = o.sci || 0; u.uFrame.value = f % 64; u.uSteps.value = o.steps || 200;
    u.uJit.value.set(hal(f % 16 + 1, 2) - 0.5, hal(f % 16 + 1, 3) - 0.5);
    this.pass(this.mT, this.tr);
    const a = this.mR.uniforms; [this.ha, this.hb] = [this.hb, this.ha];
    a.uCur.value = this.tr.textures[0]; a.uAux.value = this.tr.textures[2]; a.uHist.value = this.hb.texture; a.uRes.value.set(w, h); a.uKeep.value = this.cut ? 0 : (o.keep ?? 0.88); this.cut = false;
    this.pass(this.mR, this.ha);
    const p = this.prev, v = this.view; p.uPCam.value.copy(v.uCam.value); p.uPRt.value.copy(v.uRt.value); p.uPUp.value.copy(v.uUp.value); p.uPFw.value.copy(v.uFw.value); p.uPTan.value.copy(v.uTan.value);
    return this.ha.texture;
  }
  // the whole picture to the screen. `objects` = { scene, camera } drawn in front, veiled by gas nearer than the ship
  render(W, H, scale, o = {}) {
    const r = this.r, ac = r.autoClear; r.autoClear = false; this.sizeFull(W, H);
    this.trace(Math.max(160, Math.round(W * scale)), Math.max(90, Math.round(H * scale)), o);
    if (o.objects) { if (!this.obj) this.obj = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }); r.setRenderTarget(this.obj); r.setClearColor(0, 0); r.clear(); r.render(o.objects.scene, o.objects.camera); }
    const c = this.mC.uniforms; c.uTr.value = this.ha.texture; c.uFront.value = this.tr.textures[1]; c.uAux.value = this.tr.textures[2]; c.uObj.value = this.obj ? this.obj.texture : null; c.uObjOn.value = o.objects ? 1 : 0; c.uFull.value.set(W, H);
    this.pass(this.mC, this.full);
    let src = this.full; const d = this.mD.uniforms, n = this.bl.length;
    for (let i = 0; i < n; i++) { d.uT.value = src.texture; d.uE.value.set(1 / src.width, 1 / src.height); d.uFirst.value = i ? 0 : 1; this.pass(this.mD, this.bl[i]); src = this.bl[i]; }
    const u = this.mU.uniforms; let up = this.bl[n - 1];
    for (let i = n - 2; i >= 0; i--) { u.uT.value = up.texture; u.uB.value = this.bl[i].texture; u.uE.value.set(1 / up.width, 1 / up.height); u.uK.value = 0.9; this.pass(this.mU, this.bu[i]); up = this.bu[i]; }
    const f = this.mF.uniforms; f.uT.value = this.full.texture; f.uB.value = up.texture; f.uW.value = this.bu[n - 3].texture; f.uExpo.value = o.expo ?? 1; f.uBloom.value = o.bloom ?? 0.17; f.uRush.value = o.rush || 0; f.uFade.value = o.fade ?? 1; f.uTime.value = (o.time || 0) % 10; f.uFull.value.set(W, H);
    if (o.focus) f.uFocus.value.set(o.focus[0], o.focus[1]);
    this.pass(this.mF, null); r.autoClear = ac;
  }
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
function hal(i, b) { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }

// ---------------- the Wanderer as seen from Earth: the same hole, traced into a small picture the skies share ----------------
export const WANDERER = { tex: { value: null }, ext: 6.6 };     // ext: half-width of the picture, in shadow radii
let wg = null, wn = 0;
export function updateWanderer(renderer, t, force) {
  if (!wg) { wg = new Gargantua(renderer);
    const R = 34, el = 0.105, cam = new THREE.Vector3(0, Math.sin(el) * R, Math.cos(el) * R), fw = cam.clone().multiplyScalar(-1 / R), rt = new THREE.Vector3(1, 0, 0), up = new THREE.Vector3().crossVectors(rt, fw);
    const roll = -0.13, rr = rt.clone().multiplyScalar(Math.cos(roll)).addScaledVector(up, Math.sin(roll)), uu = up.clone().multiplyScalar(Math.cos(roll)).addScaledVector(rt, -Math.sin(roll));
    const k = 2.6 / R * WANDERER.ext; wg.setView(cam, rr, uu, fw, [k, k / 2]); }
  if (wn++ % 2 && !force && WANDERER.tex.value) return;
  const ac = renderer.autoClear, rt = renderer.getRenderTarget(); renderer.autoClear = false;
  WANDERER.tex.value = wg.trace(720, 360, { time: t, steps: 190, keep: 0.9 });
  renderer.setRenderTarget(rt); renderer.autoClear = ac;
}
// GLSL for a sky shader: needs `uniform sampler2D uBHT;`. Returns the hole over whatever is behind it.
export const WANDERER_GLSL = `
vec4 wanderer(vec3 d, vec3 bh, float shadow){
  vec3 rt = normalize(cross(bh, vec3(0.0, 1.0, 0.0))), up = cross(rt, bh); float z = dot(d, bh);
  if (z < 0.2) return vec4(0.0, 0.0, 0.0, 1.0);
  vec2 q = vec2(dot(d, rt), dot(d, up)) / z / (shadow * ${WANDERER.ext.toFixed(1)}) * vec2(1.0, 2.0);
  vec2 m = smoothstep(vec2(1.0), vec2(0.93), abs(q)); float k = m.x * m.y;
  vec4 t = texture2D(uBHT, q * 0.5 + 0.5); return vec4(t.rgb * k, mix(1.0, t.a, k));
}`;
