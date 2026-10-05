// Figure: Hebbian learning (Oja's rule) finds the dominant direction of its input.
// Simulated: 2-D inputs with a principal axis at 30 degrees; the weight vector
// starts in a random direction and is updated with dw = eta * y * (x - y * w).

import { rng, arrowHead } from './lib/geom.mjs';
import { type } from './lib/annotate.mjs';

function simulate() {
  const r = rng(3);
  const ang = (30 * Math.PI) / 180;
  const sample = () => {
    const a = r.normal() * 1.0;
    const b = r.normal() * 0.32;
    return [a * Math.cos(ang) - b * Math.sin(ang), a * Math.sin(ang) + b * Math.cos(ang)];
  };
  const xs = Array.from({ length: 260 }, sample);
  let w = [-0.08, 0.62];
  const tips = [w.slice()];
  const eta = 0.03;
  for (let k = 0; k < 900; k++) {
    const x = sample();
    const y = w[0] * x[0] + w[1] * x[1];
    w = [w[0] + eta * y * (x[0] - y * w[0]), w[1] + eta * y * (x[1] - y * w[1])];
    tips.push(w.slice());
  }
  return { xs, tips, ang };
}

export default function render(f) {
  const W = 680;
  const H = 370;
  const { xs, tips, ang } = simulate();
  const P = { cx: 180, cy: 192, s: 70 }; // scale: px per unit
  const X = (v) => P.cx + v[0] * P.s;
  const Y = (v) => P.cy - v[1] * P.s;
  const half = 2.4;

  const axis = [
    f.line(P.cx - half * P.s, P.cy, P.cx + half * P.s, P.cy, { stroke: '@rule', 'stroke-width': 1 }),
    f.line(P.cx, P.cy - half * P.s, P.cx, P.cy + half * P.s, { stroke: '@rule', 'stroke-width': 1 }),
    f.text(P.cx + half * P.s, P.cy + 14, 'input 1', { ...type.axis, size: 10.5, anchor: 'end', fill: '@ink3' }),
    f.text(P.cx + 6, P.cy - half * P.s + 8, 'input 2', { ...type.axis, size: 10.5, fill: '@ink3' }),
  ];
  const pc = [Math.cos(ang), Math.sin(ang)];
  const pcLine = f.line(X([-pc[0] * 2.4, -pc[1] * 2.4]), Y([-pc[0] * 2.4, -pc[1] * 2.4]), X([pc[0] * 2.4, pc[1] * 2.4]), Y([pc[0] * 2.4, pc[1] * 2.4]), {
    stroke: '@ink3',
    'stroke-width': 1.2,
    'stroke-dasharray': '5 4',
  });
  const dots = xs.filter((v) => Math.abs(v[0]) < half && Math.abs(v[1]) < half).map((v) => f.circle(X(v), Y(v), 2.4, { fill: '@ink3', opacity: 0.45 }));
  const trail = tips.filter((_, i) => i % 3 === 0).map((v, i) => `${i ? 'L' : 'M'}${X(v).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
  const snaps = [0, 40, 120, 900];
  const vec = (v, color, width) => {
    const end = [X(v), Y(v)];
    const d = [end[0] - P.cx, end[1] - P.cy];
    return [
      f.line(P.cx, P.cy, end[0] - d[0] * 0.08, end[1] - d[1] * 0.08, { stroke: '@halo', 'stroke-width': width + 3, 'stroke-linecap': 'round' }),
      f.line(P.cx, P.cy, end[0] - d[0] * 0.08, end[1] - d[1] * 0.08, { stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' }),
      f.polygon(arrowHead(end, d, 10, 0.8), { fill: color }),
    ];
  };
  const vectors = [vec(tips[snaps[0]], '@ink2', 2), vec(tips[snaps[3]], '@accentMark', 3)];
  const plot = [
    axis,
    dots,
    pcLine,
    f.path(trail, { fill: 'none', stroke: '@accentMark', 'stroke-width': 1.2, 'stroke-dasharray': '1 3', 'stroke-linecap': 'round' }),
    vectors,
    f.text(X(tips[0]) - 8, Y(tips[0]) - 6, 'weights at the start', { ...type.note, size: 11, anchor: 'end', fill: '@ink2', halo: true }),
    f.text(X(tips[snaps[3]]) + 10, Y(tips[snaps[3]]) + 4, 'after learning', { ...type.note, size: 11, fill: '@ink', weight: 650, halo: true }),
    f.text(X([pc[0] * 2.4, pc[1] * 2.4]) + 2, Y([pc[0] * 2.4, pc[1] * 2.4]) - 8, 'first principal component', { ...type.note, size: 10.5, anchor: 'end', fill: '@ink3', halo: true }),
  ];

  // Explanation
  const tx = 372;
  const lines = [
    { t: 'Oja’s rule', s: 13.5, w: 650, y: 66 },
    { t: 'Δw = η y (x − y w)', s: 15, w: 500, y: 98, mono: true },
    { t: 'η y x', s: 12, w: 650, y: 140 },
    { t: 'Hebbian growth: strengthens synapses', s: 11.5, w: 400, y: 158 },
    { t: 'whose input is active when the neuron fires', s: 11.5, w: 400, y: 173 },
    { t: '− η y² w', s: 12, w: 650, y: 206 },
    { t: 'decay: keeps the total weight bounded', s: 11.5, w: 400, y: 224 },
    { t: 'Result', s: 12, w: 650, y: 262 },
    { t: 'w turns to the direction along which', s: 11.5, w: 400, y: 280 },
    { t: 'the inputs vary most, with |w| = 1', s: 11.5, w: 400, y: 295 },
  ];
  const text = lines.map((l) =>
    f.text(tx, l.y, l.t, { size: l.s, weight: l.w, fill: l.w >= 600 ? '@ink' : '@ink2', family: l.mono ? 'JetBrains Mono, ui-monospace, monospace' : undefined }),
  );

  return f.svg(
    {
      width: W,
      height: H,
      title: 'Hebbian learning finds the dominant pattern in its input',
      desc: 'Left: a cloud of gray dots, input patterns to a neuron with two synapses, elongated along a dashed diagonal line, the first principal component. The neuron’s weight vector starts pointing in a different direction and, as Oja’s Hebbian rule is applied to successive inputs, rotates along a dotted trail until it lies on the principal component. Right: the rule, delta w equals eta times y times x minus y times w, with a Hebbian growth term and a decay term that keeps the weights bounded.',
    },
    plot,
    text,
  );
}
