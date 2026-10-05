// Figure: the six layers of the neocortex and their main connections.

import { tree, rng, taper, smooth } from './lib/neuron.mjs';
import { type } from './lib/annotate.mjs';
import { arrowHead } from './lib/geom.mjs';

export default function render(f) {
  const W = 680;
  const H = 440;
  const x0 = 150;
  const x1 = 400;
  const layers = [
    { n: 'I', name: 'Molecular', h: 40 },
    { n: 'II–III', name: 'External', h: 96 },
    { n: 'IV', name: 'Internal granular', h: 60 },
    { n: 'V', name: 'Internal pyramidal', h: 86 },
    { n: 'VI', name: 'Multiform', h: 74 },
  ];
  let y = 30;
  const bands = layers.map((l, i) => {
    const b = { ...l, y0: y, y1: y + l.h, mid: y + l.h / 2 };
    y += l.h;
    return b;
  });
  const by = Object.fromEntries(bands.map((b) => [b.n, b]));
  const white = y; // white matter below

  const bandEls = bands.map((b, i) => [
    f.rect(x0, b.y0, x1 - x0, b.h, { fill: i % 2 ? '@tissue2' : '@tissue', stroke: 'none' }),
    f.text(x0 - 14, b.mid + 1, b.n, { size: 13, weight: 650, anchor: 'end' }),
    f.text(x0 - 14, b.mid + 16, b.name, { ...type.note, size: 10.5, anchor: 'end', fill: '@ink3' }),
  ]);

  // cells: pyramidal neurons with apical dendrites reaching layer I
  const r = rng(17);
  const pyramid = (cx, cy, s = 1) => {
    const soma = smooth([[cx, cy - 9 * s], [cx + 7 * s, cy + 5 * s], [cx, cy + 7 * s], [cx - 7 * s, cy + 5 * s]], { closed: true });
    return [
      f.path(taper([[cx, cy - 6 * s], [cx + 1, (cy + 40) / 2], [cx, 40]], 3 * s, 1.1), { fill: '@ink' }),
      tree(r, [cx, 44], 250, 9, 1.4, 1, { spread: 30 }).map((d) => f.path(d, { fill: '@ink' })),
      tree(r, [cx, 44], 290, 9, 1.4, 1, { spread: 30 }).map((d) => f.path(d, { fill: '@ink' })),
      tree(r, [cx - 5 * s, cy + 5 * s], 150, 12 * s, 1.8, 1, { spread: 26 }).map((d) => f.path(d, { fill: '@ink' })),
      tree(r, [cx + 5 * s, cy + 5 * s], 30, 12 * s, 1.8, 1, { spread: 26 }).map((d) => f.path(d, { fill: '@ink' })),
      f.path(soma, { fill: '@ink' }),
      f.path(taper([[cx, cy + 7 * s], [cx, cy + 34]], 1.6, 1.2), { fill: '@ink3' }),
    ];
  };
  const stellate = (cx, cy) => [
    ...[0, 60, 120, 180, 240, 300].map((a) => tree(r, [cx, cy], a + 15, 9, 1.6, 1, { spread: 30 }).map((d) => f.path(d, { fill: '@ink' }))),
    f.circle(cx, cy, 4.2, { fill: '@ink' }),
  ];
  const cells = [
    pyramid(205, by['II–III'].mid + 10, 0.8),
    pyramid(330, by['II–III'].mid - 6, 0.8),
    stellate(250, by.IV.mid),
    stellate(310, by.IV.mid + 6),
    pyramid(232, by.V.mid + 10, 1.25),
    pyramid(356, by.V.mid + 4, 1.15),
    pyramid(270, by.VI.mid + 6, 0.9),
  ];

  // connections on the right
  const arrow = (yy, dir, color, text, note) => {
    const xa = x1 + 8;
    const xb = x1 + 92;
    const [from, to] = dir === 'in' ? [[xb, yy], [xa, yy]] : [[xa, yy], [xb, yy]];
    const both = dir === 'both';
    return [
      f.line(from[0], from[1], to[0], to[1], { stroke: color, 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
      f.polygon(arrowHead(both ? [xb + 2, yy] : [to[0] + (dir === 'in' ? -2 : 2), to[1]], both ? [1, 0] : [to[0] - from[0], 0], 9, 0.8), { fill: color }),
      both ? f.polygon(arrowHead([xa - 2, yy], [-1, 0], 9, 0.8), { fill: color }) : '',
      f.text(xb + 14, yy + 1, text, { size: 12.5, weight: 600 }),
      f.text(xb + 14, yy + 16, note, { ...type.note, size: 11, fill: '@ink2' }),
    ];
  };
  const conns = [
    arrow(by['II–III'].mid, 'both', '@ink2', 'Other cortical areas', 'in and out'),
    arrow(by.IV.mid, 'in', '@aqua', 'From the thalamus', 'main sensory input'),
    arrow(by.V.mid, 'out', '@orange', 'To subcortical structures', 'basal ganglia, brain stem, spinal cord'),
    arrow(by.VI.mid, 'out', '@orange', 'To the thalamus', 'feedback'),
  ];

  return f.svg(
    {
      width: W,
      height: H,
      title: 'The six layers of the neocortex',
      desc: 'A slab of neocortex, surface at the top, divided into layers I through VI above the white matter. Pyramidal neurons in layers II and III, V, and VI send apical dendrites up to layer I; star-shaped neurons occupy layer IV. Arrows on the right show the main connections: layers II and III exchange information with other cortical areas, layer IV receives input from the thalamus, layer V sends output to the basal ganglia, brain stem, and spinal cord, and layer VI projects back to the thalamus.',
    },
    bandEls,
    f.rect(x0, white, x1 - x0, 30, { fill: '@surface', stroke: 'none' }),
    f.text(x0 - 14, white + 18, 'White matter', { ...type.note, size: 10.5, anchor: 'end', fill: '@ink3' }),
    f.line(x0, 30, x1, 30, { stroke: '@outline', 'stroke-width': 1.2 }),
    f.text(x0 + (x1 - x0) / 2, 22, 'surface', { ...type.note, size: 10.5, anchor: 'middle', fill: '@ink3' }),
    cells,
    conns,
  );
}
