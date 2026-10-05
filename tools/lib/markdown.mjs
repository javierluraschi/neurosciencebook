// Markdown -> HAST pipeline shared by every output (web, EPUB, PDF).
//
// Authoring conventions (see README.md for the full list):
//   ## Title {#id kandel="1, 4"}       numbered section with explicit id
//   :::figure{#fig-x src="name" size="wide"}  caption markdown  :::
//   :::principle{#p-x name="Neuron doctrine"}  text  :::
//   :::lens{title="..."}  engineering perspective  :::
//   :::box{#box-x title="..."}  aside  :::
//   :::summary  chapter overview  :::
//   :dfn[term]                         defining instance of a term
//   [](#fig-x)                         cross-reference ("Figure 1.3")
//   [^note]                            footnote -> sidenote / footnote / EPUB note

import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkDirective from 'remark-directive';
import remarkSmartypants from 'remark-smartypants';
import remarkRehype from 'remark-rehype';
import { visit, SKIP } from 'unist-util-visit';
import { toString as mdToString } from 'mdast-util-to-string';
import { toString as hastToString } from 'hast-util-to-string';
import { h } from 'hastscript';
import GithubSlugger from 'github-slugger';
import YAML from 'yaml';

// The dev server sets BOOK_LENIENT=1 so that a broken cross-reference or figure
// shows up as a warning (and a visible placeholder) instead of failing the build.
const LENIENT = !!process.env.BOOK_LENIENT;

// ---------------------------------------------------------------------------
// Front matter

export function splitFrontMatter(src) {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(src);
  if (!m) return { data: {}, body: src };
  return { data: YAML.parse(m[1]) || {}, body: src.slice(m[0].length) };
}

// ---------------------------------------------------------------------------
// remark plugins

/** `## Title {#id key="value"}` -> id + data attributes; otherwise a slug. */
function remarkHeadingAttrs() {
  return (tree) => {
    const slugger = new GithubSlugger();
    visit(tree, 'heading', (node) => {
      const last = node.children[node.children.length - 1];
      let attrs = {};
      if (last && last.type === 'text') {
        const m = /\s*\{([^}]*)\}\s*$/.exec(last.value);
        if (m) {
          last.value = last.value.slice(0, m.index);
          attrs = parseAttrString(m[1]);
        }
      }
      const id = attrs.id || slugger.slug(mdToString(node));
      const hProperties = { id };
      for (const [k, v] of Object.entries(attrs)) if (k !== 'id' && k !== 'class') hProperties[`data-${k}`] = v;
      if (attrs.class) hProperties.className = attrs.class.split(/\s+/);
      node.data = { ...(node.data || {}), hProperties };
    });
  };
}

function parseAttrString(s) {
  const out = {};
  const re = /#([\w-]+)|\.([\w-]+)|([\w-]+)="([^"]*)"|([\w-]+)=([^\s"]+)/g;
  let m;
  const classes = [];
  while ((m = re.exec(s))) {
    if (m[1]) out.id = m[1];
    else if (m[2]) classes.push(m[2]);
    else if (m[3]) out[m[3]] = m[4];
    else if (m[5]) out[m[5]] = m[6];
  }
  if (classes.length) out.class = classes.join(' ');
  return out;
}

const CONTAINERS = {
  figure: (a) => ({ hName: 'figure', hProperties: { id: a.id, className: ['fig'], dataFigure: a.src, dataSize: a.size || 'normal', dataPrint: a.print } }),
  table: (a) => ({ hName: 'figure', hProperties: { id: a.id, className: ['fig', 'fig-table'], dataSize: a.size || 'normal' } }),
  principle: (a) => ({ hName: 'aside', hProperties: { id: a.id, className: ['principle'], dataName: a.name } }),
  lens: (a) => ({ hName: 'aside', hProperties: { id: a.id, className: ['callout', 'lens'], dataTitle: a.title } }),
  box: (a) => ({ hName: 'aside', hProperties: { id: a.id, className: ['callout', 'box'], dataTitle: a.title } }),
  summary: (a) => ({ hName: 'section', hProperties: { id: a.id || 'summary', className: ['summary'], dataTitle: a.title } }),
  epigraph: (a) => ({ hName: 'blockquote', hProperties: { className: ['epigraph'], dataCite: a.cite } }),
  timeline: (a) => ({ hName: 'div', hProperties: { id: a.id, className: ['timeline'], role: 'list' } }),
};

