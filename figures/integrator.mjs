// Figure: a recurrent circuit integrates. A linear rate model,
//   tau dx/dt = -x + w x + u(t),
// receives a brief input pulse (eye velocity). With w = 1 the output steps and
// holds (eye position); with w < 1 it decays; with w > 1 it runs away.

import { axon, synapse, soma } from './lib/circuit.mjs';
import { type } from './lib/annotate.mjs';
import { arrowHead } from './lib/geom.mjs';

function simulate(w, T = 2.4, dt = 0.001, tau = 0.1) {
  const pts = [];
  let x = 0;
  for (let t = 0; t <= T + 1e-9; t += dt) {
    const u = t > 0.3 && t < 0.42 ? 1 / 1.2 : 0; // area chosen so the tuned output steps to 1
    x += (dt / tau) * (-x + w * x + u);
    pts.push([t, x]);
  }
  return pts;
}

export default function render(f) {
  const W = 680;
  const H = 360;

  // A. Circuit ---------------------------------------------------------------------------------
  const a = [92, 150];
  const b = [176, 150];
  const r = 13;
  const circuit = [
    f.text(18, 30, 'A', { size: 13, weight: 700 }),
    f.text(36, 30, 'Circuit', { size: 13, weight: 650 }),
    // input burst
    axon(f, [[24, 236], [60, 200], [a[0] - 12, a[1] + 10]], 'neutral', { width: 2 }),
    synapse(f, [[24, 236], [60, 200], [a[0] - 12, a[1] + 10]], 'neutral', 'excitatory', 9),
    f.text(22, 254, 'velocity burst', { ...type.note, size: 11, fill: '@ink2' }),
    // mutual excitation (recurrence)
    axon(f, [[a[0] + 10, a[1] - 9], [134, 118], [b[0] - 10, b[1] - 9]], 'excitatory', { width: 2.2 }),
    synapse(f, [[a[0] + 10, a[1] - 9], [134, 118], [b[0] - 10, b[1] - 9]], 'excitatory', 'excitatory', 10),
    axon(f, [[b[0] - 10, b[1] + 9], [134, 182], [a[0] + 10, a[1] + 9]], 'excitatory', { width: 2.2 }),
    synapse(f, [[b[0] - 10, b[1] + 9], [134, 182], [a[0] + 10, a[1] + 9]], 'excitatory', 'excitatory', 10),
    soma(f, a[0], a[1], 'excitatory', r),
    soma(f, b[0], b[1], 'excitatory', r),
    f.text(134, 104, 'feedback w', { ...type.note, size: 11, anchor: 'middle', fill: '@accent', weight: 600 }),
    // output to motor neurons
    axon(f, [[b[0] + r, b[1]], [b[0] + 52, b[1]]], 'excitatory', { width: 2.2 }),
    f.polygon(arrowHead([b[0] + 62, b[1]], [1, 0], 10, 0.8), { fill: '@orange' }),
    f.text(b[0] + 30, b[1] + 26, 'eye position', { ...type.note, size: 11, anchor: 'middle', fill: '@ink2' }),
    f.text(b[0] + 30, b[1] + 40, 'to motor neurons', { ...type.note, size: 11, anchor: 'middle', fill: '@ink3' }),
  ];

  // B. Responses ---------------------------------------------------------------------------------
  const P = { x: 330, y: 70, w: 320, h: 220 };
  const T = 2.4;
  const px = (t) => P.x + (t / T) * P.w;
  const py = (v) => P.y + P.h - (v / 1.7) * (P.h - 20);
  // Stop drawing where a curve leaves the top of the plot (it keeps growing).
  const curve = (pts) => {
    const kept = [];
    for (const [i, p] of pts.entries()) {
      if (i % 6) continue;
      if (py(p[1]) < P.y) break;
      kept.push(p);
    }
    return kept.map(([t, v], i) => `${i ? 'L' : 'M'}${px(t).toFixed(1)} ${py(v).toFixed(1)}`).join('');
  };
  const leaky = simulate(0.82);
  const tuned = simulate(1.0);
  const unstable = simulate(1.12);
  const pulse = `M${px(0)} ${P.y - 18}H${px(0.3)}V${P.y - 34}H${px(0.42)}V${P.y - 18}H${px(T)}`;
  const responses = [
    f.text(P.x - 22, 30, 'B', { size: 13, weight: 700 }),
    f.text(P.x - 4, 30, 'Output after a brief input', { size: 13, weight: 650 }),
    f.path(pulse, { fill: 'none', stroke: '@ink3', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }),
    f.text(px(0.48), P.y - 22, 'input', { ...type.note, size: 10.5, fill: '@ink3' }),
    f.line(P.x, P.y + P.h, P.x + P.w, P.y + P.h, { stroke: '@rule2', 'stroke-width': 1 }),
    f.path(curve(leaky), { fill: 'none', stroke: '@ink3', 'stroke-width': 2 }),
    f.path(curve(unstable), { fill: 'none', stroke: '@ink3', 'stroke-width': 2 }),
    f.path(curve(tuned), { fill: 'none', stroke: '@accentMark', 'stroke-width': 2.6 }),
    f.text(P.x + P.w, py(1) - 8, 'w = 1: holds', { ...type.note, size: 11, anchor: 'end', fill: '@ink', weight: 650 }),
    f.text(px(0.98), P.y + 14, 'w > 1: runs away', { ...type.note, size: 11, anchor: 'start', fill: '@ink2' }),
    f.text(P.x + P.w, py(0.08) - 8, 'w < 1: drifts back', { ...type.note, size: 11, anchor: 'end', fill: '@ink2' }),
    f.text(P.x + P.w / 2, P.y + P.h + 32, 'time (seconds)', { ...type.axis, size: 10.5, anchor: 'middle', fill: '@ink3' }),
    ...[0, 1, 2].map((t) => f.text(px(t), P.y + P.h + 14, String(t), { ...type.axis, size: 10, anchor: 'middle', fill: '@ink3' })),
  ];

  return f.svg(
    {
      width: W,
      height: H,
      title: 'A recurrent circuit integrates',
      desc: 'A: two excitatory neurons excite each other with feedback strength w; a brief burst of input encoding eye velocity arrives, and the circuit sends its output, eye position, to motor neurons. B: output after the same brief input pulse for three feedback strengths. With w equal to one, the output steps up and holds its new level. With w less than one, it decays back toward rest. With w greater than one, it keeps growing and runs away.',
    },
    circuit,
    responses,
  );
}
