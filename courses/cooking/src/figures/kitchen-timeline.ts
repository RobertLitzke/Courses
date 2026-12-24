// Lessons 25 and 27: one cook, several dishes. Each dish is a block of
// hands-on work (chopping, frying a paste, slicing), then a stretch that
// cooks on its own (simmering, roasting, resting, pickling), then a short
// finish by hand. The cook's hands do one thing at a time; the passive
// stretches run side by side. The reader chooses the order in which the cook
// starts the dishes, and in dinner mode whether a flavour base is ready in the
// fridge, and the timeline shows when everything is on the table.
//
// The schedule is a simple rule, not an optimiser: whenever the cook's hands
// are free, a dish that has finished cooking on its own gets its finish
// first, and otherwise the next dish in the reader's order is started. Hands-on
// work is never interrupted. The minutes are round figures from the lessons'
// recipes.
//
// What it is for: working out that the longest dish starts first, because
// hands do one job at a time while pots look after themselves. Before the
// guess each dish's own times lie side by side from zero, which is what the
// guess is worked out from; after it the bars slide into one cook's plan, the
// order is numbered beside the names, and a dashed line keeps the finish of
// the plan before.
//
// Goals: 'dinner' (lesson 25: the earliest finish any order can reach, which
// needs the ready base) and 'prep' (lesson 27: the earliest finish any order
// can reach).

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { fade } from '../../../../models/diagram-art/src/paint';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { COL, figure, guessFirst } from './kit';
import { dab, LOOK } from './look';

export interface Dish {
  name: string;
  /** Minutes of hands-on work to start it. */
  prep: number;
  /** Minutes it cooks, rests or pickles on its own. */
  cook: number;
  /** Minutes of hands-on work to finish it. */
  finish: number;
  /** What the passive stretch is, for the drawing. */
  wait: string;
}

export interface Slot { dish: number; from: number; to: number; kind: 'prep' | 'cook' | 'finish' }
export interface Plan { slots: Slot[]; done: number[]; end: number }

/** Lay out the dishes in `order` for one cook. */
export function schedule(dishes: readonly Dish[], order: readonly number[]): Plan {
  const slots: Slot[] = [];
  const phase = dishes.map(() => 0); // 0 not started, 1 cooking, 2 waiting for its finish, 3 done
  const ready = dishes.map(() => Infinity);
  const done = dishes.map(() => 0);
  let t = 0;
  let next = 0;
  const settle = (i: number, at: number) => {
    // A dish whose own cooking is over by `at` moves on to its finish.
    if (phase[i] === 1 && ready[i] <= at) phase[i] = dishes[i].finish > 0 ? 2 : 3;
    if (phase[i] === 3 && !done[i]) done[i] = ready[i];
  };
  const start = (i: number) => {
    const d = dishes[i];
    slots.push({ dish: i, from: t, to: t + d.prep, kind: 'prep' });
    t += d.prep;
    if (d.cook > 0) slots.push({ dish: i, from: t, to: t + d.cook, kind: 'cook' });
    ready[i] = t + d.cook;
    phase[i] = 1;
    settle(i, t);
  };
  for (let guard = 0; guard < 100 && phase.some((p) => p < 3); guard++) {
    dishes.forEach((_, i) => settle(i, t));
    const waiting = order.find((i) => phase[i] === 2);
    if (waiting !== undefined) {
      const d = dishes[waiting];
      slots.push({ dish: waiting, from: t, to: t + d.finish, kind: 'finish' });
      t += d.finish;
      phase[waiting] = 3;
      done[waiting] = t;
      continue;
    }
    if (next < order.length) { start(order[next++]); continue; }
    // Hands free and nothing to do: wait for the next dish to finish cooking.
    t = Math.min(...dishes.map((_, i) => (phase[i] === 1 ? ready[i] : Infinity)));
  }
  dishes.forEach((_, i) => settle(i, t));
  return { slots, done, end: Math.max(...done) };
}

function permutations(n: number): number[][] {
  if (n === 0) return [[]];
  return permutations(n - 1).flatMap((p) => Array.from({ length: n }, (_, k) => [...p.slice(0, k), n - 1, ...p.slice(k)]));
}

