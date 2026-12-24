// Figures for what makes a storm violent: the fuel a bubble gains on its way
// up (Lesson 5's chart, with the area between the lines measured), the cap
// that holds the bubbles down through a spring day, and the wind's change with
// height that sorts storms into showers, clusters, lines and supercells. The
// hail an updraft can hold up is in hail.ts.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { oneOf } from 'didactics/rng';
import { parcelAt } from '../../core/air';
import { TOP_M, breakC, capBreak, dayGroundC, stormEnvC, stormFuel, stormKind, type StormKind } from '../../core/violent';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { words } from '../../../../../models/diagram-art/src/type';
import { ask } from './ask';
import { redraw } from './draw';
import { COL, deg, figure, height, slider, startRng, tellCard, type FigureFactory } from './kit';
import { INK, LOOK, NIGHT, bands, blend, heap, type Pt } from './look';
import { anvil, bend, dusklight, earth, flow, gust, level, rainfall, tower } from './storm-art';

/** A speed in m/s, and in km/h for those who think in those. */
export const speed = (ms: number) => `${Math.round(ms)} m/s (${Math.round(ms * 3.6)} km/h)`;

const fuelWords = (cape: number) => (cape < 300 ? 'next to none' : cape < 1500 ? 'a little' : cape < 2500 ? 'plenty' : cape < 5000 ? 'a great deal' : 'more than nearly any real day has');

// ---- Fuel: the area between the lines ---------------------------------------
// What the reader should work out: damper air near the ground, not only heat,
// multiplies a storm's fuel. The chart keeps the first afternoon as a dashed
// outline, so the two areas can be compared.

const FUEL_GUESSES = ['Hardly changes: the heat is what matters', 'Roughly doubles', 'Grows four times or more'] as const;
/** The dry afternoon and the damp one: the same heat, 8 °C more dew point. */
export const FUEL_DAY = { groundC: 32, dryC: 8, dampC: 16 } as const;

