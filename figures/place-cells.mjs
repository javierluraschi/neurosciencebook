// Figure: encoding and decoding position with hippocampal place cells.
//
// Simulated data: 8 place cells with Gaussian place fields on a 100 cm track,
// Poisson spiking while an animal runs back and forth, and a Bayesian decoder
// (Poisson likelihood, flat prior, 250 ms bins) that recovers position from spikes.

import { rng } from './lib/geom.mjs';
import { type } from './lib/annotate.mjs';

const N = 8;
const L = 100; // cm
const T = 20; // s
const centers = Array.from({ length: N }, (_, i) => 6 + i * 12.5);
const sigma = 6.5;
const peak = 22; // Hz
const rate = (i, x) => 0.4 + peak * Math.exp(-((x - centers[i]) ** 2) / (2 * sigma * sigma));
// The animal runs back and forth, 5 s per pass, with a small pause at each end.
const position = (t) => {
  const p = (t % 10) / 10;
  const tri = p < 0.5 ? p * 2 : 2 - p * 2;
  const eased = 0.5 - 0.5 * Math.cos(Math.PI * tri);
  return 3 + eased * (L - 6);
};

function simulate() {
  const r = rng(42);
  const dt = 0.002;
  const spikes = Array.from({ length: N }, () => []);
  for (let t = 0; t < T; t += dt) {
    const x = position(t);
    for (let i = 0; i < N; i++) if (r() < rate(i, x) * dt) spikes[i].push(t);
  }
  // Bayesian decoding in 250 ms bins over a 1 cm grid
  const bin = 0.25;
  const decoded = [];
  for (let t0 = 0; t0 < T - 1e-9; t0 += bin) {
    const counts = spikes.map((s) => s.filter((t) => t >= t0 && t < t0 + bin).length);
    let best = 0;
    let bestLL = -Infinity;
    for (let x = 0; x <= L; x += 1) {
      let ll = 0;
      for (let i = 0; i < N; i++) {
        const lam = rate(i, x) * bin;
        ll += counts[i] * Math.log(lam) - lam;
      }
      if (ll > bestLL) {
        bestLL = ll;
        best = x;
      }
    }
    decoded.push([t0 + bin / 2, best]);
  }
  return { spikes, decoded };
}

