// Footsteps, breath, ice, wind, engines, and the way this game loops and fades its music. All sounds are original and made from code.
//
//   import { Sound } from './kit/sound.js';
//   const s = new Sound(); addEventListener('pointerdown', () => s.start(), { once: true });     // browsers want a touch first
//   s.play('rock', { any: 5, vol: 0.4, rate: 0.95 + Math.random() * 0.1 });   // any: pick one of rock0 … rock4, never the same twice
//   const wind = s.loop('bed_mars'); wind.set(0.3); wind.set(0);              // s.names lists everything
//   s.music('dust', { fade: 4 }); s.music(null);                               // one of this game's pieces; for a new game write its own with tools/score
//
// Needs snd/. To make new music or sounds for another game: tools/score/score.py and fx.py. A piece is a list of notes in Python,
// rendered in about 20 seconds; keep one small rhythm or tune that belongs to that game's story and grow everything from it.
const DIR = new URL('../snd/', import.meta.url).href;
export class Sound {
  constructor() { this.c = null; this.names = []; this.last = {}; this.now = null; this.v = 1; }
  async start() { if (this.c) { this.c.resume(); return this; } const c = this.c = new (window.AudioContext || window.webkitAudioContext)(), lim = c.createDynamicsCompressor(); lim.threshold.value = -6; lim.ratio.value = 12; lim.connect(c.destination); this.out = c.createGain(); this.out.connect(lim);
    const [ab, ix] = await Promise.all([fetch(DIR + 'fx.mp3').then((r) => r.arrayBuffer()), fetch(DIR + 'fx.json').then((r) => r.json())]); this.b = await new Promise((a, e) => c.decodeAudioData(ab, a, e)); const d = this.b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < 0.01) i++; let off = i / this.b.sampleRate - (ix._on || 0); if (Math.abs(off) > 0.25) off = 0; this.ix = {}; for (const k in ix) if (k !== '_on') this.ix[k] = [ix[k][0] + off, ix[k][1]]; this.names = Object.keys(this.ix); return this; }
  volume(v) { this.v = v; if (this.c) this.out.gain.setTargetAtTime(v, this.c.currentTime, 0.2); }
  play(n, { vol = 0.5, rate = 1, pan = 0, delay = 0, any = 0 } = {}) { if (!this.ix) return; if (any) { let i = Math.floor(Math.random() * any); if (i === this.last[n]) i = (i + 1) % any; this.last[n] = i; n += i; } const e = this.ix[n]; if (!e) return; const c = this.c, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); s.buffer = this.b; s.playbackRate.value = rate; g.gain.value = vol; if (p.pan) p.pan.value = pan; s.connect(g); g.connect(p); p.connect(this.out); s.start(c.currentTime + delay, e[0], e[1]); }
  loop(n) { let s, g; return { set: (v, t = 0.4) => { if (!this.ix || !this.ix[n]) return; const c = this.c; if (!s) { const e = this.ix[n]; s = c.createBufferSource(); s.buffer = this.b; s.loop = true; s.loopStart = e[0]; s.loopEnd = e[0] + e[1]; g = c.createGain(); g.gain.value = 0; s.connect(g); g.connect(this.out); s.start(0, e[0]); } g.gain.setTargetAtTime(v, c.currentTime, t); }, stop: () => { if (s) s.stop(this.c.currentTime + 1); } }; }
  async music(n, { fade = 4, gain = 0.8 } = {}) { const c = this.c; if (!c) return; const o = this.now; if (o) { o.g.gain.setTargetAtTime(0, c.currentTime, fade / 3); clearInterval(o.t); setTimeout(() => o.src.forEach((s) => { try { s.stop(); } catch (e) { /* done */ } }), fade * 1500); } this.now = null; if (!n) return; const len = { deep: 72, city: 48 }[n] || 64, b = await fetch(DIR + n + '.mp3').then((r) => r.arrayBuffer()).then((ab) => new Promise((a, e) => c.decodeAudioData(ab, a, e))), g = c.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(gain, c.currentTime, fade / 3); g.connect(this.out); const m = this.now = { g, src: [], next: c.currentTime + 0.1 };
    const go = () => { while (m.next < c.currentTime + 4) { const s = c.createBufferSource(); s.buffer = b; s.connect(g); s.start(m.next); m.src.push(s); if (m.src.length > 3) m.src.shift(); m.next += len; } }; go(); m.t = setInterval(go, 1500); }      // each round rings out over the start of the next
}
