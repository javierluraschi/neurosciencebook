// Labeling helpers shared by all figures: direct labels with leader lines,
// group headings, and the type scale used for annotation.

export const type = {
  part: { size: 13.5, weight: 650 }, // a primary structure ("Cerebellum")
  label: { size: 12.5, weight: 500 }, // a secondary structure ("Thalamus")
  note: { size: 11.5, weight: 450 }, // explanatory text under a label
  group: { size: 10.5, weight: 650, letterSpacing: 0.9 }, // small-caps group heading
  axis: { size: 11, weight: 500 },
};

/**
 * A text label connected to an anchor point by a leader line.
 *
 *   side: 'left'  -> text sits left of the anchor (text starts at x)
 *         'right' -> text sits right of the anchor (text starts at x)
 * The leader runs horizontally from the text, then bends once toward the anchor.
 */
export function leaderLabel(f, { text, x, y, anchor, side = 'left', style = type.label, sub, elbow, dot = true, fill = '@ink' }) {
  const w = f.textWidth(text, style.size, style.weight);
  const yc = y - style.size * 0.34;
  const out = [];
  if (side === 'above' || side === 'below') {
    // Centered text with a vertical leader (bending once if the anchor is not straight below/above).
    const [ax, ay] = anchor;
    const subLines = sub ? String(sub).split('\n').length : 0;
    const y0 = side === 'above' ? y + 6 + subLines * type.note.size * 1.28 : y - style.size - 4;
    const pts = Math.abs(ax - x) < 1.5 ? [[x, y0], [ax, ay]] : [[x, y0], [x, (y0 + ay) / 2], [ax, ay]];
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
    out.push(f.path(d, { fill: 'none', stroke: '@halo', 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', opacity: 0.85 }));
    out.push(f.path(d, { fill: 'none', stroke: '@ink3', 'stroke-width': 0.9, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    if (dot) {
      out.push(f.circle(ax, ay, 3.4, { fill: '@halo' }));
      out.push(f.circle(ax, ay, 2.2, { fill: '@ink' }));
    }
    out.push(f.text(x, y, text, { ...style, fill, halo: true, anchor: 'middle' }));
    if (sub) out.push(f.text(x, y + style.size * 1.25, sub, { ...type.note, fill: '@ink2', halo: true, anchor: 'middle' }));
    return out.join('');
  }
  if (anchor) {
    const [ax, ay] = anchor;
    const start = side === 'left' ? [x + w + 6, yc] : [x - 6, yc];
    const bendX = elbow ?? (side === 'left' ? ax - Math.min(18, Math.abs(ax - start[0]) / 3) : ax + Math.min(18, Math.abs(ax - start[0]) / 3));
    const pts = Math.abs(ay - yc) < 1.5 ? [start, [ax, ay]] : [start, [bendX, yc], [ax, ay]];
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
    out.push(f.path(d, { fill: 'none', stroke: '@halo', 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', opacity: 0.85 }));
    out.push(f.path(d, { fill: 'none', stroke: '@ink3', 'stroke-width': 0.9, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    if (dot) {
      out.push(f.circle(ax, ay, 3.4, { fill: '@halo' }));
      out.push(f.circle(ax, ay, 2.2, { fill: '@ink' }));
    }
  }
  out.push(f.text(x, y, text, { ...style, fill, halo: true }));
  if (sub) out.push(f.text(x, y + style.size * 1.25, sub, { ...type.note, fill: '@ink2', halo: true }));
  return out.join('');
}

/** Small-caps group heading, e.g. "BRAIN STEM". */
export function groupLabel(f, x, y, text, { anchor = 'start' } = {}) {
  return f.text(x, y, text.toUpperCase(), { ...type.group, fill: '@ink3', anchor, halo: true });
}

/** A thin bracket spanning [y1, y2] at x, opening toward `dir` (+1 right, -1 left). */
export function bracket(f, x, y1, y2, dir = 1, { stroke = '@line' } = {}) {
  const t = 5 * dir;
  return f.path(`M${x + t} ${y1}H${x}V${y2}H${x + t}`, { fill: 'none', stroke, 'stroke-width': 1, 'stroke-linejoin': 'round' });
}
