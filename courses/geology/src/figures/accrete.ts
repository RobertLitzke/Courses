// Lesson W4, Deception Pass: what an ocean plate leaves behind at a trench.
//
// What it is for: working out that a trench keeps thick, light rock whole and
// only scrapings of ordinary seafloor. Each rider sent in leaves its result in
// the strip below, so the three can be compared.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { COL, figure, guessFirst, pills, player, slider } from './kit';
import { bed, INK, LOOK } from './look';
import { arrow, FILL, said } from './pieces';

const W = 400;
/** The colors of what rides the plate, the same on the plate and in the strip. */
const CHERT = '#a8443a';
const LAVA = '#5d5668';
const ARC = '#a7739a';

const RIDERS = ['Ordinary seafloor, with chert on top', 'A seamount', 'An island arc'];
/** The same three, short enough for the pills. */
const RIDER_PILLS = ['Seafloor and chert', 'Seamount', 'Island arc'];

export const accreteFigure = figure(['accreted'], (ctx, t) => {
  const H = 304;
  const f = LOOK.frame(W, H, 4);
  f.svg.setAttribute('aria-label', 'A section through an ocean plate that slides to the right and dives under North America at a trench. Something rides on it: ordinary seafloor, an undersea volcano, or an island arc. Below, a strip records how much of each was added to the continent.');
  const g = svg('g');
  f.svg.append(g);
  let kind = 0;
  let p = 0;
  let isOpen: () => boolean = () => false;
  /** What has been seen to happen to each rider. */
  const kept = [false, false, false];
  const SEA = 78;
  const TOP = 128;
  const TRENCH = 244;
  const FOOT = 236;
  const slabY = (x: number) => TOP + Math.max(0, x - TRENCH) * 0.75;
  type Pts = [number, number][];
  const slab = (from: number, to: number): Pts => [[-4, TOP + from], [TRENCH, TOP + from], [404, slabY(404) + from], [404, slabY(404) + to], [TRENCH, TOP + to], [-4, TOP + to]];
  const poly = (pts: Pts, fill: string, extra: Record<string, string | number> = {}) => svg('polygon', { points: said(pts), fill, ...extra });
  const RED = LOOK.deep(COL.heat);
  /** Little pictures of what each rider leaves, for the strip. */
  const token = (k: number, x: number, y: number): SVGElement[] => (k === 0
    ? [0, 1, 2].map((i) => poly([[x + i * 9, y], [x + i * 9 + 14, y - 13], [x + i * 9 + 18, y - 13], [x + i * 9 + 5, y]], i % 2 ? LAVA : CHERT))
    : k === 1 ? [poly([[x, y], [x + 13, y - 14], [x + 26, y]], LAVA)]
      : [poly([[x, y], [x + 7, y - 14], [x + 13, y - 8], [x + 20, y - 17], [x + 32, y]], ARC)]);
  const paint = () => {
    const x = 24 + p * 3.2;
    const at = x >= TRENCH - (kind === 2 ? 40 : 0);
    const jammed = kind === 2 && p >= 90;
    if (isOpen() && at && (kind !== 2 || p >= 90) && (kind === 2 || x > TRENCH + 40)) kept[kind] = true;
    const land: Pts = [[TRENCH, TOP], [TRENCH + 12, TOP - 22], [TRENCH + 30, SEA - 6], [TRENCH + 62, SEA - 12], [330, SEA - 26], [352, SEA - 15], [404, SEA - 18]];
    const parts: (SVGElement | null)[] = [
      LOOK.ink(12, 24, RIDERS[kind], { as: 'title' }),
      svg('rect', { y: TOP, width: W, height: FOOT - TOP, fill: COL.mantle }),
      svg('rect', { y: SEA, width: TRENCH + 32, height: TOP - SEA + 2, fill: FILL.water }), line(0, SEA, TRENCH + 28, SEA, LOOK.deep(COL.water), 1.2),
      poly(slab(0, 9), COL.oceanCrust), poly(slab(9, 26), COL.lid),
      bed(land, [[TRENCH, TOP], [404, slabY(404) - 1]], COL.landCrust, 4), svg('polyline', { points: said(land), fill: 'none', stroke: INK, 'stroke-width': 1.6 }),
      LOOK.ink(392, SEA - 34, 'North America', { anchor: 'end' }),
      LOOK.ink(12, TOP + 46, 'ocean plate'), arrow(88, TOP + 42, 138, TOP + 42, INK, 3), LOOK.ink(12, FOOT - 10, 'hot mantle'),
      jammed ? null : LOOK.ink(TRENCH - 8, TOP + 46, 'trench', { anchor: 'end' }),
      jammed ? null : line(TRENCH - 10, TOP + 34, TRENCH - 2, TOP + 6, INK, 1.2),
    ];
    // On the dipping part a rider turns with the plate.
    const riding = (cx: number, ...what: SVGElement[]) => svg('g', { transform: `translate(${cx.toFixed(1)} ${slabY(cx).toFixed(1)}) rotate(${cx > TRENCH ? 36.9 : 0})` }, ...what);
    if (kind === 0) {
      const scraped = Math.max(0, Math.min(1, (x - TRENCH + 30) / 90));
      if (x < 430) parts.push(riding(Math.min(x, 430), svg('rect', { x: -34, y: -8, width: 68 * (1 - 0.8 * scraped), height: 4.5, fill: CHERT }), svg('rect', { x: -34, y: -3.5, width: 68 * (1 - 0.8 * scraped), height: 4, fill: LAVA })));
      // Slices stacked against the continent, the newest at the bottom and outermost.
      for (let k = 0; k < Math.round(scraped * 4); k++) {
        const [a, b] = [TRENCH + 14 - k * 9, TOP - 1];
        parts.push(poly([[a, b], [a + 15, b - 24 + k * 3], [a + 20, b - 24 + k * 3], [a + 9, b]], k % 2 ? LAVA : CHERT, { stroke: '#fff4dc', 'stroke-width': 0.8 }));
      }
      if (scraped > 0.2) parts.push(LOOK.ink(TRENCH - 22, TOP - 20, 'scraped off', { anchor: 'end', color: RED }));
    } else if (kind === 1) {
      const cut = Math.max(0, Math.min(1, (x - TRENCH + 14) / 40));
      const tall = 38 * (1 - cut * 0.6);
      const half = 30;
      const flat = half * (1 - tall / 38);
      parts.push(riding(Math.min(x, 440), poly([[-half, 1], [-flat, -tall], [flat, -tall], [half, 1]], LAVA, { stroke: '#fff4dc', 'stroke-width': 0.8 })));
      if (cut > 0.25) parts.push(poly([[TRENCH - 12, TOP - 1], [TRENCH + 6, TOP - 25], [TRENCH + 18, TOP - 30], [TRENCH + 20, TOP - 1]], LAVA, { stroke: '#fff4dc', 'stroke-width': 0.8 }), LOOK.ink(TRENCH - 20, TOP - 18, 'top sheared off', { anchor: 'end', color: RED }));
    } else {
      const cx = Math.min(x, TRENCH - 40);
      parts.push(poly([[cx - 48, TOP + 1], [cx - 28, SEA + 6], [cx - 14, SEA - 24], [cx - 4, SEA - 4], [cx + 8, SEA - 18], [cx + 20, SEA + 8], [cx + 40, TOP - 1], [cx + 26, TOP + 26], [cx - 34, TOP + 26]], ARC, { stroke: '#fff4dc', 'stroke-width': 0.8 }),
        LOOK.ink(cx - 2, TOP - 12, 'island arc', { anchor: 'middle', color: '#ffffff', edge: '#7a4c70' }));
      if (jammed) parts.push(line(cx - 58, TOP - 4, cx - 40, TOP + 30, '#fff4dc', 6), line(cx - 58, TOP - 4, cx - 40, TOP + 30, RED, 3), LOOK.ink(cx - 62, TOP - 12, 'new trench', { anchor: 'end', color: RED }), LOOK.ink(cx + 42, SEA + 18, 'welded on', { color: RED, edge: '#dbe6e2' }));
    }
    // The strip: what the continent has gained from each.
    parts.push(svg('rect', { y: FOOT, width: W, height: H - FOOT, fill: LOOK.paper[1] }), line(0, FOOT, W, FOOT, INK, 1.2), LOOK.ink(12, FOOT + 18, 'added to the continent'));
    ['slivers', 'the top', 'all of it'].forEach((says, k) => {
      const x0 = [12, 150, 268][k];
      parts.push(LOOK.soft(x0, FOOT + 36, RIDER_PILLS[k], { color: INK }));
      if (kept[k]) parts.push(...token(k, x0, FOOT + 58), LOOK.ink(x0 + 42, FOOT + 56, says, { color: RED }));
      else parts.push(LOOK.soft(x0, FOOT + 56, 'not sent yet'));
    });
    redraw(g, ...parts);
    if (!isOpen()) return;
    f.readout.textContent = !at
      ? `${RIDERS[kind]}, riding the plate toward the trench at a few centimeters a year. Each step is millions of years.`
      : kind === 0
        ? 'Ordinary ocean crust is cold and heavy, and most of it dives under the continent. But the top layers, the chert and the pillow basalt, are scraped off at the trench and stacked against the continent’s edge, slice by slice.'
        : kind === 1
          ? 'The seamount is thicker and lighter. As it goes down, its top is sheared off and stuck onto the continent; the rest goes down with the plate.'
          : p < 90
            ? 'The island arc is thick and light, too buoyant to sink. It jams the trench and is pushed against the continent.'
            : 'The arc is welded on: a new piece of North America. The plate breaks behind it, and a new trench starts on its far side. Pieces added this way are called terranes.';
    if (kind === 2 && p >= 90 && t.goal === 'accreted') t.done();
  };
  const ks = pills('On the plate', { options: RIDER_PILLS, value: 0, onInput: (v) => { kind = v; paint(); }, color: 'rose' });
  const ps = slider('Time', 0, 100, 1, 0, (v) => `${Math.round(v * 0.6)} million years`, (v) => { p = v; paint(); }, 'old');
  isOpen = guessFirst(t, f, {
    ask: 'Three things ride an ocean plate into a trench: ordinary seafloor topped with chert, a seamount, and a whole island arc. Which of them end up added to the continent? Guess first, then send each one in.',
    options: ['All three, whole', 'Only the island arc', 'The arc whole, plus the seamount’s top and slivers of the seafloor', 'None: the trench swallows everything'],
    answer: 2, reveal: 'done',
    sliders: [ks, ps],
    after: () => paint(),
  });
  f.controls.append(ks.node, player(ps, ctx, { seconds: 10 }).node, ps.node);
  paint();
  return f.node;
});
