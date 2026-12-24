// Branch S3, Straightening the Duwamish: the lower river as it wound across
// its tideflats in 1900 and as the dredged waterway it is now, with how far
// salt water creeps up its bed as the river's flow changes.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { length } from 'didactics/units';
import { Replay, Table, noise } from 'sandtable/table';
import { INK, LOOK, type Pt } from './look';
import { box, contours, DASH, key, patch, rule, run, soil } from './pieces';
import { laidDown, sandLapse, type SandLapse } from './sand';
import { big, COL, figure, guessFirst, pick, sig, slider, type FigureFactory } from './kit';

const W = 400;

/** How far up the valley the figure runs, km: from Elliott Bay to about Tukwila. */
export const VALLEY = 12;

/** Mean tide in Elliott Bay, metres above low tide (the river's surface near the mouth, in the model). */
export const MEAN_TIDE = 2;

/** The river's height at the top of the figure, m, for its fall. */
export const HEAD = 5;

export type Era = 'old' | 'now';

/**
 * The model channel at `s` km up the valley: how much longer the channel is
 * than the valley there (its sinuosity), its bed's height in metres above low
 * tide, and its width in metres. In 1900 the river wound across the lower
 * 8 km of valley in meanders, its bed shallow. The waterway runs straight
 * over that stretch, dredged to about 9 m below low tide at the mouth and
 * wider, then climbs back to the river's own bed by about 9.5 km.
 */
export function channelAt(era: Era, s: number): { sinuosity: number; bed: number; width: number } {
  const natural = -1 + (5 * s) / VALLEY;
  if (era === 'old') return { sinuosity: s < 8 ? 1.8 : 1.3, bed: natural, width: s < 8 ? 60 : 50 };
  if (s < 8) return { sinuosity: 1, bed: -9 + (4.5 * s) / 8, width: 120 };
  if (s < 9.5) {
    const top = -1 + (5 * 9.5) / VALLEY;
    return { sinuosity: 1.3, bed: -4.5 + ((top + 4.5) * (s - 8)) / 1.5, width: 50 };
  }
  return { sinuosity: 1.3, bed: natural, width: 50 };
}

/** The channel's length, km, from the mouth to `s` km up the valley. */
export function channelLength(era: Era, s: number = VALLEY): number {
  let km = 0;
  const ds = 0.01;
  for (let x = 0; x < s - 1e-9; x += ds) km += channelAt(era, x + ds / 2).sinuosity * Math.min(ds, s - x);
  return km;
}

/** The river's fall along its channel, metres per km, from HEAD at the top of the figure to mean tide at the mouth. */
export const fallPerKm = (era: Era) => (HEAD - MEAN_TIDE) / channelLength(era);

/**
 * How far up the valley salt water reaches along the bed, km, with the river
 * running `flow` m³/s. Sea water is heavier than river water (lesson 12) and
 * slides upstream under it wherever the river is too slow to push it back. In
 * this model it stops where the channel has grown too shallow: where the
 * river, squeezed into the depth left, would run faster than about a third of
 * the speed a wave runs along the boundary between the two layers. That speed
 * is √(g′d), with g′ the pull of gravity scaled by the difference in density.
 */
export function saltReach(era: Era, flow: number): number {
  const gPrime = 0.15;
  const ds = 0.01;
  for (let s = 0; s <= VALLEY; s += ds) {
    const c = channelAt(era, s);
    const depth = MEAN_TIDE - c.bed;
    if (depth <= 0) return s;
    const speed = flow / (c.width * depth);
    if (speed > 0.3 * Math.sqrt(gPrime * depth)) return s;
  }
  return VALLEY;
}