const TEXT_DIRECTIVES = {
  dfn: (a) => ({ hName: 'dfn', hProperties: { id: a.id } }),
  sc: () => ({ hName: 'span', hProperties: { className: ['sc'] } }),
  nowrap: () => ({ hName: 'span', hProperties: { className: ['nowrap'] } }),
};

function remarkBookDirectives({ file }) {
  return (tree) => {
    visit(tree, (node, index, parent) => {
      if (node.type === 'containerDirective') {
        const make = CONTAINERS[node.name];
        if (!make) throw new Error(`${file}: unknown block directive ":::${node.name}"`);
        // Attribute values skip smartypants; curl apostrophes in visible titles here.
        const attrs = Object.fromEntries(Object.entries(node.attributes || {}).map(([k, v]) => [k, /^(title|name)$/.test(k) ? v.replace(/'/g, '’') : v]));
        node.data = { ...(node.data || {}), ...make(attrs) };
        return;
      }
      if (node.type === 'leafDirective') {
        throw new Error(`${file}: unknown leaf directive "::${node.name}"`);
      }
      if (node.type === 'textDirective') {
        const make = TEXT_DIRECTIVES[node.name];
        if (!make) {
          // Not a directive after all (e.g. "word:word"): restore the literal text.
          const literal = { type: 'text', value: `:${node.name}${node.children?.length ? '[' + mdToString(node) + ']' : ''}` };
          parent.children.splice(index, 1, literal);
          return [SKIP, index];
        }
        node.data = { ...(node.data || {}), ...make(node.attributes || {}) };
      }
    });
  };
}

// ---------------------------------------------------------------------------
// rehype helpers

const isEl = (n, tag) => n && n.type === 'element' && (!tag || n.tagName === tag);
const hasClass = (n, c) => isEl(n) && (n.properties?.className || []).includes(c);

function walk(node, fn, parent = null, index = null) {
  const r = fn(node, parent, index);
  if (r === false) return;
  if (node.children) for (let i = 0; i < node.children.length; i++) walk(node.children[i], fn, node, i);
}

/** Wrap each h2 and its following content in a <section>. */
function sectionize(tree) {
  const out = [];
  let current = null;
  for (const child of tree.children) {
    if (isEl(child, 'h2')) {
      current = h('section.section', { id: child.properties.id ? `sec-${child.properties.id}` : undefined }, [child]);
      out.push(current);
    } else if (current) current.children.push(child);
    else out.push(child);
  }
  tree.children = out;
}

// ---------------------------------------------------------------------------
// Main entry

/**
 * Render a chapter's Markdown into a HAST tree plus metadata.
 *
 * @param {string} src            Markdown source (with front matter)
 * @param {object} opts
 * @param {'web'|'epub'|'print'} opts.target
 * @param {(name: string, target: string) => string} opts.renderFigure  SVG string for a figure id
 * @param {(svg: string) => object} opts.parseSvg   SVG string -> HAST element
 * @param {object} opts.counters  shared counters across chapters (principles are numbered book-wide)
 */
export async function renderMarkdown(src, { file, target, renderFigure, parseSvg, counters = { principle: 0 } }) {
  const { data: meta, body } = splitFrontMatter(src);
  const chapter = meta.number;

  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkDirective)
    .use(remarkBookDirectives, { file })
    .use(remarkHeadingAttrs)
    .use(remarkSmartypants, { dashes: 'oldschool' })
    .use(remarkRehype, {
      allowDangerousHtml: true,
      clobberPrefix: '',
      footnoteLabel: 'Notes',
      footnoteBackLabel: 'Back to text',
    });

  const mdast = processor.parse(body);
  const tree = await processor.run(mdast);

  // -- numbering registry -----------------------------------------------------
  const refs = new Map(); // id -> { kind, label, number }
  const toc = [];
  let sec = 0;
  let fig = 0;
  let tab = 0;
  let box = 0;

  const notes = collectFootnotes(tree);
  sectionize(tree);

  walk(tree, (node) => {
    if (!isEl(node)) return;
    const id = node.properties?.id;
    if (node.tagName === 'h2' && chapter != null && !hasClass(node, 'unnumbered')) {
      sec += 1;
      const number = `${chapter}.${sec}`;
      const title = hastToString(node);
      const kandel = node.properties.dataKandel;
      node.children = [h('span.sec-num', number), h('span.sec-title', node.children)];
      if (kandel) node.properties.dataKandel = kandel;
      toc.push({ id, number, title, level: 2, kandel, children: [] });
      if (id) refs.set(id, { kind: 'section', label: `Section ${number}`, number });
    } else if (node.tagName === 'h2') {
      toc.push({ id, title: hastToString(node), level: 2, children: [] });
    } else if (node.tagName === 'h3') {
      const title = hastToString(node);
      const parent = toc[toc.length - 1];
      if (parent) parent.children.push({ id, title, level: 3 });
      if (id) refs.set(id, { kind: 'subsection', label: `“${title}”` });
    } else if (hasClass(node, 'fig') && !hasClass(node, 'fig-table')) {
      fig += 1;
      const number = `${chapter}.${fig}`;
      if (id) refs.set(id, { kind: 'figure', label: `Figure ${number}`, number });
      node.properties.dataNumber = number;
    } else if (hasClass(node, 'fig-table')) {
      tab += 1;
      const number = `${chapter}.${tab}`;
      if (id) refs.set(id, { kind: 'table', label: `Table ${number}`, number });
      node.properties.dataNumber = number;
    } else if (hasClass(node, 'principle')) {
      counters.principle += 1;
      const number = counters.principle;
      if (id) refs.set(id, { kind: 'principle', label: `Principle ${number}`, number });
      node.properties.dataNumber = String(number);
    } else if (hasClass(node, 'box')) {
      box += 1;
      const number = `${chapter}.${box}`;
      if (id) refs.set(id, { kind: 'box', label: `Box ${number}`, number });
      node.properties.dataNumber = number;
    }
  });

  // -- per-section source line ("Kandel, ch. 1, 4") ---------------------------
  for (const s of tree.children) {
    const h2 = isEl(s, 'section') ? s.children[0] : null;
    const ch = h2?.properties?.dataKandel;
    if (ch) {
      const many = /[,&–-]/.test(ch);
      s.children.splice(1, 0, h('p.sec-source', `Kandel et al., ${many ? 'chapters' : 'chapter'} ${ch}`));
      delete h2.properties.dataKandel;
    }
  }

  // -- figures, tables, callouts ----------------------------------------------
  const figures = [];
  walk(tree, (node) => {
    if (!isEl(node)) return;
    if (hasClass(node, 'fig')) {
      const isTable = hasClass(node, 'fig-table');
      const number = node.properties.dataNumber;
      const captionNodes = node.children.filter((c) => !(isTable && isEl(c, 'table')));
      const tableNode = node.children.find((c) => isEl(c, 'table'));
      const label = h('span.fig-label', `${isTable ? 'Table' : 'Figure'} ${number}`);
      // Caption paragraphs become phrasing content inside <figcaption>.
      const captionKids = [];
      captionNodes.forEach((c, i) => {
        if (isEl(c, 'p')) {
          if (captionKids.length) captionKids.push(h('br'));
          captionKids.push(...c.children);
        } else if (c.type !== 'text' || c.value.trim()) captionKids.push(c);
      });
      const figcaption = h('figcaption', [label, ' ', ...captionKids]);
      if (isTable) {
        node.children = [figcaption, h('div.table-wrap', [tableNode])];
      } else {
        const name = node.properties.dataFigure;
        let media;
        try {
          media = parseSvg(renderFigure(name, target));
        } catch (err) {
          const msg = `${file}: figure "${name}" failed to render: ${err.stack || err.message}`;
          if (!LENIENT) throw new Error(msg);
          console.warn(`warning: ${msg}`);
          media = h('pre.fig-error', `Figure "${name}" failed to render:\n${err.message}`);
        }
        figures.push({ id: node.properties.id, number, name, caption: hastToString(figcaption) });
        node.children = [h('div.fig-media', [media]), figcaption];
      }
      return false;
    }
    if (hasClass(node, 'principle')) {
      const n = node.properties.dataNumber;
      const name = node.properties.dataName;
      node.children = [
        h('header.principle-head', [h('span.principle-label', `Principle ${n}`), ' ', h('span.principle-name', name)]),
        ...node.children,
      ];
      node.properties.ariaLabel = `Principle ${n}: ${name}`;
    }
    if (hasClass(node, 'lens')) {
      const title = node.properties.dataTitle;
      node.children = [
        h('header.callout-head', [h('span.callout-label', 'Engineering lens'), title ? [' ', h('span.callout-title', title)] : []]),
        ...node.children,
      ];
    }
    if (hasClass(node, 'box')) {
      const title = node.properties.dataTitle;
      node.children = [
        h('header.callout-head', [h('span.callout-label', `Box ${node.properties.dataNumber}`), title ? [' ', h('span.callout-title', title)] : []]),
        ...node.children,
      ];
    }
    if (hasClass(node, 'summary')) {
      node.children = [h('h2.summary-title.unnumbered', node.properties.dataTitle || 'In this chapter'), ...node.children];
    }
    if (isEl(node, 'table') && !hasClass(node, 'in-fig')) {
      // plain tables (not inside :::table) still get a scroll wrapper later
    }
  });

  // -- cross-references ---------------------------------------------------------
  const unresolved = [];
  walk(tree, (node) => {
    if (!isEl(node, 'a')) return;
    const href = node.properties?.href || '';
    if (!href.startsWith('#') || href.startsWith('#fn')) return;
    const ref = refs.get(href.slice(1));
    const empty = !node.children.length || !hastToString(node).trim();
    if (empty) {
      if (!ref) {
        unresolved.push(href);
        node.children = [{ type: 'text', value: `[??${href}]` }];
      } else node.children = [{ type: 'text', value: ref.label }];
      node.properties.className = ['xref'];
    }
  });
  if (unresolved.length) {
    const msg = `${file}: unresolved cross-references: ${[...new Set(unresolved)].join(', ')}`;
    // `npm run dev` sets BOOK_LENIENT so drafts still render (as [??#id]) instead of failing the build
    if (process.env.BOOK_LENIENT) console.warn(`\u001b[33m⚠ ${msg}\u001b[0m`);
    else throw new Error(msg);
  }

  // -- footnotes ------------------------------------------------------------------
  applyFootnotes(tree, notes, target);

  // -- wrap plain tables -----------------------------------------------------------
  walk(tree, (node) => {
    if (!node.children) return;
    node.children = node.children.map((c) => {
      if (isEl(c, 'table') && !(isEl(node, 'div') && hasClass(node, 'table-wrap'))) return h('div.table-wrap', [c]);
      return c;
    });
  });

  // -- external links ------------------------------------------------------------
  walk(tree, (node) => {
    if (isEl(node, 'a') && /^https?:/.test(node.properties?.href || '')) {
      node.properties.rel = ['noopener'];
      if (target === 'web') node.properties.className = [...(node.properties.className || []), 'ext'];
    }
  });

  // Reading time counts prose only: not figure labels, captions, or notes.
  let words = 0;
  walk(tree, (node) => {
    if (isEl(node, 'svg') || hasClass(node, 'sidenote') || hasClass(node, 'table-notes') || isEl(node, 'figcaption')) return false;
    if (node.type === 'text') words += node.value.split(/\s+/).filter(Boolean).length;
  });
  return { meta, tree, toc, refs, figures, notes, words };
}

// ---------------------------------------------------------------------------
// Footnotes -> sidenotes (web), page footnotes (print), EPUB 3 notes (epub)

function collectFootnotes(tree) {
  const notes = new Map(); // id -> { n, content: hast[] }
  let section = null;
  walk(tree, (node, parent, index) => {
    if (isEl(node, 'section') && node.properties?.dataFootnotes !== undefined) {
      section = { node, parent, index };
      return false;
    }
  });
  if (!section) return notes;
  let n = 0;
  walk(section.node, (node) => {
    if (isEl(node, 'li') && node.properties?.id) {
      n += 1;
      const content = [];
      for (const block of node.children) {
        if (!isEl(block)) continue;
        if (content.length) content.push(h('br'));
        const kids = (block.children || []).filter((k) => !(isEl(k, 'a') && k.properties?.dataFootnoteBackref !== undefined));
        // trim trailing whitespace left by the removed back-reference
        const last = kids[kids.length - 1];
        if (last && last.type === 'text') last.value = last.value.replace(/\s+$/, '');
        content.push(...kids);
      }
      notes.set(node.properties.id, { n, content });
      return false;
    }
  });
  section.parent.children.splice(section.parent.children.indexOf(section.node), 1);
  return notes;
}

function applyFootnotes(tree, notes, target) {
  if (!notes.size) return;
  const order = [];
  const seen = new Map(); // note id -> times cited so far
  const tableNotes = new Map(); // table element -> { parent, items }

  (function visitNode(node, ancestors) {
    if (!node.children) return;
    for (let i = 0; i < node.children.length; i++) {
      const child = node.children[i];
      const a = isEl(child, 'sup') && child.children.find((c) => isEl(c, 'a') && c.properties?.dataFootnoteRef !== undefined);
      const id = a && String(a.properties.href).slice(1);
      const note = id && notes.get(id);
      if (!note) {
        visitNode(child, [...ancestors, node]);
        continue;
      }
      const n = note.n;
      if (target === 'epub') {
        node.children[i] = h('sup.noteref', [
          h('a', { href: `#${id}`, id: a.properties.id, 'epub:type': 'noteref', role: 'doc-noteref' }, String(n)),
        ]);
        if (!order.includes(id)) order.push(id); // a note cited twice is still emitted once
        continue;
      }
      // web + print: the note travels with its reference, except inside tables,
      // where notes are collected beneath the table instead of floating.
      // A note cited more than once gets a distinct id for each copy.
      seen.set(id, (seen.get(id) || 0) + 1);
      const copy = seen.get(id) > 1 ? `${id}-${seen.get(id)}` : id;
      const ref = h('sup.fn-ref', { id: a.properties.id }, [h('a', { href: `#${copy}`, ariaLabel: `Note ${n}` }, String(n))]);
      const stack = [...ancestors, node];
      const t = stack.findLastIndex((x) => isEl(x, 'table'));
      if (t >= 0) {
        // Notes go after the table, or after its scroll wrapper when it has one.
        const wrapped = hasClass(stack[t - 1], 'table-wrap');
        const anchor = wrapped ? stack[t - 1] : stack[t];
        if (!tableNotes.has(anchor)) tableNotes.set(anchor, { parent: stack[wrapped ? t - 2 : t - 1], items: [] });
        const table = anchor;
        tableNotes.get(table).items.push(h('p.table-note', { id: copy }, [h('span.sn-num', `${n}`), ' ', ...structuredClone(note.content)]));
        node.children[i] = ref;
        continue;
      }
      const side = h('span.sidenote', { id: copy, role: 'note' }, [h('span.sn-num', `${n}`), ' ', ...structuredClone(note.content)]);
      node.children.splice(i, 1, ref, side);
      i += 1;
    }
  })(tree, []);

  for (const [table, { parent, items }] of tableNotes) {
    parent.children.splice(parent.children.indexOf(table) + 1, 0, h('div.table-notes', { role: 'note' }, items));
  }
  if (target === 'epub') {
    const asides = order.map((id) => {
      const note = notes.get(id);
      return h('aside.endnote', { id, 'epub:type': 'footnote', role: 'doc-footnote' }, [
        h('p', [h('a.note-back', { href: `#fnref-${id.replace(/^fn-/, '')}` }, `${note.n}.`), ' ', ...note.content]),
      ]);
    });
    tree.children.push(h('section.endnotes', { 'epub:type': 'endnotes', role: 'doc-endnotes' }, [h('h2.unnumbered', 'Notes'), ...asides]));
  }
}
