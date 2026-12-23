// Lesson 6, Higher than a pump can lift: the pull on a tree's water column,
// and a suction pump beside a tree.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { words } from '../../../../models/diagram-art/src/type';
import { COL, figure, guessFirst, slider } from './kit';
import { DROP, INK, inked, LOOK } from './look';
import { blade, lines, ribbon, shape, soil } from './plate';
import { many } from './tree';

const W = 400;

/** The water column of a tree: the pull (tension, MPa) in its leaves, its parts, how open its pores are, and the share of pipes broken by air bubbles. */
export function column(height: number, airDry: number, soilDry: number) {
  const soil = soilDry * 2.5;
  const gravity = 0.01 * height;
  // Pores close as the pull from soil and height alone nears 2.2 MPa, which cuts the flow.
  const open = Math.max(0.1, Math.min(1, (2.4 - soil - gravity) / 1.2));
  const flow = 1.4 * airDry * open;
  const tension = soil + gravity + flow;
  const broken = Math.max(0, Math.min(1, (tension - 2.6) / 1.6));
  return { tension, soil, gravity, flow, open, broken };
}

/** A tall conifer from its foot at (x, y), `h` high. */
function conifer(x: number, y: number, h: number, wide: number, trunk: number, held = 1): SVGElement[] {
  const n = Math.max(7, Math.round(h / 9));
  const sprays: P[][] = [];
  for (let i = 0; i < n; i++) {
    const s = 0.34 + (0.63 * i) / (n - 1);
    const long = wide * (1.05 - s) * 1.35 + 4;
    for (const side of [-1, 1]) if ((i * 7 + (side > 0 ? 3 : 0)) % 10 < held * 10) sprays.push(blade(x, y - s * h, long * (0.88 + ((i * 5) % 7) / 28), 8, side > 0 ? 22 : 158, 0.6));
  }
  sprays.push(blade(x, y - 0.95 * h, h * 0.06 + 3, 6, -90));
  return [...many([ribbon([[x, y], [x, y - h * 0.5], [x, y - h * 0.98]], trunk, 1)], COL.bark, 0.7, 1.3), ...many(sprays, COL.leaf, 0.6, 0.9)];
}

/** Pull at which the pipes begin to break, as the model has it. */
const SNAP = 2.6;

