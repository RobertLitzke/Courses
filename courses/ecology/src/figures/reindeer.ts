// Lesson 3, The reindeer of St Matthew Island: a herd living on a slow food
// stock, and what a delay does to growth.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { stage } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { H, HEAD, paintIsland, W, type Scene } from './island-art';
import { axes, big, COL, figure, frame, pills, player, slider } from './kit';
import { chart, deep, rule } from './chart';
import { LIT, LOOK, ridge } from './look';


/** Klein's counts of the herd. */
export const KLEIN: readonly (readonly [number, number])[] = [[1944, 29], [1957, 1350], [1963, 6000], [1966, 42]];

/**
 * A model of the island, from 1944 to 1970, in steps of a hundredth of a
 * year. Lichen is a share of the island's full cover and grows back toward
 * full in about `regrow` years. Each reindeer eats a ration when it can find
 * one; the herd's condition follows its food a year behind, so it breeds well
 * on stored fat after the food has gone, and starves late. A hard winter in
 * 1963-64 buries three-quarters of the lichen under ice and snow.
 * Returns the herd and lichen at the start of each year, or `per` times a year.
 */
export function island(regrow: number, hardWinter: boolean, per = 1): { year: number; herd: number; lichen: number }[] {
  const RATION = 5e-5;
  const ENOUGH = 2e-5;
  const BREED = 0.28;
  const STARVE = 12;
  const LAG = 1;
  const WELL = 0.85;
  let lichen = 1;
  let herd = 29;
  let condition = 1;
  const dt = 0.01;
  const out: { year: number; herd: number; lichen: number }[] = [];
  for (let i = 0; i <= 2600; i++) {
    const t = 1944 + i * dt;
    if (i % (100 / per) === 0) out.push({ year: Math.round(t * per) / per, herd, lichen });
    const buried = hardWinter && t >= 1963.8 && t < 1964.4 ? 0.25 : 1;
    const fed = Math.min(1, (buried * lichen) / Math.max(herd, 1) / ENOUGH);
    condition += ((fed - condition) / LAG) * dt;
    lichen = Math.min(1, Math.max(0, lichen + ((1 - lichen) / regrow - RATION * herd * fed) * dt));
    const growth = BREED * Math.max(0, (condition - WELL) / (1 - WELL)) - STARVE * Math.max(0, WELL - condition);
    herd = Math.max(0, herd + herd * growth * dt);
  }
  return out;
}

/**
 * A marquee and a playground. What the reader should be able to work out: a
 * herd crashes when its food refills more slowly than the herd can empty it,
 * and the same herd on quick-growing food does not. So the scene shows both
 * stocks at once (animals to count, ground still under lichen) and the chart
 * at the viewer's feet keeps the run, beside Klein's four counts.
 */
