// Lesson 16, A log's afterlife: the fungi that follow one another through a
// fallen log, year by year, with the wood that is left, for an oak or a
// Douglas-fir, lying on the ground or held off it.
//
// For: work out why different fungi take the log in turn. Each group follows
// how much of the wood is gone, so a slower rot stretches every stage. A
// marquee: the reader picks the log and runs the years.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { fade } from '../../../../models/diagram-art/src/paint';
import { stage, type Ctx, type Stage } from '../../../../models/diagram-art/src/stage';
import { axes } from '../../../../models/diagram-art/src/axes';
import { figure, pick, player, slider, toggles } from './kit';
import { INK, LOOK, stipple } from './look';
import { paintLog, paintWood } from './log-art';
import { key } from './pieces';

const W = 400;
const YEARS = 120;

export const TREES = [
  { name: 'Oak', k: 0.035 },
  { name: 'Douglas-fir', k: 0.012 },
] as const;

/** Share of the log's wood left after `years`. Off the ground it stays drier and rots far slower. */
export function woodLeft(tree: number, years: number, ground = true): number {
  return Math.exp(-TREES[tree].k * (ground ? 1 : 0.35) * years);
}

const bump = (x: number, at: number, w: number) => Math.exp(-(((x - at) / w) ** 2));

/** Relative activity of four groups of fungi in the log, by how far decay has gone and how long it has lain. */
export function stages(tree: number, years: number, ground = true): { pioneers: number; rotters: number; fighters: number; late: number } {
  const done = 1 - woodLeft(tree, years, ground);
  const pioneers = Math.exp(-years / 2.5) * 1.2;
  const rotters = bump(done, 0.22, 0.2) * Math.min(1, years / 2);
  const fighters = bump(done, 0.55, 0.2);
  const late = 1 / (1 + Math.exp(-(done - 0.72) / 0.07));
  const sum = pioneers + rotters + fighters + late || 1;
  return { pioneers: pioneers / sum, rotters: rotters / sum, fighters: fighters / sum, late: late / sum };
}

const GROUPS = [
  { key: 'pioneers', name: 'already inside', color: '#ef7fa3' },
  { key: 'rotters', name: 'first rotters', color: '#d98a55' },
  { key: 'fighters', name: 'invaders', color: '#b48ccb' },
  { key: 'late', name: 'soil and root fungi', color: '#5dbdba' },
] as const;

