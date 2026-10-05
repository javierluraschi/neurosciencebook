// The book's mark: the letter N drawn as a tiny neural circuit. A dendrite rises
// from the bottom left to the soma; the axon leaves along the diagonal, starting
// with its initial segment (orange, where spikes begin, as on the cover), and
// ends in a bouton across a synaptic gap from the next neuron's dendrite, which
// forms the right stem. Drawn on a 32 x 32 rounded tile.
//
// One source of truth for the header and footer logo, favicon.svg (written at
// build time), and the PNG icons (rendered by tools/covers.mjs).

const STROKE = 3.3;
const PARTS = {
  lines: ['M9.3 25.6V10', 'M24.3 20.4V6.4', 'M17.6 19.67L19.12 21.78'], // dendrite, next neuron's dendrite, axon
  dots: [[9.7, 8.6, 3.6], [20.7, 24, 2.5]], // soma, bouton
  spike: 'M12.6 12.67L15.05 16.09', // axon initial segment
};

/** The tile and mark; each argument is the attribute string for that kind of part. */
function draw({ tile, line, dot, spike }) {
  const stroke = `fill="none" stroke-width="${STROKE}" stroke-linecap="round"`;
  return [
    tile ? `<rect width="32" height="32" rx="7.5" ${tile}/>` : '',
    ...PARTS.lines.map((d) => `<path d="${d}" ${stroke} ${line}/>`),
    ...PARTS.dots.map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}" ${dot}/>`),
    `<path class="logo-spike" d="${PARTS.spike}" ${stroke} ${spike}/>`,
  ].join('');
}

/** Inline logo for the site chrome; colors come from CSS. */
export const logo = `<svg class="logo" viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" focusable="false">${draw({
  tile: 'class="logo-tile"',
  line: 'class="logo-line"',
  dot: 'class="logo-dot"',
  spike: '',
})}</svg>`;

/** Fixed colors for standalone files: a dark tile in light mode, a light tile in dark mode. */
const COLORS = {
  light: { tile: '#1d1c1a', mark: '#fcfcfa', spike: '#eb6834' },
  dark: { tile: '#ebe9e3', mark: '#171716', spike: '#d95926' },
};

/** favicon.svg, following the browser's color scheme. */
export function faviconSvg() {
  const rules = ({ tile, mark, spike }) => `.t{fill:${tile}}.l{stroke:${mark}}.d{fill:${mark}}.logo-spike{stroke:${spike}}`;
  const style = `${rules(COLORS.light)}@media (prefers-color-scheme:dark){${rules(COLORS.dark)}}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><style>${style}</style>${draw({ tile: 'class="t"', line: 'class="l"', dot: 'class="d"', spike: '' })}</svg>\n`;
}

/**
 * The logo with fixed light-mode colors, for rendering PNG icons. `bleed` fills
 * the whole square (iOS applies its own corner mask to touch icons), and `scale`
 * shrinks the mark within it.
 */
export function iconSvg({ size, bleed = false, scale = 1 }) {
  const { tile, mark, spike } = COLORS.light;
  const offset = 16 * (1 - scale);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="${size}" height="${size}"><rect width="32" height="32" ${bleed ? '' : 'rx="7.5" '}fill="${tile}"/><g transform="translate(${offset} ${offset}) scale(${scale})">${draw({
    line: `stroke="${mark}"`,
    dot: `fill="${mark}"`,
    spike: `stroke="${spike}"`,
  })}</g></svg>`;
}
