// Branch M1, Survivors under the snow: the blast zone north of Mount St
// Helens as a grid, with late snow sheltering some ground. What survives
// depends on the season, and recovery spreads out from the survivors.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { stage } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { MAP, paintBlast, type BlastScene } from './blast-art';
import { chart, key } from './chart';
import { COL, figure, frame, player, slider } from './kit';
import { LIT, LOOK } from './look';

const W = 400;
export const COLS = 36;
export const ROWS = 18;
/** Kilometres per cell. */
const KM = 1;

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** Share of north-facing high ground still under snow, by month. */
const SNOW = [1, 1, 1, 0.95, 0.8, 0.45, 0.1, 0, 0, 0.1, 0.5, 0.9];

export type Zone = 'flow' | 'removed' | 'down' | 'scorched' | 'forest';

export interface Cell { zone: Zone; north: boolean; high: number }

/** The grid: crater at the bottom middle, zones by distance north, each cell north-facing or not, and how high it is (0 to 1). Seeded. */
export const CELLS: readonly Cell[] = (() => {
  const rng = makeRng(1980);
  const out: Cell[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const dx = (c - COLS / 2 + 0.5) * KM;
      const dy = (ROWS - r - 0.5) * KM;
      const d = Math.hypot(dx, dy * 1.2);
      const ahead = dy < 9 && Math.abs(dx) < 1.5 + dy * 0.45;
      const zone: Zone = ahead ? 'flow' : d < 11 ? 'removed' : d < 18 ? 'down' : d < 21 ? 'scorched' : 'forest';
      out.push({ zone, north: rng() < 0.45, high: Math.max(0, 1 - d / 26) * 0.7 + rng() * 0.3 });
    }
  }
  return out;
})();

/** How much snow lay on a cell in month `m`, 0 to 1: most on high ground and slopes that face north. */
export const snowOn = (cell: Cell, m: number): number => (cell.north || cell.high > 0.6 ? SNOW[m] * (0.6 + 0.4 * cell.high) : SNOW[m] * 0.3);

/** Chance that a cell's plants and burrowing animals came through, for an eruption in month `m` (0 = January). */
export function survives(cell: Cell, m: number): number {
  if (cell.zone === 'forest') return 1;
  if (cell.zone === 'flow') return 0;
  const snowed = snowOn(cell, m);
  const bare = cell.zone === 'removed' ? 0.03 : cell.zone === 'down' ? 0.12 : 0.4;
  return snowed * 0.45 + (1 - snowed) * bare;
}

/**
 * Plant cover (0 to 1) in each cell, `years` after an eruption in month `m`.
 * Survivors regrow where they are; elsewhere seeds arrive slowly from
 * survivors and from the standing forest beyond. Seeded. A model.
 */
export const cover = (m: number, years: number): number[] => coverYears(m, years)[years];

/** The same, kept for every year from the blast on. */
export function coverYears(m: number, years: number): number[][] {
  const rng = makeRng(518);
  let now: number[] = CELLS.map((c) => (rng() < survives(c, m) ? (c.zone === 'forest' ? 1 : 0.15) : 0));
  const out = [now];
  for (let y = 0; y < years; y++) {
    now = now.map((v, i) => {
      if (CELLS[i].zone === 'forest') return 1;
      const r = Math.floor(i / COLS);
      const c = i % COLS;
      const near = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, b]) => a >= 0 && a < ROWS && b >= 0 && b < COLS).map(([a, b]) => now[a * COLS + b]);
      const seeds = near.reduce((s, x) => s + x, 0) / 4;
      const grow = v > 0 ? 0.25 * v * (1 - v) : 0;
      const arrive = (CELLS[i].zone === 'flow' ? 0.02 : 0.06) * seeds;
      return Math.min(1, v + grow + arrive);
    });
    out.push(now);
  }
  return out;
}

const ZONE_NAME: Record<Zone, string> = { flow: 'pumice and flows', removed: 'trees blown away', down: 'trees flattened', scorched: 'trees killed standing', forest: 'forest' };

const YEARS = 20;
const BLAST = CELLS.map((c, i) => [c, i] as const).filter(([c]) => c.zone !== 'forest');
const growing = (cov: readonly number[], of = BLAST) => of.filter(([, i]) => cov[i] > 0.05).length / of.length;

