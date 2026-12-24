// The hours bar: how many hours of work went into one object, and who did it.
// The reader should be able to see which stage took most of the work and
// whether it was paid. An everyday chart, a still drawn from a lesson block's
// options. Every stage is a bar of yarn on one plain scale, whose full width
// is the whole object, and the last bar lays them end to end. Below, on a
// scale of tens, the object stands among the others in the course, so a
// T-shirt's minutes and a shawl's years can still be compared.
//
//   "options": { "item": "10 m of chintz", "stages": [
//     { "stage": "Spinning", "hours": 1350, "who": "household" }, ... ] }

import type { Options } from 'didactics/figure';
import { svg } from 'didactics/dom';
import { COL } from './kit';
import { linen, LOOK, threads } from './look';

export type Who = 'household' | 'waged' | 'enslaved' | 'overseas';
export interface Stage { stage: string; hours: number; who: Who }
export interface HoursOptions { item: string; stages: Stage[]; note?: string }

const WHO: Record<Who, string> = { household: 'household', waged: 'for wages', enslaved: 'enslaved', overseas: 'overseas' };

export function hoursProblems(o: Options | undefined): string[] {
  const h = o as Partial<HoursOptions> | undefined;
  if (!h?.item || !Array.isArray(h.stages) || h.stages.length === 0) return ['hours needs an item and stages'];
  return h.stages.flatMap((s, i) => (typeof s.hours === 'number' && s.hours > 0 && s.who in WHO && s.stage ? [] : [`hours stage ${i} needs a stage, hours > 0 and who`]));
}

/** The objects with an hours bar somewhere in the course, by their totals; the named ones carry their name on the scale. A test holds these to the lessons. */
export const OTHERS: readonly { hours: number; name?: string }[] = [
  { hours: 0.26, name: 'T-shirt' }, { hours: 3 }, { hours: 15.75, name: 'shirt, 1860' }, { hours: 140 }, { hours: 222 },
  { hours: 405, name: 'rug' }, { hours: 2110, name: 'chintz' }, { hours: 11100, name: 'shawl' },
];

const W = 400;
const [X0, X1] = [16, 384];
/** The lower scale runs from 0.1 hour (6 minutes) to 100,000 hours. */
const tens = (h: number) => 24 + ((Math.log10(Math.max(h, 0.1)) + 1) / 6) * 346;
const fmt = (h: number) => (h < 1 ? `${h * 60 < 10 ? Math.round(h * 600) / 10 : Math.round(h * 60)} min` : `${(h < 10 ? Math.round(h * 100) / 100 : Math.round(h)).toLocaleString('en-US')} h`);
const share = (k: number) => (k < 0.01 ? 'under 1%' : `${Math.round(k * 100)}%`);

export function hoursStill(_ctx: unknown, _goal?: string, options?: Options): { node: HTMLElement } {
  const o = options as unknown as HoursOptions;
  const total = o.stages.reduce((a, s) => a + s.hours, 0);
  const wide = (h: number) => ((X1 - X0) * h) / total;
  const ROW = 34;
  const end = 40 + o.stages.length * ROW;
  const H = end + 150;
  const { node, svg: s } = LOOK.still(W, H);
  const whos = [...new Set(o.stages.map((st) => st.who))];
  const fills = Object.fromEntries(whos.map((w) => [w, threads(COL[w], 4.4)]));
  s.append(linen(W, H), ...whos.map((w) => fills[w].defs), LOOK.ink(X0, 25, o.item, { as: 'title' }));
  // The width of the whole, behind every bar, so each reads as a share of it.
  const row = (y: number) => svg('rect', { x: X0, y, width: X1 - X0, height: 13.2, fill: '#ffffff', opacity: 0.5 });
  const bar = (x: number, y: number, h: number, who: Who) => svg('rect', { x, y, width: Math.max(1.5, wide(h)), height: 13.2, fill: fills[who].url, stroke: LOOK.deep(COL[who]), 'stroke-width': 0.8 });
  o.stages.forEach((r, i) => {
    const y = 40 + i * ROW;
    s.append(LOOK.ink(X0, y + 12, r.stage), LOOK.ink(X1 - 40, y + 12, fmt(r.hours), { anchor: 'end' }), LOOK.soft(X1, y + 12, share(r.hours / total).replace('under ', '<'), { anchor: 'end' }), row(y + 17), bar(X0, y + 17, r.hours, r.who));
  });
  // All of it, end to end, and how it divides by who did the work.
  s.append(svg('line', { x1: X0, y1: end + 4, x2: X1, y2: end + 4, stroke: LOOK.color.ink, 'stroke-width': 1, opacity: 0.35 }),
    LOOK.ink(X0, end + 22, `In all, ${fmt(total)}`, { as: 'title' }));
  let at = X0;
  const byWho = [...o.stages].sort((a, b) => whos.indexOf(a.who) - whos.indexOf(b.who));
  for (const r of byWho) { s.append(bar(at, end + 29, r.hours, r.who)); at += wide(r.hours); }
  let kx = X1;
  for (const w of [...whos].reverse()) {
    const text = `${WHO[w]} ${share(o.stages.filter((r) => r.who === w).reduce((a, r) => a + r.hours, 0) / total)}`;
    s.append(LOOK.soft(kx, end + 22, text, { anchor: 'end' }));
    kx -= text.length * 7 + 18;
    s.append(svg('rect', { x: kx, y: end + 12, width: 11, height: 11, rx: 2, fill: COL[w] }));
    kx -= 12;
  }
  // Among the course's other cloths, each step ten times the one before.
  const y = end + 97;
  s.append(LOOK.soft(X0, end + 66, 'Beside other cloths: each mark is ten times the last'), svg('line', { x1: tens(0.1), y1: y, x2: tens(1e5), y2: y, stroke: LOOK.color.ink, 'stroke-width': 1.3 }));
  for (let p = -1; p <= 5; p++) {
    const x = tens(10 ** p);
    s.append(svg('line', { x1: x, y1: y, x2: x, y2: y + 5, stroke: LOOK.color.ink, 'stroke-width': 1.2 }),
      LOOK.soft(x, y + 18, p < 0 ? '6 min' : p === 5 ? '' : `${(10 ** p).toLocaleString('en-US')}${p === 0 ? ' h' : ''}`, { anchor: 'middle' }));
  }
  const mine = (h: number) => Math.abs(h - total) < 0.02 * total;
  for (const t of OTHERS) {
    const x = tens(t.hours);
    if (mine(t.hours)) continue;
    s.append(svg('circle', { cx: x, cy: y, r: 3.6, fill: '#ffffff', stroke: LOOK.color.soft, 'stroke-width': 1.4 }));
    if (t.name) s.append(LOOK.soft(x, y + 37, t.name, { anchor: 'middle' }));
  }
  s.append(svg('circle', { cx: tens(total), cy: y, r: 6, fill: COL.you, stroke: '#ffffff', 'stroke-width': 1.6 }),
    LOOK.ink(Math.max(34, Math.min(340, tens(total))), y - 11, `this one, ${fmt(total)}`, { anchor: total < 1 ? 'start' : 'middle' }));
  return { node };
}

export const hoursFigure = Object.assign(hoursStill, { options: hoursProblems, each: true as const });
