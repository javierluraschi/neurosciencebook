// Figure: a feed-forward hierarchy in the ventral visual stream and in a deep
// convolutional network, drawn as two aligned processes.

import { roundRect, arrowHead } from './lib/geom.mjs';
import { type } from './lib/annotate.mjs';

export default function render(f) {
  const W = 960;
  const H = 446;
  const xs = [158, 290, 422, 554, 686, 856];
  const by = 46; // brain row (boxes)
  const ny = 344; // network row (centers)

  const box = (x, y, title, note, hue) => [
    f.path(roundRect(x - 58, y, 116, 46, 10), { fill: hue ? `@${hue}.tint` : '@tissue', stroke: hue ? `@${hue}.deep` : '@outline', 'stroke-width': 1.2 }),
    f.text(x, y + 20, title, { size: 13, weight: 650, anchor: 'middle' }),
    f.text(x, y + 36, note, { ...type.note, size: 10.5, anchor: 'middle', fill: '@ink2' }),
  ];
  const flow = (x0, x1, y) => [
    f.line(x0, y, x1 - 8, y, { stroke: '@ink2', 'stroke-width': 1.8 }),
    f.polygon(arrowHead([x1, y], [1, 0], 8, 0.8), { fill: '@ink2' }),
  ];

  // Receptive-field icons: a frame (the visual field) with the receptive field inside.
  const rf = (x, y, s) => [
    f.rect(x - 26, y, 52, 38, { rx: 4, fill: '@surface', stroke: '@rule2', 'stroke-width': 1 }),
    f.rect(x - s / 2, y + 19 - s / 2, s, s, { rx: Math.min(3, s / 4), fill: '@blue.soft', stroke: '@blue.deep', 'stroke-width': 1 }),
  ];
  // Preferred-feature icons
  const ink = { fill: 'none', stroke: '@ink', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  const features = {
    retina: (x, y) => [f.circle(x, y + 16, 9, { fill: 'none', stroke: '@ink', 'stroke-width': 2 }), f.circle(x, y + 16, 3.5, { fill: '@ink' })],
    lgn: (x, y) => [f.circle(x, y + 16, 9, { fill: '@ink' }), f.circle(x, y + 16, 3.5, { fill: '@surface' })],
    v1: (x, y) => [f.path(`M${x - 16} ${y + 24}l10 -16M${x - 2} ${y + 26}l4 -20M${x + 10} ${y + 10}l14 10`, ink)],
    v2: (x, y) => [f.path(`M${x - 18} ${y + 26}l8 -18l8 18M${x + 6} ${y + 24}q 8 -22 18 -6`, ink)],
    v4: (x, y) => [f.path(`M${x - 20} ${y + 22}a 9 9 0 1 1 14 0 a 6 6 0 1 0 -14 0Z`, { ...ink, fill: '@ink' }), f.path(`M${x + 6} ${y + 26}l7 -20l7 20z`, { ...ink, fill: '@ink' })],
    it: (x, y) => [
      f.circle(x - 10, y + 16, 11, { fill: 'none', stroke: '@ink', 'stroke-width': 2 }),
      f.circle(x - 14, y + 13, 1.6, { fill: '@ink' }),
      f.circle(x - 6, y + 13, 1.6, { fill: '@ink' }),
      f.path(`M${x - 15} ${y + 20}q 5 4 10 0`, { ...ink, 'stroke-width': 1.6 }),
      f.path(`M${x + 6} ${y + 26}h18v-10h-4v-6h-10v6h-4z`, { ...ink, 'stroke-width': 1.8 }),
    ],
  };

  const stages = [
    { t: 'Retina', n: 'light → spikes', k: 'retina', rf: 4 },
    { t: 'Thalamus', n: 'LGN', k: 'lgn', rf: 5 },
    { t: 'V1', n: 'primary visual', k: 'v1', rf: 7, hue: 'blue' },
    { t: 'V2', n: '', k: 'v2', rf: 12, hue: 'blue' },
    { t: 'V4', n: '', k: 'v4', rf: 20, hue: 'blue' },
    { t: 'IT', n: 'inferotemporal', k: 'it', rf: 34, hue: 'blue' },
  ];
  const featureNames = ['spots of light', 'spots', 'oriented edges', 'contours, corners', 'shapes, curvature', 'objects, faces'];

  const brain = [
    f.text(xs[0] - 58, 26, 'VENTRAL VISUAL STREAM', { ...type.group, fill: '@ink3' }),
    stages.map((s, i) => [
      box(xs[i], by, s.t, s.n || ' ', s.hue),
      i < stages.length - 1 ? flow(xs[i] + 62, xs[i + 1] - 62, by + 23) : '',
      rf(xs[i], by + 66, s.rf),
      features[s.k](xs[i], by + 120),
      f.text(xs[i], by + 170, featureNames[i], { ...type.note, size: 10.5, anchor: 'middle', fill: '@ink2' }),
    ]),
    f.text(xs[0] - 70, by + 82, 'receptive', { ...type.note, size: 10.5, anchor: 'end', fill: '@ink3' }),
    f.text(xs[0] - 70, by + 95, 'field', { ...type.note, size: 10.5, anchor: 'end', fill: '@ink3' }),
    f.text(xs[0] - 70, by + 134, 'preferred', { ...type.note, size: 10.5, anchor: 'end', fill: '@ink3' }),
    f.text(xs[0] - 70, by + 147, 'stimulus', { ...type.note, size: 10.5, anchor: 'end', fill: '@ink3' }),
  ];

  // Network row: feature-map stacks that shrink in size and grow in depth.
  const stack = (x, y, size, depth, hue = 'orange') => {
    const out = [];
    for (let d = depth - 1; d >= 0; d--) {
      const o = d * 4;
      out.push(f.rect(x - size / 2 + o, y - size / 2 - o, size, size, { rx: 2, fill: `@${hue}.tint`, stroke: `@${hue}.deep`, 'stroke-width': 0.9 }));
    }
    return out;
  };
  const layers = [
    { x: xs[0], draw: () => [f.rect(xs[0] - 34, ny - 34, 68, 68, { rx: 3, fill: '@surface', stroke: '@outline', 'stroke-width': 1.2 }), features.it(xs[0] + 8, ny - 14)], label: 'image', note: 'pixels' },
    { x: xs[1], draw: () => stack(xs[1], ny, 62, 3), label: 'layer 1', note: 'edges, colors' },
    { x: xs[2], draw: () => stack(xs[2], ny, 50, 5), label: 'layer 2', note: 'textures, corners' },
    { x: xs[3], draw: () => stack(xs[3], ny, 38, 7), label: 'layers 3–4', note: 'parts' },
    { x: xs[4], draw: () => stack(xs[4], ny, 26, 9), label: 'layer 5', note: 'objects' },
    {
      x: xs[5],
      draw: () => [
        ...['face', 'house', 'car'].map((c, j) => [
          f.rect(xs[5] - 36, ny - 30 + j * 22, j === 0 ? 62 : j === 1 ? 26 : 12, 12, { rx: 3, fill: j === 0 ? '@orange' : '@orange.soft' }),
          f.text(xs[5] + 34, ny - 20 + j * 22, c, { ...type.note, size: 10.5, fill: '@ink2' }),
        ]),
      ],
      label: 'output',
      note: 'category scores',
    },
  ];
  const network = [
    f.text(xs[0] - 58, ny - 66, 'DEEP CONVOLUTIONAL NETWORK', { ...type.group, fill: '@ink3' }),
    layers.map((l, i) => [
      l.draw(),
      i < layers.length - 1 ? flow(xs[i] + (i === 0 ? 46 : 48), xs[i + 1] - (i === 4 ? 46 : 40), ny) : '',
      f.text(l.x, ny + 58, l.label, { size: 12, weight: 650, anchor: 'middle' }),
      f.text(l.x, ny + 73, l.note, { ...type.note, size: 10.5, anchor: 'middle', fill: '@ink2' }),
    ]),
  ];

  // correspondence
  const link = (x, y0, y1) => f.line(x, y0, x, y1, { stroke: '@ink3', 'stroke-width': 1, 'stroke-dasharray': '3 4' });
  const corr = [
    link(xs[2], by + 180, ny - 46),
    link(xs[4], by + 180, ny - 46),
    link(xs[5], by + 180, ny - 46),
    f.text(xs[5] + 8, by + 214, 'later layers', { ...type.note, size: 10.5, italic: true, anchor: 'start', fill: '@ink2', halo: true }),
    f.text(xs[5] + 8, by + 228, 'predict IT responses', { ...type.note, size: 10.5, italic: true, anchor: 'start', fill: '@ink2', halo: true }),
  ];

  return f.svg(
    {
      width: W,
      height: H,
      title: 'A feed-forward hierarchy in the brain and in a deep network',
      desc: 'Top: the ventral visual stream as a series of stages, retina, thalamus (LGN), V1, V2, V4, and inferotemporal cortex (IT). Under each, the receptive field grows from a tiny patch to a large part of the visual field, and the preferred stimulus grows from spots of light and oriented edges to contours, shapes, and finally objects and faces. Bottom: a convolutional network processes an image through layers of feature maps that shrink in size and grow in number, from edges and textures to parts and objects, ending in category scores. Dashed lines mark the correspondence: later network layers predict the responses of IT neurons.',
    },
    brain,
    network,
    corr,
  );
}
