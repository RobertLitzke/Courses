// Lesson 12: sailing on the monsoon. A ship leaves Gujarat for the Red Sea or
// for Malacca in a month the reader chooses. Each leg can only be sailed in
// the months when the wind blows that way (a simplified calendar: westward
// across the Arabian Sea from November to March, eastward back in August and
// September once the worst storms of the southwest monsoon have passed;
// eastward across the Bay of Bengal in April, May, August and September, and
// back in December to February). A ship waits in port for its wind, so the
// departure month decides how many months the merchant's money is tied up.
// An everyday figure: the seasons for each leg stand over the ship's own
// months, so the reader can work out a voyage before sending it.
// Goal 'quick': both routes tried, and a Red Sea voyage home within 8 months.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, guessFirst, pills, slider } from './kit';
import { linen, LOOK } from './look';
import { LAND, place, route, SEA, worldMap, type LonLat } from './world';

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export interface Route {
  name: string;
  /** Months (1 to 12) when the outward and return legs can be sailed. */
  out: readonly number[];
  back: readonly number[];
  /** Months at sea for each leg. */
  sail: number;
  path: readonly LonLat[];
}

const GUJARAT: LonLat = [72.6, 21.2];
export const ROUTES: Record<'red' | 'malacca', Route> = {
  red: { name: 'Red Sea', out: [11, 12, 1, 2, 3], back: [8, 9], sail: 1, path: [GUJARAT, [66, 18], [56, 14], [48, 12.5], [43.3, 13.3]] },
  malacca: { name: 'Malacca', out: [4, 5, 8, 9], back: [12, 1, 2], sail: 2, path: [GUJARAT, [72, 15], [75, 9], [79.5, 5.6], [88, 5.5], [96, 5.5], [100.5, 3.5], [102.2, 2.2]] },
};

export type Phase = 'wait' | 'sail' | 'trade';

/** The voyage month by month from departure: what the ship is doing in each. */
export function voyage(r: Route, start: number): Phase[] {
  const month = (i: number) => ((start - 1 + i) % 12) + 1;
  const out: Phase[] = [];
  while (!r.out.includes(month(out.length))) out.push('wait');
  for (let k = 0; k < r.sail; k++) out.push('sail');
  out.push('trade');
  while (!r.back.includes(month(out.length))) out.push('wait');
  for (let k = 0; k < r.sail; k++) out.push('sail');
  return out;
}

/** Wind over each sea in a month: degrees the wind blows toward (0 = east, 90 = north in screen terms reversed) and strength 0 to 1. */
export function wind(m: number): { arabian: [number, number]; bengal: [number, number] } {
  if ([11, 12, 1, 2, 3].includes(m)) return { arabian: [215, 0.7], bengal: [215, 0.6] }; // northeast monsoon, blowing toward the southwest
  if ([6, 7, 8, 9].includes(m)) return { arabian: [30, m <= 7 ? 1 : 0.8], bengal: [40, 0.8] }; // southwest monsoon, blowing toward the northeast
  return { arabian: [0, 0.2], bengal: [0, 0.2] }; // changing over: light and variable
}

const W = 400;
const MAP = worldMap({ lon: [36, 106], lat: [-5, 27.5] }, W, undefined, 36);
const [CX, CELL, MONTHS_SHOWN] = [82, 11.2, 27];
const BAR = MAP.top + MAP.h + 24;
const H = BAR + 104;
const DOING: Record<Phase, { dye: string; text: string }> = { sail: { dye: COL.bysea, text: 'at sea' }, trade: { dye: COL.gold, text: 'trading' }, wait: { dye: '#a9afbb', text: 'waiting' } };

