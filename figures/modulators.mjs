// Figure: four modulatory systems as small multiples. Each panel repeats the
// midsagittal brain in neutral tones and draws one system's diffuse projections.

import { drawSagittal } from './cns.mjs';
import { type } from './lib/annotate.mjs';
import { smooth, sampleSpline, arrowHead } from './lib/geom.mjs';

const SYSTEMS = [
  {
    name: 'Dopamine',
    origin: ['substantia nigra and', 'ventral tegmental area', '(midbrain)'],
    role: ['movement, motivation,', 'learning from reward'],
    hue: 'orange',
    nucleus: [472, 290],
    targets: [
      [[472, 290], [440, 262], [414, 236], [398, 214]],
      [[472, 290], [430, 270], [370, 240], [320, 206]],
      [[472, 290], [420, 262], [356, 200], [318, 150]],
      [[472, 290], [430, 250], [400, 170], [380, 112]],
      [[472, 290], [436, 276], [380, 266], [316, 262]],
    ],
  },
  {
    name: 'Norepinephrine',
    origin: ['locus coeruleus', '(pons)'],
    role: ['arousal, vigilance,', 'response to novelty'],
    hue: 'blue',
    nucleus: [518, 334],
    targets: [
      [[518, 334], [530, 260], [520, 160], [500, 70]],
      [[518, 334], [560, 270], [630, 200], [684, 160]],
      [[518, 334], [500, 250], [420, 150], [330, 110]],
      [[518, 334], [480, 270], [380, 230], [290, 220]],
      [[518, 334], [580, 330], [640, 350], [684, 372]],
      [[518, 334], [520, 420], [512, 540]],
      [[518, 334], [580, 260], [650, 250], [706, 228]],
    ],
  },
  {
    name: 'Serotonin',
    origin: ['raphe nuclei', '(brain stem)'],
    role: ['mood, sleep,', 'impulse control'],
    hue: 'violet',
    nucleus: [490, 366],
    targets: [
      [[490, 366], [486, 280], [470, 180], [452, 80]],
      [[490, 366], [520, 290], [600, 220], [660, 180]],
      [[490, 366], [450, 300], [370, 250], [298, 214]],
      [[490, 366], [440, 320], [360, 300], [300, 276]],
      [[490, 366], [560, 380], [630, 400], [670, 410]],
      [[490, 366], [500, 450], [506, 540]],
    ],
  },
  {
    name: 'Acetylcholine',
    origin: ['basal forebrain'],
    role: ['attention, arousal,', 'learning'],
    hue: 'green',
    nucleus: [384, 262],
    targets: [
      [[384, 262], [356, 200], [372, 120], [410, 70]],
      [[384, 262], [430, 224], [520, 196], [600, 160]],
      [[384, 262], [430, 250], [520, 240], [600, 236]],
      [[384, 262], [330, 236], [284, 200]],
      [[384, 262], [400, 200], [470, 130], [540, 92]],
    ],
  },
];

export default function render(f) {
  const W = 960;
  const H = 640;
  const k = 0.5;
  const pw = 480;
  const ph = 320;

  const panel = (s, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const ox = col * pw;
    const oy = row * ph;
    const tx = ox + 30 - 230 * k;
    const ty = oy + 26 - 30 * k;
    const fibers = s.targets.map((pts) => {
      const d = smooth(pts);
      const sm = sampleSpline(pts, 1);
      const end = sm[sm.length - 1];
      const prev = sm[sm.length - 6];
      return [
        f.path(d, { fill: 'none', stroke: '@halo', 'stroke-width': 5.5, 'stroke-linecap': 'round', opacity: 0.85 }),
        f.path(d, { fill: 'none', stroke: `@${s.hue}`, 'stroke-width': 2.6, 'stroke-linecap': 'round' }),
        f.polygon(arrowHead(end, [end[0] - prev[0], end[1] - prev[1]], 10, 0.8), { fill: `@${s.hue}` }),
      ];
    });
    return f.g(
      {},
      f.g(
        { transform: `translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${k})` },
        drawSagittal(f, { colors: false }),
        fibers,
        f.circle(s.nucleus[0], s.nucleus[1], 11, { fill: `@${s.hue}`, stroke: '@halo', 'stroke-width': 3 }),
      ),
      f.circle(ox + 314, oy + 34, 6, { fill: `@${s.hue}` }),
      f.text(ox + 326, oy + 39, s.name, { ...type.part, size: 14 }),
      f.text(ox + 314, oy + 62, 'from', { ...type.note, size: 11, fill: '@ink3' }),
      s.origin.map((t, j) => f.text(ox + 314, oy + 78 + j * 15, t, { ...type.note, size: 11.5, fill: '@ink2', weight: 500 })),
      f.text(ox + 314, oy + 136, 'involved in', { ...type.note, size: 11, fill: '@ink3' }),
      s.role.map((t, j) => f.text(ox + 314, oy + 152 + j * 15, t, { ...type.note, size: 11.5, fill: '@ink2', weight: 500 })),
    );
  };

  return f.svg(
    {
      width: W,
      height: H,
      title: 'Four modulatory systems',
      desc: 'Four small panels, each a midline view of the brain in gray with one broadcast system in color. Dopamine: neurons in the substantia nigra and ventral tegmental area of the midbrain project forward to the striatum and frontal cortex. Norepinephrine: neurons in the locus coeruleus, in the pons, project to almost the entire brain, cerebellum, and spinal cord. Serotonin: neurons in the raphe nuclei of the brain stem also project widely, up to the cortex and down the spinal cord. Acetylcholine: neurons in the basal forebrain project to the cortex and hippocampus.',
    },
    SYSTEMS.map(panel),
    f.line(pw, 16, pw, H - 16, { stroke: '@rule', 'stroke-width': 1 }),
    f.line(16, ph, W - 16, ph, { stroke: '@rule', 'stroke-width': 1 }),
  );
}
