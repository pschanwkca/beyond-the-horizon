// Beyond the Horizon · contact shade. What the ground loses of the sky where somebody stands on it: tight and dark under a sole
// that is down, wide and gone when it lifts, and one soft patch for the body. It is what stops a figure from floating in the shade,
// where the sun throws no shadow. One draw call a person.
//
//   const C = contactShade(scene);
//   each frame, after the pose:  C.update(rig, (x, z) => groundHeight, { boot: 1.15 });      // rig.legL.an, rig.legR.an: ankles; rig.hips
//   any other skeleton:          C.update({ legL: { an: footL }, legR: { an: footR }, hips: pelvis }, ground, { ankle: 0.09 });   // ankle: its height when standing
import * as THREE from 'three';

let mat = null, geo = null;
const material = () => mat || (mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8, uniforms: { uK: { value: 1 } },
  vertexShader: `attribute vec2 aK; varying vec2 vU; varying vec2 vK;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){ vU = position.xz; vK = aK; vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  mv.xyz *= 1.0 - min(0.03 / max(length(mv.xyz), 0.1), 0.2);      // the same place on the screen, three centimetres nearer: a floor that is not quite where it was measured does not swallow it
  gl_Position = projectionMatrix * mv;
#include <logdepthbuf_vertex>
}`,
  fragmentShader: `uniform float uK; varying vec2 vU; varying vec2 vK;
#include <common>
#include <logdepthbuf_pars_fragment>
void main(){
#include <logdepthbuf_fragment>
  float d = length(vU); if (d > 1.0) discard; float s = 1.0 - smoothstep(vK.y, 1.0, d); gl_FragColor = vec4(0.004, 0.004, 0.005, vK.x * s * s * uK); }` }));

const V = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), a = V(), b = V(), n = V(), s = V(), q = new THREE.Quaternion(), qy = new THREE.Quaternion(), M = new THREE.Matrix4();
export function contactShade(scene, { sole = 0.92, body = 0.36 } = {}) {
  geo = geo || new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); const g = geo.clone(), K = new THREE.InstancedBufferAttribute(new Float32Array(6), 2); g.setAttribute('aK', K);
  const mesh = new THREE.InstancedMesh(g, material(), 3); mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.castShadow = mesh.receiveShadow = false; mesh.name = 'contact'; scene.add(mesh);
  // an oval on the ground: centre, heading, half width and length, how dark, where its soft edge begins
  const put = (i, x, z, yaw, w, l, k, e, ground) => {
    const y = ground(x, z); if (!Number.isFinite(y) || k < 0.004) { K.setXY(i, 0, 0); M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); return; }
    const r = Math.min(l, 0.12), c = (v) => Math.min(0.16, Math.max(-0.16, Number.isFinite(v) ? v : 0)); n.set(c(ground(x - r, z) - ground(x + r, z)), 2 * r, c(ground(x, z - r) - ground(x, z + r))).normalize();
    q.setFromUnitVectors(UP, n).multiply(qy.setFromAxisAngle(UP, yaw)); M.compose(a.set(x, y, z).addScaledVector(n, 0.008), q, s.set(w, 1, l)); mesh.setMatrixAt(i, M); K.setXY(i, k, e);
  };
  return { mesh,
    update(rig, ground, { boot = 1, k = 1, ankle = 0.056 } = {}) {
      if (!mesh.visible) return; let i = 0;
      for (const L of [rig.legL, rig.legR]) {
        L.an.updateWorldMatrix(true, false); a.setFromMatrixPosition(L.an.matrixWorld); b.set(0, 0, 1).transformDirection(L.an.matrixWorld); const sc = s.setFromMatrixScale(L.an.matrixWorld).y, yaw = Math.atan2(b.x, b.z), x = a.x + b.x * 0.045 * sc, z = a.z + b.z * 0.045 * sc, h = Math.max(0, a.y - ankle * sc - ground(x, z)), t = h / sc;
        put(i++, x, z, yaw, (0.150 * boot + t * 0.5) * sc, (0.265 * boot + t * 0.5) * sc, k * sole * Math.exp(-t / 0.07), 0.28 / (1 + t * 5), ground);
      }
      rig.hips.updateWorldMatrix(true, false); a.setFromMatrixPosition(rig.hips.matrixWorld); const sc = s.setFromMatrixScale(rig.hips.matrixWorld).y, h = Math.max(0, a.y - ground(a.x, a.z)) / sc, x = a.x, z = a.z;
      put(i, x, z, 0, 0.62 * boot * sc, 0.62 * boot * sc, k * body * Math.min(1.5, Math.max(0, 1.75 - h * 0.8)) * Math.exp(-Math.max(0, h - 1.05) / 0.5), 0.0, ground);
      mesh.instanceMatrix.needsUpdate = true; K.needsUpdate = true;
    },
    dispose() { scene.remove(mesh); g.dispose(); mesh.dispose(); } };
}
