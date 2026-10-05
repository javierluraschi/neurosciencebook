// Figure: the four lobes of the left hemisphere and landmark areas (lateral view).
//
// Lobe colors: frontal blue, parietal yellow, temporal green, occipital magenta.
// This set passes the all-pairs check in both themes (worst CVD ΔE 6.9 in dark,
// in the floor band, so every lobe is also labeled directly).

import { lateralDrawing, lateralBelow } from './lib/brain.mjs';
import { leaderLabel, type } from './lib/annotate.mjs';

export function drawLateral(f, { colors = true, areas = true } = {}) {
  const L = lateralDrawing();
  const hue = colors
    ? { frontal: 'blue', parietal: 'yellow', temporal: 'green', occipital: 'magenta' }
    : { frontal: null, parietal: null, temporal: null, occipital: null };
  const tint = (lobe) => (hue[lobe] ? `@${hue[lobe]}.tint` : '@tissue');
  const soft = (lobe) => (hue[lobe] ? `@${hue[lobe]}.soft` : '@tissue2');
  const deep = (lobe) => (hue[lobe] ? `@${hue[lobe]}.deep` : '@outline');
  const line = (d, stroke, w = 1.2, extra = {}) =>
    f.path(d, { fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...extra });
  const part = (key, ...children) => f.g({ class: 'hl', 'data-key': key, 'data-hover': key }, ...children);

  return [
    // below the hemisphere
    f.g(
      { class: 'hl', 'data-key': 'below' },
      f.path(lateralBelow.stem, { fill: '@tissue2', stroke: '@outline', 'stroke-width': 1 }),
      f.path(lateralBelow.cerebellum, { fill: '@tissue', stroke: '@outline', 'stroke-width': 1 }),
      lateralBelow.folia.map((d) => line(d, '@tissue3', 1.2)),
    ),
    // lobes
    ['frontal', 'parietal', 'temporal', 'occipital'].map((lobe) =>
      part(lobe, f.path(L.lobes[lobe], { fill: tint(lobe), stroke: 'none' })),
    ),
    areas
      ? [
          part('motor', f.path(L.motor, { fill: soft('frontal') })),
          part('sensory', f.path(L.sensory, { fill: soft('parietal') })),
          part('visual', f.path(L.visual, { fill: soft('occipital') })),
          part(
            'auditory',
            f.path('M482 262 C 494 252 520 244 540 240 C 548 246 540 256 526 260 C 510 265 494 268 482 262 Z', {
              fill: soft('temporal'),
              stroke: deep('temporal'),
              'stroke-width': 1,
              'stroke-dasharray': '3 2.5',
            }),
          ),
        ]
      : [],
    // sulci and lobe boundaries
    f.g({ opacity: 0.75 }, L.sulci.map((d) => line(d, '@outline', 1.15))),
    line(L.central, '@ink2', 1.8),
    line(L.fissure, '@ink2', 1.8),
    f.path(L.outline, { fill: 'none', stroke: '@outline', 'stroke-width': 1.25, 'stroke-linejoin': 'round' }),
  ];
}

export default function render(f) {
  const W = 960;
  const H = 560;
  const dy = 64; // vertical offset of the brain
  const at = (x, y) => [x, y + dy];
  const hover = (key, ...children) => f.g({ 'data-hover': key, class: 'hover-target' }, ...children);

  const lobeName = (key, x, y, text) =>
    hover(key, f.text(x, y + dy, text, { size: 15, weight: 650, anchor: 'middle', fill: '@ink', halo: true, haloWidth: 4 }));

  const labels = [
    lobeName('frontal', 336, 150, 'Frontal lobe'),
    lobeName('parietal', 612, 112, 'Parietal lobe'),
    lobeName('temporal', 560, 322, 'Temporal lobe'),
    // top
    hover('central', leaderLabel(f, { text: 'Central sulcus', x: 516, y: 28, anchor: at(511, 70), side: 'above' })),
    // left
    hover('motor', leaderLabel(f, { text: 'Primary motor cortex', x: 96, y: 124, anchor: at(446, 120 - 64 + 64 - 4), sub: 'precentral gyrus' })),
    hover('fissure', leaderLabel(f, { text: 'Lateral fissure', x: 96, y: 352, anchor: at(372, 280) })),
    hover('auditory', leaderLabel(f, { text: 'Primary auditory cortex', x: 96, y: 402, anchor: at(500, 258), sub: 'mostly hidden inside the fissure' })),
    hover('below', leaderLabel(f, { text: 'Brain stem', x: 96, y: 512, anchor: at(508, 446) })),
    // right
    hover('sensory', leaderLabel(f, { text: 'Primary somatosensory cortex', x: 790, y: 214, anchor: at(520, 145.6), side: 'right', sub: 'postcentral gyrus' })),
    hover('occipital', leaderLabel(f, { text: 'Occipital lobe', x: 790, y: 286, anchor: at(684, 216), side: 'right', style: { size: 15, weight: 650 } })),
    hover('visual', leaderLabel(f, { text: 'Primary visual cortex', x: 790, y: 330, anchor: at(707, 256), side: 'right', sub: 'mostly on the inner surface' })),
    hover('below', leaderLabel(f, { text: 'Cerebellum', x: 790, y: 424, anchor: at(686, 356), side: 'right' })),
  ];

  const key = f.g(
    { transform: `translate(790 ${H - 22})` },
    f.path('M0 0H34M6 -3.5L0 0L6 3.5', { fill: 'none', stroke: '@ink3', 'stroke-width': 1.1, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }),
    f.path('M60 0H94M88 -3.5L94 0L88 3.5', { fill: 'none', stroke: '@ink3', 'stroke-width': 1.1, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }),
    f.text(17, -10, 'Front', { ...type.axis, fill: '@ink3', anchor: 'middle' }),
    f.text(77, -10, 'Back', { ...type.axis, fill: '@ink3', anchor: 'middle' }),
  );

  return f.svg(
    {
      width: W,
      height: H,
      title: 'The four lobes of the cerebral cortex',
      desc: 'Side view of the left cerebral hemisphere, front to the left. The central sulcus separates the frontal lobe in front from the parietal lobe behind; the lateral fissure separates the temporal lobe below. The occipital lobe forms the back. The primary motor cortex is the strip just in front of the central sulcus, and the primary somatosensory cortex the strip just behind it. The primary visual cortex is at the back of the occipital lobe, and the primary auditory cortex lies mostly hidden inside the lateral fissure. The cerebellum and brain stem are visible beneath the hemisphere.',
    },
    f.g({ transform: `translate(0 ${dy})` }, drawLateral(f)),
    labels,
    key,
  );
}
