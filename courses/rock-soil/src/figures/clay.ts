// Lesson 2, Clay made from feldspar: kaolinite and smectite edge on (a still),
// and a soil profile under more or less rain along a Washington transect,
// with the depth of its lime and its pH (a model after Jenny's Great Plains
// survey), guessed first.

import { svg } from 'didactics/dom';
import { label, line, redraw, small, still } from 'didactics/draw';
import { COL, figure, frame, guessFirst, slider, wrapped } from './kit';

const W = 400;

// ---- Kaolinite and smectite (still) -----------------------------------------------------------------

const TET = '#c9b48a';
const OCT = '#8fa3b8';

/** One layer edge on: a band of tetrahedra (T) or octahedra (O). */
const band = (x: number, y: number, w: number, kind: 'T' | 'O') => {
  const h = 9;
  const fill = kind === 'T' ? TET : OCT;
  const marks = kind === 'T'
    ? Array.from({ length: Math.floor(w / 12) }, (_, i) => svg('path', { d: `M${x + 3 + i * 12},${y + h} l5,-${h - 2} l5,${h - 2} z`, fill: '#a8915e' }))
    : Array.from({ length: Math.floor(w / 12) }, (_, i) => svg('rect', { x: x + 4 + i * 12, y: y + 2, width: 6, height: h - 4, fill: '#6e8399', transform: `rotate(45 ${x + 7 + i * 12} ${y + h / 2})` }));
  return [svg('rect', { x, y, width: w, height: h, fill }), ...marks];
};

const ion = (cx: number, cy: number, text = '+') => [
  svg('circle', { cx, cy, r: 4.2, fill: COL.ion }),
  label(cx, cy + 3, text, { anchor: 'middle', size: 'note', fill: '#fff', bold: true }),
];

export const sheetsStill = () => {
  const s = still(W, 200);
  const parts: SVGElement[] = [];
  const w = 140;
  // Kaolinite: T+O pairs stacked tight.
  const kx = 30;
  parts.push(label(kx + w / 2, 18, 'Kaolinite (1:1)', { anchor: 'middle', bold: true }));
  for (let i = 0; i < 4; i++) {
    const y = 34 + i * 26;
    parts.push(...band(kx, y, w, 'T'), ...band(kx, y + 9, w, 'O'));
    if (i < 3) parts.push(line(kx + 10, y + 21, kx + w - 10, y + 21, COL.soft, 0.6, { 'stroke-dasharray': '2 3' }));
  }
  parts.push(...ion(kx + w + 8, 40, '+'));
  parts.push(...wrapped(kx, 150, 'Layers held tight by hydrogen bonds. Little charge, mostly at the broken edges.', 30, { soft: true }, 11));
  // Smectite: T+O+T with water and ions between.
  const sx = 226;
  parts.push(label(sx + w / 2, 18, 'Smectite (2:1)', { anchor: 'middle', bold: true }));
  for (let i = 0; i < 3; i++) {
    const y = 30 + i * 38;
    parts.push(...band(sx, y, w, 'T'), ...band(sx, y + 9, w, 'O'), ...band(sx, y + 18, w, 'T'));
    parts.push(small(sx - 6, y + 17, '−', { anchor: 'end', fill: COL.bad, bold: true }));
    if (i < 2) {
      for (let k = 0; k < 6; k++) parts.push(svg('circle', { cx: sx + 12 + k * 24, cy: y + 32, r: 2.6, fill: COL.water, opacity: 0.8 }));
      for (let k = 0; k < 3; k++) parts.push(...ion(sx + 24 + k * 44, y + 32));
    }
  }
  parts.push(...wrapped(sx, 150, 'Swapped atoms leave each layer short of positive charge. Ions and water enter between the layers, so it swells.', 30, { soft: true }, 11));
  // Key.
  parts.push(
    svg('rect', { x: 30, y: 188, width: 10, height: 8, fill: TET }), small(44, 196, 'silicon in tetrahedra', { soft: true }),
    svg('rect', { x: 160, y: 188, width: 10, height: 8, fill: OCT }), small(174, 196, 'aluminium in octahedra', { soft: true }),
    svg('circle', { cx: 306, cy: 192, r: 3, fill: COL.water }), small(312, 196, 'water', { soft: true }),
  );
  s.svg.append(...parts);
  return { node: s.node };
};

// ---- Rain and lime along a Washington transect ------------------------------------------------------

/** Places along the transect, with their yearly rainfall in mm (rounded). */
export const PLACES = [
  { name: 'Yakima', rain: 210 },
  { name: 'Ritzville', rain: 300 },
  { name: 'Pullman', rain: 560 },
  { name: 'Seattle', rain: 950 },
  { name: 'Olympics, west side', rain: 3000 },
] as const;

/** Depth to the lime layer in cm for a yearly rainfall in mm, or null when there is none in the top 150 cm (a model after Jenny, 1934, tuned to a cool climate). */
export function limeDepth(rain: number): number | null {
  const d = 0.33 * rain - 45;
  return d > 150 ? null : Math.max(8, d);
}

/** The pH of the topsoil for a yearly rainfall in mm (a model). */
export function topsoilPH(rain: number): number {
  return Math.max(4.5, Math.min(8.2, 8.0 - 3.0 * Math.log10(rain / 200)));
}

/** The rainfall, in mm, above which the model has no lime in the top 150 cm. */
export const NO_LIME = (150 + 45) / 0.33;

