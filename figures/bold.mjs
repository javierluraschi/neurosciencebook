// Figure: the BOLD hemodynamic response and four ways to analyze fMRI data.

import { rng, roundRect } from './lib/geom.mjs';
import { type } from './lib/annotate.mjs';

// Canonical double-gamma hemodynamic response (SPM's default shape).
const gamma = (t, k) => (t <= 0 ? 0 : (Math.pow(t, k - 1) * Math.exp(-t)) / factorial(k - 1));
function factorial(n) {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}
const hrf = (t) => gamma(t, 6) - gamma(t, 16) / 6;
const HRF_PEAK = hrf(5);

export default function render(f) {
  const W = 960;
  const H = 420;
  const r = rng(5);
  const title = (x, y, letter, text, note) => [
    letter ? f.text(x, y, letter, { size: 13, weight: 700 }) : '',
    f.text(x + (letter ? 18 : 0), y, text, { size: letter ? 13 : 12, weight: 650 }),
    note ? f.text(x + (letter ? 18 : 0), y + 15, note, { ...type.note, size: 10.5, fill: '@ink2' }) : '',
  ];

  // A. Hemodynamic response ------------------------------------------------------------------
  const A = { x: 40, y: 92, w: 310, h: 220 };
  const T = 25;
  const ax = (t) => A.x + (t / T) * A.w;
  const ay = (v) => A.y + A.h * 0.78 - (v / HRF_PEAK) * A.h * 0.66;
  let curve = '';
  for (let t = 0; t <= T; t += 0.1) curve += `${t ? 'L' : 'M'}${ax(t).toFixed(1)} ${ay(hrf(t)).toFixed(1)}`;
  const spikes = Array.from({ length: 7 }, (_, i) => f.line(ax(0.06 * i), A.y + A.h - 4, ax(0.06 * i), A.y + A.h - 22, { stroke: '@accentMark', 'stroke-width': 1.4 }));
  const panelA = [
    title(A.x - 22, 30, 'A', 'The hemodynamic response', 'BOLD signal after a brief burst of neural activity'),
    f.line(A.x, ay(0), A.x + A.w, ay(0), { stroke: '@rule2', 'stroke-width': 1 }),
    f.path(curve, { fill: 'none', stroke: '@blue', 'stroke-width': 2.4, 'stroke-linejoin': 'round' }),
    spikes,
    f.text(ax(0.8), A.y + A.h - 8, 'neural activity (≈ 0.5 s)', { ...type.note, size: 10.5, fill: '@accent' }),
    f.line(ax(5), ay(HRF_PEAK) - 6, ax(5), ay(HRF_PEAK) - 22, { stroke: '@ink3', 'stroke-width': 1 }),
    f.text(ax(5), ay(HRF_PEAK) - 28, 'peak ≈ 5 s', { ...type.note, size: 11, anchor: 'middle', fill: '@ink' }),
    f.text(ax(15.5), ay(hrf(15.5)) + 24, 'undershoot', { ...type.note, size: 11, anchor: 'middle', fill: '@ink2' }),
    [0, 5, 10, 15, 20, 25].map((t) => f.text(ax(t), A.y + A.h + 14, `${t}`, { ...type.axis, size: 10, anchor: 'middle', fill: '@ink3' })),
    f.text(A.x + A.w / 2, A.y + A.h + 30, 'seconds after the activity', { ...type.axis, size: 10.5, anchor: 'middle', fill: '@ink3' }),
  ];

  // B. Four analyses -------------------------------------------------------------------------------
  const B0 = { x: 420, y: 70 };
  const cw = 250;
  const ch = 158;
  const cell = (i) => ({ x: B0.x + (i % 2) * (cw + 20), y: B0.y + Math.floor(i / 2) * (ch + 20) });
  const frame = (c) => f.path(roundRect(c.x, c.y, cw, ch, 10), { fill: 'none', stroke: '@rule', 'stroke-width': 1 });

  // 1. Univariate GLM: voxel time series with the fitted model
  const u = cell(0);
  const blocks = [[2, 6], [10, 14], [18, 22]];
  const design = (t) => blocks.some(([a, b]) => t >= a && t < b) ? 1 : 0;
  const model = (t) => {
    let s = 0;
    for (let tau = 0; tau < 16; tau += 0.25) s += design(t - tau) * hrf(tau) * 0.25;
    return s / 0.62;
  };
  const ux = (t) => u.x + 14 + (t / 26) * (cw - 28);
  const uy = (v) => u.y + 120 - v * 58;
  let modelPath = '';
  let dataPath = '';
  for (let t = 0; t <= 26; t += 0.25) modelPath += `${t ? 'L' : 'M'}${ux(t).toFixed(1)} ${uy(model(t)).toFixed(1)}`;
  for (let t = 0; t <= 26; t += 0.5) dataPath += `${t ? 'L' : 'M'}${ux(t).toFixed(1)} ${uy(model(t) + r.normal() * 0.09).toFixed(1)}`;
  const glm = [
    frame(u),
    title(u.x + 12, u.y + 22, null, 'Univariate activation'),
    f.text(u.x + 12, u.y + 38, 'where does activity rise?', { ...type.note, size: 10.5, italic: true, fill: '@ink2' }),
    blocks.map(([a, b]) => f.rect(ux(a), u.y + 130, ux(b) - ux(a), 6, { rx: 2, fill: '@ink3' })),
    f.text(u.x + 14, u.y + 150, 'task blocks', { ...type.note, size: 10, fill: '@ink3' }),
    f.path(dataPath, { fill: 'none', stroke: '@ink3', 'stroke-width': 1.2 }),
    f.path(modelPath, { fill: 'none', stroke: '@blue', 'stroke-width': 2.2 }),
    f.text(u.x + cw - 14, u.y + 56, 'model fit', { ...type.note, size: 10, anchor: 'end', fill: '@blue.deep' }),
  ];

  // 2. MVPA: voxel patterns for two categories, and a classifier
  const m = cell(1);
  const pattern = (x, y, bias) => {
    const out = [];
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 5; j++) {
        const v = Math.max(0, Math.min(1, 0.5 + bias * Math.sin(i * 1.7 + j * 2.3) + r.normal() * 0.12));
        out.push(f.rect(x + i * 13, y + j * 13, 12, 12, { rx: 2, fill: '@blue', opacity: (0.12 + v * 0.88).toFixed(2) }));
      }
    return out;
  };
  const mvpa = [
    frame(m),
    title(m.x + 12, m.y + 22, null, 'Multivariate patterns'),
    f.text(m.x + 12, m.y + 38, 'what information is there?', { ...type.note, size: 10.5, italic: true, fill: '@ink2' }),
    pattern(m.x + 30, m.y + 52, 0.35),
    pattern(m.x + 156, m.y + 52, -0.35),
    f.text(m.x + 62, m.y + 132, 'faces', { ...type.note, size: 10.5, anchor: 'middle', fill: '@ink2' }),
    f.text(m.x + 188, m.y + 132, 'houses', { ...type.note, size: 10.5, anchor: 'middle', fill: '@ink2' }),
    f.line(m.x + 125, m.y + 48, m.x + 125, m.y + 122, { stroke: '@accentMark', 'stroke-width': 1.6, 'stroke-dasharray': '4 3' }),
    f.text(m.x + 125, m.y + 148, 'a classifier tells them apart', { ...type.note, size: 10.5, anchor: 'middle', fill: '@accent' }),
  ];

  // 3. RSA: a dissimilarity matrix with two clusters
  const s = cell(2);
  const n = 6;
  const rsa = [frame(s), title(s.x + 12, s.y + 22, null, 'Representational similarity'), f.text(s.x + 12, s.y + 38, 'how is it organized?', { ...type.note, size: 10.5, italic: true, fill: '@ink2' })];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const same = (i < 3) === (j < 3);
      const d = i === j ? 0 : same ? 0.25 + Math.abs(Math.sin(i * 3 + j * 3)) * 0.15 : 0.75 + Math.abs(Math.sin(i + j)) * 0.2;
      rsa.push(f.rect(s.x + 24 + i * 15, s.y + 52 + j * 15, 14, 14, { rx: 1.5, fill: '@blue', opacity: (1 - d).toFixed(2) }));
    }
  rsa.push(
    f.text(s.x + 128, s.y + 76, 'stimuli that evoke', { ...type.note, size: 10.5, fill: '@ink2' }),
    f.text(s.x + 128, s.y + 90, 'similar patterns', { ...type.note, size: 10.5, fill: '@ink2' }),
    f.text(s.x + 128, s.y + 104, 'form clusters; compare', { ...type.note, size: 10.5, fill: '@ink2' }),
    f.text(s.x + 128, s.y + 118, 'with models', { ...type.note, size: 10.5, fill: '@ink2' }),
  );

  // 4. Functional connectivity: two regions' time series co-fluctuate
  const c = cell(3);
  const slow = (t, k) => Math.sin(t * 0.7 + k) * 0.5 + Math.sin(t * 1.9 + 2 * k) * 0.3;
  const cx = (t) => c.x + 14 + (t / 26) * (cw - 28);
  let r1 = '';
  let r2 = '';
  for (let t = 0; t <= 26; t += 0.25) {
    const shared = slow(t, 0);
    r1 += `${t ? 'L' : 'M'}${cx(t).toFixed(1)} ${(c.y + 78 - (shared + r.normal() * 0.1) * 18).toFixed(1)}`;
    r2 += `${t ? 'L' : 'M'}${cx(t).toFixed(1)} ${(c.y + 126 - (shared + r.normal() * 0.1) * 18).toFixed(1)}`;
  }
  const conn = [
    frame(c),
    title(c.x + 12, c.y + 22, null, 'Functional connectivity'),
    f.text(c.x + 12, c.y + 38, 'which regions work together?', { ...type.note, size: 10.5, italic: true, fill: '@ink2' }),
    f.path(r1, { fill: 'none', stroke: '@blue', 'stroke-width': 1.6 }),
    f.path(r2, { fill: 'none', stroke: '@orange', 'stroke-width': 1.6 }),
    f.text(c.x + cw - 14, c.y + 104, 'correlation r ≈ 0.9', { ...type.note, size: 10.5, anchor: 'end', fill: '@ink2', halo: true }),
    f.text(c.x + 16, c.y + 60, 'region 1', { ...type.note, size: 10, fill: '@ink3' }),
    f.text(c.x + 16, c.y + 150, 'region 2', { ...type.note, size: 10, fill: '@ink3' }),
  ];

  return f.svg(
    {
      width: W,
      height: H,
      title: 'The BOLD signal and four ways to analyze it',
      desc: 'A: after a brief burst of neural activity, the BOLD signal rises slowly, peaks about five seconds later, falls back to baseline after 12 to 15 seconds, and dips briefly below it before recovering. B: four analyses. Univariate activation fits each voxel’s time series with a model of the task blocks convolved with the hemodynamic response, to find where activity rises. Multivariate pattern analysis trains a classifier to tell apart the activity patterns evoked by two categories, such as faces and houses. Representational similarity analysis builds a matrix of how different the patterns for each pair of stimuli are, revealing clusters that can be compared with models. Functional connectivity correlates the activity of two regions over time.',
    },
    panelA,
    title(B0.x - 22, 30, 'B', 'Four analyses', 'each answers a different question'),
    glm,
    mvpa,
    rsa,
    conn,
  );
}
