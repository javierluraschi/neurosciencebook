// The book's color system — one source of truth for the website (light + dark),
// the EPUB and the PDF.
//
// Figures reference colors by token (e.g. "@blue.tint", "@ink2"). On the web the
// token becomes a CSS custom property so figures follow the light/dark toggle;
// for print and EPUB it resolves to the light-mode hex value.
//
// Categorical hues are the validated reference palette from the dataviz method
// (fixed slots, each stepped separately for light and dark). Per-figure hue
// assignments were checked with the validator against the regions that actually
// touch in each drawing (see figures/README.md).

import { mix } from './color.mjs';

const base = {
  light: {
    surface: '#fcfcfa', // page and figure background
    ink: '#1d1c1a', // primary text and labels (16.6:1)
    ink2: '#52514e', // secondary text (7.7:1)
    ink3: '#6b6a66', // muted text, small labels (5.3:1)
    line: '#8a8882', // leader lines, ticks, light outlines (non-text)
    rule: '#e4e3dc', // hairlines and gridlines
    rule2: '#cfcdc4', // axes and baselines
    tissue: '#efede6', // neutral anatomy fill
    tissue2: '#e3e0d6', // deeper neutral fill (folds, cut surfaces)
    tissue3: '#d2cec2', // darkest neutral fill
    outline: '#7c7a73', // anatomy outlines
    halo: '#fcfcfa', // knock-out stroke behind labels
  },
  dark: {
    surface: '#171716',
    ink: '#ebe9e3',
    ink2: '#c3c2b7',
    ink3: '#a3a198',
    line: '#8f8d86',
    rule: '#2e2e2b',
    rule2: '#45443f',
    tissue: '#252523',
    tissue2: '#2f2e2b',
    tissue3: '#3c3b37',
    outline: '#8f8d86',
    halo: '#171716',
  },
};

// Validated categorical slots: [light, dark].
const hues = {
  blue: ['#2a78d6', '#3987e5'],
  orange: ['#eb6834', '#d95926'],
  aqua: ['#1baf7a', '#199e70'],
  yellow: ['#eda100', '#c98500'],
  magenta: ['#e87ba4', '#d55181'],
  green: ['#008300', '#008300'],
  violet: ['#4a3aa7', '#9085e9'],
  red: ['#e34948', '#e66767'],
};

// UI accent (links, figure numbers, principle markers).
const accent = {
  light: { accent: '#b8461b', accentMark: '#eb6834' },
  dark: { accent: '#f08a5d', accentMark: '#ee7a4a' },
};

function derive(mode) {
  const t = { ...base[mode], ...accent[mode] };
  const s = t.surface;
  const i = mode === 'light' ? 0 : 1;
  for (const [name, pair] of Object.entries(hues)) {
    const c = pair[i];
    t[name] = c; // full-strength mark: small shapes, lines, dots
    if (mode === 'light') {
      t[`${name}.tint`] = mix(s, c, 0.16); // large fills
      t[`${name}.soft`] = mix(s, c, 0.32); // sub-regions, highlights
      t[`${name}.mid`] = mix(s, c, 0.55);
      t[`${name}.deep`] = mix(c, '#000000', 0.3); // outlines on tints
    } else {
      t[`${name}.tint`] = mix(s, c, 0.24);
      t[`${name}.soft`] = mix(s, c, 0.4);
      t[`${name}.mid`] = mix(s, c, 0.62);
      t[`${name}.deep`] = mix(c, '#ffffff', 0.28);
    }
  }
  return t;
}

export const palette = { light: derive('light'), dark: derive('dark') };

export const hueNames = Object.keys(hues);

/** Token name ("blue.tint") -> CSS custom property name ("--c-blue-tint"). */
export const cssVar = (token) => `--c-${token.replace(/\./g, '-')}`;

/** Resolve a token for a given mode to a hex value. */
export function resolve(token, mode = 'light') {
  const v = palette[mode][token];
  if (!v) throw new Error(`Unknown color token "${token}"`);
  return v;
}

/** CSS declarations for every token, for one mode. */
export function cssDeclarations(mode) {
  return Object.entries(palette[mode])
    .map(([k, v]) => `${cssVar(k)}:${v};`)
    .join('');
}
