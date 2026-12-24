// Lesson 1, The ring in the meadow: a fairy ring spreading year by year with
// its bands of lush and dead grass, two rings that meet, and a still of the
// hidden body under an apple tree and under a mushroom.
//
// The meadow is for: work out that one rule, a fungus cannot grow into used
// soil, makes both the ring and the bare line where two rings meet.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { span } from '../../../../models/diagram-art/src/type';
import { capAbove, key, net } from './pieces';
import { COL, figure, guessFirst, player, slider, toggles } from './kit';
import { INK, LOOK, mushroom, PALE_THREAD, stipple } from './look';

const W = 400;

/** Drawing units to a meter, and the meadow's size in meters. */
const M = 5;
const WIDE = 80;
const DEEP = 40;

/** A fungus starting at (x, y) meters in year `start`, spreading `speed` meters a year. */
export interface Ring { x: number; y: number; start: number; speed: number }

/**
 * Which fungus holds a patch of meadow at (x, y) by year `year`, and how many
 * years since it arrived, or null. A fungus can only spread into soil no
 * other fungus has used: each patch goes to whichever reaches it first, so
 * two rings that meet both stop along the line between them.
 */
export function holder(rings: readonly Ring[], x: number, y: number, year: number): { ring: number; since: number } | null {
  let best = -1;
  let first = Infinity;
  rings.forEach((r, i) => {
    if (r.start > year) return;
    const at = r.start + Math.hypot(x - r.x, y - r.y) / r.speed;
    if (at < first) {
      first = at;
      best = i;
    }
  });
  return best >= 0 && first <= year ? { ring: best, since: year - first } : null;
}

/** The grass in a patch `behind` meters inside the fungus's front (null: the fungus has not reached it). */
export function grass(behind: number | null): 'lush' | 'dead' | 'recovered' | 'plain' {
  if (behind === null) return 'plain';
  if (behind < 1.2) return 'lush';
  if (behind < 2.6) return 'dead';
  return 'recovered';
}

const GRASS = { plain: '#b9c98f', lush: '#5f8a3e', dead: '#d9c08a', recovered: '#c6d1a0' } as const;
const BLADES = '#4d6b35';
const round = (n: number) => n.toFixed(1);

/** The patch a ring holds out to `r` meters, stopped by the line halfway to `other` (rings start together and keep one pace). */
function held(ring: Ring, r: number, other?: Ring): string {
  const gap = other ? Math.hypot(other.x - ring.x, other.y - ring.y) : 0;
  const toward = other ? Math.atan2(other.y - ring.y, other.x - ring.x) : 0;
  const pts = Array.from({ length: 180 }, (_, i) => {
    const a = (i / 180) * Math.PI * 2;
    const lean = Math.cos(a - toward);
    const at = other && lean > 0 ? Math.min(r, gap / 2 / lean) : r;
    return `${round((ring.x + at * Math.cos(a)) * M)},${round((ring.y + at * Math.sin(a)) * M)}`;
  });
  return `M${pts.join('L')}Z`;
}