export default function render(f) {
  const W = 960;
  const H = 360;
  const { spikes, decoded } = simulate();
  const ramp = ['@blue.soft', '@blue.mid', '@blue', '@blue.deep'];
  const cellColor = (i) => ramp[Math.min(3, Math.floor((i / N) * 4))];
  const panelTitle = (x, letter, title, note) => [
    f.text(x, 26, letter, { size: 13, weight: 700, fill: '@ink' }),
    f.text(x + 18, 26, title, { size: 13, weight: 650 }),
    f.text(x + 18, 42, note, { ...type.note, size: 11, fill: '@ink2' }),
  ];
  const axisLabel = (x, y, text, anchor = 'middle', rotate) =>
    f.text(x, y, text, { ...type.axis, size: 10.5, fill: '@ink3', anchor, transform: rotate ? `rotate(-90 ${x} ${y})` : undefined });

  // A. Place fields ---------------------------------------------------------------------------------
  const A = { x: 36, y: 70, w: 250, h: 200 };
  const ax = (x) => A.x + (x / L) * A.w;
  const ay = (r) => A.y + A.h - (r / 25) * A.h;
  const fields = centers.map((_, i) => {
    let d = '';
    for (let x = 0; x <= L; x += 1) d += `${x ? 'L' : 'M'}${ax(x).toFixed(1)} ${ay(rate(i, x)).toFixed(1)}`;
    return f.path(d, { fill: 'none', stroke: cellColor(i), 'stroke-width': 2, 'stroke-linejoin': 'round' });
  });
  const panelA = [
    panelTitle(A.x - 14, 'A', 'Place fields', 'firing rate of 8 cells along the track'),
    f.line(A.x, A.y + A.h, A.x + A.w, A.y + A.h, { stroke: '@rule2', 'stroke-width': 1 }),
    fields,
    f.rect(A.x, A.y + A.h + 14, A.w, 10, { rx: 5, fill: '@tissue2' }),
    axisLabel(A.x + A.w / 2, A.y + A.h + 44, 'position on the track (0–100 cm)'),
    axisLabel(A.x - 12, A.y + A.h / 2, 'firing rate', 'middle', true),
    f.text(ax(centers[2]), ay(rate(2, centers[2])) - 6, 'cell 3', { ...type.note, size: 10.5, anchor: 'middle', fill: '@ink2' }),
  ];

  // B. Spike raster ------------------------------------------------------------------------------------
  const B = { x: 350, y: 70, w: 270, h: 200 };
  const bx = (t) => B.x + (t / T) * B.w;
  const rowH = (B.h - 46) / N;
  const by = (i) => B.y + (N - 1 - i) * rowH + rowH / 2;
  const raster = spikes.map((s, i) =>
    s.map((t) => f.line(bx(t), by(i) - rowH * 0.36, bx(t), by(i) + rowH * 0.36, { stroke: cellColor(i), 'stroke-width': 1.3 })),
  );
  let traj = '';
  for (let t = 0; t <= T; t += 0.05) traj += `${t ? 'L' : 'M'}${bx(t).toFixed(1)} ${(B.y + B.h - 4 - (position(t) / L) * 36).toFixed(1)}`;
  const panelB = [
    panelTitle(B.x - 14, 'B', 'Spikes', 'each row is one cell, ordered by its place field'),
    raster,
    f.path(traj, { fill: 'none', stroke: '@ink', 'stroke-width': 2 }),
    f.text(B.x + 4, B.y + B.h - 46, 'animal’s position', { ...type.note, size: 10.5, fill: '@ink3' }),
    f.line(B.x, B.y + B.h + 2, B.x + B.w, B.y + B.h + 2, { stroke: '@rule2', 'stroke-width': 1 }),
    axisLabel(B.x + B.w / 2, B.y + B.h + 44, 'time (20 s, four passes)'),
  ];

  // C. Decoded vs. true position ------------------------------------------------------------------------
  const C = { x: 680, y: 70, w: 250, h: 200 };
  const cx = (t) => C.x + (t / T) * C.w;
  const cy = (x) => C.y + C.h - (x / L) * C.h;
  let truth = '';
  for (let t = 0; t <= T; t += 0.05) truth += `${t ? 'L' : 'M'}${cx(t).toFixed(1)} ${cy(position(t)).toFixed(1)}`;
  const err = decoded.reduce((s, [t, x]) => s + Math.abs(x - position(t)), 0) / decoded.length;
  const panelC = [
    panelTitle(C.x - 14, 'C', 'Decoded position', 'inferred from the spikes alone'),
    f.line(C.x, C.y + C.h, C.x + C.w, C.y + C.h, { stroke: '@rule2', 'stroke-width': 1 }),
    f.path(truth, { fill: 'none', stroke: '@rule2', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
    decoded.map(([t, x]) => f.circle(cx(t), cy(x), 2.6, { fill: '@accentMark' })),
    f.line(C.x + 2, C.y + C.h + 26, C.x + 18, C.y + C.h + 26, { stroke: '@rule2', 'stroke-width': 6, 'stroke-linecap': 'round' }),
    f.text(C.x + 24, C.y + C.h + 30, 'true', { ...type.note, size: 10.5, fill: '@ink2' }),
    f.circle(C.x + 66, C.y + C.h + 26, 3, { fill: '@accentMark' }),
    f.text(C.x + 74, C.y + C.h + 30, `decoded (mean error ${err.toFixed(1)} cm)`, { ...type.note, size: 10.5, fill: '@ink2' }),
    axisLabel(C.x + C.w / 2, C.y + C.h + 50, 'time (20 s)'),
    axisLabel(C.x - 12, C.y + C.h / 2, 'position on the track', 'middle', true),
  ];

  return f.svg(
    {
      width: W,
      height: H,
      title: 'Encoding and decoding position with place cells',
      desc: `Simulated data. A: eight place cells each fire most at one location along a 100-centimeter track, together covering it. B: spike rasters of the eight cells as the animal runs back and forth four times; each cell fires as the animal crosses its place field, so the pattern of active cells sweeps along with the animal. C: a Bayesian decoder that knows each cell's place field infers the animal's position from the spikes alone, in quarter-second bins; the decoded positions track the true position with a mean error of about ${err.toFixed(0)} centimeters.`,
    },
    panelA,
    panelB,
    panelC,
  );
}
