// Branch W3, The lake Seattle saved: phosphorus from sewage plants, the
// algae it fed and the water's clarity, 1940 to 1990, with the sewage
// diversion and the return of Daphnia as switches.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { pathOf } from '../../../../models/diagram-art/src/lines';
import { block, chart, deep, path, spot } from './chart';
import { COL, figure, toggles } from './kit';
import { LOOK } from './look';

const W = 400;
export const FIRST = 1940;
export const LAST = 1990;

export interface Lake {
  /** Sewage diverted to Puget Sound in stages from 1963 to 1968. */
  divert: boolean;
  /** Daphnia take over the lake's plankton from 1976. */
  daphnia: boolean;
}

/** Phosphorus from sewage each year, relative to 1962 = 1. */
export function sewage(o: Lake, year: number): number {
  const grown = Math.max(0, Math.min(1, (year - 1941) / 21));
  if (!o.divert || year < 1963) return grown;
  return grown * Math.max(0.02, 1 - (year - 1963) / 5);
}

/**
 * Year by year: phosphorus in the lake (µg/L), algae (chlorophyll, µg/L) and
 * clarity (the depth a white disk can be seen, m). The lake flushes its water
 * in about three years; algae follow phosphorus; Daphnia graze them down.
 * A model.
 */
export function lakeYears(o: Lake): { p: number[]; algae: number[]; clear: number[] } {
  let p = 18;
  const out = { p: [] as number[], algae: [] as number[], clear: [] as number[] };
  for (let y = FIRST; y <= LAST; y++) {
    const target = 18 + 52 * sewage(o, y);
    p += (target - p) / 3;
    const grazed = o.daphnia && y >= 1976 ? 0.35 : 1;
    const algae = Math.max(1, 0.55 * (p - 12)) * grazed;
    out.p.push(p);
    out.algae.push(algae);
    out.clear.push(10 / (1.3 + 0.32 * algae));
  }
  return out;
}

/**
 * What the reader should be able to work out: cut the phosphorus and the algae
 * follow; put a grazer back and the algae fall again with the phosphorus as it
 * was. Below, the same years looking down into the lake: the disk goes out of
 * sight sooner in green water. Dashes keep the lake with nothing done.
 */
export const lakeWaFigure = figure(['clear'], (_ctx, t) => {
  const f = LOOK.frame(W, 304, 4);
  const g = svg('g');
  f.svg.append(g);
  const o: Lake = { divert: false, daphnia: false };
  const none = lakeYears(o);
  const paint = () => {
    const { ink, soft } = LOOK;
    const run = lakeYears(o);
    const at = (arr: number[]) => arr.map((v, i) => [FIRST + i, v] as const);
    const marks = [1940, 1950, 1960, 1970, 1980, 1990].map((y): [number, string] => [y, String(y)]);
    const a = chart({ x: 34, y: 30, w: 276, h: 112, across: { from: FIRST, to: LAST, marks: [] }, up: { from: 0, to: 80, marks: [0, 40, 80], name: 'Phosphorus and algae, µg per liter' } });
    // Depth runs down from the surface.
    const b = chart({ x: 34, y: 188, w: 276, h: 78, across: { from: FIRST, to: LAST, marks }, up: { from: -6, to: 0, marks: [[0, '0'], [-3, '3'], [-6, '6']], name: 'How deep a white disk can be seen, meters' } });
    const depth = run.clear.map((v, i) => [b.X(FIRST + i), b.Y(-v)] as const);
    const end = LAST - FIRST;
    const changed = o.divert || o.daphnia;
    redraw(g,
      ...(o.divert ? [block(a.X(1963), 30, a.X(1968) - a.X(1963), 236, COL.heat, { opacity: 0.12 }), soft(a.X(1968), 157, 'sewage diverted', { anchor: 'end' })] : []),
      ...a.ground, ...b.ground,
      ...(changed ? [a.curve(at(none.p), COL.heat, 1.2, '3 3'), a.curve(at(none.algae), COL.plant, 1.2, '3 3')] : []),
      a.curve(at(run.p), COL.heat),
      ...a.ridge(at(run.algae), COL.plant),
      soft(316, a.Y(run.p[end]) + 4, 'phosphorus', { color: deep(COL.heat) }),
      soft(316, a.Y(run.algae[end]) + 4, 'algae', { color: deep(COL.plant) }),
      // Clear water down to where the disk is lost, green below.
      block(34, 188, 276, 78, '#5f7f3c', { opacity: 0.55 }),
      path(pathOf([[34, 188], ...depth, [310, 188]], true), '#bfe0ea'),
      b.curve(run.clear.map((v, i) => [FIRST + i, -v] as const), COL.sea),
      ...(changed ? [b.curve(none.clear.map((v, i) => [FIRST + i, -v] as const), LOOK.color.ink, 1.2, '3 3')] : []),
      ...(o.daphnia ? [a.moment(1976, LOOK.color.ink), b.moment(1976, LOOK.color.ink), soft(a.X(1976) + 4, 58, 'Daphnia')] : []),
      spot(depth[end][0], depth[end][1], 5, '#ffffff', { stroke: LOOK.color.ink, 'stroke-width': 1.3 }),
      ink(318, depth[end][1] + 4, `${run.clear[end].toFixed(1)} m`, { color: deep(COL.sea) }),
      ...(changed ? [soft(388, 298, 'dashes: nothing done', { anchor: 'end' })] : []),
    );
    const i62 = 1962 - FIRST;
    f.readout.textContent = `In 1962 a white disk vanished ${run.clear[i62].toFixed(1)} m down. By ${LAST}, ${run.clear[end].toFixed(1)} m. ${!o.divert ? 'With the sewage still pouring in, the lake stays green.' : !o.daphnia ? 'Diverting the sewage cut the phosphorus and the algae, and the water cleared.' : 'Then Daphnia grazed the algae down further, and the water cleared again.'}`;
    if (o.divert && o.daphnia) t.done();
  };
  const sw = toggles(['Divert the sewage, 1963 to 1968', 'Daphnia return, 1976'], [false, false], (on) => { o.divert = on[0]; o.daphnia = on[1]; paint(); });
  f.controls.append(sw.node);
  paint();
  return f.node;
});
