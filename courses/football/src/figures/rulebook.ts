// Lessons 8 and 9: two figures about the rule book.
//
// Scoring (lesson 8): pick a year's scoring values, set the chance that a
// kick from here is good, the chance that the drive goes on to score a
// touchdown, and the chance the goal after it is kicked; the bars give the
// points each choice is worth on average. The chances are the reader's to
// set: there are no reliable success rates for 1890s kicks, so the figure
// shows the arithmetic a coach was doing, not a record.
//
// Pass rules (lesson 9): pick a year and the field shows where a forward
// pass was allowed to go: the strip in front of the center it could not
// cross (1906 to 1909), the five yards behind the line the passer had to
// stand back from (from 1910), the twenty-yard ceiling (1910 and 1911), and
// the end zone, where an incomplete pass was a touchback (until 1934). The
// readout says what an incomplete pass cost. College rules throughout; the
// NFL's 1933 split is in the 1934 note.

import { svg } from 'didactics/dom';
import { figure, frame, pills, slider } from 'didactics/figure';
import { label, line, redraw } from 'didactics/draw';
import { COL } from './kit';

// ---- Scoring ------------------------------------------------------------------

/** Scoring values by the year they took effect (college): touchdown, goal after touchdown, field goal. */
export const SCORING: { year: number; td: number; goal: number; fg: number }[] = [
  { year: 1883, td: 2, goal: 4, fg: 5 },
  { year: 1884, td: 4, goal: 2, fg: 5 },
  { year: 1898, td: 5, goal: 1, fg: 5 },
  { year: 1904, td: 5, goal: 1, fg: 4 },
  { year: 1909, td: 5, goal: 1, fg: 3 },
  { year: 1912, td: 6, goal: 1, fg: 3 },
];

/** Points each choice is worth on average: kicking now, or keeping the ball for a touchdown and the goal after. */
export function choiceValue(era: (typeof SCORING)[number], kick: number, td: number, goal: number): { kick: number; go: number } {
  return { kick: kick * era.fg, go: td * (era.td + goal * era.goal) };
}

const SW = 360;
const SH = 150;
const BAR_X = 120;
const BAR_W = 220;
const MAX_POINTS = 6;

