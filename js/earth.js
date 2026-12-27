// Beyond the Horizon · Earth as it really looks from orbit (NASA Blue Marble day map, night lights,
// cloud cover), lit by the real Sun at dawn over the launch site, with the damage of the last day laid
// on top: smoke palls, wildfires, impact scars, and (in the finale) the tidal fault lines.
import * as THREE from 'three';
import { GLSL_NOISE } from './util.js';
import { SUN_DIR, COMPASS } from './doomsky.js';
import { MEDIUM, SKYMAP } from './atmos.js';
import { RIFT } from './rift.js';

let tex = null;
export function earthTextures() {
  if (tex) return tex;
  const L = new THREE.TextureLoader();
  const u = (f) => new URL('../tex/' + f, import.meta.url).href;
  const day = L.load(u('sol/earth.jpg')), night = L.load(u('earth_night.jpg')), clouds = L.load(u('sol/earth_x.jpg'));
  day.colorSpace = THREE.SRGBColorSpace; night.colorSpace = THREE.SRGBColorSpace;
  [day, night, clouds].forEach((t) => { t.anisotropy = 4; });
  tex = { day, night, clouds };
  return tex;
}

// launch site: NASA's east-coast pad, Cape Canaveral (28.5° N, 80.6° W)
export const SITE = { lat: 28.5, lon: -80.6 };
// the Sun at 06:21 local in April: rising a little north of east, 7° below the horizon at the pad
export const SUN_LOCAL = SUN_DIR;

// rotation that puts the launch site on top (+y), with local north turned to match the game's compass (see doomsky.js)
export function siteQuaternion() {
  const lat = SITE.lat * Math.PI / 180, u = (SITE.lon + 180) / 360, a = 2 * Math.PI * u;
  const P = new THREE.Vector3(-Math.cos(a) * Math.cos(lat), Math.sin(lat), Math.sin(a) * Math.cos(lat));   // SphereGeometry's own convention
  const E = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
  const N = new THREE.Vector3(Math.cos(a) * Math.sin(lat), Math.cos(lat), -Math.sin(a) * Math.sin(lat));
  const B = new THREE.Matrix4().makeBasis(E, P, N.clone().negate());   // local frame -> Earth's object frame
  const q = new THREE.Quaternion().setFromRotationMatrix(B.clone().invert());
  return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), COMPASS).multiply(q);   // world axes are turned against the compass
}

