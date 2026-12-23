// Two figures about the rule book.
//
// Scoring (lesson 1): the reader sets the chance that a kick is good and the
// chance that a drive goes on to score, and the chart gives what each choice
// was worth, on average, under every year's scoring values at once. The
// chances are the reader's to set: there are no reliable success rates for
// 1890s kicks, so the figure shows the sum a coach was doing, not a record.
// The goal after a touchdown is taken as good two times in three.
//
// Pass rules (lesson 3): the reader drags the passer and the catcher, and the
// field says whether that throw was legal under a year's rules and, in the
// row below, in every other year: the strip in front of the center it could
// not cross (1906 to 1909), the five yards behind the line the passer had to
// stand back (from 1910), and the twenty-yard ceiling (1910 and 1911). The
// text says what an incomplete pass cost. College rules throughout; the
// NFL's 1933 split is in the 1934 note.

import { svg } from 'didactics/dom';
import { figure, frame, pills, slider } from 'didactics/figure';
import { redraw } from 'didactics/draw';
import { path, tilt, tiltedField, TURF } from 'playboard/tilt';
import { PAPER, sheet } from '../../../../models/diagram-art/src/sheet';
import { words } from '../../../../models/diagram-art/src/type';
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

const SW = 400;
const SH = 268;
const COL0 = 82;
const COLW = (SW - COL0 - 8) / SCORING.length;
const CHART = { top: 60, bottom: 172 };
/** The goal after a touchdown, kicked two times in three, as in the lesson's sum. */
const GOAL_AFTER = 2 / 3;

/** The better choice in each year's rules: the kick, the touchdown, or neither by a twentieth of a point. */
export function best(era: (typeof SCORING)[number], kick: number, td: number): 'kick' | 'go' | 'even' {
  const v = choiceValue(era, kick, td, GOAL_AFTER);
  return Math.abs(v.kick - v.go) < 0.05 ? 'even' : v.kick > v.go ? 'kick' : 'go';
}

const pts = (v: number) => (v < 1 ? v.toFixed(2) : v.toFixed(1));

