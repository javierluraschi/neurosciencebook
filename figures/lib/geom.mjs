// Geometry helpers for figures: vectors, smooth curves, tapered strokes, arrowheads.

export const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const mul = (a, k) => [a[0] * k, a[1] * k];
export const len = (a) => Math.hypot(a[0], a[1]);
export const norm = (a) => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l];
};
export const perp = (a) => [-a[1], a[0]];
export const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const dist = (a, b) => len(sub(a, b));
export const polar = (r, deg) => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)];
export const rad = (deg) => (deg * Math.PI) / 180;

const f = (n) => +n.toFixed(2);
export const pt = (p) => `${f(p[0])} ${f(p[1])}`;

/** Deterministic PRNG (mulberry32) so procedural drawings are reproducible. */
export function rng(seed = 1) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + (hi - lo) * next();
  next.normal = () => {
    const u = 1 - next();
    const v = next();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  return next;
}

/** Catmull-Rom spline through points, as an SVG path ("M ... C ..."). */
export function smooth(points, { closed = false, tension = 0.5 } = {}) {
  const p = points;
  if (p.length < 2) return '';
  if (p.length === 2) return `M${pt(p[0])}L${pt(p[1])}`;
  const n = p.length;
  const get = (i) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${pt(p[0])}`;
  const segs = closed ? n : n - 1;
  const k = tension / 3 * 2; // 0.5 tension -> classic Catmull-Rom (1/6 factor * 2)
  for (let i = 0; i < segs; i++) {
    const p0 = get(i - 1);
    const p1 = get(i);
    const p2 = get(i + 1);
    const p3 = get(i + 2);
    const c1 = add(p1, mul(sub(p2, p0), k / 2));
    const c2 = sub(p2, mul(sub(p3, p1), k / 2));
    d += `C${pt(c1)} ${pt(c2)} ${pt(p2)}`;
  }
  return closed ? d + 'Z' : d;
}

/** Sample a Catmull-Rom spline densely (for offsetting / measuring). */
export function sampleSpline(points, step = 2) {
  const out = [];
  const n = points.length;
  const get = (i) => points[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < n - 1; i++) {
    const p0 = get(i - 1);
    const p1 = get(i);
    const p2 = get(i + 1);
    const p3 = get(i + 2);
    const segLen = dist(p1, p2);
    const steps = Math.max(2, Math.ceil(segLen / step));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  out.push(points[n - 1]);
  return out;
}

/** Cumulative arc lengths of a polyline. */
export function arcLengths(pts) {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + dist(pts[i - 1], pts[i]));
  return L;
}

/** Point and unit tangent at arc-length fraction `t` of a polyline. */
export function along(pts, t) {
  const L = arcLengths(pts);
  const target = t * L[L.length - 1];
  let i = 1;
  while (i < L.length - 1 && L[i] < target) i++;
  const seg = L[i] - L[i - 1] || 1;
  const u = (target - L[i - 1]) / seg;
  return { p: lerp(pts[i - 1], pts[i], u), dir: norm(sub(pts[i], pts[i - 1])) };
}

/**
 * A filled, tapered stroke along a smooth centerline: width goes from w0 to w1
 * (optionally via a width function of t in [0,1]). Returns path data.
 */
export function taper(points, w0, w1 = w0, { step = 1.5, widthFn, roundStart = true, roundEnd = true } = {}) {
  const c = sampleSpline(points, step);
  const L = arcLengths(c);
  const total = L[L.length - 1] || 1;
  const left = [];
  const right = [];
  for (let i = 0; i < c.length; i++) {
    const t = L[i] / total;
    const w = widthFn ? widthFn(t) : w0 + (w1 - w0) * t;
    const prev = c[Math.max(0, i - 1)];
    const next = c[Math.min(c.length - 1, i + 1)];
    const nrm = perp(norm(sub(next, prev)));
    left.push(add(c[i], mul(nrm, w / 2)));
    right.push(sub(c[i], mul(nrm, w / 2)));
  }
  const wStart = widthFn ? widthFn(0) : w0;
  const wEnd = widthFn ? widthFn(1) : w1;
  let d = `M${pt(left[0])}`;
  for (let i = 1; i < left.length; i++) d += `L${pt(left[i])}`;
  // Caps bulge outward: with y pointing down, sweep-flag 0 runs counterclockwise on screen.
  if (roundEnd && wEnd > 0.4) d += `A${f(wEnd / 2)} ${f(wEnd / 2)} 0 0 0 ${pt(right[right.length - 1])}`;
  else d += `L${pt(right[right.length - 1])}`;
  for (let i = right.length - 2; i >= 0; i--) d += `L${pt(right[i])}`;
  if (roundStart && wStart > 0.4) d += `A${f(wStart / 2)} ${f(wStart / 2)} 0 0 0 ${pt(left[0])}`;
  return d + 'Z';
}

/** Triangle arrowhead with its tip at `tip`, pointing along `dir`. */
export function arrowHead(tip, dir, size = 7, width = 0.62) {
  const d = norm(dir);
  const base = sub(tip, mul(d, size));
  const n = perp(d);
  return [tip, add(base, mul(n, size * width * 0.5 * 2 / 2)), sub(base, mul(n, size * width * 0.5 * 2 / 2))];
}

/** Point on a cubic Bezier. */
export function cubic(p0, c1, c2, p3, t) {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p3[1],
  ];
}

/** Tangent of a cubic Bezier. */
export function cubicTangent(p0, c1, c2, p3, t) {
  const u = 1 - t;
  return norm([
    3 * u * u * (c1[0] - p0[0]) + 6 * u * t * (c2[0] - c1[0]) + 3 * t * t * (p3[0] - c2[0]),
    3 * u * u * (c1[1] - p0[1]) + 6 * u * t * (c2[1] - c1[1]) + 3 * t * t * (p3[1] - c2[1]),
  ]);
}

/** Sample n points along a cubic. */
export function sampleCubic(p0, c1, c2, p3, n = 32) {
  return Array.from({ length: n + 1 }, (_, i) => cubic(p0, c1, c2, p3, i / n));
}

/** Rounded-rectangle path. */
export function roundRect(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  return `M${f(x + r)} ${f(y)}H${f(x + w - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + w)} ${f(y + r)}V${f(y + h - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + w - r)} ${f(y + h)}H${f(x + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x)} ${f(y + h - r)}V${f(y + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + r)} ${f(y)}Z`;
}

/** Sample a closed Catmull-Rom curve densely (returns a polygon). */
export function sampleClosed(points, step = 2) {
  const n = points.length;
  const ring = [points[n - 1], ...points, points[0], points[1]];
  const out = [];
  for (let i = 1; i <= n; i++) {
    const p0 = ring[i - 1];
    const p1 = ring[i];
    const p2 = ring[i + 1];
    const p3 = ring[i + 2];
    const steps = Math.max(2, Math.ceil(dist(p1, p2) / step));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  return out;
}

/** Clip a polygon against a convex polygon (Sutherland–Hodgman). */
export function clipPolygon(subject, clip) {
  const inside = (p, a, b) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0;
  const cross = (p1, p2, a, b) => {
    const dc = [a[0] - b[0], a[1] - b[1]];
    const dp = [p1[0] - p2[0], p1[1] - p2[1]];
    const n1 = a[0] * b[1] - a[1] * b[0];
    const n2 = p1[0] * p2[1] - p1[1] * p2[0];
    const n3 = 1 / (dc[0] * dp[1] - dc[1] * dp[0]);
    return [(n1 * dp[0] - n2 * dc[0]) * n3, (n1 * dp[1] - n2 * dc[1]) * n3];
  };
  // make the clip polygon counter-clockwise in screen space (y down)
  let area = 0;
  for (let i = 0; i < clip.length; i++) {
    const [x1, y1] = clip[i];
    const [x2, y2] = clip[(i + 1) % clip.length];
    area += x1 * y2 - x2 * y1;
  }
  const c = area < 0 ? [...clip].reverse() : clip;
  let output = subject;
  for (let i = 0; i < c.length; i++) {
    const a = c[i];
    const b = c[(i + 1) % c.length];
    const input = output;
    output = [];
    if (!input.length) break;
    let s = input[input.length - 1];
    for (const e of input) {
      if (inside(e, a, b)) {
        if (!inside(s, a, b)) output.push(cross(s, e, a, b));
        output.push(e);
      } else if (inside(s, a, b)) output.push(cross(s, e, a, b));
      s = e;
    }
  }
  return output;
}

/** Polygon -> path data. */
export const polyPath = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('') + 'Z';

/** Outward-bumped outline ("scalloped"), e.g. cerebellar folia or cortical gyri. */
export function scallop(poly, { period = 16, amplitude = 4, from = 0, to = 1, shape = 'cusp' } = {}) {
  const L = [0];
  for (let i = 1; i < poly.length; i++) L.push(L[i - 1] + dist(poly[i - 1], poly[i]));
  const total = L[L.length - 1] + dist(poly[poly.length - 1], poly[0]);
  // orientation: outward normal depends on winding
  let area = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    area += x1 * y2 - x2 * y1;
  }
  const sign = area > 0 ? -1 : 1;
  return poly.map((p, i) => {
    const t = L[i] / total;
    if (t < from || t > to) return p;
    const prev = poly[(i - 1 + poly.length) % poly.length];
    const next = poly[(i + 1) % poly.length];
    const d = norm(sub(next, prev));
    const n = [sign * d[1], -sign * d[0]];
    // fade the bumps in and out at the ends of the scalloped stretch
    const edge = Math.min(1, (t - from) * 30, (to - t) * 30);
    // sqrt(|sin|) gives broad, rounded lobes separated by narrow fissures
    const phase = (Math.PI * (L[i] - from * total)) / period;
    const bump =
      shape === 'wave'
        ? Math.sin(2 * phase) * 0.5 * amplitude * edge // soft gyri
        : (Math.sqrt(Math.abs(Math.sin(phase))) - 0.7) * amplitude * edge; // folia with narrow fissures
    return add(p, mul(n, bump));
  });
}
