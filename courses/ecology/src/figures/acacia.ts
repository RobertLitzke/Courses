// Lesson 9, The ants that guard a tree: a young acacia with and without its
// ants over a year, and the trade between them with cheaters in it.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { chart, deep, key, path, rule, spot } from './chart';
import { COL, figure, guessFirst, player, slider, toggles } from './kit';
import { LOOK } from './look';
import { shape } from './shapes';

const W = 400;

/** A young acacia's leaf (0 to 1, of a full crown) and the vines over it (0 to 1, of its height), month by month. */
export function acacia(ants: boolean, months = 12): { leaf: number; vines: number }[] {
  let leaf = 0.3;
  let vines = 0.05;
  const out = [{ leaf, vines }];
  for (let m = 1; m <= months; m++) {
    const grow = 0.16 * leaf * (1 - vines) * (1 - leaf);
    const eaten = (ants ? 0.01 : 0.2) * leaf;
    const fee = ants ? 0.02 * leaf : 0;
    leaf = Math.max(0.02, leaf + grow - eaten - fee);
    // Ants bite off any vine or seedling touching the tree; without them, vines climb and shade it.
    vines = ants ? vines * 0.4 : Math.min(1, vines + 0.4 * vines * (1 - vines));
    out.push({ leaf, vines });
  }
  return out;
}

const ANT = '#8a3f17';
const BARK = '#7a5a3a';

