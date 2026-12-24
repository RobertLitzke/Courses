// The bottleneck workshop (lessons 14 to 16): a cotton district with a fixed
// number of workers at each of three stages (preparing fibre, spinning,
// weaving). Each stage needs some hours of work per yard of cloth; the
// district makes as much cloth a week as its slowest stage allows, and
// workers at the other stages stand idle for part of the week. The reader
// adds inventions in any order, each cutting the hours one stage needs, and
// can then move workers between stages so that no stage waits, which is what
// happened over years as people changed trades. An everyday figure: the reader
// should be able to work out that speeding one stage only moves the wait.
//
// The numbers are round and illustrative: 60-hour weeks, and hand work in
// the ratio of lesson 3 (about five spinners to each weaver). Each machine's
// speed-up is a rough figure for its early decades.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, guessFirst } from './kit';
import { linen, LOOK, stitch, threads, woven } from './look';

export type StageId = 'prep' | 'spin' | 'weave';
export const STAGES: readonly { id: StageId; name: string; hours: number; workers: number }[] = [
  { id: 'prep', name: 'Preparing', hours: 1.5, workers: 20 },
  { id: 'spin', name: 'Spinning', hours: 10, workers: 100 },
  { id: 'weave', name: 'Weaving', hours: 2, workers: 20 },
];
export const WEEK = 60;

export interface Invention { id: string; name: string; year: string; stage: StageId; speed: number }
export const INVENTIONS: readonly Invention[] = [
  { id: 'shuttle', name: 'Flying shuttle', year: '1733', stage: 'weave', speed: 2 },
  { id: 'jenny', name: 'Spinning jenny', year: 'about 1765', stage: 'spin', speed: 6 },
  { id: 'frame', name: 'Water frame', year: '1769', stage: 'spin', speed: 20 },
  { id: 'mule', name: 'Mule', year: '1779', stage: 'spin', speed: 30 },
  { id: 'carding', name: 'Carding engine', year: '1775', stage: 'prep', speed: 10 },
  { id: 'loom', name: 'Power loom', year: '1785', stage: 'weave', speed: 8 },
];

export interface Shop { hours: Record<StageId, number>; workers: Record<StageId, number> }

/** Hours per yard at each stage with these inventions in use (the best machine at a stage sets its speed). */
export function hoursWith(ids: ReadonlySet<string>): Record<StageId, number> {
  const h = Object.fromEntries(STAGES.map((s) => [s.id, s.hours])) as Record<StageId, number>;
  for (const s of STAGES) {
    const best = Math.max(1, ...INVENTIONS.filter((i) => i.stage === s.id && ids.has(i.id)).map((i) => i.speed));
    h[s.id] = s.hours / best;
  }
  return h;
}

export const startWorkers = (): Record<StageId, number> => Object.fromEntries(STAGES.map((s) => [s.id, s.workers])) as Record<StageId, number>;

/** Yards a week each stage could handle. */
export const capacity = (shop: Shop, s: StageId) => (shop.workers[s] * WEEK) / shop.hours[s];

/** Yards a week the district makes: its slowest stage. */
export const output = (shop: Shop) => Math.min(...STAGES.map((s) => capacity(shop, s.id)));

/** The share of each stage's working week spent waiting. */
export const idle = (shop: Shop, s: StageId) => 1 - output(shop) / capacity(shop, s);

/** Move the same number of workers between stages so every stage keeps pace (whole people, at least one each). */
export function rebalance(shop: Shop): Record<StageId, number> {
  const total = STAGES.reduce((a, s) => a + shop.workers[s.id], 0);
  const sum = STAGES.reduce((a, s) => a + shop.hours[s.id], 0);
  const w = Object.fromEntries(STAGES.map((s) => [s.id, Math.max(1, Math.round((total * shop.hours[s.id]) / sum))])) as Record<StageId, number>;
  // Rounding can lose or gain a person: the biggest stage takes the difference.
  const most = STAGES.reduce((a, s) => (w[s.id] > w[a.id] ? s : a)).id;
  w[most] += total - STAGES.reduce((a, s) => a + w[s.id], 0);
  return w;
}

