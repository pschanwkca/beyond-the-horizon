// Beyond the Horizon · the score and the sounds: streams the pieces, loops them on their own tails, fades between places,
// ducks under voices, and keeps two layers of the descent in step. Nothing here ever throws: silence is the worst that can happen.
import { audio } from './audio.js';

const DIR = new URL('../snd/', import.meta.url).href;
const LEN = { theme: 64, fall_a: 64, fall_b: 64, still: 64, ice: 64, haze: 64, amber: 64, dust: 64, deep: 72, city: 48, horizon: 64 };
const get = (k, d) => { try { const v = localStorage.getItem('bth.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem('bth.' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } };
const bufs = new Map(); let bus = null, live = [], now = '', want = null, duckK = 1, fxBuf = null, fxIx = null, fxBus = null, timer = 0;
export const opts = { music: get('music', true), voice: get('voice', true) };

const fetchBuf = (f) => fetch(DIR + f).then((r) => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.arrayBuffer(); });
// decoded at a lower rate than the output: a third of the memory, and nothing in these files lives up there
const decode = (ab, ch, rate) => new Promise((res, rej) => { const c = audio.ctx(); let o; try { o = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(ch, 1, rate); } catch (e) { o = c; } const p = o.decodeAudioData(ab, res, rej); if (p && p.catch) p.catch(rej); });
function ready() { const c = audio.ctx(); if (!c) return false; if (!bus) { bus = c.createGain(); bus.gain.value = opts.music ? 0.95 : 0; bus.connect(audio.out()); fxBus = c.createGain(); fxBus.gain.value = 1; fxBus.connect(audio.out()); } return true; }
function piece(n) { if (bufs.has(n)) { const b = bufs.get(n); bufs.delete(n); bufs.set(n, b); return b; } const p = fetchBuf(n + '.mp3').then((ab) => decode(ab, 2, 32000)).catch((e) => { bufs.delete(n); console.warn('music', e.message || e); return null; }); bufs.set(n, p); while (bufs.size > 3) { const k = bufs.keys().next().value; if (live.some((l) => l.n === k)) { const v = bufs.get(k); bufs.delete(k); bufs.set(k, v); if (bufs.size <= 4) break; } else bufs.delete(k); } return p; }
function pump() { const c = audio.ctx(); if (!c) return; if (want && ready()) { const w = want; want = null; music.play(...w); } const t = c.currentTime; for (const l of live) { if (l.end && t > l.end) { l.g.disconnect(); l.src.forEach((s) => { try { s.stop(); } catch (e) { /* already */ } }); l.dead = true; continue; } if (l.next != null && t > l.next - 3 && !l.end) { const s = c.createBufferSource(); s.buffer = l.b; s.connect(l.g); s.start(Math.max(t, l.next)); l.src = l.src.slice(-1).concat(s); l.next += LEN[l.n]; } } live = live.filter((l) => !l.dead); }
function begin() { if (!timer) timer = setInterval(pump, 700); }

export const music = {
  // names: one piece, or several that belong together and start on the same beat
  async play(names, { fade = 4, gain = 1, layers = null } = {}) {
    begin(); names = [].concat(names); const key = names.join('+'); if (key === now) return; now = key; if (!opts.music) { return; }
    if (!ready()) { want = [names, { fade, gain, layers }]; now = ''; return; }
    const bs = await Promise.all(names.map(piece)); if (now !== key) return; const c = audio.ctx(), t0 = c.currentTime + 0.12; fadeOut(fade * 0.8);
    names.forEach((n, i) => { if (!bs[i]) return; const g = c.createGain(), lv = gain * (layers ? layers[i] : 1); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(lv, t0 + fade); g.connect(bus); const s = c.createBufferSource(); s.buffer = bs[i]; s.connect(g); s.start(t0); live.push({ n, key, b: bs[i], g, src: [s], next: t0 + LEN[n], end: 0, lv, base: gain }); });
  },
  layer(i, k, tc = 1.2) { const c = audio.ctx(); if (!c) return; const L = live.filter((l) => l.key === now && !l.end)[i]; if (L && Math.abs((L.k ?? -1) - k) > 0.02) { L.k = k; L.g.gain.cancelScheduledValues(c.currentTime); L.g.gain.setTargetAtTime(Math.max(0.0001, k * L.base), c.currentTime, tc); } },
  stop(fade = 3) { now = ''; want = null; fadeOut(fade); },
  duck(v) { const c = audio.ctx(); duckK = v === true ? 0.25 : v === false ? 1 : v; if (c && bus) bus.gain.setTargetAtTime((opts.music ? 0.95 : 0) * duckK, c.currentTime, 0.35); },
  on(v) { opts.music = v; put('music', v); const c = audio.ctx(); if (c && bus) bus.gain.setTargetAtTime(v ? 0.95 * duckK : 0, c.currentTime, 0.3); if (!v) { const k = now; music.stop(0.6); music.was = k; } else if (music.was) { const k = music.was.split('+'); music.was = ''; now = ''; music.play(k, { fade: 2 }); } },
  get name() { return now; }, warm(n) { if (audio.ctx() && opts.music) [].concat(n).forEach(piece); },
};
function fadeOut(f) { const c = audio.ctx(); if (!c) return; const t = c.currentTime; for (const l of live) { if (l.end) continue; l.g.gain.cancelScheduledValues(t); l.g.gain.setValueAtTime(Math.max(0.0001, l.g.gain.value), t); l.g.gain.linearRampToValueAtTime(0.0001, t + f); l.end = t + f + 0.1; l.next = null; } }

// ---- single sounds and beds ----
let fxP = null;
// some decoders keep the encoder's lead-in and some cut it off: find where the first sound really starts and move the index to match
function line(ix) { const d = fxBuf.getChannelData(0), on = ix._on || 0; let i = 0; while (i < d.length && Math.abs(d[i]) < 0.01) i++; const off = i / fxBuf.sampleRate - on, o = {}; for (const k in ix) if (k !== '_on') o[k] = Math.abs(off) < 0.25 ? [ix[k][0] + off, ...ix[k].slice(1)] : ix[k]; return o; }
export function loadFx() { return fxP || (fxP = Promise.all([fetchBuf('fx.mp3'), fetch(DIR + 'fx.json').then((r) => r.json())]).then(async ([ab, ix]) => { while (!audio.ctx()) await new Promise((r) => setTimeout(r, 250)); ready(); fxBuf = await decode(ab, 1, 24000); fxIx = line(ix); }).catch((e) => { fxP = null; console.warn('fx', e.message || e); })); }
let last = {};
export const fx = {
  play(name, { vol = 0.5, rate = 1, pan = 0, lp = 0, delay = 0, any = 0 } = {}) {
    const c = audio.ctx(); if (!c || !fxBuf) return false; if (any) { let i = Math.floor(Math.random() * any); if (i === last[name]) i = (i + 1) % any; last[name] = i; name += i; } const e = fxIx[name]; if (!e) return false;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = fxBuf; s.playbackRate.value = rate; g.gain.value = vol; let o = s; if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = 0.5; o.connect(f); o = f; } o.connect(g); let q = g; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); q = p; } q.connect(fxBus); s.start(c.currentTime + delay, e[0], e[1]); return true;
  },
  loop(name, { lp = 0, rate = 1 } = {}) {
    let s = null, g = null, f = null, v = 0, dead = false; const make = () => { const c = audio.ctx(); if (s || dead || !c || !fxBuf || !fxIx[name]) return; const e = fxIx[name]; s = c.createBufferSource(); s.buffer = fxBuf; s.loop = true; s.loopStart = e[0]; s.loopEnd = e[0] + e[1]; s.playbackRate.value = rate; g = c.createGain(); g.gain.value = 0; let o = s; if (lp) { f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); o = f; } o.connect(g); g.connect(fxBus); s.start(0, e[0] + Math.random() * e[1] * 0.5); };
    return { set(k, tc = 0.25, r) { if (k < 0.002 && !s) return; make(); if (!g) return; const c = audio.ctx(); if (Math.abs(k - v) > 0.004) { v = k; g.gain.setTargetAtTime(k, c.currentTime, tc); } if (r) s.playbackRate.setTargetAtTime(r, c.currentTime, 0.4); }, cut(hz) { if (f) f.frequency.setTargetAtTime(hz, audio.ctx().currentTime, 0.4); }, stop() { dead = true; if (s) { try { g.gain.setTargetAtTime(0, audio.ctx().currentTime, 0.2); s.stop(audio.ctx().currentTime + 1); } catch (e) { /* gone */ } } } };
  },
};

