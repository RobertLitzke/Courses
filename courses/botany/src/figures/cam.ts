// Lesson 8, Sour in the morning: three ways of photosynthesising through a
// hot day, and the wreath of cells in a C4 leaf.

import { svg } from 'didactics/dom';
import { label, line, redraw, small, type P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { COL, figure, frame, guessFirst, player, slider, toggles } from './kit';
import { bodies, cell, LOOK } from './look';
import { blade, shape } from './plate';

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

export const pathwaysFigure = figure(['mistake'], (ctx, t) => {
  const f = frame(W, 240, 3);
  const g = svg('g');
  f.svg.append(g);
  let upto = 0;
  let mistake = true;
  const paint = () => {
    const shown = open();
    const colX = [40, 160, 280];
    const parts: (SVGElement | null)[] = [];
    // A strip of the day for each plant, shaded where its pores are open.
    KINDS.forEach((k, i) => {
      const x = colX[i];
      const tot = day(k, upto, mistake);
      parts.push(label(x + 40, 20, k === 'C3' ? 'C3: wheat' : k === 'C4' ? 'C4: corn' : 'CAM: cactus', { anchor: 'middle', bold: true }));
      for (let h = 0; h < 24; h++) {
        const p = pores(k, h + 0.5);
        parts.push(svg('rect', { x: x + (h / 24) * 80, y: 30, width: 80 / 24 + 0.3, height: 12, fill: p > 0.02 ? COL.leaf : h >= 6 && h < 18 ? '#efe3b8' : '#b9bcc4', opacity: p > 0.02 ? 0.35 + 0.65 * Math.min(1, p / 0.6) : 1 }));
      }
      parts.push(line(x + (upto / 24) * 80, 26, x + (upto / 24) * 80, 46, COL.heat, 1.6), small(x, 54, '0h', { soft: true }), small(x + 40, 54, 'noon', { anchor: 'middle', soft: true }), small(x + 80, 54, '24h', { anchor: 'end', soft: true }));
      // Water and sugar so far, as two bars.
      const wH = Math.min(120, tot.water * 9);
      const sH = Math.min(120, tot.sugar * 9);
      parts.push(
        svg('rect', { x: x + 6, y: 190 - wH, width: 28, height: wH, fill: COL.water }),
        svg('rect', { x: x + 46, y: 190 - sH, width: 28, height: sH, fill: COL.sugar }),
        small(x + 20, 204, 'water', { anchor: 'middle', fill: COL.water }),
        small(x + 60, 204, 'sugar', { anchor: 'middle', fill: COL.sugar }),
        shown && upto >= 24 ? small(x + 40, 224, `${tot.perWater.toFixed(1)} sugar per water`, { anchor: 'middle', bold: true }) : null,
      );
    });
    parts.push(small(40, 74, 'Green: pores open; grey: night. Bars: totals since midnight. A model.', { soft: true }), line(30, 190, 370, 190, COL.ink, 1));
    redraw(g, ...parts);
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
