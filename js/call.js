// Beyond the Horizon · a face on a screen: Lyra at her desk on Mars, filmed by her own small camera. It is her, alive, in a second little
// scene; the screen on the comms desk shows what that camera sees, with the writing of the desk laid over it.
import * as THREE from 'three';
import { createPlayer } from './player.js';
import { makeEnv } from './env.js';
import { damp } from './util.js';

const W = 800, H = 500;
export function createCall(renderer, ui) {
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, W / H, 0.05, 12), rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
  // one wall of the station, out of focus: a still, rendered offline (tools/rooms/relay.py)
  const wm = new THREE.MeshBasicMaterial({ color: 0x000000 }), wall = new THREE.Mesh(new THREE.PlaneGeometry(2.72, 1.70), wm); wall.position.set(0.04, 1.56, -1.35); sc.add(wall);
  new THREE.TextureLoader().load('tex/rooms/relay.jpg', (t) => { t.colorSpace = THREE.SRGBColorSpace; wm.map = t; wm.color.setScalar(0.62); wm.needsUpdate = true; });
  // day on Mars through the porthole behind her shoulder, a white lamp over the desk, and the cold light of the screen she is talking to
  sc.environment = makeEnv(renderer, { zenith: 0x9aa0a8, horizon: 0x8a7e74, ground: 0x2a2624, sun: new THREE.Vector3(0.7, 0.3, -0.6), sunColor: 0xffd0a0, sunK: 0.5, band: 0.1, gain: 0.34 });
  const L = (c, k, x, y, z) => { const l = new THREE.PointLight(c, k, 0, 2); l.position.set(x, y, z); sc.add(l); return l; };
  L(0xffc79a, 4.6, 1.25, 1.80, -0.15); L(0xfff0dc, 1.5, -0.95, 2.35, -0.10); const glow = L(0xc8d8ff, 0.26, 0.02, 1.48, 0.72);
  const her = createPlayer(sc, { stubble: false, who: 'lyra' }); her.setSuit(false); her.heal(); her.root.scale.setScalar(0.94); her.groundAt = () => 0; her.st.lookAround = 0.12; if (her.shadow) her.shadow.visible = false;
  let t = 0, nod = 0, k = 0, n = 0;
  // she looks into the lens, down at the desk between two thoughts, and back
  her.rig.pose = (dt, T) => { const r = her.rig, s = her.st.say || 0; nod = damp(nod, api.down, 3.2, dt); r.neck.rotation.x += -0.02 + 0.20 * nod + (Math.sin(T * 4.7) * 0.022 + Math.sin(T * 7.3) * 0.012) * s + Math.sin(T * 0.8) * 0.014; r.neck.rotation.y += Math.sin(T * 1.9) * 0.030 * s + Math.sin(T * 0.43) * 0.03 - 0.05 * nod; r.neck.rotation.z += Math.sin(T * 1.3 + 1) * 0.020 * s + 0.025; };
  const u = { uUI: { value: ui }, uCam: { value: rt.texture }, uOn: { value: 0 }, uBad: { value: 0 }, uT: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, toneMapped: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D uUI, uCam; uniform float uOn, uBad, uT; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ vec4 g = texture2D(uUI, vUv); vec3 c = vec3(0.0022, 0.0030, 0.0042);
        if (uOn > 0.001) { vec2 n = vec2(40.0, 25.0), b = floor(vUv * n) / n; float f = floor(uT * 11.0), r = h(b + f * 0.137), rw = h(vec2(b.y, f)); float bad = step(1.0 - uBad, r * 0.6 + rw * 0.4); vec2 q = mix(vUv, b + 0.5 / n, bad); q.x += bad * (rw - 0.5) * 0.10;      // packets that came late: whole blocks of the picture stand still or slip
          vec3 v = max(texture2D(uCam, q).rgb, 0.0) * 1.05; v = v / (v * 0.55 + 0.62);                                                                                                   // a small sensor: early shoulder, lifted black, noise in the dark
          v = v * 0.985 + 0.004 + (h(floor(vUv * vec2(400.0, 250.0)) + f) - 0.5) * 0.020 * (1.0 - min(1.0, v.g * 1.6)); vec2 e = vUv - 0.5; v *= 1.0 - 0.55 * dot(e, e); c = mix(c, v * 0.92, uOn); }
        gl_FragColor = vec4(mix(c, g.rgb, g.a), 1.0); }` });
  const api = {
    mat, her, rt, sc, cam, down: 0, on: false, get showing() { return k > 0.004; },
    // speaking 0..1 comes from the line that is on screen; bad: how much of the picture has not arrived yet
    update(dt, { on, say, bad = 0 }) {
      api.on = on; k = damp(k, on ? 1 : 0, on ? 3.5 : 6, dt); u.uOn.value = k < 0.004 ? 0 : k; u.uBad.value = bad; u.uT.value = (t += dt); if (k < 0.004) return;
      her.st.say = say; her.st.talk = damp(her.st.talk || 0, say * 0.35, 3, dt); her.root.position.set(0, 0, 0); her.root.rotation.set(0, -0.08, 0); her.animate(dt, t, 0); glow.intensity = 0.26 + 0.04 * Math.sin(t * 7.0) * Math.sin(t * 2.3);
      if (window.__bthSkip || n++ & 1) return; api.shoot();
    },
    shoot() { cam.position.set(0.05, 1.60, 0.70); cam.lookAt(0.012, 1.575, 0); const a = renderer.getRenderTarget(), c = renderer.autoClear; renderer.autoClear = true; renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.setRenderTarget(a); renderer.autoClear = c; },
  };
  return api;
}
