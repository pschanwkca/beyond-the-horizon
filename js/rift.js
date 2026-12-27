// Beyond the Horizon · the ground opening, seen from a hundred kilometres up: three faults that run on while you watch, with the rock below showing.
// One pattern for the coast and for the globe round it. Kilometres from the launch pad, x east towards the hole, z south.
export const RIFT = `uniform float uRift;
float rh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float rv(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(rh(i), rh(i + vec2(1.0, 0.0)), f.x), mix(rh(i + vec2(0.0, 1.0)), rh(i + vec2(1.0, 1.0)), f.x), f.y); }
// fw: a pixel, in km. x: heat, y: broken ground, z: light on the ground beside it, w: steam
vec4 rift(vec2 q, float fw){ vec4 o = vec4(0.0); for (int i = 0; i < 4; i++) { float fi = float(i), sd = fi * 7.0; vec2 n = i == 0 ? vec2(0.940, 0.342) : i == 1 ? vec2(0.809, -0.588) : i == 2 ? vec2(0.342, 0.940) : vec2(0.985, 0.174); float off = i == 0 ? 205.0 : i == 1 ? 96.0 : i == 2 ? 34.0 : 410.0, s = dot(q, vec2(-n.y, n.x)), c = dot(q, n) - off;
    c += 60.0 * (rv(vec2(s * 0.0090, sd)) - 0.5) + 22.0 * (rv(vec2(s * 0.031, sd + 2.0)) - 0.5) + 7.0 * (rv(vec2(s * 0.093, sd + 3.0)) - 0.5) + 3.6 * (rv(vec2(s * 0.19, sd + 4.0)) - 0.5) + 1.5 * (rv(vec2(s * 0.71, sd + 5.0)) - 0.5) + 0.5 * (rv(vec2(s * 2.6, sd + 6.0)) - 0.5); c += 0.9 * (rv(q * 0.9 + sd) - 0.5) + 0.30 * (rv(q * 3.7 + sd) - 0.5);
    float g = clamp(uRift * (1.25 - 0.13 * fi) - 0.10 * fi, 0.0, 1.0), front = 12.0 + 420.0 * g * g, w = pow(g, 1.5) * (0.8 + 6.0 * pow(rv(vec2(s * 0.024, sd + 9.0)), 1.5)) * smoothstep(front, front * 0.45, abs(s + 30.0 - 40.0 * fi)); if (w < 0.004) continue;
    float a = abs(c), k = w / (w + fw), in_ = (1.0 - smoothstep(w * 0.45, w + fw, a)) * k, isl = smoothstep(0.52, 0.72, rv(q * 1.15 + sd + 3.0)) * smoothstep(0.5, 1.6, w); o.x = max(o.x, in_ * (0.50 + 0.65 * rv(q * 0.55 + sd)) * (1.0 - 0.85 * isl)); o.y = max(o.y, (1.0 - smoothstep(w * 0.9, w * 1.35 + 0.25 + fw, a)) * k); o.z += exp(-a / (w * 2.2 + 0.5)) * min(1.0, w) * k; float sm = rv(q * 0.16 + sd) * 0.6 + rv(q * 0.55 - sd) * 0.4; o.w = max(o.w, exp(-max(a - w * 0.6, 0.0) / (1.2 + w * 2.4)) * smoothstep(0.38, 0.70, sm) * min(1.0, w * 1.5)); }
  o.z = min(o.z, 1.2); return o; }
vec3 riftHot(float h){ return vec3(1.05, 0.17, 0.012) * smoothstep(0.02, 0.5, h) + vec3(1.5, 0.52, 0.07) * smoothstep(0.30, 0.85, h) + vec3(1.2, 0.95, 0.45) * smoothstep(0.75, 1.15, h); }
vec3 riftOver(vec3 col, vec4 r, vec3 light){ col = mix(col, col * 0.12, r.y); col += riftHot(r.x) + vec3(0.62, 0.17, 0.025) * r.z * 0.20; return mix(col, light * 0.34 + vec3(0.55, 0.17, 0.035) * r.z * 0.35, r.w * 0.62); }
`;