export const meadowFigure = figure(['meet'], (ctx, t) => {
  const H = DEEP * M;
  const f = LOOK.frame(W, H + 46, 4);
  const g = svg('g');
  const view = svg('svg', { x: 0, y: 0, width: W, height: H, viewBox: `0 0 ${W} ${H}`, overflow: 'hidden' });
  f.svg.append(view, g);
  // Blades of grass, the same through every year.
  const blades = stipple([0, 0, W, H], () => 0.42, BLADES, { size: 1, gap: 5, seed: 12, opacity: 0.4 });
  let year = 20;
  let speed = 0.3;
  let second = false;
  let met = false;
  const rings = (): Ring[] => [
    { x: 24, y: 20, start: 0, speed },
    ...(second ? [{ x: 62, y: 18, start: 0, speed }] : []),
  ];
  const paint = () => {
    const rs = rings();
    const out = speed * year;
    const gap = second ? Math.hypot(rs[1].x - rs[0].x, rs[1].y - rs[0].y) : Infinity;
    const touching = out >= gap / 2;
    if (touching) met = true;
    const across = Math.round(2 * out);
    const bands: SVGElement[] = [];
    const caps: SVGElement[] = [];
    rs.forEach((r, i) => {
      const other = rs[1 - i];
      // From the front inward: lush, dead, recovered (see `grass`).
      for (const [behind, kind] of [[0, 'lush'], [1.2, 'dead'], [2.6, 'recovered']] as const) if (out > behind) bands.push(svg('path', { d: held(r, out - behind, other), fill: GRASS[kind] }));
      const n = Math.max(3, Math.min(34, Math.floor((out * 2 * Math.PI) / 2.6)));
      for (let k = 0; k < n; k++) {
        const a = ((k + 0.5 + 0.3 * Math.sin(k * 5)) / n) * Math.PI * 2;
        const at = out - 0.55 - 0.25 * Math.sin(k * 3);
        const [x, y] = [r.x + at * Math.cos(a), r.y + at * Math.sin(a)];
        const h = holder(rs, x, y, year);
        if (h && h.ring === i && x > 0.6 && x < WIDE - 0.6 && y > 0.6 && y < DEEP - 0.6 && (!other || Math.hypot(x - other.x, y - other.y) - at > 1)) caps.push(capAbove(x * M, y * M, 3.4));
      }
    });
    redraw(view, svg('rect', { width: W, height: H, fill: GRASS.plain }), ...bands, blades, ...caps);
    const marks: SVGElement[] = [];
    if (touching && open()) {
      // The line halfway between the two starts, as far as the fronts have met.
      const [a, b] = rs;
      const [mx, my] = [(a.x + b.x) / 2, (a.y + b.y) / 2];
      const half = Math.sqrt(Math.max(0, out ** 2 - (gap / 2) ** 2));
      const [ux, uy] = [-(b.y - a.y) / gap, (b.x - a.x) / gap];
      const reach = (k: number) => Math.min(half, (k > 0 ? DEEP - my : my) / Math.abs(uy));
      marks.push(svg('path', { d: `M${round((mx + ux * reach(1)) * M)},${round((my + uy * reach(1)) * M)}L${round((mx - ux * reach(-1)) * M)},${round((my - uy * reach(-1)) * M)}`, stroke: INK.ink, 'stroke-width': 1.6, 'stroke-dasharray': '5 4' }));
      if (half > 6) marks.push(LOOK.ink(mx * M + 8, 22, 'both stop here', { edge: '#e4e6c4' }));
    }
    redraw(g,
      ...marks,
      ...(touching ? [] : rs.map((r) => LOOK.ink(r.x * M, r.y * M + (out < 9 ? out * M + 18 : 4), `${across} m across`, { anchor: 'middle', edge: '#dfe4bf' }))),
      ...key(10, H + 18, [{ text: 'lush: nitrogen freed', color: GRASS.lush, as: 'patch' }, { text: 'dead: soil kept dry', color: GRASS.dead, as: 'patch' }, { text: 'recovered', color: GRASS.recovered, as: 'patch' }], 9),
      capAbove(16, H + 33, 4.4),
      LOOK.soft(28, H + 37, 'mushrooms, at the front only'),
      span(338, H + 32, 388, H + 32, INK.ink),
      LOOK.soft(330, H + 37, '10 m', { anchor: 'end' }),
    );
    if (!open()) return;
    f.readout.textContent = second && touching
        ? `Year ${year}. Where the two rings meet, both stop: neither fungus can grow into soil the other has already used, so the meeting line stays bare of mushrooms, as Wollaston saw in 1807.`
        : `Year ${year}. The ring is about ${across} ${across === 1 ? 'meter' : 'meters'} across. Its mushrooms stand only at the edge, where the fungus is reaching fresh soil; behind it the grass dies back, then recovers.`;
    if (met) t.done();
  };
  const years = slider('Years', 1, 120, 1, year, (v) => `${v}`, (v) => { year = v; paint(); }, 'cap');
  const play = player(years, ctx, { seconds: 10 });
  const sp = slider('Spread each year', 0.1, 0.5, 0.05, speed, (v) => `${Math.round(v * 100)} cm`, (v) => { speed = v; paint(); }, 'hypha');
  const two = toggles(['A second fungus nearby'], [false], (on) => { second = on[0]; paint(); });
  f.controls.append(play.node, years.node, sp.node, two.node);
  const open = guessFirst(t, f, {
    ask: 'Two fairy rings are growing toward each other across a lawn. What happens where they meet?',
    options: ['They cross and carry on', 'Both stop where they meet', 'The bigger one swallows the smaller'],
    answer: 1,
    reveal: 'done',
    sliders: [years, sp],
    buttons: [...two.buttons, play.node],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- The hidden body (still) ------------------------------------------------------------------------

export const fruitStill = () => {
  const s = LOOK.still(W, 268);
  const ground = 122;
  const [tree, cap] = [98, 292];
  const crown = [[tree, 46, 46, 34], [tree - 34, 56, 32, 25], [tree + 34, 54, 33, 26], [tree - 14, 34, 32, 24], [tree + 16, 32, 31, 22]] as const;
  const inCrown = (x: number, y: number) => crown.some(([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 0.95);
  const threads = net(cap, ground + 6, { from: 0.06, to: Math.PI - 0.06, threads: 17, reach: (a) => 58 + 34 * Math.abs(Math.cos(a)), seed: 7 });
  const soil = svg('linearGradient', { id: 'fungi-fruit-soil', x1: 0, x2: 0, y1: 0, y2: 1 }, svg('stop', { offset: 0, 'stop-color': LOOK.dusk[1] }), svg('stop', { offset: 1, 'stop-color': LOOK.dusk[0] }));
  s.svg.append(
    svg('defs', {}, soil),
    svg('rect', { x: 0, y: ground, width: W, height: 268 - ground, fill: 'url(#fungi-fruit-soil)' }),
    stipple([0, ground, W, 268 - ground], (_, y) => 0.4 - (y - ground) / 420, '#8a6470', { size: 1.1, gap: 4, opacity: 0.5 }),
    // The tree: trunk, crown, apples, and roots running down from the trunk.
    ...[-58, -34, -12, 14, 36, 60].map((dx) => svg('path', { d: `M${tree + dx * 0.08},${ground - 2} C${tree + dx * 0.3},${ground + 26} ${tree + dx * 0.7},${ground + 22} ${tree + dx},${ground + 70 - Math.abs(dx) * 0.45}`, stroke: '#a07a5c', 'stroke-width': 4.4 - Math.abs(dx) / 28, fill: 'none', 'stroke-linecap': 'round' })),
    svg('path', { d: `M${tree - 6},60 L${tree - 10},${ground + 2} H${tree + 10} L${tree + 6},60 Z`, fill: COL.wood }),
    ...crown.map(([cx, cy, rx, ry]) => svg('ellipse', { cx, cy, rx, ry, fill: '#7fa55f' })),
    stipple([tree - 68, 8, 136, 76], (x, y) => (inCrown(x, y) ? 0.12 + 0.55 * Math.max(0, (x - tree) / 70 + (y - 46) / 60) : 0), '#2f4a26', { size: 1.3, gap: 2.8, opacity: 0.6 }),
    ...[[62, 50], [112, 30], [131, 62], [86, 68], [92, 36]].map(([x, y]) => svg('g', {}, svg('circle', { cx: x, cy: y, r: 5.4, fill: COL.bad }), svg('circle', { cx: x - 1.7, cy: y - 1.8, r: 1.5, fill: '#fff', opacity: 0.6 }))),
    // The fungus: all thread, wide and shallow, with one mushroom up.
    svg('svg', { x: 200, y: ground, width: 200, height: 268 - ground, viewBox: `200 ${ground} 200 ${268 - ground}` },
    svg('path', { d: threads.fine, stroke: PALE_THREAD, 'stroke-width': 0.8, fill: 'none', opacity: 0.6 }),
    svg('path', { d: threads.main, stroke: PALE_THREAD, 'stroke-width': 1.3, fill: 'none', opacity: 0.9 })),
    mushroom(cap, ground + 3, 58),
    ...LOOK.tag([cap + 20, ground - 50], [cap - 4, 26], 'mushroom: the fruit', [], { anchor: 'middle' }),
    LOOK.ink(tree + 62, 92, 'apples:', {}), LOOK.ink(tree + 62, 107, 'the fruit'),
    ...[tree, cap].map((x) => svg('rect', { x: x - 92, y: 219, width: 184, height: 42, rx: 6, fill: '#21121d', opacity: 0.55 })),
    LOOK.cream(tree, 236, 'An apple is', { anchor: 'middle' }), LOOK.cream(tree, 252, 'the fruit of a tree', { anchor: 'middle' }),
    LOOK.cream(cap, 236, 'A mushroom is', { anchor: 'middle' }), LOOK.cream(cap, 252, 'the fruit of a fungus', { anchor: 'middle' }),
    svg('rect', { x: cap - 88, y: 193, width: 176, height: 19, rx: 5, fill: '#2c1922', opacity: 0.82 }),
    LOOK.cream(cap, 207, 'mycelium: the fungus itself', { anchor: 'middle', edge: '#2c1922', color: PALE_THREAD }),
    LOOK.cream(tree, 207, 'roots', { anchor: 'middle', edge: '#2c1922', color: '#dcb695' }),
  );
  return { node: s.node };
};
