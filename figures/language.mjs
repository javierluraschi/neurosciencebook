// Figure: the classic (Wernicke–Geschwind) model of language processing,
// drawn on the lateral view of the left hemisphere.

import { drawLateral } from './lobes.mjs';
import { leaderLabel, type } from './lib/annotate.mjs';
import { arrowHead, smooth, sampleSpline, cubicTangent } from './lib/geom.mjs';

export default function render(f) {
  const W = 960;
  const H = 548;
  const dy = 40;
  const at = (x, y) => [x, y + dy];

  // Areas (lateral-view coordinates), each a soft blob.
  const blob = (cx, cy, rx, ry, rot = 0) => {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const wobble = 1 + 0.06 * Math.sin(3 * a + rot);
      const x = rx * Math.cos(a) * wobble;
      const y = ry * Math.sin(a) * wobble;
      const r = (rot * Math.PI) / 180;
      pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
    }
    return smooth(pts, { closed: true });
  };
  const area = (key, d, hue, dashed = false) =>
    f.g(
      { class: 'hl', 'data-key': key, 'data-hover': key },
      f.path(d, { fill: `@${hue}.soft`, stroke: `@${hue}.deep`, 'stroke-width': 1.3, 'stroke-dasharray': dashed ? '3.5 3' : undefined }),
    );

  const areas = [
    area('motor', blob(436, 214, 15, 24, -14), 'violet'),
    area('broca', blob(392, 238, 27, 19, -10), 'orange'),
    area('auditory', blob(506, 258, 24, 8, -16), 'aqua', true),
    area('wernicke', blob(566, 252, 30, 16, -22), 'blue'),
    area('angular', blob(634, 206, 22, 19, 0), 'yellow'),
    area('visual', blob(708, 248, 13, 34, 0), 'magenta'),
  ];

  // Arrows between areas (lateral coordinates).
  const arrow = (pts, { width = 2.2, color = '@ink', dashed = false, head = 9 } = {}) => {
    const d = smooth(pts);
    const s = sampleSpline(pts, 1);
    const end = s[s.length - 1];
    const prev = s[Math.max(0, s.length - 6)];
    return [
      f.path(d, { fill: 'none', stroke: '@halo', 'stroke-width': width + 3.5, 'stroke-linecap': 'round', opacity: 0.9 }),
      f.path(d, { fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-dasharray': dashed ? '5 4' : undefined }),
      f.polygon(arrowHead(end, [end[0] - prev[0], end[1] - prev[1]], head, 0.8), { fill: color }),
    ];
  };

  const flows = f.g(
    {},
    // heard word: auditory cortex -> Wernicke's area
    arrow([[512, 262], [530, 262], [544, 258]], { width: 2 }),
    // written word: visual cortex -> angular gyrus -> Wernicke's area
    arrow([[700, 236], [682, 222], [662, 212]], { width: 2 }),
    arrow([[626, 222], [610, 236], [592, 246]], { width: 2 }),
    // arcuate fasciculus: Wernicke's area -> Broca's area, arching around the end of the fissure
    arrow([[560, 238], [586, 210], [570, 182], [520, 170], [460, 180], [418, 210], [404, 224]], { width: 4.2, color: '@accentMark', head: 12 }),
    // Broca's area -> motor cortex (face and mouth)
    arrow([[412, 228], [424, 220], [430, 214]], { width: 2 }),
  );

  const hover = (key, ...children) => f.g({ 'data-hover': key, class: 'hover-target' }, ...children);
  const step = (x, y, n) => [f.circle(x, y, 9, { fill: '@ink' }), f.text(x, y + 4, String(n), { size: 11, weight: 700, anchor: 'middle', fill: '@surface' })];

  const labels = [
    hover('arcuate', leaderLabel(f, { text: 'Arcuate fasciculus', x: 500, y: 26, anchor: at(510, 171), side: 'above', sub: 'a bundle of axons' })),
    hover('motor', leaderLabel(f, { text: 'Motor cortex', x: 96, y: 168, anchor: at(436, 200), sub: 'face and mouth area' })),
    hover('broca', leaderLabel(f, { text: 'Broca’s area', x: 96, y: 262, anchor: at(384, 244), style: type.part, sub: 'turns words into articulation' })),
    hover('auditory', leaderLabel(f, { text: 'Primary auditory cortex', x: 96, y: 400, anchor: at(500, 262), sub: 'heard words enter here' })),
    hover('wernicke', leaderLabel(f, { text: 'Wernicke’s area', x: 790, y: 330, anchor: at(574, 258), side: 'right', style: type.part, sub: 'recognizes and understands words' })),
    hover('angular', leaderLabel(f, { text: 'Angular gyrus', x: 790, y: 172, anchor: at(640, 198), side: 'right', sub: 'links written and\nspoken forms of words' })),
    hover('visual', leaderLabel(f, { text: 'Primary visual cortex', x: 790, y: 262, anchor: at(712, 248), side: 'right', sub: 'written words enter here' })),
  ];

  return f.svg(
    {
      width: W,
      height: H,
      title: 'The classic model of language processing',
      desc: 'Side view of the left hemisphere. A heard word enters at the primary auditory cortex and is passed to Wernicke’s area, in the back of the temporal lobe. A written word enters at the primary visual cortex and reaches Wernicke’s area through the angular gyrus. From Wernicke’s area, the arcuate fasciculus carries the word forward to Broca’s area, in the frontal lobe, which drives the face and mouth area of the motor cortex to speak it.',
    },
    f.g({ transform: `translate(0 ${dy})` }, drawLateral(f, { colors: false, areas: false }), areas, flows),
    labels,
  );
}
