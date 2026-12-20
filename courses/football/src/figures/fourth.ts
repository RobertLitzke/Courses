// Lesson 35: the fourth-down chart. Pick where the ball is and how far to
// go; three bars give the expected points of going for it, kicking a field
// goal and punting, in the way Carter and Machol first measured them: the
// average net points of the next score, for whichever team has the ball
// next. Every number is from NFL play-by-play for the 2023, 2024 and 2025
// regular seasons (nflverse), pooled over five-yard strips:
//
// - EP: the average expected points (nflverse's model) on first down at
//   each distance from the goal line;
// - CONVERT: how often third and fourth downs at each distance were
//   converted, with the game still in doubt (win chance 10 to 90 percent);
// - FG: field goals made, by the kick's length;
// - PUNT: where the opponent's next play started after a punt from here,
//   in yards from the goal they attack (returns and touchbacks counted).
//
// It leaves out the clock and the score, which change the answer late in
// games; the lesson says so.

import { svg } from 'didactics/dom';
import { figure, frame } from 'didactics/figure';
import { label, line, redraw } from 'didactics/draw';
import { COL, slider } from './kit';

/** Expected points on first down, by yards from the goal line being attacked. */
const EP: readonly (readonly [number, number])[] = [
  [1, 5.22], [5, 4.75], [10, 4.13], [15, 3.89], [20, 3.6], [25, 3.33], [30, 3.03], [35, 2.75], [40, 2.5], [45, 2.28], [50, 2.03],
  [55, 1.83], [60, 1.59], [65, 1.32], [70, 1.11], [75, 0.89], [80, 0.62], [85, 0.38], [90, 0.08], [95, -0.06], [99, -0.36],
];
/** Share of third and fourth downs converted, by yards to go, 1 to 10. */
export const CONVERT = [0.7, 0.58, 0.53, 0.49, 0.44, 0.43, 0.37, 0.34, 0.3, 0.28];
/** Field goals made, by the kick's length in yards. */
const FG: readonly (readonly [number, number])[] = [[20, 1], [25, 0.97], [30, 0.97], [35, 0.93], [40, 0.9], [45, 0.77], [50, 0.75], [55, 0.7], [60, 0.6], [65, 0.44], [66, 0.4]];
/** After a punt from this far out, how far the opponent has to go. */
const PUNT: readonly (readonly [number, number])[] = [
  [40, 89.2], [45, 87.9], [50, 87.0], [55, 84.9], [60, 82.9], [65, 78.9], [70, 74.2], [75, 69.2], [80, 63.8], [85, 59.5], [90, 54.5], [95, 47.4], [99, 44],
];
/** The opponent's expected points after a kickoff, as if starting at its own 35 (the 2025 touchback). */
const KICKOFF = 1.32;

