// Lesson 22, the veil of ignorance. Five societies, each split into five
// equal fifths by income. The reader picks the society they would be born
// into, then lifts the veil once and is placed in a fifth at random. Then they
// switch between two rules for choosing behind the veil: Rawls's (pick the
// society whose worst-off fifth does best) and Harsanyi's (pick the society
// with the highest average). Goal 'compare': placed, and both rules seen.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { oneOf } from 'didactics/rng';
import { COL, choices, figure, lockIn, startRng } from './kit';
import { CLAY, GLAZE, LOOK, onGlaze } from './look';

export interface Society { name: string; fifths: readonly number[] }

/** Incomes, in thousands a year, of each fifth from poorest to richest. */
export const SOCIETIES: readonly Society[] = [
  { name: 'Equal', fifths: [30, 30, 30, 30, 30] },
  { name: 'Narrow', fifths: [26, 30, 34, 40, 50] },
  { name: 'Lifted floor', fifths: [34, 38, 44, 54, 70] },
  { name: 'Wide', fifths: [14, 25, 40, 65, 110] },
  { name: 'Top-heavy', fifths: [6, 12, 24, 80, 180] },
];

export const average = (s: Society): number => s.fifths.reduce((a, b) => a + b, 0) / s.fifths.length;
export const worst = (s: Society): number => Math.min(...s.fifths);
const best = (score: (s: Society) => number): number => SOCIETIES.reduce((b, s, i) => (score(s) > score(SOCIETIES[b]) ? i : b), 0);
/** The society each rule picks: Rawls's maximin and Harsanyi's average. */
export const RAWLS = best(worst);
export const HARSANYI = best(average);

const FIFTHS = ['poorest', 'second', 'middle', 'fourth', 'richest'];
const W = 400;
const H = 258;
const TOP = 68;
const BASE = 214;
const MAX = 180;
const PW = 76;

