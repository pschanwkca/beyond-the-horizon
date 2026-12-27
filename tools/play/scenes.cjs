// Every place in the game the camera is taken to, in the order of the story. `open` runs once in the page; each shot steps the game's own clock
// `run` seconds (after `set`, if any), then draws the last frames and keeps one. `keys` are held down while the clock runs, as a player would.
const cp = (c, left = 200) => ({ cp2: { cp: c, timeLeft: left }, open: () => document.getElementById('bStart').click(), ready: () => window.BTH && window.BTH.G && window.BTH.G.mode !== 'wait' });
const world = (id) => ({ arg: id, open: (w) => { window.BTHworld(w, { at: 'ground' }); }, ready: () => !!window.WD, shots: [{ name: id, run: 2.5 }] });
const at = (x, z, yaw, camYaw, pitch = 0.1) => `const B = BTH; B.player.st.lying = 0; B.player.place(new B.THREEV(${x}, 0, ${z}), ${yaw}); B.G.camYaw = ${camYaw}; B.G.camPitch = ${pitch};`;
const PI = Math.PI;
// put the flier at a height with a speed, as if he had flown there
const flier = (h, v, yaw = -PI / 2, pitch = 0.15) => `const B = BTH; B.fl.pos.set(1200, ${h}, 0); B.fl.vel.set(${v} * 0.5, ${v} * 0.86, 0); B.G.fYaw = ${yaw}; B.G.fPitch = ${pitch};`;
module.exports = {
  title: { open: () => {}, ready: () => true, shots: [{ name: 'title', run: 1.5 }] },
  observe: { open: () => document.getElementById('bObserve').click(), ready: () => true, shots: [{ name: 'observe', run: 1.5 }] },
  street: { ...cp('shop'), shots: [
    { name: 'street', run: 3 },
    { name: 'shop', set: at(49, -21, PI, 0.35), run: 1.5 },
  ] },
  meteor: { ...cp('shop'), shots: [
    { name: 'meteor-fall', set: 'const B = BTH, p = B.player.st.pos; B.meteors.clear(); B.meteors.strike(new B.THREEV(p.x + 21, 0, p.z + 5.5), new B.THREEV(0.8, 0.42, 0.3));', run: 2.4 },
    { name: 'meteor-hit', run: 0.3 },
    { name: 'meteor-after', run: 0.9 },
  ] },
  launch: { ...cp('nasa'), shots: [
    { name: 'lab', run: 2.5 },
    { name: 'takeoff', set: "BTH.G.near && BTH.G.near.act();", keys: ['Space'], run: 3.2 },
    { name: 'over-coast', set: flier(260, 60), keys: ['Space'], run: 1 },
    { name: 'climb-10km', set: flier(9000, 900), keys: ['Space'], run: 1.5 },
    { name: 'climb-45km', set: flier(42000, 4800), keys: ['Space', 'ShiftLeft'], run: 1 },
    { name: 'climb-80km', set: flier(76000, 6000), keys: ['Space'], run: 0.7 },
  ] },
  rock: { ...cp('nasa'), shots: [
    { name: 'climb-rock', set: "BTH.G.near && BTH.G.near.act(); window.__tick(8);" + flier(14000, 900) + "window.__tick(4); B.S.clearRocks(); const d = B.S.camNear.position.clone().negate().setY(0).normalize(), r = B.S.spawnRock(B.fl, 1.7, 7, 2.6, d); r.p.set(d.x * 60 - d.z * 16, 16, d.z * 60 + d.x * 16); r.fall.copy(B.fl.vel).multiplyScalar(B.fl.visK).addScaledVector(d, -30).add(new B.THREEV(-d.z * -12, -14, d.x * -12));", keys: ['Space'], run: 1.0 },
  ] },
  finale: { ...cp('nasa'), shots: [
    { name: 'earth-rift', set: "BTH.G.near && BTH.G.near.act(); window.__tick(8);" + flier(99900, 3000), keys: ['Space'], run: 8.5 },
    { name: 'earth-break', run: 4.5 },
    { name: 'earth-close', run: 7 },
    { name: 'earth-wide', run: 9 },
  ] },
  space: { ...cp('space', 0), shots: [{ name: 'space', run: 2 }, { name: 'space-fast', keys: ['KeyW', 'ShiftLeft'], run: 3 }] },
  bridge: { ...cp('voyage', 0), shots: [{ name: 'bridge', run: 6 }] },
  orbit: { ...cp('orbit', 0), shots: [{ name: 'mars-orbit', run: 3 }] },
  entry: { ...cp('orbit', 0), shots: [{ name: 'mars-entry-a', set: "BTH.VOY.stop(); BTH.enterMars('entry');", settle: true, run: 8 }, { name: 'mars-entry-b', run: 8 }, { name: 'mars-entry-c', run: 8 }] },
  mars: { ...cp('marsx', 0), shots: [{ name: 'mars-base', run: 3 }, { name: 'cave', set: "const E = BTH.getMars().EX; E.setPlace('cave'); BTH.getMars().hero.place(E.cave.SKY.clone(), Math.PI);", run: 2 }] },
  flyby: { open: () => document.getElementById('bFly').click(), ready: () => !!window.FB, shots: [{ name: 'flyby', run: 6 }] },
  sun: { sol: { at: 'mercury' }, ready: () => !!window.SOL, shots: [
    { name: 'sol-mercury', run: 2 },
{ name: 'sun', set: 'SOL.go(SOL.by.sun);', run: 26 },
  ] },
  survey: { open: () => window.BTHsurvey('nyc'), ready: () => !!window.SUR, shots: [{ name: 'survey-nyc', run: 2 }] },
  ...Object.fromEntries(['moon', 'mars', 'mercury', 'venus', 'io', 'europa', 'enceladus', 'titan', 'kraken', 'triton', 'abyss', 'home'].map((w) => ['w-' + w, world(w)])),
};
