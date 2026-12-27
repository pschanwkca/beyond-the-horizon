// Beyond the Horizon · the Milky Way itself: a photograph of the whole sky (ESO/S. Brunier, eso0932a, CC BY 4.0), cleared of the stars the game draws from the
// catalogue and pinned to them within a sixteenth of a degree (tools/sky/milky.py). One picture for every sky in the game: Earth's, Mars's, the windows of 晨星號.
import * as THREE from 'three';

let tex = null;
export function milkyTex() { if (tex) return tex; tex = new THREE.TextureLoader().load(new URL('../tex/sol/milky.webp', import.meta.url).href); tex.colorSpace = THREE.NoColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; return tex; }
// right ascension, declination of the galaxy's three axes: its north pole, its centre, and ninety degrees along it (Cygnus)
export const GALAXY = { P: [192.859, 27.128], C: [266.405, -28.936], X: [318.004, 48.330] };
export const milkyUniforms = (to) => ({ uMW: { value: milkyTex() }, uGP: { value: to(...GALAXY.P) }, uGC: { value: to(...GALAXY.C) }, uGX: { value: to(...GALAXY.X) } });
export const MILKY = `uniform sampler2D uMW; uniform vec3 uGP, uGC, uGX; vec3 milky(vec3 d){ float b = asin(clamp(dot(d, uGP), -1.0, 1.0)); if (abs(b) > 0.872) return vec3(0.0); vec3 c = texture2D(uMW, vec2(0.5 - atan(dot(d, uGX), dot(d, uGC)) * 0.15915494, 0.5 + b * 0.57295780)).rgb; return c * c; }`;
