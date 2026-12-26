// Beyond the Horizon · what there is to do on each world: something people left, something only this place can show you,
// and a recording Lyra made when she planted her relay mast here.
import * as THREE from 'three';
import * as P from './props.js';
import { hologram, inner } from './holo.js';
import { clamp, damp, lerp, smooth, mulberry } from '../util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), $ = (id) => document.getElementById(id);
export const LOGS = {
  moon: ['3372 年　22 歲', [['萊拉', '哥，收唔收到？我第一支中繼樁，插好喇。'], ['萊拉', '師傅話月球練手最好，插錯都仲有人可以過嚟鬧你。'], ['萊拉', '呢度啲腳印過咗一千四百年都仲喺度。冇風，冇雨。冇嘢會忘記你。'], ['萊拉', '你試飛嗰日我唔喺度。呢段當係補返俾你。飛得靚啲。']]],
  mercury: ['3373 年　23 歲', [['萊拉', '水星一日長過佢嘅一年。你唔使瞓，我知你會話啱晒你。'], ['萊拉', '日出喺度行得好慢，慢過人行路。我哋成隊人一路向西行，太陽就一路追唔到。'], ['萊拉', '我諗，如果人可以一直咁行，係咪就唔使等天光，亦唔使講再見？'], ['萊拉', '……隊長話我發噏風。但係佢行得慢咗。']]],
  venus: ['3374 年　24 歲', [['萊拉', '你聽唔聽到？呢度講嘢，聲音係沉嘅。好似喺水底講嘢噉。'], ['萊拉', '以前啲人話金星係地球嘅孖生姊妹。同一個大細，同一個開頭。'], ['萊拉', '佢只係行近咗太陽少少，就變成咁。'], ['萊拉', '哥，屋企嗰度……大家有冇諗過，有啲嘢燒咗就返唔到轉頭？']]],
  io: ['3376 年　26 歲', [['萊拉', '艾奧個地面會郁。木星一拉，成個月球就漲起一百米，然後又縮返。'], ['萊拉', '四十二個鐘一次。佢就係咁俾人搓到熔咗。'], ['萊拉', '師傅上個月走咗。佢教我點樣聽雜訊：唔好搵聲，搵節奏。'], ['萊拉', '我喺呢度聽到一段節奏。好似有人敲門。六分儀話係岩漿。我冇作聲。']]],
  europa: ['3377 年　27 歲', [['萊拉', '冰下面個海，深過地球任何一個海。黑到冇一個字可以形容。'], ['萊拉', '艾奧嗰段敲門聲，喺度又有。慢咗，但係同一段。'], ['萊拉', '我敲返佢。用腳敲咗三下冰。'], ['萊拉', '……哥。佢等咗一陣，敲返我三下。']]],
  enceladus: ['3378 年　28 歲', [['萊拉', '呢度得五百公里咁細，輕到你跳起，有時間食完一餐飯先落返嚟。'], ['萊拉', '佢將自己個海噴咗出太空。啲冰粒飛到土星嗰邊，變成咗一個環。'], ['萊拉', '你記唔記得細個嗰陣，媽話細路哥唔好亂咁跳？'], ['萊拉', '我啱啱跳咗上三十米。我好想佢見到。']]],
  titan: ['3379 年　29 歲', [['萊拉', '落緊雨。啲雨點大過彈珠，但係落得好慢，好似有人撳住咗時間。'], ['萊拉', '我企喺岸邊，聽住浪。除咗地球，全太陽系得呢度有浪聲。'], ['萊拉', '火星中繼站話要一個人長駐。冇人想去，因為去咗就好難返屋企。'], ['萊拉', '但係如果冇人坐喺中間，兩邊嘅人就永遠聽唔到對方。']]],
  triton: ['3380 年　30 歲', [['萊拉', '最遠嗰支，插好喇。太陽喺度只係一粒好光嘅星。'], ['萊拉', '我講呢句嘢，要四個鐘先去到你嗰度。你答我，又四個鐘。'], ['萊拉', '我決定咗去火星嗰個站。以後邊個喺邊度，我都可以幫佢哋搭返條線。'], ['萊拉', '哥，你去到幾遠都好，都要記得答我。遲啲都唔緊要。']]],
};
// what he says after each recording. None of it sounds quite right, and by the last mast you know why.
const AFTER = {
  moon: [['維加', '佢講試飛嗰日……我冇印象。'], ['六分儀', '唔記得都正常。慢慢嚟。']],
  mercury: [['維加', '好光。光到好唔舒服。'], ['六分儀', '你慣咗黑。']],
  venus: [['維加', '重啲好。重先似屋企。'], ['六分儀', '……你係第一個噉講嘅人。']],
  europa: [['維加', '佢敲嗰三下，好細聲。'], ['六分儀', '錄音冇錄到聲量。你點知？'], ['維加', '……估嘅啫。']],
  enceladus: [['維加', '呢度個海，淺好多。'], ['六分儀', '你未落過去。']],
  titan: [['維加', '有人坐喺中間，兩邊先聽到對方。'], ['六分儀', '係。佢就係坐喺中間嗰個。']],
};
const done = (ctx, k) => { const s = ctx.store.get('world', {}); s[ctx.S.body] = { ...(s[ctx.S.body] || {}), [k]: 1 }; ctx.store.set('world', s); };
export const progress = (store) => store.get('world', {});

// Lyra's mast with a recording in it
export function relay(ctx, x, z, { yaw = 0, onDone } = {}) {
  const L = LOGS[ctx.S.body], g = P.mast(ctx.S.dust.color.map((v) => v * 1.0)); g.position.set(x, ctx.T.height(x, z), z); g.rotation.y = yaw; ctx.near.add(g); ctx.solid.push({ x, z, r: 0.5, y1: g.position.y + 3 }); let heard = false, playing = 0;
  const m = ctx.mark({ x, z, y: g.position.y + 3.3, name: '萊拉嘅中繼樁', cls: 'log', hide: 7 });
  const hx = x + Math.sin(yaw + 0.9) * 1.9, hz = z + Math.cos(yaw + 0.9) * 1.9, holo = hologram(ctx, hx, hz);
  const th = ctx.thing({ x, y: g.position.y, z, r: 3.2, label: '聽錄音', act() { if (playing > 0) return; ctx.audio.tone(880, 0.1, 0.05); setTimeout(() => ctx.audio.tone(1320, 0.16, 0.05), 130); ctx.ui.clear(); ctx.ui.say('六分儀', `中繼樁有一段舊錄音。${L[0]}。`, 3); L[1].forEach((l) => ctx.ui.say(l[0], l[1])); const len = (a) => a.reduce((q, l) => q + Math.max(2.8, l[1].length * 0.16 + 1.2), 0); playing = 3 + len(L[1]); th.on = false; setTimeout(() => holo.show(true), 1200); setTimeout(() => { holo.show(false); th.on = true; }, playing * 1000 + 300); th.label = '再聽一次'; if (!heard) { heard = true; done(ctx, 'log'); m.el.classList.add('done'); m.el.classList.remove('log'); const A = AFTER[ctx.S.body] || []; A.forEach((l) => ctx.ui.say(l[0], l[1])); setTimeout(() => onDone && onDone(), (playing + len(A)) * 1000 + 600); } } });
  ctx.tick.push((dt, t) => { playing = Math.max(0, playing - dt); g.userData.blink(t, playing > 0 ? 1.6 : 1); g.userData.dish.rotation.y = 0.5 + Math.sin(t * 0.05) * 0.5; });
  return { g, m, th, get heard() { return heard; } };
}
// something to look at closely
export function look(ctx, x, z, name, title, text, { up = 2.4, r = 4, y = null, src = '', on } = {}) { const Y = y ?? ctx.T.height(x, z); const m = ctx.mark({ x, z, y: Y + up, name }); return { m, th: ctx.thing({ x, y: Y, z, r, label: '睇' + name, act() { m.el.classList.add('done'); done(ctx, name); ctx.audio.tone(990, 0.09, 0.045); ctx.ui.card(`<h3>${title}</h3>${text.map((p) => `<p>${p}</p>`).join('')}${src ? `<small>${src}</small>` : ''}<button data-x>收起</button>`); on && on(); } }) }; }