export const islandFigure = figure(['fast'], (ctx, t) => {
  let regrow = 40;
  let hard = true;
  let year = 1944;
  const PER = 10;
  const real = island(40, true, PER);
  let runs = real;
  const scene: Scene = { year, herd: 29, peak: 29, lichen: 1, snow: 0 };
  const art = stage(W, H, (c) => paintIsland(c, art, scene), 0.5);
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  art.svg.append(g);
  const TOP = 12000;
  const ax = axes({ x: 50, y: 252, w: 296, h: 72, xmin: 1944, xmax: 1970, ymin: 0, ymax: TOP });

  const paint = () => {
    const shown = runs.slice(0, Math.round((year - 1944) * PER) + 1);
    const now = shown[shown.length - 1];
    const peak = shown.reduce((m, r) => (r.herd > m.herd ? r : m), shown[0]);
    // The ice comes in the autumn of 1963 and goes in the spring.
    const snow = hard ? Math.max(0, Math.min(1, (year - 1963.6) / 0.2, (1964.6 - year) / 0.2)) : 0;
    Object.assign(scene, { year, herd: now.herd, peak: peak.herd, lichen: now.lichen, snow });
    art.paint();
    const changed = regrow !== 40 || !hard;
    const dark = { edge: 'none', color: COL.ink };
    const { cream, pale } = LOOK;
    redraw(g,
      words(12, 34, big(now.herd), { as: 'figure', ...dark }),
      words(13, 51, `reindeer in ${Math.floor(year)}`, dark),
      words(W - 12, 34, `${Math.round(now.lichen * 100)}%`, { as: 'figure', anchor: 'end', ...dark }),
      words(W - 12, 51, 'of the lichen left', { anchor: 'end', ...dark }),
      ...[6000, TOP].flatMap((v) => [line(50, ax.Y(v), 346, ax.Y(v), LIT.pale, 1, { opacity: 0.2 }), pale(45, ax.Y(v) + 4, big(v), { anchor: 'end' })]),
      line(50, ax.Y(0), 346, ax.Y(0), LIT.pale, 1.2),
      ...[1944, 1950, 1957, 1963, 1970].map((y) => pale(ax.X(y), 340, String(y), { anchor: 'middle' })),
      ...(hard ? [line(ax.X(1964), ax.Y(TOP), ax.X(1964), ax.Y(0), LIT.water, 1.2, { 'stroke-dasharray': '2 3' }), pale(ax.X(1964), 247, 'hard winter', { anchor: 'middle', color: LIT.water })] : []),
      ...(changed ? [ax.path(real.map((r) => [r.year, r.herd] as const), LIT.prey, 1.2, { 'stroke-dasharray': '3 3', opacity: 0.75 })] : []),
      ax.path(shown.map((r) => [r.year, r.lichen * TOP] as const), LIT.lichen, 2, { 'stroke-dasharray': '6 3' }),
      ...ridge(ax, shown.map((r) => [r.year, r.herd] as const), LIT.prey),
      ...ax.dots(KLEIN, LIT.data, 3.4),
      ...['lichen', '100%'].map((w, i) => pale(352, ax.Y(TOP) + 4 + i * 14, w, { color: LIT.lichen })),
      pale(352, ax.Y(0) - 1, '0%', { color: LIT.lichen }),
      pale(ax.X(1957) - 8, ax.Y(1350) - 3, 'Klein’s counts', { anchor: 'end', color: LIT.data }),
      cream(56, ax.Y(1350) - 3, 'herd', { color: LIT.prey }),
    );
    say(now, peak, Math.min(...shown.filter((r) => r.year >= peak.year).map((r) => r.herd)));
    if (year >= 1970 && regrow <= 6 && now.herd > 1000) t.done();
  };
  const say = (now: { herd: number; lichen: number }, peak: { year: number; herd: number }, low: number) => {
    const y = Math.floor(year);
    const falling = now.lichen < (runs[Math.round((year - 1944) * PER) - 5]?.lichen ?? 2) - 0.002;
    const crashed = peak.herd > 2000 && low < peak.herd / 3;
    f.readout.textContent = year <= 1944
      ? `August 1944: 29 reindeer on untouched lichen. One animal drawn stands for ${HEAD}. Press Play, or drag the year.`
      : crashed
        ? `${y}: the herd peaked at ${big(peak.herd)} in ${Math.floor(peak.year)}, stripped the lichen and fell to ${big(low)}. White bones mark the dead.${regrow > 6 && y >= 1970 ? ' Make the lichen grow back faster.' : ''}`
        : year >= 1970
          ? `${y}: lichen that grows back in ${regrow} years feeds ${big(now.herd)} reindeer. ${peak.herd > now.herd * 1.1 ? `The herd overshot to ${big(peak.herd)}, fell back and levels off` : 'The herd wobbles and levels off'}: no crash.`
          : now.lichen < 0.3
            ? `${y}: ${big(now.herd)} reindeer eat ${falling ? 'more than grows back' : 'no more than grows back'}. ${Math.round(now.lichen * 100)}% of the lichen is left.`
            : `${y}: food for every animal, so the herd grows by more than a quarter a year, living on ${now.lichen > 0.8 ? 'old lichen' : 'lichen it is using up'}.`;
  };
  const years = slider('Year', 1944, 1970, 0.1, 1944, (v) => `${Math.floor(v)}`, (v) => { year = v; paint(); }, 'prey');
  const play = player(years, ctx, { seconds: 13 });
  const rerun = () => { runs = island(regrow, hard, PER); paint(); };
  const back = slider('Lichen grows back in', 3, 60, 1, regrow, (v) => `${v} years`, (v) => { regrow = v; rerun(); }, 'lichen');
  const winter = pills('Winter 1963–64', { options: ['Hard', 'Ordinary'], value: 0, onInput: (i) => { hard = i === 0; rerun(); }, color: LIT.water });
  f.controls.append(play.node, years.node, back.node, winter.node);
  paint();
  return f.node;
});

