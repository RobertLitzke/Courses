// Lesson 9, Blood, nectar and fruit: why a gift of blood costs a vampire bat
// less time than it gives (a still), a roost of vampires sharing or not
// sharing over a year, and fruit bats' seeds regrowing a cleared patch.

import { svg } from 'didactics/dom';
import { arrow, redraw } from 'didactics/draw';
import { makeRng, shuffle } from 'didactics/rng';
import { COL, figure, guessFirst, named, pick, player, slider, toggles, type FigureFactory } from './kit';
import { LOOK } from './look';
import { chart, key } from './parts';
import { seedFigure } from './seeds';

const W = 400;

// ---- How a vampire starves ------------------------------------------------------------------------

/**
 * An illustrative weight curve for a common vampire bat after a full meal:
 * 42 g just fed, falling quickly at first (it sheds the meal's water and
 * burns the blood) and then more slowly toward about 25 g. It reaches
 * `STARVE_GRAMS` 60 hours after the meal, which is about when an unfed
 * vampire dies (Wilkinson 1984).
 */
export const VAMPIRE = { fed: 42, floor: 25, tau: 24, hours: 60 } as const;

/** Weight in grams `h` hours after a full meal. */
export const weightAt = (h: number): number => VAMPIRE.floor + (VAMPIRE.fed - VAMPIRE.floor) * Math.exp(-h / VAMPIRE.tau);

/** The weight at which the bat starves. */
export const STARVE_GRAMS = weightAt(VAMPIRE.hours);

/** How many hours after a full meal the bat weighs `g` grams (0 if heavier than just fed). */
export const hoursAt = (g: number): number => (g >= VAMPIRE.fed ? 0 : -VAMPIRE.tau * Math.log((g - VAMPIRE.floor) / (VAMPIRE.fed - VAMPIRE.floor)));

/**
 * A gift of `grams` of blood from a donor `donorH` hours after its meal to a
 * bat `takerH` hours after its last one: the hours of life the donor loses
 * and the hours the taker gains.
 */
export function gift(donorH: number, takerH: number, grams = 5): { lost: number; gained: number } {
  const lost = hoursAt(weightAt(donorH) - grams) - donorH;
  const gained = takerH - hoursAt(weightAt(takerH) + grams);
  return { lost, gained };
}

/**
 * What the reader should be able to work out: the same 5 g is worth more time
 * to a hungry bat than it costs a fed one, because weight falls fast after a
 * meal and slowly later. Each gift is drawn as a step: 5 g up or down, then
 * across to where the curve is that weight.
 */
export const hoursStill = () => {
  const s = LOOK.still(W, 270);
  const ax = chart({
    x: 38, y: 34, w: 350, h: 180,
    across: { from: 0, to: 66, marks: [0, 12, 24, 36, 48, 60], name: 'hours since its last meal' },
    up: { from: 23, to: 44, marks: [25, 30, 35, 40], name: 'weight, grams' },
  });
  const [donor, taker, grams] = [2, 48, 5];
  const g = gift(donor, taker);
  const cost = LOOK.deep(COL.cost);
  /** 5 g up or down from the curve at `h`, then across to the curve again, with an arrowhead there. */
  const step = (h: number, to: number, color: string) => {
    const [y0, y1] = [ax.Y(weightAt(h)), ax.Y(weightAt(to))];
    const way = to > h ? 1 : -1;
    const x = ax.X(to);
    return [
      svg('path', { d: `M${ax.X(h)},${y0} V${y1} H${x - way * 6}`, fill: 'none', stroke: color, 'stroke-width': 2.6, 'stroke-linejoin': 'round' }),
      svg('path', { d: `M${x - way * 11},${y1 - 5.5} L${x - way * 2},${y1} L${x - way * 11},${y1 + 5.5} Z`, fill: color }),
      ax.dot(h, weightAt(h), COL.bat, 5.5),
    ];
  };
  const mid = (a: number, b: number) => ax.X((a + b) / 2);
  const [dTo, tTo] = [donor + g.lost, taker - g.gained];
  s.svg.append(
    ...ax.ground,
    svg('rect', { x: ax.X(60), y: 34, width: ax.X(66) - ax.X(60), height: 180, fill: COL.bad, opacity: 0.18 }),
    LOOK.ink(388, 26, 'starves', { anchor: 'end', color: LOOK.deep(COL.bad) }),
    ax.curve(Array.from({ length: 133 }, (_, h) => [h / 2, weightAt(h / 2)] as const), COL.blood, 3),
    ...step(donor, dTo, COL.cost),
    ...step(taker, tTo, LOOK.deep(COL.fat)),
    // The donor, just fed, on the steep part: 5 g moves it a few hours on.
    LOOK.ink(ax.X(donor) + 40, ax.Y(weightAt(donor)) - 2, 'donor, just fed, gives 5 g:'),
    LOOK.ink(ax.X(donor) + 40, ax.Y(weightAt(donor)) + 14, `${Math.round(g.lost)} hours nearer starving`, { color: cost }),
    LOOK.ink(mid(donor, dTo), ax.Y(weightAt(dTo)) + 17, `${Math.round(g.lost)} h`, { anchor: 'middle', color: cost }),
    // The hungry bat, on the flat part: the same 5 g moves it back most of a day.
    LOOK.ink(ax.X(58), ax.Y(weightAt(tTo)) - 30, `hungry bat takes ${grams} g:`, { anchor: 'end' }),
    LOOK.ink(ax.X(58), ax.Y(weightAt(tTo)) - 14, `${Math.round(g.gained)} hours further from starving`, { anchor: 'end', color: LOOK.deep(COL.fat) }),
    LOOK.ink(mid(taker, tTo) + 26, ax.Y(weightAt(tTo)) + 17, `${Math.round(g.gained)} h`, { anchor: 'middle', color: LOOK.deep(COL.fat) }),
    LOOK.ink(ax.X(taker) + 7, ax.Y((weightAt(taker) + weightAt(tTo)) / 2) + 4, '5 g', { color: LOOK.deep(COL.fat) }),
    LOOK.soft(38, 262, 'an illustrative curve'),
  );
  return { node: s.node };
};

