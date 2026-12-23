// C2, The town behind the embankment: Vanport in its bowl of embankments (a
// still plan and section), and a floodplain cross-section where levees closer
// together or taller raise the flood against them (live, guess first).

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, big, figure, guessFirst, player, slider, type FigureFactory } from './kit';
import { INK, LOOK, type Pt } from './look';
import { box, DASH, patch, rule, run, soil } from './pieces';
import { bowlStill } from './vanport-bowl';

const W = 400;

// ---- What a levee does to the flood (live) -------------------------------------------------------------

/** The model river: a main channel and its floodplain, with Manning's rule for how fast water runs. */
export const CHANNEL = {
  /** Width of the main channel, m. */
  width: 1000,
  /** Depth of the channel below the floodplain, m. */
  depth: 10,
  /** Roughness of the channel and of the floodplain (Manning's n). */
  nChannel: 0.03,
  nPlain: 0.05,
  /** The water surface's slope. */
  slope: 2e-5,
  /** How far the floodplain runs on each side with no levees, m. */
  open: 4000,
};

/**
 * The discharge (m³/s) the channel carries with its surface `stage` metres
 * above the floodplain, when the floodplain is `plain` metres wide on each
 * side of the channel. Manning: Q = A R^(2/3) √S / n, the channel and each
 * floodplain strip counted apart (a wide strip's R is its depth).
 */
export function carries(stage: number, plain: number): number {
  const c = CHANNEL;
  const s = Math.sqrt(c.slope);
  const d = Math.max(0, c.depth + stage);
  const channel = (c.width * d ** (5 / 3) * s) / c.nChannel;
  const h = Math.max(0, stage);
  const strips = (2 * plain * h ** (5 / 3) * s) / c.nPlain;
  return channel + strips;
}