// ---- the ship's AI speaks aloud, in Cantonese, with whatever voice the device has ----
const syn = typeof window !== 'undefined' && window.speechSynthesis; let vox = null;
const find = () => { if (!syn) return; const L = syn.getVoices().filter((v) => /^(zh[-_]HK|yue)/i.test(v.lang)); vox = L.find((v) => /WanLung|Natural/i.test(v.name)) || L.find((v) => /enhanced|premium/i.test(v.name + v.voiceURI)) || L[0] || null; };
if (syn) { find(); try { syn.addEventListener('voiceschanged', find); } catch (e) { syn.onvoiceschanged = find; } }
export const voice = {
  get has() { return !!vox; },
  say(who, text) { if (!syn || !opts.voice || document.hidden || who !== '六分儀') { if (syn && who && who !== '六分儀') syn.cancel(); return; } if (!vox) find(); if (!vox) return; syn.cancel(); const u = new SpeechSynthesisUtterance(text.replace(/……/g, '，').replace(/[「」]/g, '')); u.voice = vox; u.lang = vox.lang; u.rate = 1.06; u.pitch = 0.82; u.volume = 0.85; u.onstart = () => music.duck(0.45); u.onend = u.onerror = () => music.duck(1); syn.speak(u); },
  hush() { if (syn) syn.cancel(); }, on(v) { opts.voice = v; put('voice', v); if (!v) this.hush(); },
};
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { const c = audio.ctx(); if (document.hidden) { voice.hush(); if (c && bus) bus.gain.setTargetAtTime(0, c.currentTime, 0.1); } else if (c && bus) { if (c.state === 'suspended') c.resume(); bus.gain.setTargetAtTime((opts.music ? 0.95 : 0) * duckK, c.currentTime, 0.4); } });