// ---- A roost over a year --------------------------------------------------------------------------

export type ShareRule = 'never' | 'kin' | 'payback' | 'everyone';
export const RULES: readonly ShareRule[] = ['never', 'kin', 'payback', 'everyone'];
const RULE_NAMES = ['Never', 'Kin only', 'Pay back', 'Everyone'];

/** Chance that a bat fails to find blood on a night: about 1 in 14 adults, 1 in 3 young (Wilkinson 1984). */
export const FAIL = { adult: 0.07, young: 0.33 } as const;

/** One bat in the roost: its family (a mother line), whether it is young, and whether it cheats. */
export interface Vampire { family: number; young: boolean; cheat: boolean }

/** Six families of five: four adult females and one young each. With cheats, one adult in each family never gives. */
export function roostOf(cheats: boolean): Vampire[] {
  const out: Vampire[] = [];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 5; k++) out.push({ family: f, young: k === 4, cheat: cheats && k === 3 });
  return out;
}

export interface Night {
  alive: boolean[];
  /** Bats that failed to feed tonight. */
  hungry: boolean[];
  /** Gifts tonight, donor to taker. */
  gifts: [number, number][];
}

/**
 * A roost through `nights` nights under one rule for sharing. Each bat's
 * clock is hours since its last full meal; it dies at 60. A bat that fails
 * tonight begs from roost-mates that fed, one after another, and a donor
 * gives 5 g if the rule lets it, by the weight curve above. Cheats never
 * give. Under "payback" a bat gives to its family's young and to any
 * roost-mate that has given to it within the last `MEMORY` nights; the roost
 * starts with a history, every bat counting as having given to every other.
 */
/** How many nights a bat remembers a gift, under the pay back rule. */
export const MEMORY = 120;

export function year(rule: ShareRule, cheats: boolean, seed: number, nights = 365): Night[] {
  const rng = makeRng(seed);
  const bats = roostOf(cheats);
  const n = bats.length;
  const since = bats.map(() => 0);
  const alive = bats.map(() => true);
  // gave[a][b]: the last night a gave to b.
  const gave = bats.map(() => bats.map(() => 0));
  const out: Night[] = [{ alive: alive.slice(), hungry: bats.map(() => false), gifts: [] }];
  for (let night = 1; night <= nights; night++) {
    const hungry = bats.map(() => false);
    const gifts: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      if (!alive[i]) continue;
      since[i] += 24;
      if (since[i] >= VAMPIRE.hours) {
        alive[i] = false;
        continue;
      }
      if (rng() < (bats[i].young ? FAIL.young : FAIL.adult)) hungry[i] = true;
      else since[i] = 0;
    }
    if (rule !== 'never') {
      const order = shuffle(Array.from({ length: n }, (_, i) => i), rng);
      for (const i of order) {
        if (!alive[i] || !hungry[i]) continue;
        // It asks roost-mates that fed tonight, in no particular order.
        const fed = shuffle(order.filter((j) => j !== i && alive[j] && !hungry[j]), rng);
        for (const j of fed) {
          if (rule === 'kin' && bats[j].family !== bats[i].family) continue;
          const ownYoung = bats[i].young && bats[i].family === bats[j].family;
          if (rule === 'payback' && !ownYoung && night - gave[i][j] > MEMORY) continue;
          if (bats[j].cheat) continue;
          if (since[j] > 12) continue;
          const g = gift(since[j], since[i]);
          since[j] += g.lost;
          since[i] -= g.gained;
          gifts.push([j, i]);
          gave[j][i] = night;
          break;
        }
      }
    }
    out.push({ alive: alive.slice(), hungry, gifts });
  }
  return out;
}

