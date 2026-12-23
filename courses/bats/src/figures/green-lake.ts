// Lesson N1, Dusk at Green Lake: who flies when and where over a Seattle
// lake after sunset, by the month (live, a time lapse), what the bats over
// the water eat (guess first), and how many insects a colony eats in a
// night (an estimate, live).

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { COL, figure, frame, guessFirst, named, pick, player, slider, big, count, type FigureFactory } from './kit';
import { FOOT, H as DUSK_H, paintDusk, ROW, TX } from './dusk-art';
import { LOOK } from './look';

const W = 400;

// ---- Who flies when -------------------------------------------------------------------------------

export const MONTHS = ['May', 'Late July', 'September', 'January'] as const;

/** Where over the lake a bat hunts. */
export type Where = 'trees' | 'water' | 'sky';

export interface Flyer {
  name: string;
  /** Where its calls end, kHz. */
  call: string;
  where: Where;
  /** Minutes after sunset it first shows over the lake. */
  from: number;
  /** How many to draw in each of MONTHS. */
  n: readonly number[];
}

/** Rounded from bat walks and surveys around Seattle lakes; numbers drawn are a sketch, not a count. */
export const FLYERS: readonly Flyer[] = [
  { name: 'Big brown', call: '25 to 28 kHz', where: 'trees', from: 15, n: [2, 3, 2, 1] },
  { name: 'Silver-haired', call: '25 to 28 kHz', where: 'trees', from: 20, n: [1, 2, 2, 1] },
  { name: 'Yuma myotis', call: 'about 50 kHz', where: 'water', from: 30, n: [3, 8, 5, 0] },
  { name: 'Little brown', call: 'about 40 kHz', where: 'water', from: 32, n: [2, 5, 3, 0] },
  { name: 'Hoary', call: 'about 20 kHz', where: 'sky', from: 45, n: [0, 1, 1, 0] },
];

/** The bats over the lake in `month` (index into MONTHS) at `minute` after sunset. */
export const flying = (month: number, minute: number) =>
  FLYERS.filter((b) => b.n[month] > 0 && minute >= b.from).map((b) => ({ ...b, count: b.n[month] }));

/** How light the sky is, 1 at sunset to 0 at full dark, about 80 minutes later in a Seattle summer. */
export const skyLight = (minute: number): number => Math.max(0, Math.min(1, 1 - minute / 80));

/** Insects over the water, 0 to 1: midges and caddisflies rise from the lake around dusk. */
export const hatch = (month: number, minute: number): number => (month === 3 ? 0 : Math.max(0, Math.min(1, (minute + 10) / 40))) * [0.6, 1, 0.6, 0][month];

// What the reader should be able to work out: which bat to expect from when
// it is and where it flies: along the trees first, low over the water next,
// high and late last. A marquee: a playground, and a record of the evening.
export const duskFigure = figure(['hoary'], (ctx, t) => {
  let month = 1;
  let minute = -5;
  let clock = 0;
  const art: Stage = stage(W, DUSK_H, (c) => paintDusk(c, art, { minute, month, light: skyLight(minute), hatch: hatch(month, minute), clock, out: flying(month, minute), all: FLYERS }));
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  art.svg.append(g);

  const paint = () => {
    const out = flying(month, minute);
    const is = (n: string) => out.some((b) => b.name === n);
    const [cream, pale] = [LOOK.color.cream, LOOK.color.pale];
    redraw(g,
      words(12, 24, minute < 0 ? `${-minute} min before sunset` : `${minute} min after sunset`, { as: 'title' }),
      words(12, 42, MONTHS[month]),
      is('Hoary') ? words(388, 24, 'hoary: high and fast', { anchor: 'end' }) : null,
      out.some((b) => b.where === 'trees') ? words(388, 78, 'big brown and silver-haired', { anchor: 'end' }) : null,
      is('Yuma myotis') ? words(12, FOOT - 9, 'Yuma and little brown, a meter over the water') : null,
      ...FLYERS.flatMap((b, i) => {
        const on = is(b.name);
        return [words(12, ROW(i), `${b.name}, ${b.call.replace('about ', '').replace(' to ', '–')}`, { as: on ? 'name' : 'note', edge: 'none', color: on ? cream : pale })];
      }),
      ...[0, 30, 60].map((m) => words(TX(m), DUSK_H - 4, m ? `+${m} min` : 'sunset', { as: 'note', anchor: 'middle', edge: 'none', color: pale })),
    );
    art.paint();
  };

  const say = () => {
    const out = flying(month, minute);
    const has = (n: string) => out.some((b) => b.name === n);
    const m = MONTHS[month];
    let text: string;
    if (month === 3) text = minute < 15 ? 'January. The Myotis are asleep in torpor, and most nights nothing flies.' : 'On a mild January night a big brown or a silver-haired bat may wake and hunt briefly along the trees. No Myotis: they are deep in torpor.';
    else if (minute < 15) text = `${m}, ${minute < 0 ? 'before sunset' : 'just after sunset'}. Swifts and swallows have the insects. Midges begin to rise from the water.${minute <= -5 ? ' Press Play to run the evening.' : ''}`;
    else if (!has('Yuma myotis')) text = `${m}, ${minute} minutes after sunset. The first bats: big browns and silver-haired bats along the tops of the trees, 10 to 20 m up, calls near 25 to 28 kHz.`;
    else if (!has('Hoary')) text = `${m}, ${minute} minutes. Myotis drop to the water: Yuma and little brown bats skim a metre over the lake, calls ending near 50 and 40 kHz.${month === 1 ? ' This is the busiest month: the pups born in June are flying now.' : ''}${minute >= 60 ? ' No hoary bat tonight: try another month.' : ''}`;
    else text = `${minute} minutes, ${m}: the hoary bat, Washington's largest, fast and high, calling near 20 kHz. Some people can just hear its lowest calls.`;
    f.readout.textContent = text;
    if (has('Hoary')) t.done();
  };

  const air = stir(art.node, ctx, (dt) => { clock += dt; art.flow(); }, 8);
  const months = named(pick(MONTHS, month, (i) => { month = i; paint(); say(); air.wake(); }), 'Month:');

  const time = slider('Minutes after sunset', -10, 70, 1, minute, (v) => `${v}`, (v) => { minute = v; paint(); say(); air.wake(); }, 'ink');
  const play = player(time, ctx, { seconds: 16 });
  f.controls.append(months.node, play.node, time.node);
  paint();
  say();
  return f.node;
});

