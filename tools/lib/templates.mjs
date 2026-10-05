// HTML templates for the website.

import { esc } from '../../figures/lib/svg.mjs';
import { logo } from './logo.mjs';

// ---------------------------------------------------------------------------
// Icons (24px grid, stroke-based, inherit currentColor)

const icon = (d, extra = '') =>
  `<svg class="icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"${extra}>${d}</svg>`;

export const icons = {
  sun: icon('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.7 4.7l1.6 1.6M17.7 17.7l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.7 19.3l1.6-1.6M17.7 6.3l1.6-1.6"/>'),
  moon: icon('<path d="M20.2 14.6A8.3 8.3 0 0 1 9.4 3.8a8.3 8.3 0 1 0 10.8 10.8Z"/>'),
  menu: icon('<path d="M4 7h16M4 12h16M4 17h10"/>'),
  close: icon('<path d="M6 6l12 12M18 6L6 18"/>'),
  arrowRight: icon('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  arrowLeft: icon('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
  download: icon('<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>'),
  book: icon('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15Z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>'),
};

// ---------------------------------------------------------------------------
// Layout

export function layout({ book, assets, title, description, path, body, bodyClass = '', head = '', ogImage }) {
  const url = new URL(path, book.url).href;
  const fullTitle = title ? `${title} · ${book.title}` : `${book.title}: ${book.subtitle}`;
  const image = new URL(ogImage || '/assets/og/default.png', book.url).href;
  return `<!doctype html>
<html lang="${book.language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description || book.description)}">
<meta name="author" content="${esc(book.author)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="${bodyClass.includes('chapter') ? 'article' : 'website'}">
<meta property="og:site_name" content="${esc(book.title)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description || book.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${image}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#fcfcfa" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#171716" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/source-serif-4.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${assets.css}">
<script>(function(){try{var t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.setAttribute('data-theme',t)}catch(e){}})();</script>
<script type="module" src="${assets.js}"></script>
${head}
</head>
<body class="${bodyClass}">
<a class="skip-link" href="#content">Skip to content</a>
${body}
</body>
</html>
`;
}

function themeToggle() {
  return `<button class="icon-btn theme-toggle" type="button" aria-label="Toggle dark mode" title="Toggle dark mode">
  <span class="theme-icon theme-icon-light">${icons.moon}</span><span class="theme-icon theme-icon-dark">${icons.sun}</span>
</button>`;
}

function downloadsLinks(book, cls = '') {
  if (!book.hasDownloads) return '';
  return `<a class="text-btn ${cls}" href="/downloads/${book.downloads.pdf}" download>${icons.download}<span>PDF</span></a>
<a class="text-btn ${cls}" href="/downloads/${book.downloads.epub}" download>${icons.download}<span>EPUB</span></a>`;
}

export function topbar({ book, chapter }) {
  return `<header class="topbar">
  <div class="topbar-inner">
    ${chapter ? `<button class="icon-btn toc-toggle" type="button" aria-controls="toc" aria-expanded="false" aria-label="Show contents" title="Contents">${icons.menu}</button>` : ''}
    <a class="brand" href="/" aria-label="${esc(book.title)} — home">${logo}<span class="brand-name">${esc(book.title)}</span></a>
    ${chapter ? `<div class="topbar-context" aria-hidden="true"><span class="ctx-chapter">${chapter.number} · ${esc(chapter.title)}</span><span class="ctx-section"></span></div>` : '<div class="topbar-spacer"></div>'}
    <nav class="topbar-actions" aria-label="Site">
      ${downloadsLinks(book, 'hide-sm')}
      ${themeToggle()}
    </nav>
  </div>
  ${chapter ? '<div class="progress" aria-hidden="true"><div class="progress-bar"></div></div>' : ''}
</header>`;
}

export function footer({ book }) {
  const year = new Date().getFullYear();
  return `<footer class="site-footer">
  <div class="site-footer-inner">
    <p class="footer-brand">${logo}<span><strong>${esc(book.title)}</strong><br>${esc(book.subtitle)}</span></p>
    <p class="footer-note">Notes on <cite>${esc(book.based_on.title)}</cite> (${esc(book.based_on.edition)}), edited by ${esc(book.based_on.editors)}. All figures are original illustrations.</p>
    <p class="footer-legal">© ${year} ${esc(book.author)} · <a href="${book.affiliation.url}" rel="noopener">${esc(book.affiliation.name)}</a> · <a href="${book.license.url}" rel="license noopener">${esc(book.license.name)}</a></p>
  </div>
</footer>`;
}

// ---------------------------------------------------------------------------
// Chapter page

function tocList(toc) {
  return `<ol class="toc-list">${toc
    .map(
      (s) => `<li class="toc-item"><a class="toc-link" href="#${s.id}" data-target="${s.id}">${s.number ? `<span class="toc-num">${s.number}</span>` : ''}<span class="toc-text">${esc(s.title)}</span></a>${
        s.children?.length
          ? `<ol class="toc-sub">${s.children
              .map((c) => `<li><a class="toc-link toc-link-sub" href="#${c.id}" data-target="${c.id}">${esc(c.title)}</a></li>`)
              .join('')}</ol>`
          : ''
      }</li>`,
    )
    .join('')}</ol>`;
}

export function chapterPage({ book, assets, chapter, html, toc, prev, next, minutes }) {
  const b = chapter.meta;
  const body = `${topbar({ book, chapter })}
<div class="layout">
  <nav id="toc" class="toc" aria-label="Chapter contents">
    <div class="toc-inner">
      <a class="toc-home" href="/">${icons.arrowLeft}<span>All chapters</span></a>
      <p class="toc-kicker">Chapter ${chapter.number}</p>
      <p class="toc-title"><a href="#top">${esc(chapter.title)}</a></p>
      ${tocList(toc)}
    </div>
  </nav>
  <div class="toc-scrim" hidden></div>
  <main id="content" class="chapter" tabindex="-1">
    <header class="chapter-head" id="top">
      <p class="chapter-kicker"><span>Chapter</span> <span class="chapter-kicker-num">${chapter.number}</span></p>
      <h1 class="chapter-title">${esc(chapter.title)}</h1>
      ${b.subtitle ? `<p class="chapter-subtitle">${esc(b.subtitle)}</p>` : ''}
      <dl class="chapter-meta">
        ${b.kandel ? `<div><dt>Based on</dt><dd>${b.kandel}</dd></div>` : ''}
        <div><dt>Reading time</dt><dd>About ${minutes} minute${minutes === 1 ? '' : 's'}</dd></div>
        ${b.updated ? `<div><dt>Updated</dt><dd><time datetime="${b.updated}">${formatDate(b.updated)}</time></dd></div>` : ''}
      </dl>
    </header>
    <article class="prose">
${html}
    </article>
    <nav class="chapter-nav" aria-label="Chapters"><div class="chapter-nav-inner">
      ${prev ? `<a class="chapter-nav-link prev" href="${prev.href}"><span class="chapter-nav-dir">${icons.arrowLeft} Previous</span><span class="chapter-nav-title">${esc(prev.label)}</span></a>` : '<span></span>'}
      ${
        next?.href
          ? `<a class="chapter-nav-link next" href="${next.href}"><span class="chapter-nav-dir">Next ${icons.arrowRight}</span><span class="chapter-nav-title">${esc(next.label)}</span></a>`
          : next
            ? `<span class="chapter-nav-link next soon"><span class="chapter-nav-dir">Coming next</span><span class="chapter-nav-title">${esc(next.label)}</span></span>`
            : '<span></span>'
      }
    </div></nav>
  </main>
</div>
${footer({ book })}`;
  return layout({
    book,
    assets,
    title: `${chapter.number} ${chapter.title}`,
    description: b.description,
    path: `/${chapter.slug}/`,
    body,
    bodyClass: 'page-chapter',
  });
}

function formatDate(iso) {
  const d = new Date(iso + 'T00:00:00Z');
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

// ---------------------------------------------------------------------------
// Home page

export function homePage({ book, assets, chapters, introHtml, coverSvg }) {
  const first = chapters.find((c) => c.slug);
  const rows = chapters
    .map((c) => {
      const inner = `<span class="contents-num">${c.number}</span>
        <span class="contents-body"><span class="contents-title">${esc(c.title)}</span><span class="contents-summary">${esc(c.summary || '')}</span></span>
        <span class="contents-status ${c.slug ? 'is-ready' : ''}">${c.slug ? 'Read' : 'Planned'}</span>`;
      return c.slug
        ? `<li><a class="contents-row is-available" href="/${c.slug}/">${inner}</a></li>`
        : `<li><div class="contents-row is-planned">${inner}</div></li>`;
    })
    .join('\n');
  const body = `${topbar({ book })}
<main id="content" class="home" tabindex="-1">
  <section class="hero">
    <div class="hero-text">
      <p class="hero-kicker">Work in progress · ${chapters.filter((c) => c.slug).length} of ${chapters.length} chapters</p>
      <h1 class="hero-title">${esc(book.title)}</h1>
      <p class="hero-subtitle">${esc(book.subtitle)}</p>
      <p class="hero-lede">${esc(book.description)}</p>
      <div class="hero-actions">
        ${first ? `<a class="btn btn-primary" href="/${first.slug}/">Start reading: Chapter ${first.number}, ${esc(first.title)} ${icons.arrowRight}</a>` : ''}
        ${book.hasDownloads ? `<a class="btn" href="/downloads/${book.downloads.pdf}" download>${icons.download} PDF</a><a class="btn" href="/downloads/${book.downloads.epub}" download>${icons.download} EPUB</a>` : ''}
      </div>
      <p class="hero-byline">By <a href="${book.author_url}" rel="noopener me">${esc(book.author)}</a>, ${esc(book.author_role || '')} <a href="${book.affiliation.url}" rel="noopener">${esc(book.affiliation.name)}</a></p>
    </div>
    <div class="hero-art" aria-hidden="true">${coverSvg || ''}</div>
  </section>
  <section class="home-intro prose">
${introHtml}
  </section>
  <section class="contents" aria-labelledby="contents-title">
    <h2 id="contents-title" class="contents-heading">Contents</h2>
    <ol class="contents-list">
${rows}
    </ol>
  </section>
</main>
${footer({ book })}`;
  return layout({ book, assets, path: '/', body, bodyClass: 'page-home' });
}

export function notFoundPage({ book, assets }) {
  const body = `${topbar({ book })}
<main id="content" class="not-found" tabindex="-1">
  <p class="chapter-kicker">Error 404</p>
  <h1 class="chapter-title">No signal here</h1>
  <p class="chapter-subtitle">This page doesn’t exist — perhaps the axon was pruned.</p>
  <p><a class="btn btn-primary" href="/">Back to the contents ${icons.arrowRight}</a></p>
</main>
${footer({ book })}`;
  return layout({ book, assets, title: 'Page not found', path: '/404.html', body, bodyClass: 'page-404' });
}
