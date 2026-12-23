// Lesson 11, the prisoner's dilemma as a population over time, in the manner
// of Axelrod's tournaments. A hundred players are always cooperators, always
// defectors or tit for tat players (cooperate first, then copy the partner's
// last move). Every pair meets a set number of times per generation; each
// strategy then grows in proportion to its average score (the replicator
// rule). Payoffs per meeting: both cooperate 3 each, both defect 1 each, a
// defector against a cooperator 5 and 0.
//
// The reader first guesses who takes over when pairs meet only once, then
// finds how often they must meet for tit for tat to win. Goal 'cooperate':
// tit for tat ends with most of the population.
//
// Purpose: work out why the same players war when they meet once and work
// together when they expect to meet again. The table of points is the cause,
// beside its effect: the best score against each partner is reversed onto
// black, and more meetings move it from the defector to tit for tat.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, guessFirst, slider } from './kit';
import { GLAZE, LOOK } from './look';

export type Strategy = 'coop' | 'defect' | 'tft';
export const STRATEGIES: readonly Strategy[] = ['coop', 'defect', 'tft'];
export const NAMES: Record<Strategy, string> = { coop: 'always cooperate', defect: 'always defect', tft: 'tit for tat' };

/** Points to the first player for (their move, the partner's move); 1 is cooperate. */
const PAY = { cc: 3, cd: 0, dc: 5, dd: 1 } as const;
export const GENERATIONS = 40;
/** Defectors at the start, out of 100; the reader's slider sets tit for tat, and cooperators fill the rest. */
export const DEFECTORS = 40;

/** Average points per meeting for `a` playing `b` over `n` meetings. */
export function matchScore(a: Strategy, b: Strategy, n: number): number {
  let pa = 1;
  let pb = 1;
  let total = 0;
  for (let t = 0; t < n; t++) {
    const ma = a === 'coop' ? 1 : a === 'defect' ? 0 : t === 0 ? 1 : pb;
    const mb = b === 'coop' ? 1 : b === 'defect' ? 0 : t === 0 ? 1 : pa;
    total += ma && mb ? PAY.cc : ma ? PAY.cd : mb ? PAY.dc : PAY.dd;
    pa = ma;
    pb = mb;
  }
  return total / n;
}

/** Shares of each strategy, generation by generation, from a starting mix (shares summing to 1). */
export function evolve(start: Record<Strategy, number>, meetings: number, generations = GENERATIONS): Record<Strategy, number>[] {
  const m = (a: Strategy, b: Strategy) => matchScore(a, b, meetings);
  let sh = { ...start };
  const out = [sh];
  for (let g = 0; g < generations; g++) {
    const score = (a: Strategy) => STRATEGIES.reduce((s, b) => s + sh[b] * m(a, b), 0);
    const total = STRATEGIES.reduce((s, a) => s + sh[a] * score(a), 0);
    const next = { ...sh };
    for (const a of STRATEGIES) next[a] = total > 0 ? (sh[a] * score(a)) / total : sh[a];
    sh = next;
    out.push(sh);
  }
  return out;
}

export const mixOf = (tft: number): Record<Strategy, number> => ({ tft: tft / 100, defect: DEFECTORS / 100, coop: (100 - DEFECTORS - tft) / 100 });

const W = 400;
const H = 330;
const END = 240;
/** The columns of the table: how each does against these partners. */
const COLS = [196, 276, 356] as const;
const AGAINST: Record<Strategy, string> = { coop: 'cooperator', defect: 'defector', tft: 'tit for tat' };
const points = (v: number): string => `${Number(v.toFixed(2))}`;