export const scoringFigure = figure(['flip'], (_ctx, t) => {
  const f = frame(SW, SH, 3);
  const g = svg('g');
  f.svg.append(g);
  let year = 1;
  let kick = 0.4;
  let td = 0.4;
  let goal = 0.6;
  const seen = new Set<string>((t.kept as string[] | undefined) ?? []);
  const fmt = (v: number) => v.toFixed(2).replace(/\.?0+$/, '') || '0';
  const render = () => {
    const era = SCORING[year];
    const v = choiceValue(era, kick, td, goal);
    const bar = (y: number, value: number, color: string, words: string, sum: string) => [
      label(BAR_X - 8, y + 15, words, { anchor: 'end' }),
      svg('rect', { x: BAR_X, y, width: BAR_W, height: 22, fill: COL.grid, rx: 3 }),
      svg('rect', { x: BAR_X, y, width: Math.max(1, (value / MAX_POINTS) * BAR_W), height: 22, fill: color, rx: 3 }),
      label(BAR_X + 6, y + 37, sum, { size: 'note', soft: true }),
    ];
    const ticks = Array.from({ length: MAX_POINTS + 1 }, (_, i) => [
      line(BAR_X + (i / MAX_POINTS) * BAR_W, 112, BAR_X + (i / MAX_POINTS) * BAR_W, 117, COL.soft, 1),
      label(BAR_X + (i / MAX_POINTS) * BAR_W, 130, String(i), { size: 'note', anchor: 'middle', soft: true }),
    ]).flat();
    redraw(
      g,
      label(SW / 2, 16, `${era.year}: touchdown ${era.td}, goal after ${era.goal}, field goal ${era.fg}`, { anchor: 'middle', bold: true }),
      ...bar(30, v.kick, COL.ball, 'Kick now', `${fmt(kick)} × ${era.fg}`),
      ...bar(72, v.go, COL.offense, 'Go for it', `${fmt(td)} × (${era.td} + ${fmt(goal)} × ${era.goal})`),
      ...ticks,
      label(BAR_X + BAR_W / 2, 146, 'points, on average', { size: 'note', anchor: 'middle', soft: true }),
    );
    const better = Math.abs(v.kick - v.go) < 0.05 ? 'even' : v.kick > v.go ? 'kick' : 'go';
    const words =
      better === 'even'
        ? `Under the ${era.year} values the two choices are worth the same, about ${v.kick.toFixed(1)} points each.`
        : better === 'kick'
          ? `Under the ${era.year} values the kick is worth ${v.kick.toFixed(1)} points on average and going for the touchdown ${v.go.toFixed(1)}: kick it.`
          : `Under the ${era.year} values going for the touchdown is worth ${v.go.toFixed(1)} points on average and the kick ${v.kick.toFixed(1)}: keep the ball.`;
    f.readout.textContent = words;
    if (better !== 'even') seen.add(better);
    t.keep([...seen]);
    if (seen.size >= 2) t.done();
  };
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  const yp = pills('Scoring of', { options: SCORING.map((s) => String(s.year)), value: year, onInput: (i) => ((year = i), render()) });
  const ks = slider('Kick is good', { min: 0, max: 1, step: 0.05, value: kick, show: pct, onInput: (v) => ((kick = v), render()), color: COL.ball });
  const ts = slider('Drive scores a touchdown', { min: 0, max: 1, step: 0.05, value: td, show: pct, onInput: (v) => ((td = v), render()), color: COL.offense });
  const gs = slider('Goal after is kicked', { min: 0, max: 1, step: 0.05, value: goal, show: pct, onInput: (v) => ((goal = v), render()), color: COL.offense });
  f.controls.append(yp.node, ks.node, ts.node, gs.node);
  render();
  return f.node;
});

// ---- Pass rules ---------------------------------------------------------------

interface PassRules {
  year: number;
  /** The strip either side of the center a pass could not cross the line in, in yards (0: none). */
  strip: number;
  /** How far behind the line the passer had to be, in yards. */
  back: number;
  /** How far past the line a pass could go, in yards (0: no limit). */
  ceiling: number;
  /** An incomplete pass across the goal line was a touchback. */
  touchback: boolean;
  /** Passes could be caught past the goal line for a touchdown. */
  endZone: boolean;
  cost: string;
  note: string;
}

export const PASS_RULES: PassRules[] = [
  { year: 1906, strip: 5, back: 0, ceiling: 0, touchback: true, endZone: false, cost: 'An incomplete pass that nobody touched gave the ball to the defense.', note: 'The pass had to cross the line at least five yards to one side of the center, so fields were chalked lengthwise every five yards as well as across.' },
  { year: 1907, strip: 5, back: 0, ceiling: 0, touchback: true, endZone: false, cost: 'An incomplete pass now cost fifteen yards instead of the ball.', note: 'Still no pass through the middle strip, and one across the goal line that fell incomplete was a touchback.' },
  { year: 1910, strip: 0, back: 5, ceiling: 20, touchback: true, endZone: false, cost: 'An incomplete pass cost only the down (from 1911, with the ball back where the play began).', note: 'The middle strip was gone, but the passer had to stand five yards behind the line and the ball could not travel more than twenty yards past it.' },
  { year: 1912, strip: 0, back: 5, ceiling: 0, touchback: true, endZone: true, cost: 'An incomplete pass cost the down.', note: 'The twenty-yard limit was gone and a ten-yard end zone was added, so a pass could be caught past the goal line for a touchdown. One that fell incomplete there was still a touchback.' },
  { year: 1926, strip: 0, back: 5, ceiling: 0, touchback: true, endZone: true, cost: 'The second incomplete pass in a series of downs, and any after it, also cost five yards.', note: 'A brake on teams that threw the ball on down after down.' },
  { year: 1934, strip: 0, back: 5, ceiling: 0, touchback: false, endZone: true, cost: 'An incomplete pass cost only the down, with no yards added.', note: 'An incompletion in the end zone was a touchback only on fourth down. The NFL had already let passers throw from anywhere behind the line in 1933.' },
];

