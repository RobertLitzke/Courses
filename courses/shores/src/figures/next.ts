// Lesson 4, A shore that will move again: a marsh on a Washington bay over a
// thousand years, with a great earthquake at the start and another 500 years
// later. Between them, mud and the slowly rising land lift the surface while
// the sea rises. Built on the idea of marsh models since Morris and others
// (2002): the deeper the surface, the more mud it gets. A model.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, slider } from './kit';
import { LOOK, mudscape } from './look';
import { BEFORE, LOW_MARSH, HIGH_MARSH, zoneOf } from './sunk';

const W = 400;

/** The drop in each earthquake, m, and the years between them. */
export const DROP = 1.0;
export const GAP = 500;
export const SPAN = 1000;

export interface CycleOptions {
  /** Sea-level rise, mm a year. */
  sea: number;
  /** Land rise between earthquakes, mm a year. */
  land: number;
  /** Mud laid each year as a share of the depth below the highest tides. */
  mud: number;
}

/** The surface, m relative to the highest regular tides, at each year from 0 to SPAN. */
export function cycle(o: CycleOptions): number[] {
  const out: number[] = [];
  let z = BEFORE - DROP;
  for (let y = 0; y <= SPAN; y++) {
    if (y === GAP) z -= DROP;
    out.push(z);
    const gain = o.mud * Math.max(0, -z) + (o.land - o.sea) / 1000;
    z += gain;
  }
  return out;
}

/** The first year (after the earthquake at `from`) that the surface is marsh again, or null if it never is before the next. */
export function marshReturns(z: readonly number[], from: number): number | null {
  for (let y = from; y < Math.min(z.length, from + GAP); y++) if (z[y] >= LOW_MARSH) return y - from;
  return null;
}

export const cycleFigure = figure(['drown'], (_ctx, t) => {
  const f = LOOK.frame(W, 292, 4);
  const o: CycleOptions = { sea: 1, land: 2, mud: 0.02 };
  const first0 = cycle(o);
  const [low, high] = [-2.6, 0.6];
  const a = axes(LOOK, { x: 44, y: 38, w: 334, h: 208, across: { from: 0, to: SPAN, marks: [0, 250, 500, 750, 1000], name: 'years' }, up: { from: low, to: high, marks: [0.5, 0, -0.5, -1, -1.5, -2, -2.5], name: 'Meters against the highest tides' } });
  const blue = LOOK.deep(COL.sea);
  const red = LOOK.deep(COL.sank);
  const band = (lo: number, hi: number, fill: string, op: number) => svg('rect', { x: a.X(0), y: a.Y(hi), width: a.X(SPAN) - a.X(0), height: a.Y(lo) - a.Y(hi), fill, 'fill-opacity': op });
  const g = svg('g');
  f.svg.append(...a.ground, band(0, high, COL.forest, 0.16), band(LOW_MARSH, HIGH_MARSH, COL.marsh, 0.22), band(HIGH_MARSH, 0, COL.marsh, 0.42), svg('path', { d: `M${a.X(0)},${a.Y(0)}H${a.X(SPAN)}`, stroke: blue, 'stroke-width': 1.6, 'stroke-dasharray': '6 4' }), LOOK.soft(386, 30, 'dashed: highest tides', { anchor: 'end', color: blue }), g,
    ...([['meadow and forest', 0.38, COL.forest, '#c5d2c0'], ['marsh', -0.4, COL.marsh, '#cfdfb8'], ['bare tideflat', -1.02, COL.mud, '#dfd9c4']] as const).map(([s, z, c, edge]) => LOOK.soft(382, a.Y(z) + 4, s, { anchor: 'end', color: LOOK.deep(c), edge })));
  const paint = () => {
    const z = cycle(o);
    const pts = z.map((v, i) => [i, Math.max(low, Math.min(high, v))] as const);
    const moved = o.sea !== 1 || o.land !== 2 || o.mud !== 0.02;
    const back = [marshReturns(z, 0), marshReturns(z, GAP)];
    redraw(g,
      ...mudscape(a, pts, low, LOW_MARSH, HIGH_MARSH),
      ...(moved ? [a.curve(first0.map((v, i) => [i, Math.max(low, v)] as const), LOOK.color.soft, 1.5, '3 4')] : []),
      ...[0, GAP].flatMap((y, i) => {
        const x = a.X(y);
        const n = back[i];
        return [svg('path', { d: `M${x},${a.Y(high)}V${a.Y(low)}`, stroke: red, 'stroke-width': 1.4, 'stroke-dasharray': '4 3' }), LOOK.ink(x + 6, a.Y(-1.92), 'earthquake', { color: red, edge: '#d5c8ad' }), LOOK.soft(x + 6, a.Y(-1.92) + 15, `drops ${DROP.toFixed(0)} m`, { edge: '#d5c8ad' }),
          LOOK.ink(x + 6, a.Y(-1.92) + 32, n === null ? 'marsh never back' : n === 0 ? 'marsh survives' : `marsh back in ${n} years`, { color: n === null ? red : LOOK.color.ink, edge: '#d5c8ad' })];
      }),
      ...(moved ? [LOOK.soft(a.X(0) + 4, 288, 'dotted: where it began, sea 1, land 2, mud 20', {})] : []));
    const end = z[SPAN];
    const say = (n: number | null) => (n === null ? 'never came back before the next' : n === 0 ? 'was never lost' : `came back in ${n} years`);
    f.readout.textContent = `Against the land, the sea ${o.sea > o.land ? `gains ${(o.sea - o.land).toFixed(1)}` : o.sea < o.land ? `loses ${(o.land - o.sea).toFixed(1)}` : 'gains 0.0'} mm a year. After the first earthquake marsh ${say(back[0])}; after the second it ${back[1] === null ? 'never came back' : say(back[1])}. After a thousand years the surface is ${Math.abs(end).toFixed(2)} m ${end < 0 ? 'below' : 'above'} the highest tides: ${end >= 0 ? 'meadow' : zoneOf(end)}.`;
    if ((back[0] === null || back[1] === null) && t.goal === 'drown') t.done();
  };
  f.controls.append(
    slider('Sea-level rise', 0, 12, 0.5, o.sea, (v) => `${v.toFixed(1)} mm/yr`, (v) => { o.sea = v; paint(); }, 'sea').node,
    slider('Land rise', 0, 4, 0.5, o.land, (v) => `${v.toFixed(1)} mm/yr`, (v) => { o.land = v; paint(); }, 'rose').node,
    slider('Mud', 0.005, 0.05, 0.005, o.mud, (v) => `${Math.round(v * 1000)} mm/yr at 1 m deep`, (v) => { o.mud = v; paint(); }, 'mud').node,
  );
  paint();
  return f.node;
});
