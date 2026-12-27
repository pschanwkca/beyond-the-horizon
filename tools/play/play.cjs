// Plays the game by itself: opens every place, steps the clock, holds the keys, takes the pictures, times the frames and writes down every error.
//   node tools/play/play.cjs --root <game folder> --lib <folder holding node_modules> --out <folder> [--only a,b] [--jobs 3] [--size 960x540] [--fps]
// The clock and the dice are the script's own, so two versions of the game stand in the same moment when the pictures are taken.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), SCENES = require('./scenes.cjs');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, flag = (k) => process.argv.includes('--' + k);
const ROOT = path.resolve(arg('root', path.join(__dirname, '../..'))), LIB = path.resolve(arg('lib', '.')), OUT = path.resolve(arg('out', 'play-out')), JOBS = +arg('jobs', 3), [VW, VH] = arg('size', '960x540').split('x').map(Number), DT = 25;
const only = arg('only', ''), list = only ? only.split(',') : Object.keys(SCENES);
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.wasm': 'application/wasm', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; fs.readFile(path.join(ROOT, path.normalize(u)), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream' }); r.end(b); }); });

// runs in the page before anything else
function clock(o) {
  const pn = performance.now.bind(performance); window.__real = pn; let now = 1000, id = 0, q = [], seed = 1; const t0 = 1.77e12;
  performance.now = () => now; Date.now = () => t0 + now;
  window.__seed = (s) => { seed = s; }; Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  window.requestAnimationFrame = (f) => { q.push([++id, f]); return id; }; window.cancelAnimationFrame = (i) => { q = q.filter((x) => x[0] !== i); };
  window.__tick = (n) => { for (let i = 0; i < n; i++) { now += o.DT; const c = q; q = []; for (const [, f] of c) f(now); } };
  window.__bthDtMax = 0.05;
  for (const k in o.ls) localStorage.setItem('bth.' + k, JSON.stringify(o.ls[k]));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function play(browser, key) {
  const S = SCENES[key], res = { scene: key, errors: {}, shots: {}, ms: {} }, note = (t) => { t = t.replace(/\s+/g, ' ').slice(0, 400); res.errors[t] = (res.errors[t] || 0) + 1; };
  const page = await browser.newPage({ viewport: { width: VW, height: VH } }); let open = 0, lastNet = Date.now();
  page.on('console', (m) => { if (/error|warning/.test(m.type()) && !/GPU stall|net::ERR|AudioContext|GL_CLOSE_PATH_NV/.test(m.text())) note(m.text()); }); page.on('pageerror', (e) => note('PAGE ' + e.message));
  page.on('request', () => { open++; lastNet = Date.now(); }); const done = () => { open--; lastNet = Date.now(); }; page.on('requestfinished', done); page.on('requestfailed', done);
  await page.route('**/*', (rt) => {
    const u = rt.request().url(), m = u.match(/cdn\.jsdelivr\.net\/npm\/((?:@[^/]+\/)?[^@/]+)@[^/]+\/([^?]*)/);
    if (m) { const f = path.join(LIB, 'node_modules', m[1], m[2]); return fs.existsSync(f) ? rt.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) }) : (note('MISSING ' + u), rt.abort()); }
    if (/\/js\/gargantua\.js/.test(u)) { const t = fs.readFileSync(path.join(ROOT, 'js/gargantua.js'), 'utf8').replace(/(export function updateWanderer\([^)]*\) \{)/, '$1 if (window.__bthSkip && WANDERER.tex.value && !force) return;').replace(/(\n  render\(W, H, scale, o = \{\}\) \{)/, '$1 if (window.__bthSkip) return;'); return rt.fulfill({ contentType: 'text/javascript', body: t }); }
    return u.startsWith('http://localhost') ? rt.continue() : rt.abort();
  });
  const settle = async () => { for (let i = 0; i < 900; i++) { if (open <= 0 && Date.now() - lastNet > 1200 && (await page.evaluate(S.ready))) return; await sleep(200); } note('NEVER READY'); };
  try {
    await page.addInitScript(clock, { DT, ls: { q: 2, woke: true, fp: false, ...(S.cp2 ? { cp2: S.cp2 } : {}) } });
    await page.goto(`http://localhost:${server.address().port}/`, { waitUntil: 'load' }); await sleep(1500); await page.evaluate(() => { window.__bthSkip = true; window.__tick(2); });
    if (S.sol) await page.evaluate(async (o) => { const m = await import('./js/sol.js'); document.getElementById('title').classList.add('hidden'); document.body.classList.add('solsys'); const T = await import('three'); const cv = document.getElementById('c'); const R = window.__REN || new T.WebGLRenderer({ canvas: cv, antialias: false }); window.SOL = await m.startSol({ renderer: R, onExit() {}, onLand() {}, onSurvey() {}, onWorld() {}, ...o }); }, S.sol);
    else await page.evaluate(S.open, S.arg);
    await settle(); await page.evaluate(() => { window.__seed(7); window.__tick(4); }); await sleep(300);
    for (const s of S.shots) {
      if (s.set) await page.evaluate(`(() => { ${s.set} })()`); if (s.settle) await settle();
      for (const k of s.keys || []) await page.keyboard.down(k);
      let left = Math.max(0, Math.round(s.run * 1000 / DT) - 6); while (left > 0) { const n = Math.min(20, left); await page.evaluate((n) => window.__tick(n), n); left -= n; await sleep(5); }
      // the last frames are drawn: the black hole's picture gathers itself over a few of them
      const url = await page.evaluate(() => { window.__bthSkip = false; window.__tick(6); const c = document.getElementById(document.getElementById('game').classList.contains('hidden') ? 'c' : 'gc'); const u = c.toDataURL('image/png'); return u; });
      fs.writeFileSync(path.join(OUT, s.name + '.png'), Buffer.from(url.split(',')[1], 'base64')); res.shots[s.name] = true;
      if (flag('fps')) res.ms[s.name] = await page.evaluate(() => { const c = document.getElementById(document.getElementById('game').classList.contains('hidden') ? 'c' : 'gc'), g = c.getContext('webgl2'), px = new Uint8Array(4), real = window.__real, t = []; for (let i = 0; i < 7; i++) { const a = real(); window.__tick(1); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); t.push(real() - a); } return t.sort((a, b) => a - b)[3]; });
      await page.evaluate(() => { window.__bthSkip = true; }); for (const k of s.keys || []) await page.keyboard.up(k);
    }
  } catch (e) { note('STOPPED ' + e.message); }
  await page.close(); return res;
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); await new Promise((r) => server.listen(0, r)); const queue = [...list], all = [];
  const work = async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); while (queue.length) { const k = queue.shift(), a = Date.now(), r = await play(b, k); r.took = Math.round((Date.now() - a) / 1000); all.push(r); console.log(k, r.took + 's', Object.keys(r.shots).join(' '), Object.keys(r.ms).length ? JSON.stringify(r.ms) : ''); for (const e in r.errors) console.log('   !', r.errors[e], e); fs.writeFileSync(path.join(OUT, `report-${k}.json`), JSON.stringify(r, null, 1)); } await b.close(); };
  await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, work)); server.close();
})();