/** What the reader should work out: height, dry air and dry soil each add to the pull on the water in the leaves, and past a limit the columns snap. */
export const columnFigure = figure(['embolism'], (_ctx, t) => {
  const f = LOOK.frame(W, 312, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let height = 40;
  let airDry = 0.5;
  let soilDry = 0.2;
  const [bx, unit, ground] = [166, 54, 276];
  const paint = () => {
    const shown = open();
    const c = column(height, airDry, soilDry);
    const up = (m: number) => ground - m * 1.9;
    const seg = (from: number, v: number, color: string) => svg('rect', { x: (bx + from * unit).toFixed(1), y: 44, width: (v * unit).toFixed(1), height: 22, fill: color, 'fill-opacity': 0.78 });
    const parts = [['dry soil holding on', c.soil, COL.soil], ['the weight of the column', c.gravity, COL.leaf], ['drag in the pipes', c.flow, COL.water]] as const;
    const snapped = Math.round(c.broken * 14);
    redraw(g,
      // The tree on its scale.
      ...[0, 40, 80, 120].flatMap((m) => [svg('line', { x1: 34, x2: 146, y1: up(m), y2: up(m), stroke: INK, 'stroke-width': 0.8, opacity: 0.18 }), soft(30, up(m) + 4, m ? `${m}` : '0 m', { anchor: 'end' })]),
      ...soil(34, ground, 112, 30), svg('rect', { x: 34, y: ground, width: 112, height: 30, fill: COL.water, opacity: 0.42 * (1 - soilDry) }),
      ...[-26, -12, 3, 17, 29].map((dx, i) => inked([[90, ground], [90 + dx * 0.5, ground + 7], [90 + dx, ground + 15 + (i % 2) * 7]], INK, 2)),
      ...conifer(90, ground, height * 1.9, 12 + height * 0.27, 4 + height * 0.075, 1 - 0.55 * c.broken),
      soft(90, 306 + 2, soilDry < 0.3 ? 'damp soil' : soilDry < 0.7 ? 'drying soil' : 'dry soil', { anchor: 'middle' }),
      // The pull, and what it is made of.
      ink(bx, 20, 'Pull on water in the leaves'),
      svg('rect', { x: bx, y: 44, width: 4 * unit, height: 22, fill: INK, opacity: 0.08 }),
      ...(shown ? parts.map(([, v, color], i) => seg(parts.slice(0, i).reduce((a, q) => a + q[1], 0), v, color)) : [seg(0, c.tension, COL.co2)]),
      ...[0, 1, 2, 3, 4].map((v) => svg('line', { x1: bx + v * unit, x2: bx + v * unit, y1: 41, y2: 69, stroke: INK, 'stroke-width': v ? 0.8 : 1.3, opacity: v ? 0.3 : 1 })),
      ...[0, 1, 2, 3, 4].map((v) => soft(bx + v * unit, 82, `${v}`, { anchor: v === 4 ? 'end' : v ? 'middle' : 'start' })),
      svg('path', { d: `M${bx + SNAP * unit},38 V72`, stroke: deep(COL.bad), 'stroke-width': 2, 'stroke-dasharray': '4 3' }), soft(388, 36, 'pipes break', { anchor: 'end', color: deep(COL.bad) }),
      words(bx, 106, `${c.tension.toFixed(1)} MPa`, { as: 'title', color: INK, edge: 'none' }), soft(bx + 66, 106, 'below zero'),
      ...(shown ? parts.flatMap(([name, v, color], i) => [svg('rect', { x: bx, y: 118 + i * 18, width: 11, height: 11, fill: color, 'fill-opacity': 0.78, stroke: INK, 'stroke-width': 0.8 }), soft(bx + 17, 128 + i * 18, name), ink(388, 128 + i * 18, v.toFixed(1), { anchor: 'end' })]) : []),
      // A few of the trunk's pipes, close up.
      ink(bx, 194, 'Leaf pores'), ink(388, 194, c.open > 0.8 ? 'wide open' : c.open > 0.4 ? 'partly closed' : 'nearly shut', { anchor: 'end', color: deep(c.open > 0.4 ? COL.leaf : COL.sugar) }),
      ink(bx, 214, 'Pipes broken by bubbles'), ink(388, 214, `${Math.round(c.broken * 100)}%`, { anchor: 'end', color: c.broken ? deep(COL.bad) : INK }),
      svg('rect', { x: bx, y: 222, width: 222, height: 62, fill: COL.wood, opacity: 0.3 }),
      ...Array.from({ length: 14 }, (_, i) => {
        const x = bx + 5 + i * 15.3;
        // Broken in a fixed, scattered order.
        const gone = (i * 5) % 14 < snapped;
        const gap = 234 + ((i * 11) % 17);
        return [
          svg('rect', { x, y: 222, width: 11, height: 62, fill: gone ? '#f6f3e4' : COL.water, 'fill-opacity': gone ? 1 : 0.75, stroke: INK, 'stroke-width': 1.1 }),
          ...(gone ? [svg('path', { d: `M${x},284 V${gap + 32} q5.5,-5 11,0 V284 Z M${x},222 V${gap} q5.5,5 11,0 V222 Z`, fill: COL.water, 'fill-opacity': 0.75 })] : [svg('path', { d: `M${x + 5.5},278 V230 m-3,5 l3,-5 l3,5`, stroke: '#ffffff', 'stroke-width': 1.3, fill: 'none' })]),
        ];
      }).flat(),
      soft(bx, 301, 'some of its pipes, close up'),
    );
    if (!open()) return;
    f.readout.textContent = c.broken > 0.3
      ? `At ${c.tension.toFixed(1)} megapascals of pull the water columns start to snap: air is sucked into the pipes and they stop carrying water. That is cavitation.`
      : c.open < 0.5
        ? 'The leaves have partly shut their pores to cut the pull. They stop losing water, and stop taking in carbon dioxide too.'
        : `The leaves pull at ${c.tension.toFixed(1)} megapascals below zero. Higher trees, drier air and drier soil all pull harder.`;
    if (c.broken > 0.3) t.done();
  };
  const h = slider('Tree height', 10, 120, 5, height, (v) => `${v} m`, (v) => { height = v; paint(); }, 'wood');
  const a = slider('Dry air', 0, 1, 0.05, airDry, (v) => `${Math.round(v * 100)}%`, (v) => { airDry = v; paint(); }, 'light');
  const s = slider('Dry soil', 0, 1, 0.05, soilDry, (v) => `${Math.round(v * 100)}%`, (v) => { soilDry = v; paint(); }, 'soil');
  f.controls.append(h.node, a.node, s.node);
  const open = guessFirst(t, f, {
    ask: 'The soil around a tree dries out. What happens to the pull on the water in its leaves?',
    options: ['It gets stronger', 'It gets weaker', 'It stays the same'],
    answer: 0,
    reveal: 'done',
    sliders: [h, a, s],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- A pump and a tree -------------------------------------------------------------------------------

/** What the reader should work out: the air can push water up only ten meters, so a tree ten times taller must be pulling it. */
export const pumpStill = () => {
  const s = LOOK.still(W, 344);
  const { ink, soft, deep } = LOOK;
  const ground = 312;
  const up = (m: number) => ground - m * 2.45;
  const top = up(116);
  const out: SVGElement[] = [
    ...[0, 50, 100].flatMap((m) => [svg('path', { d: `M196,${up(m)} ${m === 100 ? `h6 M308,${up(m)}` : ''} H388`, stroke: INK, 'stroke-width': 0.8, opacity: 0.2 }), soft(192, up(m) + 4, m ? `${m} m` : '0', { anchor: 'end' })]),
    // The tree: an unbroken column to the top, pulled.
    ...soil(196, ground, 192, 22), ...conifer(343, ground, 116 * 2.45, 42, 13),
    svg('path', { d: `M343,${ground + 12} V${top + 16}`, stroke: INK, 'stroke-width': 5.4 }), svg('path', { d: `M343,${ground + 12} V${top + 16}`, stroke: DROP, 'stroke-width': 3 }),
    svg('path', { d: `M335,${top + 25} l8,-11 l8,11`, fill: 'none', stroke: INK, 'stroke-width': 2.2 }),
    ink(208, 24, 'A coast redwood'), ink(208, 39, '116 m'),
    ...lines(208, 60, ['Water leaving the', 'leaves pulls the', 'whole column up.', 'It holds together,', 'stretched below', 'zero pressure.'], soft),
    // The pump on the same scale: a pipe 18 m tall, water standing only 10 m up it.
    svg('rect', { x: 10, y: ground, width: 168, height: 22, fill: COL.water, opacity: 0.45 }), inked([[10, ground], [80, ground + 0.8], [178, ground]], INK, 1.4),
    svg('rect', { x: 34, y: up(18), width: 15, height: 18 * 2.45 + 14, fill: '#ffffff', 'fill-opacity': 0.75, stroke: INK, 'stroke-width': 1.5 }),
    svg('rect', { x: 35, y: up(10.3), width: 13, height: 10.3 * 2.45 + 13, fill: COL.water, opacity: 0.8 }),
    ...shape([[26, up(18) - 9], [26, up(18) - 9], [57, up(18) - 9], [57, up(18) - 9], [57, up(18)], [57, up(18)], [26, up(18)], [26, up(18)]], COL.co2, 0.7, 1.4), svg('path', { d: `M57,${up(18) - 5} q16,-2 20,-12`, stroke: INK, 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }),
    svg('path', { d: `M14,${up(10.3)} H72`, stroke: deep(COL.heat), 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }), ink(76, up(10.3) + 4, 'about 10 m', { color: deep(COL.heat) }),
    // The air pressing on the water outside the pipe.
    ...[100, 122, 144].map((x) => svg('path', { d: `M${x},${ground - 16} v12 m-4,-5 l4,5 l4,-5`, stroke: INK, 'stroke-width': 1.7, fill: 'none' })), soft(115, ground + 15, 'the air presses down', { anchor: 'middle' }),
    ink(12, 24, 'A suction pump'),
    ...lines(12, 42, ['Suction only takes the', 'air off the top of the', 'pipe. The air outside', 'pushes the water up,', 'and it can’t push it', 'past about 10 meters.', 'Above that the pipe', 'is empty but for vapor.'], soft),
    soft(12, 190, 'Both are drawn', {}), soft(12, 205, 'to one scale.', {}),
    svg('path', { d: `M41,212 V${up(18) - 14} m-4,-6 l4,6 l4,-6`, stroke: LOOK.color.soft, 'stroke-width': 1, fill: 'none' }),
  ];
  s.svg.append(...out);
  return { node: s.node };
};