// ---- What they eat ------------------------------------------------------------------------------

export const PREY = ['Midges', 'Caddisflies', 'Mayflies', 'Moths', 'Beetles', 'Mosquitoes'] as const;

/**
 * How much of each prey turns up in droppings, 0 (rarely) to 3 (most of the
 * diet), rounded from diet studies of these bats over lakes and rivers in
 * British Columbia and Washington. Real shares change by the night and the lake.
 */
export const DIET: Record<string, readonly number[]> = {
  'Yuma myotis': [3, 2, 2, 1, 0, 1],
  'Little brown': [3, 2, 1, 2, 1, 1],
  'Big brown': [0, 1, 0, 2, 3, 0],
};

const LEVEL = ['rarely', 'a little', 'often', 'most'];

// What the reader should be able to work out: bats eat what flies where they
// hunt. Over the lake that is midges and caddisflies, not mosquitoes; higher
// up, a bigger bat takes harder prey.
export const dietFigure = figure(['diet'], (_ctx, t) => {
  const f = LOOK.frame(W, 226, 3);
  const g = svg('g');
  f.svg.append(g);
  let bat = 0;
  const seen = new Set<number>();
  const names = Object.keys(DIET);
  const [x0, w] = [108, 212];
  const paint = () => {
    const vals = open() ? DIET[names[bat]] : null;
    redraw(g,
      LOOK.ink(12, 25, vals ? `${names[bat]}: what turns up in its droppings` : 'What the bats over the water eat'),
      ...[1, 2, 3].map((v) => svg('path', { d: `M${x0 + (v / 3) * w},38 V212`, stroke: LOOK.color.ink, 'stroke-width': 0.8, opacity: 0.18 })),
      ...PREY.flatMap((p, i) => {
        const y = 42 + i * 29;
        const v = vals?.[i] ?? -1;
        return [
          LOOK.ink(x0 - 10, y + 15, p, { anchor: 'end' }),
          svg('rect', { x: x0, y, width: w, height: 20, fill: '#ffffff', opacity: 0.45 }),
          ...(v >= 0
            ? [svg('rect', { x: x0, y, width: Math.max(5, (v / 3) * w), height: 20, fill: COL.moth, opacity: 0.55 + 0.15 * v }), (v === 3 ? LOOK.ink : LOOK.soft)(388, y + 15, LEVEL[v], { anchor: 'end' })]
            : [LOOK.soft(x0 + w / 2, y + 15, '?', { anchor: 'middle' })]),
        ];
      }),
      svg('path', { d: `M${x0},38 V212`, stroke: LOOK.color.ink, 'stroke-width': 1.3 }),
    );
  };
  const bats = named(pick(names, 0, (i) => {
    bat = i;
    seen.add(i);
    paint();
    if (!open()) return;
    f.readout.textContent = i === 2
      ? 'The big brown hunts higher and has heavier jaws: beetles and moths, hard-bodied insects a Myotis would struggle to chew. It eats few midges.'
      : i === 0
        ? 'The Yuma myotis takes midges and caddisflies as they rise off the water, with mayflies when they hatch. Mosquitoes turn up, but as a small share.'
        : 'Little browns take the same aquatic insects, with more moths. A nursing female can eat close to her own weight in a night.';
    if (seen.has(2)) t.done();
  }), 'Bat:');
  for (const b of bats.buttons) b.disabled = true;
  f.controls.append(bats.node);
  const open = guessFirst(t, f, {
    ask: 'The small bats skimming a metre over the lake at dusk: what makes up most of their diet?',
    options: ['Mosquitoes', 'Midges and caddisflies', 'Moths', 'Beetles'],
    answer: 1,
    sliders: [],
    buttons: bats.buttons,
    hidden: [bats.node],
    after: () => { seen.add(0); paint(); f.readout.textContent = 'Mostly midges, small non-biting flies that rise from the lake bottom in huge numbers, and caddisflies. Now tap Big brown, a bat that hunts above the trees.'; },
  });
  paint();
  return f.node;
});

