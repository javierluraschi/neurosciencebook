// Figure: the resolution of methods for measuring brain activity (approximate ranges).
// Log-log: temporal scale (x) against spatial scale (y). Color = invasive or not.

import { roundRect } from './lib/geom.mjs';
import { type } from './lib/annotate.mjs';

const METHODS = [
  { name: 'Single electrodes', t: [1e-4, 3e3], s: [1e-6, 1e-4], invasive: true, lx: 2.2e-4, ly: 8e-6 },
  { name: 'Electrode arrays', t: [1e-4, 3e3], s: [1e-4, 4e-3], invasive: true, lx: 2.2e-4, ly: 3.2e-4 },
  { name: 'Calcium imaging', t: [3e-2, 1e5], s: [1.5e-6, 1e-3], invasive: true, lx: 8e4, ly: 1.4e-5, anchor: 'end' },
  { name: 'EEG and MEG', t: [1e-3, 3e3], s: [1e-2, 1.2e-1], invasive: false, lx: 3e-3, ly: 4e-2 },
  { name: 'fMRI', t: [1, 1e4], s: [1e-3, 1.2e-1], invasive: false, lx: 3, ly: 5.5e-3 },
  { name: 'PET', t: [60, 1e4], s: [5e-3, 1.2e-1], invasive: false, lx: 3e2, ly: 1.2e-2 },
];

export default function render(f) {
  const W = 680;
  const H = 440;
  const P = { x: 110, y: 40, w: 530, h: 320 };
  const tx = (t) => P.x + ((Math.log10(t) + 4) / 9) * P.w; // 1e-4 .. 1e5 s
  const sy = (s) => P.y + P.h - ((Math.log10(s) + 6) / 5.2) * P.h; // 1e-6 .. ~1.6e-1 m

  const xt = [
    [1e-3, '1 ms'],
    [1, '1 s'],
    [60, '1 min'],
    [3600, '1 h'],
    [86400, '1 day'],
  ];
  const yt = [
    [1e-6, '1 µm', 'synapse'],
    [1e-5, '10 µm', 'neuron'],
    [1e-3, '1 mm', 'column'],
    [1e-2, '1 cm', 'map, area'],
    [1e-1, '10 cm', 'brain'],
  ];
  const grid = [
    xt.map(([t, l]) => [
      f.line(tx(t), P.y, tx(t), P.y + P.h, { stroke: '@rule', 'stroke-width': 1 }),
      f.text(tx(t), P.y + P.h + 16, l, { ...type.axis, size: 10.5, anchor: 'middle', fill: '@ink3' }),
    ]),
    yt.map(([s, l, note]) => [
      f.line(P.x, sy(s), P.x + P.w, sy(s), { stroke: '@rule', 'stroke-width': 1 }),
      f.text(P.x - 10, sy(s) - 1, l, { ...type.axis, size: 10.5, anchor: 'end', fill: '@ink3' }),
      f.text(P.x - 10, sy(s) + 12, note, { ...type.note, size: 9.5, anchor: 'end', fill: '@ink3' }),
    ]),
    f.text(P.x + P.w / 2, P.y + P.h + 36, 'time scale', { ...type.axis, size: 11, anchor: 'middle', fill: '@ink2', weight: 600 }),
    f.text(20, P.y + P.h / 2, 'spatial scale', { ...type.axis, size: 11, anchor: 'middle', fill: '@ink2', weight: 600, transform: `rotate(-90 20 ${P.y + P.h / 2})` }),
  ];

  const rects = METHODS.map((m) => {
    const x0 = tx(m.t[0]);
    const x1 = tx(m.t[1]);
    const y0 = sy(m.s[1]);
    const y1 = sy(m.s[0]);
    const hue = m.invasive ? 'blue' : 'orange';
    return [
      f.path(roundRect(x0, y0, x1 - x0, y1 - y0, 6), { fill: `@${hue}.soft`, stroke: `@${hue}.deep`, 'stroke-width': 1.2, opacity: 0.72 }),
      f.text(tx(m.lx), sy(m.ly), m.name, { size: 12, weight: 650, halo: true, anchor: m.anchor || 'start' }),
    ];
  });

  const key = [
    f.rect(P.x, 14, 14, 10, { rx: 3, fill: '@blue.soft', stroke: '@blue.deep', 'stroke-width': 1 }),
    f.text(P.x + 20, 23, 'invasive (mostly in animals)', { size: 11.5, weight: 500, fill: '@ink2' }),
    f.rect(P.x + 210, 14, 14, 10, { rx: 3, fill: '@orange.soft', stroke: '@orange.deep', 'stroke-width': 1 }),
    f.text(P.x + 230, 23, 'noninvasive (in humans)', { size: 11.5, weight: 500, fill: '@ink2' }),
  ];

  return f.svg(
    {
      width: W,
      height: H,
      title: 'The resolution of methods for measuring brain activity',
      desc: 'A chart with time scale on the horizontal axis, from a millisecond to a day, and spatial scale on the vertical axis, from a micrometer to the whole brain, both logarithmic. Invasive methods used mostly in animals — single electrodes, electrode arrays, and calcium imaging — cover small spatial scales, from synapses to millimeters, and fast time scales. Noninvasive methods used in humans — EEG and MEG, fMRI, and PET — cover millimeters to the whole brain; EEG and MEG are fast but spatially coarse, while fMRI and PET resolve millimeters but only over seconds to minutes.',
    },
    key,
    grid,
    rects,
  );
}