/**
 * A marquee and a playground. What the reader should be able to work out: snow
 * decided what lived, so the month of the blast decided how the land came
 * back, because plants spread from what lived. The snow of the month lies on
 * the map, and the chart sets that month's recovery against the real one's.
 */
export const snowFigure = figure(['season'], (ctx, t) => {
  let month = 4;
  let years = 0;
  const tried = new Set<number>();
  const kept = new Map<number, number[][]>();
  const run = (m: number) => {
    if (!kept.has(m)) kept.set(m, coverYears(m, YEARS));
    return kept.get(m)!;
  };
  const scene: BlastScene = { cells: CELLS, cols: COLS, rows: ROWS, cover: [], snow: [], key: '' };
  const art = stage(W, MAP.h, (c) => paintBlast(c, art, scene), 0.45);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const { pale } = LOOK;
  const a = chart({ x: 46, y: 278, w: 244, h: 44, dusk: true, across: { from: 0, to: YEARS, marks: [0, 5, 10, 15, 20] }, up: { from: 0, to: 100, marks: [[0, '0'], [100, '100%']] } });
  const paint = () => {
    const y = Math.round(years);
    const cov = run(month)[y];
    // The snow is the snow of that day; it is gone in a year.
    Object.assign(scene, { cover: cov, snow: CELLS.map((c) => (y ? 0 : snowOn(c, month))), key: `${month} ${y}` });
    art.paint();
    const alive = growing(cov);
    const dark = { edge: 'none', color: COL.ink };
    const line = (m: number, to = YEARS) => run(m).slice(0, to + 1).map((v, i) => [i, growing(v) * 100] as const);
    redraw(g,
      words(12, 34, `${Math.round(alive * 100)}%`, { as: 'figure', ...dark }),
      words(alive >= 0.095 ? 80 : 60, 33, 'with living plants', dark),
      words(W - 12, 20, `A blast in ${MONTHS[month]}`, { anchor: 'end', ...dark }),
      words(W - 12, 36, y ? `${y} year${y === 1 ? '' : 's'} on` : 'just after', { anchor: 'end', ...dark }),
      words(10, 60, 'north ↑'),
      words(W - 10, 60, 'forest', { anchor: 'end' }),
      words(200, 91, 'trees killed standing', { anchor: 'middle' }),
      words(200, 122, 'trees flattened', { anchor: 'middle' }),
      words(116, 208, 'trees blown away', { anchor: 'middle' }),
      words(200, 180, 'pumice', { anchor: 'middle' }),
      words(236, 240, 'crater'),
      pale(8, 264, 'Share of the blast zone with living plants'),
      ...a.ground,
      ...(month !== 4 ? [a.curve(line(4), LOOK.color.cream, 1.3, '3 3')] : []),
      ...a.ridge(line(month, y), LIT.plant),
      a.dot(y, alive * 100, LIT.plant),
      pale(298, 326, 'years after'),
      ...key(298, 284, [{ text: MONTHS[month], color: LIT.plant }], { dark: true }),
      ...(month !== 4 ? key(298, 302, [{ text: 'May', color: LOOK.color.cream, as: 'dash' }], { dark: true }) : []),
    );
    tried.add(month);
    const zones = (['removed', 'down', 'scorched'] as Zone[]).map((z) => `${ZONE_NAME[z]} ${Math.round(100 * growing(cov, BLAST.filter(([c]) => c.zone === z)))}%`).join(', ');
    f.readout.textContent = `A blast in ${MONTHS[month]}, ${y < 1 ? 'just after' : `${y} year${y === 1 ? '' : 's'} on`}: ${y < 1 ? 'survivors' : 'plants growing'} on ${Math.round(alive * 100)}% of the blast zone (${zones}). ${y < 1 ? (SNOW[month] > 0.5 ? 'Snow sheltered much of the high, north-facing ground.' : 'Little snow was left to shelter anything.') : ''}`;
    if (tried.has(4) && [6, 7, 8].some((m) => tried.has(m))) t.done();
  };
  const ms = slider('Month of the blast', 0, 11, 1, month, (v) => MONTHS[v], (v) => { month = v; paint(); }, 'water');
  const ys = slider('Years after', 0, YEARS, 1, 0, (v) => String(v), (v) => { years = v; paint(); }, 'plant');
  const play = player(ys, ctx, { seconds: 8 });
  f.controls.append(ms.node, play.node, ys.node);
  paint();
  return f.node;
});
