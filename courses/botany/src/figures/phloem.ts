// Lesson 9, The ring around the trunk: a tree with a ring of bark cut away
// (or its wood cut instead), and Münch's two-bulb model of pressure flow.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { stir } from '../../../../models/diagram-art/src/stage';
import { blend } from '../../../../models/diagram-art/src/tone';
import { PACE, traffic, TRAIL } from '../../../../models/diagram-art/src/traffic';
import { words } from '../../../../models/diagram-art/src/type';
import { COL, figure, guessFirst, pick, player, slider, toggles } from './kit';
import { cell, INK, inked, LOOK, through, wash } from './look';
import { bar, lines, ribbon, shape, soil } from './plate';
import { boxy, many, tree } from './tree';

const W = 400;

export type Cut = 'none' | 'bark' | 'wood';

/** A tree month by month after a cut: sugar stored in the roots, live roots, live leaves (each 0 to 1), and the swelling above a bark ring. */
export function girdled(cut: Cut, months: number) {
  let stored = 1;
  let roots = 1;
  let leaves = 1;
  let swell = 0;
  const out = [{ stored, roots, leaves, swell }];
  for (let m = 1; m <= months; m++) {
    if (cut === 'bark') {
      // No sugar comes down; the roots live on their store, then starve; the leaves wilt once the roots fail.
      stored = Math.max(0, stored - 0.07);
      if (stored < 0.25) roots = Math.max(0, roots - 0.18);
      leaves = Math.min(leaves, Math.max(0, Math.min(1, (roots - 0.25) / 0.5)));
      swell = Math.min(1, swell + 0.08);
    } else if (cut === 'wood') {
      // No water goes up: the leaves wilt in days; the roots go on until their store runs out.
      leaves = 0;
      stored = Math.max(0, stored - 0.07);
      if (stored < 0.25) roots = Math.max(0, roots - 0.18);
    }
    out.push({ stored, roots, leaves, swell });
  }
  return out;
}

