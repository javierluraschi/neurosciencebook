// Neuroscience Book — progressive enhancements. Everything here is
// optional: pages are fully readable without JavaScript.

const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// ------------------------------------------------------------------ Theme --

const systemDark = matchMedia('(prefers-color-scheme: dark)');

function applyTheme(theme) {
  root.setAttribute('data-theme', theme);
  for (const btn of $$('.theme-toggle')) {
    const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
  }
}

applyTheme(root.getAttribute('data-theme') || (systemDark.matches ? 'dark' : 'light'));

for (const btn of $$('.theme-toggle')) {
  btn.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem('theme', next);
    } catch {}
    applyTheme(next);
  });
}

// Follow the OS setting until the reader picks a theme explicitly.
systemDark.addEventListener('change', (e) => {
  let stored = null;
  try {
    stored = localStorage.getItem('theme');
  } catch {}
  if (stored !== 'light' && stored !== 'dark') applyTheme(e.matches ? 'dark' : 'light');
});

// ------------------------------------------------------------ TOC drawer --

const toc = $('#toc');
const tocToggle = $('.toc-toggle');
const scrim = $('.toc-scrim');
const drawerQuery = matchMedia('(max-width: 1199px)');

function setDrawer(open) {
  document.body.classList.toggle('toc-open', open);
  tocToggle?.setAttribute('aria-expanded', String(open));
  if (scrim) scrim.hidden = !open;
  if (open) $('.toc-link.is-active', toc)?.focus({ preventScroll: true });
}

tocToggle?.addEventListener('click', () => setDrawer(!document.body.classList.contains('toc-open')));
scrim?.addEventListener('click', () => setDrawer(false));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.body.classList.contains('toc-open')) {
    setDrawer(false);
    tocToggle?.focus();
  }
});
toc?.addEventListener('click', (e) => {
  if (e.target.closest('a') && drawerQuery.matches) setDrawer(false);
});

// ---------------------------------------- Scrollspy, progress, context bar --

const headings = $$('.prose h2[id], .prose h3[id]').filter((h) => !h.closest('.summary'));
const links = new Map($$('.toc-link').map((a) => [a.dataset.target, a]));
const ctxSection = $('.ctx-section');
const chapterHead = $('.chapter-head');
let ticking = false;
let lastActive = null;

function update() {
  ticking = false;
  const doc = document.documentElement;
  const max = doc.scrollHeight - window.innerHeight;
  root.style.setProperty('--progress', max > 0 ? Math.min(1, window.scrollY / max).toFixed(4) : '0');

  if (!headings.length) return;
  const line = window.innerHeight * 0.28;
  let active = null;
  for (const h of headings) {
    if (h.getBoundingClientRect().top - line <= 0) active = h;
    else break;
  }
  if (active === lastActive) return;
  lastActive = active;

  for (const a of links.values()) a.classList.remove('is-active');
  for (const li of $$('.toc-item.is-open')) li.classList.remove('is-open');

  if (!active) {
    ctxSection?.classList.remove('is-visible');
    return;
  }
  const h2 = active.tagName === 'H2' ? active : headings.slice(0, headings.indexOf(active)).reverse().find((h) => h.tagName === 'H2');
  const a2 = h2 && links.get(h2.id);
  a2?.classList.add('is-active');
  a2?.closest('.toc-item')?.classList.add('is-open');
  if (active !== h2) links.get(active.id)?.classList.add('is-active');

  if (ctxSection && h2) {
    const num = h2.querySelector('.sec-num')?.textContent || '';
    const title = h2.querySelector('.sec-title')?.textContent || h2.textContent;
    ctxSection.textContent = `${num} ${title}`.trim();
    ctxSection.classList.add('is-visible');
  }
  // Keep the active entry visible inside a long sidebar.
  if (a2 && !drawerQuery.matches) {
    const r = a2.getBoundingClientRect();
    const tr = toc.getBoundingClientRect();
    if (r.top < tr.top + 40 || r.bottom > tr.bottom - 40) a2.scrollIntoView({ block: 'center' });
  }
}

function onScroll() {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(update);
  }
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);
update();

// ------------------------------------------------------------- Sidenotes --

const narrow = matchMedia('(max-width: 1039px)');
document.addEventListener('click', (e) => {
  const a = e.target.closest('.fn-ref a');
  if (!a) return;
  const note = document.getElementById(a.getAttribute('href').slice(1));
  if (!note) return;
  e.preventDefault();
  if (narrow.matches) {
    note.classList.toggle('is-open');
  } else {
    note.classList.remove('is-flash');
    void note.offsetWidth;
    note.classList.add('is-flash');
  }
});

// ------------------------------------------------------- Heading anchors --

for (const h of headings) {
  const a = document.createElement('a');
  a.className = 'heading-anchor';
  a.href = `#${h.id}`;
  a.textContent = '#';
  a.setAttribute('aria-hidden', 'true');
  a.tabIndex = -1;
  h.appendChild(a);
}

// --------------------------------------------- Figure highlight-on-hover --
// Elements marked class="hl" data-key="x" in a figure can be emphasized by
// hovering any element with data-hover="x" (a label, a legend entry, a region).

for (const svg of $$('.figure-svg')) {
  const groups = $$('[data-hover]', svg);
  if (!groups.length) continue;
  const set = (key) => {
    svg.classList.toggle('has-focus', !!key);
    for (const el of $$('.hl', svg)) el.classList.toggle('is-focus', !!key && (el.dataset.key || '').split(' ').includes(key));
  };
  for (const g of groups) {
    g.addEventListener('pointerenter', () => set(g.dataset.hover));
    g.addEventListener('pointerleave', () => set(null));
  }
}