export const monsoonFigure = figure(['quick'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  f.svg.append(linen(W, H), MAP.base, g);
  let dest: 'red' | 'malacca' = 'red';
  let start = 4;
  let guessed = false;
  const tried = new Set<string>();
  let quick = false;

  /** The wind over a sea: big arrows, longer and darker the harder it blows. */
  const arrowField = (at: readonly LonLat[], [dir, k]: [number, number]) => at.map((p) => {
    const [x, y] = MAP.xy(p);
    const half = 7 + 11 * k;
    return svg('path', { d: `M${-half},-2.2 H${half - 9} V-7 L${half},0 L${half - 9},7 V2.2 H${-half} Z`, transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${-dir})`, fill: '#5d7184', opacity: 0.25 + 0.6 * k });
  });

  const paint = () => {
    const r = ROUTES[dest];
    const v = voyage(r, start);
    const w = wind(start);
    const still = w.arabian[1] < 0.5;
    const parts: SVGElement[] = [
      LOOK.ink(16, 25, `The wind in ${LONG[start - 1]}`, { as: 'title' }), LOOK.soft(384, 25, still ? 'light, changing over' : w.arabian[0] > 90 ? 'from the northeast' : 'from the southwest', { anchor: 'end' }),
      ...arrowField([[60, 19], [67, 13.5], [57, 8], [66, 4.5]], w.arabian),
      ...arrowField([[87.5, 17], [92, 11], [84.5, 9.8], [90, 1]], w.bengal),
      route(MAP, r.path, COL.bysea, 5, { arrow: true }),
      place(MAP, GUJARAT, 'Gujarat', { dx: 8, dy: -5 }),
    ];
    const [ex, ey] = MAP.xy(r.path.at(-1)!);
    parts.push(LOOK.ink(dest === 'red' ? ex + 4 : ex + 2, dest === 'red' ? ey - 16 : ey + 22, r.name, { anchor: dest === 'red' ? 'middle' : 'end', edge: dest === 'red' ? LAND : SEA }));
    // Two years and a quarter from January. The seasons for each leg stand over the ship's own months, so a wait can be seen ending when its wind comes.
    const x = (i: number) => CX + i * CELL;
    const rows = [['Wind out', r.out, 0], ['Wind home', r.back, 1]] as const;
    for (let i = 0; i < MONTHS_SHOWN; i++) {
      const m = (i % 12) + 1;
      parts.push(LOOK.soft(x(i) + CELL / 2, BAR, MONTHS[m - 1][0], { anchor: 'middle' }));
      for (const [, months, k] of rows) parts.push(svg('rect', { x: x(i) + 0.6, y: BAR + 7 + k * 18, width: CELL - 1.2, height: 13, fill: months.includes(m) ? '#5d7184' : '#ffffff', opacity: months.includes(m) ? 1 : 0.55 }));
    }
    for (const [name, , k] of rows) parts.push(LOOK.soft(CX - 6, BAR + 18 + k * 18, name, { anchor: 'end' }));
    for (const i of [12, 24]) parts.push(svg('line', { x1: x(i), y1: BAR - 10, x2: x(i), y2: BAR + 64, stroke: LOOK.color.ink, 'stroke-width': 1, opacity: 0.45 }));
    parts.push(LOOK.ink(CX - 6, BAR + 58, 'The ship', { anchor: 'end' }));
    if (guessed) v.forEach((p, i) => parts.push(svg('rect', { x: x(start - 1 + i) + 0.6, y: BAR + 45, width: CELL - 1.2, height: 18, fill: DOING[p].dye })));
    else parts.push(LOOK.soft(CX, BAR + 58, 'guess first, then send it'));
    let kx = 16;
    for (const p of ['sail', 'trade', 'wait'] as const) {
      parts.push(svg('rect', { x: kx, y: BAR + 79, width: 12, height: 12, fill: DOING[p].dye }), LOOK.soft(kx + 18, BAR + 90, DOING[p].text));
      kx += 40 + DOING[p].text.length * 7;
    }
    if (guessed) parts.push(LOOK.ink(384, BAR + 90, `home in ${v.length} months`, { anchor: 'end' }));
    redraw(g, ...parts);
    if (!guessed) return;
    const waits = v.filter((p) => p === 'wait').length;
    f.readout.textContent = `Leaving in ${LONG[start - 1]}, the ship is home after ${v.length} months: ${v.filter((p) => p === 'sail').length} at sea, 1 trading, and ${waits} waiting for the wind. The merchant's money is tied up in the cargo all that time.`;
    tried.add(dest);
    if (dest === 'red' && v.length <= 8) quick = true;
    if (quick && tried.size === 2) t.done();
  };

  const s = slider('Leave Gujarat in', { min: 1, max: 12, step: 1, value: start, show: (m) => MONTHS[m - 1], onInput: (m) => { start = m; paint(); }, color: 'bysea' });
  const where = pills('Bound for', { options: ['Red Sea', 'Malacca'], value: 0, color: COL.bysea, onInput: (i) => { dest = i === 0 ? 'red' : 'malacca'; paint(); } });
  f.controls.append(s.node, where.node);
  guessFirst(t, f, {
    ask: 'A Gujarati merchant sends a ship to the Red Sea and wants it back as soon as possible. When should it leave?',
    options: ['January', 'April', 'July', 'October'],
    answer: 0,
    sliders: [s],
    hidden: [where.node],
    after: () => { guessed = true; paint(); },
  });
  paint();
  return f.node;
});
