// Lesson 9, Continents that fit: South America turned about Bullard's pole to
// meet Africa, by its coastline or by the edge of its continental shelf (the
// 1000 m depth line); and the fitted pair with the fossils and old rocks that
// match across the join.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { segmented } from 'didactics/ui';
import data from '../data/atlantic.json';
import { COL, figure, guessFirst, player, rgbOf, slider } from './kit';
import { INK, LOOK } from './look';

type LL = [number, number];
type V3 = [number, number, number];

const W = 400;
const H = 300;
/** Bullard, Everett and Smith (1965): South America to Africa about 44° N 30.6° W, by 57°. */
const POLE: LL = [-30.6, 44.0];
const ANGLE = 57;

const rad = (d: number) => (d * Math.PI) / 180;
const xyz = ([lon, lat]: LL): V3 => [Math.cos(rad(lat)) * Math.cos(rad(lon)), Math.cos(rad(lat)) * Math.sin(rad(lon)), Math.sin(rad(lat))];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** `v` turned by `deg` about the axis through `pole` (right-handed). */
function turn(v: V3, pole: LL, deg: number): V3 {
  const k = xyz(pole);
  const a = rad(deg);
  const c = Math.cos(a);
  const s = Math.sin(a);
  const kv = dot(k, v);
  const cross: V3 = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
  return [0, 1, 2].map((i) => v[i] * c + cross[i] * s + k[i] * kv * (1 - c)) as V3;
}

/** An orthographic view centred on the South Atlantic. */
const CENTRE: LL = [-15, -10];
const R = 190;
function project(v: V3): [number, number, boolean] {
  const [lon0, lat0] = [rad(CENTRE[0]), rad(CENTRE[1])];
  const lon = Math.atan2(v[1], v[0]);
  const lat = Math.asin(Math.max(-1, Math.min(1, v[2])));
  const cosc = Math.sin(lat0) * Math.sin(lat) + Math.cos(lat0) * Math.cos(lat) * Math.cos(lon - lon0);
  const x = Math.cos(lat) * Math.sin(lon - lon0);
  const y = Math.cos(lat0) * Math.sin(lat) - Math.sin(lat0) * Math.cos(lat) * Math.cos(lon - lon0);
  return [W / 2 + R * x, H / 2 - R * y, cosc > 0];
}

type Edge = 'coast' | 'shelf';
const D = data as unknown as Record<string, number[][]>;
const outline = (c: 'sa' | 'af', e: Edge) => D[`${c}_${e}`].map((p) => xyz(p as LL));
const fitIdx = (c: 'sa' | 'af', e: Edge) => D[`${c}_${e}_fit`] as unknown as number[];

