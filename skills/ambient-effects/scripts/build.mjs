// Builds dist/ (ES modules + one IIFE), the self-contained demos/ and gallery/index.html.
// Usage: node scripts/build.mjs   (needs esbuild: set ESBUILD=/path/to/esbuild or have it on PATH)
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const candidates = [process.env.ESBUILD, 'esbuild'].filter(Boolean);
const esbuild = candidates.find((c) => c === 'esbuild' || existsSync(c));
if (!esbuild) throw new Error('esbuild not found; set ESBUILD=/path/to/esbuild');

const run = (args) => execFileSync(esbuild, args, { cwd: root, stdio: ['ignore', 'pipe', 'inherit'] });
mkdirSync(join(root, 'dist'), { recursive: true });
mkdirSync(join(root, 'demos'), { recursive: true });
mkdirSync(join(root, 'gallery'), { recursive: true });

const common = ['--bundle', '--minify', '--target=es2020', '--legal-comments=none'];
run(['src/index.ts', ...common, '--format=esm', '--outfile=dist/ambient-effects.js']);
run(['src/index.ts', ...common, '--format=iife', '--global-name=Ambient', '--outfile=dist/ambient-effects.iife.js']);
const effects = ['halo-field'];
for (const e of effects) run([`src/effects/${e}.ts`, ...common, '--format=esm', `--outfile=dist/${e}.js`]);

const sizes = {};
for (const f of ['ambient-effects.js', 'ambient-effects.iife.js', ...effects.map((e) => `${e}.js`)]) {
  const buf = readFileSync(join(root, 'dist', f));
  sizes[f] = { bytes: buf.length, gzip: gzipSync(buf, { level: 9 }).length };
}
writeFileSync(join(root, 'dist/sizes.json'), JSON.stringify(sizes, null, 2) + '\n');
const cap = 40 * 1024;
for (const [f, s] of Object.entries(sizes)) {
  const flag = s.gzip > cap ? '  OVER THE 40 KB CAP' : '';
  console.log(`${f.padEnd(26)} ${String(s.bytes).padStart(7)} B  ${String(s.gzip).padStart(6)} B gzip${flag}`);
}

const bundle = readFileSync(join(root, 'dist/ambient-effects.iife.js'), 'utf8').replace(/<\/script/gi, '<\\/script');
const demoTpl = readFileSync(join(root, 'scripts/demo.template.html'), 'utf8');
const demoPresets = {
  'halo-field': ['halo-confetti', 'Halo field', 'Tiny dashes that grow where a soft halo passes. Move the mouse; click empty ground three times.'],
};
for (const [e, [preset, title, blurb]] of Object.entries(demoPresets)) {
  const html = demoTpl.replace(/__TITLE__/g, title).replace(/__BLURB__/g, blurb).replace(/__PRESET__/g, preset).replace('__BUNDLE__', () => bundle);
  writeFileSync(join(root, 'demos', `${e}.html`), html);
}
const galleryTpl = readFileSync(join(root, 'scripts/gallery.template.html'), 'utf8');
writeFileSync(join(root, 'gallery/index.html'), galleryTpl.replace('__BUNDLE__', () => bundle));
console.log('demos/ and gallery/index.html written');
