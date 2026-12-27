// Beyond the Horizon · lips. A line of Cantonese is a row of syllables: each opens with the lips, teeth or tongue somewhere, holds a vowel, and may close again.
// js/lips.js knows, for every character in the script, which three mouths that is (tools/lips.py). cue() starts a line; mouthOf() says what the face does now.
import { LIPS } from './lips.js';

export const VIS = ['PP', 'FF', 'TH', 'DD', 'KK', 'CH', 'SS', 'nn', 'RR', 'aa', 'E', 'I', 'O', 'U'], CODE = 'pfhdkcsnraeiou';
const NAME = { 維加: 'vega', 萊拉: 'lyra' }, now = {}, at = new Map(); let T = 0;
for (let i = 0; i + 3 < LIPS.length; i += 4) at.set(LIPS[i], LIPS.slice(i + 1, i + 4));
const PAUSE = { '，': 0.24, '、': 0.16, '。': 0.42, '？': 0.42, '！': 0.36, '…': 0.30, '：': 0.2, '　': 0.12 };

// who speaks (the name on the subtitle), what, and for how long the line stands on the screen
export function cue(who, text, dur) {
  const n = NAME[who]; if (!n) return; const K = []; let t = 0.10, rate = 0.215;
  const add = (c, a, b, k) => { const i = CODE.indexOf(c); if (i >= 0) K.push([a, b, VIS[i], k]); };
  for (const ch of text) { const p = PAUSE[ch]; if (p) { t += p; continue; } const s = at.get(ch); if (!s) { if (/[0-9A-Za-z]/.test(ch)) { add('e', t, t + 0.12, 0.6); t += 0.15; } continue; } const d = rate * (0.88 + 0.24 * Math.abs(Math.sin(t * 7.3)));
    add(s[0], t - 0.035, t + 0.075, s[0] === 'p' || s[0] === 'f' ? 1 : 0.65); add(s[1], t + 0.045, t + d * 0.86, 0.95); add(s[2], t + d * 0.66, t + d + 0.03, s[2] === 'p' ? 1 : 0.6); t += d; }
  const k = t > dur - 0.35 ? (dur - 0.35) / t : 1; if (k < 1) for (const q of K) { q[0] *= k; q[1] *= k; } now[n] = { K, t: 0, end: t * k, on: true };
}
export function hush(who) { if (who) delete now[NAME[who] || who]; else for (const k in now) delete now[k]; }
export const speaking = (who) => { const s = now[who]; return !!(s && s.on); };

const W = {};
// the mouth of `who` this frame. jaw: how far a scene without words wants it open (0..1)
export function mouthOf(who, t, dt, jaw = 0, st = {}) {
  const w = W[who] || (W[who] = Object.fromEntries([...VIS.map((v) => ['v_' + v, 0]), ['jaw', 0]])), s = now[who], want = {};
  if (s && s.on) { if (s.last !== t) { s.t += dt; s.last = t; } if (s.t > s.end + 0.1) s.on = false; for (const [a, b, v, k] of s.K) { if (s.t < a - 0.05 || s.t > b + 0.06) continue; const u = Math.min((s.t - a + 0.05) / 0.07, (b + 0.06 - s.t) / 0.08, 1); want[v] = Math.max(want[v] || 0, k * Math.max(0, u)); } }
  const k = 1 - Math.exp(-28 * dt), amp = st.voice ?? 0.85; for (const v of VIS) { const n = 'v_' + v; w[n] += ((want[v] || 0) * amp - w[n]) * k; } w.jaw += ((s ? 0 : jaw * 0.7) - w.jaw) * k; return w;
}