export const logFigure = figure(['decades'], (ctx, t) => {
  let tree = 0;
  let year = 0;
  let ground = true;
  let sawOak = false;
  let sawFir = false;
  const H = 372;
  const art: Stage = stage(W, H, (c: Ctx) => {
    art.still(c, 'wood', (s) => paintWood(s, W, H));
    paintLog(c, { fir: tree === 1, ground, left: woodLeft(tree, year, ground), ...stages(tree, year, ground) });
    c.fillStyle = fade('#1a0d15', 0.82);
    c.beginPath(); c.roundRect(6, 192, 388, 174, 8); c.fill();
  }, 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const paint = () => {
    const left = woodLeft(tree, year, ground);
    const ax = axes(LOOK, { x: 44, y: 216, w: 340, h: 86, dusk: true, across: { from: 0, to: YEARS, marks: [0, 30, 60, 90, 120] }, up: { from: 0, to: 1, marks: [[0, '0%'], [0.5, '50%'], [1, '100%']] } });
    // Each group's share of the fungi at work, stacked, up to this year.
    const upto = Array.from({ length: year + 1 }, (_, y) => ({ y, s: stages(tree, y, ground) }));
    let base = upto.map(() => 0);
    const bands = GROUPS.map(({ key: k, color }) => {
      const next = upto.map(({ s }, i) => base[i] + s[k]);
      const band = ax.between(upto.map(({ y }, i) => [y, next[i]] as const), upto.map(({ y }, i) => [y, base[i]] as const), color, 0.82);
      base = next;
      return band;
    });
    const wood = upto.map(({ y }) => [y, woodLeft(tree, y, ground)] as const);
    redraw(g,
      LOOK.cream(12, 33, `Year ${year}`, { as: 'figure' }),
      LOOK.cream(388, 22, TREES[tree].name, { as: 'title', anchor: 'end' }), LOOK.pale(388, 38, ground ? 'on the ground' : 'held off the ground', { anchor: 'end' }),
      ...ax.ground, ...bands,
      ax.curve(wood, LOOK.dusk[0], 5), ax.curve(wood, '#ffffff', 2.4), ax.dot(year, left, '#ffffff', 5),
      LOOK.cream(44, 208, 'share of the fungi at work'), LOOK.cream(384, 208, `wood left: ${Math.round(left * 100)}%`, { anchor: 'end', color: '#ffffff' }),
      ...key(14, 341, [...GROUPS.slice(0, 3).map(({ name: text, color }) => ({ text, color, as: 'patch' as const }))], 16, true),
      ...key(14, 358, [{ text: GROUPS[3].name, color: GROUPS[3].color, as: 'patch' }, { text: 'wood left', color: '#ffffff' }], 16, true),
      LOOK.pale(384, 358, 'years since it fell', { anchor: 'end' }),
    );
    art.paint();
    if (tree === 0 && year >= 40) sawOak = true;
    if (tree === 1 && year >= 40) sawFir = true;
    const s = stages(tree, year, ground);
    const top = (Object.keys(s) as (keyof typeof s)[]).reduce((a, b) => (s[a] > s[b] ? a : b));
    f.readout.textContent = {
      pioneers: 'The first fungi were already in the living tree, waiting. As the wood dries they wake and take the easy sugars.',
      rotters: 'Spores land and grow in; the first wood-rotters take hold, each in its own part of the log, and brackets appear.',
      fighters: 'Stronger fungi invade the first rotters’ territory, fighting along dark lines, and the wood softens.',
      late: `The log is soft and crumbling, threaded with soil fungi and tree roots. ${tree === 1 && ground ? 'Seedlings can grow on it, as on a nurse log.' : ''}`,
    }[top] + (ground ? '' : ' Held off the ground, it stays drier and every stage comes later.');
    if (sawOak && sawFir) t.done();
  };
  const ys = slider('Years', 0, YEARS, 1, year, (v) => `${v}`, (v) => { year = v; paint(); }, 'wood');
  const play = player(ys, ctx, { seconds: 10 });
  const tp = pick(TREES.map((x) => x.name), 0, (i) => { tree = i; paint(); });
  const gt = toggles(['Lying on the ground'], [true], (v) => { ground = v[0]; paint(); });
  f.controls.append(tp.node, gt.node, play.node, ys.node);
  paint();
  return f.node;
});

// ---- Territories in a cut log (still) ----------------------------------------------------------------

export const territoriesStill = () => {
  const s = LOOK.still(W, 226);
  const [cx, cy, r] = [106, 113, 86];
  const WALL = '#2b1712';
  const polar = (a: number, q: number): [number, number] => [cx + q * Math.cos((a * Math.PI) / 180), cy + q * Math.sin((a * Math.PI) / 180)];
  const pt = (a: number, q: number) => polar(a, q).map((v) => v.toFixed(1)).join(',');
  // A wall wavers from the heart of the log to its edge.
  const wall = (a: number) => Array.from({ length: 10 }, (_, i) => pt(a + (i ? 5 * Math.sin(i * 1.7 + a) : 0), (r * i) / 9));
  const area = (a0: number, a1: number) => `M${wall(a0).join('L')}A${r},${r} 0 0 1 ${wall(a1)[9]}L${wall(a1).reverse().join('L')}Z`;
  const [first, second, brown] = [[-100, 10], [10, 140], [140, 260]];
  const invader = `M${pt(-72, r)} Q${cx + 12},${cy - 38} ${cx + 44},${cy - 28} T${pt(-6, r)} A${r},${r} 0 0 0 ${pt(-72, r)} Z`;
  const shades = { first: '#e9d3a4', second: '#cfa97a', brown: '#93593a', invader: '#fbf0dc' };
  const within = (a0: number, a1: number) => (x: number, y: number) => { const a = (Math.atan2(y - cy, x - cx) * 180) / Math.PI; const b = a < a0 ? a + 360 : a; return Math.hypot(x - cx, y - cy) < r - 4 && b > a0 + 6 && b < a1 - 6 ? 0.5 : 0; };
  const box = [cx - r, cy - r, 2 * r, 2 * r] as const;
  const tag = (y: number, fill: string, name: string, note: string) => [svg('rect', { x: 214, y: y - 11, width: 15, height: 15, rx: 3, fill, stroke: WALL, 'stroke-width': 1.4 }), LOOK.ink(236, y + 1, name), LOOK.soft(236, y + 15, note)];
  s.svg.append(
    svg('circle', { cx: cx + 2, cy: cy + 4, r: r + 10, fill: INK.ink, opacity: 0.15 }),
    svg('path', { d: Array.from({ length: 60 }, (_, i) => pt(i * 6, r + 8 + 1.6 * Math.sin(i * 1.4) + 1.4 * Math.sin(i * 5.1))).reduce((d, p, i) => d + (i ? 'L' : 'M') + p, '') + 'Z', fill: '#5e4334' }),
    ...([[first, shades.first], [second, shades.second], [brown, shades.brown]] as const).map(([[a, b], fill]) => svg('path', { d: area(a, b), fill })),
    stipple(box, within(140, 260), '#3a1a10', { size: 1.3, gap: 3.4, opacity: 0.6 }), stipple(box, within(10, 140), '#7a5230', { size: 1.1, gap: 4.4, seed: 7, opacity: 0.6 }),
    // The tree's own rings still show through.
    ...[1, 2, 3, 4, 5, 6, 7].map((k) => svg('circle', { cx: cx - 3, cy: cy + 2, r: (r * k) / 8, fill: 'none', stroke: WALL, 'stroke-width': 0.9, opacity: 0.18 })),
    svg('path', { d: invader, fill: shades.invader, stroke: WALL, 'stroke-width': 3.4, 'stroke-linejoin': 'round' }),
    ...[-100, 10, 140].map((a) => svg('path', { d: `M${wall(a).join('L')}`, stroke: WALL, 'stroke-width': 3.4, fill: 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' })),
    LOOK.ink(214, 28, 'A cut log, end on', { as: 'title' }),
    ...tag(56, shades.first, 'a white rot fungus', 'holds its ground here'),
    ...tag(93, shades.second, 'a second white rot', 'a different fungus'),
    ...tag(130, shades.brown, 'a brown rot fungus', 'leaves the lignin'),
    ...tag(167, shades.invader, 'an invader', 'taking new ground'),
    svg('path', { d: 'M212,203q5,-3 9,0t9,0', stroke: WALL, 'stroke-width': 3.4, fill: 'none', 'stroke-linecap': 'round' }), LOOK.ink(236, 207, 'walls where two meet'),
  );
  return { node: s.node };
};
