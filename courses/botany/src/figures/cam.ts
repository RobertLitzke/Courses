// Lesson 8, Sour in the morning: three ways of photosynthesizing through a
// hot day, and the wreath of cells in a C4 leaf.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { words } from '../../../../models/diagram-art/src/type';
import { COL, figure, guessFirst, player, slider, toggles } from './kit';
import { bodies, cell, INK, LOOK } from './look';
import { bar, blade, shape, stem } from './plate';
import { many } from './tree';

const W = 400;

export const KINDS = ['C3', 'C4', 'CAM'] as const;
export type Kind = (typeof KINDS)[number];

const sun = (h: number) => Math.max(0, Math.sin((Math.PI * (h - 6)) / 12));
/** How hot and dry the air is through the day: worst in mid-afternoon. */
const heat = (h: number) => 0.25 + 0.75 * Math.max(0, Math.sin((Math.PI * (h - 7)) / 15));

/** Whether a plant's pores are open in a given hour, and how wide (0 to 1). */
export function pores(kind: Kind, h: number): number {
  if (kind === 'CAM') return h < 6 || h >= 20 ? 0.5 : 0;
  const l = sun(h);
  return kind === 'C3' ? l * (1 - 0.45 * heat(h)) : 0.55 * l * (1 - 0.45 * heat(h));
}

/** Water lost and sugar made in each hour of a hot day, with or without rubisco's mistake with oxygen. */
export function hour(kind: Kind, h: number, mistake = true): { water: number; sugar: number } {
  const p = pores(kind, h);
  // Water lost grows with how open the pores are and how hot and dry the air is; nights are cool and damp.
  const water = p * (kind === 'CAM' ? 0.12 : 0.4 + 1.6 * heat(h));
  let sugar: number;
  if (kind === 'C3') sugar = p * 1.75 * sun(h) * (mistake ? 1 - (0.15 + 0.3 * heat(h)) : 1);
  else if (kind === 'C4') sugar = sun(h) * 0.82;
  // CAM: acid stored at night, turned into sugar by day behind shut pores.
  else sugar = sun(h) * 0.25;
  return { water, sugar };
}

/** Totals from midnight to `upto` hours. */
export function day(kind: Kind, upto = 24, mistake = true) {
  let water = 0;
  let sugar = 0;
  for (let h = 0; h < upto; h += 0.25) {
    const r = hour(kind, h, mistake);
    water += r.water * 0.25;
    sugar += r.sugar * 0.25;
  }
  return { water, sugar, perWater: water > 0 ? sugar / water : 0 };
}

/** The three plants, 40 or so high, standing at (x, y). */
const PORTRAIT: Record<Kind, (x: number, y: number) => SVGElement[]> = {
  C3: (x, y) => [-9, 0, 9].flatMap((d) => [...stem([[x + d * 0.4, y], [x + d * 0.8, y - 18], [x + d * 1.2, y - 32]], 2, 1.4, '#c9a94a', 0.8, 0.9), ...many([0, 1, 2, 3].flatMap((i) => [-1, 1].map((k) => blade(x + d * 1.2, y - 27 - i * 4, 7, 3.4, -90 + k * 32, 0.45))), '#dcb84e', 0.8, 0.8)]),
  C4: (x, y) => [...stem([[x, y], [x, y - 24], [x, y - 44]], 4, 2.4, COL.leaf, 0.8, 1), ...many([[-10, -28], [-18, -152], [-27, -30], [-34, -150]].map(([dy, deg]) => blade(x, y + dy, 23, 6, deg, 0.4)), COL.leaf, 0.65, 1), ...many([blade(x + 2, y - 15, 15, 7, -66, 0.5)], '#e6c04a', 0.9, 1)],
  CAM: (x, y) => [...shape(cell(x, y - 21, 16, 42, 4, 0.5, 0.02), COL.leaf, 0.6, 1.2), ...shape([[x - 7, y - 16], [x - 7, y - 16], [x - 17, y - 17], [x - 18, y - 30], [x - 12, y - 31], [x - 11, y - 23], [x - 7, y - 23], [x - 7, y - 23]], COL.leaf, 0.6, 1.1), ...shape([[x + 7, y - 22], [x + 7, y - 22], [x + 16, y - 23], [x + 17, y - 36], [x + 11, y - 37], [x + 11, y - 29], [x + 7, y - 29], [x + 7, y - 29]], COL.leaf, 0.6, 1.1), svg('path', { d: `M${x - 3},${y - 5} V${y - 37} M${x + 3},${y - 5} V${y - 37}`, stroke: INK, 'stroke-width': 0.7, 'stroke-dasharray': '1 3' })],
};

