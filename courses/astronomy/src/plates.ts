// The field guide's plates (Didactics field-guide.ts): a page of a star atlas
// for each lesson, drawn in code in the course's engraved look
// (figures/look.ts), so a plate costs no image file. Four kinds:
//
// `still`: one of the course's own stills (the Moon's fall, star colors, the
// spectral classes, a light cone ...), by the name in `still`. Its ids are
// renamed for each drawing, since a plate is drawn twice.
//
// `spectra`: strips of spectrum one above another, each all colors (a hot,
// dense body), bright lines or dark lines of an element from light.ts.
//
// `chart`: a true chart from the formulas the lesson's figures use, by the
// name in `chart`: fuels (how long the Sun could shine), turnoff (a
// cluster's age on the HR diagram), dwarf (white dwarf size against mass),
// hubble (speed against distance), rotation (a galaxy's rotation curve),
// epochs (the universe's history on a log scale of time).
//
// `diagram`: a labelled geometry or mechanism, by the name in `diagram`:
// eratosthenes, kepler, parallax, rungs, onion, pulsar, flicker, olbers.
// Each says so when it is not to scale.
//
// Colors keep the lessons' meanings: gold is light and the measure to watch,
// blue the Earth, amber the Sun, rose a model's prediction. Charts and
// geometry are on PAPER, the sky and bodies in space on NIGHT.

import { svg } from 'didactics/dom';
import type { PlateDrawing } from 'didactics/field-guide';
import { makeRng } from 'didactics/rng';
import { sheet } from '../../../models/diagram-art/src/sheet';
import { axes } from '../../../models/diagram-art/src/axes';
import { pathOf, type Pt } from '../../../models/diagram-art/src/lines';
import { sky, tip, wedge } from './figures/atlas';
import { COL } from './figures/kit';
import { BRASS, GOLD, INKS, LOOK, orb, starMark, sunHalo } from './figures/look';
import { glowColour, LINES, wavelengthColour } from './figures/light';
import { moonDropStill } from './figures/falling';
import { mercuryStill } from './figures/neptune';
import { starColoursStill } from './figures/colour';
import { classesStill } from './figures/hydrogen';
import { hrStill } from './figures/hr';
import { lightConeStill } from './figures/muons';
import { eclipseStill } from './figures/bending';
import { sameOrbitStill } from './figures/dark-stars';
import { shapleyStill } from './figures/island';
import { historyStill } from './figures/speeding';
import { sunLifeStill, starAt } from './figures/clusters';
import { lasts, FUELS } from './figures/sunshine';
import { dwarfRadius, LIMIT } from './figures/dead-stars';
import { TODAY } from './figures/running';
import { seenSpeed, totalSpeed } from './figures/missing-mass';
import { balmerLine, rungEnergy } from './figures/ladder';
import { STAGES } from './figures/star-stuff';

// 360 units wide: at a phone's 300 px the notes still come out near 11 px.
const W = 360;
const str = (v: unknown, d = '') => (typeof v === 'string' ? v : d);
const line = (x1: number, y1: number, x2: number, y2: number, stroke: string, width = 1, more: Record<string, string | number> = {}) =>
  svg('line', { x1: x1.toFixed(1), y1: y1.toFixed(1), x2: x2.toFixed(1), y2: y2.toFixed(1), stroke, 'stroke-width': width, 'stroke-linecap': 'round', ...more });

let drawn = 0;

