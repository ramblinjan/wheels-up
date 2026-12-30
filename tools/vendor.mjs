// Bundles the parts of three.js the site uses. npm i --no-save three@0.188.0 esbuild && node tools/vendor.mjs
import { build } from 'esbuild';
await build({ stdin: { contents: `export * from 'three';
export { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
export { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
export { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
export { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
export { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
export { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';`, resolveDir: process.cwd() }, bundle: true, minify: true, format: 'esm', outfile: 'public/vendor/three.js', legalComments: 'inline' });