// ---------------- 月球 ----------------
export async function moon(ctx) {
  const { S, T, near, ui, st, once, hero } = ctx, D = [0.105, 0.102, 0.096], H = (x, z) => T.height(x, z);
  const set = (g, x, z, ry = 0, dy = 0) => { g.position.set(x, H(x, z) + dy, z); g.rotation.y = ry; near.add(g); return g; };
  const lm = set(await P.lunarModule(D), 0, 0, 0.6, -0.16); { const s = T.slope(0, 0, 4); lm.rotation.x = s.z * 0.8; lm.rotation.z = -s.x * 0.8; } ctx.solid.push({ x: 0, z: 0, r: 3.0, y1: lm.position.y + 2.6 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6 + Math.PI / 4 * 0; ctx.solid.push({ x: Math.sin(a) * 4.1, z: Math.cos(a) * 4.1, r: 0.5, y1: lm.position.y + 0.5 }); }
  set(P.flag(D), 9.5, 7.5, -0.9); const rv = set(P.rover(D), 74, -9, 2.5, 0.02); { const s = T.slope(74, -9, 2); rv.rotation.z = -s.x * 0.5; } ctx.solid.push({ x: 74, z: -9, r: 1.5, y1: rv.position.y + 1.2 });
  const rr = set(P.retro(D), -58, 34, 0.4); void rr; relay(ctx, -132, 58, { yaw: 0.6, onDone: () => { ui.obj('想返去就一直飛上去。月溪喺西面，值得去睇。'); ui.say('六分儀', '跟住西面飛兩公里，就係哈德利月溪。三百米深，三十幾億年前嘅岩漿挖出嚟。', 5.2); } });
  // the astronauts' own tracks between the things they set up
  const walkT = (ax, az, bx, bz, k = 1) => { const d = Math.hypot(bx - ax, bz - az), n = Math.floor(d / 0.62), yw = Math.atan2(bx - ax, bz - az); for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, u = i / n, w = Math.sin(u * 9) * 0.6; ctx.dust.print(ax + (bx - ax) * u + Math.cos(yw) * (0.12 * s + w) + (Math.random() - 0.5) * 0.08, az + (bz - az) * u - Math.sin(yw) * (0.12 * s + w), yw + s * 0.08, 0.7 * k); } };
  walkT(3.6, 4.6, 9.3, 8.6); walkT(4.2, 3.2, 30, -4); walkT(-3, 4.4, -26, 17);
  look(ctx, 0, 0, '登月艙', '獵鷹號嘅下半截', ['1971 年 7 月 30 日，斯科特同艾爾文搭佢落嚟。佢哋住咗三日，跟住用下半截做發射台，坐上半截走咗。', '呢度嘅溫度喺 −170°C 到 120°C 之間來回咗超過六百次，金色薄膜都仲喺度。冇空氣，冇鏽。'], { up: 4.2, r: 6.2, src: '阿波羅 15 號，北緯 26.1°，東經 3.6°' });
  look(ctx, 74, -9, '月球車', '第一架喺另一個世界行嘅車', ['摺埋嘅時候細過一張床，喺月球攤開。佢行咗大約 28 公里，最遠去到登月艙五公里外。', '車泊喺度，攝影機對住登月艙，直播咗佢哋離開。'], { up: 2.4, r: 3.4 });
  look(ctx, -58, 34, '反射鏡', '到而家都仲用緊嘅儀器', ['三百粒角錐鏡，光由邊個方向嚟，就由邊個方向返去。', '地球射一束激光過嚟，等兩秒半就收返，計到月球每年離開地球 3.8 厘米。'], { up: 1.4, r: 3 });
  // Scott's experiment: a hammer and a feather, no air
  const hx = 13.5, hz = -6, hy = H(hx, hz), { hammer, feather } = P.hammerFeather(); near.add(hammer, feather); let ph = 0, t0 = 0; const rest = () => { hammer.position.set(hx - 0.1, hy + 0.03, hz); hammer.rotation.set(Math.PI / 2, 0, 0.4); feather.position.set(hx + 0.24, hy + 0.02, hz + 0.1); feather.rotation.set(-Math.PI / 2 + 0.1, 0, 0.8); }; rest();
  const hm = ctx.mark({ x: hx, z: hz, y: hy + 1.2, name: '鎚同羽毛', hide: 4 });
  const ht = ctx.thing({ x: hx, y: hy, z: hz, r: 3, label: '一齊放手', act() { if (ph) return; ph = 1; t0 = st.t; ht.on = false; hm.el.classList.add('done'); done(ctx, 'drop'); ui.clear(); ui.say('六分儀', '左手一把鎚，右手一條羽毛。冇空氣，你估邊樣跌得快啲？', 4.2); } });
  ctx.tick.push((dt) => { if (!ph) return; const u = st.t - t0, hd = hero.st, f = V(Math.sin(hd.yaw), 0, Math.cos(hd.yaw)), r = V(f.z, 0, -f.x), base = st.pos; if (u < 4.6) { st.frozen = true; const k = smooth(0.2, 1.4, u); hammer.position.copy(base).addScaledVector(f, 0.52).addScaledVector(r, -0.34).setY(lerp(hy + 0.1, base.y + 1.36, k)); feather.position.copy(base).addScaledVector(f, 0.52).addScaledVector(r, 0.34).setY(lerp(hy + 0.1, base.y + 1.42, k)); hammer.rotation.set(0, hd.yaw, Math.PI / 2); feather.rotation.set(0, hd.yaw + 1.2, 1.4); ctx.ph = { p0: hammer.position.y, p1: feather.position.y }; }
    else { const s = u - 4.6, fall = 0.5 * S.g * s * s; hammer.position.y = Math.max(hy + 0.04, ctx.ph.p0 - fall); feather.position.y = Math.max(hy + 0.04, ctx.ph.p1 - fall); if (hammer.position.y <= hy + 0.05 && once('hf')) { ui.say('六分儀', '同一刻落地。伽利略冇講錯。', 3.2); ctx.dust.step(hammer.position.x, hammer.position.z, 0, 0.6); ctx.audio.burst(180, 0.1, 0.1, 'lowpass'); } if (s > 3.2) { ph = 0; st.frozen = false; ht.on = true; ht.label = '再試一次'; delete st.once.hf; } } });
  ctx.poses.push((dt, r) => { if (ph && st.t - t0 < 5.4) { const k = smooth(0.2, 1.4, st.t - t0) * (1 - smooth(4.7, 5.4, st.t - t0)); for (const a of [r.armL, r.armR]) { a.sh.rotation.x = lerp(a.sh.rotation.x, -1.15, k); a.el.rotation.x = lerp(a.el.rotation.x, -0.45, k); } } });
  ctx.onFall = () => { ui.obj('降落去哈德利平原'); ui.say('六分儀', '月球已經冇咗。呢度係我用存檔重建返嚟，一粒石都冇改過。', 4.8); ui.say('六分儀', '離地二十六公里，冇空氣，冇嘢會幫你減速。你一路跌，我睇住。', 4.8); ui.say('六分儀', '右邊條蛇噉嘅坑，就係哈德利月溪。', 3.4); ui.hint(ctx.touch ? '左邊拖動橫移　撳住「升」減速　右邊拖動望四周' : 'WASD 橫移　空白鍵減速　拖動滑鼠望四周　B 轉第一人稱', 8); };
  ctx.onLand = (q) => { ui.obj('四圍睇下，搵萊拉嘅中繼樁'); if (!q) { ui.clear(); ui.say('維加', '對腳……係咁用㗎？', 2.4); ui.say('六分儀', '慢慢嚟。你好耐冇用過。重力得地球六分一，跑起嚟會浮。', 4.6); } ui.hint(ctx.touch ? '撳「升」跳，長按就飛' : '空白鍵跳，長按就飛　Shift 跑', 6); };
}