export const scoringFigure = figure(['flip'], (_ctx, t) => {
  const art = sheet(SW, SH, ...PAPER);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  let kick = 0.5;
  let td = 0.5;
  const plain = { edge: 'none', color: COL.ink } as const;
  const x = (i: number) => COL0 + i * COLW;
  const [gold, blue] = ['#b07c10', COL.offense];
  const render = () => {
    const eras = SCORING.map((era) => ({ era, ...choiceValue(era, kick, td, GOAL_AFTER), won: best(era, kick, td) }));
    const most = Math.max(3, ...eras.flatMap((e) => [e.kick, e.go])) * 1.08;
    const y = (v: number) => CHART.bottom - 18 - (v / most) * (CHART.bottom - 18 - CHART.top);
    const steps = (of: 'kick' | 'go') => eras.map((e, i) => `${i ? 'L' : 'M'}${x(i)},${y(e[of]).toFixed(1)} H${x(i + 1)}`).join(' ');
    const parts: SVGElement[] = [];
    eras.forEach((e, i) => {
      // Each year's column takes the color of the choice worth more under its rules.
      if (e.won !== 'even') parts.push(svg('rect', { x: x(i), y: 24, width: COLW, height: CHART.bottom - 24, fill: e.won === 'kick' ? COL.ball : COL.offense, opacity: e.won === 'kick' ? 0.3 : 0.16 }));
      parts.push(
        svg('line', { x1: x(i), x2: x(i), y1: 24, y2: 256, stroke: COL.grid }),
        words(x(i) + COLW / 2, 18, String(e.era.year), { ...plain, anchor: 'middle' }),
        words(x(i) + COLW / 2, 39, e.won === 'kick' ? 'kick' : e.won === 'go' ? 'go' : 'even', { ...plain, anchor: 'middle', color: e.won === 'kick' ? '#8a5c00' : e.won === 'go' ? blue : COL.soft }),
        ...[e.era.fg, e.era.td, e.era.goal].map((v, r) => words(x(i) + COLW / 2, 214 + r * 19, String(v), { ...plain, anchor: 'middle', color: r ? blue : '#8a5c00' })),
      );
    });
    parts.push(
      words(8, 18, 'Rules of', plain), words(8, 39, 'Best choice', { ...plain, as: 'note' }),
      svg('path', { d: steps('go'), fill: 'none', stroke: blue, 'stroke-width': 3.4, 'stroke-linejoin': 'round' }),
      svg('path', { d: steps('kick'), fill: 'none', stroke: gold, 'stroke-width': 3.4, 'stroke-linejoin': 'round' }),
      svg('line', { x1: COL0, x2: SW - 8, y1: y(0), y2: y(0), stroke: COL.ink }),
    );
    // What each choice is worth in each year: the higher line's value above it, the lower one's below.
    eras.forEach((e, i) => {
      for (const [v, o, color] of [[e.kick, e.go, '#8a5c00'], [e.go, e.kick, blue]] as const) {
        const over = v > o || (v === o && color === blue);
        parts.push(words(x(i) + COLW / 2, over ? y(v) - 6 : Math.min(y(v) + 15, CHART.bottom - 3), pts(v), { ...plain, anchor: 'middle', color }));
      }
    });
    // Each line's name at its left end, kept apart.
    let [ky, gy] = [y(eras[0].kick), y(eras[0].go)];
    if (Math.abs(ky - gy) < 32) { const m = Math.max(CHART.top + 28, Math.min(CHART.bottom - 28, (ky + gy) / 2)); const up = ky <= gy ? -1 : 1; ky = m + up * 16; gy = m - up * 16; }
    for (const [at, name, color] of [[ky, 'Kick now', '#8a5c00'], [gy, 'Go for it', blue]] as const) parts.push(words(8, Math.min(CHART.bottom - 10, at), name, { ...plain, color }), words(8, Math.min(CHART.bottom - 10, at) + 14, 'on average', { ...plain, as: 'note', color }));
    parts.push(words(8, 193, 'Points for a', { ...plain, as: 'note' }), ...['field goal', 'touchdown', 'goal after'].map((n, r) => words(8, 214 + r * 19, n, { ...plain, as: 'note', color: r ? blue : '#8a5c00' })));
    redraw(g, ...parts);
    const [a, b] = [eras[1], eras[5]];
    const sum = (e: typeof a) => `the kick is worth ${pct(kick)} × ${e.era.fg} = ${pts(e.kick)} points and the drive ${pct(td)} × (${e.era.td} + ⅔ × ${e.era.goal}) = ${pts(e.go)}`;
    const say = (e: typeof a) => (e.won === 'even' ? 'a toss-up' : e.won === 'kick' ? 'kick' : 'go for it');
    f.readout.textContent = `In 1884 ${sum(a)}: ${say(a)}. In 1912 ${sum(b)}: ${say(b)}.${a.won === 'kick' && b.won === 'go' ? ' Same odds, opposite answers.' : ''}`;
    if (a.won === 'kick' && b.won === 'go') t.done();
  };
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  const ks = slider('The kick is good', { min: 0.05, max: 1, step: 0.05, value: kick, show: pct, onInput: (v) => ((kick = v), render()), color: COL.ball });
  const ts = slider('The drive reaches the goal line', { min: 0.05, max: 1, step: 0.05, value: td, show: pct, onInput: (v) => ((td = v), render()), color: COL.offense });
  f.controls.append(ks.node, ts.node);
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

/** The goal line is 25 yards past the line of scrimmage, with the end zone (or, before 1912, open ground) behind it. */
const GOAL = 25;
const PW = 400;
const PH = 338;
/** The field stops here; the row of years is below it. */
const FIELD = 274;

export interface Throw { from: [number, number]; to: [number, number] }

/** Where a throw crosses the line of scrimmage, in yards to the right of the center. */
export const crossing = (p: Throw): number => p.from[0] + ((p.to[0] - p.from[0]) * -p.from[1]) / (p.to[1] - p.from[1]);

/** What a year's rules find wrong with a throw, if anything. */
export function foul(r: PassRules, p: Throw): 'strip' | 'back' | 'ceiling' | 'goal' | undefined {
  if (r.back && -p.from[1] < r.back) return 'back';
  if (r.strip && Math.abs(crossing(p)) < r.strip) return 'strip';
  if (r.ceiling && p.to[1] > r.ceiling) return 'ceiling';
  // Before the end zones of 1912 nobody could catch a pass past the goal line.
  if (!r.endZone && p.to[1] > GOAL) return 'goal';
  return undefined;
}

export const passRulesFigure = figure(['explore'], (_ctx, t) => {
  const art = sheet(PW, PH, ...TURF);
  const f = frame({ drawing: art.node, lines: 5 });
  const v = tilt([-15, 15, -9.5, 33], PW, FIELD, { far: 0.72 });
  const [lines, g] = [svg('g'), svg('g')];
  art.svg.append(lines, g);
  let i = 0;
  const pass: Throw = { from: [8, -4], to: [9, 11] };
  const WHY = { strip: 'too near the center', back: 'thrown from too close', ceiling: 'thrown too far', goal: 'past the goal line' } as const;

  const zone = (x0: number, x1: number, y0: number, y1: number, color: string, opacity: number) =>
    svg('polygon', { points: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => v.at(x, y).map((n) => n.toFixed(1)).join(',')).join(' '), fill: color, opacity });

  const render = () => {
    const r = PASS_RULES[i];
    const wrong = foul(r, pass);
    const color = wrong ? '#ff9a8a' : '#b8f0a8';
    const parts: SVGElement[] = [];
    const far = 40;
    if (r.strip) {
      parts.push(zone(-r.strip, r.strip, -0.6, 0.9, COL.bad, 0.85));
      // Fields were chalked lengthwise too, so officials could judge it.
      for (let x = -40; x <= 40; x += 5) parts.push(svg('path', { d: path(v, [[x, -9.5], [x, GOAL]]), stroke: COL.chalk, 'stroke-width': 1, opacity: 0.32 }));
      parts.push(words(v.at(0, 0)[0], v.at(0, 0)[1] - 13, 'may not cross here', { anchor: 'middle', color: '#ffc7bd' }));
    }
    if (r.back) parts.push(zone(-far, far, -r.back, 0, COL.bad, 0.5), words(10, v.at(0, -1.6)[1] + 3, 'too close to throw from', { color: '#ffd6ce' }));
    if (r.ceiling) parts.push(zone(-far, far, r.ceiling, GOAL + 9, COL.bad, 0.5), words(10, v.at(0, r.ceiling)[1] - 5, `no farther than ${r.ceiling} yards`, { color: '#ffd6ce' }));
    const beyond = [r.endZone ? 'a catch scores' : '', r.touchback ? 'a miss is a touchback' : ''].filter(Boolean).join(', ');
    parts.push(words(PW / 2, 17, `${r.endZone ? 'End zone' : 'Past the goal line'}: ${beyond}`, { anchor: 'middle' }));
    // The throw, over its shadow.
    const [a, b] = [pass.from, pass.to];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const arc = Array.from({ length: 21 }, (_, n) => { const k = n / 20; return v.at(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, long * 0.42 * k * (1 - k) * 1.6); });
    const cx = crossing(pass);
    const [px, py] = v.at(...a);
    const [tx, ty] = v.at(...b);
    const [lx, ly] = v.at(cx, 0);
    parts.push(
      svg('path', { d: path(v, [a, b]), stroke: '#101a20', 'stroke-width': 2, 'stroke-dasharray': '3 4', opacity: 0.6 }),
      svg('path', { d: `M${arc.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' L')}`, fill: 'none', stroke: color, 'stroke-width': 3.4, 'stroke-linecap': 'round' }),
      svg('circle', { cx: lx, cy: ly, r: 4, fill: color, stroke: '#101a20', 'stroke-width': 1.2 }),
      // The center on the ball, the passer and the catcher.
      svg('circle', { cx: v.at(0, -1)[0], cy: v.at(0, -1)[1], r: 8.5, fill: COL.offense, stroke: '#ffffff', 'stroke-width': 1 }), words(v.at(0, -1)[0], v.at(0, -1)[1] + 4, 'C', { anchor: 'middle', edge: 'none', color: '#ffffff' }),
      words(8, v.at(0, 0)[1] - 6, 'line of scrimmage', { as: 'note' }),
      ...[[px, py, 'passer'], [tx, ty, 'catcher']].flatMap(([x, y, name]) => [
        svg('circle', { cx: x as number, cy: y as number, r: 14, fill: '#ffffff', opacity: 0.2 }),
        svg('circle', { cx: x as number, cy: y as number, r: 9, fill: COL.offense, stroke: name === 'passer' ? COL.ball : '#ffffff', 'stroke-width': 2.4 }),
        words(Math.max(34, Math.min(PW - 34, x as number)), (y as number) + ((y as number) > FIELD - 30 ? -16 : 25), name as string, { anchor: 'middle' }),
      ]),
      // The same throw under every year's rules.
      svg('rect', { x: 0, y: FIELD, width: PW, height: PH - FIELD, fill: '#1b2230' }),
      words(10, FIELD + 18, `This throw under ${r.year} rules: ${wrong ? `illegal, ${WHY[wrong]}` : 'legal'}`, { edge: 'none', color }),
      words(10, FIELD + 45, 'Every year', { as: 'note', edge: 'none' }),
    );
    PASS_RULES.forEach((q, n) => {
      const x = 108 + n * 53;
      const ok = !foul(q, pass);
      if (n === i) parts.push(svg('rect', { x: x - 24, y: FIELD + 24, width: 48, height: 37, rx: 7, fill: '#ffffff', opacity: 0.16 }));
      parts.push(words(x, FIELD + 38, String(q.year), { anchor: 'middle', edge: 'none', as: 'note' }),
        svg('path', { d: ok ? `M${x - 5},${FIELD + 50} l4,4 l7,-9` : `M${x - 4},${FIELD + 45} l8,8 m0,-8 l-8,8`, fill: 'none', stroke: ok ? '#b8f0a8' : '#ff9a8a', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
    });
    redraw(lines, tiltedField(v, COL, { goal: GOAL, endZone: r.endZone }));
    redraw(g, ...parts);
    for (const [h, name, p] of [[passerGrip, 'Passer', a], [catcherGrip, 'Catcher', b]] as const) {
      const [x, y] = v.at(...p);
      h.setAttribute('cx', String(x));
      h.setAttribute('cy', String(y));
      h.setAttribute('aria-label', `${name}: ${Math.abs(p[1])} yards ${p[1] < 0 ? 'behind' : 'past'} the line, ${Math.abs(p[0])} yards ${p[0] < 0 ? 'left' : 'right'} of center`);
    }
    f.readout.textContent = `${r.year}. ${r.note} ${r.cost}`;
    if (foul(PASS_RULES[0], pass) && !foul(PASS_RULES[3], pass)) t.done();
  };

  const move = (who: 'from' | 'to', x: number, y: number) => {
    const side = Math.round(Math.max(-13, Math.min(13, x)));
    pass[who] = [side, Math.round(who === 'from' ? Math.max(-7, Math.min(-1, y)) : Math.max(2, Math.min(31, y)))];
    render();
  };
  const grip = (who: 'from' | 'to') => {
    const h = svg('circle', { r: 26, fill: 'transparent', tabindex: 0, role: 'button' });
    h.style.cssText = 'cursor:grab;touch-action:none;outline-offset:-10px';
    let held = false;
    h.addEventListener('pointerdown', (e) => { held = true; h.setPointerCapture?.(e.pointerId); });
    h.addEventListener('pointermove', (e) => {
      const m = held ? art.svg.getScreenCTM?.() : null;
      if (!m) return;
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      move(who, ...v.from(p.x, p.y));
    });
    for (const end of ['pointerup', 'pointercancel']) h.addEventListener(end, () => { held = false; });
    h.addEventListener('keydown', (e) => {
      const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!by) return;
      e.preventDefault();
      move(who, pass[who][0] + by[0], pass[who][1] + by[1]);
    });
    return h;
  };
  const [passerGrip, catcherGrip] = [grip('from'), grip('to')];
  art.svg.append(catcherGrip, passerGrip);
  const yp = pills('Rules of', { options: PASS_RULES.map((r) => String(r.year)), value: i, onInput: (k) => ((i = k), render()) });
  f.controls.append(yp.node);
  render();
  return f.node;
});
