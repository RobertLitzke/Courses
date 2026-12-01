// Lesson 4, A shore that will move again: a marsh on a Washington bay over a
// thousand years, with a great earthquake at the start and another 500 years
// later. Between them, mud and the slowly rising land lift the surface while
// the sea rises. Built on the idea of marsh models since Morris and others
// (2002): the deeper the surface, the more mud it gets. A model.

import { svg } from 'didactics/dom';
import { line, redraw, small } from 'didactics/draw';
import { axes, COL, figure, frame, slider } from './kit';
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
  const f = frame(W, 240, 3);
  const g = svg('g');
  f.svg.append(g);
  const o: CycleOptions = { sea: 1, land: 2, mud: 0.02 };
  const a = axes({ x: 46, y: 14, w: 334, h: 186, xmin: 0, xmax: SPAN, ymin: -2.2, ymax: 0.6, xticks: [0, 250, 500, 750, 1000], yticks: [-2, -1.5, -1, -0.5, 0, 0.5], xlabel: 'years', ylabel: 'm against the highest tides' });
  const paint = () => {
    const z = cycle(o);
    const band = (lo: number, hi: number, fill: string, op: number) => svg('rect', { x: a.X(0), y: a.Y(hi), width: a.X(SPAN) - a.X(0), height: a.Y(lo) - a.Y(hi), fill, opacity: op });
    redraw(g,
      band(-2.2, LOW_MARSH, COL.mud, 0.18),
      band(LOW_MARSH, HIGH_MARSH, COL.marsh, 0.18),
      band(HIGH_MARSH, 0, COL.marsh, 0.36),
      band(0, 0.6, COL.forest, 0.14),
      ...a.parts,
      line(a.X(0), a.Y(0), a.X(SPAN), a.Y(0), COL.sea, 1.2, { 'stroke-dasharray': '5 3' }),
      small(a.X(SPAN) - 2, a.Y(0.3), 'meadow and forest', { anchor: 'end', soft: true }),
      small(a.X(SPAN) - 2, a.Y(-0.5) + 4, 'marsh', { anchor: 'end', soft: true }),
      small(a.X(SPAN) - 2, a.Y(-1.9), 'bare tideflat', { anchor: 'end', soft: true }),
      ...[0, GAP].map((y) => small(a.X(y) + 3, a.Y(0.5), 'earthquake', { soft: true })),
      a.path(z.map((v, i) => [i, v] as [number, number]), COL.mud, 2.2),
    );
    const first = marshReturns(z, 0);
    const second = marshReturns(z, GAP);
    const end = z[SPAN];
    const said = (n: number | null, which: string) => (n === null ? `after the ${which} earthquake the flat never became marsh again before the next` : `after the ${which}, marsh returned in ${n} years`);
    f.readout.textContent = `Sea rising ${o.sea.toFixed(1)} mm a year, land ${o.land.toFixed(1)} mm. ${said(first, 'first')[0].toUpperCase()}${said(first, 'first').slice(1)}; ${said(second, 'second')}. ` +
      `After a thousand years the surface is ${Math.abs(end).toFixed(2)} m ${end < 0 ? 'below' : 'above'} the highest tides: ${end >= 0 ? 'meadow' : zoneOf(end)}.`;
    if ((first === null || second === null) && t.goal === 'drown') t.done();
  };
  f.controls.append(
    slider('Sea-level rise', 0, 12, 0.5, o.sea, (v) => `${v.toFixed(1)} mm/yr`, (v) => { o.sea = v; paint(); }, 'sea').node,
    slider('Land rise', 0, 4, 0.5, o.land, (v) => `${v.toFixed(1)} mm/yr`, (v) => { o.land = v; paint(); }, 'rose').node,
    slider('Mud', 0.005, 0.05, 0.005, o.mud, (v) => `${Math.round(v * 1000)} mm/yr at 1 m deep`, (v) => { o.mud = v; paint(); }, 'mud').node,
  );
  paint();
  return f.node;
});
