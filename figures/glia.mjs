// Figure: the main types of glia, on a 2 x 2 grid. Glia are drawn in color to
// set them apart from neurons (ink); axons are gray, myelin cream, vessels red.

import { tree, rng, myelin, taper, smooth } from './lib/neuron.mjs';
import { leaderLabel, type } from './lib/annotate.mjs';

export default function render(f) {
  const W = 680;
  const H = 432;
  const glia = '@green.mid';
  const gliaDeep = '@green.deep';
  const axon = '@ink3';
  const cream = { fill: '@yellow.soft', stroke: '@yellow.deep', 'stroke-width': 0.9 };
  const caption = (x, y, text, note) => [
    f.text(x, y, text, { ...type.part, size: 13, anchor: 'middle' }),
    f.text(x, y + 16, note, { ...type.note, fill: '@ink2', anchor: 'middle' }),
  ];
  const row1 = 232;
  const row2 = 408;

  // A. Oligodendrocyte ---------------------------------------------------------------
  // Arms are drawn first so the inner axons pass in front of the arms reaching the outer ones.
  const ys = [36, 78, 142, 184];
  const xs = [110, 168, 104, 164];
  const soma = [176, 110];
  const arms = ys.map((y, i) => {
    const end = [xs[i] + 36, y + (y < soma[1] ? 7 : -7)];
    const mid = [(soma[0] + end[0]) / 2 + (i % 2 ? 10 : -10), (soma[1] + end[1]) / 2];
    return f.path(taper([soma, mid, end], 4.4, 2.6), { fill: glia });
  });
  const oligo = [
    arms,
    ys.map((y) => f.path(taper([[30, y], [318, y]], 3, 3), { fill: axon })),
    ys.map((y, i) => f.path(taper([[xs[i], y], [xs[i] + 72, y]], 12, 12), cream)),
    f.circle(soma[0], soma[1], 12, { fill: glia, stroke: gliaDeep, 'stroke-width': 1 }),
    caption(176, row1, 'Oligodendrocyte', 'myelinates segments of many axons (CNS)'),
  ];

  // B. Schwann cells --------------------------------------------------------------------
  const sy = 318;
  const sAxon = [[30, sy], [318, sy]];
  const sh = myelin(sAxon, { start: 0.0, end: 1, segment: 86, gap: 11, width: 14 });
  const schwann = [
    f.path(taper(sAxon, 3, 3), { fill: axon }),
    sh.segments.map((d, i) => f.path(d, i === 1 ? { fill: '@green.soft', stroke: gliaDeep, 'stroke-width': 1 } : cream)),
    f.path('M150 311 C 154 300 176 298 182 311 Z', { fill: glia, stroke: gliaDeep, 'stroke-width': 1 }),
    f.text(198, 296, 'one Schwann cell', { ...type.note, size: 10.5, fill: '@ink3' }),
    caption(176, row2, 'Schwann cell', 'myelinates one segment of one axon (PNS)'),
  ];

  // C. Astrocyte ---------------------------------------------------------------------------
  const r = rng(12);
  const a0 = [492, 100];
  const vesselPath = [[612, 24], [615, 70], [611, 130], [613, 176]];
  const pad = (p) => f.path(taper([[p[0], p[1] - 12], [p[0] + 1, p[1]], [p[0], p[1] + 12]], 6, 6), { fill: glia, stroke: gliaDeep, 'stroke-width': 0.8 });
  const astro = [
    f.path(taper(vesselPath, 26, 26), { fill: '@red.tint', stroke: '@red.deep', 'stroke-width': 1 }),
    f.path(taper([a0, [540, 82], [596, 70]], 5, 3), { fill: glia }),
    f.path(taper([a0, [540, 124], [596, 140]], 5, 3), { fill: glia }),
    f.path(taper([a0, [506, 140], [520, 170]], 4, 2.4), { fill: glia }),
    tree(r, [484, 92], 225, 26, 3.4, 2, { spread: 28 }).map((d) => f.path(d, { fill: glia })),
    tree(r, [482, 110], 160, 24, 3.2, 2, { spread: 28 }).map((d) => f.path(d, { fill: glia })),
    tree(r, [494, 88], 272, 22, 3, 2, { spread: 28 }).map((d) => f.path(d, { fill: glia })),
    pad([598, 70]),
    pad([598, 140]),
    f.path(smooth([[a0[0] - 14, a0[1]], [a0[0] - 6, a0[1] - 14], [a0[0] + 10, a0[1] - 10], [a0[0] + 14, a0[1] + 6], [a0[0] + 2, a0[1] + 14], [a0[0] - 10, a0[1] + 10]], { closed: true }), {
      fill: glia,
      stroke: gliaDeep,
      'stroke-width': 1,
    }),
    // a synapse wrapped by an astrocyte process
    f.path(taper([[492, 198], [522, 190], [552, 196]], 7, 7), { fill: '@tissue3' }),
    f.path(taper([[524, 160], [523, 178]], 2.4, 2.4), { fill: '@ink' }),
    f.circle(523, 180, 6.5, { fill: '@ink' }),
    f.path('M510 184 C 510 170 536 170 536 184', { fill: 'none', stroke: glia, 'stroke-width': 3, 'stroke-linecap': 'round' }),
    caption(520, row1, 'Astrocyte', 'contacts blood vessels and synapses'),
  ];

  // D. Microglia ------------------------------------------------------------------------------
  const r2 = rng(30);
  const m0 = [520, 318];
  const micro = [
    tree(r2, [m0[0] - 6, m0[1] - 2], 200, 18, 2.4, 3, { spread: 30 }).map((d) => f.path(d, { fill: '@violet.mid' })),
    tree(r2, [m0[0] + 6, m0[1] - 2], 340, 18, 2.4, 3, { spread: 30 }).map((d) => f.path(d, { fill: '@violet.mid' })),
    tree(r2, [m0[0], m0[1] + 6], 92, 14, 2.2, 2, { spread: 30 }).map((d) => f.path(d, { fill: '@violet.mid' })),
    f.path(smooth([[m0[0] - 9, m0[1]], [m0[0] - 3, m0[1] - 8], [m0[0] + 7, m0[1] - 6], [m0[0] + 9, m0[1] + 3], [m0[0], m0[1] + 8]], { closed: true }), {
      fill: '@violet.mid',
      stroke: '@violet.deep',
      'stroke-width': 1,
    }),
    caption(520, row2, 'Microglia', 'immune cells that also prune synapses'),
  ];

  const labels = [
    leaderLabel(f, { text: 'Myelin', x: 352, y: 114, anchor: [226, 81], side: 'right' }),
    leaderLabel(f, { text: 'Axon', x: 352, y: 168, anchor: [300, 142], side: 'right' }),
    leaderLabel(f, { text: 'Blood vessel', x: 613, y: 206, anchor: [613, 184], side: 'below' }),
    leaderLabel(f, { text: 'Synapse', x: 418, y: 186, anchor: [516, 182] }),
  ];

  return f.svg(
    {
      width: W,
      height: H,
      title: 'The main types of glia',
      desc: 'Top left: an oligodendrocyte extends arms to four axons and wraps a segment of each in myelin. Bottom left: along a peripheral axon, each segment of myelin is made by a different Schwann cell. Top right: a star-shaped astrocyte sends processes that end on a blood vessel and wrap around a synapse. Bottom right: a microglial cell with fine, branching processes.',
    },
    oligo,
    schwann,
    astro,
    micro,
    labels,
  );
}
