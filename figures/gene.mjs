// Figure: from gene to protein, drawn as a pipeline.

import { roundRect, arrowHead, smooth } from './lib/geom.mjs';
import { type } from './lib/annotate.mjs';

export default function render(f) {
  const W = 960;
  const H = 420;
  const exon = { fill: '@blue', stroke: '@blue.deep' };
  const exonSoft = { fill: '@blue.soft', stroke: '@blue.deep' };
  const block = (x, y, w, h, s) => f.path(roundRect(x, y - h / 2, w, h, 3), { ...s, 'stroke-width': 1 });
  const step = (x, y, n, text) => [
    f.circle(x, y, 10, { fill: '@ink' }),
    f.text(x, y + 4, String(n), { size: 11, weight: 700, anchor: 'middle', fill: '@surface' }),
    f.text(x + 16, y + 4.5, text, { size: 12.5, weight: 650 }),
  ];
  const down = (x, y0, y1) => [f.line(x, y0, x, y1 - 8, { stroke: '@ink2', 'stroke-width': 1.6 }), f.polygon(arrowHead([x, y1], [0, 1], 8, 0.8), { fill: '@ink2' })];

  // Gene on the DNA ------------------------------------------------------------------------------
  const gy = 108;
  const exons = [
    [300, 54],
    [420, 40],
    [530, 62],
  ];
  const dna = [
    f.line(40, gy - 4, 640, gy - 4, { stroke: '@ink3', 'stroke-width': 1.6 }),
    f.line(40, gy + 4, 640, gy + 4, { stroke: '@ink3', 'stroke-width': 1.6 }),
    // enhancer, promoter
    block(76, gy, 64, 18, { fill: '@violet.soft', stroke: '@violet.deep' }),
    block(222, gy, 58, 18, { fill: '@yellow.soft', stroke: '@yellow.deep' }),
    exons.map(([x, w]) => block(x, gy, w, 18, exon)),
    // transcription factors bound to the enhancer and the promoter
    f.circle(96, gy - 18, 8, { fill: '@violet', stroke: '@halo', 'stroke-width': 1 }),
    f.circle(112, gy - 20, 7, { fill: '@violet', stroke: '@halo', 'stroke-width': 1 }),
    f.circle(240, gy - 18, 8, { fill: '@yellow', stroke: '@halo', 'stroke-width': 1 }),
    f.circle(256, gy - 20, 7, { fill: '@yellow', stroke: '@halo', 'stroke-width': 1 }),
    // DNA looping: the enhancer reaches the promoter
    f.path(`M${112} ${gy - 30}C ${140} ${gy - 62} ${214} ${gy - 62} ${240} ${gy - 30}`, { fill: 'none', stroke: '@violet.deep', 'stroke-width': 1.3, 'stroke-dasharray': '3 3' }),
    // transcription start
    f.path(`M${294} ${gy - 12}V${gy - 28}H${316}`, { fill: 'none', stroke: '@ink', 'stroke-width': 1.6 }),
    f.polygon(arrowHead([324, gy - 28], [1, 0], 8, 0.8), { fill: '@ink' }),
    f.text(72, gy + 30, 'enhancer', { ...type.note, size: 11, fill: '@ink2' }),
    f.text(221, gy + 30, 'promoter', { ...type.note, size: 11, fill: '@ink2' }),
    f.text(300, gy + 30, 'exon 1', { ...type.note, size: 11, fill: '@ink2' }),
    f.text(366, gy + 30, 'intron', { ...type.note, size: 11, fill: '@ink3' }),
    f.text(420, gy + 30, 'exon 2', { ...type.note, size: 11, fill: '@ink2' }),
    f.text(472, gy + 30, 'intron', { ...type.note, size: 11, fill: '@ink3' }),
    f.text(530, gy + 30, 'exon 3', { ...type.note, size: 11, fill: '@ink2' }),
    f.text(176, gy - 58, 'transcription factors', { ...type.note, size: 11, fill: '@ink2', anchor: 'middle' }),
    f.text(40, 24, 'GENE (DNA)', { ...type.group, fill: '@ink3' }),
    // the transcribed region
    f.path(`M300 ${gy + 40}V${gy + 46}H592V${gy + 40}`, { fill: 'none', stroke: '@rule2', 'stroke-width': 1.2 }),
  ];

  // Pre-mRNA, then mature mRNA ----------------------------------------------------------------------
  const py = 222;
  const my = 306;
  const pre = [
    f.line(300, py, 592, py, { stroke: '@blue.deep', 'stroke-width': 1.6 }),
    exons.map(([x, w]) => block(x, py, w, 14, exonSoft)),
    f.text(604, py + 4, 'pre-mRNA', { ...type.note, size: 11.5, fill: '@ink2' }),
  ];
  const matureX = 330;
  const mature = [
    block(matureX, my, 54, 14, exonSoft),
    block(matureX + 54, my, 40, 14, exonSoft),
    block(matureX + 94, my, 62, 14, exonSoft),
    f.text(matureX + 166, my + 4, 'mRNA', { ...type.note, size: 11.5, fill: '@ink2' }),
    // alternative splice: exon 2 skipped
    block(matureX, my + 34, 54, 12, exonSoft),
    block(matureX + 54, my + 34, 62, 12, exonSoft),
    f.text(matureX + 126, my + 38, 'alternative mRNA (exon 2 skipped)', { ...type.note, size: 10.5, fill: '@ink3' }),
  ];

  // Nucleus boundary, export, ribosome, protein -------------------------------------------------------
  const nx = 690;
  const cytoplasm = [
    f.line(nx, 22, nx, H - 20, { stroke: '@outline', 'stroke-width': 1.4, 'stroke-dasharray': '6 5' }),
    f.text(nx - 8, H - 26, 'nucleus', { ...type.note, size: 11, anchor: 'end', fill: '@ink3' }),
    f.text(nx + 8, H - 26, 'cytoplasm', { ...type.note, size: 11, fill: '@ink3' }),
    // export arrow
    f.path(`M${matureX + 166 + 34} ${my}C ${nx - 20} ${my} ${nx + 10} ${my - 10} ${nx + 40} ${my - 50}`, { fill: 'none', stroke: '@ink2', 'stroke-width': 1.6 }),
    f.polygon(arrowHead([nx + 44, my - 56], [0.6, -0.8], 8, 0.8), { fill: '@ink2' }),
    // mRNA in the cytoplasm with a ribosome
    f.line(nx + 40, 196, nx + 236, 196, { stroke: '@blue.deep', 'stroke-width': 3, 'stroke-linecap': 'round' }),
    f.path(roundRect(nx + 92, 166, 64, 26, 13), { fill: '@tissue3', stroke: '@outline', 'stroke-width': 1 }),
    f.path(roundRect(nx + 84, 194, 80, 32, 15), { fill: '@tissue3', stroke: '@outline', 'stroke-width': 1 }),
    f.text(nx + 124, 246, 'ribosome', { ...type.note, size: 11, fill: '@ink2', anchor: 'middle' }),
    // growing protein chain
    ...Array.from({ length: 9 }, (_, i) => {
      const t = i / 8;
      const x = nx + 122 + Math.sin(t * 5) * 26 + t * 60;
      const y = 160 - t * 100;
      return f.circle(x, y, 6, { fill: '@orange', stroke: '@halo', 'stroke-width': 1.2 });
    }),
    f.text(nx + 196, 70, 'protein', { size: 12.5, weight: 650 }),
  ];

  const steps = [
    step(40, 172, 1, 'Transcription'),
    f.text(56, 189, 'RNA copy of the gene', { ...type.note, size: 11, fill: '@ink2' }),
    down(446, gy + 46, py - 14),
    step(40, 264, 2, 'Splicing'),
    f.text(56, 281, 'introns removed', { ...type.note, size: 11, fill: '@ink2' }),
    down(446, py + 10, my - 12),
    step(nx + 20, 300, 3, 'Export'),
    step(nx + 20, 120, 4, 'Translation'),
  ];

  return f.svg(
    {
      width: W,
      height: H,
      title: 'From gene to protein',
      desc: 'A gene on the DNA has regulatory regions — an enhancer and a promoter — bound by transcription factors, and a transcribed region of three exons separated by introns. Step 1, transcription, makes an RNA copy, the pre-messenger RNA, containing exons and introns. Step 2, splicing, removes the introns and joins the exons into messenger RNA; an alternative splice can skip exon 2. Step 3, the messenger RNA is exported from the nucleus to the cytoplasm. Step 4, a ribosome translates it into a chain of amino acids, a protein.',
    },
    dna,
    pre,
    mature,
    cytoplasm,
    steps,
  );
}
