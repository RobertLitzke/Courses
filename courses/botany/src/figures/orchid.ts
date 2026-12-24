// Lesson 18, The comet orchid: a flower's parts and the fruit they become
// (still); a flower as we see it and as a bee does; and the orchid's spur and
// the moth's tongue lengthening together, generation by generation.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, guessFirst, player, slider, toggles } from './kit';
import { cell, INK, LOOK } from './look';
import { blade, leaf, lines, petals, plot, shape, stem } from './plate';

const W = 400;

// ---- A flower's parts, and its fruit (still) -----------------------------------------------------------

const PETAL = '#d98aa4';

/** What the reader should work out: each ring of a flower has one job, and the ovary is the part that becomes the fruit, its ovules the seeds. */
export const partsStill = () => {
  const s = LOOK.still(W, 322);
  const { ink, soft } = LOOK;
  const [cx, base] = [118, 214];
  const ovary = cell(cx, base - 26, 36, 46, 5, 0.1, 0.03);
  const ovules = (x: number, y: number, k: number) => [[-6, -8], [6, -4], [-5, 5], [6, 10]].flatMap(([dx, dy], i) => shape(cell(x + dx * k, y + dy * k, 7 * k, 9 * k, i + 3, 0, 0.03), '#d9b85a', 0.85, 0.9));
  const stamen = (d: number) => [
    ...stem([[cx + d * 6, base - 12], [cx + d * 17, base - 52], [cx + d * 25, base - 96]], 3, 2, COL.light, 0.4, 0.9),
    ...shape(cell(cx + d * 26, base - 104, 12, 21, 7 + d, 0.3, 0.04), COL.light, 0.9, 1.2),
  ];
  const tag = (x: number, y: number, ty: number, name: string, says: string) => [
    svg('path', { d: `M${x},${y} L${232},${ty - 4}`, stroke: INK, 'stroke-width': 1, opacity: 0.7 }), svg('circle', { cx: x, cy: y, r: 2.4, fill: INK }),
    ink(238, ty, name), soft(238, ty + 15, says),
  ];
  s.svg.append(
    ...stem([[cx, base], [cx, 232], [cx - 2, 246]], 9, 8, COL.leaf, 0.5),
    ...leafPair(cx, base), ...[-1, 1].flatMap((d) => shape(blade(cx + d * 6, base - 6, 156, 66, -90 + d * 32, 0.66, true), PETAL, 0.5, 1.8)),
    ...[-1, 1].flatMap(stamen),
    ...shape(ovary, COL.leaf, 0.6, 1.8), ...ovules(cx, base - 26, 1),
    ...stem([[cx, base - 48], [cx, base - 84], [cx, base - 122]], 8, 5, COL.leaf, 0.6),
    ...shape(cell(cx, base - 126, 20, 9, 2, 0.1, 0.05), '#a8b83a', 0.85, 1.3),
    ...tag(cx + 8, base - 127, 24, 'stigma', 'catches pollen'),
    ...tag(cx + 62, 100, 62, 'petals', 'the advertisement'),
    ...tag(cx + 30, base - 100, 100, 'stamen', 'its anther makes pollen'),
    ...tag(cx + 3, base - 74, 138, 'style', 'pollen tubes grow down it'),
    ...tag(cx + 13, base - 24, 176, 'ovary', 'holds the ovules'),
    ...tag(cx + 66, base - 36, 214, 'sepals', 'wrapped the bud'),
    // The same ovary, grown.
    svg('line', { x1: 14, x2: 386, y1: 254, y2: 254, stroke: INK, opacity: 0.2 }),
    ...shape(cell(70, 289, 24, 31, 5, 0.1, 0.03), COL.leaf, 0.6, 1.5), ...ovules(70, 289, 0.66),
    svg('path', { d: 'M94,289 H122 M115,283 L123,289 L115,295', stroke: INK, 'stroke-width': 1.6, fill: 'none', 'stroke-linecap': 'round' }),
    ...shape(cell(166, 289, 66, 58, 8, 0, 0.03), '#d9663f', 0.55, 1.8), ...shape(cell(166, 289, 44, 36, 9, 0, 0.05), '#d9663f', 0.3, 0.8), ...ovules(166, 289, 0.95),
    ink(212, 284, 'The ovary becomes the fruit,'), ink(212, 300, 'and its ovules the seeds.'),
  );
  return { node: s.node };
};
const leafPair = (cx: number, base: number) => [-1, 1].flatMap((d) => leaf(cx + d * 4, base, 86, 30, -90 + d * 62, { alpha: 0.6, w: 1.6, veins: 4 }));

