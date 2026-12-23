// Lesson 4, Climate in a lake's mud: what a varve is, and how a closed lake
// rises and falls with the rain, leaving trees on its floor in a drought and
// heavy oxygen in its mud.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, player, slider } from './kit';
import { bed, LOOK, slab } from './look';

const W = 400;
/** The year the figure's drought begins. */
const START = 80;

// ---- A varve, close up -----------------------------------------------------------

export const varveFigure = (): { node: HTMLElement } => {
  const s = LOOK.still(W, 262);
  const [x, w] = [16, 124];
  s.svg.append(LOOK.ink(16, 22, 'A core of glacial lake clay, cut lengthwise', { as: 'title' }));
  // Couplets from the top down: a pale summer silt, thick or thin, over the dark winter clay before it.
  const thick = [17, 10, 33, 13, 24, 7, 15, 25];
  const rng = makeRng(5);
  let y = 36;
  thick.forEach((h, i) => {
    s.svg.append(slab(x, y, w, h, '#ecdfc0', i + 3));
    // Grit in the pale layer: only it is coarse enough to see.
    for (let k = 0; k < h * 0.9; k++) s.svg.append(svg('circle', { cx: x + 4 + rng() * (w - 8), cy: y + 4.5 + rng() * Math.max(0, h - 6), r: 0.9, fill: '#b59c6b' }));
    s.svg.append(slab(x, y + h, w, 6, COL.mud, i + 20));
    if (i === 2) {
      const [a, b] = [y, y + h + 6];
      s.svg.append(svg('path', { d: `M148,${a + 1}h8M148,${b}h8M152,${a + 1}V${b}`, stroke: LOOK.color.ink, 'stroke-width': 1.6, fill: 'none' }),
        LOOK.ink(166, a + 4, 'one varve: one year', { as: 'title' }), LOOK.soft(166, a + 21, 'pale silt from the summer melt,'), LOOK.soft(166, a + 36, 'then dark clay under winter ice'));
    }
    if (i === 4 || i === 5) s.svg.append(svg('path', { d: `M${x + w + 4},${y + h / 2}H160`, stroke: LOOK.color.ink, 'stroke-width': 1.3 }), ...(i === 4
      ? [LOOK.ink(166, y + 4, 'thick pale layer:', { color: LOOK.deep(COL.warm) }), LOOK.soft(166 + 101, y + 4, 'a warm summer,'), LOOK.soft(166, y + 19, 'much melt')]
      : [LOOK.ink(166, y + 9, 'thin pale layer:', { color: LOOK.deep(COL.cold) }), LOOK.soft(166 + 95, y + 9, 'a cool summer')]));
    y += h + 6;
  });
  s.svg.append(LOOK.soft(16, y + 18, 'older years below'));
  return { node: s.node };
};

// ---- A closed lake through a drought -------------------------------------------

export interface LakeYear {
  year: number;
  /** Rain as a share of the long-term average. */
  rain: number;
  /** Lake level in metres against its long-term average (negative is lower). */
  level: number;
  /** Heavy oxygen of the lake water, per mil: higher as the lake shrinks by evaporation. */
  heavy: number;
  /** Years the lake has stood more than 30 m low (a forest takes hold on the floor after about 25). */
  dry: number;
}

/**
 * A lake with no outlet, year by year. Its level climbs when more rain falls
 * than its surface evaporates, and settles back toward the level where the
 * two balance with a lag of about 15 years (a bigger lake evaporates more).
 * A drought of `length` years starting at `start` cuts the rain to `depth`
 * of its average. A sketch with round numbers, not Bosumtwi's own budget.
 */
export function lakeRun(start: number, length: number, depth = 0.7, years = 300): LakeYear[] {
  const out: LakeYear[] = [];
  let level = 0;
  let dry = 0;
  for (let y = 0; y < years; y++) {
    const wiggle = 0.06 * Math.sin(y * 0.9) + 0.04 * Math.sin(y * 2.3);
    const rain = (y >= start && y < start + length ? depth : 1) + wiggle;
    // Equilibrium level for this rain: 50 m lower for a rain at 70% of average.
    const target = (rain - 1) * (50 / 0.3);
    level += (target - level) / 15;
    dry = level < -30 ? dry + 1 : 0;
    out.push({ year: y, rain, level, heavy: 2 - level * 0.08, dry });
  }
  return out;
}

