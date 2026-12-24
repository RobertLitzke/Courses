// Lesson 7, The winter fat budget: a little brown bat's fat over a winter of
// torpor and wakings, with the white-nose fungus waking it more and more often
// (what spends the fat is read off the line, then a time lapse), and a still of a bat awake against one in
// torpor. The spread of white-nose and the cost of a waking are live charts in
// the lesson's JSON.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, type FigureFactory, guessFirst, player, slider, toggles } from './kit';
import { LOOK } from './look';
import { chart, key } from './parts';

const W = 400;

/**
 * A little brown bat's winter, after Thomas, Dorais and Bergeron (1990):
 * about 2 g (2,000 mg) of fat at the start; about 1.6 mg a day in torpor in a
 * cave near 5 °C; about 108 mg for each waking. Winter runs `days` days from
 * 15 October. With white-nose the bat wakes, at worst, every 3.5 days
 * (Reeder et al. 2012 found every 3 to 4).
 */
export const BUDGET = { fat: 2000, torpor: 1.6, arousal: 108, days: 190, worst: 3.5 } as const;

/**
 * Milligrams of fat a torpid bat burns a day in a cave at `temp` °C. Above
 * about 2 °C a cold body's chemistry runs slower the colder it is (the cost
 * falls by about 2.5 times for each 10 °C cooler); below 2 °C the bat must burn
 * fuel to keep its tissues from freezing, and the colder the dearer.
 */
export function torporCost(temp: number): number {
  const at = (T: number) => BUDGET.torpor * Math.pow(2.5, (T - 5) / 10);
  return temp >= 2 ? at(temp) : at(2) + 0.6 * (2 - temp);
}

/**
 * How fast the white-nose fungus spreads over a torpid bat, as a share of the
 * skin it can still take a day, at cave temperature `temp` °C. Pseudogymnoascus
 * destructans grows from about 3 °C, fastest near 14 °C, and not above about
 * 20 °C (Verant et al. 2012). The shape is a model; the peak rate is set so a
 * bat in a 7 °C cave runs out of fat in February.
 */
export function fungusRate(temp: number): number {
  if (temp <= 3 || temp >= 20) return 0;
  return 0.15 * (temp <= 14 ? (temp - 3) / 11 : (20 - temp) / 6);
}

export interface WinterDay {
  day: number;
  /** Fat left, in milligrams, at the end of the day. */
  fat: number;
  /** Whether the bat woke that day. */
  woke: boolean;
  /** Days between wakings, as things stand that day. */
  interval: number;
}

export interface Winter {
  days: WinterDay[];
  /** The day the fat ran out, or null if it lasted. */
  diedOn: number | null;
  wakings: number;
  /** The share of the fat burned that went on wakings. */
  wakingShare: number;
}

/**
 * One winter, day by day, for a bat in a cave at `temp` °C that wakes every
 * `interval` days when healthy. With `wns`, the fungus covers more of the bat
 * each day (logistic growth from 1% at `fungusRate`), and the time between
 * wakings shrinks from `interval` toward BUDGET.worst as it does.
 */