/** What the reader should work out: water is lost while pores are open in the heat, so a plant that opens them at night gets most sugar for its water, though little sugar. */
export const pathwaysFigure = figure(['mistake'], (ctx, t) => {
  const f = LOOK.frame(W, 336, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let upto = 0;
  let mistake = true;
  const [X0, SPAN] = [82, 156];
  const X = (h: number) => X0 + (h / 24) * SPAN;
  const paint = () => {
    const shown = open();
    redraw(g,
      ink(X0, 18, 'pores open'), soft(X0 + SPAN, 18, 'gray: night', { anchor: 'end' }), ink(256, 18, 'since midnight'),
      ...KINDS.flatMap((k, i) => {
        const y = 28 + i * 94;
        const floor = y + 74;
        const tot = day(k, upto, mistake);
        const outline = Array.from({ length: 97 }, (_, j) => `L${X(j / 4).toFixed(1)},${(floor - pores(k, Math.min(23.99, j / 4)) * 92).toFixed(1)}`).join(' ');
        return [
          ink(8, y + 12, ['Wheat', 'Corn', 'Cactus'][i]), soft(8, y + 26, k), ...PORTRAIT[k](40, floor + 4),
          svg('rect', { x: X0, y, width: SPAN, height: 74, fill: '#ffffff', opacity: 0.42 }),
          ...[[0, 6], [18, 24]].map(([a, b]) => svg('rect', { x: X(a), y, width: X(b) - X(a), height: 74, fill: '#5a6472', opacity: 0.3 })),
          svg('path', { d: `M${X(0)},${floor} ${outline} L${X(24)},${floor} Z`, fill: COL.leaf, 'fill-opacity': 0.55, stroke: deep(COL.leaf), 'stroke-width': 1.8 }),
          svg('line', { x1: X0, x2: X0 + SPAN, y1: floor, y2: floor, stroke: INK, 'stroke-width': 1.3 }),
          svg('path', { d: `M${X(upto)},${y - 2} V${floor + 3}`, stroke: deep(COL.heat), 'stroke-width': 2 }),
          soft(256, y + 14, 'water lost', { color: deep(COL.water) }), ...bar(256, y + 19, 132, tot.water / 8.4, COL.water, 10),
          soft(256, y + 45, 'sugar made', { color: deep(COL.sugar) }), ...bar(256, y + 50, 132, tot.sugar / 8.4, COL.sugar, 10),
          ...(shown && upto >= 24 ? [ink(256, y + 78, `${tot.perWater.toFixed(1)} sugar per water`)] : []),
        ];
      }),
      ...[0, 6, 12, 18, 24].map((h) => soft(X(h), 306, h === 12 ? 'noon' : `${h}`, { anchor: 'middle' })), soft(X(12), 322, 'hour of the day', { anchor: 'middle' }),
      words(388, 322, `${String(Math.floor(upto)).padStart(2, '0')}:${upto % 1 ? '30' : '00'}`, { as: 'title', color: INK, anchor: 'end', edge: 'none' }),
    );
    if (!shown) return;
    const c3 = day('C3', 24, mistake);
    const c4 = day('C4', 24, mistake);
    f.readout.textContent = upto < 24
      ? `${String(Math.floor(upto)).padStart(2, '0')}:00. ${upto < 6 || upto >= 20 ? 'Night: only the cactus has its pores open, taking in carbon dioxide and storing it as acid.' : 'Day: wheat and corn have their pores open; the cactus keeps its shut and works on its stored acid.'}`
      : !mistake
        ? `Without rubisco's mistake, wheat makes ${c3.sugar > c4.sugar ? 'more sugar than' : 'as much sugar as'} corn: corn's pump only pays off when rubisco is wasting effort on oxygen in the heat.`
        : 'Over the whole hot day, corn makes the most sugar, and the cactus makes by far the most per drop of water, though the least in all.';
    if (!mistake && upto >= 24) t.done();
  };
  const hours = slider('Hour', 0, 24, 0.5, 0, (v) => `${String(Math.floor(v)).padStart(2, '0')}:${v % 1 ? '30' : '00'}`, (v) => { upto = v; paint(); }, 'light');
  const play = player(hours, ctx, { seconds: 10 });
  const sw = toggles(['Take away rubisco’s mistake'], [false], (on) => { mistake = !on[0]; paint(); });
  f.controls.append(play.node, hours.node, sw.node);
  const open = guessFirst(t, f, {
    ask: 'Wheat, corn and a cactus side by side through one hot, dry day. Which makes the most sugar for each litre of water it loses?',
    options: ['Wheat', 'Corn', 'The cactus'],
    answer: 2,
    reveal: 'done',
    sliders: [hours],
    buttons: sw.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- The wreath ----------------------------------------------------------------------------------

/** What the reader should work out: corn has a second set of green cells in a ring round each vein, and wheat does not. */
export const kranzStill = () => {
  const s = LOOK.still(W, 322, LOOK.dusk);
  const { cream, pale, color } = LOOK;
  const EDGE = '#eaf3bf';
  const [FAINT, DARK] = ['#d6e98e', '#2c7a2a'];
  const green = (pts: P[], tint: string, alpha: number, n: number) => [...shape(pts, tint, alpha, 1.2, EDGE), ...bodies(pts, n, 0.7).map(({ at, turn }) => svg('ellipse', { cx: at[0].toFixed(1), cy: at[1].toFixed(1), rx: 2.4, ry: 1.5, fill: tint === DARK ? '#12401a' : '#6aa53e', transform: `rotate(${((turn * 180) / Math.PI).toFixed(0)} ${at[0].toFixed(1)} ${at[1].toFixed(1)})` }))];
  /** A vein, with its pipes. */
  const vein = (x: number, y: number) => [...shape(cell(x, y, 23, 23, 5, 0, 0.03), '#e6d3a3', 0.85, 1.3, EDGE), ...[[-4, -4], [4.5, -4], [0, 4]].map(([dx, dy]) => svg('circle', { cx: x + dx, cy: y + dy, r: 3.2, fill: COL.water, stroke: EDGE, 'stroke-width': 0.9 }))];
  const strip = (top: number, veins: number[], c4: boolean) => {
    const [mid, h] = [top + 46, 92];
    const out: SVGElement[] = [svg('rect', { x: 0, y: top, width: W, height: h, fill: '#2b6450', opacity: 0.5 })];
    const taken = (x: number, y: number, room: number) => veins.some((v) => Math.hypot(x - v, y - mid) < room);
    // The loose cells that fill the leaf, wherever a vein and its rings are not.
    const rng = makeRng(c4 ? 12 : 7);
    const put: P[] = [];
    for (let i = 0; i < 5000; i++) {
      const [x, y] = [rng() * W, top + 16 + rng() * (h - 32)] as P;
      if (taken(x, y, c4 ? 46 : 27) || put.some((q) => Math.hypot((x - q[0]) / 19, (y - q[1]) / 15) < 1)) continue;
      put.push([x, y]);
    }
    put.forEach(([x, y], i) => out.push(...green(cell(x, y, 20, 15.5, i, 0.2, 0.07), FAINT, 0.5, 7)));
    for (const v of veins) {
      if (c4) {
        for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; out.push(...green(blade(v + 27 * Math.cos(a), mid + 27 * Math.sin(a), 15.5, 11, (a * 180) / Math.PI, 0.55, true), FAINT, 0.6, 5)); }
        for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.3; out.push(...green(cell(v + 18.5 * Math.cos(a), mid + 18.5 * Math.sin(a), 15, 15, i, 0.2, 0.04), DARK, 0.95, 7)); }
      } else for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; out.push(...shape(cell(v + 16 * Math.cos(a), mid + 16 * Math.sin(a), 10.5, 10.5, i, 0.2, 0.04), '#dfe8c8', 0.22, 1, EDGE)); }
      out.push(...vein(v, mid));
    }
    // The skin above and below.
    for (let i = 0; i < 17; i++) for (const y of [top + 4, top + h - 4]) out.push(...shape(cell(12 + i * 23.6, y, 23, 9, i, 0.8, 0.03), '#dfe8c8', 0.3, 1, EDGE));
    return out;
  };
  const point = (x1: number, y1: number, x2: number, y2: number) => [svg('path', { d: `M${x1},${y1} L${x2},${y2}`, stroke: color.cream, 'stroke-width': 1.2 }), svg('circle', { cx: x2, cy: y2, r: 2.6, fill: color.cream })];
  s.svg.append(
    cream(12, 22, 'Wheat, a C3 plant'), pale(388, 22, 'both leaves cut across', { anchor: 'end' }),
    ...strip(32, [96, 304], false), ...point(150, 134, 158, 104), ...point(296, 134, 302, 86),
    cream(12, 146, 'one kind of green cell,'), pale(168, 146, 'strewn evenly'), cream(294, 146, 'vein', { anchor: 'middle' }),
    svg('path', { d: 'M12,158 H388', stroke: color.pale, opacity: 0.3 }),
    cream(12, 178, 'Corn, a C4 plant'), pale(388, 178, 'a wreath round each vein', { anchor: 'end' }),
    ...strip(188, [48, 149, 250, 351], true), ...point(120, 290, 137, 249), ...point(262, 290, 279, 257),
    cream(12, 303, 'dark green sheath cells,', { color: '#8fd36a' }), pale(12, 317, 'round the vein'), cream(214, 303, 'pale green cells,', { color: '#dcee9a' }), pale(214, 317, 'round the sheath'),
  );
  return { node: s.node };
};