export const lakeLevelFigure = figure(['drowned'], (ctx, t) => {
  const f = LOOK.frame(W, 322, 5);
  let length = 60;
  let depth = 0.7;
  let now = 0;
  let run = lakeRun(START, length, depth);
  // The crater in section: water at its level, trees on the dry floor.
  const Yl = (m: number) => 72 - m * 1.1;
  const floorAt = (x: number) => 30 + 150 * (1 - ((x - 200) / 176) ** 2);
  const floor = Array.from({ length: 89 }, (_, i) => [24 + i * 4, floorAt(24 + i * 4)] as const);
  const a = axes(LOOK, { x: 48, y: 222, w: 340, h: 52, across: { from: 0, to: 300, marks: [] }, up: { from: -70, to: 12, marks: [[0, '0 m'], [-30, '−30']] } });
  const g = svg('g');
  f.svg.append(...a.ground, LOOK.ink(48, 214, 'Lake level'), LOOK.soft(42, 294, 'mud', { anchor: 'end' }), svg('rect', { x: 48, y: 282, width: 340, height: 16, fill: '#ffffff', opacity: 0.4 }), LOOK.soft(48, 313, 'year 0, oldest'), LOOK.soft(388, 313, 'year 300', { anchor: 'end' }), g);
  const paint = () => {
    const at = run[Math.round(now)];
    const past = run.slice(0, Math.round(now) + 1);
    const water = Yl(at.level);
    const wet = floor.filter(([, y]) => y > water);
    const grown = past.some((r) => r.dry >= 25);
    const lowest = Math.min(...past.map((r) => r.level));
    const parts: SVGElement[] = [];
    if (wet.length > 1) parts.push(svg('polygon', { points: [[wet[0][0] - 2, water], ...wet, [wet[wet.length - 1][0] + 2, water]].map((p) => p.join(',')).join(' '), fill: '#8dbad0' }), svg('line', { x1: wet[0][0] - 2, y1: water, x2: wet[wet.length - 1][0] + 2, y2: water, stroke: LOOK.deep(COL.water), 'stroke-width': 2.2 }));
    parts.push(bed(floor, [[24, 194], [376, 194]], '#a99e8d', 6));
    parts.push(svg('line', { x1: 60, y1: Yl(0), x2: 340, y2: Yl(0), stroke: LOOK.deep(COL.water), 'stroke-width': 1, 'stroke-dasharray': '4 4' }), LOOK.soft(200, Yl(0) - 6, 'average level', { anchor: 'middle' }));
    // Trees: they grow on floor below the average shore that has been dry long enough, and stand drowned once the water returns.
    if (grown) for (let x = 24; x <= 376; x += 11) {
      const y = floorAt(x);
      if (y < Yl(0) + 4 || y > Yl(lowest + 10)) continue;
      const under = y > water;
      parts.push(under
        ? svg('path', { d: `M${x},${y + 1}V${y - 17}M${x},${y - 8}l-5,-5M${x},${y - 11}l5,-5`, stroke: '#4b3524', 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round' })
        : svg('g', {}, svg('path', { d: `M${x},${y + 1}V${y - 9}`, stroke: '#4b3524', 'stroke-width': 2 }), svg('ellipse', { cx: x, cy: y - 14, rx: 5.4, ry: 7.5, fill: COL.plant })));
    }
    const X = a.X;
    parts.push(
      svg('rect', { x: X(START), y: 222, width: X(START + length) - X(START), height: 52, fill: COL.sand, 'fill-opacity': 0.45 }), LOOK.ink(X(START + length / 2), 214, length ? 'drought' : '', { anchor: 'middle', color: LOOK.deep(COL.sand) }),
      a.curve(run.map((r) => [r.year, Math.min(12, r.level)] as const), LOOK.color.soft, 1, '2 3'),
      a.curve(past.map((r) => [r.year, Math.min(12, r.level)] as const), LOOK.deep(COL.water)), a.dot(now, Math.min(12, at.level), LOOK.deep(COL.water)));
    // The core: a band for each year so far, darker where the water was heavier.
    past.forEach((r, i) => parts.push(svg('rect', { x: X(i), y: 282, width: 1.3, height: 16, fill: COL.heavy, opacity: 0.12 + 0.85 * Math.max(0, Math.min(1, (r.heavy - 1) / 5)) })));
    parts.push(LOOK.ink(12, 18, `Year ${Math.round(now)}`, { as: 'title' }), LOOK.soft(388, 18, `rain ${Math.round(at.rain * 100)}% of average, lake ${at.level < -0.5 ? '−' : ''}${Math.abs(Math.round(at.level))} m`, { anchor: 'end' }));
    redraw(g, ...parts);
    const drowned = grown && at.level > lowest + 20;
    f.readout.textContent = drowned
      ? 'The rain came back and the lake rose over the trees that grew on its floor. They stand drowned, rooted far below today\'s shore: a gauge of how low the lake fell and, by their rings and radiocarbon, when.'
      : at.dry >= 25
        ? `The lake has stood more than 30 m low for ${at.dry} years, long enough for forest on the bare floor. Evaporation leaves the shrunken lake, and its mud, richer in heavy oxygen.`
        : at.level < -5
          ? `Less rain than evaporation: the lake falls, more slowly as its shrinking surface loses less water. Its water grows heavier, and so does the mud. ${at.dry ? `More than 30 m low for ${at.dry} years; trees need about 25.` : ''}`
          : 'Rain and evaporation roughly balance, and the lake stands near its average level.';
    if (drowned && t.goal === 'drowned') t.done();
  };
  const remake = () => { run = lakeRun(START, length, depth); paint(); };
  const ts = slider('Year', 0, 299, 1, now, (v) => `${Math.round(v)}`, (v) => { now = v; paint(); }, 'mud');
  const ls = slider('Drought lasts', 0, 120, 5, length, (v) => `${Math.round(v)} years`, (v) => { length = v; remake(); }, 'warm');
  const rs = slider('Rain in the drought', 60, 95, 5, 70, (v) => `${Math.round(v)}% of average`, (v) => { depth = v / 100; remake(); }, 'water');
  f.controls.append(player(ts, ctx, { seconds: 10 }).node, ts.node, ls.node, rs.node);
  paint();
  return f.node;
});

/** The lake's level through a run, as points, for a test or a chart. */
export const levels = (start: number, length: number) => lakeRun(start, length).map((r) => [r.year, r.level] as [number, number]);

export const FIGS = {
  varve: varveFigure,
  'lake-level': lakeLevelFigure,
};