const PW = 360;
const PH = 240;
/** The drawing shows 28 yards across and from 7 behind the line to 33 past it; the goal line is 25 yards past the line. */
const GOAL = 25;
const px = (x: number) => PW / 2 + x * 12;
const py = (y: number) => PH - 14 - (y + 7) * 5.6;

export const passRulesFigure = figure(['explore'], (_ctx, t) => {
  const f = frame(PW, PH, 4);
  const g = svg('g');
  f.svg.append(g);
  let i = 0;
  const seen = new Set<number>((t.kept as number[] | undefined) ?? []);
  const wash = (x0: number, x1: number, y0: number, y1: number, color: string, words: string) => [
    svg('rect', { x: px(x0), y: py(y1), width: px(x1) - px(x0), height: py(y0) - py(y1), fill: color, 'fill-opacity': 0.42 }),
    label((px(x0) + px(x1)) / 2, (py(y0) + py(y1)) / 2 + 4, words, { anchor: 'middle', size: 'note', fill: '#ffffff', bold: true }),
  ];
  const render = () => {
    const r = PASS_RULES[i];
    const yards = [];
    for (let y = -5; y <= 30; y += 5) if (y !== 0 && y !== GOAL) yards.push(line(0, py(y), PW, py(y), COL.chalk, 1, { 'stroke-opacity': 0.6 }));
    const strips = r.strip
      ? [-10, -5, 5, 10].map((x) => line(px(x), py(-7), px(x), py(33), COL.chalk, 1, { 'stroke-opacity': 0.45 }))
      : [];
    redraw(
      g,
      svg('rect', { x: 0, y: 0, width: PW, height: PH, fill: COL.turf }),
      ...(r.endZone ? [svg('rect', { x: 0, y: py(33), width: PW, height: py(GOAL) - py(33), fill: COL.turf2 })] : []),
      ...yards,
      ...strips,
      line(0, py(GOAL), PW, py(GOAL), COL.chalk, 3),
      ...(r.strip ? wash(-r.strip, r.strip, 0, GOAL, COL.bad, 'no pass may cross here') : []),
      ...(r.back ? wash(-14, 14, -r.back, 0, COL.bad, 'too close to throw from') : []),
      ...(r.ceiling ? wash(-14, 14, r.ceiling, GOAL, COL.bad, `no pass beyond ${r.ceiling} yards`) : []),
      ...(r.touchback ? wash(-14, 14, GOAL, 33, COL.steel, r.endZone ? 'end zone: a catch scores; a miss is a touchback' : 'past the goal line: a miss is a touchback') : r.endZone ? wash(-14, 14, GOAL, 33, COL.offense, 'end zone: a catch scores') : []),
      line(0, py(0), PW, py(0), COL.los, 2.5),
      svg('circle', { cx: px(0), cy: py(-1), r: 7, fill: COL.offense, stroke: '#ffffff', 'stroke-width': 1 }),
      label(6, py(0) - 4, 'line of scrimmage', { size: 'note', fill: '#ffffff' }),
      label(6, py(GOAL) - 4, 'goal line', { size: 'note', fill: '#ffffff' }),
      label(PW - 6, 14, String(r.year), { anchor: 'end', bold: true, fill: '#ffffff' }),
    );
    f.readout.textContent = `${r.cost} ${r.note}`;
    seen.add(i);
    t.keep([...seen]);
    if (seen.size >= 4) t.done();
  };
  const yp = pills('Rules of', { options: PASS_RULES.map((r) => String(r.year)), value: i, onInput: (k) => ((i = k), render()) });
  f.controls.append(yp.node);
  render();
  return f.node;
});
