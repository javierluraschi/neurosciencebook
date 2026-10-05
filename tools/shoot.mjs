#!/usr/bin/env node
// Visual QA: screenshots of built pages (or single figures) in light and dark.
//
//   node tools/shoot.mjs /brain/ --width 1440 --full
//   node tools/shoot.mjs /brain/ --selector "#fig-cns" --theme dark
//   node tools/shoot.mjs --figure cns            render one figure in isolation
//
// Images are written to .shots/ (gitignored). Requires a build in dist/.

import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const OUT = path.join(ROOT, '.shots');
fs.mkdirSync(OUT, { recursive: true });

const argv = process.argv.slice(2);
const opt = (name, def) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : def;
};
const flag = (name) => argv.includes(`--${name}`);
const target = argv.find((a) => a.startsWith('/')) || '/';
const width = Number(opt('width', 1440));
const height = Number(opt('height', 900));
const themes = opt('theme', 'light,dark').split(',');
const selector = opt('selector');
const figure = opt('figure');
const scale = Number(opt('scale', 2));
const scrollTo = opt('scroll');

const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = path.join(DIST, p);
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) {
    res.writeHead(404);
    return res.end('not found');
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
  res.end(fs.readFileSync(f));
});
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;

const browser = await chromium.launch();
const written = [];
for (const theme of themes) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, colorScheme: theme });
  await ctx.addInitScript((t) => localStorage.setItem('theme', t), theme);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  let url = base + target;
  if (figure) url = `${base}/brain/`;
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const slug = (figure ? `fig-${figure}` : target.replace(/\W+/g, '_') || 'home') + (selector ? '-' + selector.replace(/\W+/g, '') : '');
  const file = path.join(OUT, `${slug}-${width}-${theme}.png`);
  if (figure) {
    const el = await page.$(`.fig:has([data-figure="${figure}"]), figure[data-figure="${figure}"]`);
    if (!el) throw new Error(`figure ${figure} not found on page`);
    await el.scrollIntoViewIfNeeded();
    await el.screenshot({ path: file });
  } else if (selector) {
    const el = await page.$(selector);
    if (!el) throw new Error(`selector ${selector} not found`);
    await el.scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
    await el.screenshot({ path: file });
  } else {
    if (scrollTo) {
      await page.evaluate((s) => document.querySelector(s)?.scrollIntoView(), scrollTo);
      await page.waitForTimeout(250);
    }
    await page.screenshot({ path: file, fullPage: flag('full') });
  }
  if (errors.length) console.log(`console errors (${theme}):\n  ` + errors.join('\n  '));
  written.push(file);
  await ctx.close();
}
await browser.close();
server.close();
console.log(written.map((f) => path.relative(ROOT, f)).join('\n'));
