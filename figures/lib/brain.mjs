// Shared anatomical geometry, so every figure draws the same brain.
//
// Midsagittal view, front (rostral) to the left, in a 960-unit-wide frame.
// Proportions follow an adult midsagittal section at about 2.8 units per mm
// (frontal pole to occipital pole ≈ 170 mm). Outlines are smooth closed
// curves through control points (Catmull-Rom).

import { smooth, sampleClosed, sampleSpline, clipPolygon, polyPath, scallop, taper, dist, lerp, add, sub, mul, norm } from './geom.mjs';

const S = (pts) => smooth(pts, { closed: true });
const O = (pts) => smooth(pts, { closed: false });

// --------------------------------------------------------------- outlines --

const cerebrum = [
  [250, 218], [256, 168], [280, 120], [322, 80], [380, 52], [450, 39], [522, 38], [590, 50], [648, 78],
  [692, 120], [718, 172], [729, 222], [724, 248], [706, 262], [668, 266], [620, 262], [580, 256], [554, 250],
  [534, 254], [510, 260], [480, 263], [458, 270], [446, 284], [420, 292], [390, 296], [358, 292], [322, 282],
  [284, 262], [260, 242],
];

const corpusCallosum = [
  [372, 238], [358, 228], [350, 206], [356, 184], [376, 168], [410, 158], [460, 153], [510, 155], [546, 166],
  [568, 184], [573, 204], [561, 222], [541, 226], [526, 214], [508, 197], [470, 187], [424, 188], [394, 197],
  [380, 212], [381, 228], [389, 238],
];

const thalamus = [[420, 232], [432, 214], [462, 205], [500, 207], [526, 220], [531, 240], [514, 256], [476, 261], [440, 255]];
const hypothalamus = [[392, 264], [404, 251], [426, 250], [446, 258], [456, 272], [451, 287], [430, 293], [408, 295], [394, 287], [388, 275]];
const pineal = [[538, 246], [550, 239], [563, 244], [553, 252]];

// Brain stem as one continuous column: front surface top -> bottom, then back surface bottom -> top.
const brainStem = [
  [452, 262], [458, 284], [452, 306], [436, 318], [424, 340], [424, 364], [436, 384], [452, 396], [458, 418],
  [468, 436], [478, 462], [488, 490],
  [526, 490], [528, 466], [526, 440], [523, 418], [522, 396], [522, 370], [526, 340], [534, 318], [544, 305],
  [551, 293], [547, 281], [553, 268], [548, 256], [536, 252], [500, 256], [470, 258],
];

const spinalCord = [[488, 486], [526, 486], [526, 520], [527, 568], [493, 568], [491, 520]];

const fourthVentricle = [[534, 321], [550, 337], [568, 356], [548, 380], [533, 410], [525, 428], [522, 398], [522, 362], [527, 338]];

const cerebellum = [
  [540, 312], [566, 290], [606, 276], [650, 276], [690, 290], [712, 318], [718, 352], [706, 388], [680, 414],
  [642, 432], [598, 438], [566, 428], [548, 410], [544, 392], [558, 372], [570, 356], [556, 336],
];

// ----------------------------------------------------------------- export --

