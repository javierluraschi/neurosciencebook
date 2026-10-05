// Figure: the four signals of a sensory neuron, for a weak and a strong stretch.
// Traces are computed from a simple model: the receptor potential follows the
// stimulus (with adaptation), spikes fire at a rate proportional to how far the
// potential exceeds threshold, and transmitter release follows the spike rate.

import { myelin, taper, smooth } from './lib/neuron.mjs';
import { STAGES } from './neuron.mjs';
import { type } from './lib/annotate.mjs';

const T = 220; // ms
const ON = 40;
const OFF = 170;

function stretch(t, amp) {
  const up = Math.min(1, Math.max(0, (t - ON) / 12));
  const down = Math.min(1, Math.max(0, (t - OFF) / 12));
  return amp * (up - down);
}

function receptor(t, amp) {
  // depolarization in mV above rest, adapting from 1.0 to 0.72 of its peak
  const s = stretch(t, 1);
  const adapt = t > ON ? 0.72 + 0.28 * Math.exp(-(t - ON - 8) / 35) : 1;
  const tail = t > OFF ? Math.exp(-(t - OFF) / 14) : 1;
  return amp * Math.min(1, s * 1.15) * Math.min(1, adapt) * (t > OFF ? tail : 1);
}

function spikes(amp) {
  const thr = 10; // mV above rest
  const times = [];
  let phase = 0;
  for (let t = 0; t < T; t += 0.1) {
    const v = receptor(t, amp);
    const rate = v > thr ? (v - thr) * 9.5 : 0; // spikes per second per mV above threshold
    phase += (rate * 0.1) / 1000;
    if (phase >= 1) {
      times.push(t);
      phase -= 1;
    }
  }
  return times;
}

function release(times, t) {
  // exponential filter of the spike train (transmitter release rate)
  let r = 0;
  for (const s of times) if (s <= t) r += Math.exp(-(t - s) / 9);
  return r;
}

