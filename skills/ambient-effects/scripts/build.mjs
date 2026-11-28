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
const effects = ['halo-field', 'glyph-wind', 'glyph-water', 'glyph-rain', 'flow-field', 'cursor-flashlight'];
for (const e of effects) run([`src/effects/${e}.ts`, ...common, '--format=esm', `--outfile=dist/${e}.js`]);

const sizes = {};
// The mix engine stacks several effects plus the plate kit (skills/plate-effects), so it ships as its own bundle.
run(['src/mix-entry.ts', ...common, '--format=esm', '--outfile=dist/mix.js']);
run(['src/mix-entry.ts', ...common, '--format=iife', '--global-name=AmbientMix', '--outfile=dist/mix.iife.js']);
for (const f of ['ambient-effects.js', 'ambient-effects.iife.js', ...effects.map((e) => `${e}.js`), 'mix.js', 'mix.iife.js']) {
  const buf = readFileSync(join(root, 'dist', f));
  sizes[f] = { bytes: buf.length, gzip: gzipSync(buf, { level: 9 }).length };
}
writeFileSync(join(root, 'dist/sizes.json'), JSON.stringify(sizes, null, 2) + '\n');
const cap = 40 * 1024;
for (const [f, s] of Object.entries(sizes)) {
  if (f.startsWith('mix')) { console.log(`${f.padEnd(26)} ${String(s.gzip).padStart(6)} B gzip (several effects; the per-effect cap does not apply)`); continue; }
  const flag = s.gzip > cap ? '  OVER THE 40 KB CAP' : '';
  console.log(`${f.padEnd(26)} ${String(s.bytes).padStart(7)} B  ${String(s.gzip).padStart(6)} B gzip${flag}`);
}

const bundle = readFileSync(join(root, 'dist/ambient-effects.iife.js'), 'utf8').replace(/<\/script/gi, '<\\/script');
const demoTpl = readFileSync(join(root, 'scripts/demo.template.html'), 'utf8');
const demoPresets = {
  'halo-field': ['halo-confetti', 'Halo field', 'Tiny dashes that grow where a soft halo passes. Move the mouse; click empty ground three times.'],
  'glyph-wind': ['wind-mixed', 'Glyph wind', 'Soft gusts of light travel over a grid of tiny characters. Move the mouse; click empty ground three times.'],
  'glyph-water': ['water-binary', 'Glyph water', 'Ones and zeros that light only where rings pass: your clicks, and a slow drip every few seconds.'],
  'glyph-rain': ['rain-hex', 'Hex rain', 'Thin columns of hex digits drift slowly down, lit in vertical streaks.'],
  'flow-field': ['flow-strokes', 'Flow strokes', 'Short strokes that point along the wind and shimmer as it turns.'],
  'cursor-flashlight': ['flashlight-grid', 'Flashlight grid', 'The 2D fallback: a soft beam follows the mouse over a still grid. A click sends one ring.'],
};
for (const [e, [preset, title, blurb]] of Object.entries(demoPresets)) {
  const html = demoTpl.replace(/__TITLE__/g, title).replace(/__BLURB__/g, blurb).replace(/__PRESET__/g, preset).replace('__BUNDLE__', () => bundle);
  writeFileSync(join(root, 'demos', `${e}.html`), html);
}
const galleryTpl = readFileSync(join(root, 'scripts/gallery.template.html'), 'utf8');
writeFileSync(join(root, 'gallery/index.html'), galleryTpl.replace('__BUNDLE__', () => bundle));
console.log('demos/ and gallery/index.html written');

// The mix viewer pages (local and published footage paths).
execFileSync('python3', ['scripts/mix-viewer.py', 'gallery/mix.html', '../footage/'], { cwd: root, stdio: 'inherit' });
