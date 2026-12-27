// Bundles the handful of three.js classes the figurine needs into one small file, and copies the licence next to it.
import { build } from 'esbuild';
import { copyFile, readFile, stat } from 'node:fs/promises';
const { version } = JSON.parse(await readFile(new URL('../node_modules/three/package.json', import.meta.url)));
const out = new URL('../assets/vendor/three/', import.meta.url);
await build({
  entryPoints: ['tools/three-entry.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', legalComments: 'none',
  banner: { js: `/* three.js ${version} (subset) | MIT License | Copyright 2010-2026 three.js authors | https://threejs.org */` },
  outfile: 'assets/vendor/three/three.subset.min.js'
});
await copyFile(new URL('../node_modules/three/LICENSE', import.meta.url), new URL('LICENSE', out));
console.log(`three ${version}: ${Math.round((await stat(new URL('three.subset.min.js', out))).size / 1024)} KB`);
