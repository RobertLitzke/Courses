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
// Goals: 'dinner' (lesson 25: the earliest finish any order can reach, which
// needs the ready base) and 'prep' (lesson 27: the earliest finish any order
// can reach).

import { el, svg } from 'didactics/dom';
import { label, line, redraw } from 'didactics/draw';
import { COL, figure, frame, guessFirst, tint } from './kit';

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
  { name: 'Rice', prep: 3, cook: 25, finish: 1, wait: 'simmers, then rests' },
  { name: 'Black beans', prep: 5, cook: 40, finish: 2, wait: 'pressure-cooks' },
  { name: 'Roast squash', prep: 8, cook: 35, finish: 2, wait: 'roasts' },
  { name: 'Tahini sauce', prep: 5, cook: 0, finish: 0, wait: '' },
  { name: 'Pickled onions', prep: 5, cook: 30, finish: 0, wait: 'pickle' },
];

const W = 520;
const X0 = 118;
const X1 = 500;
const ROW = 30;
const TOP = 44;
const sayMin = (m: number) => `${Math.round(m)} min`;

export const kitchenTimelineFigure = figure<{ mode?: 'dinner' | 'prep' }>(['dinner', 'prep'], (_ctx, t, o) => {
  const prepMode = o?.mode === 'prep';
  const base = prepMode ? PREP : DINNER;
  const rows = base.length + 1;
  const H = TOP + rows * ROW + 34;
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let order = base.map((_, i) => i);
  let readyBase = false;
  let picking: number[] = [];
  let opened = false;

  const dishes = (): Dish[] => base.map((d, i) => (!prepMode && i === 0 && readyBase ? { ...d, prep: READY_PREP } : d));
  const target = prepMode ? best(PREP) : best([{ ...DINNER[0], prep: READY_PREP }, DINNER[1], DINNER[2]]);
  const bestWithout = prepMode ? target : best(DINNER);

  const paint = () => {
    const ds = dishes();
    const plan = schedule(ds, order);
    const span = Math.max(prepMode ? 60 : 45, Math.ceil(plan.end / 5) * 5);
    const tx = (m: number) => X0 + (m / span) * (X1 - X0);
    const ry = (r: number) => TOP + r * ROW;
    const parts: SVGElement[] = [
      label(8, 20, prepMode ? 'A Sunday prep session, one cook' : 'Dinner for three dishes, one cook', { bold: true }),
      label(X0 - 8, ry(0) + 19, 'your hands', { size: 'small', anchor: 'end', bold: true }),
    ];
    for (let m = 0; m <= span; m += 5) {
      parts.push(line(tx(m), TOP - 4, tx(m), ry(rows), COL.grid, m % 15 === 0 ? 1 : 0.5));
      if (m % 15 === 0) parts.push(label(tx(m), ry(rows) + 16, sayMin(m), { size: 'small', anchor: 'middle', soft: true }));
    }
    ds.forEach((d, i) => parts.push(label(X0 - 8, ry(i + 1) + 19, d.name, { size: 'small', anchor: 'end' })));
    for (const s of opened ? plan.slots : []) {
      const y = ry(s.dish + 1) + 6;
      const busy = s.kind !== 'cook';
      parts.push(svg('rect', { x: tx(s.from), y, width: Math.max(1, tx(s.to) - tx(s.from)), height: ROW - 12, rx: 3, fill: busy ? COL.soft : tint(COL.soft, 0.25), stroke: busy ? 'none' : COL.soft, 'stroke-width': 0.8 }));
      if (busy) parts.push(svg('rect', { x: tx(s.from), y: ry(0) + 6, width: Math.max(1, tx(s.to) - tx(s.from)), height: ROW - 12, rx: 3, fill: COL.soft }));
      else if (tx(s.to) - tx(s.from) > 70) parts.push(label(tx(s.from) + 5, y + 13, ds[s.dish].wait, { size: 'small', soft: true }));
    }
    const on = plan.end <= target;
    if (opened) parts.push(line(tx(plan.end), TOP - 8, tx(plan.end), ry(rows), on ? COL.good : COL.bad, 2));
    if (opened) parts.push(label(Math.min(tx(plan.end) + 4, X1 - 60), TOP - 12, `all done at ${sayMin(plan.end)}`, { size: 'small', fill: on ? COL.good : COL.bad, bold: true }));
    redraw(g, ...parts);
    if (!opened) return;
    const busy = ds.reduce((a, d) => a + d.prep + d.finish, 0);
    const named = order.map((i) => ds[i].name.toLowerCase()).join(', then ');
    if (picking.length) f.readout.textContent = `Tap the dishes in the order to start them: ${picking.map((i) => ds[i].name.toLowerCase()).join(', ')} so far.`;
    else if (on) f.readout.textContent = `Started ${named}, everything is ready at ${sayMin(plan.end)}, as early as any order gets. The longest dish went first, and the hands-on work for the rest fitted into its cooking time.`;
    else if (!prepMode && !readyBase && plan.end <= bestWithout) f.readout.textContent = `${sayMin(plan.end)} is the best this order can do with the curry's ${DINNER[0].prep} minutes of chopping and frying onion, ginger and garlic. A batch of onion masala ready in the freezer cuts that to ${READY_PREP}.`;
    else f.readout.textContent = `Started ${named}, everything is ready at ${sayMin(plan.end)}. Your hands are busy for ${busy} minutes of that; the rest is waiting for something that started too late.`;
    if (opened && on) t.done();
  };

  const chips = base.map((d, i) => el('button.chip', { type: 'button', onclick: () => tap(i) }, d.name) as HTMLButtonElement);
  const tap = (i: number) => {
    if (picking.includes(i)) return;
    picking.push(i);
    chips[i].disabled = true;
    if (picking.length === base.length) {
      order = picking;
      picking = [];
      chips.forEach((c) => (c.disabled = false));
    }
    paint();
  };
  const pick = el('div.chips', {}, el('span', {}, 'Start order: '), chips);
  const toggle = el('button.chip', { type: 'button', onclick: () => {
    readyBase = !readyBase;
    toggle.classList.toggle('on', readyBase);
    toggle.textContent = readyBase ? 'Onion masala ready: yes' : 'Onion masala ready: no';
    paint();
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
    after: () => { opened = true; paint(); },
  });
  return f.node;
});
