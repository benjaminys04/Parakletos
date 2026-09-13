// Local preview that behaves like the Vercel deployment (cleanUrls): /portfolio
// serves portfolio.html, /- serves -.html, /ch serves ch/index.html, and a
// missing path serves 404.html with a real 404. No dependencies.
//
//   node scripts/preview.mjs            # http://localhost:8000
//   node scripts/preview.mjs 3000       # another port
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.argv[2] || 8000);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/vnd.microsoft.icon',
  '.woff2': 'font/woff2', '.txt': 'text/plain',
};

function resolve(urlPath) {
  let p;
  try {
    p = decodeURIComponent(urlPath.split('?')[0]);
  } catch {
    return null; // malformed %-escape → 404, not a crash
  }
  if (p.includes('..')) return null;
  if (p.endsWith('/')) p += 'index.html';
  for (const candidate of [p, `${p}.html`, `${p}/index.html`]) {
    const f = path.join(ROOT, candidate);
    if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  }
  return null;
}

http
  .createServer((req, res) => {
    const file = resolve(req.url);
    if (!file) {
      res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
      return res.end(fs.readFileSync(path.join(ROOT, '404.html')));
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(fs.readFileSync(file));
  })
  .listen(PORT, () => console.log(`parakletos preview → http://localhost:${PORT}`));