export function winter(temp: number, interval: number, wns: boolean): Winter {
  let fat: number = BUDGET.fat;
  let cover = 0.01;
  let clock = 0;
  let wakings = 0;
  let onWaking = 0;
  const days: WinterDay[] = [{ day: 0, fat, woke: false, interval }];
  let diedOn: number | null = null;
  for (let d = 1; d <= BUDGET.days; d++) {
    if (wns) cover += fungusRate(temp) * cover * (1 - cover);
    const now = wns ? interval / (1 + (interval / BUDGET.worst - 1) * cover) : interval;
    clock += 1 / now;
    fat -= torporCost(temp);
    let woke = false;
    if (clock >= 1) {
      clock -= 1;
      fat -= BUDGET.arousal;
      onWaking += BUDGET.arousal;
      wakings++;
      woke = true;
    }
    if (fat <= 0) {
      days.push({ day: d, fat: 0, woke, interval: now });
      diedOn = d;
      break;
    }
    days.push({ day: d, fat, woke, interval: now });
  }
  const burned = BUDGET.fat - days[days.length - 1].fat;
  return { days, diedOn, wakings, wakingShare: burned > 0 ? Math.min(1, onWaking / burned) : 0 };
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** The date `day` days after 15 October: "14 February". */
export function dateOf(day: number): string {
  const d = new Date(Date.UTC(2025, 9, 15) + Math.round(day) * 86400000);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

/** The first of each month from November to April, in days after 15 October. */
const MONTH_STARTS: readonly (readonly [number, string])[] = [[17, 'Nov'], [47, 'Dec'], [78, 'Jan'], [109, 'Feb'], [137, 'Mar'], [168, 'Apr']];

// What the reader should be able to judge: the fat goes in steps, one for each
// waking, and hardly at all in the long torpor between them. So a fungus that
// only wakes the bat more often is enough to starve it before spring. The line
// is drawn in two colors, slopes and steps, and the answer is read off it.
export const fatFigure = figure(['starve'], (ctx, t) => {
  const f = LOOK.frame(W, 306, 4);
  const g = svg('g');
  f.svg.append(g);
  let temp = 7;
  const interval = 14;
  let wns = false;
  let now: number = BUDGET.days;
  const [cold, heat, cost] = [LOOK.deep(COL.cold), LOOK.deep(COL.heat), LOOK.deep(COL.cost)];
  const ax = chart({
    x: 46, y: 106, w: 342, h: 124,
    across: { from: 0, to: BUDGET.days, marks: MONTH_STARTS },
    up: { from: 0, to: 2, marks: [[0, '0 g'], [1, '1 g'], [2, '2 g']], name: 'fat left' },
  });
  // Body temperature: a strip over the chart, near the cave's temperature, with a spike for each waking.
  const T = (c: number) => 80 - (c / 40) * 50;
  const paint = () => {
    const run = winter(temp, interval, wns);
    const healthy = wns ? winter(temp, interval, false) : null;
    const shown = run.days.filter((d) => d.day <= now);
    const last = shown[shown.length - 1];
    const pts = shown.map((d) => [d.day, d.fat / 1000] as const);
    const woken = shown.filter((d) => d.woke);
    const dead = run.diedOn !== null && now >= run.diedOn;
    const stop = Math.min(now, run.diedOn ?? now);
    let [slope, steps] = ['', ''];
    shown.slice(1).forEach((d, i) => {
      const [from, x0, x1] = [shown[i].fat, ax.X(shown[i].day).toFixed(1), ax.X(d.day).toFixed(1)];
      const low = d.woke ? Math.max(0, from - torporCost(temp)) : d.fat;
      slope += `M${x0},${ax.Y(from / 1000).toFixed(1)} L${x1},${ax.Y(low / 1000).toFixed(1)}`;
      if (d.woke) steps += `M${x1},${ax.Y(low / 1000).toFixed(1)} V${ax.Y(d.fat / 1000).toFixed(1)}`;
    });
    // Where the fat burned so far went, waking against torpor.
    const burned = BUDGET.fat - last.fat;
    const onWaking = burned > 0 ? Math.min(1, (woken.length * BUDGET.arousal) / burned) : 0;
    const spring = healthy ? healthy.days[healthy.days.length - 1].fat / 1000 : 0;
    redraw(g,
      LOOK.ink(46, 22, 'body temperature'),
      LOOK.soft(40, T(37) + 4, '37 °C', { anchor: 'end', color: heat }),
      LOOK.soft(40, T(temp) + 4, `${temp} °C`, { anchor: 'end', color: cold }),
      svg('path', { d: `M46,${T(37)} H388`, stroke: heat, 'stroke-width': 0.8, opacity: 0.35 }),
      svg('path', { d: woken.map((d) => `M${ax.X(d.day).toFixed(1)},${T(temp)} V${T(37)}`).join('') || 'M0,0', stroke: COL.heat, 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
      svg('path', { d: `M46,${T(temp)} H${ax.X(stop).toFixed(1)}`, stroke: COL.cold, 'stroke-width': 3, 'stroke-linecap': 'round' }),
      ...ax.ground,
      ax.between(pts, [[0, 0], [last.day, 0]], COL.fat, 0.42),
      healthy ? ax.curve(healthy.days.map((d) => [d.day, d.fat / 1000] as const), LOOK.color.soft, 1.6, '5 4') : null,
      healthy ? LOOK.soft(388, ax.Y(spring) - 30, 'healthy', { anchor: 'end' }) : null,
      // The fat as it goes: a gentle slope through torpor, a step at each waking.
      svg('path', { d: slope, fill: 'none', stroke: cold, 'stroke-width': 2.8, 'stroke-linecap': 'round' }),
      svg('path', { d: steps || 'M0,0', fill: 'none', stroke: COL.cost, 'stroke-width': 3.6, 'stroke-linecap': 'round' }),
      svg('path', { d: `M${ax.X(last.day)},${T(temp) + 6} V${ax.Y(0)}`, stroke: LOOK.color.ink, 'stroke-width': 1.3, opacity: 0.6 }),
      dead ? svg('path', { d: `M${ax.X(run.diedOn!) - 6},${ax.Y(0) - 6} l12,12 m0,-12 l-12,12`, stroke: cost, 'stroke-width': 3, 'stroke-linecap': 'round' }) : null,
      dead ? LOOK.ink(ax.X(run.diedOn!) + (ax.X(run.diedOn!) < 245 ? 8 : -8), ax.Y(2) + 13, `out of fat, ${dateOf(run.diedOn!)}`, { color: cost, edge: LOOK.paper[0], anchor: ax.X(run.diedOn!) < 245 ? 'start' : 'end' }) : null,
      ...key(46, 272, [{ text: 'in torpor', color: cold }, { text: 'a waking', color: COL.cost }, ...(wns ? [{ text: 'without the fungus', color: LOOK.color.soft, as: 'dash' as const }] : [])]),
      ...(open() && burned > 0 ? [
        LOOK.soft(40, 296, 'fat', { anchor: 'end' }),
        svg('rect', { x: 46, y: 283, width: 342 * (1 - onWaking), height: 17, fill: COL.cold, opacity: 0.55 }),
        svg('rect', { x: 46 + 342 * (1 - onWaking), y: 283, width: 342 * onWaking, height: 17, fill: COL.cost }),
        onWaking > 0.4 ? LOOK.cream(382, 296, `burned on wakings, ${Math.round(onWaking * 100)}%`, { anchor: 'end', edge: 'none' }) : null,
      ] : []),
    );
    if (!open()) return;
    f.readout.textContent = dead
      ? `${dateOf(run.diedOn!)}: the fat is gone after ${run.wakings} wakings, the last ones every ${last.interval.toFixed(1)} days. The bat flies out to look for insects that are not there.`
      : now >= BUDGET.days
        ? `Spring (${dateOf(now)}): ${(last.fat / 1000).toFixed(1)} g of fat left after ${run.wakings} wakings. ${wns ? 'In a cave this cold the fungus barely grows, and the bat comes through.' : temp >= 11 || temp < 1 ? `Torpor cost ${torporCost(temp).toFixed(1)} mg a day in this cave.` : 'Now tap White-nose: it adds nothing but wakings.'}`
        : `${dateOf(now)}: ${(last.fat / 1000).toFixed(2)} g left after ${shown.filter((d) => d.woke).length} wakings. ${wns ? `The fungus now wakes the bat every ${last.interval.toFixed(1)} days.` : `It wakes about every ${interval} days.`}`;
    if (wns && dead) t.done();
  };
  const ts = slider('Cave temperature', 0, 14, 1, temp, (v) => `${v} °C`, (v) => { temp = v; paint(); }, 'cold');
  const ds = slider('Date', 0, BUDGET.days, 1, now, (v) => dateOf(v), (v) => { now = v; paint(); }, 'fat');
  const play = player(ds, ctx, { seconds: 14 });
  const sick = toggles(['White-nose'], [false], (on) => {
    wns = on[0];
    // The sick winter is played from October, against the healthy one.
    play.pause();
    ds.set(wns ? 0 : BUDGET.days);
    if (wns) play.play();
  });
  f.controls.append(sick.node, play.node, ds.node, ts.node);
  const open = guessFirst(t, f, {
    ask: 'A healthy bat’s winter: months of torpor, broken by a few hours awake every two weeks. Follow the fat down from October to April. Which used up more of it?',
    version: 2,
    options: ['The long torpor', 'The short wakings', 'About half each'],
    answer: 1,
    why: [
      'The torpor lasts for months, but the line hardly falls along it.',
      'Most of the drop is in the steps, and each step is one waking.',
      'Set the slopes beside the steps: added up, the steps take about four times as much.',
    ],
    sliders: [ts, ds],
    buttons: sick.buttons,
    hidden: [sick.node, play.node],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Awake and in torpor (still) ---------------------------------------------------------------------

/** A little brown bat awake at rest and in torpor in a 5 °C cave: round numbers for the still. */
export const STATES = [
  { name: 'Awake, at rest', body: 37, beats: 300, energy: 100 },
  { name: 'In torpor, cave at 5 °C', body: 6, beats: 15, energy: 2 },
] as const;

/** A bat hanging by its feet, wings folded, `k` times 40 high; its feet are at (x, y). */
const hanging = (x: number, y: number, k: number, fill: string): SVGElement => svg('g', { transform: `translate(${x} ${y}) scale(${k})` },
  svg('path', { d: 'M-3,0 L-2.4,7 M3,0 L2.4,7', stroke: COL.bat, 'stroke-width': 1.6, 'stroke-linecap': 'round' }),
  svg('path', { d: 'M0,4 C9,6 12,17 8,28 C6,33 3,34 0,34 C-3,34 -6,33 -8,28 C-12,17 -9,6 0,4 Z', fill }),
  svg('path', { d: 'M-1,7 C-8,12 -9,22 -6,30 M1,7 C8,12 9,22 6,30', fill: 'none', stroke: '#cdbfe0', 'stroke-width': 1, opacity: 0.8 }),
  svg('path', { d: 'M-5,30 L-7,41 L-1.5,37 Q0,39 1.5,37 L7,41 L5,30 Q0,26 -5,30 Z', fill: COL.bat }));

/**
 * What the reader should be able to work out: how much a bat saves by letting
 * its body cool. Three readings of the same animal, awake above and torpid
 * below, each pair on one scale.
 */
export const torporStill = () => {
  const s = LOOK.still(W, 298);
  STATES.forEach((st, i) => {
    const y0 = 8 + i * 146;
    const warm = i === 0;
    const color = warm ? COL.heat : COL.cold;
    const deep = LOOK.deep(color);
    if (i) s.svg.append(svg('path', { d: `M12,${y0 - 3} H388`, stroke: LOOK.color.soft, 'stroke-width': 0.8, opacity: 0.5 }));
    // The bat on its perch, and a thermometer, 0 to 40 °C.
    const [tx, top, h] = [74, y0 + 34, 84];
    const mercury = (st.body / 40) * h;
    // Ten seconds of heartbeats.
    const [hx, hw] = [124, 158];
    const beats = Math.round((st.beats / 60) * 10);
    const base = top + 38;
    let pulse = `M${hx},${base}`;
    for (let k = 0; k < beats; k++) {
      const x = hx + ((k + 0.5) / beats) * hw;
      const w = warm ? 1.2 : 3;
      pulse += ` H${(x - w).toFixed(2)} L${x.toFixed(2)},${base - 30} L${(x + w).toFixed(2)},${base}`;
    }
    pulse += ` H${hx + hw}`;
    // Energy used, against the awake bat at rest.
    const [ex, ew] = [302, 86];
    s.svg.append(
      LOOK.ink(12, y0 + 18, st.name, { as: 'title', color: deep }),
      svg('path', { d: `M14,${top} h40`, stroke: COL.rock, 'stroke-width': 5, 'stroke-linecap': 'round' }),
      hanging(34, top + 1, 1.7, warm ? '#8d6f94' : '#7d8fb4'),
      svg('rect', { x: tx - 6, y: top, width: 12, height: h, rx: 6, fill: '#ffffff', 'fill-opacity': 0.6, stroke: LOOK.color.soft, 'stroke-width': 1.3 }),
      svg('rect', { x: tx - 4, y: top + h - mercury + (warm ? 2 : -2), width: 8, height: mercury, rx: 4, fill: color }),
      LOOK.ink(tx + 11, top + h - mercury + 5, `${st.body} °C`, { color: deep }),
      svg('path', { d: pulse, fill: 'none', stroke: COL.blood, 'stroke-width': warm ? 1.2 : 2, 'stroke-linejoin': 'round' }),
      LOOK.ink(hx, base + 22, `heart: about ${st.beats}`), LOOK.ink(hx, base + 37, 'beats a minute'), LOOK.soft(hx, base + 52, '(ten seconds shown)'),
      svg('rect', { x: ex, y: base - 24, width: ew, height: 24, fill: '#ffffff', 'fill-opacity': 0.5, stroke: LOOK.color.soft, 'stroke-width': 0.8 }),
      svg('rect', { x: ex, y: base - 24, width: Math.max(1.8, (st.energy / 100) * ew), height: 24, fill: COL.cost }),
      LOOK.ink(ex, base + 22, 'energy use:'), LOOK.ink(ex, base + 37, warm ? '100' : 'about 2'),
      LOOK.soft(ex, base + 52, warm ? '' : 'awake = 100'),
    );
  });
  return { node: s.node };
};

export const FIGS: Record<string, FigureFactory> = {
  'fat-budget': fatFigure,
  'torpor-still': torporStill,
};