const [W, H] = [400, 322];
const [X0, X1] = [16, 384];
/** Yards a week the cloth bar runs to: a little past the most the figure can reach. */
const TOP = 12000;
const yards = (v: number) => `${Math.round(v).toLocaleString('en-US')} yards`;

export const workshopFigure = figure(['tenfold', 'loom'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 3);
  const [busyFill, neckFill, cloth] = [threads('#6f8fb0', 5), threads(COL.madder, 5), woven(COL.cloth)];
  const g = svg('g');
  f.svg.append(linen(W, H), busyFill.defs, neckFill.defs, cloth.defs, g);
  // Lesson 15 starts in the 1800s: spinning and carding in mills, weaving still by hand, workers already moved.
  const loomGoal = t.goal === 'loom';
  const START = loomGoal ? ['mule', 'carding'] : [];
  const used = new Set<string>(START);
  const base = output({ hours: hoursWith(new Set()), workers: startWorkers() });
  const startShop = () => (loomGoal ? rebalance({ hours: hoursWith(new Set(START)), workers: startWorkers() }) : startWorkers());
  let workers = startShop();
  let guessed = false;

  const paint = () => {
    const shop: Shop = { hours: hoursWith(used), workers };
    const out = output(shop);
    const parts: SVGElement[] = [];
    const red = LOOK.deep(COL.madder);
    STAGES.forEach((s, i) => {
      const y = 12 + i * 72;
      const busy = 1 - idle(shop, s.id);
      const neck = busy > 0.999;
      const h = shop.hours[s.id];
      if (neck) parts.push(svg('rect', { x: 8, y, width: W - 16, height: 62, rx: 5, fill: '#ffffff', opacity: 0.6 }), svg('rect', { x: 8, y, width: 4, height: 62, fill: COL.madder }));
      parts.push(
        LOOK.ink(X0 + 4, y + 18, s.name, { as: 'title' }),
        LOOK.soft(X1 - 4, y + 18, `${workers[s.id]} workers, ${h < 1 ? h.toFixed(2) : h.toFixed(1)} hours a yard`, { anchor: 'end' }),
        // The stage's week: working, then waiting.
        svg('rect', { x: X0 + 4, y: y + 25, width: 360, height: 15, fill: '#ffffff', opacity: 0.55 }),
        svg('rect', { x: X0 + 4, y: y + 25, width: Math.max(2, 360 * busy), height: 15, fill: neck ? neckFill.url : busyFill.url, stroke: neck ? red : '#3f5f82', 'stroke-width': 1 }),
        ...(neck ? [] : [stitch([[X0 + 4 + 360 * busy, y + 25], [X0 + 364, y + 25], [X0 + 364, y + 40], [X0 + 4 + 360 * busy, y + 40]], LOOK.color.soft, { wide: 1.2 })]),
        neck ? LOOK.ink(X0 + 4, y + 55, 'Busy all week: the bottleneck', { color: red }) : LOOK.ink(X0 + 4, y + 55, busy > 0.995 ? 'Hardly waiting' : `Waiting ${Math.round((1 - busy) * 100)}% of the week`),
        LOOK.soft(X1 - 4, y + 55, `could do ${yards(capacity(shop, s.id))}`, { anchor: 'end' }));
      if (i < 2) parts.push(svg('path', { d: `M${W / 2 - 6},${y + 64} h12 l-6,6.5 Z`, fill: LOOK.color.soft }));
    });
    const total = STAGES.reduce((a, s) => a + workers[s.id], 0);
    const perYard = (total * WEEK) / out;
    const x = (v: number) => X0 + 4 + (360 * v) / TOP;
    parts.push(
      LOOK.ink(X0 + 4, 247, `Cloth: ${yards(out)} a week`, { as: 'title' }),
      LOOK.ink(X1 - 4, 247, `${(out / base).toFixed(1)} times the start`, { anchor: 'end' }),
      svg('rect', { x: x(0), y: 256, width: 360, height: 19, fill: '#ffffff', opacity: 0.55 }),
      svg('rect', { x: x(0), y: 256, width: x(out) - x(0), height: 19, fill: cloth.url, stroke: '#1f3f61', 'stroke-width': 1 }));
    for (const [v, name] of [[base, 'by hand'], [base * 10, 'ten times']] as const) parts.push(stitch([[x(v), 252], [x(v), 280]], LOOK.color.ink), LOOK.soft(x(v), 293, name, { anchor: v === base ? 'start' : 'middle' }));
    parts.push(LOOK.soft(X0 + 4, 312, `${total} workers, ${perYard < 1 ? perYard.toFixed(2) : perYard.toFixed(1)} working hours in each yard`));
    redraw(g, ...parts);
    for (const [id, b] of buttons) b.classList.toggle('on', used.has(id));
    if (!guessed) return;
    const neck = STAGES.find((s) => idle(shop, s.id) < 0.001)!;
    const idleOnes = STAGES.filter((s) => idle(shop, s.id) > 0.05);
    const spare = Math.round(idle(shop, 'weave') * 100);
    f.readout.textContent = loomGoal && used.has('loom') && spare > 50
      ? `The looms outrun the yarn: there is work for the weavers in only ${100 - spare}% of the week, so their work and piece rates fall. ${neck.name} is the bottleneck, and holds the cloth at ${yards(out)}.`
      : used.size === 0
      ? 'Hand work: about five spinners for every weaver, and only the fiber preparers wait for part of the week. Add an invention to see where the work piles up.'
      : `${neck.name} is the bottleneck. ${idleOnes.length ? `${idleOnes.map((s, i) => (i ? s.name.toLowerCase() : s.name)).join(' and ')} ${idleOnes.length > 1 ? 'stand' : 'stands'} idle part of the week, waiting. Moving workers to the bottleneck would raise output, but in reality it took years for people to change trades.` : 'It holds the other two up by very little, so hardly anyone waits. In reality it took years for people to change trades.'}`;
    if (loomGoal ? used.has('loom') && idle(shop, 'weave') > 0.5 : out >= base * 10) t.done();
  };

  const buttons = new Map<string, HTMLButtonElement>();
  const row = el('div.chips');
  for (const inv of INVENTIONS) {
    const b = el('button.chip', { type: 'button', onclick: () => { if (used.has(inv.id)) used.delete(inv.id); else used.add(inv.id); paint(); } }, `${inv.name}`) as HTMLButtonElement;
    b.title = `${inv.name}, ${inv.year}`;
    buttons.set(inv.id, b);
    row.append(b);
  }
  const shift = el('button.chip', { type: 'button', onclick: () => { workers = rebalance({ hours: hoursWith(used), workers }); paint(); } }, 'Move workers to keep pace') as HTMLButtonElement;
  const reset = el('button.chip', { type: 'button', onclick: () => { used.clear(); for (const id of START) used.add(id); workers = startShop(); paint(); } }, 'Start again') as HTMLButtonElement;
  const row2 = el('div.chips', {}, shift, reset);
  f.controls.append(row, row2);
  guessFirst(t, f, loomGoal ? {
    ask: 'Around 1810, spinning and carding are done in mills and weaving by hand, and many more people now weave. A power loom weaves about eight times as fast as a hand weaver. What happens to the handloom weavers?',
    options: ['They get more work, since cloth gets cheaper', 'They have far more weaving capacity than yarn, so work and piece rates fall', 'Nothing changes for them'],
    answer: 1,
    sliders: [],
    hidden: [row, row2],
    after: () => { guessed = true; used.add('loom'); paint(); },
  } : {
    ask: "In 1733 John Kay's flying shuttle lets a weaver weave about twice as fast. Spinning is still done by hand. What happens first?",
    options: ['Cloth output doubles', 'Weavers wait for yarn, and cloth output barely changes', 'Spinners lose their work'],
    answer: 1,
    sliders: [],
    hidden: [row, row2],
    after: () => { guessed = true; used.add('shuttle'); paint(); },
  });
  paint();
  return f.node;
});