// ---- A brake that acts late --------------------------------------------------------------

/** The logistic brake acting on the population `lag` years ago: growth 1 a year when uncrowded, ceiling 100. */
export function delayed(lag: number, years = 30): number[] {
  const dt = 0.01;
  const back = Math.round(lag / dt);
  const n: number[] = [5];
  for (let i = 1; i <= years / dt; i++) {
    const then = n[Math.max(0, i - 1 - back)];
    const now = n[i - 1];
    n.push(Math.max(0.01, now + now * (1 - then / 100) * dt));
  }
  return n.filter((_, i) => i % 10 === 0);
}

/**
 * What the reader should be able to work out: a population goes on growing for
 * as long as the brake lags after it has crossed its ceiling, so the peak
 * comes one lag late and the longer the lag the higher it is. The bracket is
 * that lag, from the crossing to the peak.
 */
export const delayFigure = figure(['overshoot'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  let lag = 0;
  const ax = chart({ x: 38, y: 44, w: 348, h: 174, across: { from: 0, to: 30, marks: [0, 10, 20, 30], name: 'years' }, up: { from: 0, to: 500, marks: [0, 100, 200, 300, 400, 500], name: 'Population (ceiling = 100)' } });
  const paint = () => {
    const run = delayed(lag);
    const peak = Math.max(...run);
    const low = Math.min(...run.slice(run.indexOf(peak)));
    const pts = run.map((v, i) => [i / 10, v] as const);
    const cross = run.findIndex((v) => v >= 100) / 10;
    // The first peak: later ones differ from it by a hair.
    const crest = run.findIndex((v, i) => i > cross * 10 && run[i + 1] < v) / 10;
    const height = run[Math.round(crest * 10)] ?? 100;
    const over = lag > 0 && peak > 103;
    redraw(g,
      ...ax.ground,
      ...ax.ridge(pts, COL.model, { fill: 0.4 }),
      ax.between(pts.map(([x, v]) => [x, Math.max(100, v)] as const), [[0, 100], [30, 100]], COL.heat, 0.3),
      ax.level(100, COL.deaths, '5 3'),
      soft(383, ax.Y(100) - 6, 'ceiling', { anchor: 'end', color: deep(COL.deaths), edge: LOOK.paper[0] }),
      ...(over ? [
        rule(ax.X(cross), ax.Y(height) - 9, ax.X(cross), ax.Y(100), LOOK.color.ink, 1.2, '3 3'),
        rule(ax.X(crest), ax.Y(height) - 9, ax.X(crest), ax.Y(height), LOOK.color.ink, 1.2, '3 3'),
        rule(ax.X(cross), ax.Y(height) - 9, ax.X(crest), ax.Y(height) - 9, LOOK.color.ink, 2.4),
        ink(ax.X(crest) + 8, ax.Y(height) - 5, `${lag.toFixed(1)} years late, to ${Math.round(peak)}`, { edge: LOOK.paper[0] }),
      ] : []),
    );
    f.readout.textContent = lag === 0
      ? 'The brake acts on today’s numbers: the population slows smoothly into its ceiling and stops.'
      : peak < 105
        ? `A brake ${lag} years late hardly matters when the population is slow to grow.`
        : peak > 200
          ? `With the brake ${lag} years late, the population shoots to ${Math.round(peak)}, nearly ${Math.round(peak / 100)} times the ceiling, then crashes to ${Math.round(low) || 'almost nothing'}. A boom and bust from one delay.`
          : `With the brake ${lag} years late, the population overshoots to ${Math.round(peak)} and swings back below the ceiling before settling.`;
    if (peak > 120) t.done();
  };
  const s = slider('The brake acts on numbers from', 0, 2.5, 0.1, 0, (v) => (v ? `${v.toFixed(1)} years ago` : 'now'), (v) => { lag = Math.round(v * 10) / 10; paint(); }, 'model');
  f.controls.append(s.node);
  paint();
  return f.node;
});