/** The stage (m above the floodplain) at which `q` m³/s flows with `plain` metres of floodplain each side. */
export function stageFor(q: number, plain: number): number {
  let lo = -CHANNEL.depth;
  let hi = 40;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (carries(mid, plain) < q) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The flood against levees `spacing` m back from each bank and `height` m tall (0: no levees). */
export function leveeFlood(q: number, spacing: number, height: number): { stage: number; open: number; overtopped: boolean } {
  const open = stageFor(q, CHANNEL.open);
  if (height <= 0) return { stage: open, open, overtopped: false };
  const held = stageFor(q, spacing);
  if (held <= height) return { stage: held, open, overtopped: false };
  // Over the top: the water spills behind the levees and spreads, but it cannot fall below the crest while it pours.
  return { stage: Math.max(height, open), open, overtopped: true };
}

/** The town's streets, metres below the floodplain: Vanport stood on low ground. */
export const TOWN = -2;
/** Peak flow of the 1948 flood and of the 1894 flood, m³/s (rounded). */
export const FLOOD_1948 = 28600;
export const FLOOD_1894 = 35000;

// What it is for: work out that levees close to the bank leave the same flood
// less room, so it stands higher against them. The chart runs over every
// distance at the flow and height that are set.
export const leveeFigure = figure(['squeeze'], (ctx, t) => {
  const f = LOOK.frame(W, 288, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  const [blue, works, red] = [COL.water, COL.works, COL.bad].map(deep);
  let q = 8000;
  let spacing = 2000;
  let height = 10;
  let narrow = false;
  let wide = false;
  // Drawing: x across the valley (meters, 0 at the channel's middle), y height (meters).
  const half = 5200;
  const X = (m: number) => 200 + (m / half) * 200;
  const Y = (m: number) => 116 - m * 4.6;
  const chart = axes(LOOK, { x: 40, y: 206, w: 340, h: 50, across: { from: 0, to: 3000, marks: [[100, '100 m'], [1000, '1 km'], [2000, '2 km'], [3000, '3 km']] }, up: { from: 0, to: 17, marks: [[0, '0'], [8, '8'], [16, '16 m']] } });
  const paint = () => {
    const fl = leveeFlood(q, spacing, height);
    const c = CHANNEL;
    const bank = c.width / 2;
    const lx = bank + spacing;
    const level = fl.stage;
    const all = height <= 0 || fl.overtopped;
    const [from, to] = all ? [-half, half] : [-lx, lx];
    // Ground: the floodplain at 0, the channel cut into it, the town's low ground behind the left levee.
    const ground: Pt[] = [[-half, TOWN], [-lx - 300, TOWN], [-lx - 120, 0], [-bank, 0], [-bank + 120, -c.depth], [bank - 120, -c.depth], [bank, 0], [half, 0]].map(([x, z]) => [X(x), Y(z)]);
    const groundAt = (x: number) => { for (let i = 1; i < ground.length; i++) { const [a, b] = [ground[i - 1], ground[i]]; if (x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1); } return Y(0); };
    const steps = [level, 0, -5].filter((z, i) => !i || z < level);
    const seen: Pt[] = [];
    for (let m = 100; m <= 3000; m += 100) seen.push([m, Math.max(0, stageFor(q, m))]);
    const held = Math.max(0, stageFor(q, spacing));
    redraw(g,
      // The flood in flat steps, then the ground cut out of it.
      ...steps.map((z) => box(X(from), Y(z), X(to) - X(from), 172 - Y(z), COL.water, { opacity: 0.28 })),
      ...soil(groundAt, 0, W, 176, { every: 7 }),
      rule(X(all ? from : Math.max(from, level < 0 ? -bank : from)), Y(level), X(all ? to : Math.min(to, level < 0 ? bank : to)), Y(level), blue, 2.4),
      ...[0, 1, 2, 3].map((i) => { const x = X(-half + 200 + i * 230); return svg('path', { d: `M${x},${Y(TOWN)}v-9l5,-5l5,5v9z`, fill: '#ffffff', stroke: INK.ink, 'stroke-width': 1.1 }); }),
      ink(X(-half) + 6, Y(TOWN) + 27, 'town'), soft(X(0), Y(-c.depth) - 26, 'river', { anchor: 'middle', color: INK.ink }),
      ...(height > 0 ? [-1, 1].map((side) => { const x = X(side * lx); return patch([[x - 9, Y(0)], [x - 3, Y(height)], [x + 3, Y(height)], [x + 9, Y(0)]], COL.works, 1, { stroke: '#ffffff', 'stroke-width': 0.8 }); }) : []),
      ...(height > 0 ? [ink(X(lx) + (spacing > 1500 ? -12 : 12), Y(height) + (height > 12 ? 18 : 4), 'levee', { anchor: spacing > 1500 ? 'end' : 'start', color: works, edge: LOOK.paper[0] })] : []),
      ...(fl.open > -c.depth + 0.5 ? [rule(0, Y(fl.open), W, Y(fl.open), INK.ink, 1.1, { ...DASH, opacity: 0.75 }), soft(394, Y(fl.open) - 5, 'with no levees', { anchor: 'end', edge: LOOK.paper[0] })] : []),
      run([[8, Y(12)], [16, Y(12)], [12, Y(12)], [12, Y(2)], [8, Y(2)], [16, Y(2)]], INK.ink, 1.2), soft(20, Y(7) + 4, '10 m', { edge: LOOK.paper[0] }),
      ink(392, 21, `${big(q)} m³/s`, { as: 'title', anchor: 'end' }), soft(392, 37, q >= FLOOD_1894 - 500 ? 'about the 1894 flood' : q >= FLOOD_1948 - 500 ? 'about the 1948 flood' : '', { anchor: 'end' }),
      ...(fl.overtopped ? [ink(X(-lx), Y(height) - 9, 'over the top', { anchor: 'middle', color: red, edge: LOOK.paper[0] })] : []),
      ink(12, 197, 'How high this flood stands, by how far back the levees are'),
      ...chart.ground,
      ...(open() ? [
        ...(height > 0 ? [chart.curve([[0, height], [3000, height]], works, 1.4, '5 3'), ink(chart.X(3000) - 3, chart.Y(height) + (height > 12 ? 13 : -4), 'top of the levee', { anchor: 'end', color: works, edge: LOOK.paper[0] })] : []),
        chart.curve(seen, blue), chart.dot(spacing, held, fl.overtopped ? red : blue, 5),
      ] : [soft(chart.X(1500), chart.Y(7), 'drawn after your guess', { anchor: 'middle' })]),
    );
    if (!open()) return;
    const above = level - TOWN;
    f.readout.textContent = height <= 0
      ? `No levees: the flood spreads over the whole floodplain, ${level > 0 ? `${level.toFixed(1)} m deep there and ${above.toFixed(1)} m deep in the town` : 'but stays inside the channel'}.`
      : fl.overtopped
        ? `The river would need to stand ${stageFor(q, spacing).toFixed(1)} m up to pass between these levees: it pours over the ${height} m crests and the town floods ${above.toFixed(1)} m deep.`
        : `The river stands ${Math.max(0, level).toFixed(1)} m up the levees, ${above.toFixed(1)} m above the town's streets, with ${(height - Math.max(0, level)).toFixed(1)} m to spare. With no levees it would stand ${Math.max(0, fl.open).toFixed(1)} m.`;
    if (q >= FLOOD_1948 - 1000 && height > 0) {
      if (spacing <= 300) narrow = true;
      if (spacing >= 2000) wide = true;
    }
    if (narrow && wide) t.done();
  };
  const flow = slider('Flow', 4000, 36000, 200, q, (v) => `${big(v)}`, (v) => { q = v; paint(); }, 'water');
  const play = player(flow, ctx, { seconds: 10 });
  const gap = slider('Levees back from the bank', 100, 3000, 100, spacing, (v) => `${big(v)} m`, (v) => { spacing = v; paint(); }, 'works');
  const tall = slider('Levee height', 0, 16, 1, height, (v) => (v === 0 ? 'none' : `${v} m`), (v) => { height = v; paint(); }, 'works');
  f.controls.append(play.node, flow.node, gap.node, tall.node);
  const open = guessFirst(t, f, {
    ask: 'Two towns build levees against the same flood: one sets them 2 km back from the river, the other right beside the bank. Where does the flood stand higher against the levees?',
    options: ['Beside the bank', 'Set back 2 km', 'The same: the flood is the same size'],
    answer: 0,
    sliders: [flow, gap, tall],
    buttons: [play.node],
    after: () => paint(),
  });
  paint();
  return f.node;
});

export const figures: Record<string, FigureFactory> = {
  'vanport-bowl': bowlStill,
  'vanport-levee': leveeFigure,
};
