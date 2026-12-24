// Lesson 16, Boulders and fires: Sousa's boulder field and the hump of
// species against disturbance, and a fire regime with and without suppression.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { block, chart, deep, key, path, rule } from './chart';
import { COL, figure, guessFirst, player, slider, toggles } from './kit';
import { LOOK } from './look';
import { shape } from './shapes';

const W = 400;

/**
 * Seaweeds on a boulder, after Sousa's: each arrives some years after the
 * boulder is flipped clean and is crowded out some years later by better
 * competitors. The last never is. Years, simplified.
 */
export const WEEDS = [
  { name: 'Sea lettuce', arrive: 0.1, gone: 1.5, color: '#a3b36a' },
  { name: 'Red weed A', arrive: 0.5, gone: 3, color: '#c98a8a' },
  { name: 'Red weed B', arrive: 0.8, gone: 4.5, color: '#b4553a' },
  { name: 'Red weed C', arrive: 1.2, gone: 6, color: '#8e3b52' },
  { name: 'Gigartina', arrive: 2, gone: Infinity, color: '#5e2140' },
] as const;

/** The seaweeds' arrival and exclusion times, with or without the trade-off between colonizing fast and competing well. */
const weeds = (tradeoff: boolean) => tradeoff
  ? WEEDS
  : WEEDS.map((w, i) => (i === WEEDS.length - 1 ? { ...w, arrive: 0.1 } : i === 0 ? { ...w, gone: 0.3 } : { ...w, gone: w.arrive }));

/**
 * Expected kinds on a boulder flipped `rate` times a year on average. A
 * boulder's age since its last flip is random (exponential with mean 1/rate),
 * and a kind is present while age lies between its arrival and its exclusion:
 * the sum over kinds of e^(−rate·arrive) − e^(−rate·gone).
 */
export function richness(rate: number, tradeoff = true): number {
  return weeds(tradeoff).reduce((n, w) => n + Math.exp(-rate * w.arrive) - (w.gone === Infinity ? 0 : Math.exp(-rate * w.gone)), 0);
}

/** Kinds on a boulder of a given age since it was last flipped. */
export const kindsAt = (age: number, tradeoff = true) => weeds(tradeoff).filter((w) => age >= w.arrive && age < w.gone);

const RATES = Array.from({ length: 61 }, (_, i) => 0.02 * 10 ** (i / 20));

/** A boulder and the weeds on it, each kind a band of its own over the top. */
function boulder(x: number, y: number, kinds: readonly { color: string }[]): SVGElement[] {
  const wide = 42 / Math.max(1, kinds.length);
  return [
    path(`M${x - 24},${y + 11} Q${x - 25},${y - 13} ${x - 5},${y - 16} Q${x + 21},${y - 17} ${x + 24},${y + 3} Q${x + 24},${y + 11} ${x + 18},${y + 11} Z`, COL.rock),
    ...kinds.flatMap((w, k) => [0, 1, 2].map((j) => {
      const px = x - 21 + (k + 0.2 + j * 0.3) * wide;
      const top = y - 13 + Math.abs(px - x + 2) ** 2 * 0.022;
      return path(`M${px.toFixed(1)},${(top + 13 - j * 2).toFixed(1)} q${-3 - j},-7 ${j - 1},-15 q${4 - j},7 ${2 - j},15 Z`, w.color, { stroke: w.color, 'stroke-width': Math.min(4, wide * 0.2).toFixed(1), 'stroke-linejoin': 'round' });
    })),
  ];
}

/**
 * What the reader should be able to work out: a boulder left alone fills up
 * with the best competitor, one flipped all the time holds only the fastest
 * arrival, and in between both sorts share. The field shows it boulder by
 * boulder; the curve, drawn once the guess is in, gives the average.
 */
