// Lesson 9, Do trees share through fungi?: the two kinds of root fungus (a
// still), and a model of Simard's 1997 labelling experiment, with a shade
// cloth over the fir, a fine mesh that stops the fungal links, and the scatter
// between plots that later critics stressed.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, guessFirst, slider, toggles } from './kit';
import { INK, LOOK, stipple } from './look';
import { floor, notes, spore } from './pieces';

const W = 400;

// ---- Two kinds of root fungus (still) ---------------------------------------------------------------

export const rootsStill = () => {
  const s = LOOK.still(W, 282);
  const parts: SVGElement[] = [];
  const [CW, CH, TOP] = [26, 25, 84];
  const cells = (x0: number, cols: number) => {
    for (let r = 0; r < 4; r++) for (let i = 0; i < cols; i++) parts.push(svg('rect', { x: x0 + i * CW, y: TOP + r * CH, width: CW, height: CH, rx: 3, fill: r % 3 ? '#e3ecc8' : '#d3e2b4', stroke: '#9db07a', 'stroke-width': 1.2 }));
  };
  const strand = (d: string, w: number) => svg('path', { d, stroke: COL.hypha, 'stroke-width': w, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  // The soil both roots lie in.
  parts.push(...[[8, 188], [206, 186]].flatMap(([x, w]) => [svg('rect', { x, y: 52, width: w, height: 164, rx: 7, fill: '#a98b72', opacity: 0.32 }), stipple([x + 2, 54, w - 4, 160], (_, y) => (y < TOP - 16 || y > TOP + 116 ? 0.32 : 0), COL.wood, { seed: 5 + x, gap: 4, size: 1.2 })]));
  // Left: a root tip in a felt of threads, with a net between its outer cells and none inside.
  const L = 24;
  cells(L, 6);
  const felt = (y: number) => svg('g', {}, svg('rect', { x: 14, y, width: 176, height: 15, rx: 5, fill: '#d8bd85' }), ...[4, 8, 12].map((d) => strand(`M17,${y + d} q22,-5 44,0 t44,0 t44,0 t36,0`, 1.3)));
  const end = TOP + 4 * CH;
  parts.push(felt(TOP - 15), felt(end));
  for (let i = 0; i <= 6; i++) parts.push(strand(`M${L + i * CW},${TOP}v${CH}`, 4), strand(`M${L + i * CW},${end - CH}v${CH}`, 4));
  parts.push(strand(`M${L},${TOP + CH}h${6 * CW}`, 3), strand(`M${L},${end - CH}h${6 * CW}`, 3));
  for (const [x, d] of [[34, -1], [84, -1], [138, -1], [176, -1], [52, 1], [112, 1], [162, 1]] as const) {
    const y = d < 0 ? TOP - 15 : end + 15;
    parts.push(strand(`M${x},${y} q${5 * d},${5 * d} ${-3 * d},${9 * d} t6,${7 * d}`, 1.6));
  }
  // Right: one thread goes in from the soil and makes a tiny tree inside each of three cells.
  const R = 222;
  cells(R, 6);
  parts.push(...[TOP - 6, end].map((y) => svg('rect', { x: R, y, width: 6 * CW, height: 6, fill: '#b99f74' })));
  parts.push(strand(`M${R + 116},62 Q${R + 60},56 ${R + 26},${TOP - 8} V${TOP + CH} H${R + 5.5 * CW}`, 3), spore(R + 122, 62, 8, 8));
  for (const c of [1.5, 3.5, 4.5]) {
    const x = R + c * CW;
    const y = TOP + 2 * CH;
    parts.push(strand(`M${x},${y - CH} V${y - 13}`, 2.6), ...[-9, -5, -1.5, 2, 5.5, 9].map((dx) => strand(`M${x},${y - 14} Q${x + dx * 0.3},${y - 9} ${x + dx},${y - 4 - Math.abs(dx) * 0.4}`, 1.5)));
  }
  parts.push(
    LOOK.ink(102, 24, 'Sheath fungus', { as: 'title', anchor: 'middle' }), LOOK.soft(102, 41, 'ectomycorrhizal', { anchor: 'middle' }),
    LOOK.ink(299, 24, 'Arbuscular fungus', { as: 'title', anchor: 'middle' }), LOOK.soft(R + 136, 48, 'spore in the soil', { anchor: 'end' }),
    LOOK.ink(102, 236, 'stays between the cells', { anchor: 'middle' }), ...notes(102, 252, ['a sheath round the root', 'tip and a net inside it'], { anchor: 'middle' }),
    LOOK.ink(299, 236, 'goes into the cells', { anchor: 'middle' }), ...notes(299, 252, ['and branches there', 'into tiny trees'], { anchor: 'middle' }),
  );
  s.svg.append(...parts);
  return { node: s.node };
};

// ---- The labelling experiment ------------------------------------------------------------------------

/** Fixed scatter for eight plots, so the dots move smoothly as the settings change. */
const SCATTER = [-1.4, -0.7, -0.3, 0.1, 0.4, 0.8, 1.2, -0.1];

/**
 * Net carbon passed from birch to fir, as a percentage of the carbon the fir
 * fixed itself, in each of eight plots. Through fungal links it grows as
 * shade makes the fir a stronger sink; a mesh cuts those links but leaves
 * a smaller route through the soil. The plots scatter by `noise`.
 */
export function transfer(shade: number, trench: boolean, noise = 2): number[] {
  const fungus = trench ? 0 : 0.5 + 5 * shade;
  const soil = 0.5 + 0.5 * shade;
  return SCATTER.map((z) => fungus + soil + noise * z);
}

/** Mean and the half-width of a rough 95% range for the mean. */
export function meanRange(xs: readonly number[]): { mean: number; half: number } {
  const n = xs.length;
  const mean = xs.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1));
  return { mean, half: (2 * sd) / Math.sqrt(n) };
}