export const fuelSoundingFigure = figure(['fuel'], (ctx, t) => {
  const [W, H] = [400, 274];
  const f = LOOK.frame(W, H, 4);
  const metric = ctx.save.units === 'metric';
  const a = axes(LOOK, {
    x: 48, y: 34, w: 248, h: 200,
    across: { from: -70, to: 40, marks: [-60, -30, 0, 30].map((c) => [c, `${c}°`.replace('-', '−')] as const), name: 'temperature, °C' },
    up: { from: 0, to: TOP_M, marks: metric ? [0, 4000, 8000, 12000].map((m) => [m, `${m / 1000} km`] as const) : [0, 10, 20, 30].map((k) => [k * 304.8, k ? `${k}k ft` : '0 ft'] as const), name: 'height' },
  });
  let ground: number = FUEL_DAY.groundC;
  let dew: number = FUEL_DAY.dryC;
  const live = svg('g');
  f.svg.append(bands(W, 234), ...a.ground, earth(W - 304, 234, 240, 304), live);

  /** The bubble's curve and the air's, and the run of heights where the bubble is the warmer. */
  const curves = (g: number, d: number) => {
    const air = { groundC: g, dewC: d, capC: 0 };
    const fuel = stormFuel(air);
    const [env, parcel, warm, cool]: Pt[][] = [[], [], [], []];
    for (let h = 0; h <= TOP_M; h += 100) {
      const [e, p] = [stormEnvC(h, air), parcelAt(h, g, d).tempC];
      env.push([e, h]);
      if (h <= fuel.topM + 500) parcel.push([p, h]);
      if (h <= fuel.topM && p > e) {
        warm.push([p, h]);
        cool.push([e, h]);
      }
    }
    return { fuel, env, parcel, warm, cool };
  };
  const before = curves(FUEL_DAY.groundC, FUEL_DAY.dryC);

  const paint = () => {
    const c = curves(ground, dew);
    const { fuel } = c;
    const moved = ground !== FUEL_DAY.groundC || dew !== FUEL_DAY.dryC;
    const [base, top] = [a.Y(fuel.baseM), a.Y(Math.max(fuel.topM, fuel.baseM))];
    redraw(live,
      a.between(c.warm, c.cool, COL.parcel, 0.4),
      a.curve(c.env, COL.env, 2.5),
      moved ? a.curve(before.parcel, LOOK.deep(COL.parcel), 1.3, '3 4') : null,
      a.curve(c.parcel, COL.parcel, 2.5),
      base - top > 6 ? heap(350, base, base - top, 24 + Math.min(16, (base - top) * 0.09), 6) : null,
      level(48, 394, base, LOOK.deep(COL.dew)),
      LOOK.ink(56, base - 6, `cloud base ${height(fuel.baseM, ctx.save.units)}`, { color: LOOK.deep(COL.dew) }),
      LOOK.ink(a.X(stormEnvC(6400, { groundC: ground, dewC: dew, capC: 0 })) - 8, a.Y(6400), 'the air', { anchor: 'end', color: LOOK.deep(COL.env) }),
      LOOK.ink(a.X(parcelAt(5200, ground, dew).tempC) + 9, a.Y(5200), 'the bubble', { color: LOOK.deep(COL.parcel) }),
      LOOK.ink(296, 24, `${fuel.cape.toLocaleString('en-US')} J/kg of fuel`, { as: 'title', anchor: 'end', color: LOOK.deep(COL.parcel) }),
      moved ? LOOK.soft(292, 48, `dashed: before, ${before.fuel.cape.toLocaleString('en-US')}`, { anchor: 'end' }) : LOOK.soft(56, 227, 'fuel: the orange area'),
    );
    if (g.asking()) {
      f.readout.textContent = `${deg(ground)} at the ground, dew point ${deg(dew)}: ${fuel.cape.toLocaleString('en-US')} J/kg of fuel, ${fuelWords(fuel.cape)}. Damp air from the Gulf lifts the dew point to ${deg(FUEL_DAY.dampC)}; the heat stays the same. What happens to the fuel?`;
      return;
    }
    if (g.picked() >= 0) g.mark();
    f.readout.textContent = `${fuel.cape.toLocaleString('en-US')} J/kg, ${fuelWords(fuel.cape)}. The bubble turns to cloud at ${height(fuel.baseM, ctx.save.units)}, and its condensing water keeps it warmer than the air ${fuel.topM > fuel.baseM ? `up to ${height(fuel.topM, ctx.save.units)}` : 'for no distance at all'}. An updraft of about ${speed(fuel.updraft)}.`;
    if (t.goal === 'fuel' && fuel.cape >= 2500) t.done();
  };
  const groundS = slider('Ground temperature', 20, 38, 1, ground, (v) => deg(v), (v) => { ground = v; if (dew > v) dewS.set((dew = v)); paint(); }, 'parcel');
  const dewS = slider('Dew point', 4, 26, 1, dew, (v) => deg(v), (v) => { dew = Math.min(v, ground); paint(); }, 'dew');
  const g = ask(t, f.controls, {
    goal: 'fuel', options: FUEL_GUESSES, right: 2, button: 'Bring in the damp air', sliders: [groundS, dewS],
    go: () => { dew = FUEL_DAY.dampC; dewS.set(dew); paint(); },
  });
  g.begin();
  paint();
  return f.node;
});

// ---- The cap through a spring day ------------------------------------------
// What the reader should work out: a middling cap makes the worst storm,
// because it holds the bubbles down while the fuel grows and still gives way.

const CAP_GUESSES = ['No cap at all', 'A middling cap', 'A strong cap'] as const;