// ---------------- shared pieces ----------------
// a jet of gas and grains rising from a vent: a tall soft sheet that always faces you, lit by the Sun
export function plume(ctx, x, z, { h = 3000, w0 = 40, w1 = 700, col = [0.8, 0.85, 0.9], lean = [0, 0], umb = 0, k = 1, speed = 0.06, y = null, dark = 0, seed = 0, back = 1, trail = 0, hot = [0, 0, 0] } = {}) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: dark ? THREE.NormalBlending : THREE.AdditiveBlending, uniforms: { uT: ctx.T.uni.uT, uC: ctx.T.uni.uC, uSun: ctx.T.uni.uSun, uS: { value: new THREE.Vector4(h, w0, w1, umb) }, uL: { value: V(lean[0], lean[1], trail) }, uCol: { value: V(...col) }, uK: { value: k }, uP: { value: new THREE.Vector4(speed, seed, dark, back) }, uHot: { value: V(...hot) } },
    vertexShader: `precision highp float; varying vec2 vQ; varying vec3 vW; uniform vec4 uS; uniform vec3 uL; vec3 path(float v){ if (uL.z > 0.0) { float a = min(v / 0.42, 1.0), b = max(v - 0.36, 0.0) / 0.64; return vec3(uL.x * b * uL.z, uS.x * (1.0 - pow(1.0 - a, 1.7)) + b * uS.x * 0.10, uL.y * b * uL.z); } return vec3(uL.x * pow(v, 1.6) * uS.x, v * uS.x, uL.y * pow(v, 1.6) * uS.x); }
      void main(){ vec4 o = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); float v = position.y; vec3 c = o.xyz + path(v), t = normalize(path(v + 0.01) - path(v - 0.01)), e = cameraPosition - c; vec3 r = cross(t, normalize(e)); r = length(r) > 1e-3 ? normalize(r) : vec3(1.0, 0.0, 0.0); if (dot(r, vec3(e.z, 0.0, -e.x)) < 0.0) r = -r; float w = uS.w > 0.0 ? uS.z / 1.6 : mix(uS.y, uS.z, pow(v, uL.z > 0.0 ? 1.3 : 0.75)); vec3 p = c + r * position.x * w * 1.6; vQ = vec2(position.x, v); vW = p - cameraPosition; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `precision highp float; varying vec2 vQ; varying vec3 vW; uniform vec4 uS, uP; uniform vec3 uCol, uSun, uHot; uniform float uT, uK; float h1(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y); } float fb(vec2 p){ return n(p) * 0.5 + n(p * 2.1 + 3.7) * 0.27 + n(p * 4.3 + 9.1) * 0.15 + n(p * 9.0) * 0.08; }
      void main(){ float v = vQ.y, x = vQ.x; float a; float t = uT * uP.x; if (uP.z > 0.5) x += (fb(vec2(v * 6.0 - t * 3.0, uP.y + 3.0)) - 0.5) * 0.42 * smoothstep(0.02, 0.2, v) + (fb(vec2(v * 19.0 - t * 7.0, uP.y + 9.0 + x * 2.0)) - 0.5) * 0.22 * smoothstep(0.02, 0.2, v); float core = exp(-x * x * mix(26.0, 5.5, v)); float st = fb(vec2(x * mix(5.0, 9.0, v) + uP.y, v * (uP.z > 0.5 ? 5.0 : 1.3) - t * 5.0)); float fine = fb(vec2(x * 22.0 + uP.y * 3.0, v * (uP.z > 0.5 ? 13.0 : 2.6) - t * 12.0)); a = core * (0.35 + 0.9 * st) * (0.7 + 0.6 * fine) * pow(1.0 - v, mix(1.5, 0.45, uS.w)) * smoothstep(0.0, 0.015, v); if (uS.w > 0.0) { float e = 1.0 - x * x * 0.96, u = v / max(e, 0.02); float fil = fb(vec2(x / max(0.12, 0.30 + 0.70 * v) * 11.0 + uP.y, u * 2.2 - t * 2.0)), f2 = fb(vec2(x * 34.0 + uP.y * 2.0, v * 4.0 - t * 3.0)); float can = exp(-pow((u - 0.955) * 13.0, 2.0)) * (0.55 + 0.45 * abs(x)), inn = smoothstep(1.0, 0.86, u) * (0.10 + 0.20 * u * u + 0.10 * abs(x)); float jet = exp(-x * x / (0.00035 + 0.010 * v * v)) * (1.0 - smoothstep(0.55, 0.98, v)) * 0.75; a = (can * 0.62 + inn) * (0.30 + 1.0 * fil) * (0.7 + 0.6 * f2) + jet * (0.6 + 0.7 * f2); a *= step(u, 1.12) * smoothstep(0.0, 0.10, v + 0.02) * smoothstep(1.0, 0.93, abs(x)); }
        float mu = dot(normalize(vW), uSun); float ph = 0.55 + uP.w * 2.6 * pow(max(mu, 0.0), 5.0); a *= uK * smoothstep(1.0, 0.8, abs(x)); if (uP.z > 0.5) gl_FragColor = vec4(uCol * (0.6 + 0.4 * st) + uHot * (exp(-v * 34.0) + 0.05 * exp(-v * 8.0)) * (0.5 + st), clamp(a * 1.3, 0.0, 0.9)); else gl_FragColor = vec4(uCol * a * ph, 1.0); }` });
  const g = new THREE.PlaneGeometry(1, 1, 12, 40); g.translate(0, 0.5, 0); g.scale(2, 1, 1); const o = new THREE.Mesh(g, m); o.renderOrder = 6; const b = ctx.big(o, x, y ?? ctx.T.height(x, z), z); return { o, m, b };
}
// the deep knocking that Lyra keeps hearing: long and short, always the same phrase
export const KNOCK = [0, 0.55, 1.1, 2.0, 2.35, 3.3];
export function knock(ctx, k = 1, slow = 1) { KNOCK.forEach((t) => setTimeout(() => { ctx.audio.burst(62, 0.5, 0.55 * k, 'lowpass'); ctx.audio.tone(46, 0.35, 0.16 * k); ctx.st.shake = Math.max(ctx.st.shake, 0.16 * k); }, t * 1000 * slow)); return 3.8 * slow; }
const land = (ctx, x, z, g, ry = 0, dy = 0, tilt = 0.7) => { const s = ctx.T.slope(x, z, 1.4); g.position.set(x, ctx.T.height(x, z) + dy, z); g.rotation.set(s.z * tilt, ry, -s.x * tilt, 'YXZ'); ctx.near.add(g); return g; };
const hints = (ctx) => ctx.ui.hint(ctx.touch ? '撳「升」跳，長按就飛' : '空白鍵跳，長按就飛　Shift 跑　B 轉第一人稱', 6);

// ---------------- 水星 ----------------
export async function mercury(ctx) {
  const { S, T, ui, st } = ctx, R = mulberry(8), al = P.aged(P.std(0x9a9da0, 0.4, 0.85), S.dust.color, 0.5, -9), fo = P.aged(P.foil(0xb98d3a, 0.8, 2), S.dust.color, 0.4, -9), dk = P.aged(P.std(0x1a1b1e, 0.6, 0.4), S.dust.color, 0.4, -9);
  for (let i = 0; i < 46; i++) { const a = R() * 6.283, r = 6 + Math.pow(R(), 0.7) * 34, x = Math.cos(a) * r, z = Math.sin(a) * r, g = new THREE.Group(), s = 0.08 + R() * 0.42, k = i % 3; const geo = k ? new THREE.PlaneGeometry(s, s * (0.4 + R()), 5, 5) : new THREE.BoxGeometry(s, s * 0.08, s * 0.5); if (k) { const p = geo.attributes.position; for (let j = 0; j < p.count; j++) p.setZ(j, (R() - 0.5) * s * 0.5); geo.computeVertexNormals(); } P.put(g, geo, k === 1 ? fo : k ? al : dk, 0, 0.03, 0, R() * 3, R() * 3, R() * 3); g.position.set(x, T.height(x, z), z); ctx.near.add(g); }
  relay(ctx, -120, 60, { yaw: 1.2, onDone: () => { ui.obj('想返去就一直飛上去'); ui.say('六分儀', '佢冇講錯。赤道上面，水星嘅日出一個鐘行三公里半，慢過你行路。', 5); } });
  look(ctx, 0, 0, '撞擊坑', '信使號嘅最後一站', ['2015 年 4 月 30 日，信使號用晒燃料，以每秒 3.9 公里撞落嚟，留低一個大約十六米闊嘅坑。', '佢係第一架環繞水星嘅飛船，本來計劃做一年，結果做咗四年，影咗超過二十萬張相。'], { up: 2, r: 10, src: '北緯 54.4°，西經 149.9°' });
  const sx = -330, sz = 40; look(ctx, sx, sz, '大懸崖', '成個星球縮細咗', ['水星個鐵心慢慢凍，凍咗就縮。外殼太大，唯有皺起嚟，皺到裂開疊住，就變成呢啲幾百公里長嘅懸崖。', '佢出世到而家，直徑縮咗大約十四公里。'], { up: 6, r: 26 });
  S.env = () => [st.vis > 0.5 ? '日照面 +200°C' : '影入面 −170°C', '真空']; let side = null;
  ctx.tick.push(() => { if (st.mode !== 'walk') return; const s = st.vis > 0.5; if (side !== null && s !== side && ctx.once('sun' + s)) ui.say('六分儀', s ? '出太陽。你對住太陽嗰面，三十秒升咗三百幾度。' : '入咗影。冇空氣傳熱，一步之差就係三百幾度。', 4.6); side = s; });
  ctx.onFall = () => { ui.obj('降落去晨昏線'); ui.say('六分儀', '水星。望下個太陽，大過喺地球睇三倍。', 3.8); ui.say('六分儀', '我揀咗啱啱天光嘅位置。再向東行，地面會熱到熔得到鉛。', 4.6); };
  ctx.onLand = (q) => { ui.obj('四圍睇下，搵萊拉嘅中繼樁'); if (!q) { ui.clear(); ui.say('六分儀', '重力 0.38 g，同火星差唔多。留意影：太陽只係離地幾度。', 4.4); } hints(ctx); };
}

// ---------------- 金星 ----------------
export async function venus(ctx) {
  const { S, T, ui, st, audio, near } = ctx, D = [0.06, 0.052, 0.042], v13 = land(ctx, 0, 0, P.venera(D), 0.5, -0.05); ctx.solid.push({ x: 0, z: 0, r: 1.15, y1: v13.position.y + 2.6 }); let cool = 14 * 60, warned = 0;
  relay(ctx, -46, 30, { yaw: 0.2, onDone: () => ui.obj('冷卻用完之前飛返上去') });
  look(ctx, 0, 0, '金星 13 號', '喺度頂得耐過任何人', ['1982 年 3 月 1 日着陸。設計要頂 32 分鐘，結果佢頂咗 127 分鐘，傳返第一批金星地面嘅彩色相，仲錄低咗風聲。', '四周一塊塊薄石板係玄武岩。天空係橙色，因為藍光喺厚空氣入面已經散晒。'], { up: 3, r: 3.2, src: '南緯 7.5°，東經 303.7°' });
  // a loose plate: throw it and watch it sink
  const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.012, 28), P.aged(P.std(0x8f8a80, 0.5, 0.7), D, 0.3, -9)), px = 3.1, pz = 2.7, py = T.height(px, pz); pl.castShadow = true; near.add(pl); let ph = 0, t0 = 0, vy = 0, p0 = V(); const rest = () => { pl.position.set(px, py + 0.03, pz); pl.rotation.set(0.08, 0, 0.05); }; rest();
  const m = ctx.mark({ x: px, z: pz, y: py + 1.1, name: '鏡頭蓋', hide: 3.4 }), th = ctx.thing({ x: px, y: py, z: pz, r: 2.6, label: '拎起再放手', act() { if (ph) return; ph = 1; t0 = st.t; th.on = false; m.el.classList.add('done'); done(ctx, 'cap'); ui.clear(); ui.say('六分儀', '同一塊鏡頭蓋，喺地球唔使半秒就跌到地。你睇下呢度。', 3.8); } });
  ctx.tick.push((dt) => { if (ph) { const u = st.t - t0, yw = ctx.hero.st.yaw; if (u < 3.4) { const k = smooth(0.1, 1.3, u); p0.set(st.pos.x + Math.sin(yw) * 0.75, st.pos.y + 1.45, st.pos.z + Math.cos(yw) * 0.75); pl.position.lerpVectors(V(px, py + 0.03, pz), p0, k); vy = 0; } else { vy += (S.g * 0.6 - 7.5 * vy * Math.abs(vy)) * dt; pl.position.y -= vy * dt; pl.position.x += Math.sin(u * 5.2) * 0.32 * dt; pl.position.z += Math.cos(u * 3.9) * 0.26 * dt; pl.rotation.x = Math.sin(u * 5.2) * 0.55; pl.rotation.z = Math.cos(u * 3.9) * 0.5; const g = T.height(pl.position.x, pl.position.z) + 0.02; if (pl.position.y < g) { pl.position.y = g; ph = 0; th.on = true; th.x = pl.position.x; th.z = pl.position.z; th.label = '再試一次'; audio.burst(500, 0.1, 0.1); if (ctx.once('sank')) ui.say('六分儀', '似跌落水多過跌落地。呢度空氣嘅密度，係水嘅十五分一。', 4.2); } } }
    if (st.landed && st.mode === 'walk') { cool -= dt; const w = Math.ceil(cool); if (ctx.once('c' + Math.floor(w / 1))) ui.obj(`搵萊拉嘅中繼樁\n冷卻剩返 ${Math.floor(w / 60)}:${String(w % 60).padStart(2, '0')}`); if (cool < 180 && !warned) { warned = 1; ui.say('六分儀', '冷卻得返三分鐘。鉛喺呢度係液體，你唔想知我哋係邊隻。', 4); } if (cool <= 0 && warned < 2) { warned = 2; ui.clear(); ui.say('六分儀', '冷卻冇咗。我帶你走。', 2.6); st.frozen = true; ctx.fade(1, 2.6, () => ctx.leave()); } }
    if (Math.random() < dt * 0.05) { audio.burst(70, 1.6, 0.14, 'lowpass'); } });
  ctx.onFall = () => { ui.obj('跌入金星嘅雲'); ui.say('六分儀', '下面唔係地面，係二十公里厚嘅硫酸雲。', 3.8); ui.say('六分儀', '唔使火箭。金星嘅空氣越落越厚，你會好似跌落水噉慢慢沉。', 4.8); };
  const near2 = [[69000, '入雲。外面係濃硫酸，太空衣頂得住。', 3.6], [47500, '出雲。五十公里高呢度，溫度同氣壓啱啱好似地球。人類想住金星，都係想住呢層。', 5.6], [22000, '氣壓二十個大氣壓。藍光散晒，得返橙色。', 3.8], [2500, '九十個大氣壓，好似喺海底九百米。準備着陸。', 4]];
  ctx.tick.push(() => { if (st.phase === 'fall') for (const [h, t, d] of near2) if (st.pos.y < h && ctx.once('h' + h)) ui.say('六分儀', t, d); });
  ctx.onLand = (q) => { if (!q) { ui.clear(); ui.say('維加', '……好舒服。', 2.2); ui.say('六分儀', '九十幾個大氣壓，你話舒服？慢慢行，呢度啲空氣好似水噉。', 4.6); } ui.hint(ctx.touch ? '搖桿行路，行唔快' : 'WASD 行路，行唔快　B 轉第一人稱', 5); };
}

// ---------------- 木衛一 ----------------
export async function io(ctx) {
  const { S, T, ui, st, audio } = ctx; let quake = 20, heard = 0;
  plume(ctx, -62000, -96000, { h: 62000, w0: 2600, w1: 98000, umb: 1, k: 0.42, speed: 0.010, col: [0.62, 0.66, 0.80], y: -1500, back: 0.6 });
  const pj = plume(ctx, -5200, 2600, { h: 420, w0: 14, w1: 120, k: 1.6, col: [2.6, 0.75, 0.12], y: -150, speed: 0.22, back: 0 }); void pj;
  const r = relay(ctx, 86, -34, { yaw: 2.2, onDone: () => { ui.obj('企定，聽下地底'); ls.on = true; lm.on = true; } });
  const lx = 92, lz = -28, lm = ctx.mark({ x: lx, z: lz, name: '地聽器', on: false }), ls = ctx.thing({ x: lx, y: T.height(lx, lz), z: lz, r: 3.4, on: false, label: '聽地底', act() { ls.on = false; ui.clear(); st.frozen = true; ui.say('六分儀', '收緊地底嘅震動……', 2.4); setTimeout(() => { const d = knock(ctx, 1); setTimeout(() => { st.frozen = false; lm.el.classList.add('done'); done(ctx, 'knock'); ui.say('維加', '我識呢段。', 2.2); ui.say('六分儀', '長短次序同萊拉錄低嗰段一模一樣。你點會識？', 3.8); ui.say('維加', '……唔知。', 2); ui.obj('想返去就一直飛上去'); }, d * 1000 + 400); }, 2600); } }); void r;
  const ex = -640, ez = 30; look(ctx, ex, ez, '湖邊', '太陽系最勁嘅火山口', ['洛基熔岩湖闊二百公里，喺地球都睇得到佢發光。湖面結咗層黑色嘅殼，每隔一年幾，成層殼會由一邊沉到另一邊，重新熔過。', '艾奧嘅熱唔係嚟自太陽，係木星同另外兩個月球不停拉扯，搓出嚟嘅。'], { up: 8, r: 60 });
  ctx.tick.push((dt) => { quake -= dt; if (quake < 0) { quake = 26 + Math.random() * 30; st.shake = 0.5; audio.burst(48, 2.2, 0.5, 'lowpass'); heard++; if (heard === 1 && st.landed) ui.say('六分儀', '艾奧喺度郁。佢個地面每四十二個鐘就升跌成一百米。', 4.4); }
    const lava = T.T.m_io, mk = Math.hypot(st.pos.x + 18000, st.pos.z); void lava; void mk; const low = st.pos.y < -120 && T.height(st.pos.x, st.pos.z) < -150; if (low) { st.hurt = Math.max(st.hurt, 0.5 * smooth(-100, -176, st.pos.y)); if (st.h < 26 && st.mode === 'fly') st.vel.y += 16 * dt; if (st.h < 70 && ctx.once('hot')) ui.say('六分儀', '落面一千二百度。唔好再低。', 2.8); if (st.mode === 'walk') { st.pos.y += 0.6; ctx.hero.st.mode = 'fly'; st.mode = 'fly'; st.vel.set(0, 14, 0); } } });
  ctx.onFall = () => { ui.obj('降落去洛基湖邊'); ui.say('六分儀', '艾奧。太陽系最多火山嘅地方，四百幾座。', 3.6); ui.say('六分儀', '木星嗰度嘅輻射好勁。喺度企一日，普通人就冇命。我哋唔好留太耐。', 5); };
  ctx.onLand = (q) => { ui.obj('四圍睇下，搵萊拉嘅中繼樁'); if (!q) { ui.clear(); ui.say('維加', '佢扯住我。由細到大都係噉。', 2.8); ui.say('六分儀', '你喺地球大㗎。', 2.2); ui.say('六分儀', '佢喺度睇，比月球喺地球睇大三十幾倍。地下啲黃色白色係硫磺同二氧化硫霜。', 5.2); } hints(ctx); };
}

// ---------------- 木衛二 ----------------
export async function europa(ctx) {
  const { S, T, ui, st } = ctx; const { iceShaft } = P;
  relay(ctx, -64, 38, { yaw: 0.9, onDone: () => { ui.obj('去冰井'); ui.say('六分儀', '佢話佢敲咗三下冰。嗰個位置而家係一個冰井，直落個海。', 4.4); mk.on = true; th.on = true; } });
  const hx = 118, hz = -86, sh = land(ctx, hx, hz, iceShaft(S.dust.color), 0.4, 0, 0.3); ctx.solid.push({ x: hx, z: hz, r: 2.7, y1: sh.position.y + 1.2 });
  const mk = ctx.mark({ x: hx, z: hz, name: '冰井', on: false, cls: 'log', up: 6 }), th = ctx.thing({ x: hx, y: T.height(hx, hz), z: hz, r: 6.4, on: false, label: '落冰井', act() { done(ctx, 'shaft'); st.frozen = true; ui.clear(); ui.say('六分儀', '十九公里冰。下面就係太陽系最大嘅海。', 3.4); ctx.fade(1, 2.8, () => ctx.go('abyss')); } });
  look(ctx, -210, -150, '冰筏', '碎咗又凍返', ['呢一帶嘅冰殼試過爛開，一塊塊幾公里闊嘅冰筏喺軟冰上面漂、斜、轉，然後再凍住。', '即係話，下面嘅海離呢度唔會太遠。伽利略號 1997 年影到呢個位，成個科學界先認真諗：木衛二有冇嘢生存緊？'], { up: 10, r: 46 });
  ctx.onFall = () => { ui.obj('降落去康納馬拉'); ui.say('六分儀', '歐羅巴。太陽系最滑嘅世界，冇一座高過幾百米嘅山。', 4.2); ui.say('六分儀', '啲紅棕色嘅線，係下面嘅鹹水頂上嚟，俾輻射曬到變色。', 4.6); };
  ctx.onLand = (q) => { ui.obj('四圍睇下，搵萊拉嘅中繼樁'); if (!q) { ui.clear(); ui.say('維加', '腳下面有個海？', 2.4); ui.say('六分儀', '有。水量係地球所有海洋加埋嘅兩倍。', 3.6); } hints(ctx); };
}

// ---------------- 土衛二 ----------------
export async function enceladus(ctx) {
  const { S, T, ui, st, audio } = ctx, R = mulberry(12), an = 0.62, c = Math.cos(an), s = Math.sin(an); let best = 0, top0 = null, told = 0;
  // the curtains: vapour and ice blowing out along the whole length of the crack
  const O = S.org, jets = (ax, n, gap, h, w, k, sp) => { for (let i = -n; i <= n; i++) { const u = i * gap + (R() - 0.5) * gap * 0.7, x = ax + u * c - O[0], z = u * s - O[1] + (R() - 0.5) * 60; plume(ctx, x, z, { h: h * (0.6 + R()), w0: w * 0.05, w1: w * (0.8 + R() * 0.8), k: k * (0.6 + R() * 0.8), col: [0.80, 0.88, 1.0], lean: [0.08 * (R() - 0.5), 0.08 * (R() - 0.5)], speed: sp * (0.8 + R() * 0.5), seed: i * 7.3 + ax, back: 1.5, y: T.height(x, z) }); } };
  jets(-1500, 9, 460, 8200, 1200, 0.30, 0.032); jets(3600, 5, 330, 1500, 210, 0.42, 0.075);
  relay(ctx, 74, -52, { yaw: 2.6, onDone: () => { ui.obj('試下盡力跳一次'); } });
  { const d = 806 - 330, x = -s * -d, z = c * -d; void x; void z; } const rx = 262, rz = -226; look(ctx, rx, rz, '虎紋裂縫', '一個噴緊海水嘅月球', ['裂縫一百三十公里長，五百米深，入面暖過四周一百幾度。海水喺度噴出嚟，即刻凍成冰粒，射到幾百公里高。', '卡西尼號飛過去食過幾啖：有鹽、有氫氣、有有機物。生命要嘅材料，呢度差唔多齊晒。'], { up: 30, r: 120 });
  const flakes = ctx.dust; let ac = 0;
  ctx.tick.push((dt) => { ac += dt * 60; while (ac > 1) { ac--; const x = st.pos.x + (Math.random() - 0.5) * 26, z = st.pos.z + (Math.random() - 0.5) * 26, y = st.pos.y + 1 + Math.random() * 11; flakes.emit(x, y, z, (Math.random() - 0.5) * 0.1, -0.12, (Math.random() - 0.5) * 0.1, 7, 0.018, 0.9); }
    if (st.mode === 'walk') { if (!ctx.hero.st.onGround && !st.lope) { top0 = top0 ?? st.pos.y - st.h; best = Math.max(best, st.h); } else if (best > 1.5 && ctx.hero.st.onGround) { const b = best; best = 0; if (b > 8 || !told) { told = 1; ui.hint(`今次跳咗 ${b.toFixed(1)} 米`, 3.4); } if (b > 9 && ctx.once('j30')) { done(ctx, 'jump'); ui.say('六分儀', '喺地球，呢一跳只得十厘米。', 3.4); ui.obj('想返去就一直飛上去'); } } else best = 0; } });
  ctx.onFall = () => { ui.obj('降落去虎紋裂縫'); ui.say('六分儀', '恩克拉多斯。直徑五百公里，白過新雪，太陽系最光嘅地面。', 4.6); ui.say('六分儀', '前面嗰排光柱，係佢自己嘅海。', 3.6); };
  ctx.onLand = (q) => { ui.obj('四圍睇下，搵萊拉嘅中繼樁'); if (!q) { ui.clear(); ui.say('六分儀', '重力得地球百分之一。你成身裝備，得一公斤幾重。', 4.2); ui.say('六分儀', '唔好大力行，會飄走。', 2.6); } hints(ctx); }; void audio; void S;
}

// ---------------- 土衛六：惠更斯號 ----------------
function rain(ctx, { n = 900, box = 26, v = 1.6 } = {}) { const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), R = mulberry(4); for (let i = 0; i < n * 3; i++) p[i] = R(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: ctx.T.uni.uT, uC: ctx.T.uni.uC, uB: { value: box }, uV: { value: v }, uK: { value: 0 }, uPx: { value: 700 } }, vertexShader: 'precision highp float; uniform float uT, uB, uV, uK, uPx; uniform vec3 uC; varying float vA; void main(){ vec3 q = position * uB; q.y -= uT * uV * (0.8 + 0.4 * fract(position.x * 91.7)); q.x += uT * 0.35; vec3 r = mod(q - uC, uB) - uB * 0.5; vec4 c = projectionMatrix * vec4(mat3(viewMatrix) * r, 1.0); float d = max(c.w, 0.1); gl_PointSize = clamp(0.012 * uPx * (0.7 + 0.8 * fract(position.z * 57.3)) / d, 0.0, 26.0); vA = uK * smoothstep(0.4, 1.0, d) * (1.0 - smoothstep(uB * 0.32, uB * 0.5, length(r))); gl_Position = c; }', fragmentShader: 'precision highp float; varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float r = length(c) * 2.0; if (r > 1.0) discard; float e = smoothstep(0.55, 0.95, r), hi = exp(-dot(c - vec2(-0.13, -0.17), c - vec2(-0.13, -0.17)) * 90.0), lo = smoothstep(0.1, 0.5, c.y); vec3 k = mix(vec3(0.30, 0.18, 0.07), vec3(0.95, 0.62, 0.28), lo * 0.7 + e * 0.35) + hi * vec3(1.2, 0.85, 0.45); gl_FragColor = vec4(k, vA * (0.55 + 0.35 * e) * (1.0 - smoothstep(0.9, 1.0, r))); }' }); const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 9; ctx.near.add(o); ctx.tick.push(() => { m.uniforms.uPx.value = innerHeight * ctx.renderer.getPixelRatio() * 0.9; }); return { m, set(k) { m.uniforms.uK.value = k; } }; }
export async function titan(ctx) {
  const { T, ui, st, audio } = ctx, D = [0.15, 0.105, 0.062]; land(ctx, 0, 0, P.huygens(D), 0.8, -0.05); ctx.solid.push({ x: 0, z: 0, r: 0.8, y1: 99 }); const rn = rain(ctx); let rk = 0, rt = 0;
  look(ctx, 0, 0, '惠更斯號', '人類落過最遠嘅地面', ['2005 年 1 月 14 日，佢揸住降落傘跌咗兩個半鐘，落地之後仲傳咗七十二分鐘嘅數據。', '地下啲圓石唔係石，係凍到硬過混凝土嘅水冰。佢哋咁圓，因為曾經有液體甲烷喺度沖過。'], { up: 2.2, r: 3, src: '南緯 10.6°，西經 192.3°', on: () => { ui.obj('落雨喇。企喺度睇下'); rt = 1; ui.say('維加', '水……由上面跌落嚟？', 2.6); ui.say('六分儀', '叫做落雨。甲烷雨。一滴由雲跌到地，喺地球要幾分鐘，喺呢度要成個鐘。', 5.2); ui.say('維加', '我哋嗰度，冇上面。', 2.8); setTimeout(() => { ui.obj('去克拉肯海搵萊拉嘅中繼樁，或者飛返上太空'); th.on = true; mk.on = true; }, 13000); } });
  const kx = 46, kz = -70, mk = ctx.mark({ x: kx, z: kz, name: '去克拉肯海', on: false, cls: 'log', up: 1.6 }), th = ctx.thing({ x: kx, y: T.height(kx, kz), z: kz, r: 7, on: false, label: '飛去北面嘅海', act() { st.frozen = true; ui.clear(); ui.say('六分儀', '北面四千五百公里。風由尾吹，我哋坐佢過去。', 3); ctx.fade(1, 2.6, () => ctx.go('kraken')); } });
  ctx.tick.push((dt) => { rk = damp(rk, rt, 0.25, dt); rn.set(st.pos.y < 9000 ? rk : 0); if (rk > 0.05 && st.mode === 'walk' && Math.random() < dt * 9 * rk) audio.burst(900 + Math.random() * 500, 0.05, 0.02 * rk); });
  const say = [[300000, '薄薄嗰層紫色，係最高嘅霧。下面橙色嗰啲，成分有啲似汽車廢氣。', 5], [120000, '入霧。由而家開始，唔好信你對眼。', 3.4], [30000, '出霧喇。下面有山，有河道。', 3.4], [3500, '好慢，係咪？呢度嘅人，著對翼就可以自己飛。', 4]]; ctx.tick.push(() => { if (st.phase === 'fall') for (const [h, t, d] of say) if (st.pos.y < h && ctx.once('h' + h)) ui.say('六分儀', t, d); });
  ctx.onFall = () => { ui.obj('穿過泰坦嘅霧'); ui.say('六分儀', '泰坦。除咗地球，唯一一個有河、有湖、有雨嘅世界。', 4.4); };
  ctx.onLand = (q) => { ui.obj('去睇惠更斯號'); if (!q) { ui.clear(); ui.say('維加', '好似……屋企嘅黃昏。', 2.8); ui.say('六分儀', '負一百八十度嘅黃昏。氣壓啱啱好，你淨係要保暖同埋氧氣。', 4.4); } hints(ctx); };
}
export async function kraken(ctx) {
  const { T, ui, st, audio } = ctx, rn = rain(ctx, { n: 700 }); let sh = null; for (let z = -900; z < 2600; z += 6) if (T.height(0, z, 2) <= 0.001) { sh = z; break; } sh = sh ?? 0; const zz = sh - 26; relay(ctx, 14, zz, { yaw: 2.9, onDone: () => { ui.obj('行去水邊'); mk.on = true; wt.on = true; } });
  st.target.set(0, 0, zz - 30); ctx.S.spawn = [2, zz - 34, 3.1]; const mk = ctx.mark({ x: 0, z: sh, y: 1.6, name: '水邊', on: false, hide: 4 }); let calls = 0;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.98, 1, 96), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ctx.near.add(ring); let rt = -1;
  const wt = ctx.thing({ x: 0, y: 0.2, z: sh, r: 7, on: false, label: '用腳點水', act() { wt.on = false; calls++; audio.burst(300, 0.2, 0.15); rt = 0; ring.position.set(st.pos.x, 0.03, sh + 5); setTimeout(() => { knock(ctx, 0.7, 1.4); setTimeout(() => { ui.say('維加', '海底……有人答我。', 2.6); ui.say('六分儀', '節奏同木衛二嗰段一樣，慢咗一倍。佢唔係回音，佢等你講完先答。', 5); ui.obj('想返去就一直飛上去'); done(ctx, 'sea'); }, 5600); }, 2600); } });
  ctx.tick.push((dt, t) => { rn.set(0.5); if (rt >= 0) { rt += dt; ring.scale.setScalar(0.5 + rt * 5.5); ring.material.opacity = 0.5 * Math.max(0, 1 - rt / 7); } audio.wind(0.10 + 0.07 * Math.sin(t * 0.7), 300); if (st.mode === 'walk' && T.height(st.pos.x, st.pos.z, 1) <= 0.0005) { st.pos.z -= 1.6 * dt * 2; st.pos.y = 0; ctx.hero.st.speed *= 0.9; if (ctx.once('deep')) ui.say('六分儀', '再出就深喇。液體甲烷密度低，你浮唔起。', 3.6); } });
  ctx.onFall = () => { ui.obj('降落去克拉肯海北岸'); ui.say('六分儀', '克拉肯海。大過地球嘅裏海，最深可能有三百米，全部係液體甲烷。', 4.8); };
  ctx.onLand = (q) => { ui.obj('搵萊拉嘅中繼樁'); if (!q) { ui.clear(); ui.say('維加', '……浪聲。', 2.2); } hints(ctx); };
}

// ---------------- 海衛一 ----------------
export async function triton(ctx) {
  const { S, T, ui, st } = ctx; void S; const ln = [0.93 * 0.9, 0.37 * 0.9];
  for (const [x, z, h, k] of [[-420, -260, 8000, 0.9], [5200, 3300, 8000, 0.9], [-6200, 2700, 7000, 0.8]]) { plume(ctx, x, z, { h, w0: 34, w1: 1500, k: k * 1.5, dark: 1, col: [0.20, 0.16, 0.15], lean: ln, trail: 26000, speed: 0.035, y: T.height(x, z), seed: x * 0.01 }); }
  const ALL = ['moon', 'mercury', 'venus', 'io', 'europa', 'enceladus', 'titan', 'triton'];
  relay(ctx, 96, 84, { yaw: 1.6, onDone: () => { const pr = progress(ctx.store), n = ALL.filter((b) => pr[b] && pr[b].log).length; if (n >= 8 || window.__bthReveal) { reveal(ctx); return; } ui.obj('返太空，搵埋其他中繼樁'); ui.say('六分儀', `你接通咗 ${n} 支中繼樁，總共八支。每一支嘅背景，都有同一段敲門聲。`, 5.4); ui.say('六分儀', '接通晒，我有嘢要話你知。', 3.4); } });
  look(ctx, -300, -190, '氮氣噴泉', '太陽系最凍嘅噴泉', ['陽光穿過透明嘅氮冰，焗熱咗冰底下少少。只係熱咗四度，氮就變成氣體爆出嚟，射到八公里高，再俾風吹成一百公里長嘅黑色尾巴。', '旅行者 2 號 1989 年影低佢，仲改咗名叫希利。到而家，都冇第二架飛船去過。'], { up: 26, r: 90 });
  ctx.onFall = () => { ui.obj('降落去南極冠'); ui.say('六分儀', '崔頓。佢繞海王星係倒轉行嘅，好可能係外面捉返嚟嘅矮行星。', 4.8); ui.say('六分儀', '太陽喺後面。喺度佢得一粒光，亮度係地球嘅九百分一。', 4.6); };
  ctx.onLand = (q) => { ui.obj('四圍睇下，搵萊拉嘅中繼樁'); if (!q) { ui.clear(); ui.say('維加', '海王星……好藍。', 2.6); ui.say('六分儀', '負二百三十五度。呢度嘅霜，喺地球係我哋吸緊嘅空氣。', 4.4); } hints(ctx); };
}

// ---------------- 火星：維多利亞隕石坑 ----------------
export async function mars(ctx) {
  const { S, T, ui, st, audio, once } = ctx, O = S.org, C = V(-O[0], 0, -O[1]);
  // the rover's own road along the edge: two rows of cleat marks, half filled with dust
  const road = []; for (let i = 0; i <= 150; i++) { const a = -0.42 + i * 0.0062, r = 432 + 9 * Math.sin(i * 0.13) + 5 * Math.sin(i * 0.31); road.push([C.x + Math.cos(a) * r, C.z + Math.sin(a) * r]); }
  { const g = new THREE.BufferGeometry(), p = [], u = [], ix = []; let L = 0; for (let i = 0; i < road.length; i++) { const [x, z] = road[i], q = road[Math.min(i + 1, road.length - 1)], b = road[Math.max(0, i - 1)], dx = q[0] - b[0], dz = q[1] - b[1], l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l; if (i) L += Math.hypot(x - road[i - 1][0], z - road[i - 1][1]); for (const s of [-1, 1]) for (const e of [-1, 1]) { const o = s * 0.53 + e * 0.085, X = x + nx * o, Z = z + nz * o; p.push(X, T.height(X, Z, 0.4) + 0.02, Z); u.push(e * 0.5 + 0.5, L / 0.13); } } for (let i = 0; i < road.length - 1; i++) for (const s of [0, 2]) { const a = i * 4 + s, b = a + 4; ix.push(a, b, a + 1, a + 1, b, b + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); void g; }
  let far = 0; for (let i = 1; i < road.length; i++) { const [x, z] = road[i], [a, b] = road[i - 1], d = Math.hypot(x - a, z - b), yw = Math.atan2(x - a, z - b), n = Math.max(1, Math.round(d / 0.36)); for (let k = 0; k < n; k++) for (const s of [-1, 1]) { if (++far > 400) break; const X = a + (x - a) * k / n + Math.cos(yw) * 0.53 * s, Z = b + (z - b) * k / n - Math.sin(yw) * 0.53 * s; ctx.dust.print(X, Z, yw, 0.55); } }
  const m0 = road[2]; look(ctx, m0[0], m0[1], '車轍', '機遇號嘅路', ['計劃做九十日，佢做咗十四年九個月，行咗四十五公里，喺呢個坑邊就用咗差唔多兩年。', '2018 年一場沙塵暴遮住太陽，佢最後傳返嚟嘅數據，有人譯做一句說話：我電量低，天開始黑。'], { up: 1.4, r: 6 });
  const cp = [C.x + Math.cos(0.30) * 352, C.z + Math.sin(0.30) * 352]; look(ctx, cp[0], cp[1], '岩壁', '一座石化咗嘅沙丘', ['坑壁一層疊一層，仲有斜紋。呢啲係幾十億年前俾風吹過嚟嘅沙，之後有地下水浸過，先黐實變成石。', '隕石坑本來細啲，風沿住岬角一路挖，先變成而家八百米闊、好似蕾絲花邊噉。'], { up: 6, r: 34 });
  // a dust devil that wanders the plain
  const dv = plume(ctx, 60, 90, { h: 260, w0: 9, w1: 40, k: 1.7, dark: 1, col: [0.50, 0.335, 0.215], speed: 0.55, y: T.height(60, 90, 4) - 1, seed: 4 }); let a = 0.6, inside = 0;
  ctx.tick.push((dt, t) => { a += dt * 0.012; const x = 95 * Math.cos(a) + 46 * Math.sin(a * 3.1), z = 95 * Math.sin(a) + 40 * Math.cos(a * 2.3); dv.b.x = x; dv.b.z = z; dv.b.y = T.height(x, z, 4) - 1; const d = Math.hypot(st.pos.x - x, st.pos.z - z), k = smooth(26, 5, d); inside = damp(inside, k, 3, dt); S.wind = 0.10 + 0.55 * inside; if (k > 0.02) { for (let i = 0; i < 8; i++) if (Math.random() < k) { const an = Math.random() * 6.283, r = 1 + Math.random() * 7; ctx.dust.emit(x + Math.cos(an) * r, dv.b.y + 1 + Math.random() * 2, z + Math.sin(an) * r, -Math.sin(an) * 9 + (Math.random() - 0.5) * 3, 1 + Math.random() * 4, Math.cos(an) * 9, 1.6, 0.35, 0.16 * k); } if (d < 6 && once('devil')) { done(ctx, 'devil'); ui.say('六分儀', '塵捲風入面，風速每秒二十幾米。但係空氣得地球百分之一，佢推唔郁你。', 4.8); } } void t; void audio;
    if (st.landed && st.lookSun === undefined) { const q = V(-Math.sin(st.yaw), -Math.sin(st.pitch), -Math.cos(st.yaw)).normalize(); st.ls = q.dot(ctx.sun) > 0.93 ? (st.ls || 0) + dt : 0; if (st.ls > 2.2) { st.lookSun = 1; done(ctx, 'sunset'); ui.say('維加', '日落……係藍色嘅。', 2.8); ui.say('六分儀', '同地球啱啱相反。火星啲塵將藍光推向前，紅光就散晒去成個天。', 4.8); } } });
  ctx.mark({ x: C.x + 0, z: C.z + 0, y: -20, name: '坑底沙丘', hide: 120 });
  ctx.onFall = () => { ui.obj('降落去維多利亞隕石坑'); ui.say('六分儀', '火星。空氣薄到開降落傘都唔夠，最後一段要靠你自己。', 4.6); ui.say('六分儀', '前面個花邊形嘅坑，就係維多利亞。', 3); };
  ctx.onLand = (q) => { ui.obj('四圍睇下，望下日落'); if (!q) { ui.clear(); ui.say('維加', '佢住嘅地方，係咁嘅色。', 2.6); ui.say('六分儀', '萊拉個站喺東面三千公里。呢度係機遇號走過嘅路。', 4); } hints(ctx); };
}

// ---------------- the turn ----------------
export function reveal(ctx) {
  const { ui, st, hero, audio, near } = ctx, box = $('wd'), I = inner(hero); let t0 = st.t, k = 0, open = 0, spin = 0, lift = 0; st.frozen = true; st.cine = true; box.classList.add('cine'); ui.obj(''); ui.clear(); ctx.things.forEach((o) => (o.on = false)); const yw = hero.st.yaw;
  const L = [['六分儀', '八支齊。係時候話你知。', 3.2], ['六分儀', '你記唔起試飛嗰日，因為你冇去過。你記唔起屋企，因為你未返過。', 5.6], ['維加', '……我係邊個？', 3], ['六分儀', '萊拉喺木衛二敲咗三下冰。下面有嘢，敲返佢三下。', 4.6], ['六分儀', '嗰個係你。', 4.2], ['六分儀', '你跟住問我，佢哋講嘅「掛住」係咩意思。我答唔到。', 4.6], ['六分儀', '我就借佢阿哥嘅樣，帶你由頭行一次。', 4], ['六分儀', '維加去咗黑洞嗰邊，未返到嚟。萊拉喺火星，每日都仲開住部機等。', 5.4]]; let at = 1; const T = L.map((l) => { const a = at; at += l[2] + 0.4; return a; }); L.forEach((l) => ui.say(...l));
  setTimeout(() => { open = 1; audio.tone(220, 1.6, 0.05); audio.tone(330, 2.2, 0.035); knock(ctx, 0.5, 1.2); }, (T[4] + 0.6) * 1000);
  // the camera comes round to his face
  st.cam = (p, look, dt) => { const u = st.t - t0; spin = smooth(T[2] - 1, T[4] + 0.4, u); lift = damp(lift, st.back ? 1 : 0, 0.5, dt); const a = yw + Math.PI * (1 - spin) + 0.35 * Math.sin(u * 0.07), D = lerp(lerp(4.4, 1.35, spin), 7, lift), h = lerp(1.62, 1.72, spin) + lift * 0.8; p.set(st.pos.x + Math.sin(a) * D, st.pos.y + h, st.pos.z + Math.cos(a) * D); const g = ctx.T.height(p.x, p.z) + 0.3; if (p.y < g) p.y = g; look.set(st.pos.x - p.x, st.pos.y + 1.60 - p.y - lift * 0.2, st.pos.z - p.z).normalize(); st.fpk = 0; st.fp = false; }; st.fovAdd = -14;
  ctx.tick.push((dt) => { k = damp(k, open ? 1 : 0, 0.9, dt); if (open) I.open(st.t, k * (0.8 + 0.2 * Math.sin(st.t * 1.3))); });
  setTimeout(() => { ui.card(`<h3>條線通喇</h3><p>你講嘅嘢，四個鐘之後會去到火星。萊拉仲喺部機前面。</p><p><button data-a>「收到。我喺度。」</button></p><p><button data-b>「我唔係你阿哥。不過你敲門，我聽到。」</button></p>`); const c = $('wdCard'); c.querySelector('[data-a]').onclick = () => end('a'); c.querySelector('[data-b]').onclick = () => end('b'); }, (at + 0.6) * 1000);
  const black = (txt, cb) => { ctx.fade(1, 2.2, () => { const f = $('wdFade'); f.innerHTML = `<p>${txt}</p>`; setTimeout(() => { f.innerHTML = ''; ctx.fade(0, 2.4); cb(); }, 3200); }); };
  function end(w) { ui.card(null); st.back = 1; done(ctx, 'end' + w); ui.clear(); ui.say('你', w === 'a' ? '收到。我喺度。' : '我唔係你阿哥。不過你敲門，我聽到。', 4.4); audio.tone(660, 0.2, 0.05); setTimeout(() => black('八個鐘之後', () => {
      if (w === 'a') { ui.say('萊拉', '……把聲唔似你。', 4.2); ui.say('萊拉', '唔緊要。你肯答就得。', 5); setTimeout(fin, 11500); }
      else { setTimeout(() => { [0, 0.7, 1.4].forEach((q) => setTimeout(() => { audio.burst(180, 0.18, 0.45, 'lowpass'); audio.tone(120, 0.12, 0.10); }, q * 1000)); }, 2600); setTimeout(() => ui.say('六分儀', '佢冇講嘢。佢敲咗三下。', 4), 5200); setTimeout(() => { ui.say('你', '……我識答呢個。', 3.4); }, 9800); setTimeout(() => knock3(), 13400); setTimeout(fin, 17500); } }), 5200); }
  const knock3 = () => [0, 0.7, 1.4].forEach((q) => setTimeout(() => { audio.burst(62, 0.5, 0.5, 'lowpass'); audio.tone(46, 0.4, 0.16); st.shake = 0.15; }, q * 1000));
  function fin() { ctx.fade(1, 3.4, () => { const f = $('wdFade'); f.innerHTML = '<p>第一次接觸</p>'; setTimeout(() => { f.innerHTML = '<p>仲有一個地方，未去</p>'; setTimeout(() => { f.innerHTML = ''; ctx.go('home'); }, 4200); }, 5200); }); } void near;
}