export const transferFigure = figure(['plots'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 4);
  const g = svg('g');
  f.svg.append(g);
  let shade = 0;
  let trench = false;
  let sawTrench = false;
  let sawShade = false;
  const [birch, fir, ground] = [42, 156, 132];
  // A birch: pale stem, round leaves. A fir: a dark cone in tiers.
  const trees = [
    svg('path', { d: `M${birch - 3},${ground + 2} L${birch - 1.5},52 h3 L${birch + 3},${ground + 2} Z`, fill: '#fff8ec', stroke: INK.soft, 'stroke-width': 0.9 }),
    ...[112, 98, 84].map((y, i) => svg('path', { d: `M${birch - 2 + i},${y}h3`, stroke: INK.ink, 'stroke-width': 1.3 })),
    ...[[-13, 60], [12, 66], [-11, 80], [13, 84], [0, 48], [-2, 70]].map(([dx, y]) => svg('ellipse', { cx: birch + dx, cy: y, rx: 10, ry: 8, fill: '#7fa55f' })),
    svg('path', { d: `M${fir},${ground + 2} V60`, stroke: COL.wood, 'stroke-width': 5 }),
    ...[[116, 27], [97, 22], [78, 16]].map(([y, w]) => svg('path', { d: `M${fir},${y - 34} L${fir - w},${y} Q${fir},${y + 5} ${fir + w},${y} Z`, fill: '#3f6b4a', stroke: LOOK.paper[0], 'stroke-width': 0.8 })),
  ];
  const paint = () => {
    const plots = transfer(shade, trench);
    const { mean, half } = meanRange(plots);
    const ax = axes(LOOK, { x: 240, y: 52, w: 148, h: 152, across: { from: 0, to: 1, marks: [] }, up: { from: -4, to: 12, marks: [-4, 0, 4, 8, 12] } });
    const xs = plots.map((_, i) => 0.1 + (i % 4) * 0.105 + (i >= 4 ? 0.05 : 0));
    const clear = mean - half > 0;
    const model = LOOK.deep(COL.model);
    const link = (d: number) => `M${birch + 2},${ground + 18 + d} C${birch + 34},${ground + 8 + d} ${fir - 34},${ground + 34 + d} ${fir - 2},${ground + 18 + d}`;
    redraw(g,
      ...floor(ground, 74, 8, 190),
      ...trees,
      ...[birch, fir].map((x) => svg('path', { d: `M${x},${ground} v44 M${x},${ground + 8} q-10,10 -20,14 M${x},${ground + 8} q10,10 20,14 M${x},${ground + 26} q-7,8 -14,12 M${x},${ground + 26} q7,8 14,12`, stroke: COL.wood, 'stroke-width': 2.4, fill: 'none', 'stroke-linecap': 'round' })),
      ...(shade > 0 ? [svg('rect', { x: fir - 32, y: 32, width: 64, height: ground - 32, fill: INK.ink, opacity: 0.08 + 0.62 * shade }), svg('path', { d: `M${fir - 34},32h68`, stroke: INK.ink, 'stroke-width': 3 }), LOOK.ink(fir, 24, `shade ${Math.round(shade * 100)}%`, { anchor: 'middle' })] : []),
      // The fungal links, and the mesh that cuts them but lets water by.
      ...[0, 14, 28].map((d) => svg('path', { d: link(d), stroke: COL.hypha, 'stroke-width': 2.6, fill: 'none', 'stroke-linecap': 'round', ...(trench ? { 'stroke-dasharray': '36 48 60', opacity: 0.55 } : {}) })),
      ...(trench ? [line(99, ground - 6, 99, ground + 74, INK.ink, 3, { 'stroke-dasharray': '3 2' }), svg('path', { d: `M72,${ground + 62} q13,-7 27,0 t27,0 m-7,-7 l7,7 l-9,3`, stroke: COL.water, 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round' })] : []),
      ...[[birch, 'birch'], [fir, 'fir']].map(([x, w]) => LOOK.ink(x as number, ground + 68, w as string, { anchor: 'middle', edge: '#dcc3b2' })),
      trench ? LOOK.ink(103, ground + 90, 'mesh: only water gets by', { anchor: 'middle' }) : LOOK.soft(103, ground + 90, 'joined by fungal threads', { anchor: 'middle' }),
      // The plots, and how far off their average could be.
      ...notes(212, 21, ['carbon from the birch, as'], { color: INK.ink }), ...notes(212, 36, ['% of what the fir fixed'], { color: INK.ink }),
      ...ax.ground,
      line(240, ax.Y(0), 388, ax.Y(0), INK.ink, 1.5),
      ...plots.map((v, i) => ax.dot(xs[i], v, COL.data)),
      svg('path', { d: `M${ax.X(0.66)},${ax.Y(mean - half)}V${ax.Y(mean + half)} m-7,0h14 M${ax.X(0.66) - 7},${ax.Y(mean - half)}h14`, stroke: model, 'stroke-width': 2.4, fill: 'none' }),
      svg('circle', { cx: ax.X(0.66), cy: ax.Y(mean), r: 5, fill: model }),
      LOOK.ink(384, ax.Y(mean) + 4, `${mean.toFixed(1)}%`, { anchor: 'end', color: model }),
      LOOK.soft(ax.X(0.27), 220, '8 plots', { anchor: 'middle' }), LOOK.soft(ax.X(0.76), 220, 'average', { anchor: 'middle', color: model }),
      LOOK.ink(388, 250, clear ? 'the average is clear of zero' : 'zero is still within the range', { anchor: 'end' }),
    );
    if (!open()) return;
    if (trench) sawTrench = true;
    if (!trench && shade >= 0.6) sawShade = true;
    f.readout.textContent = trench
      ? `With the fungal links blocked, a little carbon still crosses, ${mean.toFixed(1)}% on average, leaking from roots through the soil water; the dots now straddle zero. Any study has to rule out this route.`
      : shade < 0.3
        ? `Each dot is one pair of seedlings. In full sun the fir gets ${mean.toFixed(1)}% of its carbon from the birch on average, and the plots scatter widely around that.`
        : `Shaded, the fir makes less sugar of its own and draws more from the birch: ${mean.toFixed(1)}% on average. This is the pattern Simard reported in 1997.`;
    if (sawTrench && sawShade) t.done();
  };
  const sh = slider('Shade on the fir', 0, 0.9, 0.05, shade, (v) => `${Math.round(v * 100)}%`, (v) => { shade = v; paint(); }, 'leaf');
  const tr = toggles(['Fine mesh between them'], [false], (v) => { trench = v[0]; paint(); });
  f.controls.append(tr.node, sh.node);
  const open = guessFirst(t, f, {
    ask: 'Shade the fir so it makes less sugar of its own. Does more birch carbon end up in it, less, or the same?',
    options: ['More', 'Less', 'The same'],
    answer: 0,
    sliders: [sh],
    buttons: tr.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});