export const capDayFigure = figure(['cap'], (_ctx, t) => {
  const [W, H, EARTH] = [400, 296, 278];
  const f = LOOK.frame(W, H, 4);
  const clock = (h: number) => `${Math.floor(h) % 12 === 0 ? 12 : Math.floor(h) % 12}${h % 1 ? `:${String(Math.round((h % 1) * 60)).padStart(2, '0')}` : ''} ${h < 12 ? 'a.m.' : 'p.m.'}`;
  const a = axes(LOOK, {
    x: 46, y: 32, w: 342, h: 130,
    across: { from: 5, to: 20, marks: [6, 9, 12, 15, 18].map((h) => [h, clock(h)] as const) },
    up: { from: 14, to: 38, marks: [20, 30].map((c) => [c, deg(c)] as const), name: 'ground temperature' },
  });
  const hours = Array.from({ length: 61 }, (_, i) => 5 + i / 4);
  const day = hours.map((h): Pt => [h, dayGroundC(h)]);
  let cap = 0;
  const under = svg('g');
  const g = svg('g');
  f.svg.append(bands(W, EARTH), ...a.ground, under, a.curve(day, COL.parcel, 2.6), earth(W, EARTH, H), g);
  const paint = () => {
    if (q.asking()) {
      redraw(under);
      redraw(g, LOOK.ink(a.X(14.6), a.Y(28), 'the ground warms, then cools', { anchor: 'middle', color: LOOK.deep(COL.parcel) }), LOOK.soft(W / 2, 232, 'the sky over the Plains that day', { anchor: 'middle' }));
      f.readout.textContent = 'A spring day on the Plains: damp air near the ground, cold air high up, plenty of fuel. A cap, a warm layer overhead, holds bubbles down until the ground is hot enough. Which cap makes the worst storm?';
      return;
    }
    const need = breakC(cap);
    const br = capBreak(cap);
    const until = br?.hour ?? 20;
    const held = hours.filter((h) => h <= until);
    const x = br ? a.X(br.hour) : 0;
    redraw(under, a.between([[5, need], [until, need]], held.map((h): Pt => [h, Math.min(need, dayGroundC(h))]), COL.env, 0.16));
    redraw(g,
      level(46, 388, a.Y(need), LOOK.deep(COL.env)),
      LOOK.ink(br ? x + 9 : a.X(5.4), a.Y(need) + 15, cap === 0 ? 'bubbles rise' : br ? 'breaks the cap' : 'needed to break the cap', { color: LOOK.deep(COL.env) }),
      ...(br ? [
        line(x, a.Y(br.groundC), x, EARTH, COL.red, 1.3),
        a.dot(br.hour, br.groundC, COL.red, 5.5),
        ...(cap > 0
          ? [heap(x + 30, EARTH - 7, 74, 15, 6), anvil(x + 30, EARTH - 84, x + 2, x + 74, 13, 13), heap(x + 92, EARTH - 7, 52, 12, 4), heap(x + 116, EARTH - 7, 24, 11, 9)]
          : [0, 1, 2, 3, 4, 5].map((i) => heap(x + 24 + i * 42, EARTH - 7, 17 + (i % 3) * 6, 18, 3 + i))),
        LOOK.ink(x - 8, 218, cap > 0 ? 'a few' : 'many', { anchor: 'end' }),
        LOOK.ink(x - 8, 233, cap > 0 ? 'towering storms' : 'showers', { anchor: 'end' }),
        LOOK.soft(x - 8, 249, `from ${clock(br.hour)}`, { anchor: 'end' }),
      ] : [LOOK.ink(W / 2, 226, 'the cap holds all day', { anchor: 'middle' }), LOOK.soft(W / 2, 242, 'hot, hazy, no storms', { anchor: 'middle' })]),
    );
    if (q.picked() >= 0) q.mark();
    f.readout.textContent = !br
      ? 'The cap is too warm for even the afternoon’s hottest bubbles. The fuel sits there unused, and the day ends without a storm.'
      : cap === 0
        ? `With no cap, bubbles rise from ${clock(br.hour)}, as soon as the ground warms. Heaps sprout everywhere, and the fuel, ${br.fuel.cape.toLocaleString('en-US')} J/kg so far, is spent in many ordinary showers.`
        : `The cap holds every bubble down until ${clock(br.hour)}, while the fuel grows to ${br.fuel.cape.toLocaleString('en-US')} J/kg. Then it gives in a few places at once, and all that fuel goes into a few towering storms.`;
    if (t.goal === 'cap' && br && cap >= 1) t.done();
  };
  const capS = slider('Cap', 0, 4, 0.5, cap, (v) => (v ? `${v} °C warmer than the air below` : 'none'), (v) => { cap = v; paint(); }, 'env');
  const q = ask(t, f.controls, { goal: 'cap', options: CAP_GUESSES, right: 1, button: 'Run the day', sliders: [capS], go: paint });
  q.begin();
  paint();
  return f.node;
});

