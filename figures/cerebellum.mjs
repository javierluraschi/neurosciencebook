// Figure: the cerebellum as a learning machine, with its machine-learning analog.

import { rng, roundRect, arrowHead, smooth } from './lib/geom.mjs';
import { ROLE, soma } from './lib/circuit.mjs';
import { type } from './lib/annotate.mjs';

export default function render(f) {
  const W = 960;
  const H = 556;
  const r = rng(8);

  const nIn = 6;
  const nGr = 16;
  const inX = 96;
  const grX = 270;
  const pkX = 610; // Purkinje dendritic fan
  const top = 56;
  const span = 248;
  const inY = (i) => top + 20 + (i * (span - 40)) / (nIn - 1);
  const grY = (j) => top + (j * span) / (nGr - 1);

  // sparse random connectivity: each granule cell gets 2-3 of the inputs
  const conns = [];
  for (let j = 0; j < nGr; j++) {
    const k = 2 + (r() < 0.5 ? 1 : 0);
    const picks = new Set();
    while (picks.size < k) picks.add(Math.floor(r() * nIn));
    for (const i of picks) conns.push([i, j]);
  }
  const active = new Set([1, 4, 5, 9, 12, 14]); // granule cells active in this example

  const edges = conns.map(([i, j]) =>
    f.path(smooth([[inX + 8, inY(i)], [(inX + grX) / 2, (inY(i) + grY(j)) / 2], [grX - 7, grY(j)]]), {
      fill: 'none',
      stroke: ROLE.sensory.fill,
      'stroke-width': 1.1,
      opacity: 0.55,
    }),
  );
  const inputs = Array.from({ length: nIn }, (_, i) => [
    f.line(inX - 40, inY(i), inX - 8, inY(i), { stroke: ROLE.sensory.fill, 'stroke-width': 2 }),
    f.circle(inX, inY(i), 7, { fill: ROLE.sensory.fill, stroke: '@halo', 'stroke-width': 1.5 }),
  ]);
  // parallel fibers: from each granule cell straight across the Purkinje fan
  const fan = { x0: pkX - 34, x1: pkX + 34 };
  const parallel = Array.from({ length: nGr }, (_, j) => [
    f.line(grX + 6, grY(j), fan.x1 + 8, grY(j), { stroke: active.has(j) ? ROLE.excitatory.fill : '@rule2', 'stroke-width': active.has(j) ? 2 : 1.2 }),
  ]);
  const granules = Array.from({ length: nGr }, (_, j) => soma(f, grX, grY(j), 'excitatory', 5.5));
  // Purkinje dendritic fan (a flat tree crossed by the parallel fibers)
  const purkinje = [
    f.path(roundRect(fan.x0, top - 14, fan.x1 - fan.x0, span + 28, 16), { fill: '@blue.tint', stroke: '@blue.deep', 'stroke-width': 1.2, opacity: 0.95 }),
    Array.from({ length: nGr }, (_, j) => f.circle(pkX, grY(j), active.has(j) ? 4.2 : 3, { fill: active.has(j) ? ROLE.excitatory.fill : '@ink3' })),
    f.line(pkX, top + span + 14, pkX, top + span + 46, { stroke: ROLE.inhibitory.fill, 'stroke-width': 4 }),
    soma(f, pkX, top + span + 54, 'inhibitory', 12),
  ];
  // output: Purkinje cell inhibits the deep cerebellar nuclei
  const dcn = [pkX + 150, top + span + 54];
  const output = [
    f.line(pkX + 13, dcn[1], dcn[0] - 18, dcn[1], { stroke: ROLE.inhibitory.fill, 'stroke-width': 2.4 }),
    f.circle(dcn[0] - 15, dcn[1], 5, { fill: ROLE.inhibitory.fill, stroke: '@halo', 'stroke-width': 1.2 }),
    soma(f, dcn[0], dcn[1], 'excitatory', 10),
    f.line(dcn[0] + 11, dcn[1], dcn[0] + 70, dcn[1], { stroke: ROLE.excitatory.fill, 'stroke-width': 2.4 }),
    f.polygon(arrowHead([dcn[0] + 80, dcn[1]], [1, 0], 10, 0.8), { fill: ROLE.excitatory.fill }),
  ];
  // climbing fiber: the teacher, from the inferior olive, wrapping the Purkinje cell
  const io = [pkX - 150, top + span + 70];
  const climbing = [
    f.path(
      `M${io[0] + 10} ${io[1]}C ${io[0] + 70} ${io[1]} ${pkX - 50} ${io[1] - 10} ${pkX - 46} ${top + span}L${pkX - 46} ${top + 40}`,
      { fill: 'none', stroke: ROLE.modulatory.fill, 'stroke-width': 3, 'stroke-linecap': 'round' },
    ),
    ...Array.from({ length: 8 }, (_, k) => {
      const y = top + 40 + k * 30;
      return f.path(`M${pkX - 46} ${y}q 20 6 40 -2`, { fill: 'none', stroke: ROLE.modulatory.fill, 'stroke-width': 1.6, 'stroke-linecap': 'round' });
    }),
    soma(f, io[0], io[1], 'modulatory', 9),
  ];

  const label = (x, y, title, note, anchor = 'start') => [
    f.text(x, y, title, { size: 12.5, weight: 650, anchor, halo: true }),
    note ? f.text(x, y + 15, note, { ...type.note, size: 11, anchor, fill: '@ink2', halo: true }) : '',
  ];
  const labels = [
    label(inX - 44, top - 30, 'Mossy fibers', 'sensory and motor context'),
    label(grX - 30, top - 30, 'Granule cells', 'the expansion: tens of billions'),
    label(fan.x1 + 26, top + 8, 'Parallel fibers', 'cross the Purkinje cell’s dendrites'),
    label(fan.x1 + 26, top + 112, 'Active synapses (orange)', 'weakened when an error follows'),
    label(pkX + 22, top + span + 84, 'Purkinje cell', 'sums ~10⁵ inputs; inhibitory output'),
    label(dcn[0] - 14, dcn[1] - 22, 'Deep nuclei', ''),
    label(dcn[0] + 86, dcn[1] + 4, 'Output', ''),
    label(io[0] - 18, io[1] + 4, 'Climbing fiber', 'from the inferior olive: the error signal', 'end'),
  ];

  // ML analog row
  const my = 506;
  const mlBox = (x, w, title, note, hue) => [
    f.path(roundRect(x, my - 22, w, 44, 9), { fill: hue ? `@${hue}.tint` : '@tissue', stroke: hue ? `@${hue}.deep` : '@outline', 'stroke-width': 1.1 }),
    f.text(x + w / 2, my - 3, title, { size: 12, weight: 650, anchor: 'middle' }),
    f.text(x + w / 2, my + 12, note, { ...type.note, size: 10.5, anchor: 'middle', fill: '@ink2' }),
  ];
  const mlArrow = (x0, x1) => [f.line(x0, my, x1 - 8, my, { stroke: '@ink2', 'stroke-width': 1.6 }), f.polygon(arrowHead([x1, my], [1, 0], 8, 0.8), { fill: '@ink2' })];
  const ml = [
    f.text(32, my - 44, 'IN MACHINE-LEARNING TERMS', { ...type.group, fill: '@ink3' }),
    mlBox(36, 120, 'Input x', 'a few dimensions', 'aqua'),
    mlArrow(158, 206),
    mlBox(208, 172, 'Fixed random expansion', 'h = φ(Ax): sparse, high-dim.', 'orange'),
    mlArrow(382, 430),
    mlBox(432, 158, 'Learned readout', 'y = w · h', 'blue'),
    mlArrow(592, 640),
    mlBox(642, 112, 'Output y', 'movement', null),
    mlBox(776, 152, 'Teacher', 'error adjusts w', 'violet'),
    f.path(`M${852} ${my - 24}C ${852} ${my - 52} ${560} ${my - 56} ${520} ${my - 26}`, { fill: 'none', stroke: ROLE.modulatory.fill, 'stroke-width': 1.8 }),
    f.polygon(arrowHead([516, my - 23], [-0.8, 0.6], 9, 0.8), { fill: ROLE.modulatory.fill }),
  ];

  return f.svg(
    {
      width: W,
      height: H,
      title: 'The cerebellum as a learning machine',
      desc: 'Top: six mossy-fiber inputs connect sparsely and at random to sixteen granule cells, each receiving two or three of them, which expands the input into a larger, sparse code. Each granule cell sends a parallel fiber across the flat dendritic tree of a Purkinje cell, making a synapse at each crossing; the fibers of the currently active granule cells are highlighted. The Purkinje cell inhibits a cell of the deep cerebellar nuclei, which sends the output. A climbing fiber from the inferior olive wraps around the Purkinje cell and carries an error signal that weakens the synapses of parallel fibers that were active just before it. Bottom: the same architecture in machine-learning terms: an input, a fixed random expansion into sparse high-dimensional features, a learned linear readout, the output, and a teacher whose error adjusts the readout weights.',
    },
    edges,
    inputs,
    parallel,
    granules,
    purkinje,
    climbing,
    output,
    labels,
    ml,
  );
}
