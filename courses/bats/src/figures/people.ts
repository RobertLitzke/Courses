// Branch P1, Bats and people: the Congress Avenue Bridge colony's nightly
// catch through the season (a live figure with a time lapse), and how a
// one-way door shuts bats out of a house, and when (a still). The bat bomb's
// timeline and the "I found a bat" key are live charts in the lesson's JSON.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, count, figure, type FigureFactory, guessFirst, player, slider } from './kit';
import { LOOK } from './look';
import { chart, key, para } from './parts';

const W = 400;

/** Days from 1 March to 30 November. */
export const SEASON_DAYS = 274;

/**
 * The bridge colony through the season, month by month from March to
 * November (values at mid month): the share of the spring's mothers present,
 * flying young per mother, and grams of insects a mother and a young bat eat
 * a night. Mexican free-tailed bats weigh about 12 g; a mother nursing in
 * July eats some 70% of her weight a night (Kunz et al. 1995). Rounded
 * figures for a model, not counts.
 */
export const BRIDGE = {
  mothers: [0.4, 0.85, 1, 1, 1, 0.97, 0.9, 0.6, 0.1],
  young: [0, 0, 0, 0, 0.35, 0.85, 0.8, 0.5, 0.08],
  motherGrams: [4, 5, 6, 7.5, 8.4, 6.5, 6, 5, 4],
  youngGrams: 6,
} as const;

/** A monthly table read at `day` days after 1 March, straight lines between mid months. */
function at(table: readonly number[], day: number): number {
  const x = (day - 15) / 30.5;
  if (x <= 0) return table[0] * Math.max(0, Math.min(1, (day + 10) / 25));
  if (x >= table.length - 1) return table[table.length - 1];
  const i = Math.floor(x);
  return table[i] + (table[i + 1] - table[i]) * (x - i);
}

/** Bats under the bridge and kilograms of insects they eat on night `day`, for a colony of `mothers` in spring. */
export function bridgeNight(mothers: number, day: number): { bats: number; young: number; kg: number } {
  const m = mothers * at(BRIDGE.mothers, day);
  const y = mothers * at(BRIDGE.young, day);
  const kg = (m * at(BRIDGE.motherGrams, day) + y * BRIDGE.youngGrams) / 1000;
  return { bats: m + y, young: y, kg };
}

