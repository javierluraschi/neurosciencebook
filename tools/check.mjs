#!/usr/bin/env node
// Quality checks for the built site (run `npm run build` first):
//   - every in-page link (#id) resolves, and no id is defined twice
//   - every local asset a page references exists
//   - every page loads in a browser without console errors or failed requests
//
//   npm run check

import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const pages = [];
(function walk(dir) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (f.endsWith('.html')) pages.push(p);
  }
})(DIST);

let problems = 0;
const fail = (msg) => {
  problems += 1;
  console.log(`✗ ${msg}`);
};

for (const file of pages) {
  const html = fs.readFileSync(file, 'utf8');
  const rel = path.relative(DIST, file);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dup.length) fail(`${rel}: duplicate ids ${[...new Set(dup)].join(', ')}`);
  const idSet = new Set(ids);
  for (const [, href] of html.matchAll(/href="#([^"]+)"/g)) if (!idSet.has(decodeURIComponent(href))) fail(`${rel}: broken in-page link #${href}`);
  for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
    const target = path.join(DIST, url);
    const ok = fs.existsSync(target) && (fs.statSync(target).isFile() || fs.existsSync(path.join(target, 'index.html')));
    if (!ok) fail(`${rel}: missing local resource ${url}`);
  }
}

// Browser pass
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.xml': 'application/xml' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = path.join(DIST, p);
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) {
    res.writeHead(404);
    return res.end();
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
  res.end(fs.readFileSync(f));
});
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;
const browser = await chromium.launch();
for (const theme of ['light', 'dark']) {
  const ctx = await browser.newContext({ colorScheme: theme });
  for (const file of pages.filter((p) => !p.endsWith('404.html'))) {
    const url = '/' + path.relative(DIST, file).replace(/index\.html$/, '');
    const page = await ctx.newPage();
    page.on('pageerror', (e) => fail(`${url} (${theme}): ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && fail(`${url} (${theme}): console: ${m.text()}`));
    page.on('requestfailed', (r) => fail(`${url} (${theme}): request failed ${r.url()}`));
    page.on('response', (r) => r.status() >= 400 && fail(`${url} (${theme}): HTTP ${r.status()} ${r.url()}`));
    await page.goto(base + url, { waitUntil: 'networkidle' });
    await page.close();
  }
  await ctx.close();
}
await browser.close();
server.close();

console.log(problems ? `\n${problems} problem(s) in ${pages.length} pages` : `✓ ${pages.length} pages: links, ids, assets, and browser loads all clean`);
process.exit(problems ? 1 : 0);