/** The earliest finish any order reaches. */
export const best = (dishes: readonly Dish[]) => Math.min(...permutations(dishes.length).map((o) => schedule(dishes, o).end));

/** Lesson 25: an egg curry, rice and a kachumber salad, as the recipe lists them. */
export const DINNER: readonly Dish[] = [
  { name: 'Egg curry', prep: 10, cook: 15, finish: 2, wait: 'simmers' },
  { name: 'Rice', prep: 3, cook: 25, finish: 1, wait: 'simmers, then rests' },
  { name: 'Kachumber', prep: 8, cook: 10, finish: 1, wait: 'sits in its salt and lime' },
];
/** The curry's prep when a batch of onion masala is ready in the fridge or freezer. */
export const READY_PREP = 5;

/** Lesson 27: a Sunday prep session, as the plan lists it. */
export const PREP: readonly Dish[] = [
  { name: 'Rice', prep: 3, cook: 25, finish: 1, wait: 'simmers, rests' },
  { name: 'Black beans', prep: 5, cook: 40, finish: 2, wait: 'pressure-cooks' },
  { name: 'Roast squash', prep: 8, cook: 35, finish: 2, wait: 'roasts' },
  { name: 'Tahini sauce', prep: 5, cook: 0, finish: 0, wait: '' },
  { name: 'Pickled onions', prep: 5, cook: 30, finish: 0, wait: 'pickle' },
];

const W = 400;
const X0 = 128;
const X1 = 384;
const TOP = 58;
/** Olive: dark for work by hand, pale for what cooks on its own. */
const HANDS = '#5d6a35';
const ALONE = '#c3cb9d';
/** About how wide words are, to know whether they fit a bar. */
const wide = (words: string) => words.length * 6;
const sayMin = (m: number) => `${Math.round(m)} min`;