/** The night of the season with the biggest catch. */
export function peakNight(mothers: number): number {
  let best = 0;
  for (let d = 0; d <= SEASON_DAYS; d++) if (bridgeNight(mothers, d).kg > bridgeNight(mothers, best).kg) best = d;
  return best;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "14 August" for `day` days after 1 March. */
export function seasonDate(day: number): string {
  const d = new Date(Date.UTC(2025, 2, 1) + Math.round(day) * 86400000);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

const phase = (day: number) =>
  day < 60 ? 'Pregnant mothers are arriving from Mexico.'
    : day < 105 ? 'The mothers are heavily pregnant.'
      : day < 135 ? 'Pups are born and nursed in the crevices; nursing mothers eat the most each.'
        : day < 200 ? 'The young are flying and hunting too.'
          : day < 245 ? 'The colony is leaving for Mexico.'
            : 'Nearly all have gone south.';

// What the reader should be able to work out: the catch peaks in August, after
// the nursing mothers' hungriest weeks, because by then the young hunt too:
// more mouths, not bigger appetites.
export const bridgeFigure = figure(['peak'], (ctx, t) => {
  const f = LOOK.frame(W, 266, 4);
  const g = svg('g');
  f.svg.append(g);
  let mothers = 750_000;
  let now = 0;
  let passed = false;
  const firsts = [0, 31, 61, 92, 122, 153, 184, 214, 245];
  const ax = chart({
    x: 40, y: 38, w: 322, h: 160,
    across: { from: 0, to: SEASON_DAYS, marks: ['Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'].map((m, i) => [firsts[i], m] as const) },
    up: { from: 0, to: 12, marks: [[0, '0'], [4, '4 t'], [8, '8 t'], [12, '12 t']], name: 'insects eaten a night' },
  });
  const days = Array.from({ length: SEASON_DAYS + 1 }, (_, d) => d);
  const bat = COL.call;
  const word = LOOK.deep(bat);
  const paint = () => {
    const nights = days.map((d) => bridgeNight(mothers, d));
    const shown = days.filter((d) => d <= now);
    const tonight = nights[Math.round(now)];
    const eaten = shown.map((d) => [d, nights[d].kg / 1000] as const);
    // The young's share of the catch, on top of the mothers'.
    const byMothers = shown.map((d) => [d, (nights[d].kg - nights[d].young * BRIDGE.youngGrams / 1000) / 1000] as const);
    const label = now > 215 ? 'end' : 'start';
    redraw(g,
      ...ax.ground,
      ax.between(byMothers, [[0, 0], [now, 0]], COL.moth, 0.32),
      ax.between(eaten, byMothers, COL.moth, 0.72),
      ax.curve(eaten, LOOK.deep(COL.moth), 2.8),
      ax.curve(shown.map((d) => [d, (nights[d].bats / 2_000_000) * 12] as const), bat, 2.2, '6 4'),
      ...[[2, '2M'], [1, '1M'], [0, '0']].map(([v, s]) => LOOK.soft(368, ax.Y(Number(v) * 6) + 4, String(s), { color: word })),
      LOOK.ink(388, 30, 'bats', { anchor: 'end', color: word }),
      svg('path', { d: `M${ax.X(now)},${ax.Y(0)} V${ax.Y(12)}`, stroke: LOOK.color.ink, 'stroke-width': 1.3, opacity: 0.6 }),
      ...(open() && now > 0 ? [ax.dot(now, tonight.kg / 1000, COL.moth, 5.5), LOOK.ink(ax.X(now) + (label === 'end' ? -10 : 8), 54, `${(tonight.kg / 1000).toFixed(1)} t`, { as: 'title', anchor: label, edge: LOOK.paper[0] })] : []),
      ...key(12, 239, [{ text: 'eaten by mothers', color: '#e0bf93', as: 'box' }, { text: 'by the young', color: '#cf9a4c', as: 'box' }, { text: 'bats', color: bat, as: 'dash' }]),
      LOOK.soft(12, 257, 'A model: arrivals, births, appetites in round numbers.'),
    );
    if (!open()) return;
    const tonnes = tonight.kg / 1000;
    f.readout.textContent = `${seasonDate(now)}: about ${count(Math.round(tonight.bats / 10000) * 10000)} bats eat ${tonnes.toFixed(1)} tonnes (${count(Math.round(tonight.kg * 2.2046 / 100) * 100)} lb) of insects tonight. ${phase(now)}${now === 0 ? ' Press Play to run the season.' : ''}`;
    if (now >= peakNight(mothers)) passed = true;
    if (passed) t.done();
  };
  const ds = slider('Date', 0, SEASON_DAYS, 1, now, (v) => seasonDate(v), (v) => { now = v; paint(); }, 'moth');
  const play = player(ds, ctx, { seconds: 14 });
  const ms = slider('Mothers in spring', 100_000, 1_000_000, 50_000, mothers, (v) => count(v), (v) => { mothers = v; paint(); }, 'bat');
  f.controls.append(play.node, ds.node, ms.node);
  const open = guessFirst(t, f, {
    ask: 'When in the year does the bridge colony eat the most insects in a night?',
    options: ['April, as the mothers arrive', 'July, while they nurse', 'August, once the young fly'],
    answer: 2,
    sliders: [ds, ms],
    reveal: 'done',
    hidden: [play.node],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Shutting bats out (still) -------------------------------------------------------------------------------

/**
 * What the reader should be able to work out: a one-way door lets bats leave
 * and not come back, so it must not go up while pups that cannot fly are
 * inside, nor while bats are asleep for the winter.
 */
export const exclusionStill = () => {
  const s = LOOK.still(W, 326);
  const [good, bad, cold] = [LOOK.deep(COL.good), LOOK.deep(COL.bad), LOOK.deep(COL.cold)];
  const flat = (x: number, y: number, k = 1) => svg('path', { d: 'M0,-3 C3,-9 6,-9 8,-6 C12,-12 20,-12 26,-3 C20,-4 17,-1 15,3 C11,0 7,2 4,6 L0,9 L-4,6 C-7,2 -11,0 -15,3 C-17,-1 -20,-4 -26,-3 C-20,-12 -12,-12 -8,-6 C-6,-9 -3,-9 0,-3 Z', transform: `translate(${x} ${y}) scale(${k})`, fill: COL.bat });
  const arrowTo = (d: string, color: string, head: string) => [svg('path', { d, fill: 'none', stroke: color, 'stroke-width': 2.6, 'stroke-linecap': 'round' }), svg('path', { d: head, fill: 'none', stroke: color, 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })];
  // The door, from the side of the house: a wall, the eave over it, and the gap the bats use.
  s.svg.append(
    svg('rect', { x: 20, y: 40, width: 172, height: 150, fill: '#b9adc0', opacity: 0.55 }),
    svg('path', { d: Array.from({ length: 8 }, (_, i) => `M20,${70 + i * 16} H192`).join(''), stroke: '#8f8299', 'stroke-width': 0.8, opacity: 0.6 }),
    svg('rect', { x: 20, y: 40, width: 172, height: 15, fill: '#1c1330' }),
    svg('path', { d: 'M8,40 L20,20 H192 L204,40 Z', fill: '#6f6380' }),
    LOOK.cream(26, 52, 'gap under eave'),
    // Netting, fixed at the top and sides and open at the bottom.
    svg('path', { d: 'M142,48 H178 L184,142 H136 Z', fill: '#ffffff', 'fill-opacity': 0.45, stroke: LOOK.color.ink, 'stroke-width': 1.6 }),
    svg('path', { d: 'M140,64 H179 M140,80 H180 M139,96 H181 M138,112 H182 M137,128 H183 M151,48 L148,142 M160,48 V142 M169,48 L172,142', stroke: LOOK.color.ink, 'stroke-width': 0.8, opacity: 0.45 }),
    ...arrowTo('M160,74 V162', good, 'M153,155 L160,163 L167,155'),
    flat(160, 178, 0.9),
    LOOK.ink(128, 166, 'out at dusk', { anchor: 'end', color: good }),
    LOOK.soft(130, 118, 'netting or a tube,', { anchor: 'end', color: LOOK.color.ink }), LOOK.soft(130, 132, 'open below', { anchor: 'end', color: LOOK.color.ink }),
    ...arrowTo('M78,96 Q104,90 118,64', bad, 'M109,69 L119,62 L121,74'),
    svg('path', { d: 'M94,75 l14,14 m0,-14 l-14,14', stroke: bad, 'stroke-width': 3, 'stroke-linecap': 'round' }),
    LOOK.ink(26, 74, 'no way', { color: bad }), LOOK.ink(26, 89, 'back in', { color: bad }),
    ...para(216, 40, 'A one-way door over the gap. Leave it a week, then seal every gap.', 25, { strong: true, step: 17 }),
    ...para(216, 122, 'A bat crawls down under the net and drops out. Coming home, it meets the net, not the gap.', 27),
  );
  // When to do it: a year in Washington.
  const [x0, mw] = [12, 31.4];
  const not = [5, 6, 7];
  const winter = [10, 11, 0, 1, 2];
  s.svg.append(LOOK.ink(12, 216, 'When to shut them out', { as: 'title' }));
  for (let m = 0; m < 12; m++) {
    const [fill, mark] = not.includes(m) ? [COL.bad, '✕'] : winter.includes(m) ? [COL.cold, '✕'] : [COL.good, '✓'];
    const cell = (x: number, width: number, color: string, sign: string) => [
      svg('rect', { x, y: 226, width, height: 24, rx: 2, fill: color, opacity: 0.8 }),
      LOOK.ink(x + width / 2, 242.5, sign, { anchor: 'middle', color: '#ffffff' }),
    ];
    s.svg.append(
      // The young are flying by mid August.
      ...(m === 7 ? [...cell(x0 + m * mw, 14.2, COL.bad, '✕'), ...cell(x0 + (m + 0.5) * mw - 0.5, 14.2, COL.good, '✓')] : cell(x0 + m * mw, mw - 2, fill, mark)),
      LOOK.soft(x0 + (m + 0.5) * mw - 1, 265, 'JFMAMJJASOND'[m], { anchor: 'middle' }),
    );
  }
  s.svg.append(
    LOOK.ink(12, 284, '✓ no pups, bats active', { color: good }),
    LOOK.ink(166, 284, '✕ summer: pups cannot fly yet', { color: bad }),
    LOOK.ink(12, 300, '✕ winter: may be hibernating', { color: cold }),
    LOOK.soft(12, 317, 'No in Washington from June to mid August; check local advice.'),
  );
  return { node: s.node };
};

export const FIGS: Record<string, FigureFactory> = {
  'bridge-insects': bridgeFigure,
  exclusion: exclusionStill,
};