/** Path through points, broken where the outline jumps (where it was cut at the data's edge). */
function path(pts: V3[]): string {
  let d = '';
  let prev: V3 | null = null;
  for (const v of pts) {
    const [x, y, front] = project(v);
    const jump = !prev || Math.acos(Math.max(-1, Math.min(1, dot(prev, v)))) > rad(3);
    d += `${jump || !front ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    prev = v;
  }
  return d;
}

/** The typical gap, km, from South America's Atlantic edge to Africa's. */
function gap(sa: V3[], af: V3[]): number {
  const d = sa.map((p) => Math.min(...af.map((q) => Math.acos(Math.max(-1, Math.min(1, dot(p, q)))))) * 6371).sort((a, b) => a - b);
  return d[Math.floor(d.length / 2)];
}

const OCEAN = '#dbe7ea';
const GROUND = '#dcc9a2';
/** The names of the two continents, over the drawing. */
const named = (x: number, y: number, text: string) => LOOK.ink(Math.max(68, x), y, text, { as: 'title', anchor: 'middle', edge: GROUND });
/** Africa's north coast, roughly, which the depth line's data leaves out. */
const NORTH = ([[-6, 36], [10, 37.2], [11, 33.5], [20, 31], [32, 31.4], [36, 26], [38.5, 19], [43, 12.5]] as LL[]).map(xyz);
const AF_SHELF = outline('af', 'shelf');
/** A continent as an even wash, without its outline (which is cut at the edge of the data). */
const wash = (pts: V3[]) => svg('polygon', { points: [...pts, ...(pts === AF_SHELF ? NORTH : [])].map(project).filter((p) => p[2]).map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '), fill: GROUND });
const stroke = (d: string, color: string, width: number, dash = '') => svg('path', { d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...(dash ? { 'stroke-dasharray': dash } : {}) });
/** The edge that is being fitted, over a pale rim so it shows on land and sea. */
const edgeLine = (pts: V3[], color: string) => [stroke(path(pts), '#fffaf0', 4.6), stroke(path(pts), color, 2.4)];

function graticule(): SVGElement[] {
  const out: SVGElement[] = [svg('circle', { cx: W / 2, cy: H / 2, r: R, fill: OCEAN })];
  for (let lon = -90; lon <= 60; lon += 30) {
    const pts: V3[] = [];
    for (let lat = -80; lat <= 80; lat += 4) pts.push(xyz([lon, lat]));
    out.push(svg('path', { d: path(pts), fill: 'none', stroke: '#fff', 'stroke-width': 0.8 }));
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const pts: V3[] = [];
    for (let lon = -110; lon <= 80; lon += 4) pts.push(xyz([lon, lat]));
    out.push(svg('path', { d: path(pts), fill: 'none', stroke: '#fff', 'stroke-width': 0.8 }));
  }
  return out;
}

// What it is for: seeing that the edges of the shelves fit much better than the
// coastlines do. So the two facing edges are the strong lines, and the gap each
// outline is left with stays on the drawing to be compared.
export const fitFigure = figure(['fitted'], (_ctx, t) => {
  const f = LOOK.frame(W, H + 62, 4);
  f.svg.setAttribute('aria-label', 'A globe centered on the South Atlantic, with South America on the left and Africa on the right. As the ocean closes, South America swings across until its Atlantic edge meets Africa’s.');
  const g = svg('g');
  f.svg.append(g);
  let close = 0;
  let edge: Edge = 'coast';
  const left: Partial<Record<Edge, number>> = {};
  const [SA, AF] = [LOOK.deep(COL.heat), LOOK.deep(COL.water)];
  const paint = () => {
    const deg = (close / 100) * ANGLE;
    const sa = outline('sa', edge).map((v) => turn(v, POLE, deg));
    const af = edge === 'shelf' ? AF_SHELF : outline('af', 'coast');
    const [e1, e2] = [fitIdx('sa', edge).map((i) => sa[i]), fitIdx('af', edge).map((i) => af[i])];
    const apart = Math.round(gap(e1, e2) / 10) * 10;
    if (close >= 97) left[edge] = apart;
    const [lx, ly] = project(turn(xyz([-58, -9]), POLE, deg));
    const row = (y: number, e: Edge, name: string) => {
      const km = left[e];
      return [
        LOOK.soft(12, y, name, { color: e === edge ? INK : LOOK.color.soft }),
        km === undefined ? LOOK.soft(102, y, 'not closed yet') : svg('rect', { x: 102, y: y - 9, width: km / 5.2, height: 10, rx: 1.5, fill: COL.old }),
        km === undefined ? null : LOOK.ink(108 + km / 5.2, y, `${km} km`, { color: LOOK.deep(COL.old) }),
      ];
    };
    redraw(g,
      ...graticule(), wash(af), wash(sa),
      stroke(path(af), LOOK.color.soft, 1), edge === 'shelf' ? stroke(path(NORTH), LOOK.color.soft, 1) : null, stroke(path(sa), LOOK.color.soft, 1),
      ...edgeLine(e2, AF), ...edgeLine(e1, SA),
      named(project(xyz([20, 6]))[0], project(xyz([20, 6]))[1], 'Africa'), named(lx, ly, 'South America'),
      svg('rect', { y: H, width: W, height: 62, fill: LOOK.paper[1] }), svg('path', { d: `M0,${H}H${W}`, stroke: INK, 'stroke-width': 1.2 }),
      LOOK.ink(12, H + 19, 'typical gap or overlap once closed'), ...row(H + 36, 'coast', 'coastlines'), ...row(H + 53, 'shelf', 'shelf edges'),
    );
    f.readout.textContent = close < 2
      ? `The continents where they are now, ${edge === 'shelf' ? 'drawn by the edges of their shelves' : 'drawn by their coastlines'}.`
      : `South America turned ${Math.round(deg)}° about a pole near the Azores. Along the Atlantic edges, the typical gap or overlap is now about ${apart} km.${close >= 97 ? (edge === 'shelf' ? ' This is Bullard’s 1965 fit: the shelf edges meet closely along most of their length.' : ' The coastlines meet only roughly. Switch to the shelf edges.') : ''}`;
    if (close >= 97 && edge === 'shelf' && t.goal === 'fitted') t.done();
  };
  const move = slider('Close the Atlantic', 0, 100, 1, 0, (v) => `${v}%`, (v) => { close = v; paint(); }, 'heat');
  const which = segmented([{ value: 'coast', label: 'Coastlines' }, { value: 'shelf', label: 'Shelf edges' }] as const, 'coast', (v) => { edge = v; paint(); });
  f.controls.append(which, move.node);
  paint();
  guessFirst(t, f, {
    ask: 'Close the Atlantic and fit South America against Africa. Which outline do you expect to fit better: the coastlines, or the edges of the continental shelves, where the sea floor drops to the deep ocean? Guess first.',
    options: ['The coastlines', 'The shelf edges', 'Neither fits well'],
    answer: 1, reveal: 'done',
    sliders: [move],
    hidden: [which],
    after: (guess) => {
      paint();
      f.readout.textContent = `You guessed ${['the coastlines', 'the shelf edges', 'neither'][guess]}. Close the ocean, then compare the two outlines.`;
    },
  });
  return f.node;
});

// ---- The fitted pair, with what matches across the join ---------------------------------

export const gondwanaStill = () => {
  const { node, svg: s } = LOOK.still(W, H);
  const sa = outline('sa', 'shelf').map((v) => turn(v, POLE, ANGLE));
  const af = AF_SHELF;
  const at = (p: LL, onSA: boolean) => project(onSA ? turn(xyz(p), POLE, ANGLE) : xyz(p));
  const patch = (p: LL, onSA: boolean, rx: number, ry: number, fill: string) => {
    const [x, y] = at(p, onSA);
    return svg('ellipse', { cx: x, cy: y, rx, ry, fill, 'fill-opacity': 0.72 });
  };
  const spot = (p: LL, onSA: boolean, dx = 0, dy = 0): [number, number] => { const [x, y] = at(p, onSA); return [x + dx, y + dy]; };
  const [FOSSIL, OLD] = [LOOK.deep(COL.fossil), LOOK.deep(COL.old)];
  s.append(
    ...graticule(), wash(af), wash(sa),
    patch([-51, -27], true, 16, 22, COL.fossil), patch([17, -25], false, 14, 22, COL.fossil),
    patch([-45, -3], true, 12, 9, COL.old), patch([-2, 7], false, 18, 10, COL.old),
    stroke(path(af), INK, 1.2), stroke(path(NORTH), INK, 1.2), stroke(path(sa), INK, 1.2),
    ...edgeLine(fitIdx('sa', 'shelf').map((i) => sa[i]), LOOK.deep(COL.heat)),
    named(...spot([24, 3], false), 'Africa'), named(...spot([-60, -8], true), 'South America'),
    LOOK.ink(130, 46, 'rocks 2 billion', { anchor: 'end', color: OLD }), ...LOOK.tag(spot([-2, 7], false, -6, -4), [130, 61], 'years old', [], { color: OLD, anchor: 'end' }),
    ...LOOK.tag(spot([17, -25], false, 9, 6), [312, 232], 'fossil', ['Mesosaurus'], { color: FOSSIL }),
    LOOK.ink(12, H - 12, 'red: the join', { color: LOOK.deep(COL.heat) }),
  );
  s.setAttribute('aria-label', 'South America fitted against Africa by the edges of their continental shelves. Fossils of the freshwater reptile Mesosaurus are found in southern Brazil and in southwestern Africa, on either side of the join; two-billion-year-old rocks near São Luís in Brazil continue into Ghana.');
  return { node };
};

// ---- The South Atlantic opening, played (lesson 10) ----------------------------------------

/** When the South Atlantic began to open, million years ago (simplified: one pole, a steady rate). */
export const OPENED = 130;
/** South America's turn back toward Africa about Bullard's pole, `ma` million years ago: 0 today, the full fit before the opening. */
export const turnAt = (ma: number) => (ANGLE * Math.max(0, Math.min(OPENED, ma))) / OPENED;

/** Ocean floor's colour by its age: red at the ridge, through sand, to blue at the oldest. */
const AGE_RAMP: readonly [number, string][] = [[0, '#c4462f'], [35, '#e3a23d'], [70, '#e3d27a'], [100, '#7fb3a8'], [OPENED, '#3d6ea6']];
function ageColor(ma: number): string {
  let i = 1;
  while (i < AGE_RAMP.length - 1 && ma > AGE_RAMP[i][0]) i++;
  const [a0, c0] = AGE_RAMP[i - 1];
  const [a1, c1] = AGE_RAMP[i];
  const k = Math.max(0, Math.min(1, (ma - a0) / (a1 - a0)));
  const p = rgbOf(c0);
  const q = rgbOf(c1);
  return `rgb(${p.map((v, j) => Math.round(v + k * (q[j] - v))).join(',')})`;
}

/** A closed path through points (front of the globe only). */
function shape(pts: V3[]): string {
  return pts.map((v, i) => {
    const [x, y] = project(v);
    return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join('') + 'Z';
}

// What it is for: seeing that new floor is made in the middle and carried off
// both ways, so its age runs in matching bands out to the continents.
export const openingFigure = figure(['opened'], (ctx, t) => {
  const f = LOOK.frame(W, H + 46, 4);
  f.svg.setAttribute('aria-label', 'A globe centered on the South Atlantic. South America and Africa start joined. An ocean opens between them, its floor in bands of color by age, youngest along the ridge in the middle and oldest against both continents.');
  const g = svg('g');
  f.svg.append(g);
  const START = 150;
  let pos = 0;
  const saEdge = fitIdx('sa', 'shelf').map((i) => outline('sa', 'shelf')[i]);
  const saAll = outline('sa', 'shelf');
  const afAll = AF_SHELF;
  const afEdge = fitIdx('af', 'shelf').map((i) => afAll[i]);
  /** An isochron: the ridge `age` million years ago, as it sits now on Africa's side or on South America's. */
  const iso = (age: number, now: number, side: 'af' | 'sa') => {
    const deg = side === 'af' ? (ANGLE + turnAt(age)) / 2 : turnAt(now) + (ANGLE - turnAt(age)) / 2;
    return saEdge.map((v) => turn(v, POLE, deg));
  };
  const paint = () => {
    const ma = START - pos;
    const now = Math.min(OPENED, ma);
    const sa = saAll.map((v) => turn(v, POLE, turnAt(now)));
    const parts: SVGElement[] = [...graticule(), wash(afAll), wash(sa)];
    const STEP = 5;
    if (ma < OPENED) {
      for (let a = OPENED; a > now; a -= STEP) {
        const b = Math.max(now, a - STEP);
        const fill = ageColor((a + b) / 2);
        for (const side of ['af', 'sa'] as const) {
          const p = iso(a, now, side);
          const q = iso(b, now, side);
          parts.push(svg('path', { d: shape([...p, ...q.reverse()]), fill, stroke: fill, 'stroke-width': 0.4 }));
        }
      }
      const ridge = path(iso(now, now, 'af'));
      parts.push(stroke(ridge, '#fff4dc', 4), stroke(ridge, INK, 1.8, '5 3'));
    }
    parts.push(
      stroke(path(afAll), INK, 1.3), stroke(path(NORTH), INK, 1.3), stroke(path(sa), INK, 1.3),
      named(project(xyz([22, 5]))[0], project(xyz([22, 5]))[1], 'Africa'),
      named(...(project(turn(xyz([-58, -12]), POLE, turnAt(now))).slice(0, 2) as [number, number]), 'South America'),
      LOOK.ink(W - 10, 24, ma < 0.5 ? 'Today' : `${Math.round(ma)} million`, { as: 'title', anchor: 'end' }),
      ma < 0.5 ? svg('g') : LOOK.ink(W - 10, 40, 'years ago', { anchor: 'end' }),
    );
    // The key: age of the ocean floor, as old as it can be by now.
    const [kx, ky, kw] = [176, H + 12, 208];
    parts.push(svg('rect', { y: H, width: W, height: 46, fill: LOOK.paper[1] }), svg('path', { d: `M0,${H}H${W}`, stroke: INK, 'stroke-width': 1.2 }));
    for (let a = 0; a < OPENED; a += 5) parts.push(svg('rect', { x: kx + (a / OPENED) * kw, y: ky, width: kw / 26 + 0.3, height: 10, fill: ageColor(a + 2.5) }));
    parts.push(LOOK.ink(12, ky + 9, 'age of the ocean floor'), LOOK.soft(kx, ky + 26, 'new'), LOOK.soft(kx + kw, ky + 26, `${OPENED} million years`, { anchor: 'end' }));
    redraw(g, ...parts);
    const width = gap(saEdge.map((v) => turn(v, POLE, turnAt(now))), afEdge);
    f.readout.textContent = ma > OPENED + 0.5
      ? `${Math.round(ma)} million years ago: South America and Africa are one continent, part of Gondwana, with the matching rocks and fossils side by side.`
      : ma >= OPENED - 6
        ? `${Math.round(ma)} million years ago: a rift splits the continent and the sea floods in. Basalt wells up in the gap and becomes the first ocean floor.`
        : `${ma < 0.5 ? 'Today' : `${Math.round(ma)} million years ago`}: the ocean is about ${Math.round(width / 100) * 100} km wide. New floor forms at the ridge (dashed) and is carried away on both sides, so the youngest floor is in the middle and the oldest lies against the continents, in matching bands on either side.${ma < 0.5 ? ` Spread over ${OPENED} million years, that is about ${(width * 1e5 / (OPENED * 1e6)).toFixed(1)} cm a year.` : ''}`;
    if (ma < 0.5 && t.goal === 'opened') t.done();
  };
  const ts = slider('Time', 0, START, 1, 0, (v) => (v >= START ? 'today' : `${START - v} million years ago`), (v) => { pos = v; paint(); }, 'heat');
  f.controls.append(player(ts, ctx, { seconds: 15 }).node, ts.node);
  paint();
  return f.node;
});
