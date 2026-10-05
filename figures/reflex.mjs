// Figure: the knee-jerk (stretch) reflex as a control loop.
//
// The body is drawn as mechanics, not anatomy: the knee is a hinge joint driven
// by two antagonistic linear actuators (quadriceps and hamstring), the muscle
// spindle is a stretch sensor in parallel with the extensor, and the spinal cord
// is the controller that closes the loop.

import { smooth, taper, arrowHead, roundRect } from './lib/geom.mjs';
import { ROLE, axon, synapse, soma, legend } from './lib/circuit.mjs';
import { leaderLabel, groupLabel, type } from './lib/annotate.mjs';

export default function render(f) {
  const W = 960;
  const H = 470;

  // Mechanics: hinge, links, actuators, sensor ------------------------------------------------
  const K = [126, 214]; // knee joint
  const Hp = [404, 214]; // hip joint (fixed)
  const footEnd = [126, 410];
  const link = (a, b) => f.path(taper([a, b], 13, 13), { fill: '@tissue2', stroke: '@outline', 'stroke-width': 1.1 });
  const pivot = (p) => [f.circle(p[0], p[1], 8.5, { fill: '@surface', stroke: '@outline', 'stroke-width': 1.6 }), f.circle(p[0], p[1], 2.4, { fill: '@outline' })];
  const actuator = (x0, x1, y, name) => [
    f.path(roundRect(x0, y - 15, x1 - x0, 30, 9), { fill: '@tissue', stroke: '@outline', 'stroke-width': 1.2 }),
    // stroke marks suggesting a contractile element
    ...Array.from({ length: 9 }, (_, i) => f.line(x0 + 14 + i * ((x1 - x0 - 28) / 8), y - 8, x0 + 14 + i * ((x1 - x0 - 28) / 8), y + 8, { stroke: '@rule2', 'stroke-width': 1 })),
    f.text((x0 + x1) / 2, y + 4.5, name, { size: 12, weight: 650, anchor: 'middle', halo: true, haloWidth: 5 }),
  ];
  const ground = (x, y) => [
    f.line(x + 10, y - 26, x + 10, y + 26, { stroke: '@outline', 'stroke-width': 1.6 }),
    ...Array.from({ length: 6 }, (_, i) => f.line(x + 10, y - 22 + i * 9, x + 20, y - 30 + i * 9, { stroke: '@outline', 'stroke-width': 1 })),
  ];
  const cable = (pts) => f.path(smooth(pts), { fill: 'none', stroke: '@outline', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });

  const qY = 160;
  const hY = 268;
  const mechanics = [
    ground(Hp[0], Hp[1]),
    link(K, Hp),
    link(K, footEnd),
    // struts from the actuators to the upper link, near the hip
    f.line(352, qY + 15, 372, Hp[1] - 7, { stroke: '@outline', 'stroke-width': 2 }),
    f.line(352, hY - 15, 372, Hp[1] + 7, { stroke: '@outline', 'stroke-width': 2 }),
    // tendons: the extensor's runs over the kneecap, which acts as a pulley
    cable([[176, qY], [128, qY + 2], [104, qY + 16], [96, 196], [100, 232], [114, 252]]),
    cable([[176, hY], [146, hY + 6], [136, hY + 14]]),
    f.circle(106, 184, 10, { fill: '@surface', stroke: '@outline', 'stroke-width': 1.6 }),
    actuator(176, 352, qY, 'Quadriceps'),
    actuator(176, 352, hY, 'Hamstring'),
    pivot(K),
    pivot(Hp),
    // stretch sensor in parallel with the extensor
    f.line(214, qY - 15, 214, 128, { stroke: '@aqua.deep', 'stroke-width': 1.4 }),
    f.line(314, qY - 15, 314, 128, { stroke: '@aqua.deep', 'stroke-width': 1.4 }),
    f.path('M214 128H234l6 -8l10 16l10 -16l10 16l10 -16l10 16l6 -8H314', { fill: 'none', stroke: '@aqua.deep', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }),
    f.circle(264, 128, 5.5, { fill: ROLE.sensory.fill, stroke: '@halo', 'stroke-width': 1.5 }),
    // tap input and the resulting extension
    f.line(40, 236, 86, 230, { stroke: '@ink', 'stroke-width': 2, 'stroke-linecap': 'round' }),
    f.polygon(arrowHead([96, 229], [10, -1.2], 10, 0.8), { fill: '@ink' }),
    f.path(smooth([[118, 392], [86, 380], [62, 356]]), { fill: 'none', stroke: '@ink3', 'stroke-width': 1.6, 'stroke-linecap': 'round' }),
    f.polygon(arrowHead([58, 350], [-6, -8], 9, 0.8), { fill: '@ink3' }),
  ];

  // Controller: spinal cord cross-section (dorsal side up) --------------------------------------
  const C = [694, 214];
  const [cx, cy] = C;
  const white = smooth(
    [[cx - 128, cy - 8], [cx - 100, cy - 74], [cx - 34, cy - 98], [cx + 34, cy - 98], [cx + 100, cy - 74], [cx + 128, cy - 8], [cx + 104, cy + 64], [cx + 34, cy + 94], [cx - 34, cy + 94], [cx - 104, cy + 64]],
    { closed: true },
  );
  const half = [
    [0, -16], [-14, -30], [-20, -56], [-28, -80], [-44, -82], [-46, -56], [-40, -28], [-56, -4],
    [-74, 20], [-82, 46], [-66, 72], [-36, 74], [-18, 48], [-8, 30], [0, 26],
  ];
  const butterfly = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [cx + x, cy + y]);
  const cord = [
    f.path(white, { fill: '@tissue', stroke: '@outline', 'stroke-width': 1.2 }),
    f.path(smooth(butterfly, { closed: true }), { fill: '@tissue3', stroke: 'none', opacity: 0.9 }),
    f.circle(cx, cy + 4, 2.6, { fill: '@surface' }),
  ];

  // Neurons --------------------------------------------------------------------------------------
  const drg = [560, 92];
  const inh = [cx - 36, cy + 2];
  const ex = [cx - 62, cy + 44];
  const fl = [cx - 32, cy + 56];
  const entry = [cx - 40, cy - 90];
  const branch = [cx - 38, cy - 64];
  const sensoryIn = [[264, 122], [300, 88], [400, 72], [500, 80], [drg[0] - 12, drg[1]]];
  const sensoryCord = [[drg[0] + 12, drg[1]], [606, 100], entry, branch];
  const toEx = [branch, [cx - 58, cy - 20], [cx - 66, cy + 14], [ex[0] - 2, ex[1] - 12]];
  const toInh = [branch, [cx - 42, cy - 30], [inh[0] - 2, inh[1] - 10]];
  const up = [branch, [cx - 24, cy - 84], [cx - 16, cy - 120], [cx - 14, cy - 160]];
  const inhToFl = [[inh[0] + 3, inh[1] + 8], [inh[0] + 4, inh[1] + 26], [fl[0] - 1, fl[1] - 11]];
  const exOut = [[ex[0] - 8, ex[1] + 6], [cx - 96, cy + 70], [540, 250], [470, 150], [400, 128], [338, 142]];
  const flOut = [[fl[0] - 6, fl[1] + 8], [cx - 72, cy + 92], [560, 310], [440, 300], [372, 294], [338, 284]];

  const neurons = [
    axon(f, sensoryIn, 'sensory', { width: 2.6 }),
    axon(f, sensoryCord, 'sensory', { width: 2.6 }),
    axon(f, up, 'sensory', { width: 2.2 }),
    axon(f, toEx, 'sensory', { width: 2.2 }),
    axon(f, toInh, 'sensory', { width: 2.2 }),
    synapse(f, toEx, 'sensory', 'excitatory'),
    synapse(f, toInh, 'sensory', 'excitatory'),
    axon(f, exOut, 'excitatory', { width: 2.6 }),
    axon(f, flOut, 'excitatory', { width: 2.6 }),
    synapse(f, exOut, 'excitatory', 'excitatory', 10),
    synapse(f, flOut, 'excitatory', 'excitatory', 10),
    axon(f, inhToFl, 'inhibitory', { width: 2.2 }),
    synapse(f, inhToFl, 'inhibitory', 'inhibitory', 10),
    soma(f, ex[0], ex[1], 'excitatory', 11),
    soma(f, fl[0], fl[1], 'excitatory', 10),
    soma(f, inh[0], inh[1], 'inhibitory', 8),
    f.path(smooth([[drg[0] - 24, drg[1]], [drg[0] - 8, drg[1] - 15], [drg[0] + 12, drg[1] - 15], [drg[0] + 24, drg[1]], [drg[0] + 10, drg[1] + 15], [drg[0] - 10, drg[1] + 15]], { closed: true }), {
      fill: '@aqua.tint',
      stroke: '@aqua.deep',
      'stroke-width': 1,
    }),
    f.path(taper([[drg[0], drg[1] - 1], [drg[0], drg[1] - 8]], 2, 2), { fill: ROLE.sensory.fill }),
    soma(f, drg[0], drg[1] - 9, 'sensory', 6.5),
    f.polygon([[cx - 14, cy - 170], [cx - 19, cy - 158], [cx - 9, cy - 158]], { fill: ROLE.sensory.fill }),
  ];

  const labels = [
    groupLabel(f, 30, 20, 'Mechanics: the knee'),
    groupLabel(f, cx - 128, 20, 'Controller: the spinal cord'),
    leaderLabel(f, { text: 'Muscle spindle', x: 186, y: 66, anchor: [258, 124], side: 'above', sub: 'stretch sensor' }),
    f.text(176 - 10, qY + 4, '+', { size: 17, weight: 700, anchor: 'end' }),
    f.text(176 - 10, hY + 4, '−', { size: 17, weight: 700, anchor: 'end' }),
    f.text(264, qY + 34, 'extensor: contracts', { ...type.note, size: 11, fill: '@ink2', anchor: 'middle' }),
    f.text(264, hY + 34, 'flexor: relaxes', { ...type.note, size: 11, fill: '@ink2', anchor: 'middle' }),
    leaderLabel(f, { text: 'Knee joint', x: 166, y: 222, anchor: [K[0] + 9, K[1]], side: 'right' }),
    leaderLabel(f, { text: 'Kneecap', x: 60, y: 150, anchor: [106, 176], side: 'above', sub: 'a pulley for the tendon' }),
    f.text(30, 252, 'Tap', { ...type.label, weight: 650 }),
    f.text(126, 432, 'foot', { ...type.note, size: 11.5, fill: '@ink3', anchor: 'middle' }),
    f.text(46, 336, 'kick', { ...type.note, size: 11.5, fill: '@ink3', anchor: 'middle' }),
    f.text(424, 206, 'hip', { ...type.note, size: 11.5, fill: '@ink3' }),
    leaderLabel(f, { text: 'Dorsal root ganglion', x: 540, y: 50, anchor: [554, 80], side: 'above' }),
    f.text(cx - 2, cy - 166, 'To the brain', { ...type.label, halo: true }),
    leaderLabel(f, { text: 'Sensory neuron', x: 400, y: 50, anchor: [400, 72], side: 'above' }),
    leaderLabel(f, { text: 'Inhibitory interneuron', x: 830, y: 196, anchor: [inh[0] + 9, inh[1]], side: 'right' }),
    leaderLabel(f, { text: 'Extensor motor neuron', x: 830, y: 252, anchor: [ex[0] + 12, ex[1]], side: 'right' }),
    leaderLabel(f, { text: 'Flexor motor neuron', x: 830, y: 300, anchor: [fl[0] + 11, fl[1] + 4], side: 'right' }),
    leaderLabel(f, { text: 'Spinal cord', x: 806, y: 82, anchor: [778, 140], side: 'above' }),
  ];

  const key = legend(f, 560, 400, [
    { role: 'sensory', text: 'Sensory neuron' },
    { role: 'excitatory', text: 'Motor neuron' },
    { role: 'inhibitory', text: 'Inhibitory interneuron' },
  ]);
  const key2 = legend(f, 760, 400, [
    { kind: 'excitatory', text: 'Excitatory synapse' },
    { kind: 'inhibitory', text: 'Inhibitory synapse' },
  ]);

  return f.svg(
    {
      width: W,
      height: H,
      title: 'The knee-jerk reflex as a control loop',
      desc: 'Left, the mechanics: the knee is a hinge between two links, driven by two opposing linear actuators, the quadriceps above (extensor) and the hamstring below (flexor). The quadriceps tendon runs over the kneecap like a cable over a pulley. A stretch sensor, the muscle spindle, sits in parallel with the quadriceps. Right, the controller: a tap on the tendon stretches the quadriceps and its spindle; a sensory neuron, with its cell body in the dorsal root ganglion, carries the signal into the spinal cord, where it excites the quadriceps motor neuron directly, so the quadriceps contracts and the leg extends, and excites an inhibitory interneuron that inhibits the hamstring motor neuron, so the hamstring relaxes. A branch of the sensory neuron ascends to the brain.',
    },
    mechanics,
    cord,
    neurons,
    labels,
    key,
    key2,
  );
}
