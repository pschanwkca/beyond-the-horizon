// Beyond the Horizon · a planet's air seen from outside or from inside its upper reaches.
import * as THREE from 'three';
// air: light scattered once along the line of sight, dimmed by the air it crossed on the way in and out
export const AF = `varying vec3 vP; uniform vec3 uC, uSun, uRay, uMieC, uTint; uniform float uH, uTop, uMie, uG, uGain;
float cd(float h, float m){ float x = max(m, 0.0); float a = 1.0 / (x + 0.15 * pow(max(93.885 - degrees(acos(x)), 1.0), -1.253)); return exp(-h / uH) * uH * min(a, sqrt(1.57 / uH) * 1.2); }
void main(){ vec3 d = normalize(vP); float b = dot(uC, d), cc = dot(uC, uC), D = b * b - (cc - uTop * uTop); if (D < 0.0) discard; float s = sqrt(D), t0 = max(-b - s, 0.0), t1 = -b + s; if (t1 < 0.0) discard;
  float G = b * b - (cc - 1.0); bool hit = false; if (G > 0.0) { float tg = -b - sqrt(G); if (tg > 0.0) { t1 = min(t1, tg); hit = true; } }
  vec3 bt = uRay + uMieC * uMie, ext = uRay + vec3(uMie) * 1.08; vec3 L = vec3(0.0), T = vec3(1.0); float mu = dot(d, uSun), pr = 0.0597 * (1.0 + mu * mu), g2 = uG * uG, pm = 0.0796 * (1.0 - g2) / pow(1.0 + g2 - 2.0 * uG * mu, 1.5);
  const int NS = 14; float prev = 0.0; float tm = clamp(-b, t0, t1);
  for (int i = 0; i < NS; i++) { float u = (float(i) + 1.0) / float(NS), t; if (hit) t = 1.0 - pow(1.0 - u, 2.2); else { float v = u * 2.0 - 1.0; t = 0.5 + 0.5 * sign(v) * pow(abs(v), 1.8); } float dt = (t - prev) * (t1 - t0), tc = t0 + (t + prev) * 0.5 * (t1 - t0); prev = t;
    vec3 p = uC + d * tc; float r = length(p), h = max(r - 1.0, 0.0), rho = exp(-h / uH), ms = dot(p, uSun) / r; float hz = sqrt(max(1.0 - 1.0 / (r * r), 0.0)), lit = smoothstep(-hz - 0.035, -hz + 0.05, ms); vec3 sT = exp(-ext * cd(h, ms)); vec3 st = ext * rho * dt; vec3 a = exp(-st);
    L += T * (1.0 - a) / max(ext, 1e-5) * (uRay * (pr + 0.03) + uMieC * uMie * (pm + 0.045)) * sT * lit; T *= a; }
  gl_FragColor = vec4(L * uTint * uGain * 3.0 * 3.4, 1.0 - dot(T, vec3(0.333))); }`;

// a shell of air for a globe of radius R (any units): light = direction to the light in world axes, uC = camera in globe radii
export function airShell(R, { H = 0.00133, top = 1.016, ray = [37, 86, 211], mie = 22, mieC = [1, 1, 1], g = 0.76, tint = [1, 1, 1], veil = true } = {}) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: veil ? THREE.OneMinusSrcAlphaFactor : THREE.OneFactor, vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: AF.replace('uniform float uH,', 'uniform float uV, uH,').replace('1.0 - dot(T, vec3(0.333))', 'uV * (1.0 - dot(T, vec3(0.333)))'),
    uniforms: { uV: { value: 1 }, uC: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uRay: { value: new THREE.Vector3(...ray) }, uMie: { value: mie }, uMieC: { value: new THREE.Vector3(...mieC) }, uTint: { value: new THREE.Vector3(...tint) }, uH: { value: H }, uTop: { value: top }, uG: { value: g }, uGain: { value: 1 } } });
  const o = new THREE.Mesh(new THREE.SphereGeometry(R * top * 1.02, 96, 48), m); o.frustumCulled = false; return o;
}