export const bouldersFigure = figure(['hump'], (_ctx, t) => {
  const f = LOOK.frame(W, 278, 4);
  const g = svg('g');
  f.svg.append(g);
  let rate = 0.02 * 10 ** 0.2;
  let tradeoff = true;
  const tried = new Set<string>();
  const paint = () => {
    const { ink, soft } = LOOK;
    // A field of 12 boulders, each flipped at random: ages drawn from the same seed every time.
    const rng = makeRng(1979);
    const field = Array.from({ length: 12 }, (_, i) => {
      const kinds = kindsAt(-Math.log(1 - rng()) / rate, tradeoff);
      const [x, y] = [32 + (i % 4) * 55, 48 + Math.floor(i / 4) * 62];
      return [...boulder(x, y, kinds), soft(x, y + 26, String(kinds.length), { anchor: 'middle' })];
    }).flat();
    const a = chart({
      x: 250, y: 42, w: 120, h: 146,
      across: { from: 0.02, to: 20, log: true, marks: [[0.02, '50 yr'], [1, '1 yr'], [20, '18 days']], name: 'time between flips' },
      up: { from: 0, to: 4, marks: [0, 1, 2, 3, 4] },
    });
    redraw(g,
      ink(8, 20, 'Kinds of seaweed on each'),
      ...field,
      ink(230, 20, 'Average on a boulder'),
      ...a.ground,
      ...(open() ? [
        ...a.ridge(RATES.map((r) => [r, richness(r, tradeoff)] as const), COL.model, { fill: 0.35 }),
        a.dot(rate, richness(rate, tradeoff), COL.heat, 5),
        ink(a.X(rate) + (rate > 0.6 ? 6 : -6), a.Y(richness(rate, tradeoff)) - 9, richness(rate, tradeoff).toFixed(1), { anchor: rate > 0.6 ? 'start' : 'end', edge: LOOK.paper[0] }),
      ] : [soft(a.X(0.63), 118, 'after your guess', { anchor: 'middle' })]),
      soft(8, 246, 'First to arrive'),
      ...key(94, 246, WEEDS.slice(0, 3).map((w) => ({ text: w.name, color: w.color, as: 'patch' as const })), { gap: 8 }),
      soft(8, 266, 'and last'),
      ...key(94, 266, WEEDS.slice(3).map((w) => ({ text: w.name === 'Gigartina' ? 'Gigartina, best competitor' : w.name, color: w.color, as: 'patch' as const })), { gap: 8 }),
    );
    if (!open()) return;
    const r = richness(rate, tradeoff);
    const best = Math.max(...RATES.map((x) => richness(x, tradeoff)));
    const level = rate < 0.1 ? 'low' : rate > 3 ? 'high' : 'middle';
    tried.add(level);
    f.readout.textContent = !tradeoff
      ? `With the best competitor also the fastest to arrive, it takes every boulder quickly. ${r.toFixed(1)} kinds a boulder; no hump.`
      : level === 'low'
        ? `Boulders flipped once in ${Math.round(1 / rate)} years: Gigartina has crowded out nearly everything. ${r.toFixed(1)} kinds a boulder.`
        : level === 'high'
          ? `Flipped about ${rate.toFixed(0)} times a year: only sea lettuce, the fastest colonizer, gets a hold. ${r.toFixed(1)} kinds a boulder.`
          : `Flipped every ${rate >= 0.67 ? `${Math.round(12 / rate)} months` : `${Math.round(1 / rate)} years`} or so: boulders of every age, and early and late kinds together. ${r.toFixed(1)} kinds a boulder${r > best - 0.15 ? ', near the most' : ''}.`;
    if (tried.size === 3) t.done();
  };
  const s = slider('How often storms flip a boulder', 0, 3, 0.05, Math.log10(rate / 0.02), (v) => {
    const r = 0.02 * 10 ** v;
    return r < 0.95 ? `once in ${r > 0.4 ? (1 / r).toFixed(1) : Math.round(1 / r)} years` : `${r < 9.95 ? r.toFixed(1) : Math.round(r)} times a year`;
  }, (v) => { rate = 0.02 * 10 ** v; paint(); }, 'sea');
  const sw = toggles(['Remove the trade-off'], [false], (on) => { tradeoff = !on[0]; paint(); });
  f.controls.append(s.node, sw.node);
  const open = guessFirst(t, f, {
    ask: 'Small boulders are flipped by nearly every storm; big ones almost never. Which hold the most kinds of seaweed?',
    options: ['The small ones', 'The middling ones', 'The big ones'],
    answer: 1,
    sliders: [s],
    buttons: sw.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Fire ----------------------------------------------------------------------------------

export interface Fires {
  /** Fires put out from year 100 on, unless the fuel is too heavy to stop them. */
  suppress: boolean;
  /** Fuel added each year, in tonnes per hectare. */
  growth: number;
}

export interface Burn { year: number; fuel: number }

/**
 * Two centuries of a dry pine forest. Lightning starts a fire in about one year
 * in eight; a fire burns if there is enough fuel and, from year 100 with
 * suppression, only if it is too heavy to put out. A fire's severity is the
 * fuel it meets. Seeded, so a run is the same each time. A model.
 */
export function fireYears(o: Fires): { fuel: number[]; burns: Burn[] } {
  const rng = makeRng(1910);
  let fuel = 5;
  const fuels: number[] = [];
  const burns: Burn[] = [];
  for (let y = 0; y < 200; y++) {
    const lightning = rng() < 0.125;
    const canBurn = fuel > 4;
    const stopped = o.suppress && y >= 100 && fuel < 40;
    if (lightning && canBurn && !stopped) {
      burns.push({ year: y, fuel });
      fuel = 1;
    }
    fuels.push(fuel);
    fuel += o.growth;
  }
  return { fuel: fuels, burns };
}

/** Fuel above which a fire climbs into the crowns and kills the old trees. */
export const CROWN = 25;

/** A tongue of flame, `size` tall, its foot at (x, y). */
export const flame = (x: number, y: number, size: number, color: string) => svg('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(size / 20).toFixed(3)})` },
  path('M0,0 C-9,-1 -9,-9 -4,-13 C-4,-9 -1,-10 -1,-14 C-1,-17 0,-19 2,-21 C2,-14 9,-12 7,-5 C6,-1 4,0 0,0 Z', color),
  path('M0,-1 C-4,-2 -3,-7 0,-10 C1,-7 4,-6 3,-3 C2,-1 1,-1 0,-1 Z', '#f7dc8c'));

/**
 * What the reader should be able to work out: a fire's harm is set by the fuel
 * it meets, so putting out the small ones saves up for one that nobody can.
 * The stand on top is the forest in the chosen year, its brush as deep as the
 * fuel; the hill below is the fuel, and each flame a fire.
 */
export const fireFigure = figure(['suppress'], (ctx, t) => {
  const f = LOOK.frame(W, 296, 3);
  const g = svg('g');
  f.svg.append(g);
  const o: Fires = { suppress: false, growth: 1 };
  let year = 0;
  const paint = () => {
    const { ink, soft } = LOOK;
    const run = fireYears(o);
    const a = chart({ x: 34, y: 120, w: 350, h: 128, across: { from: 0, to: 200, marks: [0, 50, 100, 150, 200], name: 'years' }, up: { from: 0, to: 60, marks: [0, 20, 40, 60] } });
    const upto = Math.round(year);
    const burns = run.burns.filter((b) => b.year <= upto);
    const now = burns.find((b) => b.year === upto);
    const crown = burns.filter((b) => b.fuel > CROWN).pop();
    const since = crown ? upto - crown.year : Infinity;
    const floor = 80;
    const deepAs = Math.max(1, run.fuel[upto] * 0.42);
    const rng = makeRng(4);
    const stand = Array.from({ length: 13 }, (_, i) => {
      const x = 22 + i * 29.7 + (rng() - 0.5) * 8;
      const tall = 60 + rng() * 10;
      return crown
        ? [rule(x, floor, x + 1, floor - tall * 0.78, '#3a332c', 2.6), rule(x, floor - tall * 0.5, x + 6, floor - tall * 0.58, '#3a332c', 1.4), shape('spruce', x + 12, floor, Math.min(34, 3 + since * 0.5), COL.plant)]
        : [shape('spruce', x, floor, tall, '#3c6b34', { tall: 1 })];
    }).flat();
    redraw(g,
      ...stand,
      path(`M0,${floor} ${Array.from({ length: 41 }, (_, i) => `L${i * 10},${(floor - deepAs * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.7)))).toFixed(1)}`).join(' ')} L400,${floor} Z`, COL.soil, { opacity: 0.85 }),
      rule(0, floor, W, floor, '#5e4a33', 2),
      ...(now ? Array.from({ length: 14 }, (_, i) => flame(14 + i * 28.6, floor, now.fuel > CROWN ? 58 : 12 + now.fuel * 0.6, now.fuel > CROWN ? COL.heat : '#d98a2b')) : []),
      ink(34, 111, 'Fuel on the ground, tonnes per hectare'),
      ...a.ground,
      block(34, a.Y(60), 350, a.Y(CROWN) - a.Y(60), COL.heat, { opacity: 0.1 }),
      a.level(CROWN, COL.heat),
      soft(40, a.Y(CROWN) - 17, 'crown fire: the old trees die', { color: deep(COL.heat) }),
      ...(o.suppress ? [a.moment(100, LOOK.color.ink), soft(a.X(100) - 5, a.Y(60) + 14, 'fires put out from here', { anchor: 'end' })] : []),
      ...a.ridge(run.fuel.slice(0, upto + 1).map((v, i) => [i, Math.min(60, v)] as const), COL.soil),
      ...burns.map((b) => flame(a.X(b.year), a.Y(Math.min(60, b.fuel)) + 3, 9 + Math.sqrt(b.fuel) * 2.6, b.fuel > CROWN ? COL.heat : '#d98a2b')),
      flame(40, 291, 14, '#d98a2b'), soft(52, 288, 'ground fire'),
      flame(138, 291, 18, COL.heat), soft(152, 288, 'crown fire'),
    );
    const before = run.burns.filter((b) => b.year < 100 && b.year <= upto);
    const after = run.burns.filter((b) => b.year >= 100 && b.year <= upto);
    const big = after.filter((b) => b.fuel > CROWN).length;
    const kind = !big ? '.' : after.length === 1 ? ', a crown fire.' : `; ${big === after.length ? (big === 2 ? 'both' : 'all') : big} of them ${big === 1 ? 'a crown fire' : 'crown fires'}.`;
    f.readout.textContent = !before.length || upto < 10
      ? `Year ${upto}: dead needles, branches and young trees are building up as fuel${upto ? '' : ' again after a small fire'}. Press Play.`
      : upto < 100
      ? `Year ${upto}: ${before.length} fire${before.length === 1 ? '' : 's'} so far, each small, every ${Math.round(upto / before.length)} years or so. Fuel never builds up far.`
      : `Year ${upto}: since year 100, ${after.length} fire${after.length === 1 ? '' : 's'}${o.suppress ? `, against ${run.burns.filter((b) => b.year < 100).length} in the first century` : ''}${kind} ${o.suppress ? 'Putting fires out lets fuel pile up until one can’t be stopped.' : 'Frequent small fires keep the fuel down.'}`;
    if (o.suppress && upto >= 190) t.done();
  };
  const ys = slider('Year', 0, 199, 1, 0, (v) => String(v), (v) => { year = v; paint(); }, 'model');
  const play = player(ys, ctx, { seconds: 12 });
  const sw = toggles(['Put out every fire you can, from year 100'], [false], (on) => { o.suppress = on[0]; paint(); });
  f.controls.append(play.node, ys.node, sw.node);
  paint();
  return f.node;
});