export default function render(f) {
  const W = 960;
  const H = 440;
  const cols = [148, 344, 540, 736];
  const cw = 176;
  const rows = [
    { name: 'Weak stretch', amp: 16.5, y: 196 },
    { name: 'Strong stretch', amp: 27, y: 316 },
  ];
  const ph = 72; // plot height
  const xs = (x0, t) => x0 + (t / T) * cw;
  const line = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');

  const plots = [];
  for (const row of rows) {
    const base = row.y + ph; // baseline (rest)
    const times = spikes(row.amp);
    // 1. stimulus
    {
      const x0 = cols[0];
      const pts = [];
      for (let t = 0; t <= T; t += 1) pts.push([xs(x0, t), base - stretch(t, row.amp / 27) * (ph - 14)]);
      plots.push(f.path(line(pts), { fill: 'none', stroke: '@ink', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
    }
    // 2. receptor potential with threshold
    {
      const x0 = cols[1];
      const k = (ph - 12) / 30; // px per mV
      const thrY = base - 10 * k;
      plots.push(f.line(x0, thrY, x0 + cw, thrY, { stroke: '@accentMark', 'stroke-width': 1.1, 'stroke-dasharray': '4 3' }));
      const pts = [];
      for (let t = 0; t <= T; t += 1) pts.push([xs(x0, t), base - receptor(t, row.amp) * k]);
      plots.push(f.path(line(pts), { fill: 'none', stroke: '@ink', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
      if (row === rows[0]) plots.push(f.text(x0 + cw, thrY - 5, 'threshold', { ...type.note, size: 10.5, anchor: 'end', fill: '@accent' }));
    }
    // 3. action potentials: identical, all-or-none
    {
      const x0 = cols[2];
      const amp = ph - 6;
      let d = `M${x0} ${base}`;
      for (const s of times) {
        const x = xs(x0, s);
        d += `L${x - 1.2} ${base}L${x} ${base - amp}L${x + 1.6} ${base + 4}L${x + 3.4} ${base}`;
      }
      d += `L${x0 + cw} ${base}`;
      plots.push(f.path(d, { fill: 'none', stroke: '@accentMark', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }));
      plots.push(f.text(x0 + cw, row.y - 4, `${times.length} spikes`, { ...type.note, size: 10.5, anchor: 'end', fill: '@ink2' }));
    }
    // 4. transmitter release (graded again)
    {
      const x0 = cols[3];
      const scale = (ph - 10) / 2.6;
      const pts = [];
      for (let t = 0; t <= T; t += 1) pts.push([xs(x0, t), base - release(times, t) * scale]);
      const area = `${line(pts)}L${x0 + cw} ${base}L${x0} ${base}Z`;
      plots.push(f.path(area, { fill: '@blue.deep', opacity: 0.12 }));
      plots.push(f.path(line(pts), { fill: 'none', stroke: '@ink', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
    }
    // baselines and row label
    for (const x0 of cols) plots.push(f.line(x0, base + 0.5, x0 + cw, base + 0.5, { stroke: '@rule2', 'stroke-width': 1 }));
    plots.push(f.text(20, row.y + ph / 2 + 4, row.name, { ...type.label, weight: 600 }));
  }

  // Column headers, colored with the stage ramp of the previous figure.
  const headers = [
    { title: 'Stimulus', note: 'stretch of the muscle', color: null },
    { title: 'Receptor potential', note: 'input: graded', color: STAGES[0].color },
    { title: 'Action potentials', note: 'conduction: all-or-none', color: STAGES[2].color },
    { title: 'Transmitter release', note: 'output: graded', color: STAGES[3].color },
  ];
  const hy = 150;
  const headerEls = headers.map((h, i) => [
    h.color ? f.rect(cols[i], hy - 26, cw, 4, { rx: 2, fill: h.color }) : f.rect(cols[i], hy - 26, cw, 4, { rx: 2, fill: '@rule2' }),
    f.text(cols[i], hy - 6, h.title, { size: 12.5, weight: 650 }),
    f.text(cols[i], hy + 9, h.note, { ...type.note, size: 11, fill: '@ink2' }),
  ]);

  // Time scale bar
  const scale = [
    f.line(cols[3] + cw - (50 / T) * cw, H - 26, cols[3] + cw, H - 26, { stroke: '@ink2', 'stroke-width': 1.5 }),
    f.text(cols[3] + cw - (25 / T) * cw, H - 12, '50 ms', { ...type.axis, anchor: 'middle', fill: '@ink2' }),
  ];

  // Neuron strip across the top -------------------------------------------------------------
  const sy = 62;
  // The muscle is drawn as a component, not anatomy: a stretchable element.
  const muscle = [
    f.path(taper([[150, sy], [470, sy]], 26, 26), { fill: '@tissue', stroke: '@outline', 'stroke-width': 1.1 }),
    ...Array.from({ length: 11 }, (_, i) => f.line(166 + i * 20, sy - 7, 166 + i * 20, sy + 7, { stroke: '@rule2', 'stroke-width': 1 })),
    f.text(300, sy + 4, 'muscle', { ...type.note, size: 11, fill: '@ink3', anchor: 'middle', halo: true, haloWidth: 5 }),
  ];
  const coil = (() => {
    let d = '';
    for (let i = 0; i <= 8; i++) {
      const x = 384 + i * 9;
      d += `${i ? 'L' : 'M'}${x} ${sy + (i % 2 ? 14 : -14)}`;
    }
    return f.path(d, { fill: 'none', stroke: '@ink', 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  })();
  const axonPath = [[456, sy - 14], [470, sy - 26], [492, sy - 30], [560, sy - 30], [640, sy - 30], [700, sy - 30]];
  const sheath = myelin(axonPath.slice(2), { start: 0.04, end: 0.98, segment: 40, gap: 8, width: 12 });
  const strip = [
    muscle,
    coil,
    f.path(taper(axonPath, 3.6, 3.6), { fill: '@ink' }),
    f.path(taper([[470, sy - 26], [480, sy - 29], [490, sy - 30]], 4.4, 4.4), { fill: '@accentMark' }),
    sheath.segments.map((d) => f.path(d, { fill: '@yellow.soft', stroke: '@yellow.deep', 'stroke-width': 0.8 })),
    // break marks: the axon is long
    f.path(`M596 ${sy - 40}l-8 20M604 ${sy - 40}l-8 20`, { stroke: '@surface', 'stroke-width': 5 }),
    f.path(`M596 ${sy - 40}l-8 20M604 ${sy - 40}l-8 20`, { stroke: '@ink3', 'stroke-width': 1.2 }),
    f.path(taper([[700, sy - 30], [730, sy - 30], [756, sy - 22]], 3.4, 2.4), { fill: '@ink' }),
    f.path(taper([[730, sy - 30], [752, sy - 40]], 2.4, 2), { fill: '@ink' }),
    f.circle(759, sy - 21, 5.5, { fill: '@ink' }),
    f.circle(755, sy - 42, 5, { fill: '@ink' }),
    f.path(smooth([[766, sy - 46], [790, sy - 50], [812, sy - 36], [806, sy - 12], [780, sy - 8], [764, sy - 24]], { closed: true }), { fill: '@tissue3' }),
    f.text(788, sy + 14, 'motor neuron', { ...type.note, size: 10.5, fill: '@ink3', anchor: 'middle' }),
    // stretch arrows
    f.path(`M188 ${sy + 30}H140M146 ${sy + 25}L140 ${sy + 30}L146 ${sy + 35}`, { fill: 'none', stroke: '@ink2', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }),
    f.path(`M432 ${sy + 30}H480M474 ${sy + 25}L480 ${sy + 30}L474 ${sy + 35}`, { fill: 'none', stroke: '@ink2', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }),
    f.text(160, sy + 50, 'stretch', { ...type.note, size: 10.5, fill: '@ink3', anchor: 'middle' }),
    f.text(420, sy - 24, 'sensory ending', { ...type.note, size: 10.5, fill: '@ink3', anchor: 'middle' }),
    f.text(484, sy - 44, 'trigger zone', { ...type.note, size: 10.5, fill: '@accent', anchor: 'middle' }),
    f.text(650, sy - 6, 'axon', { ...type.note, size: 10.5, fill: '@ink3', anchor: 'middle' }),
    f.text(742, sy - 58, 'terminals', { ...type.note, size: 10.5, fill: '@ink3', anchor: 'middle' }),
  ];

  return f.svg(
    {
      width: W,
      height: H,
      title: 'The four signals of a sensory neuron',
      desc: 'Top: a stretch receptor neuron, whose ending coils around a muscle fiber; its axon begins at a trigger zone and ends in terminals on a motor neuron. Below, for a weak and a strong stretch: the stretch itself; the receptor potential at the ending, a graded depolarization that is larger for the strong stretch and crosses a threshold; the action potentials, identical in size but more frequent for the strong stretch; and the release of transmitter at the terminals, which is graded again and larger for the strong stretch.',
    },
    strip,
    headerEls,
    plots,
    scale,
  );
}
