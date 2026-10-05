// Circuit-diagram conventions shared by the reflex, motif, cerebellum, and
// hippocampus figures.
//
//   neuron roles:   sensory = aqua, excitatory/motor = orange, inhibitory = blue
//                   (slots 1-3 of the validated palette: safe for all pairs)
//   synapses:       excitatory = filled triangle, inhibitory = filled circle

import { arrowHead, smooth, sampleSpline, norm, sub, add, mul } from './geom.mjs';

export const ROLE = {
  sensory: { fill: '@aqua', soft: '@aqua.soft', deep: '@aqua.deep' },
  excitatory: { fill: '@orange', soft: '@orange.soft', deep: '@orange.deep' },
  inhibitory: { fill: '@blue', soft: '@blue.soft', deep: '@blue.deep' },
  modulatory: { fill: '@violet', soft: '@violet.soft', deep: '@violet.deep' },
  neutral: { fill: '@ink3', soft: '@tissue2', deep: '@ink2' },
};

/** An axon drawn as a smooth path, with a knockout halo so crossings stay legible. */
export function axon(f, pts, role, { width = 2.4, halo = true, dash } = {}) {
  const d = smooth(pts);
  return [
    halo ? f.path(d, { fill: 'none', stroke: '@halo', 'stroke-width': width + 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) : '',
    f.path(d, { fill: 'none', stroke: ROLE[role].fill, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': dash }),
  ];
}

/** Synapse symbol at the end of a path (pointing along its final direction). */
export function synapse(f, pts, role, kind = 'excitatory', size = 9) {
  const s = sampleSpline(pts, 1);
  const end = s[s.length - 1];
  const prev = s[Math.max(0, s.length - 5)];
  const dir = norm(sub(end, prev));
  if (kind === 'inhibitory') {
    const c = add(end, mul(dir, -size * 0.35));
    return f.circle(c[0], c[1], size * 0.5, { fill: ROLE[role].fill, stroke: '@halo', 'stroke-width': 1.2 });
  }
  return f.polygon(arrowHead(end, dir, size, 1.05), { fill: ROLE[role].fill, stroke: '@halo', 'stroke-width': 1, 'stroke-linejoin': 'round' });
}

/** A neuron cell body: a circle with a darker rim. */
export function soma(f, x, y, role, r = 10) {
  return f.circle(x, y, r, { fill: ROLE[role].fill, stroke: ROLE[role].deep, 'stroke-width': 1.2 });
}

/** Legend for synapse symbols and neuron roles. */
export function legend(f, x, y, items, { gap = 22 } = {}) {
  return items.map((it, i) => {
    const yy = y + i * gap;
    let mark;
    if (it.kind === 'excitatory') mark = f.polygon(arrowHead([x + 14, yy - 4], [1, 0], 10, 1.05), { fill: '@ink2' });
    else if (it.kind === 'inhibitory') mark = f.circle(x + 8, yy - 4, 4.6, { fill: '@ink2' });
    else mark = f.circle(x + 8, yy - 4, 6, { fill: ROLE[it.role].fill, stroke: ROLE[it.role].deep, 'stroke-width': 1 });
    return [mark, f.text(x + 24, yy, it.text, { size: 11.5, weight: 500, fill: '@ink2' })];
  });
}
