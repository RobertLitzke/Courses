// Branch F1, Reading a tide table and a current table: the datum and a minus
// tide on a beach, the rule of twelfths against the curve, a current table for
// a fast pass and a slow inlet, and picking the day for a noon walk. The tide,
// the beach and the currents are in tables-model.ts.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, guessFirst, pick, player, slider, type FigureFactory } from './kit';
import { INK, LOOK, type Pt } from './look';
import { box, key, rule, run, soil } from './pieces';
import { beachFt, below, bestNoon, CHANNELS, clock, currentKn, currentTable, DAYS, dayTurns, edgeAt, fastestFall, MHHW, riseRate, SATURDAY, SHORT, slackWindow, tideFt, turns, twelfths, twelfthsDone } from './tables-model';

export * from './tables-model';

const W = 400;
const ftm = (ft: number) => `${ft < 0 ? '−' : ''}${Math.abs(ft).toFixed(1)} ft`;
const signed = (ft: number) => `${ft < -0.05 ? '−' : '+'}${Math.abs(ft).toFixed(1)}`;
const { ink, soft, deep } = LOOK;
const [sea, orange, purple] = [COL.salt, COL.flow, COL.model].map(deep);
const EDGE = { edge: LOOK.paper[0] };
const TIMES = [0, 6, 12, 18, 24].map((h) => [h, clock(h === 24 ? 0 : h)] as const);
/** A day read every five minutes. */
const allDay = (f: (h: number) => number): Pt[] => Array.from({ length: 24 * 12 + 1 }, (_, i) => [i / 12, f(i / 12)]);

// ---------------------------------------------------------------------------
// 1. What it is for: see that a foot of tide near zero is worth many times more
// beach than a foot higher up, because the terrace there is nearly flat.

