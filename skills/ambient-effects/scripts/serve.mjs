// Static server for the gallery + a capture drop: POST /capture?name=x with a PNG data URL body
// writes screenshots/x.png. Usage: node scripts/serve.mjs [port]
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.argv[2] || 8120);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.md': 'text/plain; charset=utf-8', '.css': 'text/css' };

createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://x');
  if (req.method === 'POST' && url.pathname === '/capture') {
    const name = (url.searchParams.get('name') || 'shot').replace(/[^a-z0-9_-]/gi, '_');
    let body = '';
    for await (const chunk of req) body += chunk;
    const m = /^data:image\/png;base64,(.+)$/.exec(body);
    if (!m) { res.writeHead(400); res.end('bad body'); return; }
    await mkdir(join(root, 'screenshots'), { recursive: true });
    const out = join(root, 'screenshots', `${name}.png`);
    await writeFile(out, Buffer.from(m[1], 'base64'));
    res.writeHead(200, { 'content-type': 'text/plain' });
    res.end(out);
    return;
  }
  if (req.method === 'POST' && url.pathname === '/stat') {
    let body = '';
    for await (const chunk of req) body += chunk;
    const { appendFile } = await import('node:fs/promises');
    await appendFile(join(root, 'bench.jsonl'), body.replace(/\n/g, ' ') + '\n');
    res.writeHead(200); res.end('ok');
    return;
  }
  let p = normalize(decodeURIComponent(url.pathname));
  if (p.endsWith('/')) p += 'index.html';
  const file = join(root, p);
  if (!file.startsWith(root)) { res.writeHead(403); res.end(); return; }
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(data);
  } catch {
    res.writeHead(404); res.end('not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`ambient gallery on http://127.0.0.1:${port}/gallery/`));
