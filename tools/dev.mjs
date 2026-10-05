#!/usr/bin/env node
// Local preview server with rebuild-on-change and live reload.
//
//   npm run dev                 http://localhost:4321
//   PORT=8080 npm run dev
//   npm run preview             serve dist/ without watching

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT || 4321);
const watch = !process.argv.includes('--no-watch');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json',
  '.pdf': 'application/pdf',
  '.epub': 'application/epub+zip',
};

const clients = new Set();
const RELOAD = `<script>(()=>{const s=new EventSource('/__reload');s.onmessage=()=>location.reload();})();</script>`;

let building = false;
let queued = false;
function build() {
  if (building) {
    queued = true;
    return;
  }
  building = true;
  const t0 = Date.now();
  const child = spawn(process.execPath, [path.join(ROOT, 'tools/build.mjs')], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, BOOK_LENIENT: '1' } });
  child.on('exit', (code) => {
    building = false;
    if (code === 0) {
      console.log(`\u001b[32m✓ rebuilt in ${Date.now() - t0} ms\u001b[0m`);
      for (const res of clients) res.write('data: reload\n\n');
    } else console.log('\u001b[31m✗ build failed — fix the error above\u001b[0m');
    if (queued) {
      queued = false;
      build();
    }
  });
}

function send(res, status, file) {
  const ext = path.extname(file);
  let body = fs.readFileSync(file);
  if (ext === '.html' && watch) body = Buffer.from(body.toString().replace('</body>', `${RELOAD}</body>`));
  res.writeHead(status, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  res.end(body);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === '/__reload') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(': connected\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  let p = decodeURIComponent(url.pathname);
  let file = path.join(DIST, p);
  if (!file.startsWith(DIST)) return send(res, 403, path.join(DIST, '404.html'));
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    if (!p.endsWith('/')) {
      res.writeHead(301, { Location: p + '/' + url.search });
      return res.end();
    }
    file = path.join(file, 'index.html');
  }
  if (fs.existsSync(file)) return send(res, 200, file);
  return send(res, 404, path.join(DIST, '404.html'));
});

if (watch) {
  build();
  const { watch: chokidarWatch } = await import('chokidar');
  let timer;
  chokidarWatch(['content', 'figures', 'theme', 'tools'].map((d) => path.join(ROOT, d)), { ignoreInitial: true }).on('all', (_e, f) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      console.log(`↻ ${path.relative(ROOT, f)}`);
      build();
    }, 80);
  });
}

server.listen(PORT, () => console.log(`\n  Neuroscience Book → http://localhost:${PORT}\n`));