// ---- A colony's night (an estimate) ---------------------------------------------------------------

/** Rough fresh masses of single insects, milligrams. */
export const INSECT_MG: Record<string, number> = { Midge: 2, Mosquito: 2.5, Caddisfly: 10, Moth: 40 };

const plural = (name: string): string => ({ Mosquito: 'mosquitoes', Caddisfly: 'caddisflies' })[name] ?? `${name.toLowerCase()}s`;

/** Insects eaten in a night by `bats` bats of `grams` each, each eating `share` (0 to 1) of its weight in insects of `mg` milligrams. */
export const insectsPerNight = (bats: number, grams: number, share: number, mg: number): number => (bats * grams * share * 1000) / mg;

// What the reader should be able to work out: the count follows from three
// things, the weight of bats, the share of it they eat, and how little one
// insect weighs. A million takes only a few hundred bats on midges.
export const colonyFigure = figure(['million'], (_ctx, t) => {
  const f = LOOK.frame(W, 244, 3);
  const g = svg('g');
  f.svg.append(g);
  let bats = 100;
  let share = 0.5;
  let prey = 'Midge';
  const grams = 8;
  const good = LOOK.deep(COL.good);
  const paint = () => {
    const n = insectsPerNight(bats, grams, share, INSECT_MG[prey]);
    const perBat = n / bats;
    const filled = Math.min(100, Math.floor(n / 10000));
    const [foot, tall] = [174, 122];
    redraw(g,
      LOOK.ink(12, 25, 'One little brown bat'),
      ...[0, 2, 4, 6, 8].map((q) => svg('path', { d: `M30,${foot - (q / 8) * tall} H154`, stroke: LOOK.color.ink, 'stroke-width': q ? 0.8 : 1.3, opacity: q ? 0.17 : 0.8 })),
      ...[0, 4, 8].map((q) => LOOK.soft(25, foot - (q / 8) * tall + 4, `${q}`, { anchor: 'end' })),
      svg('rect', { x: 42, y: foot - tall, width: 42, height: tall, fill: COL.bat }),
      svg('rect', { x: 102, y: foot - tall * share, width: 42, height: tall * share, fill: COL.fat }),
      LOOK.ink(63, foot + 19, `${grams} g bat`, { anchor: 'middle' }),
      LOOK.ink(128, foot + 19, `${(grams * share).toFixed(1)} g food`, { anchor: 'middle' }),
      LOOK.soft(12, 220, 'about'), LOOK.ink(48, 220, `${big(perBat)} ${plural(prey)}`),
      LOOK.soft(12, 235, 'a night'),
      LOOK.ink(200, 25, 'The colony'), LOOK.soft(200, 41, 'a square is 10,000 insects'),
      ...Array.from({ length: 100 }, (_, i) => svg('rect', { x: 200 + (i % 10) * 18.9, y: 50 + Math.floor(i / 10) * 14, width: 16.4, height: 11.5, rx: 2, fill: i < filled ? COL.moth : '#ffffff', opacity: i < filled ? 1 : 0.55 })),
      LOOK.ink(200, 216, `${n >= 1e6 ? '✓ ' : ''}${count(n)} a night`, { as: 'title', color: n >= 1e6 ? good : LOOK.color.ink }),
      LOOK.soft(200, 235, `${count(n * 150)} in 150 summer nights`),
    );
    f.readout.textContent = n >= 1e6
      ? `${big(bats)} bats eating ${Math.round(share * 100)}% of their weight in ${plural(prey)}: ${count(n)} insects, ${sig1(bats * grams * share / 1000)} kg, in one night.`
      : `${big(bats)} bats, each eating ${(grams * share).toFixed(1)} g of ${plural(prey)}: ${count(n)} insects in a night. ${prey === 'Moth' ? 'A moth weighs as much as twenty midges, so the count falls.' : 'Raise the colony or what each eats to fill all 100 squares.'}`;
    if (n >= 1e6) t.done();
  };
  const sig1 = (v: number) => (v < 10 ? v.toFixed(1) : String(Math.round(v)));
  const colony = slider('Colony', { steps: [20, 50, 100, 200, 300, 500, 1000], value: bats, show: (v) => `${v} bats`, onInput: (v) => { bats = v; paint(); }, color: 'bat' });
  const eat = slider('Eaten each night', 20, 100, 5, share * 100, (v) => `${v}% of her weight`, (v) => { share = v / 100; paint(); }, 'fat');
  const kind = named(pick(Object.keys(INSECT_MG), 0, (i) => { prey = Object.keys(INSECT_MG)[i]; paint(); }), 'Insect:');
  f.controls.append(kind.node, colony.node, eat.node);
  paint();
  return f.node;
});

export const FIGS: Record<string, FigureFactory> = {
  'gl-dusk': duskFigure,
  'gl-diet': dietFigure,
  'gl-colony': colonyFigure,
};

