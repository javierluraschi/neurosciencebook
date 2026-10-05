#!/usr/bin/env node
// Renders the cover artwork to PNG: the EPUB cover (1600 x 2400) and the social
// sharing card (1200 x 630), plus the PNG icons drawn from the logo (favicon.ico
// and the iOS touch icon). Run after changing the title, the cover figure, or the
// logo:
//
//   npm run covers
//
// Output goes to theme/static/ so the website build can copy it as is.
// (favicon.svg is written by the build itself, from tools/lib/logo.mjs.)

import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import YAML from 'yaml';
import { ROOT } from './build.mjs';
import { createContext, esc } from '../figures/lib/svg.mjs';
import cover from '../figures/cover.mjs';
import { iconSvg } from './lib/logo.mjs';

const book = YAML.parse(await fs.readFile(path.join(ROOT, 'content/book.yml'), 'utf8'));
const art = cover(createContext({ target: 'print', figureId: 'cover' }));
const fonts = pathToFileURL(path.join(ROOT, 'theme/fonts')).href;
const fontCss = `
@font-face{font-family:'Source Serif 4';src:url(${fonts}/source-serif-4.woff2) format('woff2');font-weight:200 900}
@font-face{font-family:'Source Serif 4';src:url(${fonts}/source-serif-4-italic.woff2) format('woff2');font-weight:200 900;font-style:italic}
@font-face{font-family:Inter;src:url(${fonts}/inter.woff2) format('woff2');font-weight:100 900}`;

const pages = {
  cover: {
    w: 1600,
    h: 2400,
    html: `<div class="c">
      <div class="art">${art}</div>
      <div class="t">
        <p class="kicker">${esc(book.subtitle)}</p>
        <h1>${esc(book.title)}</h1>
        <p class="by">${esc(book.author)}</p>
      </div></div>`,
    css: `.c{width:1600px;height:2400px;background:#fcfcfa;position:relative;overflow:hidden}
      .art{position:absolute;left:300px;top:120px;width:1000px;height:1100px}
      .art svg{width:100%;height:100%}
      .t{position:absolute;left:150px;right:150px;top:1360px}
      h1{font:600 190px/0.95 'Source Serif 4';letter-spacing:-0.03em;margin:0;color:#1d1c1a}
      .kicker{font:650 46px/1 Inter;letter-spacing:0.14em;text-transform:uppercase;color:#b8461b;margin:0 0 48px}
      .by{font:500 54px/1.2 Inter;color:#52514e;margin:70px 0 0}`,
  },
  og: {
    w: 1200,
    h: 630,
    html: `<div class="c">
      <div class="t">
        <p class="kicker">${esc(book.subtitle)}</p>
        <h1>${esc(book.title)}</h1>
        <p class="lede">${esc(book.description)}</p>
        <p class="url">neurosciencebook.com</p>
      </div>
      <div class="art">${art}</div></div>`,
    css: `.c{width:1200px;height:630px;background:#fcfcfa;position:relative;overflow:hidden}
      .t{position:absolute;left:80px;top:96px;width:620px}
      h1{font:600 92px/0.98 'Source Serif 4';letter-spacing:-0.03em;margin:0;color:#1d1c1a}
      .kicker{font:650 22px/1 Inter;letter-spacing:0.14em;text-transform:uppercase;color:#b8461b;margin:0 0 26px}
      .lede{font:400 26px/1.45 'Source Serif 4';color:#52514e;margin:30px 0 0}
      .url{font:600 22px/1 Inter;color:#1d1c1a;margin:34px 0 0}
      .art{position:absolute;right:30px;top:-20px;width:520px;height:680px}
      .art svg{width:100%;height:100%}`,
  },
};

const outDir = path.join(ROOT, 'theme/static/assets');
await fs.mkdir(path.join(outDir, 'og'), { recursive: true });
const browser = await chromium.launch();
for (const [name, p] of Object.entries(pages)) {
  const page = await browser.newPage({ viewport: { width: p.w, height: p.h } });
  // Load from a file URL: Chromium blocks file:// fonts on pages created with setContent.
  const tmp = path.join(ROOT, '.shots', `_${name}.html`);
  await fs.mkdir(path.dirname(tmp), { recursive: true });
  await fs.writeFile(tmp, `<!doctype html><html><head><meta charset="utf-8"><style>${fontCss}body{margin:0}${p.css}</style></head><body>${p.html}</body></html>`);
  await page.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const file = name === 'og' ? path.join(outDir, 'og/default.png') : path.join(outDir, 'cover.png');
  await page.screenshot({ path: file });
  console.log(path.relative(ROOT, file));
  await page.close();
}

// Icons -----------------------------------------------------------------------------
async function png(svg, size, { transparent = false } = {}) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<!doctype html><html><head><style>html,body{margin:0;background:transparent}svg{display:block}</style></head><body>${svg}</body></html>`);
  const data = await page.screenshot({ omitBackground: transparent });
  await page.close();
  return data;
}

/** An .ico file holding PNG frames (supported by every current browser). */
function ico(frames) {
  const head = Buffer.alloc(6 + 16 * frames.length);
  head.writeUInt16LE(1, 2); // type: icon
  head.writeUInt16LE(frames.length, 4);
  let offset = head.length;
  frames.forEach(({ size, data }, i) => {
    const e = 6 + 16 * i;
    head.writeUInt8(size, e);
    head.writeUInt8(size, e + 1);
    head.writeUInt16LE(1, e + 4); // color planes
    head.writeUInt16LE(32, e + 6); // bits per pixel
    head.writeUInt32LE(data.length, e + 8);
    head.writeUInt32LE(offset, e + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...frames.map((f) => f.data)]);
}

const staticDir = path.join(ROOT, 'theme/static');
const frames = [];
for (const size of [16, 32]) frames.push({ size, data: await png(iconSvg({ size }), size, { transparent: true }) });
await fs.writeFile(path.join(staticDir, 'favicon.ico'), ico(frames));
console.log('theme/static/favicon.ico');
await fs.writeFile(path.join(staticDir, 'apple-touch-icon.png'), await png(iconSvg({ size: 180, bleed: true, scale: 0.92 }), 180));
console.log('theme/static/apple-touch-icon.png');
await browser.close();
