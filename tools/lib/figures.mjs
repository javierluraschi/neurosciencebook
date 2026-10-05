// Figure registry: every `figures/<name>.mjs` module exports a default
// `render(f)` function that returns an SVG string, given a drawing context `f`
// (see figures/lib/svg.mjs). Figures are rendered per target: "web" uses CSS
// custom properties (theme-aware), "print" resolves colors for PDF and EPUB.

import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { fromHtml } from 'hast-util-from-html';
import { createContext } from '../../figures/lib/svg.mjs';

export async function loadFigures(dir) {
  const files = (await fs.readdir(dir)).filter((f) => f.endsWith('.mjs'));
  const modules = new Map();
  for (const file of files) {
    const name = path.basename(file, '.mjs');
    modules.set(name, await import(pathToFileURL(path.join(dir, file)).href));
  }
  const cache = new Map();
  function render(name, target = 'web') {
    const mod = modules.get(name);
    if (!mod) throw new Error(`No figure module "figures/${name}.mjs"`);
    const key = `${name}:${target}`;
    if (!cache.has(key)) cache.set(key, mod.default(createContext({ target: target === 'web' ? 'web' : 'print', figureId: `f-${name}` })));
    return cache.get(key);
  }
  return { modules, render, names: [...modules.keys()] };
}

/** Parse an SVG string into a HAST element (SVG namespace preserved). */
export function parseSvg(svg) {
  const tree = fromHtml(svg, { fragment: true });
  const el = tree.children.find((c) => c.type === 'element');
  if (!el) throw new Error('Figure did not produce an <svg> element');
  return el;
}
