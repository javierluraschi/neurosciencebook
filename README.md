# Neuroscience Book — For AI Engineers

Source for [neurosciencebook.com](https://neurosciencebook.com): notes on Kandel et al.,
*Principles of Neural Science* (6th edition), written for engineers who build
intelligent systems. One Markdown source produces three editions: the website,
an EPUB, and a print-ready PDF.

## Quick start

```sh
npm install
npm run dev        # http://localhost:4321, rebuilds and reloads on every change
```

| Command | What it does |
|---|---|
| `npm run dev` | Local server with live reload (drafts with a broken reference still render, with a warning). |
| `npm run build` | Website into `dist/` (static files — deploy anywhere). |
| `npm run epub` / `npm run pdf` | Downloadable editions into `dist/downloads/` (the PDF needs [WeasyPrint](https://weasyprint.org)). |
| `npm run all` | Website + EPUB + PDF. Download buttons appear on the site once both files exist. |
| `npm run check` | Broken links, duplicate ids, missing assets, and browser errors, in light and dark. |
| `npm run figure -- cns lobes` | Preview figures in isolation (light, dark, print) into `.shots/`. |
| `npm run shoot -- /brain/ --width 390` | Screenshot a page into `.shots/`. |
| `npm run covers` | Re-render the EPUB cover, the social-sharing image, and the PNG icons after changing the title, the cover art, or the logo. |

To validate the EPUB, run [EPUBCheck](https://www.w3.org/publishing/epubcheck/) (needs Java):
`java -jar epubcheck.jar dist/downloads/neuroscience-book.epub`.

## Layout

```
content/          what you edit
  book.yml        title, author, license, chapter list (planned chapters have no file)
  index.md        home page text ({{startedYear}}, {{yearsInWords}} come from git history)
  chapters/       one Markdown file per chapter
figures/          one module per figure; each returns an SVG
  lib/            palette, geometry, labels, brain outlines, neuron and circuit primitives
theme/            fonts, web/print/EPUB styles, client script, static files
tools/            build pipeline (Markdown → HAST → HTML / XHTML / print HTML)
  lib/logo.mjs    the logo, one source for the header, footer, and icons
```

`docs/` is the old GitBook build that GitHub Pages serves; delete it when the
new site goes live elsewhere. The original GitBook draft it was built from
remains in git history. `source/` (the Kandel PDF) is git-ignored.

## Writing

Chapters are GitHub-flavored Markdown with a few extensions:

```md
## Signaling {#signaling kandel="3"}          numbered section, id, and Kandel chapters

:::principle{#p-labeled-lines name="Labeled lines"}
The information carried by an action potential ...
:::

:::lens{title="Analog in, digital across, analog out"}
In engineering terms the neuron is a mixed-signal device ...
:::

:::box{#box-axes title="Neuroanatomy’s coordinate system"}  numbered aside
:::figure{#fig-neuron src="neuron" size="wide"}               figures/neuron.mjs
**Caption title.** Caption text.
:::
:::table{#tab-glance}                                         numbered table + caption
:::summary   :::timeline   :::epigraph{cite="..."}

:dfn[term]        defining use of a term
[](#fig-neuron)   cross-reference → "Figure 1.5" (sections, figures, tables, boxes, principles)
text.[^note]      note → margin sidenote (web), footnote (PDF), pop-up note (EPUB)
```

Quotes and dashes are typeset automatically (`---` → em dash).

## Figures

Figures are code, not drawings: each `figures/<name>.mjs` exports
`render(f)` and returns SVG built with helpers from `figures/lib/`. Text is
measured with the real Inter metrics, and color is always a token:

```js
f.path(d, { fill: '@blue.tint', stroke: '@blue.deep' })
```

On the web, tokens become CSS variables, so figures follow the light/dark
toggle; for print and EPUB they resolve to fixed colors. The palette
(`figures/lib/palette.mjs`) uses validated categorical hues; hue assignments
were checked for color-vision deficiencies against the regions that actually
touch in each drawing. Conventions:

- **Mechanics, not bodies.** Parts of the body outside the nervous system are
  drawn as components — actuators, sensors, joints — never as anatomy.
- **Neurons in ink.** Cell bodies and dendrites in ink, axons in gray, myelin cream.
- **Circuits.** Sensory = aqua, excitatory/motor = orange, inhibitory = blue;
  triangles are excitatory synapses, circles inhibitory ones.
- **Four signals.** Input → integration → conduction → output always use the
  same light-to-dark blue ramp.

Elements with `class="hl"` and `data-key`, plus a matching `data-hover`
target, highlight on hover on the web.

## Deploying

The site runs on [Cloudish](https://cloudish.ai) as a small nginx container
(`deploy/Dockerfile`, `deploy/nginx.conf`) serving the contents of `dist/`.
Every push to `master` deploys: the GitHub Actions workflow
(`.github/workflows/deploy.yml`) builds the website, EPUB, and PDF, then runs
`npm run deploy`, which uploads `dist/` and waits for Cloudish to build and
start the new version. The workflow reads the API key from the
`CLOUDISH_API_KEY` repository secret.

To deploy from your machine instead, put the key in a gitignored `.env` file
(`CLOUDISH_API_KEY=...`) and run:

```sh
npm run all && npm run deploy
```

The project is `neurosciencebook/neurosciencebook` on Cloudish, served at
`neurosciencebook.com`; `www.neurosciencebook.com` redirects there. DNS is in
Route 53: the apex has an A record for `do.cloudish.ai`'s address, and `www` is
a CNAME to `do.cloudish.ai`. The site is plain static files, so any static
host works too: build with `npm run all` and serve `dist/`.

## License

Text and figures: [CC BY-NC-ND 3.0 US](https://creativecommons.org/licenses/by-nc-nd/3.0/us/).
Fonts (Source Serif 4, Inter, JetBrains Mono): SIL Open Font License, see `theme/fonts/`.