/** Share of the honest adults and of the cheats alive after a year, averaged over `runs` roosts. */
export function survival(rule: ShareRule, cheats: boolean, runs = 40): { honest: number; cheats: number; young: number } {
  let h = 0, hn = 0, c = 0, cn = 0, y = 0, yn = 0;
  for (let s = 1; s <= runs; s++) {
    const bats = roostOf(cheats);
    const last = year(rule, cheats, s * 7919).at(-1)!;
    bats.forEach((b, i) => {
      const a = last.alive[i] ? 1 : 0;
      if (b.young) { y += a; yn++; } else if (b.cheat) { c += a; cn++; } else { h += a; hn++; }
    });
  }
  return { honest: h / hn, cheats: cn ? c / cn : 0, young: y / yn };
}

/** A roosting bat, wings folded, hanging head down with its middle at (x, y). */
const roosting = (x: number, y: number, k: number, fill: string, edge: string, w: number): SVGElement =>
  svg('path', { d: 'M0,-10 C6,-9 8,0 5,6 L5.4,12 L1.8,9.4 Q0,10.2 -1.8,9.4 L-5.4,12 L-5,6 C-8,0 -6,-9 0,-10 Z', transform: `translate(${x} ${y}) scale(${k})`, fill, stroke: edge, 'stroke-width': w / k, 'stroke-linejoin': 'round' });

