#!/usr/bin/env node
// Preview figures in isolation: light and dark (web target) plus print, side by side.
//
//   node tools/figure.mjs cns              -> .shots/figure-cns.png
//   node tools/figure.mjs cns lobes --width 560
//
// The page width mimics the article column so text sizes match the site.

import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createContext } from '../figures/lib/svg.mjs';
import { cssDeclarations } from '../figures/lib/palette.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, '.shots');
fs.mkdirSync(OUT, { recursive: true });

const argv = process.argv.slice(2);
const widthArg = argv.indexOf('--width');
const width = widthArg >= 0 ? Number(argv[widthArg + 1]) : 900;
const names = argv.filter((a, i) => !a.startsWith('--') && argv[i - 1] !== '--width');
const fonts = pathToFileURL(path.join(ROOT, 'theme/fonts')).href;

const browser = await chromium.launch();
for (const name of names) {
  const mod = await import(pathToFileURL(path.join(ROOT, 'figures', `${name}.mjs`)).href + `?t=${Date.now()}`);
  const web = mod.default(createContext({ target: 'web', figureId: `f-${name}` }));
  const print = mod.default(createContext({ target: 'print', figureId: `p-${name}` }));
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Inter;src:url(${fonts}/inter.woff2) format('woff2');font-weight:100 900}
@font-face{font-family:Inter;src:url(${fonts}/inter-italic.woff2) format('woff2');font-weight:100 900;font-style:italic}
@font-face{font-family:'Source Serif 4';src:url(${fonts}/source-serif-4.woff2) format('woff2');font-weight:200 900}
body{margin:0;font-family:Inter}
.light{${cssDeclarations('light')}}
.dark{${cssDeclarations('dark')}}
.pane{padding:28px;background:var(--c-surface)}
.print{background:#fff;padding:28px}
.pane svg,.print svg{width:${width}px;height:auto;display:block;overflow:visible}
.tag{font:600 11px Inter;letter-spacing:.08em;text-transform:uppercase;color:#888;margin:0 0 10px}
</style></head><body>
<div class="pane light"><p class="tag">web · light</p>${web}</div>
<div class="pane dark"><p class="tag">web · dark</p>${web}</div>
<div class="print"><p class="tag">print / epub</p>${print}</div>
</body></html>`;
  const page = await browser.newPage({ viewport: { width: width + 56, height: 600 }, deviceScaleFactor: 1.5 });
  // Load from a file URL: Chromium blocks file:// fonts on pages created with setContent.
  const tmp = path.join(OUT, `_figure-${name}.html`);
  fs.writeFileSync(tmp, html);
  await page.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const file = path.join(OUT, `figure-${name}.png`);
  await page.screenshot({ path: file, fullPage: true });
  await page.close();
  console.log(path.relative(ROOT, file));
}
await browser.close();
