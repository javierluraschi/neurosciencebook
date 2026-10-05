// Figure: the seven major parts of the central nervous system (midsagittal view).
//
// Colors were validated against the regions that actually touch in this drawing:
// cerebrum blue, diencephalon yellow, brain stem magenta, cerebellum green,
// spinal cord violet (worst adjacent pair: CVD ΔE 13.0, normal-vision ΔE 19.3,
// in both themes). Every region is also labeled directly.

import { sagittal as B, brainStemParts, cerebellumDrawing } from './lib/brain.mjs';
import { leaderLabel, groupLabel, type } from './lib/annotate.mjs';

export function drawSagittal(f, { colors = true } = {}) {
  const c = colors
    ? {
        cerebrum: ['@blue.tint', '@blue.deep', '@blue.mid'],
        callosum: ['@blue.soft', '@blue.deep'],
        dien: ['@yellow.soft', '@yellow.tint', '@yellow.deep'],
        stem: ['@magenta.soft', '@magenta.tint', '@magenta.deep'],
        cerebellum: ['@green.tint', '@green.deep'],
        cord: ['@violet.tint', '@violet.deep'],
      }
    : {
        cerebrum: ['@tissue', '@outline', '@tissue3'],
        callosum: ['@tissue2', '@outline'],
        dien: ['@tissue2', '@tissue2', '@outline'],
        stem: ['@tissue2', '@tissue', '@outline'],
        cerebellum: ['@tissue', '@outline'],
        cord: ['@tissue', '@outline'],
      };
  const region = (d, fill, stroke, extra = {}) => f.path(d, { fill, stroke, 'stroke-width': 1.15, 'stroke-linejoin': 'round', ...extra });
  const line = (d, stroke, w = 1.2) => f.path(d, { fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const stem = brainStemParts();
  const cb = cerebellumDrawing();
  // Each part is a group with class "hl" so the web version can highlight it on hover.
  const part = (key, ...children) => f.g({ class: 'hl', 'data-key': key, 'data-hover': key }, ...children);
  return [
    part(
      'cerebrum',
      region(B.cerebrum, c.cerebrum[0], c.cerebrum[1]),
      B.sulci.map((d) => line(d, c.cerebrum[2], 1.35)),
      region(B.corpusCallosum, c.callosum[0], c.callosum[1], { 'stroke-width': 1 }),
      line(B.fornix, c.cerebrum[2], 2.4),
    ),
    part(
      'cerebellum',
      region(cb.outline, c.cerebellum[0], c.cerebellum[1], { 'stroke-width': 1 }),
      cb.arbor.map((d) => f.path(d, { fill: colors ? '@green.soft' : '@tissue3' })),
      f.circle(cb.root[0], cb.root[1], 4.5, { fill: colors ? '@green.soft' : '@tissue3' }),
    ),
    part('spinal', region(B.spinalCord, c.cord[0], c.cord[1]), line('M493 568 q 8.5 -5 17 0 t 17 0', c.cord[1], 1.1)),
    part('stem midbrain', f.path(stem.midbrain, { fill: c.stem[0] })),
    part('stem pons', f.path(stem.pons, { fill: c.stem[1] })),
    part('stem medulla', f.path(stem.medulla, { fill: c.stem[0] })),
    f.g(
      { class: 'hl', 'data-key': 'stem midbrain pons medulla' },
      f.path(stem.outline, { fill: 'none', stroke: c.stem[2], 'stroke-width': 1.15, 'stroke-linejoin': 'round' }),
      line('M452 306 C 480 309 512 313 538 318', c.stem[2], 0.9),
      line('M452 396 C 478 396 504 396 522 396', c.stem[2], 0.9),
      line(B.aqueduct, '@surface', 2.4),
      line(B.tectumLine, c.stem[2], 0.9),
      region(B.fourthVentricle, '@surface', c.stem[2], { 'stroke-width': 0.8 }),
    ),
    part(
      'dien hypothalamus',
      region(B.hypothalamus, c.dien[1], c.dien[2]),
      f.circle(B.mammillary[0], B.mammillary[1], 6, { fill: c.dien[0], stroke: c.dien[2], 'stroke-width': 1 }),
      line(B.pituitaryStalk, c.dien[2], 2),
      region(B.pituitary, c.dien[1], c.dien[2], { 'stroke-width': 1 }),
    ),
    part('dien thalamus', region(B.thalamus, c.dien[0], c.dien[2]), region(B.pineal, c.dien[0], c.dien[2], { 'stroke-width': 1 })),
    f.g({ class: 'hl', 'data-key': 'dien hypothalamus' }, region(B.opticChiasm, '@tissue2', '@outline', { 'stroke-width': 0.9 })),
  ];
}

export default function render(f) {
  const W = 960;
  const H = 590;
  const xg = 166; // right edge of group labels
  const xs = 182; // left edge of structure labels
  const xr = 772; // right column
  const tick = (x, y1, y2) => f.path(`M${x + 5} ${y1}H${x}V${y2}H${x + 5}`, { fill: 'none', stroke: '@rule2', 'stroke-width': 1.2, 'stroke-linejoin': 'round' });

  const hover = (key, ...children) => f.g({ 'data-hover': key, class: 'hover-target' }, ...children);
  const labels = [
    // Diencephalon
    tick(xs - 9, 216, 276),
    hover('dien', f.text(xg, 251, 'Diencephalon', { ...type.part, anchor: 'end', halo: true })),
    hover('thalamus', leaderLabel(f, { text: 'Thalamus', x: xs, y: 234, anchor: [470, 229.7] })),
    hover('hypothalamus', leaderLabel(f, { text: 'Hypothalamus', x: xs, y: 274, anchor: [420, 269.7] })),
    // Brain stem
    tick(xs - 9, 286, 446),
    hover('stem', groupLabel(f, xg, 370, 'Brain stem', { anchor: 'end' })),
    hover('midbrain', leaderLabel(f, { text: 'Midbrain', x: xs, y: 300, anchor: [492, 295.4], style: type.part })),
    hover('pons', leaderLabel(f, { text: 'Pons', x: xs, y: 356, anchor: [468, 351.4], style: type.part })),
    hover('medulla', leaderLabel(f, { text: 'Medulla oblongata', x: xs, y: 440, anchor: [500, 435.4], style: type.part })),
    hover('spinal', leaderLabel(f, { text: 'Spinal cord', x: xs, y: 530, anchor: [509, 525.4], style: type.part })),
    // Right column
    hover('cerebrum', leaderLabel(f, {
      text: 'Cerebrum',
      x: xr,
      y: 118,
      anchor: [662, 113.4],
      side: 'right',
      style: type.part,
      sub: 'also includes the basal ganglia,\nhippocampus, and amygdala,\nwhich lie off the midline',
    })),
    hover('cerebrum', leaderLabel(f, { text: 'Corpus callosum', x: xr, y: 206, anchor: [566, 201.7], side: 'right' })),
    hover('cerebellum', leaderLabel(f, { text: 'Cerebellum', x: xr, y: 376, anchor: [668, 371.4], side: 'right', style: type.part })),
  ];

  const key = f.g(
    { transform: `translate(${xr} 556)` },
    f.path('M0 0H34M6 -3.5L0 0L6 3.5', { fill: 'none', stroke: '@ink3', 'stroke-width': 1.1, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }),
    f.path('M60 0H94M88 -3.5L94 0L88 3.5', { fill: 'none', stroke: '@ink3', 'stroke-width': 1.1, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }),
    f.text(17, -10, 'Front', { ...type.axis, fill: '@ink3', anchor: 'middle' }),
    f.text(77, -10, 'Back', { ...type.axis, fill: '@ink3', anchor: 'middle' }),
  );

  return f.svg(
    {
      width: W,
      height: H,
      title: 'The seven major parts of the central nervous system',
      desc: 'Section along the midline of the human brain and upper spinal cord, front to the left. The cerebrum forms the large dome, with the corpus callosum arching through its center. Below it sit the thalamus and hypothalamus, which form the diencephalon. The brain stem — midbrain, pons, and medulla oblongata — descends from the diencephalon and continues as the spinal cord. The cerebellum lies behind the brain stem, under the back of the cerebrum.',
    },
    drawSagittal(f),
    labels,
    key,
  );
}