export const sagittal = {
  cerebrum: S(cerebrum),
  cerebrumPoints: cerebrum,
  sulci: [
    // cingulate sulcus with its marginal ramus
    O([[330, 262], [321, 226], [330, 186], [352, 156], [390, 136], [446, 127], [500, 126], [548, 131], [582, 136], [597, 116], [603, 88], [606, 56]]),
    // paracentral sulcus
    O([[438, 127], [444, 98], [450, 64]]),
    // central sulcus reaching the medial surface
    O([[520, 39], [526, 58], [534, 74]]),
    // parieto-occipital sulcus
    O([[618, 240], [628, 214], [646, 182], [660, 150], [676, 118], [684, 104]]),
    // calcarine sulcus
    O([[612, 244], [640, 236], [670, 232], [700, 230], [718, 232]]),
    // cuneus and lingual hints
    O([[652, 210], [676, 196], [700, 196]]),
    O([[640, 254], [668, 252], [694, 252]]),
    // subparietal sulcus
    O([[562, 158], [586, 160], [604, 172], [614, 190]]),
    // precentral and frontal hints on the medial surface
    O([[372, 120], [392, 96], [400, 70]]),
    O([[300, 176], [316, 150], [336, 128]]),
    // superior rostral sulcus
    O([[270, 214], [278, 176], [298, 140], [326, 112]]),
  ],
  corpusCallosum: S(corpusCallosum),
  fornix: O([[530, 220], [502, 206], [462, 200], [424, 205], [400, 222], [397, 246], [410, 268], [440, 284]]),
  thalamus: S(thalamus),
  hypothalamus: S(hypothalamus),
  mammillary: [446, 286],
  opticChiasm: S([[374, 296], [388, 290], [400, 296], [392, 302], [378, 302]]),
  pituitaryStalk: O([[402, 294], [405, 304], [407, 312]]),
  pituitary: S([[396, 316], [408, 311], [421, 316], [419, 328], [406, 332], [396, 326]]),
  pineal: S(pineal),
  spinalCord: S(spinalCord),
  fourthVentricle: S(fourthVentricle),
  aqueduct: O([[506, 258], [516, 280], [524, 302], [530, 320]]),
  tectumLine: O([[547, 281], [536, 284], [530, 290]]),
};

/** Brain stem split into midbrain, pons, and medulla, tiling one outline. */
export function brainStemParts() {
  const poly = sampleClosed(brainStem, 2);
  const band = (top, bottom) => [top[0], top[1], bottom[1], bottom[0]];
  const cut1 = [[380, 302], [600, 322]]; // midbrain | pons (superior pontine sulcus)
  const cut2 = [[380, 392], [600, 398]]; // pons | medulla (inferior pontine sulcus)
  const top = [[380, 150], [600, 150]];
  const bottom = [[380, 500], [600, 500]];
  return {
    outline: polyPath(poly),
    midbrain: polyPath(clipPolygon(poly, band(top, cut1))),
    pons: polyPath(clipPolygon(poly, band(cut1, cut2))),
    medulla: polyPath(clipPolygon(poly, band(cut2, bottom))),
  };
}

/** Cerebellum with scalloped folia and a branching white-matter core (arbor vitae). */
export function cerebellumDrawing() {
  const poly = sampleClosed(cerebellum, 1.5);
  // Scallop only the outer surface, from the front of the superior surface to the tonsil.
  const nearest = (q) => poly.reduce((best, p, i) => (dist(p, q) < dist(poly[best], q) ? i : best), 0);
  const L = [0];
  for (let i = 1; i < poly.length; i++) L.push(L[i - 1] + dist(poly[i - 1], poly[i]));
  const total = L[L.length - 1] + dist(poly[poly.length - 1], poly[0]);
  const from = L[nearest([566, 290])] / total;
  const to = L[nearest([566, 428])] / total;
  const outline = polyPath(scallop(poly, { period: 21, amplitude: 4.2, from, to }));

  // Arbor vitae: a trunk near the fastigium branching toward the folia.
  const root = [596, 357];
  const branches = [];
  const n = 9;
  for (let k = 0; k < n; k++) {
    const t = from + ((to - from) * (k + 0.5)) / n;
    const idx = L.findIndex((v) => v / total >= t);
    const target = poly[Math.max(0, idx)];
    const tip = lerp(root, target, 0.78);
    const mid = lerp(root, target, 0.5);
    branches.push(taper([root, lerp(root, target, 0.25), mid, tip], 6.5, 1.6));
    // two twigs splitting toward the neighbouring folia
    for (const s of [-1, 1]) {
      const t2 = t + (s * (to - from)) / n / 2.6;
      const idx2 = L.findIndex((v) => v / total >= t2);
      const target2 = poly[Math.max(0, idx2)];
      const twigEnd = lerp(root, target2, 0.86);
      branches.push(taper([lerp(root, target, 0.6), lerp(lerp(root, target, 0.6), twigEnd, 0.5), twigEnd], 2.2, 0.7));
    }
  }
  return { outline, arbor: branches, root };
}

