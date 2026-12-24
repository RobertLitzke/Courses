// Lesson 13, A curtain across a lake: Lake 226 split in two, a summer's oxygen
// in the deep water, and a food chain with nutrients fed in at the bottom.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { block, chart, deep, path, rule, spot, thread } from './chart';
import { COL, figure, guessFirst, pick, player, slider, toggles } from './kit';
import { LIT, LOOK } from './look';
import { shape } from './shapes';

const W = 400;

export interface Feed {
  carbon: boolean;
  nitrogen: boolean;
  phosphorus: boolean;
}

/**
 * How much algae a basin can grow, by Liebig's rule: the supply of whichever
 * nutrient is shortest for what algae need, in the same units. Carbon comes in
 * from the air and nitrogen can be fixed from it by blue-green algae, which
 * start slowly; phosphorus has no way in but what is added.
 */
export function room(feed: Feed, week: number): { c: number; n: number; p: number; limit: 'carbon' | 'nitrogen' | 'phosphorus' } {
  const c = 30 + (feed.carbon ? 40 : 0);
  // Fixers make up a nitrogen shortage over a few weeks, if there is phosphorus to grow on.
  const fixing = feed.phosphorus && !feed.nitrogen ? Math.min(24, 4 * week) : 0;
  const n = 6 + (feed.nitrogen ? 40 : 0) + fixing;
  const p = 3 + (feed.phosphorus ? 40 : 0);
  const min = Math.min(c, n, p);
  return { c, n, p, limit: min === p ? 'phosphorus' : min === n ? 'nitrogen' : 'carbon' };
}

/** Algae in a basin after `weeks`, growing toward its room from 2 units. */
export function bloom(feed: Feed, weeks: number): number {
  let a = 2;
  const dt = 0.05;
  for (let i = 0; i < weeks / dt; i++) {
    const r = room(feed, i * dt);
    const k = Math.min(r.c, r.n, r.p);
    a += dt * 0.9 * a * (1 - a / k);
  }
  return a;
}

const NUTRIENTS = ['carbon', 'nitrogen', 'phosphorus'] as const;
const NAMES = ['Carbon', 'Nitrogen', 'Phosphorus'];

/** One half of the lake seen from above, out to the curtain at x = 200; `way` -1 is the south-west half. */
const half = (way: -1 | 1): string => {
  const p = (x: number, y: number) => `${200 + way * x},${y}`;
  return `M${p(0, 62)} C${p(26, 58)} ${p(30, 26)} ${p(78, 20)} C${p(124, 13)} ${p(176, 30)} ${p(184, 66)} C${p(192, 104)} ${p(142, 134)} ${p(96, 131)} C${p(52, 130)} ${p(34, 98)} ${p(0, 94)} Z`;
};

/**
 * What the reader should be able to work out: algae grow only as far as the
 * nutrient in shortest supply lets them. So under each half of the lake stand
 * its three supplies, once the guess is in, and the algae stop at the shortest.
 */
