// A tiny string-based SVG builder for figure modules.
//
// Paint attributes (fill, stroke, stop-color) accept color tokens prefixed with
// "@" ("@blue.tint", "@ink"). For the web target they are emitted as CSS custom
// properties inside a style attribute, so inline figures follow the site's
// light/dark theme. For the print target (PDF and EPUB) they resolve to the
// light-mode hex values, which every renderer understands.

import { cssVar, resolve } from './palette.mjs';
import { measure } from './measure.mjs';

const PAINT_KEYS = new Set(['fill', 'stroke', 'stop-color', 'flood-color', 'color']);

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const round = (v) => (typeof v === 'number' ? +v.toFixed(2) : v);

export function createContext({ target = 'web', figureId = 'fig' } = {}) {
  const isWeb = target === 'web';

  const color = (token) => {
    if (typeof token !== 'string' || !token.startsWith('@')) return token;
    const name = token.slice(1);
    return isWeb ? `var(${cssVar(name)})` : resolve(name, 'light');
  };

  function attrs(obj = {}) {
    const style = [];
    const out = [];
    for (const [k, v] of Object.entries(obj)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'style') {
        style.push(v);
        continue;
      }
      if (PAINT_KEYS.has(k) && typeof v === 'string' && v.startsWith('@')) {
        if (isWeb) style.push(`${k}:${color(v)}`);
        else out.push(`${k}="${color(v)}"`);
        continue;
      }
      out.push(`${k}="${esc(round(v))}"`);
    }
    if (style.length) out.push(`style="${esc(style.join(';'))}"`);
    return out.length ? ' ' + out.join(' ') : '';
  }

  const flat = (children) => children.flat(Infinity).filter((c) => c !== undefined && c !== null && c !== false);

  function el(tag, a = {}, ...children) {
    const kids = flat(children);
    if (!kids.length) return `<${tag}${attrs(a)}/>`;
    return `<${tag}${attrs(a)}>${kids.join('')}</${tag}>`;
  }

  const id = (name) => `${figureId}-${name}`;

  // ---- text ------------------------------------------------------------------

  /**
   * Text with optional multiple lines ("\n") and a knock-out halo so labels stay
   * legible over lines. `spans` may be a string or an array of
   * { t, weight, italic, fill, size, dy, baseline } segments.
   */
  function text(x, y, content, o = {}) {
    const {
      size = 12.5,
      weight = 500,
      anchor = 'start',
      fill = '@ink',
      italic = false,
      leading = 1.28,
      halo = false,
      haloWidth = 3.5,
      letterSpacing,
      caps = false,
      baseline,
      cls,
      opacity,
      family,
      transform,
    } = o;
    const lines = Array.isArray(content) ? [content] : String(content).split('\n');
    // Print renderers (WeasyPrint, many e-readers) only accept weights in steps of 100.
    const w100 = (w) => (isWeb || w === undefined ? w : Math.round(w / 100) * 100);
    const base = {
      'font-size': size,
      'font-weight': w100(weight),
      'text-anchor': anchor,
      'font-style': italic ? 'italic' : undefined,
      'letter-spacing': letterSpacing,
      'dominant-baseline': baseline,
      'font-family': family,
      opacity,
      transform,
      class: cls,
    };
    const tspanLines = (paintFill) =>
      lines.map((line, i) => {
        const segs = Array.isArray(line) ? line : [{ t: line }];
        const inner = segs.map((s) =>
          s.t === undefined
            ? ''
            : el(
                'tspan',
                {
                  'font-weight': w100(s.weight),
                  'font-style': s.italic ? 'italic' : undefined,
                  'font-size': s.size,
                  'baseline-shift': s.shift,
                  fill: s.fill && paintFill !== 'halo' ? s.fill : undefined,
                },
                esc(caps ? s.t.toUpperCase() : s.t),
              ),
        );
        return el('tspan', { x, dy: i === 0 ? 0 : size * leading }, inner);
      });
    const parts = [];
    if (halo) {
      parts.push(
        el(
          'text',
          { ...base, x, y, fill: '@halo', stroke: '@halo', 'stroke-width': haloWidth, 'stroke-linejoin': 'round', 'aria-hidden': 'true' },
          tspanLines('halo'),
        ),
      );
    }
    parts.push(el('text', { ...base, x, y, fill }, tspanLines()));
    return parts.join('');
  }

  /** Width of a single line of text in figure units (Inter metrics). */
  const textWidth = (str, size = 12.5, weight = 500) => measure(str, size, weight);

  // ---- shapes -----------------------------------------------------------------

  const path = (d, a = {}) => el('path', { d, ...a });
  const g = (a = {}, ...children) => el('g', a, ...children);
  const circle = (cx, cy, r, a = {}) => el('circle', { cx, cy, r, ...a });
  const rect = (x, y, width, height, a = {}) => el('rect', { x, y, width, height, ...a });
  const line = (x1, y1, x2, y2, a = {}) => el('line', { x1, y1, x2, y2, ...a });
  const polygon = (pts, a = {}) => el('polygon', { points: pts.map((p) => p.map(round).join(',')).join(' '), ...a });
  const polyline = (pts, a = {}) =>
    el('polyline', { points: pts.map((p) => p.map(round).join(',')).join(' '), fill: 'none', ...a });

  /** Root element. `title`/`desc` make the graphic accessible. */
  function svg({ width, height, title, desc, cls }, ...children) {
    const a = {
      xmlns: 'http://www.w3.org/2000/svg',
      viewBox: `0 0 ${width} ${height}`,
      width,
      height,
      role: 'img',
      'aria-labelledby': `${id('title')} ${id('desc')}`,
      'font-family': 'Inter, ui-sans-serif, system-ui, sans-serif',
      class: ['figure-svg', cls].filter(Boolean).join(' '),
    };
    return el(
      'svg',
      a,
      el('title', { id: id('title') }, esc(title || '')),
      el('desc', { id: id('desc') }, esc(desc || '')),
      ...children,
    );
  }

  return { target, isWeb, color, el, g, path, circle, rect, line, polygon, polyline, text, textWidth, svg, id, esc };
}
