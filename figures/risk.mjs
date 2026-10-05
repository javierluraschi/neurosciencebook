// Figure: lifetime risk of schizophrenia by relationship to an affected person.
// Data: pooled European family and twin studies, Gottesman (1991), figure 10.
// Bars use an ordinal ramp by the fraction of genes shared.

import { type } from './lib/annotate.mjs';

const DATA = [
  { who: 'General population', shared: '—', risk: 1, k: 0 },
  { who: 'Spouses of patients', shared: '0%', risk: 2, k: 0 },
  { who: 'First cousins', shared: '12.5%', risk: 2, k: 1 },
  { who: 'Uncles and aunts', shared: '25%', risk: 2, k: 2 },
  { who: 'Nephews and nieces', shared: '25%', risk: 4, k: 2 },
  { who: 'Grandchildren', shared: '25%', risk: 5, k: 2 },
  { who: 'Half siblings', shared: '25%', risk: 6, k: 2 },
  { who: 'Parents', shared: '50%', risk: 6, k: 3 },
  { who: 'Siblings', shared: '50%', risk: 9, k: 3 },
  { who: 'Children', shared: '50%', risk: 13, k: 3 },
  { who: 'Fraternal twins', shared: '50%', risk: 17, k: 3 },
  { who: 'Identical twins', shared: '100%', risk: 48, k: 4 },
];
const RAMP = ['@rule2', '@blue.soft', '@blue.mid', '@blue', '@blue.deep'];

export default function render(f) {
  const W = 680;
  const H = 420;
  const x0 = 236;
  const x1 = 640;
  const top = 62;
  const pitch = 26;
  const bar = 15;
  const sx = (v) => x0 + (v / 50) * (x1 - x0);

  const grid = [0, 10, 20, 30, 40, 50].map((v) => [
    f.line(sx(v), top - 10, sx(v), top + DATA.length * pitch - 6, { stroke: v ? '@rule' : '@rule2', 'stroke-width': 1 }),
    f.text(sx(v), top + DATA.length * pitch + 10, `${v}%`, { ...type.axis, size: 10.5, anchor: 'middle', fill: '@ink3' }),
  ]);
  const rows = DATA.map((d, i) => {
    const y = top + i * pitch;
    const w = sx(d.risk) - x0;
    // 4px rounded data end, square at the baseline
    const r = Math.min(4, w / 2);
    const path = `M${x0} ${y}H${x0 + w - r}A${r} ${r} 0 0 1 ${x0 + w} ${y + r}V${y + bar - r}A${r} ${r} 0 0 1 ${x0 + w - r} ${y + bar}H${x0}Z`;
    return [
      f.text(16, y + 11.5, d.who, { size: 12, weight: d.k === 4 ? 650 : 500 }),
      f.text(x0 - 12, y + 11.5, d.shared, { size: 11.5, weight: 500, anchor: 'end', fill: '@ink2' }),
      f.path(path, { fill: RAMP[d.k] }),
      f.text(x0 + w + 6, y + 11.5, `${d.risk}%`, { size: 11.5, weight: 600, fill: '@ink' }),
    ];
  });

  return f.svg(
    {
      width: W,
      height: H,
      title: 'Lifetime risk of schizophrenia by relationship to an affected person',
      desc: 'Horizontal bar chart. General population 1%; spouses of patients, who share no extra genes, 2%; first cousins, sharing 12.5% of genes, 2%; uncles and aunts 2%, nephews and nieces 4%, grandchildren 5%, and half siblings 6%, all sharing 25%; parents 6%, siblings 9%, children 13%, and fraternal twins 17%, all sharing 50%; identical twins, sharing 100%, 48%.',
    },
    f.text(16, 30, 'RELATIONSHIP', { ...type.group, fill: '@ink3' }),
    f.text(x0 - 12, 30, 'GENES SHARED', { ...type.group, anchor: 'end', fill: '@ink3' }),
    f.text(x0, 30, 'LIFETIME RISK', { ...type.group, fill: '@ink3' }),
    grid,
    rows,
  );
}
