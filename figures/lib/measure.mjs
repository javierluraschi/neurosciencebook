// Text measurement with the real Inter metrics, so figure layouts (label boxes,
// leader lines, legends) are computed rather than eyeballed.

import { fileURLToPath } from 'node:url';
import * as fontkit from 'fontkit';

const fontPath = fileURLToPath(new URL('./fonts/inter-metrics.ttf', import.meta.url));
let baseFont;
const instances = new Map();

function instance(weight) {
  baseFont ??= fontkit.openSync(fontPath);
  const w = Math.round(weight / 50) * 50;
  if (!instances.has(w)) instances.set(w, baseFont.getVariation({ wght: w, opsz: 14 }));
  return instances.get(w);
}

/** Advance width of `str` at `size` px and `weight`, including kerning. */
export function measure(str, size = 12.5, weight = 500) {
  const font = instance(weight);
  const run = font.layout(String(str));
  return (run.advanceWidth / font.unitsPerEm) * size;
}
