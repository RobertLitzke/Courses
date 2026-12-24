// Lesson 1, How long is a nanosecond?: the ladder of costs (Jeff Dean's 2009
// table and 2026 hardware, with a human-scale reading), and turning a daily
// count into the rate a server must carry.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { pathOf } from '../../../../models/diagram-art/src/lines';
import { card, deep, LOOK, TONE } from './look';
import { COL, figure, guessFirst, named, pick, slider, tint, toggles, type ColorKey } from './kit';

export interface Rung {
  what: string;
  /** Nanoseconds in Dean's 2009 table; undefined where the table had no row. */
  y2009?: number;
  /** Nanoseconds on typical 2026 hardware (a round figure, good to a factor of two or three). */
  y2026: number;
  color: ColorKey;
}

/** The ladder. 2009 values are Dean's; 2026 values are round figures for ordinary servers. */
export const LADDER: readonly Rung[] = [
  { what: 'L1 cache reference', y2009: 0.5, y2026: 1, color: 'cache' },
  { what: 'Branch mispredict', y2009: 5, y2026: 3, color: 'soft' },
  { what: 'Main memory reference', y2009: 100, y2026: 100, color: 'ink' },
  { what: 'Compress 1 KB', y2009: 3_000, y2026: 1_000, color: 'soft' },
  { what: 'Send 2 KB over the network', y2009: 20_000, y2026: 200, color: 'request' },
  { what: 'Read 4 KB at random from flash', y2026: 80_000, color: 'data' },
  { what: 'Read 1 MB in a row from memory', y2009: 250_000, y2026: 50_000, color: 'ink' },
  { what: 'Round trip inside a datacentre', y2009: 500_000, y2026: 200_000, color: 'request' },
  { what: 'Read 1 MB in a row from flash', y2026: 200_000, color: 'data' },
  { what: 'Disk seek', y2009: 10_000_000, y2026: 8_000_000, color: 'data' },
  { what: 'Read 1 MB in a row from disk', y2009: 20_000_000, y2026: 5_000_000, color: 'data' },
  { what: 'California to the Netherlands and back', y2009: 150_000_000, y2026: 150_000_000, color: 'request' },
];

/** How much longer everything takes on the human scale, where a main memory reference takes one second. */
export const HUMAN = 1e9 / 100;

/** A time in nanoseconds in the unit that reads best. */
export function sayNs(ns: number): string {
  const r = (v: number) => (v >= 100 ? Math.round(v).toLocaleString('en-US') : v >= 10 ? v.toFixed(0) : v >= 1 ? Number(v.toFixed(1)).toString() : Number(v.toPrecision(2)).toString());
  if (ns < 1000) return `${r(ns)} ns`;
  if (ns < 1e6) return `${r(ns / 1e3)} µs`;
  if (ns < 1e9) return `${r(ns / 1e6)} ms`;
  return `${r(ns / 1e9)} s`;
}

/** A time in seconds as a person would say it: 0.05 s, 30 s, 8 minutes, 23 hours, 17 days, 5 months. */
export function sayHuman(sec: number): string {
  const r = (v: number) => (v >= 10 ? Math.round(v).toLocaleString('en-US') : Number(v.toPrecision(2)).toString());
  if (sec < 60) return `${r(sec)} s`;
  if (sec < 3600) return `${r(sec / 60)} minutes`;
  if (sec < 86_400 * 2) return `${r(sec / 3600)} hours`;
  if (sec < 86_400 * 60) return `${r(sec / 86_400)} days`;
  if (sec < 86_400 * 365 * 2) return `${r(sec / (86_400 * 30.4))} months`;
  return `${r(sec / (86_400 * 365))} years`;
}

/** The average and peak rate a second of a daily count, taking a day as 10⁵ seconds (86,400 rounded up, the course's one convention). */
export function dailyRate(users: number, perUser: number, peak: number): { perDay: number; mean: number; peak: number } {
  const perDay = users * perUser;
  const mean = perDay / 1e5;
  return { perDay, mean, peak: mean * peak };
}

/** A made-up day of traffic with an average of 1 and a busiest moment of `peak`: one hump in the afternoon. */
export function dayCurve(peak: number, steps = 96): number[] {
  const hump = (k: number) => {
    const v = Array.from({ length: steps }, (_, i) => Math.exp(k * (Math.cos((2 * Math.PI * (i / steps - 0.62))) - 1)));
    const mean = v.reduce((a, b) => a + b, 0) / steps;
    return v.map((x) => x / mean);
  };
  let [lo, hi] = [0, 80];
  for (let n = 0; n < 30; n++) {
    const k = (lo + hi) / 2;
    if (Math.max(...hump(k)) < peak) lo = k;
    else hi = k;
  }
  const day = hump(lo);
  return [...day, day[0]];
}