// ---- As a bee sees it -------------------------------------------------------------------------------

/** What the reader should work out: a bee's range of light is shifted toward the violet, so petals plain to us can hold a target only it sees. */
export const beeFigure = figure(['bee'], (_ctx, t) => {
  const f = LOOK.frame(W, 292, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  let bee = false;
  const X = (nm: number) => 24 + ((nm - 300) / 400) * 352;
  const HUES: [number, string][] = [[300, '#7d6fa8'], [350, '#7d6fa8'], [400, '#6d4bb0'], [450, '#3f5fd0'], [490, '#2f9ac0'], [530, '#3f9a3f'], [575, '#dcc53a'], [610, '#e08a35'], [650, '#c0392b'], [700, '#7e2119']];
  const paint = () => {
    const [cx, cy] = [200, 104];
    const petal = bee ? '#55b9b4' : '#f0c330';
    const range = (y: number, from: number, to: number, who: string, on: boolean) => [
      svg('rect', { x: X(from), y, width: X(to) - X(from), height: 7, fill: INK, opacity: on ? 0.85 : 0.22 }),
      (on ? ink : soft)(X((from + to) / 2), y + 20, who, { anchor: 'middle' }),
    ];
    redraw(g,
      svg('defs', {}, svg('linearGradient', { id: 'bee-light', x1: 0, x2: 1 }, ...HUES.map(([nm, c]) => svg('stop', { offset: (nm - 300) / 400, 'stop-color': c })))),
      ...petals(cx, cy, 5, 82, 78, petal, { from: 8, alpha: bee ? 0.75 : 0.6, w: 1.8, full: 0.64 }),
      // The inner half of each petal reflects no ultraviolet: dark to a bee, the same yellow to us.
      ...(bee ? petals(cx, cy, 5, 44, 40, '#1d3b5a', { from: 6, alpha: 0.9, w: 0.8, full: 0.62 }) : []),
      ...shape(cell(cx, cy, 30, 30, 3, 0, 0.05), bee ? '#1d3b5a' : '#d9a322', 0.9, 1.4),
      ...Array.from({ length: 9 }, (_, i) => svg('circle', { cx: cx + Math.cos(i * 2.4) * (4 + i * 0.8), cy: cy + Math.sin(i * 2.4) * (4 + i * 0.8), r: 1.6, fill: bee ? '#7fb9cc' : INK, opacity: 0.75 })),
      ink(14, 24, bee ? 'As a bee sees it' : 'As we see it'),
      ...lines(14, 40, bee ? ['in false color'] : ['plain yellow']),
      svg('rect', { x: X(300), y: 214, width: X(700) - X(300), height: 14, fill: 'url(#bee-light)', stroke: INK, 'stroke-width': 1 }),
      soft(X(300), 208, 'ultraviolet'), soft(X(530), 208, 'green', { anchor: 'middle' }), soft(X(700), 208, 'red', { anchor: 'end' }),
      ...range(236, 400, 700, 'the light we see', !bee), ...range(264, 300, 650, 'the light a bee sees', bee),
    );
    f.readout.textContent = bee
      ? 'In ultraviolet, the inner halves of the petals are dark: a bullseye pointing to the nectar, invisible to us. Many yellow flowers have one.'
      : 'A yellow flower, as we see it. A bee’s range of light is shifted toward the violet end.';
    if (bee) t.done();
  };
  const sw = toggles(['As a bee sees it'], [false], (on) => { bee = on[0]; paint(); });
  f.controls.append(sw.node);
  paint();
  return f.node;
});

// ---- Spur and tongue --------------------------------------------------------------------------------

const sig = (x: number) => 1 / (1 + Math.exp(-x));

/**
 * The average spur length of the orchids and tongue length of the moths
 * (cm), generation by generation. A moth whose tongue is short of the
 * nectar gets less of it, so longer tongues leave more offspring; an orchid
 * whose spur is shorter than the tongue lets the moth sip without pressing
 * its head against the pollen, so longer spurs leave more seed. Length costs
 * a little to build. With `spurFixed`, the orchids stop changing.
 */
export function race(generations: number, spurFixed: boolean): { spur: number; tongue: number }[] {
  let spur = 4;
  let tongue = 3;
  const out = [{ spur, tongue }];
  for (let g = 1; g <= generations; g++) {
    const dT = 0.25 * sig(spur - tongue) - 0.03 * (tongue / 12);
    const dS = spurFixed ? 0 : 0.25 * sig(tongue - spur + 0.5) - 0.03 * (spur / 12);
    spur += dS;
    tongue += dT;
    out.push({ spur, tongue });
  }
  return out;
}

/** A hawk moth hovering with its head at (x, y), seen from the side, facing right. */
const moth = (x: number, y: number): SVGElement[] => [
  ...shape([[x - 16, y - 5], [x - 34, y - 34], [x - 62, y - 50], [x - 60, y - 30], [x - 40, y - 8], [x - 24, y]], COL.wood, 0.45, 1.6),
  ...shape([[x - 20, y - 2], [x - 38, y - 8], [x - 58, y - 14], [x - 52, y - 2], [x - 34, y + 4]], COL.wood, 0.3, 1.1),
  ...shape(blade(x - 72, y + 14, 68, 18, -12, 0.62, true), COL.wood, 0.6, 1.6),
  ...[0, 1, 2].map((i) => svg('path', { d: `M${x - 54 + i * 10},${y + 5 - i * 2} q3,6 1,11`, stroke: INK, 'stroke-width': 0.8, fill: 'none' })),
  ...shape(cell(x - 5, y, 14, 13, 4, 0, 0.02), COL.wood, 0.7, 1.4),
  svg('circle', { cx: x - 3, cy: y - 1, r: 2.6, fill: INK }),
  svg('path', { d: `M${x - 7},${y - 6} q-1,-12 -12,-16`, stroke: INK, 'stroke-width': 1.2, fill: 'none' }),
];

/** What the reader should work out: a longer spur is worth having only while the tongues are long, and a longer tongue only while the spurs are, so stopping one stops the other. */
export const raceFigure = figure(['fixed'], (ctx, t) => {
  const f = LOOK.frame(W, 282, 5);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let gen = 0;
  let fixed = false;
  const a = axes(LOOK, { x: 228, y: 40, w: 156, h: 172, across: { from: 0, to: 300, marks: [0, 100, 200, 300], name: 'generations' }, up: { from: 0, to: 35, marks: [0, 10, 20, 30], name: 'length, cm' } });
  const paint = () => {
    const shown = open();
    const run = race(300, fixed);
    const now = run[gen];
    const sofar = run.slice(0, gen + 1);
    const cm = 5.6;
    const [mx, my] = [112, 66];
    // Tongue left over outside the spur holds the moth's head off the pollen.
    const over = Math.max(0, now.tongue - now.spur);
    const [head, end] = [mx - 14 - over * cm, my + Math.min(now.tongue, now.spur) * cm];
    const bottom = my + now.spur * cm;
    redraw(g,
      // The flower from the side: petals behind, the spur hanging, nectar in its end.
      ...[-86, -56, 34, 6, -26].flatMap((d) => shape(blade(mx + 2, my - 4, d === -26 ? 42 : 48, 15, d, 0.5), '#f6f4e4', 0.95, 1.5)),
      ...stem([[mx, my - 4], [mx, my + now.spur * cm * 0.5], [mx, bottom]], 13, 9, COL.leaf, 0.35, 1.5),
      svg('rect', { x: mx - 3.6, y: bottom - 9, width: 7.2, height: 8, rx: 3, fill: COL.sugar }),
      svg('path', { d: `M${head},${my + 1} Q${mx - 6},${my - 1} ${mx},${my + 8} L${mx},${Math.max(my + 10, end).toFixed(1)}`, fill: 'none', stroke: INK, 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
      ...moth(head, my),
      ...shape(cell(mx - 9, my - 10, 7, 9, 2, 0, 0.03), COL.light, 0.95, 1.1),
      soft(mx - 16, my - 44, 'pollen', { anchor: 'end' }), svg('path', { d: `M${mx - 13},${my - 45} L${mx - 9},${my - 16}`, stroke: INK, 'stroke-width': 0.9, fill: 'none' }),
      svg('path', { d: `M${mx + 4},${bottom - 5} L${mx + 14},${Math.max(bottom - 5, my + 52)}`, stroke: INK, 'stroke-width': 0.9 }),
      soft(mx + 17, Math.max(bottom - 1, my + 57), 'nectar', { color: deep(COL.sugar) }),
      ...(over > 1 && shown ? lines(14, my + 34, ['its head stays', 'off the pollen']) : []),
      ink(14, 252, `spur ${now.spur.toFixed(1)} cm`, { color: deep(COL.leaf) }),
      ink(14, 270, `tongue ${now.tongue.toFixed(1)} cm`, { color: deep(COL.wood) }),
      ...a.ground,
      ...plot(a, sofar.map((p, i) => [i, p.spur] as const), COL.leaf, 4),
      ...(gen ? [a.curve(sofar.map((p, i) => [i, p.tongue] as const), INK, 3.6), a.curve(sofar.map((p, i) => [i, p.tongue] as const), '#e9c79a', 1.8)] : []),
      svg('line', { x1: 228, x2: 244, y1: 266, y2: 266, stroke: COL.leaf, 'stroke-width': 4.5 }), soft(249, 270, 'spur'),
      svg('line', { x1: 290, x2: 306, y1: 266, y2: 266, stroke: INK, 'stroke-width': 4.5 }), svg('line', { x1: 290, x2: 306, y1: 266, y2: 266, stroke: '#e9c79a', 'stroke-width': 2.4 }), soft(311, 270, 'tongue'),
    );
    if (!shown) return;
    f.readout.textContent = gen === 0
      ? 'A short-spurred orchid and a short-tongued moth. Press Play.'
      : fixed
        ? `With the spur held at ${now.spur.toFixed(0)} cm, the moths’ tongues grow until they reach the nectar easily, then stop. Nothing selects for any more length, and the moths now sip without touching the pollen.`
        : `Generation ${gen}. Each time the tongues catch up, moths that press deeper carry more pollen, so longer spurs set more seed; and each time the spurs pull ahead, longer-tongued moths get more nectar. Neither is trying to fit the other.`;
    if (fixed && gen >= 150) t.done();
  };
  const gs = slider('Generations', 0, 300, 1, 0, (v) => `${v}`, (v) => { gen = v; paint(); }, 'leaf');
  const play = player(gs, ctx, { seconds: 10 });
  const sw = toggles(['Hold the spur fixed'], [false], (on) => { fixed = on[0]; gs.set(0); });
  f.controls.append(play.node, gs.node, sw.node);
  const open = guessFirst(t, f, {
    ask: 'Suppose the orchids stop changing and their spurs stay 4 cm long. What happens to the moths’ tongues?',
    options: ['They keep getting longer', 'They reach the nectar, then stop', 'They get shorter at once'],
    answer: 1,
    reveal: 'done',
    sliders: [gs],
    buttons: sw.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});
