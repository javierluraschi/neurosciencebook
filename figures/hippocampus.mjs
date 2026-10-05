// Figure: the hippocampal loop as a process diagram. Regions are nodes (with
// their proposed computational roles); named fiber pathways are the edges.

import { roundRect, arrowHead, smooth, sampleSpline } from './lib/geom.mjs';
import { type } from './lib/annotate.mjs';

export default function render(f) {
  const W = 680;
  const H = 392;
  const nodes = {
    ec: { x: 84, y: 92, w: 150, title: 'Entorhinal cortex', note: 'gateway to and from cortex', hue: 'violet' },
    dg: { x: 304, y: 92, w: 128, title: 'Dentate gyrus', note: 'pattern separation', hue: 'green' },
    ca3: { x: 500, y: 92, w: 128, title: 'CA3', note: 'associative memory', hue: 'orange' },
    ca1: { x: 500, y: 262, w: 128, title: 'CA1', note: 'compares and outputs', hue: 'blue' },
    sub: { x: 304, y: 262, w: 128, title: 'Subiculum', note: 'main output', hue: 'yellow' },
  };
  const hN = 58;
  const node = (n) => [
    f.path(roundRect(n.x, n.y, n.w, hN, 12), { fill: `@${n.hue}.tint`, stroke: `@${n.hue}.deep`, 'stroke-width': 1.3 }),
    f.text(n.x + n.w / 2, n.y + 25, n.title, { size: 13.5, weight: 650, anchor: 'middle' }),
    f.text(n.x + n.w / 2, n.y + 42, n.note, { ...type.note, size: 11, anchor: 'middle', fill: '@ink2' }),
  ];
  const arrow = (pts, { color = '@ink', width = 2.2 } = {}) => {
    const d = pts.length > 2 ? smooth(pts) : `M${pts[0][0]} ${pts[0][1]}L${pts[1][0]} ${pts[1][1]}`;
    const s = sampleSpline(pts, 1);
    const end = s[s.length - 1];
    const prev = s[Math.max(0, s.length - 6)];
    return [
      f.path(d, { fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
      f.polygon(arrowHead(end, [end[0] - prev[0], end[1] - prev[1]], 10, 0.8), { fill: color }),
    ];
  };
  const edgeLabel = (x, y, text, anchor = 'middle', color = '@ink2') => f.text(x, y, text, { ...type.note, size: 11.5, italic: true, anchor, fill: color, halo: true });

  const n = nodes;
  const midY = (o) => o.y + hN / 2;
  const edges = [
    // perforant path, mossy fibers, Schaffer collaterals, CA1 -> subiculum -> entorhinal cortex
    arrow([[n.ec.x + n.ec.w + 4, midY(n.ec)], [n.dg.x - 6, midY(n.dg)]]),
    edgeLabel((n.ec.x + n.ec.w + n.dg.x) / 2, midY(n.ec) - 24, 'perforant'),
    edgeLabel((n.ec.x + n.ec.w + n.dg.x) / 2, midY(n.ec) - 10, 'path'),
    arrow([[n.dg.x + n.dg.w + 4, midY(n.dg)], [n.ca3.x - 6, midY(n.ca3)]]),
    edgeLabel((n.dg.x + n.dg.w + n.ca3.x) / 2, midY(n.dg) - 24, 'mossy'),
    edgeLabel((n.dg.x + n.dg.w + n.ca3.x) / 2, midY(n.dg) - 10, 'fibers'),
    arrow([[n.ca3.x + n.ca3.w / 2, n.ca3.y + hN + 4], [n.ca1.x + n.ca1.w / 2, n.ca1.y - 6]]),
    edgeLabel(n.ca3.x + n.ca3.w / 2 + 10, (n.ca3.y + hN + n.ca1.y) / 2 + 4, 'Schaffer collaterals', 'start'),
    arrow([[n.ca1.x - 4, midY(n.ca1)], [n.sub.x + n.sub.w + 6, midY(n.sub)]]),
    (() => {
      const x0 = n.sub.x - 4;
      const y0 = midY(n.sub);
      const x1 = n.ec.x + n.ec.w / 2;
      const y1 = n.ec.y + hN + 8;
      const r = 14;
      return [
        f.path(`M${x0} ${y0}H${x1 + r}A${r} ${r} 0 0 1 ${x1} ${y0 - r}V${y1 + 4}`, { fill: 'none', stroke: '@ink', 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
        f.polygon(arrowHead([x1, y1 - 2], [0, -1], 10, 0.8), { fill: '@ink' }),
      ];
    })(),
    // CA3 recurrent collaterals
    arrow([[n.ca3.x + n.ca3.w - 30, n.ca3.y - 4], [n.ca3.x + n.ca3.w - 8, n.ca3.y - 34], [n.ca3.x + n.ca3.w + 22, n.ca3.y - 18], [n.ca3.x + n.ca3.w + 6, n.ca3.y + 10]], { color: '@accentMark', width: 2.6 }),
    edgeLabel(n.ca3.x + n.ca3.w - 50, n.ca3.y - 24, 'recurrent collaterals', 'end', '@accent'),
    // cortex in and out
    arrow([[14, n.ec.y + 18], [n.ec.x - 6, n.ec.y + 18]]),
    edgeLabel(14, n.ec.y - 10, 'from association cortex', 'start'),
    arrow([[n.ec.x - 4, n.ec.y + hN - 16], [14, n.ec.y + hN - 16]]),
    edgeLabel(14, n.ec.y + hN + 14, 'to neocortex', 'start'),
  ];

  return f.svg(
    {
      width: W,
      height: H,
      title: 'The hippocampal loop',
      desc: 'A process diagram of the hippocampal formation. Information from the association cortex enters the entorhinal cortex, which sends it along the perforant path to the dentate gyrus, then along the mossy fibers to CA3, whose neurons also excite one another through recurrent collaterals. Schaffer collaterals carry it to CA1, which projects to the subiculum, which returns it to the entorhinal cortex, and from there to the neocortex.',
    },
    Object.values(nodes).map(node),
    edges,
  );
}