/** The tree on its ground, with `leaf` of a full crown and vines `vines` of the way up it. */
function tree(leaf: number, vines: number, ants: boolean): SVGElement[] {
  const rng = makeRng(1966);
  const [cx, base, top] = [98, 212, 58];
  const parts: SVGElement[] = [];
  const front: SVGElement[] = [];
  for (let b = 0; b < 6; b++) {
    const y = base - 32 - b * 21;
    const reach = 66 - b * 7;
    for (const side of [-1, 1]) {
      const at = (k: number): [number, number] => [cx + side * reach * k, y - 15 * k ** 1.3];
      parts.push(path(`M${cx},${y + 3} Q${at(0.5)[0]},${y - 2} ${at(1).join(',')}`, 'none', { stroke: BARK, 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
      // The swollen thorns, in pairs like horns, where the ants live.
      const [hx, hy] = at(0.44);
      front.push(path(`M${hx - 1.6},${hy + 1} q-7,-3 -9,-13 q6,4 9,9 q3,-5 9,-9 q-2,10 -9,13 Z`, '#b98f52', { stroke: BARK, 'stroke-width': 0.6 }));
      for (let k = 0; k < 6; k++) {
        const there = rng() < leaf * 1.2;
        const chewed = !ants && rng() < 0.5;
        if (!there) continue;
        const [lx, ly] = at(0.24 + k * 0.155);
        // A leaf of paired leaflets, as a comb on its stalk.
        for (const up of [-1, 1]) parts.push(path(`M${lx},${ly} q${side * 4},${up * 7} ${side * 13},${up * (chewed ? 5 : 9) - 2} q${-side * 6},${-up * 7} ${-side * 13},${-up * 7 + 2} Z`, chewed ? COL.lichen : COL.plant, { opacity: 0.92 }));
      }
      if (ants) front.push(shape('ant', ...at(0.7 + rng() * 0.2), 11, ANT, { turn: side < 0 ? 20 : -20, flip: side < 0 }));
    }
  }
  if (ants) for (const [y, turn] of [[196, -90], [150, 90], [92, -90]]) front.push(shape('ant', cx, y, 11, ANT, { turn }));
  const climb = base - vines * (base - top + 10);
  const vine = [22, 176].flatMap((vx, i) => {
    const pts: [number, number][] = [];
    for (let y = base; y >= climb; y -= 3) pts.push([vx + Math.sin(y / 8 + i) * 6 + ((base - y) / (base - top)) * (cx - vx) * 0.6, y]);
    return pts.length < 2 ? [] : [
      path(`M${pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' L')}`, 'none', { stroke: '#566f22', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }),
      ...pts.filter((_, k) => k % 4 === 2).map(([x, y], k) => path(`M${x},${y} q${k % 2 ? 7 : -7},-8 ${k % 2 ? 12 : -12},1 q${k % 2 ? -6 : 6},6 ${k % 2 ? -12 : 12},-1 Z`, '#7f9a35')),
    ];
  });
  return [
    path(`M${cx - 4},${base} L${cx - 1.4},${top - 4} L${cx + 1.4},${top - 4} L${cx + 4},${base} Z`, BARK),
    ...parts, ...front, ...vine, rule(10, base, 188, base, COL.soil, 2),
  ];
}

/**
 * What the reader should be able to work out: the food the tree gives its ants
 * costs it far less than the insects and vines they keep off. The tree and its
 * leaf chart show one run; the other run is dashed, once the guess is in.
 */
export const guardsFigure = figure(['eaten'], (ctx, t) => {
  const f = LOOK.frame(W, 254, 3);
  const g = svg('g');
  f.svg.append(g);
  let ants = true;
  let month = 0;
  const paint = () => {
    const { ink, soft } = LOOK;
    const run = acacia(ants)[month];
    const a = chart({ x: 236, y: 46, w: 150, h: 148, across: { from: 0, to: 12, marks: [0, 6, 12], name: 'months' }, up: { from: 0, to: 1, marks: [[0, '0'], [0.5, '50%'], [1, '100%']] } });
    const mine = acacia(ants).slice(0, month + 1).map((s, i) => [i, s.leaf] as const);
    const color = ants ? COL.plant : COL.bad;
    const last = acacia(!ants)[12].leaf;
    redraw(g,
      ...tree(run.leaf, run.vines, ants),
      ink(10, 22, ants ? 'Ants in the thorns' : 'Ants taken away', { color: deep(ants ? ANT : COL.bad) }),
      soft(188, 22, `month ${month}`, { anchor: 'end' }),
      ...(run.vines > 0.3 ? [soft(10, 240, 'vines climb over it', { color: '#4c611f' })] : []),
      ...a.ground,
      ink(236, 22, 'Leaves on the tree'),
      soft(236, 37, 'share of a full crown'),
      ...a.ridge(mine, color),
      ...(open() ? [
        a.curve(acacia(!ants).map((s, i) => [i, s.leaf] as const), LOOK.color.soft, 1.3, '4 3'),
        soft(383, a.Y(last) - (ants ? 20 : 7), ants ? 'without ants' : 'with ants', { anchor: 'end' }),
      ] : []),
      a.dot(month, run.leaf, color),
    );
    if (!open()) return;
    f.readout.textContent = month === 0
      ? `A young acacia${ants ? ' with its ant colony' : ' with its ants taken away'}. Press Play.`
      : ants
        ? `Month ${month}: the ants sting anything that lands to feed and bite off vines that touch the tree. It keeps ${Math.round(run.leaf * 100)}% of a full crown and grows.`
        : `Month ${month}: insects and browsers strip the leaves and vines climb over it. It has ${Math.round(run.leaf * 100)}% of a crown left${run.vines > 0.5 ? ', shaded by the vines' : ''}.`;
    if (!ants && month >= 10) t.done();
  };
  const months = slider('Month', 0, 12, 1, 0, (v) => `${v}`, (v) => { month = v; paint(); }, 'plant');
  const play = player(months, ctx, { seconds: 8 });
  const sw = toggles(['Take the ants away'], [false], (on) => { ants = !on[0]; months.set(0); });
  f.controls.append(sw.node, play.node, months.node);
  const open = guessFirst(t, f, {
    ask: 'The ants eat the tree’s nectar and food bodies. Take them away and the tree saves that food. A year later, how is it doing?',
    options: ['Better: it saved the food', 'About the same', 'Much worse'],
    answer: 2,
    reveal: 'done',
    sliders: [months],
    buttons: sw.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- The trade, and cheaters ------------------------------------------------------------------

/** The tree's growth (1 = unharmed and paying nothing) when it spends `reward` of its growth on ants and `cheaters` of the colonies take food without guarding. */
export function treeGrowth(reward: number, cheaters: number): number {
  const guard = (1 - cheaters) * (1 - Math.exp(-reward / 0.05));
  return Math.max(0, 1 - 2.5 * reward) * (1 - 0.7 * (1 - guard));
}

/** The best reward for the tree, and how much better than paying nothing it does there. */
export function bestReward(cheaters: number): { reward: number; gain: number } {
  let best = { reward: 0, gain: 0 };
  for (let r = 0; r <= 0.3; r += 0.0025) {
    const gain = treeGrowth(r, cheaters) - treeGrowth(0, cheaters);
    if (gain > best.gain) best = { reward: r, gain };
  }
  return best;
}

/**
 * What the reader should be able to work out: guarding is worth a price, with
 * a best one, and the more of the ants cheat, the less any price buys. The
 * green between the curve and the dashed line is what paying gains the tree.
 */
export const tradeFigure = figure(['cheat'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 3);
  const g = svg('g');
  f.svg.append(g);
  let reward = 0.08;
  let cheaters = 0;
  const paint = () => {
    const { ink, soft } = LOOK;
    const pc = (v: number): [number, string] => [v, `${Math.round(v * 100)}%`];
    const a = chart({ x: 50, y: 28, w: 332, h: 156, across: { from: 0, to: 0.3, marks: [0, 0.1, 0.2, 0.3].map(pc), name: 'share of its growth the tree spends feeding ants' }, up: { from: 0, to: 1, marks: [0, 0.5, 1].map(pc), name: 'The tree’s growth, next to a tree nothing eats' } });
    const curve = Array.from({ length: 121 }, (_, i) => [i * 0.0025, treeGrowth(i * 0.0025, cheaters)] as const);
    const best = bestReward(cheaters);
    const here = treeGrowth(reward, cheaters);
    const none = treeGrowth(0, cheaters);
    const gain = curve.filter(([r, v]) => v >= none && (r <= best.reward || v > none));
    const right = reward > 0.22;
    redraw(g,
      ...a.ground,
      ...(gain.length > 1 ? [a.between(gain, gain.map(([r]) => [r, none] as const), COL.plant, 0.24)] : []),
      a.level(none, LOOK.color.ink),
      soft(a.X(0) + 6, a.Y(none) + 17, 'paying nothing'),
      a.curve(curve, COL.plant),
      ...(best.gain > 0.05 ? [spot(a.X(best.reward), a.Y(treeGrowth(best.reward, cheaters)), 8, 'none', { stroke: LOOK.color.ink, 'stroke-width': 1.4 })] : []),
      a.dot(reward, here, ANT, 5),
      ink(a.X(reward) + (right ? 4 : 10), a.Y(here) + (here < none ? 18 : -11), `${Math.round(here * 100)}%`, { color: deep(ANT), anchor: right ? 'end' : 'start' }),
      ...key(50, 252, [{ text: 'the tree’s pay', color: ANT, as: 'dot' }, { text: 'gained by paying', color: '#a9c79a', as: 'patch' }]),
      ...(best.gain > 0.05 ? [spot(313, 248, 5, 'none', { stroke: LOOK.color.ink, 'stroke-width': 1.4 }), soft(323, 252, 'best pay')] : []),
    );
    const worth = best.gain >= 0.05;
    f.readout.textContent = !worth
      ? `With ${Math.round(cheaters * 100)}% of colonies cheating, feeding ants barely pays: a tree that paid nothing would do almost as well. Trees that stopped paying would lose little, and the partnership could fall apart.`
      : reward < 0.02
        ? 'Paying almost nothing: no ants move in, and the tree is eaten.'
        : reward > best.reward + 0.06
          ? `Paying ${Math.round(reward * 100)}%: the ants guard well, but the tree is paying more than the protection is worth.`
          : `Paying ${Math.round(reward * 100)}% of its growth${cheaters > 0 ? `, with ${Math.round(cheaters * 100)}% of colonies cheating` : ''}, the tree grows ${Math.round(here * 100)}% as well as an untouched tree, against ${Math.round(treeGrowth(0, cheaters) * 100)}% paying nothing.`;
    if (!worth) t.done();
  };
  const r = slider('Tree’s pay to the ants', 0, 0.3, 0.01, reward, (v) => `${Math.round(v * 100)}% of growth`, (v) => { reward = v; paint(); }, 'prey');
  const c = slider('Cheating colonies', 0, 1, 0.05, cheaters, (v) => `${Math.round(v * 100)}%`, (v) => { cheaters = v; paint(); }, 'bad');
  f.controls.append(r.node, c.node);
  paint();
  return f.node;
});