// What it is for: work out that digging the river deep and straight let the
// sea in along its bed, by comparing how far the salt reaches in each channel
// at the same flow.
export const channelFigure = figure(['compare'], (ctx, t) => {
  const units = ctx.save.units;
  const f = LOOK.frame(W, 318, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  const [sea, river, works] = [COL.salt, COL.water, COL.works].map(deep);
  let era: Era = 'old';
  let flow = 15;
  const seen = { old: false, now: false };
  const x0 = 26;
  const X = (s: number) => x0 + (s * (W - x0 - 16)) / VALLEY;
  const mid = 78;
  // The plan: a wavy line whose sinuosity matches the model's.
  const planY = (e: Era, s: number) => {
    const c = channelAt(e, s);
    const amp = c.sinuosity > 1.5 ? 20 : c.sinuosity > 1.05 ? 10 : 0;
    return mid + amp * Math.sin((2 * Math.PI * s) / 1.6);
  };
  const Z = (z: number) => 182 + (5.5 - z) * 6.9;
  const km = (s: number) => (units === 'metric' ? `${s} km` : `${sig(s * 0.621, 2)} mi`);
  const paint = () => {
    const reach = saltReach(era, flow);
    const plan = (from: number, to: number): Pt[] => {
      const pts: Pt[] = [];
      for (let s = from; s < to; s += 0.03) pts.push([X(s), planY(era, s)]);
      return [...pts, [X(to), planY(era, to)]];
    };
    const wide = era === 'now' ? 8 : 4.4;
    const line = (pts: Pt[], color: string, w: number) => run(pts, color, w);
    const split = era === 'now' ? 8 : VALLEY;
    const surfaceAt = (s: number) => MEAN_TIDE + ((HEAD - MEAN_TIDE) * Math.max(0, s - 6)) / (VALLEY - 6);
    const [bed, surf, wedge]: Pt[][] = [[], [], [[X(0), Z(MEAN_TIDE - 1)]]];
    for (let i = 0; i <= 120; i++) { const s = (i / 120) * VALLEY; bed.push([X(s), Z(channelAt(era, s).bed)]); surf.push([X(s), Z(surfaceAt(s))]); }
    for (let i = 0; i <= 60; i++) { const s = (i / 60) * reach; const b = channelAt(era, s).bed; wedge.push([X(s), Z(Math.max(b, MEAN_TIDE - 1 - (s / Math.max(reach, 0.01)) * (MEAN_TIDE - 1 - b)))]); }
    const top = wedge.slice(1);
    for (let i = 60; i >= 0; i--) { const s = (i / 60) * reach; wedge.push([X(s), Z(channelAt(era, s).bed)]); }
    const both = open() && Math.abs(saltReach(era === 'old' ? 'now' : 'old', flow) - reach) > 0.05;
    const other = saltReach(era === 'old' ? 'now' : 'old', flow);
    const right = other > 7;
    const bedAt = (x: number) => Z(channelAt(era, Math.max(0, Math.min(VALLEY, ((x - x0) / (W - x0 - 16)) * VALLEY))).bed);
    redraw(g,
      ink(8, 20, 'Elliott Bay', { color: sea }), ink(392, 20, 'up the valley, toward Tukwila', { anchor: 'end' }),
      // The plan: the valley floor, the bay, and the channel, salt as far as it reaches.
      box(x0, 32, W - x0, 92, '#cfd8c6', { opacity: 0.6 }), box(0, 32, x0, 92, COL.salt, { opacity: 0.5 }), rule(x0, 32, x0, 124, INK.ink, 1.3), rule(0, 32, W, 32, INK.ink, 0.8), rule(0, 124, W, 124, INK.ink, 0.8),
      ...(era === 'now'
        ? [box(x0 + 1, 40, 34, 24, COL.works, { opacity: 0.4, stroke: works, 'stroke-width': 1 }), ink(x0 + 41, 57, 'Harbor Island, made of fill', { color: works })]
        : [soft(x0 + 8, 47, 'tideflats')]),
      line(plan(0, split), INK.ink, wide + 2.4), ...(split < VALLEY ? [line(plan(split, VALLEY), INK.ink, 6.8)] : []),
      line(plan(0, split), '#7fb4d6', wide), ...(split < VALLEY ? [line(plan(split, VALLEY), '#7fb4d6', 4.4)] : []),
      ...(reach > 0.02 ? [line(plan(0, Math.min(split, reach)), sea, wide), ...(reach > split ? [line(plan(split, reach), sea, 4.4)] : [])] : []),
      ...[0, 4, 8, 12].flatMap((s) => [rule(X(s), 124, X(s), 129, INK.ink, 1.2), soft(X(s), 142, km(s), { anchor: s === 12 ? 'end' : s ? 'middle' : 'start' })]),
      // The section along the bed.
      ink(8, 169, 'Cut along the bed'),
      ...key(136, 169, 'river water', '#8fbedb', { stroke: river }), ...key(252, 169, 'sea water', '#4d7690', { stroke: sea }),
      box(0, Z(MEAN_TIDE), x0, 318 - Z(MEAN_TIDE), COL.salt, { opacity: 0.72 }),
      patch([...surf, ...[...bed].reverse()], '#8fbedb'),
      ...(reach > 0.02 ? [patch(wedge, COL.salt, 0.72), run(top, sea, 2.4)] : []),
      ...soil(bedAt, x0, W, 318, { every: 7 }),
      run(surf, river, 1.6), rule(0, Z(MEAN_TIDE), x0, Z(MEAN_TIDE), sea, 1.6),
      ...(both ? [rule(X(other), Z(MEAN_TIDE) - 14, X(other), 288, INK.soft, 1.3, DASH), soft(right ? X(other) + 20 : Math.max(x0 + 6, X(other) - 14), 298, `salt in ${era === 'old' ? 'the waterway' : '1900'}`, { anchor: right ? 'end' : 'start', edge: '#cfd8c6' })] : []),
      svg('path', { d: `M${X(reach)},${bedAt(X(reach)) + 2}l-6,11h12z`, fill: sea, stroke: '#ffffff', 'stroke-width': 1 }),
      rule(X(reach), bedAt(X(reach)) + 12, X(reach), 302, sea, 1),
      ink(reach > 8 ? X(reach) + 24 : Math.max(X(reach), x0 + (reach < 0.05 ? 6 : 44)), 313, reach < 0.05 ? 'held at the mouth' : `salt to ${length(reach * 1000, units)}`, { anchor: reach > 8 ? 'end' : reach < 0.05 ? 'start' : 'middle', color: sea, edge: '#cfd8c6' }),
    );
    if (!open()) return;
    if (flow <= 20) seen[era] = true;
    const name = era === 'old' ? 'The river in 1900' : 'Today’s waterway';
    const lenWords = length(channelLength(era) * 1000, units);
    const fall = fallPerKm(era);
    const fallWords = units === 'metric' ? `${sig(fall * 100, 2)} cm per km` : `${sig(fall * 63.36, 2)} inches per mile`;
    const flowWords = units === 'metric' ? `${Math.round(flow)} m³/s` : `${big(flow * 35.31)} ft³/s`;
    f.readout.textContent = `${name}, carrying ${flowWords}: ${lenWords} of channel for ${length(VALLEY * 1000, units)} of valley, falling ${fallWords}. Salt water creeps ${reach < 0.05 ? 'no way up it; the river holds it at the mouth' : `${length(reach * 1000, units)} up the valley along the bed`}.`;
    if (t.goal === 'compare' && seen.old && seen.now) t.done();
  };
  const which = pick(['1900: meanders', 'Today: the waterway'], 0, (i) => { era = i === 0 ? 'old' : 'now'; paint(); });
  const fs = slider('River flow', { min: 5, max: 400, scale: 'log', value: flow, show: (v) => (units === 'metric' ? `${Math.round(v)} m³/s` : `${big(v * 35.31)} ft³/s`), onInput: (v) => { flow = v; paint(); }, color: 'water' });
  f.controls.append(which.node, fs.node);
  const open = guessFirst(t, f, {
    ask: 'Late summer, the river at its lowest. Compared with the winding river of 1900, how far up the valley does salt water creep along the bed of today’s straight, dredged waterway?',
    options: ['Less far', 'About as far', 'Much farther'],
    answer: 2,
    reveal: 'done',
    sliders: [fs],
    buttons: which.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- The tide on the flats, and the turning basin (the sand table) ---------------------------------

/** An estuary on the sand table: a valley of tideflats with a river winding across them to a bay that rises and falls with the tide (a model, sped up). */
export const FLATS = { nx: 96, ny: 64, mouth: 44, tide: 0.6, period: 40, end: 160, basin: 12 } as const;
const flatsNoise = noise(5, 8, 2);
const windAt = (j: number) => 48 + 10 * Math.sin(j / 5);
export type Estuary = 'flats' | 'waterway';
export const flatsBed = (c: Estuary) => (i: number, j: number): number => {
  if (j > FLATS.mouth) return -1.5 - (j - FLATS.mouth) * 0.05;
  const side = Math.abs(i - 48);
  // The valley's sides, rising gently from the flats.
  if (side > 28) return 0.8 + (side - 28) * 0.12;
  if (c === 'waterway') {
    // The dredged waterway, its turning basin at the top, and fill on either side.
    if (side <= 3 || (j < FLATS.basin - 2 && j > 3 && side <= 8)) return -1.4;
    return 1;
  }
  const r = (flatsNoise(i, j) - 0.5) * 0.15;
  if (Math.abs(i - windAt(j)) <= 1.5) return -0.5 + r;
  return -0.25 + (FLATS.mouth - j) * 0.01 + r;
};

export function flatsTable(c: Estuary): Table {
  const t = new Table({
    nx: FLATS.nx, ny: FLATS.ny, bed: flatsBed(c),
    sea: (_i, j) => j === FLATS.ny - 1,
    erodibility: () => 0.3,
    params: { tide: FLATS.tide, tidePeriod: FLATS.period, drag: 0.15, carry: 0.6, pickUp: 0.4, settle: 1.5, start: 0.2 },
  });
  t.sources.push({ k: t.k(48, 0), flow: 0.6, sand: 0.05 });
  return t;
}

/** Sand laid down at the head of the estuary (where the turning basin is dug) and on the rest of it. */
export function flatsStock(t: Table): { head: number; rest: number } {
  return {
    head: laidDown(t, (_i, j) => j < FLATS.basin),
    rest: laidDown(t, (_i, j) => j >= FLATS.basin && j <= FLATS.mouth),
  };
}

export function flatsRun(c: Estuary, to: number = FLATS.end): { head: number; rest: number } {
  return flatsStock(new Replay(() => flatsTable(c), { every: 1000 }).to(to));
}

/** Each estuary's contour lines, traced once. */
const LINES: Partial<Record<Estuary, string>> = {};

// What it is for: see that flats let the tide spread and the mud settle widely,
// while a deep straight channel drops it all in the basin at its head.
export const flatsFigure = figure(['basin'], (ctx, t) => {
  let which: Estuary = 'flats';
  const marks = svg('g');
  let lapse: SandLapse;
  const paint = (tb: Table) => {
    const v = lapse.view;
    const now = lapse.now();
    const phase = Math.sin((2 * Math.PI * now) / FLATS.period);
    const rising = Math.cos((2 * Math.PI * now) / FLATS.period) > 0;
    const { head, rest } = flatsStock(tb);
    const { ink, soft } = LOOK;
    const plate = 'rgba(246, 250, 245, 0.9)';
    const by = v.xy(58, FLATS.basin / 2)[1];
    const total = Math.max(0.01, head + rest);
    // The tide gauge at the left, and where the mud lies at the right.
    const gauge = 78 - 26 * (phase + 1);
    const bar = (x: number, share: number, name: string) => [box(x, 62 - 44 * share, 24, 44 * share, COL.sediment), ink(x + 12, 76, name, { anchor: 'middle' })];
    redraw(marks,
      svg('path', { d: LINES[which] ||= contours(FLATS.nx, FLATS.ny, flatsBed(which), [0.9, 1.6, 2.3], v.xy), fill: 'none', stroke: INK.ink, 'stroke-width': 0.8, opacity: 0.25 }),
      box(6, 8, 102, 88, LOOK.paper[0], { rx: 4, opacity: 0.94 }),
      box(16, 26, 13, 56, '#ffffff', { stroke: INK.ink, 'stroke-width': 1.2 }), box(16.6, gauge, 11.8, 81.4 - gauge, COL.salt, { opacity: 0.8 }),
      ink(36, 40, 'tide'), ink(36, 58, phase > 0.8 ? 'high' : phase < -0.8 ? 'low' : rising ? 'rising' : 'falling', { as: 'title', color: LOOK.deep(COL.salt) }),
      box(v.w - 108, 8, 102, 88, LOOK.paper[0], { rx: 4, opacity: 0.94 }),
      ...(head + rest > 0.4 ? [...bar(v.w - 93, head / total, 'head'), ...bar(v.w - 45, rest / total, 'below')] : [ink(v.w - 81, 76, 'head', { anchor: 'middle' }), ink(v.w - 33, 76, 'below', { anchor: 'middle' })]),
      rule(v.w - 100, 62, v.w - 14, 62), soft(v.w - 57, 90, 'share of mud', { anchor: 'middle' }),
      ink(v.w / 2, v.h - 10, 'the bay', { anchor: 'middle', color: '#ffffff', edge: COL.salt }),
      ink(v.w / 2, 14, 'the river comes in', { anchor: 'middle', edge: plate }),
      which === 'waterway' ? svg('g', {}, ink(238, by + 6, 'turning', { color: LOOK.deep(COL.works), edge: plate }), ink(238, by + 21, 'basin', { color: LOOK.deep(COL.works), edge: plate })) : null,
    );
    lapse.readout.textContent = now < 2
      ? (which === 'flats'
        ? 'The river winds across wide, low tideflats to the bay. The tide is rising. Press Play.'
        : 'The flats are filled above the tide, and a straight, deep waterway runs from the bay to a turning basin at its head. Press Play.')
      : which === 'flats'
        ? `At high tide the sea spreads over the flats; at low tide they drain and the river winds across them. The river's mud settles over the flats and in the old channel (${Math.round((rest / Math.max(0.01, head + rest)) * 100)}% of it below the head of the estuary).`
        : `The tide rises and falls in the waterway, but has no flats to spread over. The river meets deep, slow water in the turning basin and drops ${Math.round((head / Math.max(0.01, head + rest)) * 100)}% of its mud there.`;
    if (which === 'waterway' && now >= FLATS.end - 0.5 && t.goal === 'basin') t.done();
  };
  lapse = sandLapse(ctx, {
    make: () => flatsTable(which),
    end: FLATS.end,
    lines: 5,
    label: 'Tides',
    show: (x) => `${Math.floor(x / FLATS.period)}`,
    paint: (tb) => paint(tb),
    heights: [-0.5, 2.5],
    salt: true,
    seconds: 16,
  });
  lapse.view.overlay.append(marks);
  const choose = pick(['Tideflats (1900)', 'Waterway (1920)'], 0, (i) => {
    which = i === 0 ? 'flats' : 'waterway';
    lapse.restart();
  });
  lapse.controls.append(choose.node);
  lapse.draw();
  return lapse.node;
});

export const figures: Record<string, FigureFactory> = {
  'duwamish-channel': channelFigure,
  'duwamish-flats': flatsFigure,
};
