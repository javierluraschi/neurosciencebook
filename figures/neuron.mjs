// Figure: anatomy of a neuron, with a magnified chemical synapse and the four
// functional components (input, integration, conduction, output) underneath.

import { tree, rng, myelin, smooth, taper } from './lib/neuron.mjs';
import { leaderLabel, type } from './lib/annotate.mjs';
import { arrowHead } from './lib/geom.mjs';

export const STAGES = [
  // Ordinal ramp (blue, light -> dark): the four components always use these.
  { key: 'input', name: 'Input', note: 'dendrites, cell body', color: '@blue.soft' },
  { key: 'integration', name: 'Integration', note: 'trigger zone', color: '@blue.mid' },
  { key: 'conduction', name: 'Conduction', note: 'axon', color: '@blue' },
  { key: 'output', name: 'Output', note: 'terminals', color: '@blue.deep' },
];

export default function render(f) {
  const W = 960;
  const H = 470;
  const rand = rng(7);
  const ink = '@ink';

  // Dendrites ------------------------------------------------------------------
  const dendrites = [
    tree(rand, [227, 172], 214, 52, 7, 3, { spread: 24 }),
    tree(rand, [221, 188], 184, 58, 7.5, 3, { spread: 22 }),
    tree(rand, [224, 205], 150, 52, 7, 3, { spread: 24 }),
    tree(rand, [243, 164], 256, 44, 6, 3, { spread: 26 }),
    tree(rand, [243, 217], 104, 44, 6, 3, { spread: 26 }),
  ].flat();

  const soma = smooth(
    [[222, 178], [234, 164], [252, 160], [270, 169], [284, 183], [290, 190], [284, 197], [270, 211], [252, 220], [234, 216], [222, 202]],
    { closed: true },
  );
  const hillock = taper([[284, 190], [296, 190], [306, 190]], 13, 5.2, { roundStart: false });
  const initialSegment = taper([[304, 190], [322, 190], [340, 190]], 5.2, 5.2);

  // Axon with myelin --------------------------------------------------------------
  const axonPath = [[338, 190], [400, 186], [460, 192], [520, 188], [580, 192], [626, 190], [646, 190]];
  const axon = taper(axonPath, 5, 4.4);
  const sheath = myelin(axonPath, { start: 0.02, end: 0.93, segment: 50, gap: 11, width: 15 });

  // Terminals -------------------------------------------------------------------
  const terminalPaths = [
    [[644, 190], [666, 172], [690, 150], [714, 134]],
    [[644, 190], [672, 192], [698, 196], [720, 198]],
    [[644, 190], [664, 214], [688, 238], [714, 251]],
    [[690, 150], [704, 160], [717, 169]],
  ];
  const boutons = [[719, 131], [724, 198], [719, 253], [721, 170]];
  const terminals = terminalPaths.map((p, i) => taper(p, i === 3 ? 2 : 3.4, 2));

  // Postsynaptic dendrite of the next neuron
  const post = taper([[738, 96], [733, 150], [734, 200], [730, 250], [733, 300]], 9, 6);

  const neuron = f.g(
    {},
    f.path(post, { fill: '@tissue3' }),
    dendrites.map((d) => f.path(d, { fill: ink })),
    f.path(soma, { fill: ink }),
    f.circle(250, 190, 13, { fill: '@surface' }),
    f.circle(253, 188, 4.2, { fill: '@ink3' }),
    f.path(hillock, { fill: ink }),
    f.path(axon, { fill: ink }),
    sheath.segments.map((d) => f.path(d, { fill: '@yellow.soft', stroke: '@yellow.deep', 'stroke-width': 1 })),
    f.path(initialSegment, { fill: '@accentMark' }),
    terminals.map((d) => f.path(d, { fill: ink })),
    boutons.map(([x, y]) => f.circle(x, y, 6.5, { fill: ink })),
  );

  // Magnified synapse ----------------------------------------------------------------
  const C = [852, 332];
  const R = 84;
  const mag = boutons[2];
  const inset = (() => {
    const [cx, cy] = C;
    const cleftTop = cy + 6;
    const cleftBottom = cy + 18;
    const vesicles = [
      [-38, -44], [-12, -52], [16, -46], [42, -30], [-48, -16], [-22, -24], [6, -20], [30, -8], [-34, 0], [-6, -2], [52, -4],
    ];
    const pre = `M${cx - R} ${cy} A${R} ${R} 0 0 1 ${cx + R} ${cy} L${cx + R} ${cleftTop - 2} C ${cx + 40} ${cleftTop + 2} ${cx - 40} ${cleftTop + 2} ${cx - R} ${cleftTop - 2} Z`;
    const postShape = `M${cx - R} ${cleftBottom + 2} C ${cx - 40} ${cleftBottom - 2} ${cx + 40} ${cleftBottom - 2} ${cx + R} ${cleftBottom + 2} L${cx + R} ${cy + R} L${cx - R} ${cy + R} Z`;
    const receptors = [-46, -22, 2, 26, 50].map((dx) => f.rect(cx + dx - 5, cleftBottom - 3, 10, 9, { rx: 2, fill: '@aqua', stroke: '@aqua.deep', 'stroke-width': 0.8 }));
    const transmitter = [
      [-30, 11], [-18, 13], [-8, 10], [6, 12], [16, 9], [28, 13], [38, 10], [-40, 13], [-2, 15], [22, 15],
    ].map(([dx, dy]) => f.circle(cx + dx, cy + dy, 2.1, { fill: '@accentMark' }));
    return f.g(
      {},
      f.defs ? '' : '',
      f.circle(cx, cy, R + 3, { fill: '@surface', stroke: '@rule2', 'stroke-width': 1.2 }),
      f.el('clipPath', { id: f.id('inset') }, f.circle(cx, cy, R)),
      f.g(
        { 'clip-path': `url(#${f.id('inset')})` },
        f.rect(cx - R, cy - R, 2 * R, 2 * R, { fill: '@tissue' }),
        f.path(postShape, { fill: '@tissue3' }),
        f.path(pre, { fill: ink }),
        vesicles.map(([dx, dy]) => f.circle(cx + dx, cy + dy, 7.5, { fill: '@surface', stroke: '@ink3', 'stroke-width': 0.8 })),
        vesicles.map(([dx, dy]) => [0, 1, 2].map((k) => f.circle(cx + dx + (k - 1) * 2.6, cy + dy + (k % 2 ? 2 : -1.5), 1.1, { fill: '@accentMark' }))),
        receptors,
        transmitter,
      ),
      f.circle(cx, cy, R, { fill: 'none', stroke: '@outline', 'stroke-width': 1.2 }),
    );
  })();
  // magnification guides from the bouton to the inset
  const guides = [
    f.circle(mag[0], mag[1], 11, { fill: 'none', stroke: '@ink3', 'stroke-width': 1, 'stroke-dasharray': '2.5 2.5' }),
    f.line(mag[0] + 8, mag[1] + 8, C[0] - R * 0.86, C[1] - R * 0.5, { stroke: '@ink3', 'stroke-width': 1, 'stroke-dasharray': '2.5 2.5' }),
    f.line(mag[0] + 11, mag[1] - 1, C[0] - R * 0.2, C[1] - R * 0.98, { stroke: '@ink3', 'stroke-width': 1, 'stroke-dasharray': '2.5 2.5' }),
  ];

  // Functional components -------------------------------------------------------------
  const bands = [
    [44, 290],
    [290, 342],
    [342, 646],
    [646, 724],
  ];
  const by = 420;
  const band = STAGES.map((s, i) => {
    const [x0, x1] = bands[i];
    const cx = (x0 + x1) / 2;
    return f.g(
      {},
      f.rect(x0 + 1.5, by, x1 - x0 - 3, 6, { rx: 3, fill: s.color }),
      f.text(cx, by + 24, s.name, { size: 12.5, weight: 650, anchor: 'middle' }),
      f.text(cx, by + 39, s.note, { ...type.note, fill: '@ink2', anchor: 'middle' }),
    );
  });
  const flow = [
    f.line(60, by - 14, 706, by - 14, { stroke: '@ink3', 'stroke-width': 1.2 }),
    f.polygon(arrowHead([714, by - 14], [1, 0], 8, 0.8), { fill: '@ink3' }),
    f.text(60, by - 22, 'Direction of signal flow', { ...type.axis, fill: '@ink3' }),
  ];

  // Labels ------------------------------------------------------------------------------
  const labels = [
    leaderLabel(f, { text: 'Dendrites', x: 66, y: 34, anchor: [150, 70], side: 'above' }),
    leaderLabel(f, { text: 'Nucleus', x: 252, y: 34, anchor: [252, 182], side: 'above' }),
    leaderLabel(f, { text: 'Myelin sheath', x: 420, y: 34, anchor: [430, 182], side: 'above' }),
    leaderLabel(f, { text: 'Axon', x: 552, y: 34, anchor: [557, 190], side: 'above' }),
    leaderLabel(f, { text: 'Presynaptic terminals', x: 690, y: 34, anchor: [712, 126], side: 'above' }),
    leaderLabel(f, { text: 'Cell body', x: 262, y: 262, anchor: [262, 214], side: 'below' }),
    leaderLabel(f, { text: 'Axon hillock', x: 330, y: 300, anchor: [296, 194], side: 'below' }),
    leaderLabel(f, { text: 'Initial segment', x: 420, y: 262, anchor: [326, 193], side: 'below', sub: 'trigger zone' }),
    leaderLabel(f, { text: 'Node of Ranvier', x: 540, y: 262, anchor: sheath.nodes[2], side: 'below' }),
    leaderLabel(f, { text: 'Postsynaptic cell', x: 770, y: 92, anchor: [737, 104], side: 'right' }),
    // inset labels (left of the inset)
    leaderLabel(f, { text: 'Synaptic vesicle', x: 612, y: 300, anchor: [C[0] - 34, C[1] - 1] }),
    leaderLabel(f, { text: 'Synaptic cleft', x: 612, y: 340, anchor: [C[0] - 58, C[1] + 12] }),
    leaderLabel(f, { text: 'Receptors', x: 612, y: 372, anchor: [C[0] - 46, C[1] + 21] }),
    f.text(C[0], C[1] - R - 12, 'Chemical synapse', { ...type.part, size: 12.5, anchor: 'middle', halo: true }),
  ];

  return f.svg(
    {
      width: W,
      height: H,
      title: 'Anatomy of a neuron',
      desc: 'A neuron drawn in ink. Branching dendrites on the left converge on the cell body, which contains the nucleus. The axon leaves the cell body at the axon hillock; its initial segment, highlighted, is the trigger zone. The axon is wrapped in segments of myelin separated by nodes of Ranvier, and ends in presynaptic terminals that contact a dendrite of the next cell. A magnified view of one contact shows the presynaptic terminal filled with synaptic vesicles, the narrow synaptic cleft, neurotransmitter molecules crossing it, and receptors on the postsynaptic cell. A band underneath maps the regions to four functions: input, integration, conduction, and output.',
    },
    neuron,
    guides,
    inset,
    labels,
    flow,
    band,
  );
}