export const kitchenTimelineFigure = figure<{ mode?: 'dinner' | 'prep' }>(['dinner', 'prep'], (_ctx, t, o) => {
  const prepMode = o?.mode === 'prep';
  const base = prepMode ? PREP : DINNER;
  const rows = base.length + 1;
  const ROW = prepMode ? 38 : 48;
  const H = TOP + rows * ROW + 38;
  const f = LOOK.frame(W, H, prepMode ? 6 : 5);
  const g = svg('g');
  f.svg.append(g);
  let order = base.map((_, i) => i);
  let readyBase = false;
  let picking: number[] = [];
  let opened = false;
  /** Where each bar was before the last change and where the plan before finished, to slide from and to compare with. */
  let was = new Map<string, readonly [number, number]>();
  let before: number | null = null;
  let k = 1;
  const { ink, soft } = LOOK;

  const dishes = (): Dish[] => base.map((d, i) => (!prepMode && i === 0 && readyBase ? { ...d, prep: READY_PREP } : d));
  const target = prepMode ? best(PREP) : best([{ ...DINNER[0], prep: READY_PREP }, DINNER[1], DINNER[2]]);
  const bestWithout = prepMode ? target : best(DINNER);

  /** Each dish by itself, all from zero: what there is to fit together. */
  const alone = (ds: readonly Dish[]): Slot[] => ds.flatMap((d, dish) => [
    { dish, from: 0, to: d.prep, kind: 'prep' } as Slot,
    ...(d.cook ? [{ dish, from: d.prep, to: d.prep + d.cook, kind: 'cook' } as Slot] : []),
    ...(d.finish ? [{ dish, from: d.prep + d.cook, to: d.prep + d.cook + d.finish, kind: 'finish' } as Slot] : []),
  ]);
  const key = (s: Slot) => `${s.dish} ${s.kind}`;
  const current = (): Slot[] => (opened ? schedule(dishes(), order).slots : alone(dishes()));

  const paint = () => {
    const ds = dishes();
    const plan = schedule(ds, order);
    const span = Math.max(prepMode ? 60 : 45, Math.ceil(plan.end / 5) * 5);
    const tx = (m: number) => X0 + (m / span) * (X1 - X0);
    const ry = (r: number) => TOP + r * ROW;
    const bar = ROW > 40 ? 22 : 20;
    const floor = ry(rows);
    const box = (from: number, to: number, y: number) => { const [a, b, r] = [tx(from), Math.max(tx(from) + 2, tx(to)), Math.min(4, (tx(to) - tx(from)) / 2)]; return `M${a + r},${y} H${b - r} Q${b},${y} ${b},${y + r} V${y + bar - r} Q${b},${y + bar} ${b - r},${y + bar} H${a + r} Q${a},${y + bar} ${a},${y + bar - r} V${y + r} Q${a},${y} ${a + r},${y} Z`; };
    const parts: SVGElement[] = [
      ink(14, 26, prepMode ? 'A Sunday prep session, one cook' : 'Dinner for three dishes, one cook', { as: 'title' }),
      svg('rect', { x: 0, y: ry(0), width: W, height: ROW - 6, fill: fade(HANDS, 0.13) }),
      ink(14, ry(0) + ROW / 2 + 1, 'Your hands'),
    ];
    for (let m = 0; m <= span; m += 5) {
      parts.push(svg('path', { d: `M${tx(m)},${TOP - 4} V${floor}`, stroke: COL.ink, 'stroke-width': m % 15 === 0 ? 1 : 0.7, opacity: m % 15 === 0 ? 0.25 : 0.1 }));
      if (m % 15 === 0) parts.push(soft(tx(m), floor + 17, m + 15 > span ? sayMin(m) : String(m), { anchor: m === span ? 'end' : 'middle' }));
    }
    // The dishes, with the place each has in the order.
    const placed = picking.length ? picking : opened ? order : [];
    ds.forEach((d, i) => {
      const y = ry(i + 1) + 4 + bar / 2;
      const at = placed.indexOf(i);
      parts.push(ink(14, y + 4, d.name));
      if (at >= 0) parts.push(svg('circle', { cx: X0 - 13, cy: y, r: 8.5, fill: COL.you }), ink(X0 - 13, y + 4.3, String(at + 1), { anchor: 'middle', color: '#ffffff' }));
    });
    // Under the bars, where the plan before finished.
    if (opened && before !== null && before !== plan.end && before <= span) parts.push(svg('path', { d: `M${tx(before)},${TOP - 4} V${floor}`, stroke: COL.ink, 'stroke-width': 1.3, 'stroke-dasharray': '4 4' }), soft(tx(before), floor + 32, `before: ${sayMin(before)}`, { anchor: before > span * 0.85 ? 'end' : 'middle' }));
    const slots = opened ? plan.slots : alone(ds);
    for (const s of slots) {
      const [a0, b0] = was.get(key(s)) ?? [s.from, s.to];
      const [from, to] = [a0 + (s.from - a0) * k, b0 + (s.to - b0) * k];
      const y = ry(s.dish + 1) + 4;
      const room = tx(to) - tx(from);
      if (s.kind === 'cook') {
        const words = ds[s.dish].wait;
        const fits = wide(words) < room - 6;
        parts.push(svg('path', { d: box(from, to, y), fill: ALONE, stroke: '#8d9862', 'stroke-width': 1 }));
        parts.push(fits ? soft(tx(from) + 6, y + bar / 2 + 4, words, { color: '#3e4427' }) : soft(Math.max(X0 + 146, tx(to + (s.to === to ? ds[s.dish].finish : 0))), y + bar + 14, words, { anchor: 'end' }));
        continue;
      }
      const shine = room > 34 ? (at: number) => `M${tx(from) + 5},${at + 4} H${tx(to) - 6}` : () => '';
      parts.push(dab(box(from, to, y), HANDS, shine(y)));
      if (room > 16) parts.push(ink(tx(from) + room / 2, y + bar / 2 + 5, String(s.to - s.from), { anchor: 'middle', color: '#fffdf2' }));
      if (opened) parts.push(dab(box(from, to, ry(0) + (ROW - 6 - bar) / 2), HANDS, shine(ry(0) + (ROW - 6 - bar) / 2)));
    }
    if (!opened) parts.push(soft(X0 + 6, ry(0) + ROW / 2 + 1, 'one job at a time'));
    const on = plan.end <= target;
    if (opened) {
      const color = LOOK.deep(on ? COL.good : COL.bad);
      const words = `${on ? '✓ ' : ''}all done at ${sayMin(plan.end)}`;
      parts.push(svg('path', { d: `M${tx(plan.end)},${TOP - 8} V${floor}`, stroke: color, 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
      parts.push(ink(Math.min(tx(plan.end) + 4, X1), TOP - 13, words, { anchor: 'end', color }));
    } else parts.push(soft(X1, TOP - 13, 'each dish by itself, minutes', { anchor: 'end' }));
    redraw(g, ...parts);
    if (!opened) return;
    const busy = ds.reduce((a, d) => a + d.prep + d.finish, 0);
    const named = order.map((i) => ds[i].name.toLowerCase()).join(', then ');
    if (picking.length) f.readout.textContent = `Tap the dishes in the order to start them: ${picking.map((i) => ds[i].name.toLowerCase()).join(', ')} so far.`;
    else if (on) f.readout.textContent = `Started ${named}, everything is ready at ${sayMin(plan.end)}, as early as any order gets. The longest dish went first, and the hands-on work for the rest fitted into its cooking time.`;
    else if (!prepMode && !readyBase && plan.end <= bestWithout) f.readout.textContent = `${sayMin(plan.end)} is the best any order can do with the curry's ${DINNER[0].prep} minutes of chopping and frying onion, ginger and garlic. A batch of onion masala ready in the freezer cuts that to ${READY_PREP}.`;
    else f.readout.textContent = `Started ${named}, everything is ready at ${sayMin(plan.end)}. Your hands are busy for ${busy} minutes of that; the rest is waiting for something that started too late.`;
    if (opened && on) t.done();
  };

  const slide = glide((x) => { k = x; paint(); }, 0.6);
  /** Make a change to the plan, and let the bars slide to where it puts them. */
  const change = (make: () => void) => {
    was = new Map(current().map((s) => [key(s), [s.from, s.to] as const]));
    const end = opened ? schedule(dishes(), order).end : null;
    make();
    if (end !== null && end !== schedule(dishes(), order).end) before = end;
    slide();
  };
  const chips = base.map((d, i) => el('button.chip', { type: 'button', onclick: () => tap(i) }, d.name) as HTMLButtonElement);
  const tap = (i: number) => {
    if (picking.includes(i)) return;
    picking.push(i);
    chips[i].disabled = true;
    if (picking.length === base.length) {
      chips.forEach((c) => (c.disabled = false));
      change(() => { order = picking; picking = []; });
    } else paint();
  };
  const pick = el('div.chips', {}, el('span', {}, 'Start order: '), chips);
  const toggle = el('button.chip', { type: 'button', onclick: () => {
    change(() => { readyBase = !readyBase; });
    toggle.classList.toggle('on', readyBase);
    toggle.textContent = readyBase ? 'Onion masala ready: yes' : 'Onion masala ready: no';
  } }, 'Onion masala ready: no') as HTMLButtonElement;
  f.controls.append(pick);
  const toggleRow = el('div.chips', {}, toggle);
  if (!prepMode) f.controls.append(toggleRow);
  paint();
  const asked = prepMode ? schedule(base, base.map((_, i) => i)).end : schedule(base, [1, 0, 2]).end;
  const opts = prepMode ? [45, asked, 90] : [25, asked, 39];
  guessFirst(t, f, {
    ask: prepMode
      ? 'Started in the order listed, rice first and pickled onions last, when is the whole session finished?'
      : 'Start the rice first, then the curry, then the kachumber. When is dinner on the table?',
    options: opts.map((m) => `About ${m} minutes`),
    answer: 1,
    sliders: [],
    hidden: prepMode ? [pick] : [pick, toggleRow],
    // It opens on the plan the question asked about, so the answer is what the reader sees.
    after: () => change(() => { opened = true; if (!prepMode) order = [1, 0, 2]; }),
  });
  return f.node;
});