/** What the reader should work out: water goes up the wood and sugar down the bark, so a ring of bark starves the roots first and the leaves only after them. */
export const girdleFigure = figure(['roots'], (ctx, t) => {
  const f = LOOK.frame(W, 320, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let cut: Cut = 'bark';
  let month = 0;
  const [cx, ground, ringY] = [116, 244, 212];
  const paint = () => {
    const shown = open();
    const s = girdled(cut, 30)[month];
    const swell = s.swell * 8;
    const up = shown && s.leaves > 0 && s.roots > 0.3 && !(cut === 'wood' && month);
    const water = (y0: number, y1: number) => svg('path', { d: `M${cx},${y0} V${y1} m-6,8 l6,-9 l6,9`, stroke: deep(COL.water), 'stroke-width': 3.4, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    const sugar = (x: number, y0: number, y1: number) => svg('path', { d: `M${x},${y0} V${y1} m-5,-7 l5,8 l5,-8`, stroke: COL.sugar, 'stroke-width': 3.2, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    const makes = s.leaves > 0.1;
    const roots = blend('#4a3a2c', '#c9a36a', s.roots);
    const [l, r] = [cx - 17, cx + 17];
    // Bark on one side, from the crown down to the ground, thick where sugar piles up over the ring.
    const bark = (side: 1 | -1): P[][] => {
      const x = side < 0 ? l : r;
      const out = (d: number) => x + side * d;
      if (cut !== 'bark') return [boxy([x, 146], [out(9), 146], [out(10), ground], [x, ground])];
      return [[[x, 146], [x, 146], [out(8), 146], [out(8), 146], [out(8 + swell * 0.3), 180], [out(9 + swell), 197], [out(8 + swell * 0.8), ringY - 5], [x, ringY - 5], [x, ringY - 5]], boxy([x, ringY + 9], [out(9), ringY + 9], [out(10), ground], [x, ground])];
    };
    redraw(g,
      ...soil(4, ground, 232, 72),
      ...many([[-92, 40], [-58, 58], [-22, 66], [20, 64], [56, 56], [92, 42]].map(([dx, dy], i) => ribbon([[cx + dx * 0.1, ground - 2], [cx + dx * 0.35, ground + 12 + (i % 2) * 5], [cx + dx * 0.7, ground + dy * 0.7], [cx + dx, ground + dy]], 9, 1.5)), roots, 0.85, 1.2),
      ...tree(cx, 150, { h: 108, spread: 78, trunk: 46, branches: 14, leaves: 9, leaf: [15, 7.5], droop: 0.34, bare: 0.26, seed: 8, held: 0.35 + 0.65 * s.leaves, color: s.leaves > 0.6 ? COL.leaf : blend('#9a7b4f', '#a3a04a', s.leaves) }),
      // The trunk split open: wood in the middle, bark at each side.
      ...shape(boxy([l, 146], [r, 146], [r, ground], [l, ground]), '#e6cf9c', 0.95, 1.2), ...many([...bark(-1), ...bark(1)], COL.bark, 0.85, 1.3),
      ...(cut === 'wood' ? [svg('rect', { x: l + 1, y: ringY - 3, width: 32, height: 9, fill: '#eaf0da', stroke: deep(COL.bad), 'stroke-width': 1.4 })] : []),
      ...(cut === 'bark' ? [svg('path', { d: `M${l - 9},${ringY - 5} v14 M${r + 9},${ringY - 5} v14`, stroke: deep(COL.bad), 'stroke-width': 1.6, 'stroke-dasharray': '3 2' })] : []),
      ...(up ? (cut === 'wood' ? [water(ground, ringY + 14)] : [water(ground - 4, 158)]) : []),
      ...(shown && makes && !(cut === 'wood' && month) ? [l - 4, r + 4].map((x) => sugar(x, 152, cut === 'bark' ? 192 : ground - 6)) : []),
      ...(cut === 'none' ? [] : [ink(236, ringY + 8, cut === 'bark' ? 'ring of bark cut' : 'wood cut, bark left', { color: deep(COL.bad), anchor: 'start' }), svg('path', { d: `M232,${ringY + 4} H${r + 14}`, stroke: deep(COL.bad), 'stroke-width': 1.2 })]),
      ...(shown ? [svg('path', { d: 'M242,240 v-11 m-4,4 l4,-5 l4,5', stroke: deep(COL.water), 'stroke-width': 2.4, fill: 'none' }), soft(254, 240, 'water, up the wood', { color: deep(COL.water) }), svg('path', { d: 'M242,247 v11 m-4,-4 l4,5 l4,-5', stroke: COL.sugar, 'stroke-width': 2.4, fill: 'none' }), soft(254, 258, 'sugar, down the bark', { color: deep(COL.sugar) })] : []),
      ...(swell > 3 && shown ? [soft(238, 194, 'bark swells above it')] : []),
      // Gauges.
      words(244, 26, `Month ${month}`, { as: 'title', color: INK, edge: 'none' }),
      ...([['Leaves alive', s.leaves, COL.leaf], ['Sugar stored in roots', s.stored, COL.sugar], ['Roots alive', s.roots, COL.wood]] as const).flatMap(([name, v, color], i) => [ink(244, 52 + i * 40, name), ...bar(244, 59 + i * 40, 142, v, color, 12)]),
      ...lines(244, 286, cut === 'none' ? ['An uncut tree.'] : ['Times are typical', 'of a young tree.'], soft),
    );
    if (!open()) return;
    f.readout.textContent = cut === 'none'
      ? 'Uncut: leaves send sugar down, roots send water up, and both stay alive.'
      : cut === 'wood'
        ? 'Cut the wood and leave the bark: the leaves wilt within days, because no water reaches them.'
        : month === 0
          ? 'A ring of bark taken off all round the trunk, down to the wood. Press Play.'
          : s.roots < 0.3
            ? `Month ${month}: the roots have starved. Now they can't take up water, and the leaves above, green all this time, are dying too.`
            : `Month ${month}: the leaves are green and the wood still carries water up. But no sugar comes down past the ring: it piles up and the bark above swells, while the roots live on their store.`;
    if (cut === 'bark' && s.roots < 0.3) t.done();
  };
  const months = slider('Months', 0, 30, 1, 0, (v) => `${v}`, (v) => { month = v; paint(); }, 'wood');
  const play = player(months, ctx, { seconds: 8 });
  const which = pick(['No cut', 'Ring of bark cut away', 'Wood cut, bark left'], 1, (i) => { cut = (['none', 'bark', 'wood'] as const)[i]; months.set(0); });
  f.controls.append(which.node, play.node, months.node);
  const open = guessFirst(t, f, {
    ask: 'Malpighi cuts a ring of bark all the way round a trunk, leaving the wood. Which dies first?',
    options: ['The leaves', 'The roots', 'The bark above the cut'],
    answer: 1,
    reveal: 'done',
    sliders: [months],
    buttons: which.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Münch's bulbs -----------------------------------------------------------------------------------

/** Sugar in the source and sink bulbs and the flow between them, minute by minute. */
export function munch(loading: number, unloading: boolean, minutes: number) {
  let source = 0;
  let sink = 0;
  let flow = 0;
  const out = [{ source, sink, flow }];
  for (let m = 1; m <= minutes; m++) {
    // The leaf keeps its end topped up with sugar; water rushes in by osmosis and the pressure drives sap down the tube.
    source = loading * 1.2;
    flow = Math.max(0, 0.25 * (source - sink));
    sink += flow * 0.5;
    if (unloading) sink *= 0.6;
    out.push({ source, sink, flow });
  }
  return out;
}

/** What the reader should work out: sap flows because the sugary end draws in more water than the other, so when the sink fills with sugar too the flow dies. */
export const munchFigure = figure(['stops'], (ctx, t) => {
  const f = LOOK.frame(W, 282, 3);
  const g = svg('g');
  const { ink, soft, deep } = LOOK;
  // Sap in the tube: marks that travel while the reader plays, more of them for a faster flow.
  const sap = traffic({ edge: INK });
  f.svg.append(g, sap.node);
  let loading = 0.6;
  let unloading = true;
  let minute = 0;
  let run = 0;
  let speed = 0;
  const [A, B, Y] = [80, 320, 122];
  const [from, to] = [A + 60, B - 60];
  const flow = () => {
    const n = speed > 0.01 ? Math.max(1, Math.round(speed * 26)) : 0;
    const gap = (to - from) / Math.max(1, n);
    sap.draw(Array.from({ length: n }, (_, i) => {
      const at = (run + i * gap) % (to - from);
      return { key: i, x: from + at, y: Y, color: COL.sugar, angle: 0, trail: Math.min(TRAIL, at, gap * 0.6), k: Math.min(1, 0.4 + at / 20, 0.4 + (to - from - at) / 20) };
    }));
  };
  const move = stir(f.svg, ctx, (dt) => { run += dt * PACE; flow(); }, 1.6);
  const paint = () => {
    const now = munch(loading, unloading, 60)[minute];
    speed = now.flow;
    const arrows = (cx: number, n: number, way: 1 | -1) => Array.from({ length: n }, (_, i) => cx + (i - (n - 1) / 2) * 24).map((x) => svg('path', { d: way > 0 ? `M${x},44 V70 m-5,-6 l5,7 l5,-7` : `M${x},72 V46 m-5,6 l5,-7 l5,7`, stroke: deep(COL.water), 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
    const bulb = (cx: number, v: number, name: string, sub: string) => {
      const skin = cell(cx, Y, 118, 92, cx, 0.05, 0.015);
      const n = Math.round(v * 24);
      return [
        svg('path', { d: through(skin, true), fill: '#f6f8ea' }), wash(through(skin, true), COL.sugar, 0.1 + 0.4 * Math.min(1, v / 1.2), [0, 0]),
        ...Array.from({ length: n }, (_, i) => { const [a, r] = [i * 2.4 + cx, Math.sqrt((i + 0.5) / Math.max(n, 12))]; return svg('circle', { cx: (cx + Math.cos(a) * r * 48).toFixed(1), cy: (Y + Math.sin(a) * r * 36).toFixed(1), r: 5, fill: COL.sugar, stroke: INK, 'stroke-width': 0.9 }); }),
        inked(skin, INK, 2.4, true),
        ink(cx, 206, name, { anchor: 'middle' }), soft(cx, 221, sub, { anchor: 'middle' }),
        ...bar(cx - 60, 232, 120, v / 1.2, COL.water, 11), soft(cx, 258, 'pull of its sugar on water', { anchor: 'middle' }),
      ];
    };
    const pull = (v: number) => (v < 0.02 ? 0 : Math.max(1, Math.round((v / 1.2) * 4)));
    redraw(g,
      svg('rect', { x: 8, y: 34, width: 384, height: 150, fill: COL.water, opacity: 0.17 }), soft(200, 50, 'water bath', { anchor: 'middle', color: deep(COL.water) }),
      svg('rect', { x: 130, y: Y - 11, width: 140, height: 22, fill: '#fbf6e2', stroke: INK, 'stroke-width': 1.8 }), svg('rect', { x: 131, y: Y - 10, width: 138, height: 20, fill: COL.sugar, opacity: 0.12 + Math.min(0.3, speed * 1.4) }),
      ...bulb(A, now.source, 'Source: a leaf', 'sugar loaded in'), ...bulb(B, now.sink, 'Sink: a root or fruit', unloading ? 'sugar used up' : 'sugar kept'),
      ...arrows(A, pull(now.source), 1), ...arrows(B, unloading ? pull(speed * 3) : pull(now.sink), unloading ? -1 : 1),
      ...(minute ? [soft(A, 24, 'water drawn in', { anchor: 'middle', color: deep(COL.water) }), ...(unloading ? [soft(B, 24, 'water pushed out', { anchor: 'middle', color: deep(COL.water) })] : now.sink > 0.02 ? [soft(B, 24, 'water drawn in here too', { anchor: 'middle', color: deep(COL.water) })] : [])] : []),
      ink(200, 100, speed > 0.01 ? `sap flow ${(speed * 10).toFixed(1)}` : 'no flow', { anchor: 'middle', color: speed > 0.01 ? INK : deep(COL.bad) }),
      soft(200, 276, `minute ${minute}; water passes the membranes, sugar can’t`, { anchor: 'middle' }),
    );
    flow();
    if (speed > 0.01) move.wake();
    f.readout.textContent = minute === 0
      ? 'Two bulbs with membrane walls in a water bath, joined by a tube. Press Play.'
      : speed > 0.01
        ? `Sugar loaded into the source draws water in by osmosis; the pressure pushes sap along the tube to the sink${unloading ? ', where the sugar is taken out and the water leaves' : ''}.`
        : 'The sink is as sugary as the source now, so it pulls water in just as hard: no difference in pressure, and the flow stops.';
    if (!unloading && minute >= 30 && speed < 0.05) t.done();
  };
  const time = slider('Minutes', 0, 60, 1, 0, (v) => `${v}`, (v) => { minute = v; paint(); }, 'sugar');
  const play = player(time, ctx, { seconds: 6 });
  const l = slider('Sugar loaded at the source', 0, 1, 0.05, loading, (v) => `${Math.round(v * 100)}%`, (v) => { loading = v; paint(); }, 'sugar');
  const sw = toggles(['Stop the sink using sugar'], [false], (on) => { unloading = !on[0]; paint(); });
  f.controls.append(play.node, time.node, l.node, sw.node);
  paint();
  return f.node;
});
