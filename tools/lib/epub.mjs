// EPUB 3 edition. Chapters are serialized as XHTML through an XML AST so that
// inline SVG figures and EPUB footnotes are well-formed.

import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import JSZip from 'jszip';
import { toXast } from 'hast-util-to-xast';
import { toXml } from 'xast-util-to-xml';
import { renderChapters } from '../build.mjs';
import { esc } from '../../figures/lib/svg.mjs';

const XHTML = (title, body, { lang, bodyClass = '' } = {}) => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="${lang}" xml:lang="${lang}">
<head>
<meta charset="UTF-8"/>
<title>${esc(title)}</title>
<link rel="stylesheet" type="text/css" href="../css/book.css"/>
</head>
<body${bodyClass ? ` class="${bodyClass}"` : ''}>
${body}
</body>
</html>
`;

const xhtmlFragment = (tree) => toXml(toXast(tree), { closeEmptyElements: true });

function uuidFrom(text) {
  const h = crypto.createHash('sha1').update(text).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export async function buildEpub({ book, chapters }, figures, { root, out }) {
  const rendered = await renderChapters(chapters, 'epub', figures);
  const lang = book.language;
  const zip = new JSZip();
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
  zip.file(
    'META-INF/container.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/package.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>
`,
  );
  const O = (p, data, opts) => zip.file(`OEBPS/${p}`, data, opts);

  // Assets
  O('css/book.css', await fs.readFile(path.join(root, 'theme/epub/epub.css')));
  const fonts = ['source-serif-4.woff2', 'source-serif-4-italic.woff2', 'inter.woff2', 'jetbrains-mono.woff2'];
  for (const f of fonts) O(`fonts/${f}`, await fs.readFile(path.join(root, 'theme/fonts', f)));
  O('images/cover.png', await fs.readFile(path.join(root, 'theme/static/assets/cover.png')));

  // Front matter
  O('text/cover.xhtml', XHTML('Cover', `<section class="cover" epub:type="cover"><img src="../images/cover.png" alt="${esc(book.title)} — ${esc(book.subtitle)}"/></section>`, { lang, bodyClass: 'cover' }));
  const year = new Date().getFullYear();
  O(
    'text/title.xhtml',
    XHTML(
      book.title,
      `<section epub:type="titlepage" class="title-block">
  <p class="kicker">${esc(book.subtitle)}</p>
  <h1>${esc(book.title)}</h1>
  <p class="author">${esc(book.author)}, ${esc(book.author_role || '')} ${esc(book.affiliation.name)}</p>
</section>
<section epub:type="copyright-page" class="copyright">
  <p>Notes on <em>${esc(book.based_on.title)}</em>, ${esc(book.based_on.edition)}, edited by ${esc(book.based_on.editors)} (${esc(book.based_on.publisher)}, ${book.based_on.year}). All figures are original illustrations.</p>
  <p>© ${year} ${esc(book.author)}. Licensed under ${esc(book.license.name)}: <a href="${book.license.url}">${esc(book.license.url)}</a>.</p>
  <p>Draft edition, ${new Date().toISOString().slice(0, 10)}. The latest version is at <a href="${book.url}">${esc(book.url.replace(/^https?:\/\//, ''))}</a>.</p>
</section>`,
      { lang },
    ),
  );

  // Chapters
  const items = [];
  for (const ch of rendered) {
    const file = `text/ch${String(ch.number).padStart(2, '0')}.xhtml`;
    const head = `<header>
  <p class="chapter-kicker">Chapter ${ch.number}</p>
  <h1 class="chapter-title">${esc(ch.title)}</h1>
  ${ch.meta.subtitle ? `<p class="chapter-subtitle">${esc(ch.meta.subtitle)}</p>` : ''}
</header>`;
    O(file, XHTML(`${ch.number} ${ch.title}`, `<section epub:type="chapter" role="doc-chapter">\n${head}\n${xhtmlFragment(ch.tree)}\n</section>`, { lang }));
    items.push({ ch, file });
  }

  // Navigation
  const navList = items
    .map(
      ({ ch, file }) =>
        `<li><a href="${file}">${ch.number}. ${esc(ch.title)}</a><ol>${ch.toc
          .filter((s) => s.number)
          .map((s) => `<li><a href="${file}#${s.id}">${s.number} ${esc(s.title)}</a></li>`)
          .join('')}</ol></li>`,
    )
    .join('\n');
  O(
    'nav.xhtml',
    XHTML(
      'Contents',
      `<nav epub:type="toc" id="toc"><h1>Contents</h1><ol>
<li><a href="text/title.xhtml">${esc(book.title)}</a></li>
${navList}
</ol></nav>
<nav epub:type="landmarks" hidden="hidden"><ol>
<li><a epub:type="cover" href="text/cover.xhtml">Cover</a></li>
<li><a epub:type="toc" href="nav.xhtml">Contents</a></li>
<li><a epub:type="bodymatter" href="${items[0]?.file}">Start</a></li>
</ol></nav>`,
      { lang },
    ).replace('href="../css/book.css"', 'href="css/book.css"'),
  );
  const id = `urn:uuid:${uuidFrom(book.url)}`;
  O(
    'toc.ncx',
    `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
<head><meta name="dtb:uid" content="${id}"/></head>
<docTitle><text>${esc(book.title)}</text></docTitle>
<navMap>
${items.map(({ ch, file }, i) => `<navPoint id="np${i + 1}" playOrder="${i + 1}"><navLabel><text>${ch.number}. ${esc(ch.title)}</text></navLabel><content src="${file}"/></navPoint>`).join('\n')}
</navMap>
</ncx>
`,
  );

  // Package
  const modified = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const manifest = [
    `<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>`,
    `<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>`,
    `<item id="css" href="css/book.css" media-type="text/css"/>`,
    ...fonts.map((f, i) => `<item id="font${i}" href="fonts/${f}" media-type="font/woff2"/>`),
    `<item id="cover-image" href="images/cover.png" media-type="image/png" properties="cover-image"/>`,
    `<item id="cover" href="text/cover.xhtml" media-type="application/xhtml+xml"/>`,
    `<item id="title" href="text/title.xhtml" media-type="application/xhtml+xml"/>`,
    ...items.map(({ file }, i) => `<item id="ch${i + 1}" href="${file}" media-type="application/xhtml+xml" properties="svg"/>`),
  ];
  const spine = ['<itemref idref="cover" linear="yes"/>', '<itemref idref="title"/>', '<itemref idref="nav"/>', ...items.map((_, i) => `<itemref idref="ch${i + 1}"/>`)];
  O(
    'package.opf',
    `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="${lang}">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
  <dc:identifier id="bookid">${id}</dc:identifier>
  <dc:title>${esc(book.title)}</dc:title>
  <dc:creator>${esc(book.author)}</dc:creator>
  <dc:language>${lang}</dc:language>
  <dc:description>${esc(book.description)}</dc:description>
  <dc:rights>${esc(book.license.name)}</dc:rights>
  <dc:source>${esc(book.based_on.title)}, ${esc(book.based_on.edition)}</dc:source>
  <meta property="dcterms:modified">${modified}</meta>
  <meta name="cover" content="cover-image"/>
</metadata>
<manifest>
  ${manifest.join('\n  ')}
</manifest>
<spine toc="ncx">
  ${spine.join('\n  ')}
</spine>
</package>
`,
  );

  await fs.mkdir(out, { recursive: true });
  const file = path.join(out, book.downloads.epub);
  await fs.writeFile(file, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', mimeType: 'application/epub+zip' }));
  return file;
}
