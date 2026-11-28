// Render every footage look to a seamless 8 s loop (24 fps, 1280x720) plus a poster.
// node footage/src/render.mjs [look ...]   (needs headless Brave with GPU, ffmpeg on PATH)
import { chromium } from 'playwright'; // npm i -D playwright
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..');
const FPS = 24;
const b = await chromium.launch({ executablePath: '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })).newPage();
p.on('pageerror', (e) => console.log('PAGE', e.message));
await p.goto('file://' + join(here, 'studio.html'));
const all = await p.evaluate(() => window.LOOKS);
const LOOP = await p.evaluate(() => window.LOOP);
const looks = process.argv.slice(2).length ? process.argv.slice(2) : all;
for (const name of looks) {
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'slow', '-crf', '26', '-movflags', '+faststart', join(out, `${name}.mp4`)]);
  const n = Math.round(LOOP * FPS);
  for (let i = 0; i < n; i++) {
    await p.evaluate(([nm, t]) => window.draw(nm, t), [name, i / FPS]);
    const png = await p.locator('#c').screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i === Math.round(n * 0.3)) await p.locator('#c').screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 80 });
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log('rendered', name);
}
await b.close();
