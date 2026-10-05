#!/usr/bin/env node
// Builds the website into dist/ and, with --epub / --pdf, the downloadable editions.
//
//   node tools/build.mjs            website only
//   node tools/build.mjs --epub     + EPUB 3   (dist/downloads/*.epub)
//   node tools/build.mjs --pdf      + PDF      (dist/downloads/*.pdf, needs WeasyPrint)

import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { toHtml } from 'hast-util-to-html';
import { renderMarkdown, splitFrontMatter } from './lib/markdown.mjs';
import { loadFigures, parseSvg } from './lib/figures.mjs';
import { chapterPage, homePage, notFoundPage } from './lib/templates.mjs';
import { faviconSvg } from './lib/logo.mjs';
import { cssDeclarations } from '../figures/lib/palette.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DIST = path.join(ROOT, 'dist');
const rel = (...p) => path.join(ROOT, ...p);
const read = (p) => fs.readFile(rel(p), 'utf8');

async function write(file, data) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, data);
}

const hash = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 10);

/** When the book was started: the repository's first commit, else book.yml's `started`. */
function startedDate(book) {
  try {
    const root = execSync('git rev-list --max-parents=0 HEAD', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim().split('\n').pop();
    const iso = execSync(`git log -1 --format=%aI ${root}`, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    if (iso) return new Date(iso);
  } catch {}
  return new Date(book.started);
}

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

/** Values available to content as {{name}} placeholders. */
export function bookVariables(book) {
  const started = startedDate(book);
  const years = Math.floor((Date.now() - started.getTime()) / (365.2425 * 24 * 3600 * 1000));
  return { startedYear: String(started.getUTCFullYear()), years: String(years), yearsInWords: WORDS[years] ?? String(years) };
}

export const fillVariables = (src, vars) => src.replace(/\{\{(\w+)\}\}/g, (m, k) => vars[k] ?? m);

/** Load book.yml and every chapter source; number chapters in order. */
export async function loadBook() {
  const book = YAML.parse(await read('content/book.yml'));
  book.vars = bookVariables(book);
  const chapters = [];
  let number = 0;
  for (const entry of book.chapters) {
    number += 1;
    if (entry.file) {
      const src = await read(path.join('content', entry.file));
      const { data } = splitFrontMatter(src);
      chapters.push({ number, slug: data.slug, title: data.title, summary: data.summary, file: entry.file, src, meta: data });
    } else {
      chapters.push({ number, title: entry.title, summary: entry.summary });
    }
  }
  return { book, chapters };
}

/** Render every available chapter for a target. */
export async function renderChapters(chapters, target, figures) {
  const counters = { principle: 0 };
  const out = [];
  for (const ch of chapters.filter((c) => c.slug)) {
    const res = await renderMarkdown(ch.src, {
      file: ch.file,
      target,
      renderFigure: figures.render,
      parseSvg,
      counters,
    });
    out.push({ ...ch, ...res });
  }
  return out;
}

function tokensCss() {
  return [
    `:root{${cssDeclarations('light')}color-scheme:light}`,
    `:root[data-theme="dark"]{${cssDeclarations('dark')}color-scheme:dark}`,
    `@media (prefers-color-scheme:dark){:root:not([data-theme]){${cssDeclarations('dark')}color-scheme:dark}}`,
  ].join('\n');
}

// The site is built into a temporary directory and swapped into place, so a
// concurrent build (e.g. the dev server) never serves a half-written dist/.
async function swapIntoDist(out) {
  if (existsSync(path.join(DIST, 'downloads'))) await fs.cp(path.join(DIST, 'downloads'), path.join(out, 'downloads'), { recursive: true });
  const old = `${DIST}.old-${process.pid}`;
  if (existsSync(DIST)) await fs.rename(DIST, old);
  await fs.rename(out, DIST);
  await fs.rm(old, { recursive: true, force: true });
}

async function buildWeb({ book, chapters }, figures) {
  const OUT = `${DIST}.tmp-${process.pid}`;
  await fs.rm(OUT, { recursive: true, force: true });
  await fs.mkdir(OUT, { recursive: true });

  // Assets ---------------------------------------------------------------------
  const css = tokensCss() + '\n' + (await read('theme/web/site.css'));
  const js = await read('theme/web/app.js');
  const assets = { css: `/assets/site.css?v=${hash(css)}`, js: `/assets/app.js?v=${hash(js)}` };
  await write(path.join(OUT, 'assets/site.css'), css);
  await write(path.join(OUT, 'assets/app.js'), js);
  await fs.cp(rel('theme/fonts'), path.join(OUT, 'assets/fonts'), { recursive: true });
  await fs.cp(rel('theme/static'), OUT, { recursive: true });
  await write(path.join(OUT, 'favicon.svg'), faviconSvg());

  book.hasDownloads =
    existsSync(path.join(DIST, 'downloads', book.downloads.pdf)) && existsSync(path.join(DIST, 'downloads', book.downloads.epub));

  // Chapters ---------------------------------------------------------------------
  const rendered = await renderChapters(chapters, 'web', figures);
  for (const ch of rendered) {
    const idx = chapters.indexOf(chapters.find((c) => c.number === ch.number));
    const prevCh = chapters[idx - 1];
    const nextCh = chapters[idx + 1];
    const link = (c) => (c ? (c.slug ? { href: `/${c.slug}/`, label: `${c.number} · ${c.title}` } : { label: `${c.number} · ${c.title}` }) : null);
    const html = toHtml(ch.tree, { allowDangerousHtml: true });
    const page = chapterPage({
      book,
      assets,
      chapter: ch,
      html,
      toc: ch.toc,
      prev: prevCh?.slug ? link(prevCh) : null,
      next: link(nextCh),
      minutes: Math.max(1, Math.round(ch.words / 230 / 5) * 5),
    });
    await write(path.join(OUT, ch.slug, 'index.html'), page);
  }

  // Home -------------------------------------------------------------------------
  const intro = await renderMarkdown(fillVariables(await read('content/index.md'), book.vars), {
    file: 'content/index.md',
    target: 'web',
    renderFigure: figures.render,
    parseSvg,
  });
  const coverSvg = figures.names.includes('cover') ? figures.render('cover', 'web') : '';
  await write(
    path.join(OUT, 'index.html'),
    homePage({ book, assets, chapters, introHtml: toHtml(intro.tree, { allowDangerousHtml: true }), coverSvg }),
  );
  await write(path.join(OUT, '404.html'), notFoundPage({ book, assets }));

  // Crawlers -----------------------------------------------------------------------
  const urls = ['/', ...rendered.map((c) => `/${c.slug}/`)].map((p) => new URL(p, book.url).href);
  await write(
    path.join(OUT, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${u}</loc></url>`)
      .join('\n')}\n</urlset>\n`,
  );
  await write(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${new URL('/sitemap.xml', book.url).href}\n`);

  await swapIntoDist(OUT);
  return rendered;
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const t0 = Date.now();
  const bookData = await loadBook();
  const figures = await loadFigures(rel('figures'));

  if (args.has('--epub')) {
    const { buildEpub } = await import('./lib/epub.mjs');
    const file = await buildEpub(bookData, figures, { root: ROOT, out: path.join(DIST, 'downloads') });
    console.log(`epub  ${path.relative(ROOT, file)}`);
  }
  if (args.has('--pdf')) {
    const { buildPdf } = await import('./lib/pdf.mjs');
    const file = await buildPdf(bookData, figures, { root: ROOT, out: path.join(DIST, 'downloads') });
    console.log(`pdf   ${path.relative(ROOT, file)}`);
  }

  const rendered = await buildWeb(bookData, figures);
  for (const ch of rendered) console.log(`web   /${ch.slug}/  ${ch.words} words, ${ch.figures.length} figures, ${ch.notes.size} notes`);
  console.log(`built in ${Date.now() - t0} ms`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err.stack || err.message);
    process.exit(1);
  });
}