// ---- Shear sorts the storms ---------------------------------------------------
// What the reader should work out: the same fuel gives a short storm in even
// wind and a long one in sheared wind, by where the rain falls against the
// updraft. Heights are true: one scale for the wind and the storm.

const KINDS: Record<StormKind, readonly [string, string]> = {
  none: ['No storm', 'The bubbles hardly rise.'],
  shower: ['A shower', 'Heaps that rain briefly and fade.'],
  single: ['A single storm', 'Its rain falls straight back down through its own updraft and chokes it. It rains itself out within the hour.'],
  multicell: ['A cluster', 'Each storm’s cold outflow lifts new bubbles where fresh warm air blows in. New towers grow on one side as old ones die on the other: hours of storms.'],
  line: ['A line', 'Not much fuel, but a strong wind: the storms join along their gust fronts into a squall line that marches along for hours.'],
  supercell: ['A supercell', 'The updraft leans away from its rain, so nothing chokes it, and the turning wind sets it spinning. One storm can last four hours, with the biggest hail and the strongest tornadoes.'],
};

/** How long each kind lasts, which is what the question asks. */
const LASTS: Record<StormKind, string> = { none: '', shower: 'under an hour', single: 'under an hour', multicell: 'for hours', line: 'for hours', supercell: '4 hours or more' };

const SHEAR_GUESSES = ['Dies sooner: the wind tears it apart', 'Much the same', 'Lasts far longer'] as const;

