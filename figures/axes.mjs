// Figure: neuroanatomical axes and planes.
// Left: the brain in neutral tones with the bent long axis of the CNS and the
// local axis frames of the forebrain and brain stem. Right: the three section
// planes on isometric cubes.

import { drawSagittal } from './cns.mjs';
import { type } from './lib/annotate.mjs';
import { arrowHead, smooth } from './lib/geom.mjs';

export default function render(f) {
  const W = 680;
  const H = 360;
  const k = 0.56;
  const tx = 8 - 250 * k;
  const ty = 18 - 38 * k;
  const P = (x, y) => [tx + x * k, ty + y * k]; // sagittal -> figure coordinates

  const arrow = (from, to, color = '@ink') => {
    const d = [to[0] - from[0], to[1] - from[1]];
    return [
      f.path(`M${from[0]} ${from[1]}L${to[0]} ${to[1]}`, { stroke: '@halo', 'stroke-width': 4.5, 'stroke-linecap': 'round' }),
      f.path(`M${from[0]} ${from[1]}L${to[0]} ${to[1]}`, { stroke: color, 'stroke-width': 1.6, 'stroke-linecap': 'round' }),
      f.polygon(arrowHead(to, d, 8, 0.75), { fill: color }),
    ];
  };
  const cross = (c, axes) => {
    const out = [];
    for (const { dir, len, label, anchor = 'middle', dx = 0, dy = 0 } of axes) {
      const end = [c[0] + dir[0] * len, c[1] + dir[1] * len];
      out.push(arrow(c, end));
      const lx = end[0] + dir[0] * 9 + dx;
      const ly = end[1] + dir[1] * 9 + dy + (dir[1] === 0 ? 4 : dir[1] > 0 ? 10 : -2);
      out.push(f.text(lx, ly, label, { ...type.axis, weight: 600, fill: '@ink', anchor, halo: true }));
    }
    out.push(f.circle(c[0], c[1], 3, { fill: '@ink' }));
    return out;
  };

  // The long axis of the CNS, bending between forebrain and brain stem.
  const neuraxis = smooth([P(286, 186), P(400, 196), P(470, 214), P(496, 262), P(500, 340), P(504, 440), P(508, 560)]);

  const fore = P(400, 197);
  const stem = P(502, 394);
  const left = f.g(
    {},
    f.g({ transform: `translate(${tx} ${ty}) scale(${k})` }, drawSagittal(f, { colors: false })),
    f.path(neuraxis, { fill: 'none', stroke: '@halo', 'stroke-width': 5, 'stroke-linecap': 'round' }),
    f.path(neuraxis, { fill: 'none', stroke: '@accentMark', 'stroke-width': 2.2, 'stroke-dasharray': '1 5.5', 'stroke-linecap': 'round' }),
    f.text(P(470, 548)[0] - 8, P(470, 548)[1], 'Long axis', { ...type.axis, fill: '@accent', weight: 600, anchor: 'end', halo: true }),
    f.text(P(470, 548)[0] - 8, P(470, 548)[1] + 13, 'of the CNS', { ...type.axis, fill: '@accent', weight: 600, anchor: 'end', halo: true }),
    cross(fore, [
      { dir: [-1, 0], len: 40, label: 'Rostral', anchor: 'end' },
      { dir: [1, 0], len: 40, label: 'Caudal', anchor: 'start' },
      { dir: [0, -1], len: 30, label: 'Dorsal' },
      { dir: [0, 1], len: 30, label: 'Ventral' },
    ]),
    cross(stem, [
      { dir: [0, -1], len: 30, label: 'Rostral', anchor: 'start', dx: 6, dy: 10 },
      { dir: [0, 1], len: 30, label: 'Caudal', anchor: 'start', dx: 6, dy: -10 },
      { dir: [-1, 0], len: 30, label: 'Ventral', anchor: 'end' },
      { dir: [1, 0], len: 30, label: 'Dorsal', anchor: 'start' },
    ]),
  );

  // Isometric cubes with one plane each.
  const cube = (cx, cy, s, plane, name, note) => {
    const ex = [0.866 * s, 0.5 * s]; // left-right
    const ey = [-0.866 * s, 0.5 * s]; // back -> front (toward the viewer's lower left)
    const ez = [0, -s]; // up
    const at = (x, y, z) => [cx + ex[0] * x + ey[0] * y + ez[0] * z, cy + ex[1] * x + ey[1] * y + ez[1] * z];
    const poly = (pts, a) => f.polygon(pts, a);
    const edges = [
      [at(0, 0, 0), at(1, 0, 0)], [at(0, 0, 0), at(0, 1, 0)], [at(0, 0, 0), at(0, 0, 1)],
      [at(1, 0, 0), at(1, 1, 0)], [at(1, 0, 0), at(1, 0, 1)], [at(0, 1, 0), at(1, 1, 0)],
      [at(0, 1, 0), at(0, 1, 1)], [at(0, 0, 1), at(1, 0, 1)], [at(0, 0, 1), at(0, 1, 1)],
      [at(1, 1, 0), at(1, 1, 1)], [at(1, 0, 1), at(1, 1, 1)], [at(0, 1, 1), at(1, 1, 1)],
    ];
    const hidden = (e) => e.some((p) => p[0] === at(0, 0, 0)[0] && p[1] === at(0, 0, 0)[1]);
    let planePts;
    if (plane === 'sagittal') planePts = [at(0.5, 0, 0), at(0.5, 1, 0), at(0.5, 1, 1), at(0.5, 0, 1)];
    if (plane === 'coronal') planePts = [at(0, 0.5, 0), at(1, 0.5, 0), at(1, 0.5, 1), at(0, 0.5, 1)];
    if (plane === 'horizontal') planePts = [at(0, 0, 0.5), at(1, 0, 0.5), at(1, 1, 0.5), at(0, 1, 0.5)];
    const front = [at(0, 1, 0), at(0, 1.6, 0)];
    return f.g(
      {},
      edges.filter(hidden).map(([a, b]) => f.line(a[0], a[1], b[0], b[1], { stroke: '@rule2', 'stroke-width': 1, 'stroke-dasharray': '3 3' })),
      poly(planePts, { fill: '@blue.soft', stroke: '@blue.deep', 'stroke-width': 1.3, 'stroke-linejoin': 'round', opacity: 0.95 }),
      edges.filter((e) => !hidden(e)).map(([a, b]) => f.line(a[0], a[1], b[0], b[1], { stroke: '@outline', 'stroke-width': 1.2, 'stroke-linecap': 'round' })),
      arrow(front[0], front[1], '@ink3'),
      f.text(front[1][0] - 3, front[1][1] + 3.5, 'front', { ...type.axis, size: 10, fill: '@ink3', anchor: 'end', halo: true }),
      f.text(cx, cy + s * 2.05, name, { ...type.part, size: 13, anchor: 'middle' }),
      f.text(cx, cy + s * 2.05 + 16, note, { ...type.note, fill: '@ink2', anchor: 'middle' }),
    );
  };

  const s = 40;
  const cy = 158;
  return f.svg(
    {
      width: W,
      height: H,
      title: 'Axes and planes of the central nervous system',
      desc: 'Left: a midline view of the brain with the long axis of the central nervous system drawn as a dotted curve that runs horizontally through the forebrain and bends down through the brain stem into the spinal cord. In the forebrain, rostral points to the front, caudal to the back, dorsal up, and ventral down. In the brain stem, rostral points up, caudal down, ventral to the front, and dorsal to the back. Right: three cubes showing the sagittal plane, which divides left from right; the coronal plane, which divides front from back; and the horizontal plane, which divides top from bottom.',
    },
    left,
    f.text(392, 86, 'PLANES OF SECTION', { ...type.group, fill: '@ink3' }),
    cube(440, cy, s, 'sagittal', 'Sagittal', 'left | right'),
    cube(540, cy, s, 'coronal', 'Coronal', 'front | back'),
    cube(640, cy, s, 'horizontal', 'Horizontal', 'top | bottom'),
  );
}
