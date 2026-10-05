// Figure: two pathways drawn as a metro map — touch in, movement out.
// Rows are levels of the nervous system (colored like the CNS figure); stations
// are synaptic relays; the dashed line is the midline.

import { type } from './lib/annotate.mjs';

export default function render(f) {
  const W = 960;
  const H = 540;
  const bands = [
    { name: 'Cerebral cortex', y0: 44, y1: 106, chip: '@blue' },
    { name: 'Thalamus', y0: 106, y1: 164, chip: '@yellow' },
    { name: 'Midbrain', y0: 164, y1: 214, chip: '@magenta' },
    { name: 'Pons', y0: 214, y1: 264, chip: '@magenta' },
    { name: 'Medulla', y0: 264, y1: 360, chip: '@magenta' },
    { name: 'Spinal cord', y0: 360, y1: 440, chip: '@violet' },
    { name: 'Body', y0: 440, y1: 500, chip: '@red' },
  ];
  const bandEls = bands.map((b, i) => [
    i % 2 === 0 ? f.rect(0, b.y0, W, b.y1 - b.y0, { fill: '@tissue', opacity: 0.45 }) : '',
    f.rect(12, (b.y0 + b.y1) / 2 - 5.5, 11, 11, { rx: 3, fill: b.chip }),
    f.text(30, (b.y0 + b.y1) / 2 + 4, b.name, { size: 12, weight: 600, fill: '@ink2' }),
  ]);

  const metro = (pts, color) => {
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join('');
    return [
      f.path(d, { fill: 'none', stroke: '@surface', 'stroke-width': 10, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }),
      f.path(d, { fill: 'none', stroke: color, 'stroke-width': 5.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }),
    ];
  };
  const station = (x, y, color) => [f.circle(x, y, 7.5, { fill: '@surface', stroke: color, 'stroke-width': 3 })];
  const tick = (x, y, color, dir = 1) => f.line(x, y, x + 9 * dir, y, { stroke: color, 'stroke-width': 3, 'stroke-linecap': 'round' });
  const label = (x, y, text, { anchor = 'start', note, weight = 600 } = {}) => [
    f.text(x, y + 4, text, { size: 12, weight, anchor, halo: true }),
    note ? f.text(x, y + 19, note, { ...type.note, size: 11, anchor, fill: '@ink2', halo: true }) : '',
  ];
  const along = (x, y, text, anchor = 'start') => f.text(x, y, text, { ...type.note, size: 11, italic: true, anchor, fill: '@ink3', halo: true });
  const midline = (x) => [
    f.line(x, 40, x, 504, { stroke: '@ink3', 'stroke-width': 1, 'stroke-dasharray': '4 4' }),
    f.text(x, 518, 'midline', { ...type.note, size: 10.5, anchor: 'middle', fill: '@ink3' }),
  ];
  const sides = (x0, x1, mx) => [
    f.text((x0 + mx) / 2, 532, 'left side', { ...type.note, size: 10.5, anchor: 'middle', fill: '@ink3' }),
    f.text((mx + x1) / 2, 532, 'right side', { ...type.note, size: 10.5, anchor: 'middle', fill: '@ink3' }),
  ];

  // Touch in (aqua) -----------------------------------------------------------------------------
  const tc = '@aqua';
  const L1 = 214;
  const R1 = 486;
  const M1 = 350;
  const touch = [
    midline(M1),
    sides(150, 540, M1),
    metro([[R1, 470], [R1, 318], [R1 - 20, 298], [L1 + 20, 298], [L1, 278], [L1, 72]], tc),
    station(L1, 72, tc),
    station(L1, 134, tc),
    station(R1, 318, tc),
    station(R1, 470, tc),
    tick(R1, 404, tc, -1),
    label(L1 + 16, 72, 'Primary somatosensory', { note: 'cortex (postcentral gyrus)' }),
    label(L1 + 16, 134, 'Thalamus', { note: 'ventral posterior nucleus' }),
    label(R1 - 16, 318, 'Dorsal column nuclei', { anchor: 'end', note: 'first synapse in the brain' }),
    label(R1 - 16, 404, 'Dorsal root ganglion', { anchor: 'end', note: 'cell body, no synapse', weight: 500 }),
    label(R1 - 16, 470, 'Skin of the right hand', { anchor: 'end', note: 'touch receptor' }),
    along(L1 - 10, 236, 'medial lemniscus', 'end'),
    along(R1 + 12, 380, 'dorsal column', 'start'),
    along(M1, 290, 'crosses the midline', 'middle'),
    f.text(L1 - 2, 30, 'TOUCH IN', { ...type.group, size: 11, anchor: 'start', fill: '@ink' }),
    f.rect(L1 - 26, 21, 18, 6, { rx: 3, fill: tc }),
  ];

  // Movement out (orange) --------------------------------------------------------------------------
  const mc = '@orange';
  const L2 = 610;
  const R2 = 886;
  const M2 = 748;
  const motor = [
    midline(M2),
    sides(560, 940, M2),
    metro([[L2, 72], [L2, 334], [L2 + 20, 354], [R2 - 20, 354], [R2, 374], [R2, 470]], mc),
    station(L2, 72, mc),
    tick(L2, 136, mc, 1),
    tick(L2, 190, mc, 1),
    tick(L2, 240, mc, 1),
    tick(L2, 302, mc, 1),
    station(R2, 412, mc),
    station(R2, 470, mc),
    label(L2 + 16, 72, 'Primary motor cortex', { note: 'precentral gyrus, layer V' }),
    label(L2 + 16, 136, 'Internal capsule', { weight: 500 }),
    label(L2 + 16, 190, 'Cerebral peduncle', { weight: 500 }),
    label(L2 + 16, 240, 'Pons', { weight: 500 }),
    label(L2 + 16, 302, 'Pyramid', { weight: 500 }),
    label(R2 - 16, 412, 'Motor neuron', { anchor: 'end', note: 'ventral horn' }),
    label(R2 - 16, 470, 'Muscle of the right hand', { anchor: 'end' }),
    along(M2, 346, 'pyramidal decussation', 'middle'),
    along(R2 + 12, 396, 'corticospinal', 'start'),
    along(R2 + 12, 410, 'tract', 'start'),
    f.text(L2 - 2, 30, 'MOVEMENT OUT', { ...type.group, size: 11, anchor: 'start', fill: '@ink' }),
    f.rect(L2 - 26, 21, 18, 6, { rx: 3, fill: mc }),
  ];

  const key = [
    f.circle(150 + 8, 30 - 4, 6, { fill: '@surface', stroke: '@ink2', 'stroke-width': 2.4 }),
    f.text(150 + 20, 30, '', {}),
  ];

  return f.svg(
    {
      width: W,
      height: H,
      title: 'Touch in, movement out',
      desc: 'Two pathways drawn like metro lines across levels of the nervous system, from the body at the bottom to the cerebral cortex at the top, with the midline dashed. Touch: from the skin of the right hand, a sensory neuron with its cell body in a dorsal root ganglion ascends on the right side in the dorsal column to the dorsal column nuclei in the medulla, its first synapse. The next neurons cross the midline and ascend on the left side in the medial lemniscus to the thalamus, which relays to the left primary somatosensory cortex. Movement: from the left primary motor cortex, axons descend through the internal capsule, cerebral peduncle, pons, and medullary pyramid, cross the midline at the pyramidal decussation, and continue down the right side of the spinal cord to motor neurons that command the muscles of the right hand.',
    },
    bandEls,
    touch,
    motor,
  );
}