export const stormSorterFigure = figure(['supercell'], (_ctx, t) => {
  // A flash card starts from fuel of its own.
  const fuel = t.card ? oneOf(startRng(t), [1500, 2000, 2500, 3000, 3500]) : 2500;
  const [W, H, GROUND] = [400, 262, 226];
  const KM = 14;
  const f = LOOK.frame(W, H, 4, LOOK.dusk);
  const base = GROUND - 1.6 * KM;
  let cape = fuel;
  let shear = 10;
  const g = svg('g');
  f.svg.append(...dusklight(W, GROUND), earth(W, GROUND, H), g);
  const under = (x: number, text: string, sub = '') => [LOOK.cream(x, GROUND + 16, text, { anchor: 'middle' }), ...(sub ? [LOOK.pale(x, GROUND + 30, sub, { anchor: 'middle' })] : [])];
  /** One storm: a tower leaning by `lean` at the top, its anvil if it is tall, and its rain. */
  const storm = (x: number, lean: number, tall: number, s: number, rain: readonly [number, number], opacity = 1) => {
    const depth = tall * s;
    return svg('g', { opacity },
      rainfall(rain[0], rain[1], base - 2, GROUND - 1, { color: NIGHT.rain, slant: -3 }),
      tower(x, base, depth, 26 * s, lean, 6),
      ...(depth > 95 ? [anvil(x + lean, base - depth, x + lean - 46 * s, x + lean + 84 * s, 22 * s, 18)] : []));
  };
  const paint = () => {
    const kind = stormKind(cape, shear);
    const tall = Math.min(156, 40 + cape / 21);
    const lean = Math.min(92, shear * 1.05);
    const parts: SVGElement[] = [];
    if (kind === 'none') parts.push(heap(150, base, 14, 24, 4), ...under(150, 'flat little heaps'));
    else if (kind === 'shower') parts.push(rainfall(138, 162, base - 2, GROUND - 1, { color: NIGHT.rain }), heap(150, base, 44, 26, 4), ...under(150, 'a brief shower'));
    else if (kind === 'single') {
      parts.push(storm(172, lean, tall, 1.2, [164, 198]),
        gust(158, GROUND - 6, 160 + lean * 0.5, base - tall * 0.62, NIGHT.parcel, 6, INK.ink),
        gust(184 + lean * 0.5, base - tall * 0.62, 184, GROUND - 6, COL.ice, 6, INK.cream),
        ...under(180, 'its rain falls into its own updraft'));
    } else if (kind === 'multicell' || kind === 'line') {
      const three = [[64, 0.62, 0.62], [148, 1, 1], [232, 0.62, 1]] as const;
      three.forEach(([x, s, o], i) => parts.push(storm(x, lean * s * 0.7, tall, s, i === 2 && kind === 'multicell' ? [x, x - 1] : [x + 4, x + 30 * s], o)));
      parts.push(gust(286, GROUND - 6, 240, base - 26, NIGHT.parcel, 5, INK.ink));
      parts.push(...(kind === 'line' ? under(150, 'storms joined in a line') : [...under(62, 'dying'), ...under(150, 'at its height'), ...under(250, 'new growth')]));
    } else {
      const x = 104;
      const [mid, midY] = [x + lean * 0.42, base - tall * 0.42];
      parts.push(rainfall(x + lean + 26, x + lean + 82, base - tall * 1.15 + 20, base - 4, { color: NIGHT.rain, slant: -10, opacity: 0.4 }), storm(x, lean, tall, 1.15, [x + lean + 18, x + lean + 74]),
        flow(bend([x - 44, GROUND - 6], [x + 4, GROUND - 8], [x + lean * 0.78, base - tall * 0.78]), NIGHT.parcel, 7, INK.ink),
        svg('ellipse', { cx: mid, cy: midY, rx: 36, ry: 10, fill: 'none', stroke: INK.ink, 'stroke-width': 5, opacity: 0.4 }),
        svg('path', { d: `M${mid - 34},${midY - 4} A36,10 0 1 0 ${mid + 34},${midY - 4}`, fill: 'none', stroke: NIGHT.env, 'stroke-width': 3 }),
        svg('path', { d: `M${mid + 28},${midY - 3} L${mid + 35},${midY - 12} L${mid + 40},${midY - 1}Z`, fill: NIGHT.env }),
        words(12, midY - 16, 'the updraft', { color: NIGHT.env }), words(12, midY - 1, 'turns', { color: NIGHT.env }),
        ...under(66, 'warm air in'), ...under(x + lean + 60, 'rain falls clear of it'));
    }
    // The wind at three heights: the change with height is the shear.
    const winds = [0, 3, 6].flatMap((km) => {
      const y = GROUND - 8 - km * KM;
      return [gust(322, y, 322 + 12 + shear * (km / 6) * 0.56, y, INK.cream, 3.4, INK.ink), LOOK.pale(390, y - 7, km ? `${km} km up` : 'at the ground', { anchor: 'end' })];
    });
    redraw(g, ...parts, ...winds, LOOK.cream(390, GROUND - 8 - 6 * KM - 26, 'wind', { anchor: 'end' }), LOOK.cream(12, 26, KINDS[kind][0], { as: 'title' }), LOOK.pale(12, 43, LASTS[kind]));
    if (q.asking()) {
      f.readout.textContent = `${KINDS[kind][1]} Now the same fuel, but the wind 6 km up blows 80 km/h faster than the wind at the ground. The storm…`;
      return;
    }
    if (q.picked() >= 0 && shear === 80 && cape === fuel) tellCard(t, q.mark());
    f.readout.textContent = KINDS[kind][1];
    if (t.goal === 'supercell' && kind === 'supercell') t.done();
  };
  const capeS = slider('Fuel', 0, 4000, 250, cape, (v) => `${v.toLocaleString('en-US')} J/kg`, (v) => { cape = v; paint(); }, 'parcel');
  const shearS = slider('Change in wind, ground to 6 km', 0, 100, 5, shear, (v) => `${v} km/h`, (v) => { shear = v; paint(); }, 'ink');
  const q = ask(t, f.controls, {
    goal: 'supercell', options: SHEAR_GUESSES, right: 2, button: 'Add the wind', sliders: [capeS, shearS],
    go: () => { shear = 80; shearS.set(80); paint(); },
  });
  q.begin();
  paint();
  return f.node;
}, {
  card: {
    front: 'Same fuel, but now the wind 6 km up blows 80 km/h faster than at the ground. What happens to the storm? Guess, then add the wind.',
    back: 'It lasts far longer: the wind changing with height tilts the updraft so its rain falls clear of it, and the updraft can start to turn. That is a supercell.',
  },
});

