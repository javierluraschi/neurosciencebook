// Neuron drawing primitives: procedurally branched dendrites, somata, axons
// with myelin, and terminal boutons. Neurons are drawn as solid ink silhouettes,
// in the tradition of Golgi-stained cells drawn by Cajal.

import { taper, polar, add, sub, mul, norm, perp, lerp, rng as makeRng, sampleSpline, arcLengths, along, smooth } from './geom.mjs';

/**
 * A branching tree of tapered segments.
 *   start: [x, y], angle: degrees (0 = right, 90 = down), length, width
 *   depth: number of bifurcations, spread: branching half-angle in degrees
 * Returns an array of path strings.
 */
export function tree(rand, start, angle, length, width, depth, { spread = 26, shrink = 0.72, thin = 0.64, curl = 0.12, minWidth = 0.7 } = {}) {
  const paths = [];
  const grow = (p, a, len, w, d) => {
    const end = add(p, polar(len, a));
    const mid = add(lerp(p, end, 0.5), mul(perp(norm(sub(end, p))), (rand() - 0.5) * 2 * curl * len));
    const wEnd = Math.max(minWidth, w * (d > 0 ? thin + 0.08 : 0.25));
    paths.push(taper([p, mid, end], w, wEnd, { roundStart: true, roundEnd: true }));
    if (d <= 0) return;
    const s = spread * (0.75 + rand() * 0.5);
    const tilt = (rand() - 0.5) * 10;
    grow(end, a - s + tilt, len * shrink * (0.85 + rand() * 0.3), w * thin, d - 1);
    grow(end, a + s + tilt, len * shrink * (0.85 + rand() * 0.3), w * thin, d - 1);
  };
  grow(start, angle, length, width, depth);
  return paths;
}

export const rng = makeRng;

/** Myelin segments along a polyline path, as capsules following the path. */
export function myelin(path, { start = 0, end = 1, segment = 60, gap = 9, width = 14 } = {}) {
  const pts = sampleSpline(path, 1);
  const L = arcLengths(pts);
  const total = L[L.length - 1];
  const segs = [];
  const nodes = [];
  let s = start * total;
  while (s + segment <= end * total + 0.1) {
    const a = s;
    const b = s + segment;
    const sub = pts.filter((_, i) => L[i] >= a && L[i] <= b);
    if (sub.length > 1) segs.push(taper(sub, width, width, { step: 1.5 }));
    nodes.push(along(pts, Math.min(1, (b + gap / 2) / total)).p);
    s = b + gap;
  }
  nodes.pop();
  return { segments: segs, nodes };
}

/** Point and direction at fraction t along a smooth path. */
export function pointOn(path, t) {
  return along(sampleSpline(path, 1), t);
}

export { smooth, taper };
