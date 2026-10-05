// Figure: the circadian clock as a delayed negative-feedback loop, and the
// daily rise and fall of per mRNA and PER protein (protein lags mRNA by hours).

import { roundRect, arrowHead, smooth, sampleSpline } from './lib/geom.mjs';
import { type } from './lib/annotate.mjs';

export default function render(f) {
  const W = 960;
  const H = 390;

  // A. The loop ------------------------------------------------------------------------------------
  const node = (x, y, w, title, note, hue) => [
    f.path(roundRect(x - w / 2, y - 25, w, 50, 11), { fill: hue ? `@${hue}.tint` : '@tissue', stroke: hue ? `@${hue}.deep` : '@outline', 'stroke-width': 1.2 }),
    f.text(x, y - 3, title, { size: 12.5, weight: 650, anchor: 'middle' }),
    f.text(x, y + 13, note, { ...type.note, size: 10.5, anchor: 'middle', fill: '@ink2' }),
  ];
  const edge = (pts, { color = '@ink2', kind = 'arrow', width = 1.8 } = {}) => {
    const d = smooth(pts);
    const s = sampleSpline(pts, 1);
    const end = s[s.length - 1];
    const prev = s[s.length - 6];
    const dir = [end[0] - prev[0], end[1] - prev[1]];
    return [
      f.path(d, { fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' }),
      kind === 'arrow'
        ? f.polygon(arrowHead(end, dir, 9, 0.8), { fill: color })
        : f.line(end[0] - dir[1] * 1.2, end[1] + dir[0] * 1.2, end[0] + dir[1] * 1.2, end[1] - dir[0] * 1.2, { stroke: color, 'stroke-width': 3, 'stroke-linecap': 'round' }),
    ];
  };
  const edgeNote = (x, y, text, anchor = 'middle', color = '@ink2') => f.text(x, y, text, { ...type.note, size: 11, italic: true, anchor, fill: color, halo: true });

  const nx = 238; // nuclear boundary
  const loop = [
    f.text(18, 26, 'A', { size: 13, weight: 700 }),
    f.text(36, 26, 'A delayed negative-feedback loop', { size: 13, weight: 650 }),
    f.path(roundRect(16, 46, nx - 16, 300, 16), { fill: '@tissue', stroke: 'none', opacity: 0.5 }),
    f.line(nx, 46, nx, 346, { stroke: '@outline', 'stroke-width': 1.3, 'stroke-dasharray': '6 5' }),
    f.text(28, 336, 'nucleus', { ...type.note, size: 11, fill: '@ink3' }),
    f.text(nx + 12, 336, 'cytoplasm', { ...type.note, size: 11, fill: '@ink3' }),
    node(126, 96, 160, 'CLOCK + CYCLE', 'transcription factors', 'violet'),
    node(126, 262, 160, 'period, timeless', 'genes switched on', null),
    node(362, 262, 152, 'per, tim mRNA', 'made, then exported', 'blue'),
    node(362, 96, 152, 'PER + TIM proteins', 'accumulate, pair up', 'orange'),
    // activation: CLOCK/CYCLE -> genes
    edge([[126, 122], [126, 234]]),
    edgeNote(134, 182, 'activate', 'start'),
    // transcription -> mRNA
    edge([[208, 262], [282, 262]]),
    edgeNote(245, 252, 'transcribe', 'middle'),
    // translation -> protein
    edge([[362, 236], [362, 124]]),
    edgeNote(370, 182, 'translate (hours)', 'start'),
    // feedback: PER/TIM enter the nucleus and inhibit CLOCK/CYCLE
    edge([[286, 96], [210, 96]], { color: '@blue', kind: 'inhibit', width: 2.4 }),
    edgeNote(248, 64, 'enter the nucleus', 'middle', '@ink'),
    edgeNote(248, 78, 'and inhibit', 'middle', '@ink'),
    // light resets the clock by degrading TIM
    edge([[468, 40], [440, 62], [420, 78]], { color: '@yellow.deep', kind: 'inhibit', width: 2.2 }),
    f.circle(478, 32, 9, { fill: '@yellow', stroke: '@yellow.deep', 'stroke-width': 1 }),
    ...Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return f.line(478 + Math.cos(a) * 12, 32 + Math.sin(a) * 12, 478 + Math.cos(a) * 16, 32 + Math.sin(a) * 16, { stroke: '@yellow.deep', 'stroke-width': 1.4, 'stroke-linecap': 'round' });
    }),
    edgeNote(470, 62, 'light destroys TIM', 'start'),
    f.text(296, 182, '≈ 24 h', { size: 15, weight: 700, anchor: 'middle', fill: '@ink', halo: true }),
    f.text(296, 198, 'per turn', { ...type.note, size: 11, anchor: 'middle', fill: '@ink2', halo: true }),
  ];

  // B. Levels over two days ----------------------------------------------------------------------------
  const P = { x: 560, y: 64, w: 372, h: 220 };
  const T = 48;
  const px = (t) => P.x + (t / T) * P.w;
  const py = (v) => P.y + P.h - v * P.h;
  const series = (phase, amp) => {
    let d = '';
    for (let t = 0; t <= T; t += 0.25) {
      const v = 0.5 + amp * Math.cos((2 * Math.PI * (t - phase)) / 24);
      d += `${t ? 'L' : 'M'}${px(t).toFixed(1)} ${py(v).toFixed(1)}`;
    }
    return d;
  };
  const days = [];
  for (let k = 0; k < 4; k++) {
    const light = k % 2 === 0;
    days.push(f.rect(px(k * 12), P.y + P.h + 10, px(12) - px(0), 10, { fill: light ? '@yellow.soft' : '@ink2' }));
  }
  const plot = [
    f.text(P.x - 22, 26, 'B', { size: 13, weight: 700 }),
    f.text(P.x - 4, 26, 'Levels over two days', { size: 13, weight: 650 }),
    [12, 36].map((t) => f.rect(px(t), P.y, px(12) - px(0), P.h, { fill: '@tissue', opacity: 0.7 })),
    f.line(P.x, P.y + P.h, P.x + P.w, P.y + P.h, { stroke: '@rule2', 'stroke-width': 1 }),
    f.path(series(14, 0.44), { fill: 'none', stroke: '@blue', 'stroke-width': 2.2 }),
    f.path(series(20, 0.4), { fill: 'none', stroke: '@orange', 'stroke-width': 2.2 }),
    f.text(px(14) + 4, py(0.94) - 8, 'per mRNA', { ...type.note, size: 11, fill: '@ink', weight: 650, anchor: 'middle', halo: true }),
    f.text(px(20) + 30, py(0.9) + 4, 'PER protein', { ...type.note, size: 11, fill: '@ink', weight: 650, anchor: 'start', halo: true }),
    f.line(px(38), py(0.94) + 2, px(44), py(0.9) + 2, { stroke: '@ink3', 'stroke-width': 1 }),
    f.text(px(41), py(0.94) - 8, 'lag ≈ 6 h', { ...type.note, size: 10.5, fill: '@ink2', anchor: 'middle', halo: true }),
    days,
    [0, 12, 24, 36, 48].map((t) => f.text(px(t), P.y + P.h + 36, `${t} h`, { ...type.axis, size: 10.5, anchor: 'middle', fill: '@ink3' })),
    f.text(px(6), P.y + P.h + 50, 'day', { ...type.note, size: 10.5, anchor: 'middle', fill: '@ink3' }),
    f.text(px(18), P.y + P.h + 50, 'night', { ...type.note, size: 10.5, anchor: 'middle', fill: '@ink3' }),
  ];

  return f.svg(
    {
      width: W,
      height: H,
      title: 'The circadian clock is a delayed negative-feedback loop',
      desc: 'A: in the nucleus, the transcription factors CLOCK and CYCLE switch on the period and timeless genes; their messenger RNAs are exported and translated in the cytoplasm into PER and TIM proteins, which accumulate over hours, pair up, enter the nucleus, and inhibit CLOCK and CYCLE, closing the loop in about 24 hours. Light destroys TIM, resetting the loop. B: over two days, per mRNA peaks in the early night and PER protein peaks about six hours later.',
    },
    loop,
    plot,
  );
}