// air: the tables of js/atmos.js. The globe then sits in the same air as the coast in front of it, and leaves the sky over the coast to the real clouds
export function earthMaterial({ cracks = false, air = null } = {}) {
  const t = earthTextures();
  return new THREE.ShaderMaterial({
    uniforms: { ...(air ? { ...air, uPad: { value: new THREE.Vector3(0, 1, 0) }, uRift: { value: 0 }, uRX: { value: new THREE.Vector3(1, 0, 0) }, uRZ: { value: new THREE.Vector3(0, 0, 1) }, uL2K: { value: new THREE.Vector3(1, 1, 1) } } : {}), uDay: { value: t.day }, uNight: { value: t.night }, uClouds: { value: t.clouds }, uSun: { value: SUN_LOCAL.clone() }, uT: { value: 0 },
      uCrack: { value: 0 }, uStretch: { value: 0 }, uA: { value: new THREE.Vector3(0, 1, 0) }, uBreak: { value: 0 }, uTau: { value: 0 }, uL2: { value: new THREE.Vector3(0, 1, 0) }, uL2C: { value: new THREE.Vector3() }, uHz: { value: new THREE.Vector4(0, 0, 0, 0) } },
    vertexShader: `uniform float uStretch, uTau; uniform vec3 uA; varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec3 vWA; varying float vDc; varying vec3 vVw;
      void main(){ vUv = uv; vP = normalize(position);
        vec3 wn = normalize(mat3(modelMatrix) * normal); vN = wn;
        vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz; vec3 c = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vec3 r = wp - c;
        ${cracks ? 'r += uA * dot(r, uA) * uStretch - (r - uA * dot(r, uA)) * uStretch * 0.25; if (uTau > 0.0) { float a0 = dot(normalize(wp - c), uA) * 6.371; vec3 pe = r - uA * dot(r, uA); r = pe / (1.0 + 0.10 * uTau) + uA * (dot(r, uA) + a0 * 0.42 * uTau + step(0.0, a0) * 0.42 * uTau * uTau * smoothstep(-0.5, 6.4, a0)) + normalize(wp - c) * 0.10 * uTau; }' : ''}
        vWA = normalize(r); vDc = 0.0;
        gl_Position = projectionMatrix * viewMatrix * vec4(c + r, 1.0); vVw = c + r - cameraPosition; vDc = length(vVw); }`,
    fragmentShader: `${GLSL_NOISE} ${air ? MEDIUM + SKYMAP + RIFT + 'uniform vec3 uPad, uL2K, uRX, uRZ;' : ''} varying vec3 vVw; uniform sampler2D uDay, uNight, uClouds; uniform vec3 uSun, uA; uniform float uT, uCrack, uBreak; uniform vec3 uL2, uL2C; uniform vec4 uHz; varying float vDc;
      varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec3 vWA;
      void main(){
        float bk = 1.0; ${cracks ? 'if (uBreak > 0.0) { bk = fbm3(vP * 7.0) * 0.62 + vn3(vP * 23.0) * 0.38 + 0.12 * vn3(vP * 70.0) - uBreak * 1.05 - 0.02; if (bk < 0.0) discard; }' : ''}
        vec3 N = normalize(vN);
        float l = dot(N, uSun);
        float dayK = smoothstep(-0.08, 0.18, l);
        vec3 day = texture2D(uDay, vUv).rgb;
        vec3 col = day * (0.025 + 1.1 * max(l, 0.0));
        float landK = smoothstep(-0.02, 0.06, day.r + day.g - 2.0 * day.b);   // ocean is blue-dominant in the Blue Marble map
        // the last day: palls of smoke over burning land, scorched patches
        float smoke = smoothstep(0.6, 0.85, fbm3(vP * 9.0 + 2.0)) * 0.35 * (0.3 + 0.7 * landK);
        col = mix(col, vec3(0.18, 0.13, 0.1) * (0.04 + 1.1 * max(l, 0.0)), smoke);
        float cl = texture2D(uClouds, vUv + vec2(uT * 0.0000015, 0.0)).r; ${air ? 'cl *= smoothstep(120.0, 210.0, acos(clamp(dot(N, uPad), -1.0, 1.0)) * RG);' : ''}
        ${air ? 'float cf = length(fwidth(vP)) * RG, ck = 1.0 - smoothstep(4.0, 26.0, cf), rf = 0.0; if (ck > 0.0) { float c1 = fbm3(vP * 260.0), c2 = fbm3(vP * 900.0 + 3.0), c3 = c1 * 0.62 + c2 * 0.38; float d = cl + (c3 - 0.5) * 1.5 * smoothstep(0.03, 0.40, cl); rf = (c3 - 0.5) * ck; cl = mix(cl, smoothstep(0.16, 0.62, d) * (0.62 + 0.5 * c2), ck); }' : ''}
        col = mix(col, vec3(0.95, 0.95, 0.97) * (0.025 + 1.05 * max(l, 0.0)), cl * 0.9);
        // sunrise/sunset band: the light reddens along the terminator
        col *= mix(vec3(1.0), vec3(1.0, 0.62, 0.42), smoothstep(0.28, 0.0, abs(l)) * dayK * 0.6);
        // night side: half the grids have failed; fires and impact glows everywhere
        float nl = pow(texture2D(uNight, vUv).r, 1.9);
        float alive = smoothstep(0.40, 0.60, fbm3(vP * 160.0));                     // failed grids go out in soft regions
        float grain = 0.45 + 1.1 * vn3(vP * 2600.0) * vn3(vP * 900.0 + 4.0) * 2.0;    // break the map's pixels into towns
        col += vec3(1.0, 0.66, 0.34) * nl * grain * alive * (1.0 - dayK) * 0.55 * (1.0 - cl * 0.8);
        // the Wanderer's own light, low and warm, raking across cloud tops and coasts
        if (uL2C.x > 0.0) { float l2 = dot(N, uL2), w2 = smoothstep(-0.02, 0.10, l2); float dens = cl; float relief = clamp(1.0 + (texture2D(uClouds, vUv).r - texture2D(uClouds, vUv + vec2(0.0012, 0.0006)).r) * 5.0${air ? ' + rf * 1.8' : ''}, 0.3, 2.2);
          vec3 g2 = mix(vec3(0.010, 0.017, 0.024), day * 0.75 + 0.012, landK); col += uL2C * (g2 * (l2 * 0.9 + 0.16) + vec3(0.80) * dens * relief * (l2 * 0.75 + 0.20)) * w2 * (1.0 - smoke * 0.6); ${air ? 'col += (uL2K - uL2C) * vec3(0.80) * dens * relief * (l2 * 0.75 + 0.20) * w2;' : ''} }
        vec3 fp = vP * 900.0; vec3 ff = fract(fp) - 0.5 - (vec3(h13(floor(fp) + 1.0), h13(floor(fp) + 2.0), h13(floor(fp) + 3.0)) - 0.5) * 0.5;
        float fire = step(0.986, h13(floor(fp))) * exp(-dot(ff, ff) * 60.0) * (1.0 - cl) * landK;
        col += vec3(1.0, 0.42, 0.1) * fire * mix(0.5, 1.6, 1.0 - dayK);
        ${cracks ? `float r1 = 1.0 - abs(fbm3(vP * 5.0) * 2.0 - 1.0), r2 = 1.0 - abs(fbm3(vP * 13.0 + 7.0) * 2.0 - 1.0);
        float pull = abs(dot(vWA, uA));
        // fault lines: thin at first, opening where the tide pulls hardest (facing and opposite the hole)
        float crack = smoothstep(0.992 - 0.014 * uCrack, 0.999, max(r1, r2 * 0.96)) * smoothstep(0.0, 0.35, uCrack - (1.0 - pull) * 0.6);
        col = mix(col, col * 0.4, smoothstep(0.6, 1.0, uCrack) * pull * 0.5);                   // dust thrown up dims the surface
        col += vec3(1.0, 0.32, 0.06) * crack * (0.5 + 1.1 * uCrack);
        col += vec3(0.5, 0.1, 0.02) * uCrack * uCrack * 0.08 * pull;` : ''}
        ${cracks ? 'if (uBreak > 0.0) { float eg = smoothstep(0.05, 0.0, bk); col = col * (1.0 - 0.8 * eg) + vec3(1.6, 0.55, 0.10) * eg * eg * 1.5; }' : ''}
        ${air ? 'if (uRift > 0.0 && dot(N, uPad) > 0.86) { vec2 q = vec2(dot(N, uRX), dot(N, uRZ)) * RG; vec2 fx = fwidth(q); col = riftOver(col, rift(q, max(fx.x, fx.y)), uL2C * 0.45 + 0.02); }' : ''}
        ${air ? 'col = airOver(col, normalize(vVw), vDc, 0.0, 1.0);' : 'col = mix(col, uHz.rgb, 1.0 - exp(-vDc * uHz.w));'}
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

// a thin blue shell: Rayleigh-scattered sunlight on the limb, reddening at the terminator
export function atmosphereMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uCam: { value: new THREE.Vector3() }, uSun: { value: SUN_LOCAL.clone() }, uK: { value: 1 } },
    vertexShader: 'varying vec3 vN; varying vec3 vW; void main(){ vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vN; varying vec3 vW; uniform vec3 uCam, uSun; uniform float uK;
      void main(){ vec3 V = normalize(uCam - vW); float f = pow(1.0 - abs(dot(-vN, V)), 2.6);
        float l = dot(normalize(vN), uSun);
        vec3 c = mix(vec3(0.35, 0.6, 1.0), vec3(1.0, 0.5, 0.25), smoothstep(0.35, -0.05, l)) * smoothstep(-0.3, 0.15, l);
        gl_FragColor = vec4(c * f * 1.0 * uK, f); }`,
  });
}