// ------------------------------------------------------------ lateral view --
// Left hemisphere seen from the side, front to the left, same scale as the
// midsagittal view. Lobes tile the outline exactly: they are assembled from
// arcs of one sampled outline and the boundary curves between them.

const lateralOutline = [
  [228, 236], [236, 178], [266, 124], [312, 86], [372, 60], [442, 46], [514, 44], [582, 54], [640, 78],
  [684, 114], [712, 162], [726, 214], [722, 254], [706, 288], [668, 316], [612, 336], [548, 350], [480, 356],
  [420, 352], [372, 340], [340, 322], [330, 302], [338, 288], [316, 284], [288, 276], [258, 262],
];

function sampleCurve(points, step = 2) {
  return sampleSpline(points, step);
}

export function lateralDrawing() {
  // A subtle scallop on the top and back gives the outline the texture of gyri.
  let outline = sampleClosed(lateralOutline, 1.5);
  const idx = (q) => outline.reduce((best, p, i) => (dist(p, q) < dist(outline[best], q) ? i : best), 0);
  {
    const L = [0];
    for (let i = 1; i < outline.length; i++) L.push(L[i - 1] + dist(outline[i - 1], outline[i]));
    const total = L[L.length - 1];
    outline = scallop(outline, { period: 38, amplitude: 3.2, shape: 'wave', from: L[idx([232, 196])] / total, to: L[idx([700, 296])] / total });
  }
  const arc = (i, j) => (i <= j ? outline.slice(i, j + 1) : [...outline.slice(i), ...outline.slice(0, j + 1)]);

  const iCtop = idx([520, 44]);
  const iPre = idx([636, 328]);
  const iPO = idx([652, 84]);
  const iSyl = idx([338, 288]);
  const P = (i) => outline[i];

  // Boundary curves
  const J1 = [458, 252]; // central sulcus meets the lateral fissure
  const E = [566, 212]; // end of the lateral fissure (before the ascending ramus)
  const J2 = [646, 238]; // temporo-parietal line meets the parieto-occipital line
  const central = sampleCurve([
    P(iCtop), [513, 62], [509, 80], [501, 96], [499, 114], [491, 130], [489, 150], [481, 166], [477, 186], [469, 202], [467, 222], [459, 238], J1,
  ]);
  const fissure = sampleCurve([P(iSyl), [372, 280], [410, 268], J1, [500, 240], [536, 226], E]);
  const tp = sampleCurve([E, [600, 222], J2]);
  const po = sampleCurve([P(iPO), [652, 130], [648, 186], J2, [642, 290], P(iPre)]);
  const split = (curve, q) => {
    const k = curve.reduce((best, p, i) => (dist(p, q) < dist(curve[best], q) ? i : best), 0);
    return [curve.slice(0, k + 1), curve.slice(k)];
  };
  const [fissA, fissB] = split(fissure, J1); // Sylvian point -> J1, J1 -> E
  const [poTop, poBottom] = split(po, J2); // PO notch -> J2, J2 -> preoccipital notch
  const rev = (a) => [...a].reverse();

  const lobes = {
    frontal: [...arc(iSyl, iCtop), ...central, ...rev(fissA)],
    parietal: [...arc(iCtop, iPO), ...poTop, ...rev(tp), ...rev(fissB), ...rev(central)],
    occipital: [...arc(iPO, iPre), ...rev(po)],
    temporal: [...arc(iPre, iSyl), ...fissA, ...fissB, ...tp, ...poBottom],
  };

  // Primary motor (precentral gyrus) and somatosensory (postcentral gyrus) strips
  const iPreTop = idx([468, 46]);
  const iPostTop = idx([570, 54]);
  const precentral = sampleCurve([
    P(iPreTop), [463, 64], [457, 82], [454, 100], [447, 118], [445, 138], [438, 156], [436, 176], [429, 194], [427, 214], [420, 232], [417, 262],
  ]);
  const postcentral = sampleCurve([
    P(iPostTop), [563, 72], [560, 92], [552, 110], [550, 130], [542, 148], [540, 168], [532, 186], [531, 206], [526, 228],
  ]);
  const motorStrip = [...arc(iPreTop, iCtop), ...central, [440, 258], ...rev(precentral)];
  const sensoryStrip = [...arc(iCtop, iPostTop), ...postcentral, [500, 240], ...rev(central)];

  // Primary visual cortex at the occipital pole (most of it is on the medial surface)
  const iV1 = idx([712, 196]);
  const iV2 = idx([700, 296]);
  const visual = [...arc(iV1, iV2), ...sampleCurve([[690, 294], [684, 262], [688, 226], [698, 200], P(iV1)])];

  const W = (pts) => smooth(pts);
  return {
    outline: polyPath(outline),
    lobes: Object.fromEntries(Object.entries(lobes).map(([k, v]) => [k, polyPath(v)])),
    motor: polyPath(motorStrip),
    sensory: polyPath(sensoryStrip),
    visual: polyPath(visual),
    central: polylineOf(central),
    fissure: polylineOf(sampleCurve([P(iSyl), [372, 280], [410, 268], J1, [500, 240], [536, 226], E, [584, 198], [592, 182]])),
    sulci: [
      // frontal
      W([[442, 104], [414, 99], [386, 104], [358, 110], [330, 126], [304, 142]]),
      W([[432, 170], [404, 166], [378, 176], [348, 184], [318, 200], [292, 214]]),
      W([[404, 134], [376, 140], [350, 150]]),
      W([[376, 212], [356, 224], [338, 236]]),
      W([[404, 266], [398, 240]]),
      W([[400, 270], [372, 268]]),
      W([[284, 166], [266, 188]]),
      W([[346, 72], [322, 92]]),
      W([[400, 62], [392, 80]]),
      // parietal
      W([[548, 150], [574, 154], [602, 162], [628, 170], [652, 180], [668, 194]]),
      W([[600, 88], [610, 112], [606, 136]]),
      // temporal
      W([[372, 318], [404, 310], [436, 302], [470, 298], [502, 290], [534, 282], [562, 270], [590, 256], [610, 240], [626, 222]]),
      W([[404, 338], [440, 334], [474, 330], [506, 326], [540, 322], [576, 314], [610, 304], [646, 290]]),
      // occipital
      W([[666, 232], [690, 238], [712, 248]]),
      W([[676, 140], [688, 168], [690, 196]]),
    ],
    points: { J1, E, J2 },
  };
}

function polylineOf(pts) {
  return pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
}

// Cerebellum and brain stem as seen from the side, beneath the hemisphere.
export const lateralBelow = {
  cerebellum: S([[566, 318], [612, 330], [662, 318], [704, 302], [724, 320], [722, 356], [700, 388], [656, 406], [606, 404], [572, 386], [556, 354]]),
  folia: [
    O([[580, 344], [630, 346], [690, 330], [716, 330]]),
    O([[574, 364], [630, 368], [690, 356], [718, 350]]),
    O([[586, 384], [640, 388], [694, 374]]),
  ],
  stem: S([[478, 348], [522, 350], [540, 364], [543, 390], [534, 414], [524, 432], [519, 460], [518, 492], [497, 492], [495, 460], [489, 434], [475, 414], [467, 388], [468, 362]]),
};