export const veilFigure = figure(['compare'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 5);
  const g = svg('g');
  f.svg.append(g);
  const rng = startRng(t);
  const kept = t.kept as { pick?: number; place?: number; seen?: number[] } | undefined;
  let pick = kept?.pick ?? -1;
  let place = kept?.place ?? -1;
  let rule = -1;
  const seen = new Set<number>(kept?.seen ?? []);
  const px = (i: number) => 6 + i * (PW + 2);
  const yv = (v: number) => BASE - ((BASE - TOP) * v) / MAX;

  const paint = () => {
    const ruled = rule === 0 ? RAWLS : rule === 1 ? HARSANYI : -1;
    const hue = rule === 0 ? COL.rawls : COL.harsanyi;
    const you = LOOK.deep(COL.you);
    const parts: SVGElement[] = [LOOK.ink(8, 20, 'Income of each fifth, thousands a year'), LOOK.soft(8, 37, rule === 0 ? 'Rawls compares the poorest fifths' : rule === 1 ? 'Harsanyi compares the averages (dashed)' : 'poorest on the left, richest on the right', rule < 0 ? {} : { as: 'name', color: LOOK.deep(hue) })];
    SOCIETIES.forEach((s, i) => {
      const x0 = px(i);
      const dark = i === ruled;
      const [name, note] = dark ? [LOOK.cream, LOOK.pale] : [LOOK.ink, LOOK.soft];
      const strong = dark ? onGlaze(hue) : LOOK.deep(hue);
      if (dark) parts.push(svg('rect', { x: x0, y: 46, width: PW, height: H - 52, fill: GLAZE }));
      if (i === pick) parts.push(svg('rect', { x: x0 + 1, y: 47, width: PW - 2, height: H - 54, fill: 'none', stroke: dark ? COL.you : you, 'stroke-width': 2, ...(place < 0 ? { 'stroke-dasharray': '5 4' } : {}) }));
      s.fifths.forEach((v, k) => {
        const bx = x0 + 6 + k * 13.2;
        const mine = i === pick && k === place;
        const looked = rule === 0 && k === 0;
        parts.push(svg('rect', { x: bx, y: yv(v), width: 11.2, height: BASE - yv(v), fill: mine ? COL.you : looked ? strong : dark ? CLAY.pale : LOOK.color.ink, opacity: mine || looked || rule < 0 ? 1 : 0.42 }));
      });
      if (rule === 1) parts.push(svg('path', { d: `M${x0 + 3},${yv(average(s))} H${x0 + PW - 3}`, stroke: strong, 'stroke-width': 2.4, 'stroke-dasharray': '5 3' }));
      s.fifths.forEach((v, k) => {
        const mine = i === pick && k === place;
        const looked = rule === 0 && k === 0;
        if (!mine && k !== 0 && k !== 4) return;
        // The reader's own number keeps clear of the ones at the ends.
        const lift = mine && k === 1 ? Math.max(0, 12 - (yv(s.fifths[0]) - yv(v))) : 0;
        const by = mine && k === 3;
        parts.push((mine || looked ? name : note)(x0 + 6 + k * 13.2 + (by ? 11 : 5.6), yv(v) - 4 - lift, `${v}`, { anchor: by ? 'end' : 'middle', edge: dark ? GLAZE : LOOK.paper[1], ...(mine ? { color: dark ? COL.you : you } : looked ? { color: strong } : {}) }));
      });
      parts.push(svg('line', { x1: x0 + 3, x2: x0 + PW - 3, y1: BASE, y2: BASE, stroke: dark ? CLAY.pale : LOOK.color.ink, 'stroke-width': 1.3 }),
        name(x0 + PW / 2, BASE + 16, s.name, { anchor: 'middle' }),
        note(x0 + PW / 2, BASE + 32, `average ${Math.round(average(s))}`, { anchor: 'middle', ...(rule === 1 ? { as: 'name', color: strong } : {}) }));
    });
    redraw(g, ...parts);
    if (pick < 0) f.readout.textContent = 'Incomes in thousands a year, poorest fifth on the left of each society. You do not know which fifth you will be born into. Pick the society you would choose.';
    else if (place < 0) f.readout.textContent = `You chose ${SOCIETIES[pick].name}: its poorest fifth gets ${worst(SOCIETIES[pick])} thousand a year and its average is ${Math.round(average(SOCIETIES[pick]))} thousand. Now lift the veil. You only get one go.`;
    else {
      const you = `You were born into the ${FIFTHS[place]} fifth of ${SOCIETIES[pick].name}, on ${SOCIETIES[pick].fifths[place]} thousand a year.`;
      const why = rule === 0 ? ` Rawls's rule picks ${SOCIETIES[RAWLS].name}, whose poorest fifth, on ${worst(SOCIETIES[RAWLS])} thousand, does better than the poorest anywhere else, even in Equal.`
        : rule === 1 ? ` Counting income as well-being, Harsanyi's rule picks ${SOCIETIES[HARSANYI].name}, with the highest average, ${Math.round(average(SOCIETIES[HARSANYI]))} thousand, though its poorest fifth gets only ${worst(SOCIETIES[HARSANYI])}.`
        : ' Now compare the two rules for choosing behind the veil.';
      f.readout.textContent = you + why;
    }
    if (place >= 0 && seen.has(0) && seen.has(1)) t.done();
    t.keep({ pick, place, seen: [...seen] });
  };

  // Disabled rather than frozen, since a frozen row is labelled as a guess.
  const stop = () => societies.node.querySelectorAll('button').forEach((b) => ((b as HTMLButtonElement).disabled = true));
  const societies = choices(SOCIETIES.map((s) => s.name), (i) => { pick = i; lift.disabled = false; paint(); });
  const lift = lockIn('Lift the veil', () => {
    place = oneOf(rng, [0, 1, 2, 3, 4]);
    lift.disabled = true;
    lift.textContent = 'Veil lifted';
    stop();
    rules.node.style.display = '';
    paint();
  });
  lift.disabled = true;
  const rules = choices(['Rawls: the best worst-off', 'Harsanyi: the best average'], (i) => { rule = i; seen.add(i); paint(); });
  rules.node.style.display = 'none';
  f.controls.append(societies.node, el('div', {}, lift), rules.node);
  if (pick >= 0) societies.pick(pick);
  if (pick >= 0 && place >= 0) {
    stop();
    lift.disabled = true;
    lift.textContent = 'Veil lifted';
    rules.node.style.display = '';
  }
  // Under the controls, so they stay where they are as the words change.
  f.readout.style.cssText += ';order:3;font-weight:400;margin-top:12px';
  paint();
  return f.node;
});