/** Gives every id in `node` a suffix of its own and mends the references to it, so two copies can share a page. */
function ownIds(node: Element): void {
  const tag = `-p${++drawn}`;
  const named = [...node.querySelectorAll('[id]')];
  if (!named.length) return;
  const ids = new Set(named.map((e) => e.id));
  for (const e of named) e.id += tag;
  for (const e of node.querySelectorAll('*')) {
    for (const a of [...e.attributes]) {
      const v = a.value.replace(/url\(#([^)]+)\)/g, (m, id) => (ids.has(id) ? `url(#${id}${tag})` : m));
      const w = (a.name === 'href' || a.name === 'xlink:href') && v.startsWith('#') && ids.has(v.slice(1)) ? v + tag : v;
      if (w !== a.value) e.setAttribute(a.name, w);
    }
  }
}

const paper = (h: number, label: string) => {
  const art = sheet(W, h, ...LOOK.paper, LOOK.grain);
  art.svg.setAttribute('aria-label', label);
  return art;
};
const dark = (h: number, label: string, seed = 4) => {
  const art = sheet(W, h, ...LOOK.dusk, LOOK.grain);
  art.svg.setAttribute('aria-label', label);
  art.svg.append(sky(W, h, seed, 16));
  return art;
};
const done = (art: { node: HTMLElement }) => {
  ownIds(art.node);
  return art.node;
};

// ---- still

/** The course's stills a plate may show, by the name a plate gives in "still". */
const STILLS: Record<string, () => { node: HTMLElement }> = {
  'moon-drop': moonDropStill,
  mercury: mercuryStill,
  'star-colours': starColoursStill,
  classes: classesStill,
  hr: hrStill,
  'sun-life': sunLifeStill,
  'light-cone': lightConeStill,
  'eclipse-1919': eclipseStill,
  'same-orbit': sameOrbitStill,
  shapley: shapleyStill,
  history: historyStill,
};

const still: PlateDrawing = (o) => {
  const make = STILLS[str(o.still)];
  if (!make) throw new Error(`no still called ${str(o.still)}`);
  const { node } = make();
  const art = node.querySelector('.fig-drawing') ?? node;
  ownIds(art);
  return art;
};

// ---- spectra

const [LO, HI] = [390, 700];

/** A spectrum strip from x0 to x1: `bright(nm)` from 0 (black) to 1 (full color). */
function strip(x0: number, x1: number, y: number, h: number, bright: (nm: number) => number): SVGElement[] {
  const at = (nm: number) => x0 + ((nm - LO) / (HI - LO)) * (x1 - x0);
  const out: SVGElement[] = [svg('rect', { x: x0, y, width: x1 - x0, height: h, fill: '#000' })];
  for (let nm = LO; nm < HI; nm += 1) {
    const b = Math.max(0, Math.min(1, bright(nm + 0.5)));
    if (b < 0.02) continue;
    out.push(svg('rect', { x: at(nm).toFixed(2), y, width: (at(nm + 1) - at(nm) + 0.3).toFixed(2), height: h, fill: wavelengthColour(nm + 0.5), opacity: b.toFixed(2), 'shape-rendering': 'crispEdges' }));
  }
  return out;
}
const depth = (nm: number, lines: readonly number[]) => Math.max(0, ...lines.map((l) => Math.exp(-(((nm - l) / 1.6) ** 2))));

const spectra: PlateDrawing = (o) => {
  const rows = (Array.isArray(o.rows) ? o.rows : []) as { name?: string; note?: string; kind?: string; element?: string }[];
  const RH = 74;
  const art = paper(16 + rows.length * RH + 20, rows.map((r) => r.name).join('; '));
  const [x0, x1] = [16, W - 16];
  rows.forEach((r, i) => {
    const y = 16 + i * RH;
    const lines = LINES[str(r.element, 'hydrogen')] ?? [];
    const bright = r.kind === 'bright' ? (nm: number) => depth(nm, lines) : r.kind === 'dark' ? (nm: number) => 1 - 0.95 * depth(nm, lines) : () => 1;
    art.svg.append(LOOK.ink(x0, y + 12, str(r.name)), LOOK.soft(x0, y + 28, str(r.note)), ...strip(x0, x1, y + 36, 26, bright),
      svg('rect', { x: x0, y: y + 36, width: x1 - x0, height: 26, fill: 'none', stroke: INKS.ink, 'stroke-width': 0.8 }));
  });
  const y = 16 + rows.length * RH + 4;
  art.svg.append(LOOK.soft(x0, y + 10, 'violet'), LOOK.soft(x1, y + 10, 'red', { anchor: 'end' }));
  return done(art);
};

// ---- charts

/** How long the Sun could shine on each fuel, against the age of the Earth. */
function fuels() {
  const art = paper(250, 'How long the Sun could shine on each fuel, on a scale of years where each mark is ten times the last');
  const [x0, x1, lo, hi] = [16, W - 16, 2, 11];
  const X = (yr: number) => x0 + ((Math.log10(yr) - lo) / (hi - lo)) * (x1 - x0);
  const names = ['burning, like coal', 'shrinking under its own weight', 'hydrogen to helium in the core'];
  FUELS.forEach((f, i) => {
    const y = 50 + i * 50;
    const yr = lasts(f.f);
    const words = yr >= 1e9 ? `${Math.round(yr / 1e9)} billion years` : yr >= 1e6 ? `${Math.round(yr / 1e6)} million years` : `${Math.round(yr / 1000)},000 years`;
    art.svg.append(LOOK.ink(x0, y - 6, names[i]),
      svg('rect', { x: x0, y, width: x1 - x0, height: 18, fill: '#ffffff', opacity: 0.5 }),
      svg('rect', { x: x0, y, width: (X(yr) - x0).toFixed(1), height: 18, fill: COL.sun, stroke: INKS.ink, 'stroke-width': 0.8 }),
      i === 2 ? LOOK.ink(x0 + 8, y + 14, words, { as: 'note' }) : i === 1 ? LOOK.ink(X(yr) - 6, y + 14, words, { anchor: 'end', as: 'note' }) : LOOK.ink(X(yr) + 6, y + 14, words, { as: 'note' }));
  });
  const earth = LOOK.deep(COL.earth);
  const ticks: [number, string][] = [[2, '100'], [4, '10,000'], [6, '1 million'], [10, '10 billion']];
  art.svg.append(line(X(4.55e9), 22, X(4.55e9), 198, earth, 2),
    LOOK.ink(X(4.55e9) - 4, 18, 'age of the Earth, 4.55 billion years', { anchor: 'end', color: earth }),
    line(x0, 198, x1, 198, INKS.ink, 1.2),
    ...ticks.flatMap(([p, t]) => [line(X(10 ** p), 198, X(10 ** p), 203, INKS.ink, 1.2), LOOK.soft(X(10 ** p), 218, t, { anchor: p === 2 ? 'start' : p === 10 ? 'end' : 'middle' })]),
    LOOK.soft(x0, 240, 'years, each mark a hundred times the last'));
  return done(art);
}

/** A cluster's age read from where its stars leave the main sequence. */
function turnoff() {
  const art = dark(312, 'The main sequence on the Hertzsprung–Russell diagram, with the turnoff of a cluster 100 million and 4 billion years old', 8);
  const c = axes(LOOK, {
    x: 62, y: 40, w: 282, h: 200, dusk: true,
    across: { from: 40000, to: 2500, log: true, marks: [[30000, '30,000'], [10000, '10,000'], [6000, '6,000'], [3500, '3,500']], name: 'surface temperature, K' },
    up: { from: 1e-3, to: 1e6, log: true, marks: [[1e-2, '1/100'], 1, [100, '100'], [1e4, '10,000']], name: 'light, Suns' },
  });
  art.svg.append(...c.ground);
  const masses = Array.from({ length: 46 }, (_, i) => 0.3 * (25 / 0.3) ** (i / 45));
  for (const m of masses) {
    const s = starAt(m, 0);
    art.svg.append(svg('circle', { cx: c.X(s.t).toFixed(1), cy: c.Y(s.l).toFixed(1), r: 3.4, fill: glowColour(s.t) }));
  }
  const marks: [number, string, string][] = [[1e8, 'Pleiades', '100 million years'], [4e9, 'M67', '4 billion years']];
  for (const [age, name, note] of marks) {
    const m = (1e10 / age) ** 0.4;
    const s = starAt(m, 0);
    const [x, y] = [c.X(s.t), c.Y(s.l)];
    art.svg.append(line(x - 16, y + 16, x + 16, y - 16, GOLD, 2.2), LOOK.cream(x - 10, y + 26, name, { color: GOLD, anchor: 'end' }), LOOK.pale(x - 10, y + 41, note, { anchor: 'end' }));
  }
  art.svg.append(LOOK.pale(16, 300, 'Stars leave the main sequence from the top down.'));
  return done(art);
}

/** A white dwarf's size against its mass, to the limit. */
function dwarf() {
  const art = paper(262, 'A white dwarf’s radius against its mass: heavier is smaller, and none above 1.4 Suns');
  const c = axes(LOOK, {
    x: 42, y: 34, w: 300, h: 170,
    across: { from: 0, to: 1.6, marks: [0, 0.4, 0.8, 1.2, 1.6], name: 'mass, Suns' },
    up: { from: 0, to: 2.5, marks: [0, 1, 2] },
  });
  const pts: Pt[] = Array.from({ length: 80 }, (_, i): Pt => { const m = 0.2 + ((LIMIT - 0.2) * i) / 79; return [m, dwarfRadius(m)]; });
  const earth = LOOK.deep(COL.earth);
  art.svg.append(...c.ground, LOOK.ink(42, 24, 'Radius, Earths'),
    line(c.X(0), c.Y(1), c.X(1.6), c.Y(1), earth, 1, { 'stroke-dasharray': '3 3' }), LOOK.ink(c.X(0) + 4, c.Y(1) - 6, 'the Earth', { color: earth, as: 'note' }),
    c.curve(pts, INKS.ink, 2.4),
    line(c.X(LIMIT), c.Y(0), c.X(LIMIT), c.Y(2.5), LOOK.deep(COL.model), 1.6, { 'stroke-dasharray': '5 4' }),
    LOOK.ink(c.X(LIMIT) - 6, c.Y(2.2), 'limit, about 1.4 Suns', { anchor: 'end', color: LOOK.deep(COL.model) }),
    LOOK.soft(c.X(0.5), c.Y(1.8), 'heavier is smaller'));
  return done(art);
}

/** Speed away against distance: a straight line. */
function hubble() {
  const art = paper(268, 'Galaxies’ speed away against their distance: a straight line');
  const c = axes(LOOK, {
    x: 56, y: 34, w: 286, h: 170,
    across: { from: 0, to: 1000, marks: [0, 250, 500, 750, 1000], name: 'distance, millions of light-years' },
    up: { from: 0, to: 24000, marks: [0, 10000, 20000] },
  });
  const rng = makeRng(1929);
  const dots = Array.from({ length: 16 }, (_, i) => { const d = 40 + i * 58 + (rng() - 0.5) * 30; return [d, TODAY * d * (1 + (rng() - 0.5) * 0.16)] as const; });
  const gold = LOOK.deep(COL.light);
  art.svg.append(...c.ground, LOOK.ink(56, 24, 'Speed away, km/s'),
    c.curve([[0, 0], [1000, TODAY * 1000]], gold, 2.2),
    ...dots.map(([d, v]) => c.dot(d, v, INKS.ink, 3.6)),
    LOOK.soft(64, 54, 'about 22 km/s faster'), LOOK.soft(64, 69, 'for each million light-years'));
  return done(art);
}

/** A spiral galaxy's orbit speeds, measured and as the visible mass predicts. */
function rotation() {
  const art = paper(268, 'A spiral galaxy’s rotation curve: measured speeds stay level; the visible mass predicts them falling');
  const c = axes(LOOK, {
    x: 46, y: 34, w: 296, h: 170,
    across: { from: 0, to: 100, marks: [0, 25, 50, 75, 100], name: 'thousands of light-years from the center' },
    up: { from: 0, to: 300, marks: [0, 100, 200, 300] },
  });
  const rose = LOOK.deep(COL.model);
  const rng = makeRng(1970);
  const seen: Pt[] = Array.from({ length: 100 }, (_, i): Pt => [i + 1, seenSpeed(i + 1)]);
  art.svg.append(...c.ground, LOOK.ink(46, 24, 'Orbit speed, km/s'),
    c.curve([[0, 0], ...seen], rose, 2.2, '6 4'),
    ...Array.from({ length: 22 }, (_, i) => { const r = 6 + i * 4.3; return c.dot(r, totalSpeed(r, 1) + (rng() - 0.5) * 12, INKS.ink, 3.4); }),
    LOOK.ink(c.X(56), c.Y(255), 'measured: stays level'),
    LOOK.ink(c.X(38), c.Y(80), 'the mass we see predicts', { color: rose }), LOOK.ink(c.X(38), c.Y(80) + 15, 'a fall', { color: rose }));
  return done(art);
}

/** The universe's history down a log scale of time, untested before about a second. */
function epochs() {
  const art = paper(316, 'The universe’s history on a scale of time where each tick is a thousand times the last');
  const [ax, y0, y1] = [52, 58, 282];
  const hi = Math.log10(4.35e17);
  const Y = (s: number) => y0 + (Math.log10(s) / hi) * (y1 - y0);
  const yr = 3.156e7;
  const rose = LOOK.deep(COL.model);
  art.svg.append(
    svg('rect', { x: ax - 9, y: 16, width: 18, height: y0 - 16, fill: rose, opacity: 0.2 }),
    svg('rect', { x: ax - 9, y: y0, width: 18, height: y1 - y0, fill: COL.sun, opacity: 0.35 }),
    line(ax + 9, 16, ax + 9, y1, INKS.ink, 1.2),
    ...Array.from({ length: 6 }, (_, k) => line(ax + 9, Y(1000 ** k), ax + 14, Y(1000 ** k), INKS.ink, 1)),
    LOOK.ink(ax + 28, 26, 'untested: the start', { color: rose }), LOOK.soft(ax + 28, 41, 'relativity fails there'),
  );
  const marks: [number, string, string, number][] = [
    [1, 'about 1 second', 'well tested from here on', 4],
    [200, 'the first minutes', 'helium and deuterium made', 30],
    [380000 * yr, '380,000 years', 'the afterglow sets off', -6],
    [4.35e17, '13.8 billion years', 'today', -10],
  ];
  for (const [t, name, note, dy] of marks) {
    const y = Y(t);
    art.svg.append(line(ax - 12, y, ax + 9, y, INKS.ink, 1.8), line(ax + 12, y, ax + 24, y + dy, INKS.soft, 0.8),
      LOOK.ink(ax + 28, y + dy + 4, name), LOOK.soft(ax + 28, y + dy + 19, note));
  }
  art.svg.append(LOOK.soft(16, 306, 'time since the start; each tick a thousand times the last'));
  return done(art);
}

const CHARTS: Record<string, () => Element> = { fuels, turnoff, dwarf, hubble, rotation, epochs };
const chart: PlateDrawing = (o) => {
  const make = CHARTS[str(o.chart)];
  if (!make) throw new Error(`no chart called ${str(o.chart)}`);
  return make();
};

// ---- diagrams

const rad = (d: number) => (d * Math.PI) / 180;

/** Parallel sunlight on a round Earth: the shadow angle is the angle at the center. */
function eratosthenes() {
  const art = paper(372, 'Parallel sunlight on a round Earth: the shadow angle at Alexandria equals the angle between the cities at the Earth’s center');
  const [cx, cy, R, A] = [196, 300, 200, 18];
  const at = (deg: number, r: number) => [cx + r * Math.sin(rad(deg)), cy - r * Math.cos(rad(deg))] as const;
  const earth = COL.earth;
  const gold = LOOK.deep(COL.light);
  art.svg.append(
    svg('path', { d: `M${at(-44, R).join(',')}A${R},${R} 0 0 1 ${at(30, R).join(',')}L${cx},${cy}Z`, fill: earth, 'fill-opacity': 0.16, stroke: LOOK.deep(earth), 'stroke-width': 1.2 }),
    // Rays straight down: to each stick's top, and to the ground between.
    ...[at(-A, R + 34)[0], cx - 32, cx].map((x, i) => line(x, 14, x, i === 0 ? at(-A, R + 34)[1] : i === 2 ? at(0, R + 34)[1] : cy - Math.sqrt(R * R - (x - cx) ** 2), gold, 1.6)),
    LOOK.ink(cx + 12, 28, 'sunlight, in parallel', { color: gold }),
  );
  for (const d of [0, -A]) {
    const [bx, by] = at(d, R);
    const [tx, ty] = at(d, R + 34);
    art.svg.append(line(cx, cy, bx, by, INKS.soft, 0.8, { 'stroke-dasharray': '3 3' }), line(bx, by, tx, ty, INKS.ink, 2.6));
  }
  const [tx, ty] = at(-A, R + 34);
  // The shadow: from the stick's foot along the ground, where the ray past its top lands.
  const [bx, by] = at(-A, R);
  art.svg.append(line(tx, ty, bx + 34 * Math.tan(rad(A)), by, gold, 1, { 'stroke-dasharray': '2 3' }),
    line(bx, by, bx + 34 * Math.tan(rad(A)) * Math.cos(rad(A)), by + 34 * Math.tan(rad(A)) * Math.sin(rad(A)), INKS.ink, 4, { opacity: 0.55 }),
    wedge(tx, ty, 22, -A, 0, BRASS, 0.35), LOOK.ink(tx - 6, ty + 30, '7.2°', { anchor: 'end', color: BRASS }),
    wedge(cx, cy, 40, -A, 0, BRASS, 0.35), LOOK.ink(cx - 16, cy - 12, '7.2°', { anchor: 'end', color: BRASS }),
    LOOK.ink(at(0, R + 34)[0] + 8, at(0, R + 34)[1] + 14, 'Syene'), LOOK.soft(at(0, R + 34)[0] + 8, at(0, R + 34)[1] + 29, 'no shadow'),
    LOOK.ink(tx - 12, ty - 4, 'Alexandria', { anchor: 'end' }),
    LOOK.soft(at(-9, R + 14)[0], at(-9, R + 14)[1] - 2, '800 km', { anchor: 'middle' }),
    LOOK.ink(cx + 10, cy - 4, 'center'),
    LOOK.soft(16, 328, '7.2° is a fiftieth of a circle, so the Earth'), LOOK.soft(16, 344, 'is 50 × 800 km'), LOOK.ink(120, 344, '= 40,000 km around'),
    LOOK.soft(W - 14, 56, 'angles drawn larger', { anchor: 'end' }));
  return done(art);
}

/** An ellipse with the Sun at one focus, a dot each twelfth of the year, and two equal areas. */
function kepler() {
  const art = paper(318, 'An orbit with the Sun at one focus, a dot at each twelfth of the year, and two slices of equal area');
  const [cx, cy, a, e] = [180, 132, 150, 0.6];
  const b = a * Math.sqrt(1 - e * e);
  const [sx, sy] = [cx + a * e, cy];
  const pos = (M: number): Pt => {
    let E = M;
    for (let k = 0; k < 30; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    return [cx + a * Math.cos(E), cy - b * Math.sin(E)];
  };
  const slice = (m0: number, m1: number) => svg('path', { d: `${pathOf([[sx, sy], ...Array.from({ length: 21 }, (_, i) => pos(m0 + ((m1 - m0) * i) / 20))])}Z`, fill: GOLD, 'fill-opacity': 0.55, stroke: BRASS, 'stroke-width': 0.8 });
  const T = (2 * Math.PI) / 12;
  art.svg.append(
    svg('ellipse', { cx, cy, rx: a, ry: b, fill: 'none', stroke: INKS.ink, 'stroke-width': 1 }),
    slice(-T / 2, T / 2), slice(Math.PI - T / 2, Math.PI + T / 2),
    sunHalo(sx, sy, 7), orb(sx, sy, 7, COL.sun, -90),
    ...Array.from({ length: 12 }, (_, i) => { const [x, y] = pos(i * T); return svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 3.4, fill: COL.planet, stroke: '#ffffff', 'stroke-width': 1 }); }),
    LOOK.ink(sx - 10, sy + 26, 'Sun at one focus', { anchor: 'middle' }),
    LOOK.ink(W - 12, cy - b + 4, 'fastest', { anchor: 'end' }), LOOK.soft(W - 12, cy - b + 19, 'near the Sun', { anchor: 'end' }),
    LOOK.ink(14, cy - b + 4, 'slowest'), LOOK.soft(14, cy - b + 19, 'far out'),
    LOOK.ink(cx - 30, cy + 4, 'equal areas', { anchor: 'middle', color: BRASS }), LOOK.soft(cx - 30, cy + 19, 'in equal times', { anchor: 'middle' }),
    LOOK.soft(14, 276, 'a dot every twelfth of the year; more oval'), LOOK.soft(14, 291, 'than any planet’s orbit'),
    LOOK.ink(14, 310, 'period² goes as distance³'),
  );
  return done(art);
}

/** The Earth half a year apart sees a near star against different far stars. */
function parallax() {
  const art = paper(306, 'The Earth in January and July sees a near star in two places against the far stars');
  const [sx, sy, r] = [180, 250, 82];
  const star: Pt = [180, 136];
  const jan: Pt = [sx - r, sy];
  const jul: Pt = [sx + r, sy];
  const bandY = 46;
  const hit = (from: Pt) => from[0] + ((star[0] - from[0]) * (from[1] - bandY)) / (from[1] - star[1]);
  const gold = LOOK.deep(COL.light);
  const back = svg('g', {}, svg('rect', { x: 16, y: 20, width: W - 32, height: 46, fill: LOOK.dusk[0] }),
    ...Array.from({ length: 14 }, (_, i) => svg('circle', { cx: 26 + i * 23.5 + (i % 3) * 4, cy: 30 + ((i * 7) % 26), r: 1.1, fill: INKS.cream, opacity: 0.7 })));
  art.svg.append(back,
    svg('circle', { cx: sx, cy: sy, r, fill: 'none', stroke: INKS.soft, 'stroke-width': 1 }),
    sunHalo(sx, sy, 8), orb(sx, sy, 8, COL.sun, -90),
    ...[jan, jul].flatMap((p) => [line(p[0], p[1], hit(p), bandY, gold, 1.6, { 'stroke-dasharray': '' }), orb(p[0], p[1], 7, COL.earth, -90)]),
    starMark(star[0], star[1], 6),
    starMark(hit(jan), bandY, 4.5, { night: true, hollow: true }), starMark(hit(jul), bandY, 4.5, { night: true, hollow: true }),
    LOOK.cream(hit(jan) + 10, bandY + 4, 'from January'), LOOK.cream(hit(jul) - 10, bandY + 4, 'from July', { anchor: 'end' }),
    LOOK.ink(star[0] + 12, star[1] + 4, 'near star'),
    LOOK.ink(jan[0], sy + 24, 'January', { anchor: 'middle' }), LOOK.ink(jul[0], sy + 24, 'July', { anchor: 'middle' }),
    LOOK.soft(sx, sy + 24, 'Sun', { anchor: 'middle' }),
    line(jan[0], sy + 34, jul[0], sy + 34, INKS.ink, 1), LOOK.soft(sx, sy + 50, '300 million km', { anchor: 'middle' }),
    LOOK.soft(16, 88, 'twice as far: half the shift'),
    LOOK.soft(W - 16, 88, 'angle drawn hugely larger', { anchor: 'end' }),
  );
  return done(art);
}

/** Hydrogen's rungs of energy to scale, and the four visible falls to the second rung. */
function rungs() {
  const art = paper(330, 'Hydrogen’s energy rungs to scale, with the four visible falls that end on the second rung');
  const [top, span, x0, x1] = [40, 264, 110, W - 20];
  const Y = (eV: number) => top + (-eV / 13.6) * span;
  art.svg.append(line(x0, Y(0), x1, Y(0), INKS.soft, 1, { 'stroke-dasharray': '4 3' }), LOOK.soft(x0 - 8, Y(0) + 4, 'free: ionized', { anchor: 'end' }));
  for (let n = 1; n <= 8; n++) art.svg.append(line(x0, Y(rungEnergy(n)), x1, Y(rungEnergy(n)), INKS.ink, n <= 2 ? 2 : 1, { opacity: n <= 3 ? 1 : 0.6 }));
  art.svg.append(LOOK.ink(x0 - 8, Y(rungEnergy(1)) + 4, 'rung 1', { anchor: 'end' }), LOOK.ink(x0 - 8, Y(rungEnergy(2)) + 4, 'rung 2', { anchor: 'end' }),
    LOOK.soft(x0 - 8, Y(rungEnergy(3)) + 8, 'rung 3', { anchor: 'end' }),
    LOOK.soft(x0 - 8, Y(rungEnergy(1)) - 14, 'to scale', { anchor: 'end' }));
  [3, 4, 5, 6].forEach((n, i) => {
    const nm = balmerLine(n);
    const x = x0 + 40 + i * 52;
    const c = LOOK.deep(wavelengthColour(nm));
    art.svg.append(line(x, Y(rungEnergy(n)), x, Y(rungEnergy(2)) - 8, wavelengthColour(nm), 3.2),
      line(x, Y(rungEnergy(n)), x, Y(rungEnergy(2)) - 8, INKS.ink, 0.6, { opacity: 0.5 }),
      tip(x, Y(rungEnergy(2)) - 1, 90, wavelengthColour(nm), 6),
      LOOK.ink(x, Y(rungEnergy(2)) + 20, `${Math.round(nm)}`, { anchor: 'middle', color: c }));
  });
  art.svg.append(LOOK.soft(x0 + 40, Y(rungEnergy(2)) + 36, 'nm: the four visible lines'),
    LOOK.soft(x0 + 40, Y(rungEnergy(2)) + 104, 'A fall gives one packet of light;'), LOOK.soft(x0 + 40, Y(rungEnergy(2)) + 119, 'the bigger the fall, the bluer.'));
  return done(art);
}

/** A heavy star's last years: shells of older fuels around the burning core, not to scale. */
function onion() {
  const art = dark(300, 'A heavy star near its end: shells of hydrogen, helium, carbon, neon, oxygen and silicon around an iron core', 6);
  const [cx, cy] = [104, 150];
  const names = [...STAGES.map((s) => s.fuel), 'iron'];
  const colors = [...STAGES.map((s) => s.colour), '#8c8f96'];
  names.forEach((_, i) => art.svg.append(svg('circle', { cx, cy, r: 92 - i * 13, fill: colors[i], stroke: LOOK.dusk[0], 'stroke-width': 0.8 })));
  const say = (y: number) => (y >= 1e6 ? `${y / 1e6} million years` : y >= 1e3 ? `${(y).toLocaleString('en-US')} years` : y >= 1 ? `${y} year` : y >= 0.1 ? 'half a year' : 'a day');
  const rows = [...STAGES.map((s) => [s.fuel, say(s.years)] as const), ['iron core', 'gives no energy'] as const];
  rows.forEach(([name, note], i) => {
    const y = 40 + i * 36;
    art.svg.append(svg('rect', { x: 218, y: y - 10, width: 12, height: 12, fill: colors[i] }), LOOK.cream(236, y, name), LOOK.pale(236, y + 15, note));
  });
  art.svg.append(LOOK.pale(16, 290, 'burning, outside in; layers not to scale'));
  return done(art);
}

/** A neutron star whose beams sweep round from its magnetic poles, and the flashes they make. */
function pulsar() {
  const art = dark(300, 'A neutron star with beams from its magnetic poles, tilted from its spin axis, and the regular flashes they give', 11);
  const [cx, cy, tilt] = [150, 120, 28];
  const beam = (dir: number) => {
    const a = rad(dir);
    const [ux, uy] = [Math.sin(a), -Math.cos(a)];
    const [px, py] = [-uy, ux];
    const L = 96;
    return svg('path', { d: `M${cx},${cy}L${cx + ux * L + px * 18},${cy + uy * L + py * 18}L${cx + ux * L - px * 18},${cy + uy * L - py * 18}Z`, fill: GOLD, opacity: 0.45 });
  };
  art.svg.append(
    line(cx, 14, cx, 226, INKS.pale, 1, { 'stroke-dasharray': '4 4' }), LOOK.pale(cx + 8, 24, 'spin axis'),
    beam(tilt), beam(tilt + 180),
    svg('ellipse', { cx, cy: 36, rx: 26, ry: 7, fill: 'none', stroke: INKS.pale, 'stroke-width': 1 }), tip(cx - 24, 38, 160, INKS.pale, 5),
    orb(cx, cy, 13, '#cdd6ee', -60),
    LOOK.cream(cx + Math.sin(rad(tilt)) * 100 + 4, cy - Math.cos(rad(tilt)) * 100 + 10, 'beam from a', { color: GOLD }),
    LOOK.cream(cx + Math.sin(rad(tilt)) * 100 + 4, cy - Math.cos(rad(tilt)) * 100 + 25, 'magnetic pole', { color: GOLD }),
    LOOK.cream(cx + 24, cy + 30, 'neutron star'), LOOK.pale(cx + 24, cy + 45, 'about 20 km across,'), LOOK.pale(cx + 24, cy + 60, 'drawn larger'),
  );
  const [y0, x0, x1] = [270, 20, W - 20];
  const pulses = Array.from({ length: 9 }, (_, i) => x0 + 18 + i * 36);
  art.svg.append(svg('path', { d: `M${x0},${y0}` + pulses.map((x) => `H${x - 3}L${x},${y0 - 26}L${x + 3},${y0}`).join('') + `H${x1}`, fill: 'none', stroke: GOLD, 'stroke-width': 1.6 }),
    LOOK.pale(x0, y0 + 20, 'a flash each time a beam sweeps past us'));
  return done(art);
}

/** Why a flicker limits a source's size: light from its far side arrives later. */
function flicker() {
  const art = paper(284, 'Light from the far side of a source arrives later, so a flare is smeared over the time light takes to cross it');
  const [cx, cy, r] = [70, 86, 44];
  const gold = LOOK.deep(COL.light);
  art.svg.append(
    svg('circle', { cx, cy, r, fill: GOLD, 'fill-opacity': 0.35, stroke: BRASS, 'stroke-width': 1 }),
    line(cx - r, cy + r + 12, cx + r, cy + r + 12, INKS.ink, 1), LOOK.soft(cx, cy + r + 28, '1 light-year across', { anchor: 'middle' }),
    line(cx + r, cy - 10, W - 40, cy - 10, gold, 1.6), tip(W - 40, cy - 10, 0, gold),
    line(cx - r, cy + 10, W - 40, cy + 10, gold, 1.6, { 'stroke-dasharray': '6 4' }), tip(W - 40, cy + 10, 0, gold),
    LOOK.ink(cx + r + 12, cy - 18, 'near side: arrives first'), LOOK.ink(cx + r + 12, cy + 26, 'far side: a year later'),
    LOOK.ink(W - 18, cy + 4, 'us', { anchor: 'end' }),
  );
  const [y0, gx0, gw] = [216, 30, 130];
  const graph = (x: number, d: string, name: string) => [line(x, y0, x + gw, y0, INKS.ink, 1), svg('path', { d, fill: 'none', stroke: gold, 'stroke-width': 2 }), LOOK.soft(x, y0 + 18, name)];
  art.svg.append(
    ...graph(gx0, `M${gx0},${y0}H${gx0 + 60}L${gx0 + 63},${y0 - 44}L${gx0 + 66},${y0}H${gx0 + gw}`, 'the flare at the source'),
    ...graph(gx0 + 170, `M${gx0 + 170},${y0}H${gx0 + 200}L${gx0 + 210},${y0 - 14}H${gx0 + 260}L${gx0 + 270},${y0}H${gx0 + 170 + gw}`, 'what we see: a year long'),
    LOOK.soft(16, 254, 'A change within days: a source no more than'), LOOK.soft(16, 270, 'a few light-days across.'),
  );
  return done(art);
}

/** Lines of sight in an ageless universe and in one 13.8 billion years old. */
function olbers() {
  const art = dark(270, 'In an endless, ageless universe every line of sight ends on a star; in one with a beginning most reach the dark', 2);
  const panel = (ox: number, ageless: boolean) => {
    const [cx, cy] = [ox + 84, 132];
    const out: SVGElement[] = [];
    const rng = makeRng(ageless ? 7 : 8);
    if (!ageless) out.push(svg('circle', { cx, cy, r: 62, fill: 'none', stroke: INKS.pale, 'stroke-width': 1, 'stroke-dasharray': '3 4' }));
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * 2 * Math.PI + 0.2;
      const reach = ageless ? 30 + rng() * 40 : k % 4 === 0 ? 24 + rng() * 34 : 78;
      const [x, y] = [cx + reach * Math.cos(a), cy + reach * Math.sin(a)];
      out.push(line(cx, cy, x, y, GOLD, 1, { opacity: 0.7 }));
      if (ageless || k % 4 === 0) out.push(starMark(x, y, 3.4, { night: true }));
    }
    out.push(svg('circle', { cx, cy, r: 3, fill: COL.earth, stroke: INKS.cream, 'stroke-width': 1 }));
    return out;
  };
  art.svg.append(...panel(6, true), ...panel(186, false),
    LOOK.cream(16, 24, 'endless and ageless'), LOOK.pale(16, 226, 'every sight line ends'), LOOK.pale(16, 241, 'on a star: the sky'), LOOK.pale(16, 256, 'would blaze'),
    LOOK.cream(196, 24, 'with a beginning'), LOOK.pale(196, 226, 'we see only as far'), LOOK.pale(196, 241, 'as light has come:'), LOOK.pale(196, 256, 'the gaps are dark'));
  return done(art);
}

const DIAGRAMS: Record<string, () => Element> = { eratosthenes, kepler, parallax, rungs, onion, pulsar, flicker, olbers };
const diagram: PlateDrawing = (o) => {
  const make = DIAGRAMS[str(o.diagram)];
  if (!make) throw new Error(`no diagram called ${str(o.diagram)}`);
  return make();
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { still, spectra, chart, diagram };
