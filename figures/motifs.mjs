// Figure: six circuit motifs as small multiples.

import { axon, synapse, soma, legend } from './lib/circuit.mjs';
import { type } from './lib/annotate.mjs';

export default function render(f) {
  const W = 960;
  const H = 300;
  const pw = 152;
  const gap = 9.6;
  const top = 38;
  const r = 9;

  // Connection from one soma to another (stops at the target's edge).
  const link = (a, b, role, kind = 'excitatory', bend = 0) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const L = Math.hypot(dx, dy);
    const ux = dx / L;
    const uy = dy / L;
    const s = [a[0] + ux * (r + 1), a[1] + uy * (r + 1)];
    const e = [b[0] - ux * (r + 3), b[1] - uy * (r + 3)];
    const m = [(s[0] + e[0]) / 2 - uy * bend, (s[1] + e[1]) / 2 + ux * bend];
    const pts = bend ? [s, m, e] : [s, e];
    return [axon(f, pts, role, { width: 2 }), synapse(f, pts, role, kind, 9)];
  };
  const input = (b) => {
    const pts = [[b[0] - 38, b[1]], [b[0] - r - 3, b[1]]];
    return [axon(f, pts, 'neutral', { width: 2 }), synapse(f, pts, 'neutral', 'excitatory', 9)];
  };

  const panels = [
    {
      name: 'Divergence',
      note: 'broadcast a signal',
      draw: (x) => {
        const a = [x + 40, top + 76];
        const bs = [[x + 116, top + 30], [x + 116, top + 76], [x + 116, top + 122]];
        return [input(a), bs.map((b) => link(a, b, 'excitatory')), soma(f, ...a, 'excitatory', r), bs.map((b) => soma(f, ...b, 'excitatory', r))];
      },
    },
    {
      name: 'Convergence',
      note: 'combine signals',
      draw: (x) => {
        const as = [[x + 36, top + 30], [x + 36, top + 76], [x + 36, top + 122]];
        const b = [x + 116, top + 76];
        return [as.map((a) => link(a, b, 'excitatory')), as.map((a) => soma(f, ...a, 'excitatory', r)), soma(f, ...b, 'excitatory', r)];
      },
    },
    {
      name: 'Feed-forward excitation',
      note: 'relay, build hierarchies',
      draw: (x) => {
        const n = [[x + 46, top + 76], [x + 86, top + 76], [x + 126, top + 76]];
        return [input(n[0]), link(n[0], n[1], 'excitatory'), link(n[1], n[2], 'excitatory'), n.map((p) => soma(f, ...p, 'excitatory', r))];
      },
    },
    {
      name: 'Feed-forward inhibition',
      note: 'arbitrate between pathways',
      draw: (x) => {
        const a = [x + 40, top + 76];
        const b = [x + 120, top + 34];
        const i = [x + 84, top + 110];
        const c = [x + 124, top + 122];
        return [
          input(a),
          link(a, b, 'excitatory'),
          link(a, i, 'excitatory'),
          link(i, c, 'inhibitory', 'inhibitory'),
          soma(f, ...a, 'excitatory', r),
          soma(f, ...b, 'excitatory', r),
          soma(f, ...c, 'excitatory', r),
          soma(f, ...i, 'inhibitory', r - 1.5),
        ];
      },
    },
    {
      name: 'Feedback inhibition',
      note: 'stabilize, control gain',
      draw: (x) => {
        const a = [x + 66, top + 50];
        const i = [x + 110, top + 112];
        return [
          input(a),
          axon(f, [[a[0] + r + 1, a[1]], [a[0] + 56, a[1]]], 'excitatory', { width: 2 }),
          f.polygon([[a[0] + 62, a[1]], [a[0] + 54, a[1] - 5], [a[0] + 54, a[1] + 5]], { fill: '@orange' }),
          link(a, i, 'excitatory', 'excitatory', -16),
          link(i, a, 'inhibitory', 'inhibitory', -16),
          soma(f, ...a, 'excitatory', r),
          soma(f, ...i, 'inhibitory', r - 1.5),
        ];
      },
    },
    {
      name: 'Recurrent excitation',
      note: 'amplify, sustain activity',
      draw: (x) => {
        const n = [[x + 66, top + 46], [x + 112, top + 76], [x + 66, top + 112]];
        return [
          input(n[0]),
          link(n[0], n[1], 'excitatory', 'excitatory', -10),
          link(n[1], n[2], 'excitatory', 'excitatory', -10),
          link(n[2], n[0], 'excitatory', 'excitatory', -10),
          n.map((p) => soma(f, ...p, 'excitatory', r)),
        ];
      },
    },
  ];

  const out = panels.map((p, k) => {
    const x = 6 + k * (pw + gap);
    return [
      f.rect(x, 18, pw, 196, { rx: 10, fill: 'none', stroke: '@rule', 'stroke-width': 1 }),
      p.draw(x),
      f.text(x + pw / 2, 238, p.name, { ...type.part, size: 12.5, anchor: 'middle' }),
      f.text(x + pw / 2, 254, p.note, { ...type.note, fill: '@ink2', anchor: 'middle' }),
    ];
  });

  const key = legend(f, 250, 288, [{ role: 'excitatory', text: 'Excitatory neuron' }], { gap: 0 });
  const key2 = legend(f, 400, 288, [{ role: 'inhibitory', text: 'Inhibitory neuron' }], { gap: 0 });
  const key3 = legend(f, 550, 288, [{ kind: 'excitatory', text: 'Excitatory synapse' }], { gap: 0 });
  const key4 = legend(f, 710, 288, [{ kind: 'inhibitory', text: 'Inhibitory synapse' }], { gap: 0 });

  return f.svg(
    {
      width: W,
      height: H,
      title: 'Six circuit motifs',
      desc: 'Divergence: one neuron excites three. Convergence: three neurons excite one. Feed-forward excitation: a chain of three neurons. Feed-forward inhibition: a neuron excites one target directly and, through an inhibitory interneuron, inhibits a competing target. Feedback inhibition: a neuron excites an inhibitory interneuron that inhibits it back. Recurrent excitation: three neurons excite each other in a loop.',
    },
    out,
    key,
    key2,
    key3,
    key4,
  );
}