export const dilemmaFigure = figure(['cooperate'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 3);
  const a = axes(LOOK, { x: 46, y: 30, w: 186, h: 150,
    across: { from: 0, to: GENERATIONS, marks: [0, 10, 20, 30, 40], name: 'generations' },
    up: { from: 0, to: 1, marks: [[0, '0%'], [0.5, '50%'], [1, '100%']], name: 'Share of the hundred players' } });
  const live = svg('g');
  const color = (s: Strategy) => LOOK.deep(COL[s]);
  f.svg.append(...a.ground, live);

  let meetings = 1;
  let tft = 30;
  let open = false;

  /** Names beside the marks they belong to, kept apart and above the floor. */
  const names = (x: number, at: { s: Strategy; v: number }[], say: (s: Strategy, v: number) => string): SVGElement[] => {
    const rows = at.map((e) => ({ ...e, y: a.Y(e.v) })).sort((p, q) => p.y - q.y);
    for (let i = 1; i < rows.length; i++) rows[i].y = Math.max(rows[i].y, rows[i - 1].y + 16);
    let floor = a.Y(0) + 2;
    for (let i = rows.length - 1; i >= 0; i--) { rows[i].y = Math.min(rows[i].y, floor); floor = rows[i].y - 16; }
    return rows.map((e) => LOOK.ink(x, e.y + 4, say(e.s, e.v), { color: color(e.s) }));
  };

  /** Average points a meeting: each strategy down the side, its partner across the top. */
  const table = (): SVGElement[] => {
    const out: SVGElement[] = [LOOK.ink(12, 244, 'Points a meeting'), ...(open ? [svg('rect', { x: 133, y: 234, width: 12, height: 12, fill: GLAZE }), LOOK.soft(150, 244, 'the best score against that partner')] : []),
      LOOK.soft(12, 266, 'playing against a')];
    STRATEGIES.forEach((b, i) => out.push(LOOK.ink(COLS[i], 266, AGAINST[b], { anchor: 'middle', color: color(b) })));
    STRATEGIES.forEach((me, k) => {
      const y = 286 + k * 18;
      out.push(svg('line', { x1: 12, x2: W - 10, y1: y - 13.5, y2: y - 13.5, stroke: LOOK.color.ink, 'stroke-width': 0.8, opacity: 0.25 }), LOOK.ink(12, y, NAMES[me], { color: color(me) }));
      STRATEGIES.forEach((b, i) => {
        const v = matchScore(me, b, meetings);
        const best = open && v >= Math.max(...STRATEGIES.map((o) => matchScore(o, b, meetings))) - 1e-9;
        if (best) out.push(svg('rect', { x: COLS[i] - 24, y: y - 12.5, width: 48, height: 16, fill: GLAZE }));
        out.push((best ? LOOK.cream : LOOK.ink)(COLS[i], y, points(v), { anchor: 'middle' }));
      });
    });
    return out;
  };

  const paint = () => {
    const mix = mixOf(tft);
    const begin = STRATEGIES.map((s) => a.dot(0, mix[s], color(s), 4));
    if (!open) {
      redraw(live, ...names(a.X(0) + 10, STRATEGIES.map((s) => ({ s, v: mix[s] })), (s, v) => `${Math.round(v * 100)} ${NAMES[s]}`), ...begin, ...table());
      return;
    }
    const run = evolve(mix, meetings);
    const last = run[run.length - 1];
    redraw(live,
      ...STRATEGIES.map((s) => a.curve(run.map((r, g) => [g, r[s]] as const), color(s))), ...begin,
      ...names(END, STRATEGIES.map((s) => ({ s, v: last[s] })), (s, v) => `${NAMES[s]} ${Math.round(v * 100)}%`),
      ...table());
    f.readout.textContent = `With 40 defectors, ${tft} tit for tat players and ${60 - tft} cooperators, and each pair meeting ${meetings === 1 ? 'once' : `${meetings} times`}: after ${GENERATIONS} generations tit for tat is ${Math.round(last.tft * 100)}% of the population and always defect ${Math.round(last.defect * 100)}%.`;
    if (last.tft > 0.5) t.done();
  };
  const meet = slider('Meetings per pair', { steps: [1, 2, 3, 4, 5, 6, 8, 10, 20, 50], value: meetings, show: (v) => `${v}`, onInput: (v) => { meetings = v; paint(); }, color: 'ink' });
  const start = slider('Tit for tat at the start', { min: 0, max: 60, step: 5, value: tft, show: (v) => `${v} of 100`, onInput: (v) => { tft = v; paint(); }, color: 'tft' });
  f.controls.append(meet.node, start.node);
  guessFirst(t, f, {
    ask: 'A hundred players: 40 always defect, 30 always cooperate, 30 play tit for tat. Each pair meets once per generation. Which strategy takes over?',
    options: ['Always defect', 'Always cooperate', 'Tit for tat', 'They stay mixed'],
    answer: 0,
    sliders: [meet, start],
    after: () => { open = true; paint(); },
  });
  paint();
  return f.node;
});