// What the reader should be able to work out: sharing keeps nearly every bat
// alive, and only a rule that remembers who gave can share without feeding
// the cheats.
export const shareFigure = figure(['cheats'], (ctx, t) => {
  const f = LOOK.frame(W, 286, 6);
  const g = svg('g');
  f.svg.append(g);
  let rule: ShareRule = 'never';
  let cheats = false;
  let night = 0;
  const runs = new Map<string, Night[]>();
  const means = new Map<string, ReturnType<typeof survival>>();
  const key2 = () => `${rule}${cheats}`;
  const run = () => {
    if (!runs.has(key2())) runs.set(key2(), year(rule, cheats, 7919));
    return runs.get(key2())!;
  };
  const mean = () => {
    if (!means.has(key2())) means.set(key2(), survival(rule, cheats));
    return means.get(key2())!;
  };
  const ax = chart({
    x: 224, y: 52, w: 156, h: 158,
    across: { from: 0, to: 365, marks: [0, 120, 240, 365], name: 'nights' },
    up: { from: 0, to: 1, marks: [[0, '0%'], [0.5, '50%'], [1, '100%']], name: 'adults alive' },
  });
  // The roost: a row for each family, the young bat at the end of its row.
  const at = (i: number) => [24 + (i % 5) * 33, 56 + Math.floor(i / 5) * 31] as const;
  const paint = () => {
    const nights = run();
    const now = nights[night];
    const bats = roostOf(cheats);
    const honest = bats.map((b, i) => (!b.cheat && !b.young ? i : -1)).filter((i) => i >= 0);
    const cheatIds = bats.map((b, i) => (b.cheat ? i : -1)).filter((i) => i >= 0);
    const share = (ids: number[], k: number) => (ids.length ? ids.filter((i) => nights[k].alive[i]).length / ids.length : 0);
    const upTo = nights.slice(0, night + 1);
    const pts = (ids: number[]) => upTo.map((_, k) => [k, share(ids, k)] as const).filter((_, k) => k % 3 === 0 || k === night);
    const gifts = now.gifts.map(([a, b]) => {
      const [x1, y1] = at(a);
      const [x2, y2] = at(b);
      const d = Math.hypot(x2 - x1, y2 - y1) || 1;
      return arrow(x1 + ((x2 - x1) / d) * 10, y1 + ((y2 - y1) / d) * 10, x2 - ((x2 - x1) / d) * 12, y2 - ((y2 - y1) / d) * 12, COL.blood, 2.6);
    });
    redraw(g,
      LOOK.ink(12, 25, `Night ${night}`, { as: 'title' }),
      LOOK.soft(176, 25, `${now.alive.filter(Boolean).length} of 30 alive`, { anchor: 'end' }),
      // The beam each family hangs from.
      ...[0, 1, 2, 3, 4, 5].map((r) => svg('path', { d: `M12,${44.5 + r * 31} H172`, stroke: COL.rock, 'stroke-width': 2, opacity: 0.55, 'stroke-linecap': 'round' })),
      ...bats.map((b, i) => {
        const [x, y] = at(i);
        if (!now.alive[i]) return svg('path', { d: `M${x - 5},${y - 5} l10,10 m0,-10 l-10,10`, stroke: LOOK.color.soft, 'stroke-width': 1.8, 'stroke-linecap': 'round', opacity: 0.75 });
        const k = b.young ? 0.72 : 1;
        return roosting(x, y - (b.young ? 2 : 0), k, b.cheat ? LOOK.paper[0] : COL.bat, now.hungry[i] ? COL.cost : COL.bat, now.hungry[i] ? 3.4 : 1.6);
      }),
      ...gifts,
      ...ax.ground,
      ax.curve(pts(honest), COL.bat, 2.8),
      cheats ? ax.curve(pts(cheatIds), COL.noise, 2.6, '6 4') : null,
      LOOK.soft(12, 243, 'a row is a family, the'), LOOK.soft(12, 257, 'small one its young'),
      ...key(12, 278, [
        { text: 'honest', color: COL.bat },
        ...(cheats ? [{ text: 'cheats, hollow', color: COL.noise, as: 'dash' as const }] : []),
        { text: 'unfed', color: COL.cost, as: 'ring' },
        { text: 'gift of blood', color: COL.blood },
      ], { gap: 7 }),
    );
    if (!open()) return;
    const m = mean();
    const pct = (v: number) => `${Math.round(v * 100)}%`;
    const head = `${RULE_NAMES[RULES.indexOf(rule)]}, night ${night}: ${now.alive.filter(Boolean).length} of 30 alive, ${now.gifts.length} gift${now.gifts.length === 1 ? '' : 's'} tonight.`;
    const end = night === 0
      ? ' Press Play to run the year.'
      : night < 365
      ? ' Play on to the end of the year.'
      : ` Averaged over 40 roosts a year: ${pct(m.honest)} of honest adults survive${cheats ? `, ${pct(m.cheats)} of cheats` : ''}, ${pct(m.young)} of young.${rule === 'never' ? ' Two missed nights in a row kill a bat.' : rule === 'everyone' && cheats ? ' The cheats take and never pay, and do as well as anyone.' : rule === 'payback' && cheats ? ' Once the old debts run out, no bat gives to a cheat, and a cheat starves as if nobody shared.' : rule === 'kin' ? ' Families keep their own alive, cheats included.' : ''}`;
    f.readout.textContent = head + end;
    if (night >= 365 && rule === 'payback' && cheats && m.cheats < m.honest) t.done();
  };
  const rules = named(pick(RULE_NAMES, 0, (i) => { rule = RULES[i]; paint(); }), 'Rule:');
  const cheatChip = toggles(['Add six cheats'], [false], (on) => { cheats = on[0]; paint(); });
  const ns = slider('Night', 0, 365, 1, night, (v) => `${v}`, (v) => { night = v; paint(); }, 'bat');
  const play = player(ns, ctx, { seconds: 14 });
  f.controls.append(rules.node, cheatChip.node, play.node, ns.node);
  const open = guessFirst(t, f, {
    ask: 'On any night about one adult vampire in fourteen fails to find blood, and two hungry nights in a row kill it. If no bat ever shared, how many adults would still be alive after a year?',
    options: ['Nearly all', 'About half', 'Fewer than one in five'],
    answer: 2,
    sliders: [ns],
    buttons: [...rules.buttons, ...cheatChip.buttons],
    hidden: [rules.node, cheatChip.node, play.node],
    after: () => paint(),
  });
  paint();
  return f.node;
});

export { cover, PATCH, seedRate } from './seeds';

export const FIGS: Record<string, FigureFactory> = {
  'vampire-hours': hoursStill,
  'vampire-share': shareFigure,
  'seed-rain': seedFigure,
};
