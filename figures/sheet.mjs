// Figure: the cerebral cortex is a folded sheet. A: one hemisphere's cortex
// unfolded, drawn to scale beside a sheet of printer paper. B: a cross-section
// of the folded sheet, with the white-matter wiring beneath it.

import { leaderLabel, type } from './lib/annotate.mjs';
import { smooth, sampleSpline, arcLengths, arrowHead, add, sub, mul, norm, perp } from './lib/geom.mjs';

export default function render(f) {
  const W = 960;
  const H = 430;
  const title = (x, letter, text, note) => [
    f.text(x, 30, letter, { size: 13, weight: 700 }),
    f.text(x + 18, 30, text, { size: 13, weight: 650 }),
    f.text(x + 18, 46, note, { ...type.note, size: 11, fill: '@ink2' }),
  ];
  const dim = { stroke: '@line', 'stroke-width': 0.9 };

  // ---- A. Unfolded, to scale ---------------------------------------------------------
  // Oblique projection: x to the right, depth up and to the right, z up. 1 cm = 6 px.
  const k = 6;
  const o = [40, 330];
  const dv = [0.6, -0.42];
  const P = (x, d, z = 0) => [o[0] + (x + d * dv[0]) * k, o[1] + (d * dv[1] - z) * k];
  const S = 32; // cm: 32 x 32 cm is about 0.1 m^2
  const Z = 0.3; // 3 mm
  const top = [P(0, 0, Z), P(S, 0, Z), P(S, S, Z), P(0, S, Z)];
  const front = [P(0, 0), P(S, 0), P(S, 0, Z), P(0, 0, Z)];
  const right = [P(S, 0), P(S, S), P(S, S, Z), P(S, 0, Z)];
  const px = (S - 21.6) / 2;
  const pd = (S - 27.9) / 2;
  const paper = [P(px, pd, Z), P(px + 21.6, pd, Z), P(px + 21.6, pd + 27.9, Z), P(px, pd + 27.9, Z)];
  const paperC = P(S / 2, S / 2, Z);
  const face = { stroke: '@outline', 'stroke-linejoin': 'round' };

  // Magnifier on the front-left corner.
  const lens = [92, 166];
  const lr = 44;
  const corner = P(0, 0, Z / 2);
  const toCorner = norm(sub(corner, lens));
  const rim = add(lens, mul(toCorner, lr));
  const m = { x: lens[0] - 14, y: lens[1] - 2, t: 24 }; // magnified corner and thickness
  const mDepth = mul(dv, 70);
  const clipLens = f.id('lens');
  const magnifier = [
    f.line(corner[0], corner[1], rim[0], rim[1], { stroke: '@halo', 'stroke-width': 3 }),
    f.line(corner[0], corner[1], rim[0], rim[1], { stroke: '@ink3', 'stroke-width': 0.9 }),
    f.circle(corner[0], corner[1], 3.4, { fill: '@halo' }),
    f.circle(corner[0], corner[1], 2.2, { fill: '@ink' }),
    f.el('clipPath', { id: clipLens }, f.circle(lens[0], lens[1], lr)),
    f.circle(lens[0], lens[1], lr, { fill: '@surface' }),
    f.g(
      { 'clip-path': `url(#${clipLens})` },
      f.polygon([[m.x, m.y], [m.x + 120, m.y], add([m.x + 120, m.y], mDepth), add([m.x, m.y], mDepth)], { fill: '@tissue2', ...face, 'stroke-width': 1.2 }),
      f.rect(m.x, m.y, 120, m.t, { fill: '@tissue3', ...face, 'stroke-width': 1.2 }),
    ),
    f.circle(lens[0], lens[1], lr, { fill: 'none', stroke: '@outline', 'stroke-width': 1.4 }),
    f.line(m.x - 11, m.y, m.x - 11, m.y + m.t, { stroke: '@ink2', 'stroke-width': 0.9 }),
    f.polygon(arrowHead([m.x - 11, m.y], [0, -1], 5, 0.9), { fill: '@ink2' }),
    f.polygon(arrowHead([m.x - 11, m.y + m.t], [0, 1], 5, 0.9), { fill: '@ink2' }),
    f.text(lens[0] + lr + 12, lens[1] - 4, '2–4 mm thick', { ...type.label, weight: 600 }),
    f.text(lens[0] + lr + 12, lens[1] + 12, 'about 1% of its width', { ...type.note, fill: '@ink2' }),
  ];

  const frontDim = (() => {
    const [a, b] = [P(0, 0), P(S, 0)];
    const y = a[1] + 20;
    return [
      f.line(a[0], y, b[0], y, dim),
      f.line(a[0], y - 4, a[0], y + 4, dim),
      f.line(b[0], y - 4, b[0], y + 4, dim),
      f.text((a[0] + b[0]) / 2, y + 17, 'about 32 cm', { ...type.note, anchor: 'middle', fill: '@ink2' }),
    ];
  })();
  const rightDim = (() => {
    const off = [13, 6];
    const [a, b] = [add(P(S, 0), off), add(P(S, S), off)];
    const n = mul(perp(norm(sub(b, a))), 4);
    const c = mul(add(a, b), 0.5);
    return [
      f.line(a[0], a[1], b[0], b[1], dim),
      f.line(...add(a, n), ...sub(a, n), dim),
      f.line(...add(b, n), ...sub(b, n), dim),
      f.text(c[0] + 12, c[1] + 12, 'about 32 cm', { ...type.note, fill: '@ink2' }),
    ];
  })();

  const panelA = [
    title(22, 'A', 'Unfolded', 'one hemisphere’s cortex, to scale'),
    f.polygon(right, { fill: '@tissue3', ...face, 'stroke-width': 0.8 }),
    f.polygon(front, { fill: '@tissue3', ...face, 'stroke-width': 0.8 }),
    f.polygon(top, { fill: '@tissue2', ...face, 'stroke-width': 1.2 }),
    f.polygon(paper, { fill: 'none', stroke: '@ink2', 'stroke-width': 1.1, 'stroke-dasharray': '5 4', 'stroke-linejoin': 'round' }),
    f.text(paperC[0], paperC[1] - 3, 'Printer paper', { ...type.label, anchor: 'middle', fill: '@ink2' }),
    f.text(paperC[0], paperC[1] + 12, 'for scale', { ...type.note, anchor: 'middle', fill: '@ink3' }),
    frontDim,
    rightDim,
    magnifier,
  ];

  // ---- B. Folded, in cross-section ------------------------------------------------------
  // The pial (outer) surface of a patch of cortex as a smooth curve; the gray
  // matter is a band of constant thickness T inside it. The patch is cut out of
  // a larger sheet, so the curve runs past the clip on both sides.
  const xL = 480;
  const xR = 936;
  const by = 120; // top of the gyral crowns
  const bottom = by + 268;
  const T = 20;
  const crowns = [530, 640, 762, 872];
  const sulci = [585, 701, 817];
  const fundus = [by + 150, by + 118, by + 160];
  const pial = [[xL - 34, by + 96], [xL - 10, by + 30]];
  crowns.forEach((cx, i) => {
    pial.push([cx - 32, by + 8], [cx, by], [cx + 32, by + 8]);
    if (i < sulci.length) {
      const s = sulci[i];
      pial.push([s - 13, by + 38], [s - 11, fundus[i] - 28], [s, fundus[i]], [s + 11, fundus[i] - 28], [s + 13, by + 38]);
    }
  });
  pial.push([xR + 10, by + 30], [xR + 34, by + 96]);
  const pialS = sampleSpline(pial, 1.5);
  const offset = (pts, d) =>
    pts.map((p, i) => {
      const n = perp(norm(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)])));
      return add(p, mul(n, d)); // n points into the tissue for a left-to-right curve
    });
  const inner = offset(pialS, T);
  const line = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
  const grayD = line(pialS) + line([...inner].reverse()).replace(/^M/, 'L') + 'Z';
  const whiteD = line(inner) + `L${xR + 40} ${bottom + 40}L${xL - 40} ${bottom + 40}Z`;

  // Cell bodies: dots scattered along the middle of the gray band.
  const centerline = offset(pialS, T / 2);
  const L = arcLengths(centerline);
  const somata = [];
  for (let s = 4, j = 0; s < L[L.length - 1]; s += 8.5, j++) {
    let i = 1;
    while (i < L.length - 1 && L[i] < s) i++;
    const n = perp(norm(sub(centerline[Math.min(centerline.length - 1, i + 1)], centerline[i - 1])));
    somata.push(f.circle(...add(centerline[i], mul(n, (((j * 7) % 5) - 2) * 2.2)), 1.7, { fill: '@ink' }));
  }

  // White-matter fibers: each is a bundle of three axons (gray) starting at the gray band.
  const strand = { fill: 'none', stroke: '@ink3', 'stroke-width': 1, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  const bundle = (pts, gap = 2.6) => {
    const c = sampleSpline(pts, 1.5);
    return [-gap, 0, gap].map((d) => f.path(line(offset(c, d)), strand));
  };
  const uFiber = (i) => {
    const s = sulci[i];
    const d = fundus[i];
    return bundle([[s - 31, by + 44], [s - 41, by + 70], [s - 41, d - 12], [s - 26, d + T + 7], [s, d + T + 10], [s + 26, d + T + 7], [s + 41, d - 12], [s + 41, by + 70], [s + 31, by + 44]]);
  };
  const exit = [701, bottom];
  const fibers = [
    sulci.map((_, i) => uFiber(i)),
    // projection fibers converge toward the structures below the cortex
    bundle([[643, by + 24], [643, by + 120], [646, by + 196], [exit[0] - 30, bottom - 52], [exit[0] - 5, bottom - 16], [exit[0] - 4, bottom + 2]]),
    bundle([[759, by + 24], [759, by + 120], [756, by + 196], [exit[0] + 30, bottom - 52], [exit[0] + 5, bottom - 16], [exit[0] + 4, bottom + 2]]),
    // a long association fiber to a distant cortical area
    bundle([[872, by + 24], [872, by + 120], [874, by + 176], [898, by + 202], [xR + 2, by + 206]]),
  ];
  const arrows = [
    f.polygon(arrowHead([exit[0], bottom + 14], [0, 1], 9, 0.8), { fill: '@ink3' }),
    f.polygon(arrowHead([xR + 14, by + 206], [1, 0], 9, 0.8), { fill: '@ink3' }),
  ];
  const clipPatch = f.id('patch');

  const panelB = [
    title(xL - 14, 'B', 'Folded', 'a cross-section, enlarged'),
    f.el('clipPath', { id: clipPatch }, f.rect(xL, 70, xR - xL, bottom - 70)),
    f.g({ 'clip-path': `url(#${clipPatch})` }, f.path(whiteD, { fill: '@tissue', stroke: 'none' }), fibers, f.path(grayD, { fill: '@tissue3', stroke: 'none' }), somata),
    [-4, 4].map((d) => f.line(exit[0] + d, bottom, exit[0] + d * 0.4, bottom + 6, strand)),
    [-2.6, 0, 2.6].map((d) => f.line(xR, by + 206 + d, xR + 6, by + 206 + d * 0.4, strand)),
    arrows,
    leaderLabel(f, { text: 'Gyrus', sub: 'crest of a fold', x: crowns[0], y: by - 46, anchor: [crowns[0], by + 1], side: 'above' }),
    leaderLabel(f, { text: 'Sulcus', sub: 'groove', x: sulci[1], y: by - 46, anchor: [sulci[1], by + 56], side: 'above' }),
    leaderLabel(f, { text: 'Gray matter', sub: 'the sheet: cell bodies', x: crowns[3] - 4, y: by - 46, anchor: [crowns[3], by + T / 2], side: 'above' }),
    f.text(xL + 12, bottom - 30, 'White matter', { ...type.label, weight: 600, halo: true }),
    f.text(xL + 12, bottom - 15, 'wiring: bundles of axons', { ...type.note, fill: '@ink2', halo: true }),
    f.text(sulci[0], fundus[0] + T + 28, 'to the next fold', { ...type.note, anchor: 'middle', fill: '@ink2', halo: true }),
    f.text(xR - 6, by + 226, 'to distant areas', { ...type.note, anchor: 'end', fill: '@ink2', halo: true }),
    f.text(exit[0], bottom + 30, 'to the thalamus, brain stem, and spinal cord', { ...type.note, anchor: 'middle', fill: '@ink2' }),
  ];

  return f.svg(
    {
      width: W,
      height: H,
      title: 'The cerebral cortex is a folded sheet',
      desc: 'Panel A shows the cortex of one hemisphere unfolded: a flat slab about 32 by 32 centimeters, drawn to scale around the outline of a sheet of printer paper. A magnified corner shows that the slab is only 2 to 4 millimeters thick, about one percent of its width. Panel B shows an enlarged cross-section through a patch of cortex folded into gyri, the crests, and sulci, the grooves. The gray matter is a band of constant thickness that contains the cell bodies of neurons. Beneath it, the white matter contains bundles of axons: short U-shaped fibers that loop under each sulcus to the next fold, a long fiber to a distant cortical area, and fibers that descend to the thalamus, brain stem, and spinal cord.',
    },
    panelA,
    panelB,
  );
}