export const FIGS = {
  'nanosecond-ladder': figure(['human'], (_ctx, t) => {
    const rowH = 29;
    const top = 48;
    const H = top + LADDER.length * rowH + 28;
    const f = LOOK.frame(400, H, 4);
    const g = svg('g');
    f.svg.append(g);
    let year: 2009 | 2026 = 2009;
    let human = false;
    // Log axis: 0.1 ns to 1 s, a line for each power of ten.
    const [x0, x1, lo, hi] = [12, 380, -1, 9];
    const X = (ns: number) => x0 + ((Math.log10(ns) - lo) / (hi - lo)) * (x1 - x0);
    const paint = () => {
      const parts: SVGElement[] = [svg('rect', { x: x0, y: 28, width: x1 - x0, height: H - 50, fill: '#ffffff', opacity: 0.4 })];
      const ticks: readonly (readonly [number, string])[] = human
        ? [[100, '1 s'], [6000, '1 min'], [360_000, '1 hour'], [8.64e6, '1 day'], [1e9, '4 months']]
        : [[1, '1 ns'], [1e3, '1 µs'], [1e6, '1 ms'], [1e9, '1 s']];
      for (let k = lo; k <= hi; k++) parts.push(line(X(10 ** k), 28, X(10 ** k), H - 22, TONE.ink, 0.8, { opacity: 0.16 }));
      for (const [v, s] of ticks) parts.push(line(X(v), H - 24, X(v), H - 18, TONE.ink, 1.3), LOOK.soft(Math.min(X(v), v === 1e9 ? 392 : 400), H - 5, s, { anchor: v === 1e9 ? 'end' : 'middle' }));
      LADDER.forEach((r, i) => {
        const y = top + i * rowH;
        const ns = year === 2009 ? r.y2009 : r.y2026;
        parts.push(LOOK.ink(x0 + 4, y, r.what, { edge: '#edf3f7' }));
        if (ns === undefined) {
          parts.push(LOOK.soft(x0 + 4, y + 13, 'not in the 2009 table'));
          return;
        }
        const w = Math.max(2, X(ns) - x0);
        parts.push(svg('rect', { x: x0, y: y + 4, width: w, height: 11, fill: COL[r.color] }));
        // Where it stood in 2009, when that is somewhere else.
        const was = year === 2026 && r.y2009 !== undefined && Math.abs(Math.log10(r.y2009 / ns)) > 0.15 ? r.y2009 : undefined;
        if (was) parts.push(svg('path', { d: `M${x0 + w},${y + 9.5}H${X(was)}`, stroke: COL[r.color], 'stroke-width': 1.3, 'stroke-dasharray': '4 3' }), line(X(was), y + (was < ns ? 5 : 3), X(was), y + (was < ns ? 14 : 16), was < ns ? '#ffffff' : COL[r.color], 2.4));
        const told = (n: number) => (human ? sayHuman((n * HUMAN) / 1e9) : sayNs(n));
        const say = was ? `${told(ns)}, was ${told(was)}` : told(ns);
        const right = Math.max(x0 + w, was ? X(was) : 0);
        const over = right > 320 || right + 6 + say.length * 7 > 392;
        parts.push(LOOK.ink(over ? x1 - 2 : right + 6, over ? y : y + 14, say, { anchor: over ? 'end' : 'start', color: LOOK.deep(COL[r.color]), edge: '#edf3f7' }));
      });
      parts.push(LOOK.ink(x0, 18, human ? 'If a main memory reference took one second' : year === 2009 ? 'Dean\'s table, 2009' : 'Ordinary servers, 2026', { as: 'title' }));
      if (year === 2026 && !human) parts.push(line(300, 14, 300, 6, TONE.soft, 2.4), LOOK.soft(306, 15, 'was in 2009'));
      redraw(g, ...parts);
      const at = (what: string) => {
        const r = LADDER.find((x) => x.what === what)!;
        return sayHuman(((year === 2009 ? r.y2009! : r.y2026) * HUMAN) / 1e9);
      };
      f.readout.textContent = human
        ? `If a memory reference took a second, a round trip inside the datacentre would take ${at('Round trip inside a datacentre')}, a disk seek ${at('Disk seek')}, and a packet to Europe and back ${at('California to the Netherlands and back')}.`
        : year === 2009
          ? 'Nine powers of ten from top to bottom. The network inside a building beats a disk seek by a factor of twenty.'
          : 'Flash and fast networks moved the middle of the ladder; memory, disk seeks and the speed of light hardly moved.';
    };
    const era = named(pick(['2009', '2026'], 0, (i) => { year = i ? 2026 : 2009; paint(); }), 'Hardware:');
    const scale = toggles(['Human scale'], [false], ([on]) => {
      human = on;
      paint();
      if (on && t.goal === 'human') t.done();
    });
    f.controls.append(era.node, scale.node);
    paint();
    return f.node;
  }),

  'nanosecond-estimate': figure(['guess'], (_ctx, t) => {
    const f = LOOK.frame(400, 296, 3);
    const g = svg('g');
    f.svg.append(g);
    let users = 1e6;
    let per = 10;
    let peak = 3;
    const paint = () => {
      const r = dailyRate(users, per, peak);
      const big = (n: number) => (n >= 1e9 ? `${Number((n / 1e9).toPrecision(2))} billion` : n >= 1e6 ? `${Number((n / 1e6).toPrecision(2))} million` : Math.round(n).toLocaleString('en-US'));
      const rows: [string, string, ColorKey][] = [
        ['Users a day', big(users), 'ink'],
        ['× requests each', `${per}`, 'ink'],
        ['= requests a day', big(r.perDay), 'request'],
        ['÷ 10⁵ seconds (a day is 86,400)', `${big(r.mean)} a second`, 'request'],
        [`× peak over average (${peak})`, `${big(r.peak)} a second`, 'busy'],
      ];
      const parts: SVGElement[] = [card(12, 10, 376, 136)];
      rows.forEach(([a, b, c], i) => {
        const y = 31 + i * 26;
        parts.push(LOOK.soft(24, y, a, { color: TONE.ink }), LOOK.ink(376, y, i >= 2 && !open() ? '?' : b, { anchor: 'end', color: deep(c), as: i > 2 ? 'title' : 'name' }));
        if (i === 1 || i === 2) parts.push(line(24, y + 8, 376, y + 8, tint(TONE.ink, 0.2), 1));
      });
      // The same day as a curve: its average is the rate above, its top the peak. The shape is made up; its proportions are not.
      const [x, y, w, h] = [24, 178, 352, 90];
      const day = dayCurve(peak);
      const Y = (v: number) => y + h - (v / Math.max(2, peak)) * (h - 6);
      const pts = day.map((v, i): [number, number] => [x + (i / (day.length - 1)) * w, Y(v)]);
      parts.push(
        svg('rect', { x, y, width: w, height: h, fill: '#ffffff', opacity: 0.45 }),
        svg('path', { d: `${pathOf(pts)}L${x + w},${y + h}L${x},${y + h}Z`, fill: tint(COL.busy, 0.22) }),
        svg('path', { d: pathOf(pts), fill: 'none', stroke: COL.busy, 'stroke-width': 2.4 }),
        line(x, Y(1), x + w, Y(1), COL.request, 1.6, { 'stroke-dasharray': '5 4' }),
        line(x, y + h, x + w, y + h, TONE.ink, 1.3), line(x + 0.62 * w, Y(peak), x + w - (open() ? 76 : 36), Y(peak), COL.busy, 1.3),
        LOOK.ink(x, y - 8, 'Requests a second over one day'),
        LOOK.soft(x, y + h + 17, 'midnight'), LOOK.soft(x + w / 2, y + h + 17, 'noon', { anchor: 'middle' }), LOOK.soft(x + w, y + h + 17, 'midnight', { anchor: 'end' }),
        LOOK.ink(x + 4, Y(1) - 6, open() ? `average ${big(r.mean)}` : 'average', { color: deep('request'), edge: '#eef3f7' }),
        LOOK.ink(x + w - 4, Math.max(y + 11, Y(peak) + 4), open() ? `peak ${big(r.peak)}` : 'peak', { anchor: 'end', color: deep('busy') }));
      redraw(g, ...parts);
      if (open()) {
        f.readout.textContent = `${big(r.perDay)} requests a day is about ${big(r.mean)} a second on average. Build for the peak, about ${big(r.peak)} a second, not the average.`;
      }
    };
    const us = slider('Users a day', { min: 1e4, max: 1e9, value: users, scale: 'log', show: (v) => (v >= 1e6 ? `${Number((v / 1e6).toPrecision(2))} million` : `${Math.round(v / 1000)} thousand`), onInput: (v) => { users = v; paint(); }, color: 'request' });
    const ps = slider('Requests per user a day', 1, 100, 1, per, (v) => `${v}`, (v) => { per = v; paint(); }, 'request');
    const pk = slider('Peak over average', 1, 10, 0.5, peak, (v) => `${v}×`, (v) => { peak = v; paint(); }, 'busy');
    f.controls.append(us.node, ps.node, pk.node);
    const open = guessFirst(t, f, {
      ask: 'A million people use a service each day, ten requests each. About how many requests a second does it get on average?',
      options: ['About 10', 'About 100', 'About 1,000', 'About 10,000'],
      answer: 1,
      sliders: [us, ps, pk],
      after: () => {
        paint();
        if (t.goal === 'guess') t.done();
      },
    });
    paint();
    return f.node;
  }),
};
