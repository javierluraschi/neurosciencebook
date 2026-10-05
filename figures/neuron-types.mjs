// Figure: neurons classified by the number of processes leaving the cell body.
// Cell bodies and dendrites in ink, axons in gray, myelin in cream.

import { tree, rng, myelin, taper, smooth } from './lib/neuron.mjs';
import { type } from './lib/annotate.mjs';
import { arrowHead } from './lib/geom.mjs';

export default function render(f) {
  const W = 960;
  const H = 476;
  const ink = '@ink';
  const axonInk = '@ink3';
  const fill = (d, c = ink) => f.path(d, { fill: c });
  const sheath = (path, opts) =>
    myelin(path, { width: 9, segment: 26, gap: 6, ...opts }).segments.map((d) => f.path(d, { fill: '@yellow.soft', stroke: '@yellow.deep', 'stroke-width': 0.8 }));
  const terminalsAt = (rand, p, angle, len, n = 2) => tree(rand, p, angle, len, 2, n, { spread: 30, thin: 0.75, shrink: 0.7 });
  const flowArrow = (x, y1, y2) => [
    f.line(x, y1, x, y2 - 6, { stroke: '@accentMark', 'stroke-width': 1.6, 'stroke-linecap': 'round' }),
    f.polygon(arrowHead([x, y2], [0, 1], 7, 0.8), { fill: '@accentMark' }),
  ];
  const caption = (x, name, note) => [
    f.text(x, 424, name, { ...type.part, size: 13, anchor: 'middle' }),
    f.text(x, 441, note, { ...type.note, fill: '@ink2', anchor: 'middle' }),
  ];

  // 1. Unipolar ------------------------------------------------------------------
  const r1 = rng(11);
  const u = 66;
  const unipolar = [
    fill(smooth([[u - 34, 66], [u - 22, 54], [u - 8, 60], [u - 6, 76], [u - 20, 86], [u - 33, 80]], { closed: true })),
    fill(taper([[u - 12, 78], [u - 4, 92], [u, 108]], 6, 4.2)),
    fill(taper([[u, 106], [u + 1, 150], [u, 190]], 4.4, 3.4)),
    tree(r1, [u, 128], 200, 26, 3, 2, { spread: 30 }).map((d) => fill(d)),
    tree(r1, [u, 150], 340, 24, 2.8, 2, { spread: 30 }).map((d) => fill(d)),
    tree(r1, [u, 172], 205, 22, 2.6, 2, { spread: 30 }).map((d) => fill(d)),
    fill(taper([[u, 188], [u + 2, 260], [u, 330]], 3.4, 2.8), axonInk),
    terminalsAt(r1, [u, 330], 90, 16).map((d) => fill(d, axonInk)),
    flowArrow(u + 26, 200, 300),
  ];

  // 2. Bipolar -------------------------------------------------------------------
  const r2 = rng(5);
  const b = 194;
  const bipolar = [
    tree(r2, [b, 112], 270, 22, 3.4, 3, { spread: 26 }).map((d) => fill(d)),
    fill(taper([[b, 150], [b + 1, 130], [b, 112]], 4.4, 3.4)),
    fill(smooth([[b - 12, 166], [b - 8, 148], [b + 8, 148], [b + 12, 166], [b + 8, 184], [b - 8, 184]], { closed: true })),
    fill(taper([[b, 182], [b + 1, 260], [b, 330]], 3.4, 2.8), axonInk),
    terminalsAt(r2, [b, 330], 90, 16).map((d) => fill(d, axonInk)),
    flowArrow(b + 24, 200, 300),
  ];

  // 3. Pseudo-unipolar ------------------------------------------------------------
  const r3 = rng(3);
  const pu = 322;
  const peripheral = [[pu, 196], [pu + 1, 140], [pu - 1, 84], [pu, 58]];
  const central = [[pu, 196], [pu + 1, 260], [pu, 330]];
  const pseudo = [
    fill(taper(peripheral, 3.6, 3.2), axonInk),
    sheath(peripheral, { start: 0.08, end: 0.86 }),
    tree(r3, [pu, 58], 270, 14, 2.4, 2, { spread: 34 }).map((d) => fill(d, axonInk)),
    fill(taper(central, 3.6, 3), axonInk),
    sheath(central, { start: 0.12, end: 0.84 }),
    terminalsAt(r3, [pu, 330], 90, 16).map((d) => fill(d, axonInk)),
    fill(taper([[pu - 26, 196], [pu - 12, 197], [pu, 196]], 5.5, 3.6)),
    fill(smooth([[pu - 46, 196], [pu - 40, 180], [pu - 26, 178], [pu - 18, 190], [pu - 22, 208], [pu - 38, 212]], { closed: true })),
    f.text(pu + 10, 64, 'to skin', { ...type.note, size: 10.5, fill: '@ink3' }),
    f.text(pu + 10, 334, 'to spinal cord', { ...type.note, size: 10.5, fill: '@ink3' }),
    flowArrow(pu + 30, 120, 180),
    flowArrow(pu + 30, 214, 300),
  ];

  // 4. Motor neuron -----------------------------------------------------------------
  const r4 = rng(21);
  const m = 476;
  const somaM = smooth([[m - 18, 92], [m - 4, 76], [m + 14, 82], [m + 20, 98], [m + 10, 114], [m - 12, 112]], { closed: true });
  const motorAxon = [[m + 2, 112], [m + 1, 170], [m - 1, 240], [m, 320]];
  const motor = [
    tree(r4, [m - 14, 86], 210, 30, 5.5, 3, { spread: 24 }).map((d) => fill(d)),
    tree(r4, [m - 2, 78], 262, 28, 5.2, 3, { spread: 24 }).map((d) => fill(d)),
    tree(r4, [m + 16, 88], 320, 30, 5.5, 3, { spread: 24 }).map((d) => fill(d)),
    tree(r4, [m - 14, 108], 160, 28, 5, 3, { spread: 24 }).map((d) => fill(d)),
    tree(r4, [m + 14, 108], 26, 28, 5, 3, { spread: 24 }).map((d) => fill(d)),
    fill(somaM),
    fill(taper(motorAxon, 4, 3.4), axonInk),
    sheath(motorAxon, { start: 0.12, end: 0.94 }),
    terminalsAt(r4, [m, 320], 90, 14, 3).map((d) => fill(d, axonInk)),
    f.text(m + 12, 360, 'to muscle', { ...type.note, size: 10.5, fill: '@ink3' }),
    flowArrow(m + 30, 150, 260),
  ];

  // 5. Pyramidal cell -----------------------------------------------------------------
  const r5 = rng(9);
  const p = 646;
  const somaP = smooth([[p, 176], [p + 15, 204], [p + 10, 212], [p - 10, 212], [p - 15, 204]], { closed: true });
  const pyrAxon = [[p, 212], [p + 1, 260], [p - 1, 310], [p, 340]];
  const pyramidal = [
    fill(taper([[p, 180], [p + 2, 130], [p - 2, 82], [p, 52]], 6.5, 2.6)),
    tree(r5, [p, 56], 250, 16, 2.6, 2, { spread: 28 }).map((d) => fill(d)),
    tree(r5, [p, 58], 300, 16, 2.6, 2, { spread: 28 }).map((d) => fill(d)),
    tree(r5, [p + 1, 120], 320, 18, 2.2, 1, { spread: 30 }).map((d) => fill(d)),
    tree(r5, [p - 1, 150], 215, 18, 2.2, 1, { spread: 30 }).map((d) => fill(d)),
    tree(r5, [p - 12, 208], 160, 26, 4, 2, { spread: 26 }).map((d) => fill(d)),
    tree(r5, [p + 12, 208], 20, 26, 4, 2, { spread: 26 }).map((d) => fill(d)),
    tree(r5, [p - 6, 212], 118, 22, 3.4, 2, { spread: 26 }).map((d) => fill(d)),
    tree(r5, [p + 6, 212], 62, 22, 3.4, 2, { spread: 26 }).map((d) => fill(d)),
    fill(somaP),
    fill(taper(pyrAxon, 3.4, 3), axonInk),
    sheath(pyrAxon, { start: 0.22, end: 0.92 }),
    fill(taper([[p, 252], [p + 18, 266], [p + 32, 284]], 1.8, 1.2), axonInk),
    terminalsAt(r5, [p, 340], 90, 12).map((d) => fill(d, axonInk)),
    flowArrow(p + 44, 120, 180),
  ];

  // 6. Purkinje cell -----------------------------------------------------------------
  const r6 = rng(4);
  const k = 846;
  const purkinjeTree = [
    ...tree(r6, [k - 3, 222], 252, 40, 7.5, 6, { spread: 20, shrink: 0.77, thin: 0.7, curl: 0.18 }),
    ...tree(r6, [k + 3, 222], 288, 40, 7.5, 6, { spread: 20, shrink: 0.77, thin: 0.7, curl: 0.18 }),
  ];
  const purAxon = [[k, 252], [k + 1, 300], [k, 340]];
  const purkinje = [
    purkinjeTree.map((d) => fill(d)),
    fill(smooth([[k - 14, 236], [k - 8, 222], [k + 8, 222], [k + 14, 236], [k + 8, 252], [k - 8, 252]], { closed: true })),
    fill(taper(purAxon, 3.4, 3), axonInk),
    sheath(purAxon, { start: 0.25, end: 0.9 }),
    terminalsAt(r6, [k, 340], 90, 12).map((d) => fill(d, axonInk)),
    flowArrow(k + 96, 120, 200),
  ];

  // Group headings ---------------------------------------------------------------------
  const heading = (x1, x2, text) => [
    f.text((x1 + x2) / 2, 22, text.toUpperCase(), { ...type.group, anchor: 'middle', fill: '@ink3' }),
    f.path(`M${x1} 34V30H${x2}V34`, { fill: 'none', stroke: '@rule2', 'stroke-width': 1 }),
  ];

  return f.svg(
    {
      width: W,
      height: H,
      title: 'Kinds of neurons',
      desc: 'Six neurons drawn in ink. A unipolar neuron has a single process that bears both dendrites and the axon. A bipolar neuron has one dendrite and one axon on opposite sides of the cell body. A pseudo-unipolar sensory neuron has a cell body off to the side of a single long axon, one branch running to the skin and the other to the spinal cord. Three multipolar neurons follow: a spinal motor neuron with dendrites radiating from its cell body and a long axon to muscle; a pyramidal cell with a triangular cell body, a long apical dendrite and basal dendrites; and a Purkinje cell with a huge, fan-shaped dendritic tree.',
    },
    heading(16, 116, 'Unipolar'),
    heading(146, 242, 'Bipolar'),
    heading(268, 380, 'Pseudo-unipolar'),
    heading(408, 950, 'Multipolar'),
    f.g({ transform: 'translate(0 18)' }, unipolar, bipolar, pseudo, motor, pyramidal, purkinje),
    caption(u, 'Unipolar neuron', 'invertebrates'),
    caption(b, 'Bipolar neuron', 'retina, nose'),
    caption(pu, 'Sensory neuron', 'touch, pain'),
    caption(m, 'Motor neuron', 'spinal cord'),
    caption(p, 'Pyramidal cell', 'cortex, hippocampus'),
    caption(k, 'Purkinje cell', 'cerebellum'),
  );
}