// ---- A spring sky that will not break --------------------------------------------

/** Where the Plains get their storms: damp air from the Gulf under dry air off the high desert, under the jet stream. */
export const stormRecipeDiagram: FigureFactory = () => {
  const [W, H, GROUND] = [400, 256, 212];
  const d = LOOK.still(W, H);
  const layers: SVGElement[] = [];
  const band = (y0: number, y1: number, color: string, a: number) => {
    const b = blend([0, 0, 1, 0], [[0, color, 0], [0.32, color, a], [1, color, a]]);
    layers.push(b.node, svg('path', { d: `M20,${y0} C140,${y0 - 5} 270,${y0 + 4} 400,${y0} V${y1} C270,${y1 + 4} 140,${y1 - 5} 20,${y1} Z`, fill: b.fill }));
  };
  band(118, 164, COL.warm, 0.42);
  band(164, GROUND + 6, COL.dew, 0.32);
  const mountains = blend([0, 0, 1, 1], [[0, '#8f7fb5'], [1, '#4f4370']]);
  d.svg.append(
    bands(W, 110), ...layers, mountains.node,
    svg('path', { d: `M0,122 L18,104 L30,114 L46,98 L60,120 L74,134 L88,148 L104,176 L128,196 L150,${GROUND} H0Z`, fill: mountains.fill }),
    svg('path', { d: 'M46,98 L60,120 L50,117 L43,121 L38,109Z M18,104 L30,114 L22,115 L12,118 L10,112Z', fill: '#fff6ea', opacity: 0.85 }),
    earth(W, GROUND, H),
    gust(150, 46, 384, 34, COL.env, 12),
    LOOK.ink(390, 66, 'cold air and the jet stream', { anchor: 'end', color: LOOK.deep(COL.env) }),
    LOOK.soft(390, 82, 'high up, from the west', { anchor: 'end' }),
    gust(112, 134, 196, 133, COL.warmInk, 7),
    LOOK.ink(390, 138, 'hot, dry air: the cap', { anchor: 'end', color: LOOK.deep(COL.warmInk) }),
    LOOK.soft(390, 154, 'off the high desert', { anchor: 'end', color: INK.ink }),
    gust(214, 190, 150, 191, COL.dew, 7),
    LOOK.ink(390, 185, 'damp air near the ground', { anchor: 'end', color: LOOK.deep(COL.dew) }),
    LOOK.soft(390, 201, 'from the Gulf of Mexico', { anchor: 'end', color: INK.ink }),
    LOOK.cream(12, GROUND + 17, 'Rockies'), LOOK.cream(250, GROUND + 17, 'the Plains', { anchor: 'middle' }),
    LOOK.pale(12, H - 11, 'west'), LOOK.pale(390, H - 11, 'east', { anchor: 'end' }), LOOK.pale(200, H - 11, 'not to scale', { anchor: 'middle' }),
  );
  return { node: d.node };
};