const lerp = (table: readonly (readonly [number, number])[], x: number): number => {
  if (x <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const [x1, y1] = table[i];
    if (x <= x1) {
      const [x0, y0] = table[i - 1];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return table[table.length - 1][1];
};

/** Expected points on first down `toGoal` yards from the goal line. */
export const ep = (toGoal: number) => lerp(EP, Math.max(1, Math.min(99, toGoal)));

/**
 * What each choice is worth, in expected points for the team with the ball, on
 * fourth and `toGo` from `toGoal` yards out. A choice the team can't make
 * from here (a field goal longer than 66 yards, a punt inside the opponent's
 * 40) is undefined.
 */
export function fourthDown(toGoal: number, toGo: number): { go: number; fg?: number; punt?: number } {
  const p = CONVERT[Math.min(10, Math.max(1, Math.min(toGo, toGoal))) - 1];
  const made = toGo >= toGoal ? 7 - KICKOFF : ep(toGoal - toGo);
  const go = p * made + (1 - p) * -ep(100 - toGoal);
  const kick = toGoal + 17;
  const fgMake = kick <= 66 ? lerp(FG, kick) : 0;
  const fg = kick <= 66 ? fgMake * (3 - KICKOFF) + (1 - fgMake) * -ep(100 - Math.max(toGoal + 7, 20)) : undefined;
  const punt = toGoal >= 40 ? -ep(lerp(PUNT, toGoal)) : undefined;
  return { go, fg, punt };
}

/** Where the ball is, as a broadcast would say it. */
export const spot = (toGoal: number) => (toGoal === 50 ? 'midfield' : toGoal > 50 ? `your own ${100 - toGoal}` : `the opponent's ${toGoal}`);

const W = 360;
const H = 170;
const BX = 118;
const BW = 222;
const LO = -4;
const HI = 6;
const px = (v: number) => BX + ((v - LO) / (HI - LO)) * BW;

const CHOICES = ['go', 'fg', 'punt'] as const;
const NAMES = { go: 'Go for it', fg: 'Field goal', punt: 'Punt' };
const COLORS = { go: COL.offense, fg: COL.ball, punt: COL.steel };

export const fourthFigure = figure(['all'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let toGoal = 72;
  let toGo = 2;
  const seen = new Set<string>((t.kept as string[] | undefined) ?? []);
  const fmt = (v: number) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1);
  const render = () => {
    const v = fourthDown(toGoal, toGo);
    const options = CHOICES.filter((c) => v[c] !== undefined);
    const best = options.reduce((a, b) => (v[b]! > v[a]! ? b : a));
    const bars = CHOICES.flatMap((c, i) => {
      const y = 24 + i * 38;
      const value = v[c];
      if (value === undefined) {
        const why = c === 'fg' ? 'too far to kick' : 'too close to punt';
        return [label(BX - 8, y + 15, NAMES[c], { anchor: 'end', soft: true }), label(px(0) + 6, y + 15, why, { size: 'note', soft: true })];
      }
      const x0 = px(Math.min(0, value));
      const w = Math.max(1, Math.abs(px(value) - px(0)));
      return [
        label(BX - 8, y + 15, NAMES[c], { anchor: 'end', bold: c === best }),
        svg('rect', { x: x0, y, width: w, height: 22, fill: COLORS[c], rx: 3, 'fill-opacity': c === best ? 1 : 0.55 }),
        label(value >= 0 ? px(value) + 5 : px(value) - 5, y + 15, fmt(value), value >= 0 ? { size: 'note', bold: c === best } : { size: 'note', anchor: 'end', bold: c === best }),
      ];
    });
    const ticks = Array.from({ length: HI - LO + 1 }, (_, i) => LO + i).flatMap((n) => [
      line(px(n), 134, px(n), 139, COL.soft, 1),
      label(px(n), 152, n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0', { size: 'note', anchor: 'middle', soft: true }),
    ]);
    redraw(
      g,
      label(W / 2, 14, `Fourth and ${toGo >= toGoal ? 'goal' : toGo} from ${spot(toGoal)}`, { anchor: 'middle', bold: true }),
      line(px(0), 20, px(0), 134, COL.soft, 1),
      ...bars,
      ...ticks,
      label(BX + BW / 2, 167, 'expected points of the next score', { size: 'note', anchor: 'middle', soft: true }),
    );
    const others = options.filter((c) => c !== best).map((c) => `${NAMES[c].toLowerCase()} ${fmt(v[c]!)}`);
    f.readout.textContent =
      `${NAMES[best]} is worth the most here, ${fmt(v[best]!)} points on average` +
      (others.length ? `, against ${others.join(' and ')}.` : '.') +
      (best === 'go' ? ` On third and fourth down, teams gain ${Math.min(toGo, toGoal)} ${Math.min(toGo, toGoal) === 1 ? 'yard' : 'yards'} ${Math.round(CONVERT[Math.min(10, toGo, toGoal) - 1] * 100)} percent of the time.` : '');
    seen.add(best);
    t.keep([...seen]);
    if (seen.size >= 3) t.done();
  };
  // The slider runs from your own 20 on the left to the opponent's 1 on the right, in yards from your own goal line.
  const where = slider('Ball on', { min: 20, max: 99, step: 1, value: 100 - toGoal, show: (x) => (x === 50 ? 'midfield' : x < 50 ? `own ${x}` : `opp ${100 - x}`), onInput: (x) => ((toGoal = 100 - x), render()), color: 'offense' });
  const distance = slider('Yards to go', { min: 1, max: 10, step: 1, value: toGo, show: (x) => String(x), onInput: (x) => ((toGo = x), render()), color: 'ball' });
  f.controls.append(where.node, distance.node);
  render();
  return f.node;
});
