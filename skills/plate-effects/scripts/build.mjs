// Builds dist/ (an ES module, one IIFE with the global `Plate`, and the pure maths module the
// tests import) and the self-contained gallery/live.html.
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
mkdirSync(join(root, 'gallery'), { recursive: true });

const common = ['--bundle', '--minify', '--target=es2020', '--legal-comments=none'];
run(['src/index.ts', ...common, '--format=esm', '--outfile=dist/plate-effects.js']);
run(['src/index.ts', ...common, '--format=iife', '--global-name=Plate', '--outfile=dist/plate-effects.iife.js']);
run(['src/math.ts', '--bundle', '--target=es2020', '--format=esm', '--outfile=dist/plate-math.js']);

const sizes = {};
for (const f of ['plate-effects.js', 'plate-effects.iife.js']) {
  const buf = readFileSync(join(root, 'dist', f));
  sizes[f] = { bytes: buf.length, gzip: gzipSync(buf, { level: 9 }).length };
}
writeFileSync(join(root, 'dist/sizes.json'), JSON.stringify(sizes, null, 2) + '\n');
const cap = 40 * 1024;
for (const [f, s] of Object.entries(sizes)) {
  const flag = s.gzip > cap ? '  OVER THE 40 KB CAP' : '';
  console.log(`${f.padEnd(24)} ${String(s.bytes).padStart(7)} B  ${String(s.gzip).padStart(6)} B gzip${flag}`);
}

const bundle = readFileSync(join(root, 'dist/plate-effects.iife.js'), 'utf8').replace(/<\/script/gi, '<\\/script');
const tpl = readFileSync(join(root, 'scripts/live.template.html'), 'utf8');
writeFileSync(join(root, 'gallery/live.html'), tpl.replace('__BUNDLE__', () => bundle));
console.log('gallery/live.html written');
