// Beyond the Horizon · anywhere else: when you come down where nobody has measured the ground closely, it is made from the photograph taken from
// orbit and from the kind of ground that world has, at the true place, under the Sun as it stands there at that moment. The screen says so.
import { SITES } from './sites.js';
const DEG = (v, a, b) => `${v < 0 ? b : a} ${Math.abs(v).toFixed(1)}°`;
const M = SITES.moon, E = SITES.europa, dirt = (o) => ({ ...M, macro: [], setup: null, elev: null, dents: [], keep: [], exposure: 1.0, sky: ['jupiter', 'io', 'europa', 'ganymede', 'callisto', 'saturn', 'earth'], skyGain: 1.0, ...o });
const BASE = {
  ganymede: dirt({ body: 'ganymede', name: '木衛三　加尼美德', R: 2631200, g: 1.428, temp: '−160°C', press: '幾乎真空', sunC: [2.0, 1.97, 1.9], suitK: 0.6, rock: { ...E.rock, color: [0.34, 0.33, 0.31], dust: [0.36, 0.35, 0.33] }, dust: { color: [0.32, 0.31, 0.29], drag: 0 }, bounce: [0.2, 0.195, 0.185] }),
  callisto: dirt({ body: 'callisto', name: '木衛四　卡利斯托', R: 2410300, g: 1.236, temp: '−140°C', press: '幾乎真空', sunC: [2.7, 2.62, 2.5], suitK: 0.5, dust: { color: [0.17, 0.155, 0.14], drag: 0 } }),
};
export const wildBase = (body) => BASE[body] || SITES[body];
export function wildSite(body, lat, lon) {
  const B = wildBase(body); return { ...B, lat, lon, place: `${DEG(lat, '北緯', '南緯')}　${DEG(lon, '東經', '西經')}`, wild: true, macro: [], org: [0, 0], layers: B.layers.map(({ not, ...l }) => l), dents: [], keep: [], setup: null, elev: null, sunAt: null, relief: null, target: [0, 0, 0], uniforms: {}, lamps: true, rock: { ...B.rock, dark: true } };
}
