// Lesson 13, Fungi that hunt: the three kinds of nematode trap (a still),
// and the height at which an ant killed by Ophiocordyceps gives the fungus
// its best chance to fruit. Everything here is drawn; no photographs.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, guessFirst, slider } from './kit';
import { INK, LOOK, stipple, thread } from './look';
import { floor, notes } from './pieces';

const W = 400;

// ---- Traps (still) ---------------------------------------------------------------------------------

/** A nematode: a tapering, faintly ringed worm along a curve. */
const worm = (d: string): SVGElement => svg('g', { fill: 'none', 'stroke-linecap': 'round' },
  svg('path', { d, stroke: '#b77a86', 'stroke-width': 11 }), svg('path', { d, stroke: '#efbcc0', 'stroke-width': 8 }), svg('path', { d, stroke: '#ffe3e0', 'stroke-width': 2, 'stroke-dasharray': '1 4', opacity: 0.8 }));

export const trapsStill = () => {
  const s = LOOK.still(W, 268, LOOK.dusk);
  const glue = (cx: number, cy: number, r: number) => svg('circle', { cx, cy, r, fill: LOOK.lit(COL.food), opacity: 0.3 });
  const loop = (cx: number, cy: number, rx: number, ry: number, turn = 0) => svg('g', { transform: `translate(${cx} ${cy}) rotate(${turn})` }, thread(`M${rx},0 A${rx},${ry} 0 1 1 ${rx - 0.1},-0.5`, 4));
  const knob = (x: number) => [thread(`M${x},176 V141`, 4), glue(x, 132, 14), svg('circle', { cx: x, cy: 132, r: 8, fill: COL.hypha }), svg('circle', { cx: x - 2.5, cy: 129.5, r: 2.4, fill: '#ffe2a6' })];
  // Three cells to a ring, with thin gaps between; `w` is how swollen they are.
  const ring = (x: number, w: number) => [thread(`M${x},176 V${144}`, 4), svg('circle', { cx: x, cy: 124, r: 21 - w / 2, fill: 'none', stroke: COL.hypha, 'stroke-width': w, 'stroke-dasharray': `${((21 - w / 2) * 2 * Math.PI) / 3 - 2} 2` })];
  const panel = (x: number, w: number, name: string, says: readonly string[]) => [
    svg('rect', { x, y: 38, width: w, height: 150, rx: 7, fill: '#160b13', opacity: 0.35 }),
    LOOK.cream(x + w / 2, 27, name, { as: 'title', anchor: 'middle' }), ...notes(x + w / 2, 208, says, { dusk: true, anchor: 'middle' }),
  ];
  s.svg.append(
    ...panel(8, 118, 'Sticky net', ['loops of thread', 'coated in glue']), ...panel(132, 118, 'Sticky knobs', ['short stalks', 'tipped with glue']), ...panel(256, 136, 'Tightening ring', ['three cells swell', 'and grip']),
    stipple([10, 40, 380, 146], () => 0.16, '#8a6470', { size: 1.2, gap: 5, opacity: 0.6 }),
    thread('M10,176 H124', 4), thread('M134,176 H248', 4), thread('M258,176 H390', 4),
    ...[[44, 140, 24], [84, 136, 26], [64, 108, 24]].map(([x, y, r]) => glue(x, y, r + 7)),
    loop(44, 142, 23, 26, 8), loop(86, 138, 25, 28, -12),
    worm('M18,72 C36,84 40,112 62,120 S92,126 112,104'), loop(64, 108, 23, 25, 24),
    ...[160, 191, 222].flatMap(knob), worm('M142,86 C160,128 178,106 192,126 S224,118 238,78'),
    ...ring(292, 6), LOOK.pale(292, 84, 'open', { anchor: 'middle' }),
    worm('M330,56 C350,78 354,104 358,124 S374,158 382,164'), ...ring(358, 15), LOOK.pale(374, 92, 'shut', { anchor: 'middle' }),
    svg('path', { d: 'M12,244 q6,-7 13,0 t13,0', stroke: '#efbcc0', 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round' }),
    LOOK.pale(48, 248, 'nematode, about 1 mm long'), LOOK.pale(388, 248, 'shuts in 0.1 second', { anchor: 'end' }),
  );
  return { node: s.node };
};

// ---- The ant's last climb ---------------------------------------------------------------------------

/** Air humidity (%) at a height in centimeters above an understorey forest floor. A model. */
export const humidity = (cm: number) => 95 - 0.08 * cm;

/** Chance (0 to 1) that a dead ant at this height is left alone long enough to grow a fruiting stalk. */
export const untouched = (cm: number) => 1 - Math.exp(-cm / 6);

/** Chance that the fungus grows its stalk and sheds spores from an ant at this height. */
export function fruiting(cm: number): number {
  const grow = Math.max(0, Math.min(1, (humidity(cm) - 85) / 9));
  return grow * untouched(cm);
}

/** How well the fungus inside can grow at a height, 0 to 1, by the dampness of the air there. */
const damp = (cm: number) => Math.max(0, Math.min(1, (humidity(cm) - 85) / 9));

export const antFigure = figure(['height'], (_ctx, t) => {
  const f = LOOK.frame(W, 274, 4);
  const g = svg('g');
  f.svg.append(g);
  let cm = 120;
  let sawLow = false;
  let sawHigh = false;
  let sawBest = false;
  /** Heights tried since the guess, whose results stay on the chart. */
  const tried = new Set<number>();
  const [top, ground] = [58, 232];
  const Y = (h: number) => ground - (h / 150) * (ground - top);
  const [cx, cw] = [214, 156];
  const X = (p: number) => cx + p * cw;
  const water = LOOK.deep(COL.water);
  const stem = 74;
  const leaf = (y: number, way: number, fill: string) => svg('g', {},
    svg('path', { d: `M${stem},${y} q${30 * way},-13 ${62 * way},1 q${-30 * way},14 ${-62 * way},-1`, fill }), svg('path', { d: `M${stem},${y} l${56 * way},1`, stroke: '#dbe8c0', 'stroke-width': 1 }));
  const scale = [
    ...[0, 50, 100, 150].flatMap((h) => [svg('path', { d: `M${cx},${Y(h)}H${cx + cw}`, stroke: INK.ink, 'stroke-width': 0.8, opacity: 0.2 }), LOOK.soft(cx - 6, Y(h) + 4, h ? `${h}` : '0 cm', { anchor: 'end', edge: LOOK.paper[1] })]),
    svg('path', { d: `M${cx},${top}V${ground}H${cx + cw}`, stroke: INK.ink, 'stroke-width': 1.3, fill: 'none' }),
    ...[0, 0.5, 1].map((p) => LOOK.soft(X(p), ground + 18, `${p * 100}%`, { anchor: 'middle' })),
  ];
  const curve = (at: (cm: number) => number) => Array.from({ length: 76 }, (_, i) => `${X(at(i * 2)).toFixed(1)},${Y(i * 2).toFixed(1)}`).join('L');
  const paint = () => {
    const p = fruiting(cm);
    const ay = Y(cm);
    const show = open();
    if (show) tried.add(cm);
    redraw(g,
      // Damp air near the ground, drier above.
      ...Array.from({ length: 15 }, (_, i) => svg('rect', { x: 12, y: Y(i * 10 + 10), width: 146, height: Y(0) - Y(10), fill: COL.water, opacity: Math.max(0.03, (humidity(i * 10 + 5) - 82) / 30) })),
      ...floor(ground, 14, 12, 146),
      LOOK.ink(12, 22, 'more blue: damper air', { color: water }),
      svg('path', { d: `M${stem},${ground} Q${stem - 5},150 ${stem},${top - 4}`, stroke: '#5f7a3a', 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }),
      ...[32, 62, 92, 122, 146].map((h, i) => leaf(Y(h), i % 2 ? 1 : -1, '#94b57a')),
      leaf(ay, 1, COL.leaf),
      // The ant, jaws in the vein on the underside, and the stalk if the fungus can grow.
      ...(show && p > 0.3 ? [svg('path', { d: `M${stem + 40},${ay + 9} q10,2 17,17`, stroke: COL.cap, 'stroke-width': 2.4, fill: 'none', 'stroke-linecap': 'round' }), svg('circle', { cx: stem + 55, cy: ay + 21, r: 4, fill: COL.cap })] : []),
      svg('path', { d: `M${stem + 28},${ay + 6} l-5,8 M${stem + 33},${ay + 6} l1,9 M${stem + 36},${ay + 6} l7,8`, stroke: INK.ink, 'stroke-width': 1.3 }),
      svg('ellipse', { cx: stem + 23, cy: ay + 5, rx: 4.6, ry: 3.8, fill: INK.ink }), svg('ellipse', { cx: stem + 32, cy: ay + 6, rx: 5, ry: 2.8, fill: INK.ink }), svg('ellipse', { cx: stem + 43, cy: ay + 7, rx: 7, ry: 4.6, fill: INK.ink }),
      svg('path', { d: `M${stem + 64},${ay}H${cx}`, stroke: INK.ink, 'stroke-width': 1.2, 'stroke-dasharray': '2 3' }),
      ...scale,
      LOOK.soft(cx, ground + 34, 'chance, at each height'),
      ...(show ? [
        svg('path', { d: `M${curve(damp)}`, stroke: COL.water, 'stroke-width': 2.4, fill: 'none' }),
        svg('path', { d: `M${curve(untouched)}`, stroke: INK.ink, 'stroke-width': 2.4, fill: 'none', 'stroke-dasharray': '6 4' }),
        ...[...tried].map((h) => svg('circle', { cx: X(fruiting(h)), cy: Y(h), r: 3, fill: COL.cap, opacity: 0.55 })),
        svg('rect', { x: cx, y: ay - 5, width: cw * p, height: 10, fill: COL.cap }),
        svg('circle', { cx: X(damp(cm)), cy: ay, r: 4, fill: COL.water, stroke: '#fff', 'stroke-width': 1.3 }), svg('circle', { cx: X(untouched(cm)), cy: ay, r: 4, fill: INK.ink, stroke: '#fff', 'stroke-width': 1.3 }),
        LOOK.ink(388, 17, `damp enough to grow: ${Math.round(100 * damp(cm))}%`, { anchor: 'end', color: water }),
        LOOK.ink(388, 32, `left alone by scavengers: ${Math.round(100 * untouched(cm))}%`, { anchor: 'end' }),
        LOOK.ink(388, 47, `both, so it fruits: ${Math.round(p * 100)}%`, { anchor: 'end', color: LOOK.deep(COL.cap) }),
      ] : notes(cx + cw / 2, 128, ['how does the chance', 'of fruiting change', 'with height?'], { anchor: 'middle' })),
    );
    if (!open()) return;
    if (cm <= 5) sawLow = true;
    if (cm >= 80) sawHigh = true;
    if (cm >= 15 && cm <= 35) sawBest = true;
    f.readout.textContent = cm <= 5
      ? 'On the forest floor it is damp, but other ants and scavengers find the body and carry it off before the fungus can fruit.'
      : cm >= 60
        ? 'Up here the air dries out between rains, and the fungus inside the ant dries and fails.'
        : p > 0.75
          ? 'Close to the best height: damp enough to grow, high enough to be left alone. This is where infected ants are found, biting the underside of leaves.'
          : 'In between. Move the ant to find where both chances are high.';
    if (sawLow && sawHigh && sawBest) t.done();
  };
  const hs = slider('Height of the leaf', 0, 150, 1, cm, (v) => `${v} cm`, (v) => { cm = v; paint(); }, 'cap');
  f.controls.append(hs.node);
  const open = guessFirst(t, f, {
    ask: 'An infected ant climbs a plant, bites a leaf and dies there, and the fungus grows out of it. Where does the fungus do best?',
    options: ['A little above the ground', 'On the forest floor', 'As high as possible'],
    answer: 0,
    sliders: [hs],
    after: () => paint(),
  });
  paint();
  return f.node;
});
