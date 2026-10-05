// Cover art: a pyramidal neuron in ink, with an action potential traveling down
// its axon (animated on the web via the .spike class; static elsewhere).

import { tree, rng, myelin, taper, smooth } from './lib/neuron.mjs';

export default function render(f) {
  const W = 600;
  const H = 650;
  const r = rng(2024);
  const ink = '@ink';
  const fill = (d, c = ink) => f.path(d, { fill: c });

  const soma = [300, 300];
  // apical dendrite and its tuft
  const apical = [[300, 290], [304, 230], [296, 170], [302, 118], [298, 84]];
  const parts = [
    fill(taper(apical, 9, 3)),
    tree(r, [298, 88], 238, 38, 3.4, 4, { spread: 26 }).map((d) => fill(d)),
    tree(r, [298, 88], 302, 38, 3.4, 4, { spread: 26 }).map((d) => fill(d)),
    tree(r, [298, 92], 270, 30, 3, 3, { spread: 30 }).map((d) => fill(d)),
    // oblique branches along the apical shaft
    tree(r, [302, 230], 320, 34, 2.8, 3, { spread: 26 }).map((d) => fill(d)),
    tree(r, [298, 200], 215, 34, 2.8, 3, { spread: 26 }).map((d) => fill(d)),
    tree(r, [300, 160], 330, 30, 2.4, 3, { spread: 26 }).map((d) => fill(d)),
    tree(r, [298, 130], 205, 28, 2.4, 3, { spread: 26 }).map((d) => fill(d)),
    // basal dendrites
    tree(r, [286, 318], 160, 44, 5, 4, { spread: 24 }).map((d) => fill(d)),
    tree(r, [314, 318], 20, 44, 5, 4, { spread: 24 }).map((d) => fill(d)),
    tree(r, [292, 326], 118, 40, 4.4, 4, { spread: 24 }).map((d) => fill(d)),
    tree(r, [308, 326], 62, 40, 4.4, 4, { spread: 24 }).map((d) => fill(d)),
    tree(r, [284, 306], 196, 36, 4, 3, { spread: 26 }).map((d) => fill(d)),
    tree(r, [316, 306], 344, 36, 4, 3, { spread: 26 }).map((d) => fill(d)),
  ];
  const somaShape = smooth([[300, 270], [322, 312], [312, 330], [288, 330], [278, 312]], { closed: true });

  // axon: down, with myelin and a few collaterals, ending in terminals
  const axonPath = [[300, 330], [301, 380], [297, 440], [303, 500], [299, 560], [300, 600]];
  const sheath = myelin(axonPath, { start: 0.1, end: 0.92, segment: 40, gap: 9, width: 11 });
  const axon = [
    fill(taper(axonPath, 4.4, 3.6), '@ink2'),
    fill(taper([[299, 410], [322, 420], [346, 446], [358, 478]], 2, 1.2), '@ink2'),
    fill(taper([[301, 480], [278, 494], [256, 522]], 2, 1.2), '@ink2'),
    tree(r, [300, 600], 90, 18, 2.6, 2, { spread: 32 }).map((d) => fill(d, '@ink2')),
    sheath.segments.map((d) => f.path(d, { fill: '@yellow.soft', stroke: '@yellow.deep', 'stroke-width': 0.8 })),
  ];

  // the traveling action potential: a bright dash along the axon
  const spikePath = smooth(axonPath);
  const spike = [
    f.path(spikePath, { class: 'spike-glow', fill: 'none', stroke: '@accentMark', 'stroke-width': 12, 'stroke-linecap': 'round', opacity: 0.25, 'stroke-dasharray': '26 600', 'stroke-dashoffset': '-90' }),
    f.path(spikePath, { class: 'spike', fill: 'none', stroke: '@accentMark', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-dasharray': '26 600', 'stroke-dashoffset': '-90' }),
  ];

  return f.svg(
    { width: W, height: H, title: 'A pyramidal neuron', desc: 'Cover illustration: a pyramidal neuron drawn in ink, with a branching apical dendrite above, basal dendrites around its cell body, and a myelinated axon below, along which a bright pulse — an action potential — travels.', cls: 'cover-art' },
    parts,
    axon,
    fill(somaShape),
    f.circle(300, 306, 7, { fill: '@surface', opacity: 0.9 }),
    spike,
  );
}