export const curtainFigure = figure(['bloom'], (ctx, t) => {
  const f = LOOK.frame(W, 264, 4);
  const g = svg('g');
  f.svg.append(g);
  const feeds: [Feed, Feed] = [{ carbon: true, nitrogen: true, phosphorus: false }, { carbon: true, nitrogen: true, phosphorus: true }];
  let weeks = 0;
  const paint = () => {
    const { ink, soft } = LOOK;
    const a = feeds.map((fd) => bloom(fd, weeks));
    const known = open();
    const side = (i: 0 | 1) => {
      const x = i ? 210 : 12;
      const r = room(feeds[i], weeks);
      const shortest = Math.min(r.c, r.n, r.p);
      const wide = (v: number) => (Math.min(76, v) / 76) * 106;
      const line = (k: number, name: string, v: number, color: string, strong: boolean) => {
        const y = 190 + k * 16;
        return [(strong ? ink : soft)(x + 70, y, name, { anchor: 'end', color: strong ? deep(color) : LOOK.color.soft }), block(x + 76, y - 9, Math.max(1.5, wide(v)), 10, color, { opacity: strong ? 1 : 0.45 })];
      };
      const added = NAMES.filter((_, k) => feeds[i][NUTRIENTS[k]]).map((n) => n.toLowerCase());
      return [
        path(half(i ? 1 : -1), COL.water, { opacity: 0.6 }),
        path(half(i ? 1 : -1), '#4c8d2f', { opacity: Math.min(0.95, Math.max(0, a[i] - 2) / 40) }),
        ink(i ? 392 : 8, 156, i ? 'North-east half' : 'South-west half', { anchor: i ? 'end' : 'start' }),
        ...(known ? [
          ...line(0, 'carbon', r.c, LOOK.color.soft, r.limit === 'carbon'),
          ...line(1, 'nitrogen', r.n, COL.water, r.limit === 'nitrogen'),
          ...line(2, 'phosphorus', r.p, COL.rose, r.limit === 'phosphorus'),
          ...line(3, 'algae', a[i], COL.plant, true),
          rule(x + 76 + wide(shortest), 179, x + 76 + wide(shortest), 240, LOOK.color.ink, 1.2, '3 3'),
        ] : [soft(i ? 392 : 8, 174, added.length > 2 ? 'added: all three' : `added: ${added.join(', ') || 'nothing'}`, { anchor: i ? 'end' : 'start' })]),
      ];
    };
    redraw(g,
      ...side(0), ...side(1),
      rule(200, 52, 200, 104, LOOK.color.ink, 4),
      ink(200, 44, 'curtain', { anchor: 'middle' }),
      ...(known ? [soft(200, 257, 'Bars: supply of each, for what algae need. Dashes: the shortest.', { anchor: 'middle' })] : []),
    );
    if (!open()) return;
    const bloomed = a.map((v) => v > 20);
    f.readout.textContent = weeks < 1
      ? 'Early summer. Both basins are clear. Play the summer, or change what goes into each side.'
      : `Week ${Math.round(weeks)}. ${bloomed[0] && bloomed[1] ? 'Both basins have bloomed: each got phosphorus.' : bloomed[0] || bloomed[1] ? `Only the ${bloomed[0] ? 'south-west' : 'north-east'} basin has bloomed${feeds[bloomed[0] ? 1 : 0].phosphorus ? ' so far. The other has phosphorus too, but is still short of nitrogen.' : ', the side with phosphorus. Carbon and nitrogen made no difference to the other.'}` : 'Neither basin blooms: without phosphorus, extra carbon and nitrogen do nothing.'}${feeds.some((fd, i) => fd.phosphorus && !fd.nitrogen && a[i] > 15) ? ' Blue-green algae are fixing the missing nitrogen from the air.' : ''}`;
    if (weeks >= 6 && bloomed[0] !== bloomed[1]) t.done();
  };
  const ws = slider('Weeks of summer', 0, 10, 0.1, 0, (v) => `${Math.round(v)}`, (v) => { weeks = v; paint(); }, 'plant');
  const play = player(ws, ctx, { seconds: 8 });
  const sides = feeds.map((fd, i) => {
    const row = toggles(NAMES.map((n) => `${n}${i === 0 ? ' (SW)' : ' (NE)'}`), NUTRIENTS.map((n) => fd[n]), (on) => {
      NUTRIENTS.forEach((n, k) => (fd[n] = on[k]));
      paint();
    });
    return row;
  });
  f.controls.append(play.node, ws.node, ...sides.map((s) => s.node));
  const open = guessFirst(t, f, {
    ask: 'Both halves of the lake get carbon and nitrogen. Only the north-east half also gets phosphorus. What happens?',
    options: ['Only the north-east half turns green', 'Both halves turn green', 'Neither: carbon is what runs short'],
    answer: 0,
    sliders: [ws],
    buttons: [play.node, ...sides.flatMap((s) => s.buttons)],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Oxygen in the deep water ---------------------------------------------------------------

/** Oxygen in the deep water, mg per liter, through a summer (weeks from the spring mixing), with `bloom` algae dying and sinking. */
export function deepOxygen(bloomSize: number, week: number): number {
  // Full of oxygen after the spring mixing; used by rot at a rate set by what sinks from above.
  const use = 0.08 + 0.012 * bloomSize;
  const o = 12 - use * Math.min(week, 24);
  // The autumn mixing, about week 24, brings the oxygen back.
  return week > 24 ? Math.min(12, Math.max(0, 12 - use * 24) + (week - 24) * 3) : Math.max(0, o);
}

/** Below this, lake trout and other cold-water fish can't live. */
export const FISH_LIMIT = 4;

/**
 * What the reader should be able to work out: phosphorus put in at the top
 * takes oxygen out at the bottom, months later, because what it feeds sinks
 * and rots under a lid of warm water. The section shows the lid and the
 * sinking; the chart measures the deep water against what trout need.
 */
export const oxygenFigure = figure(['limit'], (ctx, t) => {
  const f = LOOK.frame(W, 262, 4, LOOK.dusk);
  const g = svg('g');
  f.svg.append(g);
  let size = 0;
  let week = 0;
  const paint = () => {
    const { cream, pale } = LOOK;
    const o = deepOxygen(size, week);
    const a = chart({ x: 240, y: 52, w: 146, h: 142, dusk: true, across: { from: 0, to: 28, marks: [0, 8, 16, 24], name: 'weeks from May' }, up: { from: 0, to: 12, marks: [0, 4, 8, 12] } });
    const pts = Array.from({ length: Math.round(week) + 1 }, (_, i) => [i, deepOxygen(size, i)] as [number, number]);
    const layered = week > 1 && week < 24;
    const fishOk = o >= FISH_LIMIT;
    // The basin: its shore at y = 44, the lid at 92, the floor at 226.
    redraw(g,
      path('M6,44 H206 C196,92 180,150 158,226 H54 C32,150 16,92 6,44 Z', COL.water, { opacity: 0.75 }),
      path('M17,92 H195 C186,132 174,172 158,226 H54 C38,172 26,132 17,92 Z', '#3a2418', { opacity: Math.min(0.9, ((12 - o) / 12) * 0.95) }),
      path('M6,44 H206 C203,60 199,76 195,92 H17 C13,76 9,60 6,44 Z', '#7fb04e', { opacity: Math.min(0.9, 0.05 + size / 62) }),
      cream(106, 36, 'algae grow in the sunlit top', { anchor: 'middle' }),
      ...(layered ? [thread(Array.from({ length: 24 }, (_, i) => [17 + i * 7.74, 92 + Math.sin(i * 1.1) * 1.6] as const), LOOK.lit(COL.heat), 2), cream(106, 84, 'warm water', { anchor: 'middle' }), cream(106, 109, 'cold water', { anchor: 'middle' })] : [cream(106, 88, week < 24 ? 'just mixed, top to bottom' : 'mixing again', { anchor: 'middle' })]),
      // Dead algae on their way down, more for a bigger bloom.
      ...(layered ? Array.from({ length: Math.round(size / 3) }, (_, i) => spot(48 + ((i * 53) % 116), 122 + ((i * 29 + week * 7) % 96), 2.4, LIT.plant, { opacity: 0.85 })) : []),
      ...(fishOk ? [shape('fish', 88, 172, 36, LOOK.color.cream), shape('fish', 126, 196, 30, LOOK.color.cream, { flip: true })] : []),
      cream(106, 246, fishOk ? 'trout in the deep water' : 'too little oxygen for trout', { anchor: 'middle', color: fishOk ? LOOK.color.cream : LOOK.lit(COL.deaths) }),
      cream(226, 20, 'Oxygen in the deep water'),
      pale(226, 36, 'mg per liter'),
      ...a.ground,
      ...a.ridge(pts, LIT.water),
      a.level(FISH_LIMIT, LOOK.lit(COL.deaths)),
      pale(a.X(28) - 3, a.Y(FISH_LIMIT) + 15, 'trout need this', { anchor: 'end', color: LOOK.lit(COL.deaths) }),
      a.dot(week, o, LIT.water),
    );
    const low = deepOxygen(size, 23);
    f.readout.textContent = week < 1
      ? 'May: the lake has just mixed top to bottom and is full of oxygen. Play the summer.'
      : week >= 24
        ? `Autumn: the surface cools, the lake mixes again and the deep water gets its oxygen back. Its lowest this year was ${low.toFixed(1)} mg per liter${low < FISH_LIMIT ? ', too little for trout' : ''}.`
        : `Week ${Math.round(week)}: warm water floats on cold and the two don't mix. Dead algae sink and rot below, using oxygen that can't be replaced until autumn. Deep oxygen ${o.toFixed(1)} mg per liter.`;
    if (week >= 23 && low >= FISH_LIMIT && low < 6) t.done();
  };
  const ss = slider('Phosphorus added', 0, 60, 1, 0, (v) => (v === 0 ? 'none' : `${v} units`), (v) => { size = v; paint(); }, 'rose');
  const wk = slider('Week', 0, 28, 0.25, 0, (v) => `${Math.round(v)}`, (v) => { week = v; paint(); }, 'water');
  const play = player(wk, ctx, { seconds: 10 });
  f.controls.append(ss.node, play.node, wk.node);
  paint();
  return f.node;
});

// ---- Top down or bottom up ------------------------------------------------------------------

const CHAIN = [
  { name: 'Algae', color: COL.plant },
  { name: 'Water fleas', color: COL.prey },
  { name: 'Small fish', color: COL.predator },
  { name: 'Bass', color: COL.heat },
];

/**
 * A lake's food chain of `n` levels at its balance, with `nutrients` setting
 * how much room the algae have. The same equations as lesson 8's chain: each
 * level eats the one below in proportion to how often they meet.
 */
export function lakeChain(n: number, nutrients: number): number[] {
  const eat = 0.05;
  const keep = 0.5;
  const death = [0, 0.3, 0.3, 0.1];
  const k = nutrients;
  if (n === 1) return [k];
  if (n === 2) {
    const a = death[1] / (keep * eat);
    return a >= k ? [k, 0] : [a, (1 - a / k) / eat];
  }
  // Three or four levels: solve the balance level by level, as lesson 8 does.
  const m = Array.from({ length: n }, () => new Array<number>(n + 1).fill(0));
  m[0][0] = 1 / k;
  m[0][1] = eat;
  m[0][n] = 1;
  for (let i = 1; i < n; i++) {
    m[i][i - 1] = keep * eat;
    if (i < n - 1) m[i][i + 1] = -eat;
    m[i][n] = death[i];
  }
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    [m[c], m[p]] = [m[p], m[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const q = m[r][c] / m[c][c];
      for (let j = c; j <= n; j++) m[r][j] -= q * m[c][j];
    }
  }
  const x = m.map((row, i) => row[n] / row[i]);
  return x.every((v) => v > 0) ? x : [...lakeChain(n - 1, nutrients), 0];
}

const sigx = (v: number) => (Math.round(v * 10) / 10).toString();

/**
 * What the reader should be able to work out: extra food at the bottom does
 * not lift every level. The top of the chain and every second level below it
 * gain; the ones between are eaten back to where they were. The dashed mark on
 * each bar is the lake before anything was added.
 */
export const controlFigure = figure(['both'], (_ctx, t) => {
  const f = LOOK.frame(W, 236, 3, LOOK.dusk);
  const g = svg('g');
  f.svg.append(g);
  let n = 3;
  let nutrients = 60;
  const seen = new Set<number>();
  const COLORS_LIT = [LIT.plant, LIT.prey, LIT.predator, LOOK.lit(COL.heat)];
  const paint = () => {
    const { cream, pale } = LOOK;
    const x = lakeChain(n, nutrients);
    const low = lakeChain(n, 60);
    const max = [130, 22, 60, 5];
    const x0 = 126;
    redraw(g,
      ...CHAIN.flatMap((c, i) => {
        const y = 172 - i * 50;
        const color = COLORS_LIT[i];
        if (i >= n) return [cream(38, y + 18, c.name, { color: LOOK.color.pale }), pale(x0, y + 18, 'not in this lake')];
        const w = (v: number) => Math.max(2.4, Math.min(1, v / max[i]) * 180);
        const ch = low[i] > 0 ? x[i] / low[i] : 1;
        const was = x0 + w(low[i]);
        return [
          i === 0 ? svg('g', {}, ...Array.from({ length: 9 }, (_, k) => spot(12 + (k % 3) * 7, y + 6 + Math.floor(k / 3) * 7, 2.6, color))) : i === 1 ? shape('flea', 18, y + 13, 22, color) : shape('fish', 18, y + 13, i === 2 ? 20 : 29, color),
          cream(38, y + 18, c.name),
          block(x0, y, w(x[i]), 26, color, { rx: 1.5 }),
          rule(was, y - 5, was, y + 31, LOOK.color.cream, 1.3, '3 3'),
          ...(nutrients > 60 ? [cream(x0 + w(x[i]) + 9, y + 18, ch > 1.15 ? `▲ ×${ch.toFixed(1)}` : 'no change', ch > 1.15 ? {} : { color: LOOK.color.pale })] : []),
        ];
      }),
      pale(392, 230, 'Dashes: before. Each level has its own scale.', { anchor: 'end' }),
    );
    const up = CHAIN.slice(0, n).filter((_, i) => low[i] > 0 && (x[i] ?? 0) / low[i] > 1.15).map((c) => c.name.toLowerCase());
    f.readout.textContent = nutrients <= 60
      ? `A lake of ${n} levels. Add nutrients at the bottom and watch which levels gain.`
      : `${sigx(nutrients / 60)} times the nutrients, ${n} levels: ${up.join(' and ')} gain${up.length === 1 ? 's' : ''}, and the rest stay put. The top of the chain decides where the extra goes.`;
    if (nutrients >= 180) seen.add(n);
    if (seen.has(3) && seen.has(4)) t.done();
  };
  const levels = pick(['Three levels', 'Four levels (add bass)'], 0, (i) => { n = i + 3; paint(); });
  const s = slider('Nutrients fed in', 60, 300, 12, nutrients, (v) => `${sigx(v / 60)}×`, (v) => { nutrients = v; paint(); }, 'rose');
  f.controls.append(levels.node, s.node);
  paint();
  return f.node;
});
