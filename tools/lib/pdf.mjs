// PDF edition: render the book to print HTML and typeset it with WeasyPrint.

import fs from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { toHtml } from 'hast-util-to-html';
import { renderChapters } from '../build.mjs';
import { esc } from '../../figures/lib/svg.mjs';

export function frontMatter(book, chapters, figures) {
  const cover = figures.names.includes('cover') ? figures.render('cover', 'print') : '';
  const contents = chapters
    .map((c) =>
      c.slug
        ? `<li class="toc-chapter"><a href="#ch-${c.number}">${c.number} &#8194;${esc(c.title)}</a></li>${(c.toc || [])
            .filter((s) => s.number)
            .map((s) => `<li class="toc-section"><a href="#${s.id}">${s.number} &#8194;${esc(s.title)}</a></li>`)
            .join('')}`
        : `<li class="toc-chapter planned">${c.number} &#8194;${esc(c.title)} — in progress</li>`,
    )
    .join('');
  const year = new Date().getFullYear();
  return `
<section class="title-page">
  <div class="art">${cover}</div>
  <div>
    <p class="kicker">${esc(book.subtitle)}</p>
    <h1>${esc(book.title)}</h1>
    <p class="author">${esc(book.author)}</p>
  </div>
</section>
<section class="copyright-page">
  <p><strong>${esc(book.title)}</strong> — ${esc(book.subtitle)}</p>
  <p>By ${esc(book.author)}, ${esc(book.author_role || '')} ${esc(book.affiliation.name)} (${esc(book.affiliation.url.replace(/^https?:\/\//, ''))}).</p>
  <p>Notes on <em>${esc(book.based_on.title)}</em>, ${esc(book.based_on.edition)}, edited by ${esc(book.based_on.editors)} (${esc(book.based_on.publisher)}, ${book.based_on.year}). All figures are original illustrations.</p>
  <p>© ${year} ${esc(book.author)}. Licensed under ${esc(book.license.name)} (${esc(book.license.url)}).</p>
  <p>Draft edition, ${new Date().toISOString().slice(0, 10)}. The latest version is at ${esc(book.url.replace(/^https?:\/\//, ''))}.</p>
</section>
<section class="contents-page">
  <h2>Contents</h2>
  <ol>${contents}</ol>
</section>`;
}

export async function buildPdf({ book, chapters }, figures, { root, out }) {
  const rendered = await renderChapters(chapters, 'print', figures);
  const withToc = chapters.map((c) => rendered.find((r) => r.number === c.number) || c);
  const body = rendered
    .map(
      (ch) => `
<section class="chapter" id="ch-${ch.number}">
  <header class="chapter-head">
    <p class="chapter-kicker">Chapter ${ch.number}</p>
    <h1 class="chapter-title">${esc(ch.title)}</h1>
    ${ch.meta.subtitle ? `<p class="chapter-subtitle">${esc(ch.meta.subtitle)}</p>` : ''}
    <dl class="chapter-meta">${ch.meta.kandel ? `<dt>Based on</dt><dd>${ch.meta.kandel}</dd>` : ''}</dl>
  </header>
  ${toHtml(ch.tree, { allowDangerousHtml: true })}
</section>`,
    )
    .join('\n');

  const css = pathToFileURL(path.join(root, 'theme/print/print.css')).href;
  const html = `<!doctype html>
<html lang="${book.language}">
<head>
<meta charset="utf-8">
<title>${esc(book.title)}</title>
<meta name="author" content="${esc(book.author)}">
<meta name="description" content="${esc(book.description)}">
<link rel="stylesheet" href="${css}">
</head>
<body>
${frontMatter(book, withToc, figures)}
${body}
</body>
</html>`;

  const work = path.join(root, '.cache', 'print');
  await fs.mkdir(work, { recursive: true });
  const htmlFile = path.join(work, 'book.html');
  await fs.writeFile(htmlFile, html);
  await fs.mkdir(out, { recursive: true });
  const pdfFile = path.join(out, book.downloads.pdf);
  const res = spawnSync('weasyprint', [htmlFile, pdfFile], { encoding: 'utf8' });
  if (res.error) throw new Error(`WeasyPrint is required for the PDF (pip install weasyprint): ${res.error.message}`);
  const warnings = (res.stderr || '').split('\n').filter((l) => l.trim() && !/Ignored `(hyphens|text-wrap|font-optical-sizing)/.test(l));
  if (warnings.length) console.warn(warnings.slice(0, 20).join('\n'));
  if (res.status !== 0) throw new Error(`WeasyPrint failed with status ${res.status}`);
  return pdfFile;
}