export const leachingFigure = figure(['transect'], (_ctx, t) => {
  const f = frame(W, 250, 3);
  const g = svg('g');
  f.svg.append(g);
  let rain = 210;
  const seen = new Set<string>();
  const X = 60;
  const Y = 40;
  const DEPTH = 150; // cm drawn
  const px = 1.2; // pixels per cm
  const paint = () => {
    const lime = limeDepth(rain);
    const ph = topsoilPH(rain);
    const parts: SVGElement[] = [];
    parts.push(label(X + 60, 22, `${Math.round(rain)} mm of rain a year`, { anchor: 'middle', bold: true }));
    // The profile.
    parts.push(svg('rect', { x: X, y: Y, width: 120, height: DEPTH * px, fill: COL.siltPale, stroke: COL.ink, 'stroke-width': 1 }));
    parts.push(svg('rect', { x: X, y: Y, width: 120, height: 22 * px, fill: COL.organic, opacity: Math.max(0.25, Math.min(0.7, rain / 1200)) }));
    // Bases held on the clay: fewer as leaching grows.
    const bases = Math.round(24 * Math.max(0.1, Math.min(1, (ph - 4.3) / 3.7)));
    for (let i = 0; i < bases; i++) parts.push(svg('circle', { cx: X + 10 + ((i * 41) % 100), cy: Y + 30 + ((i * 29) % 90), r: 2.6, fill: COL.ion }));
    if (lime !== null) {
      const ly = Y + lime * px;
      for (let i = 0; i < 26; i++) parts.push(svg('circle', { cx: X + 6 + ((i * 23) % 108), cy: ly + ((i * 7) % 24), r: 2.4, fill: '#ffffff', stroke: COL.soft, 'stroke-width': 0.6 }));
      parts.push(small(X + 126, ly + 12, `lime at ${Math.round(lime)} cm`, { bold: true }));
    } else parts.push(small(X + 60, Y + DEPTH * px - 8, 'no lime in the top 150 cm', { anchor: 'middle', bold: true, fill: COL.bad }));
    // Depth ticks.
    for (const d of [0, 50, 100, 150]) parts.push(small(X - 6, Y + d * px + 4, `${d} cm`, { anchor: 'end', soft: true }));
    // Water draining: arrows going out the bottom once leaching wins.
    const out = lime === null;
    parts.push(line(X + 60, Y + DEPTH * px + 4, X + 60, Y + DEPTH * px + 16, out ? COL.water : COL.grid, 3));
    parts.push(small(X + 70, Y + DEPTH * px + 16, out ? 'water drains out, carrying calcium away' : 'water stops part way down', { soft: true }));
    // The pH gauge.
    const gx = 300;
    parts.push(small(gx, Y - 4, 'Topsoil pH', { anchor: 'middle', bold: true }));
    parts.push(svg('rect', { x: gx - 8, y: Y + 4, width: 16, height: 150, rx: 3, fill: COL.paper, stroke: COL.ink, 'stroke-width': 0.8 }));
    for (const v of [4, 5, 6, 7, 8]) {
      const y = Y + 4 + (8.5 - v) / 4.5 * 150;
      parts.push(line(gx + 8, y, gx + 13, y, COL.soft, 1), small(gx + 16, y + 4, `${v}`, { soft: true }));
    }
    const py = Y + 4 + (8.5 - ph) / 4.5 * 150;
    parts.push(svg('rect', { x: gx - 8, y: py, width: 16, height: Y + 154 - py, rx: 3, fill: ph >= 7 ? COL.good : ph >= 5.8 ? COL.sand : COL.bad }));
    parts.push(small(gx, Y + 172, ph >= 7 ? 'neutral to alkaline' : ph >= 5.8 ? 'slightly acid' : 'acid', { anchor: 'middle', soft: true }));
    // Where along the transect.
    const near = PLACES.reduce((a, b) => (Math.abs(Math.log(b.rain / rain)) < Math.abs(Math.log(a.rain / rain)) ? b : a));
    parts.push(small(gx, Y + 186, `near ${near.name}`, { anchor: 'middle', bold: true }));
    redraw(g, ...parts);
    if (!open()) return;
    seen.add(near.name);
    f.readout.textContent = lime !== null
      ? `Water from ${Math.round(rain)} mm of rain soaks only part way down before roots and the summer draw it back. Calcium stays, held on the clay and crystallised as lime at about ${Math.round(lime)} cm. Topsoil pH about ${ph.toFixed(1)}.`
      : `With ${Math.round(rain)} mm of rain, water drains right through the soil most winters, carrying dissolved calcium and magnesium away. Hydrogen and aluminium take their place on the clay, and the topsoil pH falls to about ${ph.toFixed(1)}.`;
    if (seen.has('Yakima') && seen.has('Olympics, west side')) t.done();
  };
  const rs = slider('Rain each year', { min: 150, max: 3500, value: rain, scale: 'log', show: (v) => `${Math.round(v)} mm`, onInput: (v) => { rain = v; paint(); }, color: 'water' });
  f.controls.append(rs.node);
  const open = guessFirst(t, f, {
    ask: 'Soils formed in the same silt, from dry Yakima west to the Olympic rainforest. Above roughly what yearly rainfall is there no lime left in the top metre and a half?',
    options: ['About 300 mm', 'About 600 mm', 'About 1,500 mm'],
    answer: 1,
    why: [
      'At 300 mm the water still stops within the top metre, and the lime layer is there to dig into, as around Ritzville.',
      'Around 600 mm, a little more than Pullman gets on the eastern Palouse, the lime has been leached below 150 cm or out of the soil altogether. Jenny found a similar limit on the Great Plains.',
      'Seattle gets about 950 mm, and its soils have no lime and are acid, so the limit lies well below 1,500 mm.',
    ],
    sliders: [rs],
    after: () => paint(),
  });
  paint();
  return f.node;
});
