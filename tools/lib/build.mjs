// Takes the parts of two libraries the game uses, and nothing else, into js/lib. three.js itself stays outside: the page loads it once for everybody.
//   npm i esbuild three@0.182.0 postprocessing@6.39.6 three.quarks@0.18.0 quarks.core@0.18.0      (in any folder)
//   node tools/lib/build.mjs <that folder>
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const dir = path.resolve(process.argv[2] || '.'), out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../js/lib'), { build } = createRequire(path.join(dir, 'x.js'))('esbuild');
const parts = {
  'postprocessing.js': ['postprocessing 6.39.6, zlib licence, (c) Raoul van Rüschen, github.com/pmndrs/postprocessing: the part js/glow.js uses', "export { BloomEffect } from 'postprocessing';"],
  'quarks.js': ['three.quarks and quarks.core 0.18.0, MIT licence, (c) Alchemist0823, github.com/Alchemist0823/three.quarks: the part js/particles.js uses',
    "export { BatchedRenderer, ParticleSystem, RenderMode } from 'three.quarks'; export { ConstantValue, IntervalValue, PiecewiseBezier, Bezier, SizeOverLife, ColorOverLife, SpeedOverLife, RotationOverLife, ApplyForce, Gradient, Vector3, Vector4, PointEmitter, ConstantColor, RandomQuatGenerator } from 'quarks.core';"],
};
for (const [f, [note, contents]] of Object.entries(parts)) {
  const r = await build({ stdin: { contents, resolveDir: dir }, bundle: true, format: 'esm', minify: true, target: 'es2020', external: ['three'], legalComments: 'none', banner: { js: `/* ${note}. Made by tools/lib/build.mjs */` }, outfile: path.join(out, f), metafile: true });
  console.log(f, (Object.values(r.metafile.outputs)[0].bytes / 1024).toFixed(0) + ' KB');
}