const beach = figure(['minus'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 5);
  const g = svg('g');
  f.svg.append(g);
  const X = (m: number) => 20 + m * 1.85;
  const Y = (ft: number) => 36 + (15 - ft) * 6.2;
  const BASE = 262;
  let level = 10;
  /** A measured stretch of beach, drawn in the ground under it. */
  const span = (a: number, b: number, y: number, color: string) => run([[X(a), y - 5], [X(a), y + 5], [X(a), y], [X(b), y], [X(b), y - 5], [X(b), y + 5]], color, 2.4);
  const paint = () => {
    const edge = edgeAt(level);
    const high = edgeAt(MHHW);
    const bare = Math.round(edge - high);
    const strip: Pt[] = [];
    for (let x = high; x <= edge; x += 1) strip.push([X(x), Y(beachFt(x))]);
    // Each label keeps to the side of its line that the others leave free.
    const under = level <= 0 || (level > 8 && level <= MHHW);
    const [up, low] = [[edgeAt(10), edgeAt(6)], [edgeAt(2), edgeAt(-2)]];
    redraw(g,
      ...[0, 4, 8, 12].map((d) => level - d).filter((z) => z > -12).map((z) => box(X(edgeAt(z)), Y(z), W - X(edgeAt(z)), BASE - Y(z), COL.salt, { opacity: 0.2 })),
      ...soil((x) => Y(beachFt((x - 20) / 1.85)), 0, W, BASE, { fill: '#e6d8b8', every: 6 }),
      ...(edge > high ? [run(strip, deep(COL.sediment), 5)] : []),
      rule(X(edge), Y(level), W, Y(level), sea, 2.6),
      rule(12, Y(0), 392, Y(0), INK.ink, 1.1, { 'stroke-dasharray': '5 3' }), soft(392, Y(0) + (level > 0 && level < 3.4 ? 15 : -5), '0 ft: MLLW, the average lower low', { anchor: 'end', color: INK.ink, ...EDGE }),
      rule(X(high), Y(MHHW), 392, Y(MHHW), INK.ink, 1.1, { 'stroke-dasharray': '2 3' }), soft(392, Y(MHHW) + (level > MHHW ? 15 : -5), `${MHHW} ft: the average higher high`, { anchor: 'end', color: INK.ink, ...EDGE }),
      ink(level <= 0 ? 345 : level > MHHW ? 150 : Math.max(X(edge) + 8, 60), Y(level) + (under ? 17 : -7), `${signed(level)} ft`, { as: 'title', color: sea, ...EDGE }),
      ink(12, 22, 'steep upper beach'), ink(X(88), Y(-3.5) + 14, 'low-tide terrace', { anchor: 'middle', edge: '#e6d8b8' }),
      ...(edge > high ? [span(high, edge, 188, INK.ink), ink(Math.max(X(edge) + 8, 60), 192, `${bare} m uncovered`, { edge: '#e6d8b8' })] : []),
      ...(open() ? [
        span(up[0], up[1], 224, sea), span(low[0], low[1], 224, sea),
        ink(12, 246, `+10 to +6 ft: ${Math.round(up[1] - up[0])} m`, { color: sea }), ink(X((low[0] + low[1]) / 2), 246, `+2 to −2 ft: ${Math.round(low[1] - low[0])} m`, { anchor: 'middle', color: sea }),
      ] : []),
    );
    if (!open()) return;
    f.readout.textContent = `A tide of ${ftm(level)} (${(level * 0.3048).toFixed(2).replace('-', '−')} m)${level > 0 ? ' above MLLW' : ''} ${edge > high ? `puts the water's edge ${bare} m out from the average high-tide line` : 'is above the average high-tide line'}. `
      + (level > 3
        ? 'On the steep upper beach each foot of falling tide uncovers only two or three meters.'
        : level >= 0
          ? 'Below about +3 ft the water drains off the flat terrace: each foot uncovers some 20 m.'
          : 'A minus tide: the water stands below the datum, and the outer terrace, under water on most days, is bare.');
    if (level <= -2) t.done();
  };
  const s = slider('Tide height', -4, 14, 0.1, level, (v) => `${signed(v)} ft`, (v) => { level = v; paint(); }, 'salt');
  f.controls.append(s.node);
  const open = guessFirst(t, f, {
    ask: 'A tide falling from +10 ft to +6 ft uncovers a strip of this beach. How much does a fall from +2 ft to −2 ft uncover?',
    options: ['Less than that', 'About the same', 'Several times as much'],
    answer: 2,
    sliders: [s],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---------------------------------------------------------------------------
// 2. What it is for: use the rule of twelfths. The six steps between two turns
// stand under the curve with their shares of the fall, and the table's four
// entries are the only things given.

const twelfthsFig = figure(['fastest'], (ctx, t) => {
  const f = LOOK.frame(W, 312, 3);
  const g = svg('g');
  f.svg.append(g);
  const day = SATURDAY;
  const tl = dayTurns(day);
  // The turns either side of the day, so the rule works at midnight too.
  const all = turns(24 * day - 8, 24 * day + 32).map((x) => ({ ...x, hour: x.hour - 24 * day }));
  const a = axes(LOOK, { x: 40, y: 92, w: 338, h: 166, across: { from: 0, to: 24, marks: TIMES }, up: { from: -4, to: 15, marks: [-3, 0, 3, 6, 9, 12, 15] } });
  const leg = (h: number) => { const i = all.findIndex((x) => x.hour > h); return [all[i - 1], all[i]] as const; };
  const ruleAt = (h: number) => twelfths(...leg(h), h);
  const [curve, rough] = [allDay((h) => tideFt(24 * day + h)), allDay(ruleAt)];
  const floor: Pt[] = curve.map(([h]) => [h, -4]);
  const fast = fastestFall(day);
  let now = 9;
  const paint = () => {
    const h = tideFt(24 * day + now);
    const r = ruleAt(now);
    const rate = riseRate(24 * day + now);
    const [from, to] = leg(now);
    const sixth = (to.hour - from.hour) / 6;
    const steps = [0, 1, 2, 3, 4, 5].flatMap((i) => {
      const [p, q] = [Math.max(0, from.hour + i * sixth), Math.min(24, from.hour + (i + 1) * sixth)];
      const share = twelfthsDone(i + 1) - twelfthsDone(i);
      return q - p < 0.7 ? [] : [
        box(a.X(p) + 0.6, a.Y(15), a.X(q) - a.X(p) - 1.2, a.Y(-4) - a.Y(15), COL.model, { opacity: 0.07 * share }),
        ink((a.X(p) + a.X(q)) / 2, a.Y(15) + 14, String(share), { anchor: 'middle', color: purple }),
      ];
    });
    redraw(g,
      ink(12, 21, "Saturday's table"), soft(388, 21, 'made up, Seattle-like, feet', { anchor: 'end' }),
      ...tl.flatMap((x, i) => [
        box(12 + i * 95, 29, 91, 38, '#ffffff', { opacity: 0.6, rx: 3 }),
        soft(19 + i * 95, 44, `${x.kind === 'H' ? 'high' : 'low'} ${clock(x.hour)}`), ink(19 + i * 95, 61, `${signed(x.ft)} ft`, { as: 'title', color: sea }),
      ]),
      soft(40, 85, 'Twelfths of the change in each sixth of the time', { color: purple }),
      a.ground[0], ...steps, a.between(curve, floor, COL.salt, 0.2), ...a.ground.slice(1),
      rule(a.X(0), a.Y(0), a.X(24), a.Y(0), INK.ink, 1.1, { 'stroke-dasharray': '5 3' }),
      a.curve(curve, sea, 2.8), a.curve(rough, purple, 1.8, '5 3'),
      ...tl.map((x) => a.dot(x.hour, x.ft, INK.ink, 4)),
      rule(a.X(now), a.Y(15), a.X(now), a.Y(-4), INK.ink, 1.1), a.dot(now, r, purple, 4.4), a.dot(now, h, sea, 5.4),
      ...key(36, 303, 'the tide (model)', sea, { line: true }), ...key(168, 303, 'rule of twelfths', purple, { dash: true }),
      svg('circle', { cx: 305, cy: 299, r: 4, fill: INK.ink }), soft(314, 303, 'the table'),
    );
    const off = Math.abs(h - r);
    f.readout.textContent = `${clock(now)}. The curve says ${ftm(h)}; the rule of twelfths says ${ftm(r)} (${off < 0.05 ? 'the same' : `${off.toFixed(1)} ft off`}). `
      + `The water is ${Math.abs(rate) < 0.15 ? 'nearly still, at the turn' : `${rate < 0 ? 'falling' : 'rising'} ${Math.abs(rate).toFixed(1)} ft an hour`}.`;
    if (now >= fast.hour - 0.5 && now <= fast.hour + 0.5) t.done();
  };
  const s = slider('Time', 0, 24, 0.05, now, clock, (v) => { now = v; paint(); }, 'salt');
  const p = player(s, ctx, { seconds: 16 });
  f.controls.append(p.node, s.node);
  paint();
  return f.node;
});

// ---------------------------------------------------------------------------
// 3. What it is for: feel how short the slow water is in a fast pass, and how
// long in a wide inlet, by finding the slacks in each. Once a channel's slack is
// found its slow water for the whole day is laid on one clock with the other's.
// Slack also comes after high water, not at it. The table stands under the
// curves it was read from.

const currentFig = figure(['slack'], (ctx, t) => {
  const f = LOOK.frame(W, 412, 4);
  const g = svg('g');
  f.svg.append(g);
  const day = SATURDAY;
  let which = 0;
  let now = 6;
  const found = new Set<number>();
  const tide = axes(LOOK, { x: 40, y: 28, w: 338, h: 56, across: { from: 0, to: 24, marks: [] }, up: { from: -4, to: 15, marks: [0, 12] } });
  const cur = axes(LOOK, { x: 40, y: 122, w: 338, h: 128, across: { from: 0, to: 24, marks: TIMES }, up: { from: -8, to: 8, marks: [-8, -4, 0, 4, 8] } });
  const level = allDay((h) => tideFt(24 * day + h));
  const highs = dayTurns(day).filter((x) => x.kind === 'H');
  /** Each channel's slow water through the day, under 1 knot, as runs of hours. */
  const slow = CHANNELS.map((c) => {
    const runs: [number, number][] = [];
    for (let h = 0; h < 24; h += 1 / 60) if (Math.abs(currentKn(c, 24 * day + h)) < 1) { const last = runs[runs.length - 1]; if (last && h - last[1] < 0.02) last[1] = h + 1 / 60; else runs.push([h, h + 1 / 60]); }
    return runs;
  });
  const paint = () => {
    const c = CHANNELS[which];
    if (Math.abs(currentKn(c, 24 * day + now)) < 0.5) found.add(which);
    const ev = currentTable(c, day);
    const u = currentKn(c, 24 * day + now);
    const line = allDay((h) => currentKn(c, 24 * day + h));
    const [a, b] = slackWindow(c, day, now);
    const [wa, wb] = [Math.max(0, a), Math.min(24, b)];
    const half = Math.ceil(ev.length / 2);
    redraw(g,
      ink(12, 20, 'Tide outside, feet', { color: sea }),
      ...tide.ground, tide.between(level, level.map(([h]): Pt => [h, -4]), COL.salt, 0.2),
      ...(found.has(which) ? [box(cur.X(wa), cur.Y(8), cur.X(wb) - cur.X(wa), cur.Y(-8) - cur.Y(8), orange, { opacity: 0.2 })] : []),
      ink(12, 114, 'Current, knots', { color: orange, ...EDGE }),
      cur.ground[0], box(cur.X(0), cur.Y(1), 338, cur.Y(-1) - cur.Y(1), orange, { opacity: 0.16 }), ...cur.ground.slice(1),
      ...highs.flatMap((x) => [
        rule(tide.X(x.hour), tide.Y(x.ft), tide.X(x.hour), cur.Y(-8), sea, 1.2, { 'stroke-dasharray': '2 3' }),
        ink(tide.X(x.hour) + 5, 99, `high ${clock(x.hour)}`, { color: sea }),
      ]),
      tide.curve(level, sea, 2.4),
      rule(cur.X(0), cur.Y(0), cur.X(24), cur.Y(0), INK.ink, 1.1),
      cur.curve(line, orange, 2.8),
      ...ev.filter((e) => e.kind === 'slack').map((e) => cur.dot(e.hour, 0, INK.ink, 4)),
      ink(374, cur.Y(8) + 14, 'flood', { anchor: 'end', color: orange, ...EDGE }), ink(374, cur.Y(-8) - 6, 'ebb', { anchor: 'end', color: orange, ...EDGE }),
      rule(cur.X(now), tide.Y(15), cur.X(now), cur.Y(-8), INK.ink, 1.1), cur.dot(now, Math.max(-8, Math.min(8, u)), orange, 5.4),
      ...(found.has(which) ? [ink(cur.X(wb) > 335 ? cur.X(wa) - 5 : cur.X(wb) + 5, cur.Y(-8) - (cur.X(wb) > 290 ? 21 : 6), `${Math.round((b - a) * 60)} min`, { anchor: cur.X(wb) > 335 ? 'end' : 'start', ...EDGE })] : []),
      ink(12, 288, 'Slow water, under 1 knot', { color: orange }),
      ...CHANNELS.flatMap((_, i) => {
        const y = 294 + i * 15;
        return [soft(36, y + 9, ['pass', 'inlet'][i], { anchor: 'end' }), box(40, y, 338, 10, '#ffffff', { opacity: 0.6 }),
          ...(found.has(i) ? slow[i].map(([p, q]) => box(cur.X(p), y, cur.X(q) - cur.X(p), 10, orange)) : [soft(cur.X(now < 12 ? 17.8 : 6), y + 9, 'find a slack to fill this in', { anchor: 'middle' })])];
      }),
      rule(cur.X(now), 292, cur.X(now), 321, INK.ink, 1.1),
      ink(12, 341, `${c.name}, Saturday: the current table (model)`),
      ...ev.flatMap((e, i) => {
        const [x, y] = [i < half ? 12 : 206, 358 + (i % half) * 16];
        const slack = e.kind === 'slack';
        return [ink(x, y, clock(e.hour)), (slack ? ink : soft)(x + 44, y, slack ? 'slack' : `max ${e.kind} ${Math.abs(e.kn).toFixed(1)} knots`)];
      }),
    );
    const mins = Math.round((b - a) * 60);
    const dir = u >= 0 ? `Flood ${c.flood}` : `Ebb ${c.ebb}`;
    f.readout.textContent = `${clock(now)}. ${Math.abs(u) < 0.2 ? 'Slack: the current is turning.' : `${dir}, ${Math.abs(u).toFixed(1)} knots (${(Math.abs(u) * 0.514).toFixed(1)} m/s).`} `
      + (found.has(which)
        ? `Around the nearest slack it runs under 1 knot from ${clock(a)} to ${clock(b)}, ${mins < 100 ? `${mins} minutes` : `${(mins / 60).toFixed(1)} hours`}. ${found.size === CHANNELS.length ? 'The faster current has the shorter slack.' : ''}`
        : 'Move through the day to a moment when the current stops to turn.');
    if (found.size === CHANNELS.length) t.done();
  };
  const chips = pick(CHANNELS.map((c) => c.name), 0, (i) => { which = i; paint(); });
  const s = slider('Time', 0, 24, 0.05, now, clock, (v) => { now = v; paint(); }, 'flow');
  const p = player(s, ctx, { seconds: 18 });
  f.controls.append(chips.node, p.node, s.node);
  paint();
  return f.node;
});

// ---------------------------------------------------------------------------
// 4. What it is for: read a week's table for one hour of the day. The lowest
// low of the week isn't the answer; the low nearest noon is.

const week = figure(['week'], (ctx, t) => {
  const f = LOOK.frame(W, 336, 3);
  const g = svg('g');
  f.svg.append(g);
  const answer = bestNoon();
  const a = axes(LOOK, { x: 40, y: 178, w: 338, h: 130, across: { from: 0, to: 24, marks: TIMES }, up: { from: -4, to: 15, marks: [0, 6, 12] } });
  let day = 0;
  const seen = new Set<number>();
  const rows = DAYS.map((_, d) => dayTurns(d));
  const paint = () => {
    const parts: SVGElement[] = [ink(12, 21, 'Seattle, a week in late May'), soft(388, 21, 'made-up predictions, feet', { anchor: 'end' })];
    rows.forEach((tl, d) => {
      const y = 42 + d * 16;
      if (open() && d === day) parts.push(box(6, y - 12, 388, 16, COL.salt, { opacity: 0.16, rx: 2 }));
      parts.push(ink(12, y, SHORT[d]));
      tl.forEach((x, i) => {
        const minus = x.kind === 'L' && x.ft < 0;
        parts.push((minus || (open() && d === day) ? ink : soft)(48 + i * 88, y, `${clock(x.hour)} ${x.kind} ${signed(x.ft).replace('+', '')}`, minus ? { color: sea } : {}));
      });
    });
    parts.push(rule(12, 148, 388, 148, INK.ink, 0.8, { opacity: 0.35 }));
    if (!open()) {
      parts.push(...a.ground, soft(209, 246, "The day's curve appears after your guess.", { anchor: 'middle' }));
      redraw(g, ...parts);
      return;
    }
    const curve = allDay((h) => tideFt(24 * day + h));
    const noon = tideFt(24 * day + 12);
    parts.push(
      ink(12, 168, `${DAYS[day]}, feet`),
      a.ground[0], box(a.X(11.5), a.Y(15), a.X(12.5) - a.X(11.5), a.Y(-4) - a.Y(15), COL.sun, { opacity: 0.55 }), ink(a.X(12), 168, 'free hour', { anchor: 'middle' }),
      ...a.ground.slice(1),
      a.between(curve.map(([h, v]): Pt => [h, Math.min(0, v)]), curve.map(([h]): Pt => [h, 0]), sea, 0.55),
      rule(a.X(0), a.Y(0), a.X(24), a.Y(0), INK.ink, 1.1, { 'stroke-dasharray': '5 3' }),
      a.curve(curve, sea, 2.8), a.dot(12, noon, sea, 5.4),
      ink(a.X(12.5) + 7, a.Y(15) + 16, `${signed(noon)} ft at noon`, { as: 'title', color: sea, ...EDGE }),
    );
    redraw(g, ...parts);
    const low = rows[day].filter((x) => x.kind === 'L').reduce((p, q) => (q.ft < p.ft ? q : p));
    const bare = below(day, 0).filter(([p, q]) => q - p > 0.1);
    f.readout.textContent = `${DAYS[day]}: ${ftm(noon)} at noon; the day's lower low is ${ftm(low.ft)} at ${clock(low.hour)}. `
      + (bare.length ? `The water is below zero from ${bare.map(([p, q]) => `${clock(p)} to ${clock(q)}`).join(' and ')}.` : 'The water never drops below zero.');
    seen.add(day);
    if (seen.has(answer) && seen.size >= 3) t.done();
  };
  const s = slider('Day', 0, 6, 1, 0, (v) => SHORT[v], (v) => { day = v; paint(); }, 'salt');
  const p = player(s, ctx, { seconds: 8 });
  f.controls.append(p.node, s.node);
  const open = guessFirst(t, f, {
    ask: 'Your free hour is 11:30 to 12:30. From the table alone, which day puts the lowest water in it?',
    options: SHORT,
    answer,
    sliders: [s],
    after: (i) => s.set(i),
  });
  paint();
  return f.node;
});

export const figures: Record<string, FigureFactory> = {
  'tables-beach': beach,
  'tables-twelfths': twelfthsFig,
  'tables-current': currentFig,
  'tables-week': week,
};
