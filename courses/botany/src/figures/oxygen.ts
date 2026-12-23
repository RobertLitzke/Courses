// Lesson 4, Where the oxygen comes from: heavy oxygen put in the water or in
// the carbon dioxide, and Calvin's lollipop timed in seconds.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { words } from '../../../../models/diagram-art/src/type';
import { COL, figure, guessFirst, pick, slider } from './kit';
import { cell, INK, LOOK, through, wash } from './look';
import { leaf, shape } from './plate';
import { boxy } from './tree';

const W = 400;

/** Where each input's oxygen atoms end up: water's in the oxygen gas, carbon dioxide's in the sugar and the new water. */
export const TRACE = {
  water: ['gas'],
  co2: ['sugar', 'newWater'],
} as const;

type Atom = readonly [x: number, y: number, kind: 'O' | 'C' | 'H'];
/** One molecule of each, its atoms placed about (0, 0). */
const CO2: readonly Atom[] = [[-10, 0, 'O'], [10, 0, 'O'], [0, 0, 'C']];
const H2O: readonly Atom[] = [[-6, 6, 'H'], [6, 6, 'H'], [0, 0, 'O']];
const O2: readonly Atom[] = [[-5.5, 0, 'O'], [5.5, 0, 'O']];
/** The sugar's ring, simplified: six carbons, six oxygens. */
const SUGAR: readonly Atom[] = Array.from({ length: 6 }, (_, i): Atom[] => {
  const a = (i * Math.PI) / 3;
  return [[Math.cos(a) * 13, Math.sin(a) * 13, 'C'], [Math.cos(a + 0.3) * 25, Math.sin(a + 0.3) * 25, 'O']];
}).flat();
const HEAVY = COL.heat;

/** What the reader should work out: heavy oxygen put in the water comes out as gas and nowhere else, so the oxygen we breathe was split off water. */
export const labelFigure = figure(['traced'], (_ctx, t) => {
  const f = LOOK.frame(W, 300, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let which: keyof typeof TRACE = 'water';
  const tried = new Set<string>();
  const paint = () => {
    const shown = open();
    const hot = (k: string) => shown && (TRACE[which] as readonly string[]).includes(k);
    const molecule = (x: number, y: number, atoms: readonly Atom[], heavy: boolean) => atoms.map(([dx, dy, kind]) => {
      const marked = kind === 'O' && heavy;
      return svg('circle', { cx: (x + dx).toFixed(1), cy: (y + dy).toFixed(1), r: kind === 'O' ? 6 : kind === 'C' ? 5 : 3.4, fill: marked ? HEAVY : kind === 'O' ? '#b9dcd6' : kind === 'C' ? '#4b5048' : '#ffffff', stroke: INK, 'stroke-width': marked ? 1.6 : 1.1 });
    });
    const crowd = (x: number, y: number, n: number, cols: number, dx: number, dy: number, atoms: readonly Atom[], heavy: boolean) => Array.from({ length: n }, (_, i) => molecule(x + (i % cols) * dx, y + Math.floor(i / cols) * dy, atoms, heavy)).flat();
    const inW = which === 'water';
    const plate = (x: number, y: number, w: number, h: number, on: boolean) => svg('rect', { x, y, width: w, height: h, rx: 8, fill: on ? HEAVY : '#ffffff', 'fill-opacity': on ? 0.14 : 0.4, stroke: on ? HEAVY : INK, 'stroke-opacity': on ? 1 : 0.25, 'stroke-width': on ? 1.8 : 1 });
    const head = (x: number, y: number, n: string, name: string, on: boolean) => [ink(x, y, n), ...(name ? [soft(x, y + 15, name)] : []), ...(on ? [ink(x + 116, y, 'heavy O', { anchor: 'end', color: deep(HEAVY) })] : [])];
    /** A road through the leaf from an input to an output. */
    const road = (y0: number, y1: number) => svg('path', { d: `M136,${y0} C196,${y0} 194,${y1} 250,${y1} m-8,-5 l9,5 l-9,5`, fill: 'none', stroke: HEAVY, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    redraw(g,
      soft(8, 18, 'goes in'), soft(392, 18, 'comes out', { anchor: 'end' }),
      // The leaf the change happens in, and its light.
      ...leaf(196, 262, 214, 88, -90, { alpha: 0.32, veins: 6, w: 1.6, full: 0.5 }),
      svg('circle', { cx: 196, cy: 26, r: 10, fill: COL.light, stroke: INK, 'stroke-width': 1.2 }), svg('path', { d: 'M196,40 V50 M184,37 l-6,8 M208,37 l6,8', stroke: '#a97b12', 'stroke-width': 2, 'stroke-linecap': 'round' }), soft(212, 30, 'light'),
      plate(8, 30, 126, 100, !inW), ...head(14, 47, '6 CO₂', '', !inW), ...crowd(32, 70, 6, 3, 38, 26, CO2, !inW), soft(14, 122, 'carbon dioxide'),
      plate(8, 160, 126, 110, inW), ...head(14, 177, '12 H₂O', '', inW), ...crowd(24, 195, 12, 5, 22, 20, H2O, inW), soft(128, 264, 'water', { anchor: 'end' }),
      plate(256, 30, 136, 66, hot('gas')), ...head(264, 47, '6 O₂', '', hot('gas')), ...crowd(278, 64, 6, 6, 19, 0, O2.map(([x, y, k]): Atom => [y, x, k]), hot('gas')), soft(264, 90, 'oxygen gas given off'),
      plate(256, 104, 136, 92, hot('sugar')), ...head(264, 121, 'C₆H₁₂O₆', '', false), ...(hot('sugar') ? [ink(264, 158, 'heavy O', { color: deep(HEAVY) })] : []), ...crowd(354, 150, 1, 1, 0, 0, SUGAR, hot('sugar')), soft(264, 188, 'sugar'),
      plate(256, 204, 136, 66, hot('newWater')), ...head(264, 221, '6 H₂O', '', hot('newWater')), ...crowd(274, 237, 6, 6, 21, 0, H2O, hot('newWater')), soft(264, 264, 'new water made'),
      ...(!shown ? [] : inW ? [road(214, 62)] : [road(80, 150), road(80, 236)]),
      svg('circle', { cx: 18, cy: 288, r: 6, fill: HEAVY, stroke: INK, 'stroke-width': 1.6 }), soft(29, 292, 'heavy oxygen'),
      svg('circle', { cx: 130, cy: 288, r: 6, fill: '#b9dcd6', stroke: INK }), soft(141, 292, 'oxygen'),
      svg('circle', { cx: 205, cy: 288, r: 5, fill: '#4b5048', stroke: INK }), soft(215, 292, 'carbon'),
      svg('circle', { cx: 275, cy: 288, r: 3.4, fill: '#ffffff', stroke: INK }), soft(284, 292, 'hydrogen'),
    );
    if (!shown) return;
    tried.add(which);
    f.readout.textContent = which === 'water'
      ? 'Heavy oxygen in the water comes out as oxygen gas, and nowhere else. The oxygen a plant gives off comes from splitting water.'
      : 'Heavy oxygen in the carbon dioxide ends up in the sugar and in some new water the plant makes, never in the oxygen gas.';
    if (tried.size === 2) t.done();
  };
  const p = pick(['Heavy oxygen in the water', 'Heavy oxygen in the CO₂'], 0, (i) => { which = i ? 'co2' : 'water'; paint(); });
  f.controls.append(p.node);
  const open = guessFirst(t, f, {
    ask: 'Give a plant water whose oxygen atoms are the heavy kind, and ordinary carbon dioxide. Where does the heavy oxygen turn up?',
    options: ['In the oxygen gas', 'In the sugar', 'In both'],
    answer: 0,
    reveal: 'done',
    sliders: [],
    buttons: p.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- The lollipop ----------------------------------------------------------------------------------

/** The molecules the radioactive carbon passes through, with where each runs on Calvin's paper. */
export const SPOTS = [
  { id: 'pga', name: 'PGA', x: 300, y: 150, r: 15 },
  { id: 'triose', name: 'triose phosphate', x: 248, y: 118, r: 12 },
  { id: 'hexose', name: 'sugar phosphates', x: 182, y: 86, r: 16 },
  { id: 'rubp', name: 'RuBP', x: 312, y: 96, r: 11 },
  { id: 'sucrose', name: 'sucrose', x: 120, y: 60, r: 14 },
  { id: 'amino', name: 'amino acids', x: 120, y: 150, r: 13 },
] as const;
type Spot = (typeof SPOTS)[number]['id'];

/** Share of the radioactive carbon in each molecule after `seconds` with labelled CO₂, from a chain of steps with these rates (per second). */
export function lollipop(seconds: number): Record<Spot, number> {
  const a: Record<Spot, number> = { pga: 0, triose: 0, hexose: 0, rubp: 0, sucrose: 0, amino: 0 };
  const dt = 0.02;
  for (let s = 0; s < seconds; s += dt) {
    const toTriose = 0.22 * a.pga;
    const toHexose = 0.12 * a.triose;
    const toRubp = 0.25 * a.triose + 0.06 * a.hexose;
    const toSucrose = 0.035 * a.hexose;
    const toAmino = 0.012 * a.pga;
    // Labelled CO₂ is fixed onto RuBP, making PGA; once RuBP itself carries label, that comes back too.
    const fix = 1 + 0.4 * a.rubp;
    a.pga += (fix - toTriose - toAmino) * dt;
    a.triose += (toTriose - toHexose - toRubp) * dt;
    a.hexose += (toHexose - 0.06 * a.hexose - toSucrose) * dt;
    a.rubp += (toRubp - 0.4 * a.rubp) * dt;
    a.sucrose += toSucrose * dt;
    a.amino += toAmino * dt;
  }
  const total = Object.values(a).reduce((x, y) => x + y, 0) || 1;
  return Object.fromEntries(Object.entries(a).map(([k, v]) => [k, v / total])) as Record<Spot, number>;
}

/** What the reader should work out: the shorter the time, the fewer the spots, so the one left at a second or two is what carbon dioxide first becomes. */
export const lollipopFigure = figure(['first'], (_ctx, t) => {
  const f = LOOK.frame(W, 304, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  let seconds = 60;
  // Calvin's paper, drawn larger than its own numbers.
  const at = (s: { x: number; y: number }) => [22 + (s.x - 60) * 1.18, 44 + (s.y - 24) * 1.42] as const;
  const paint = () => {
    const share = lollipop(seconds);
    redraw(g,
      words(20, 24, seconds === 1 ? '1 second' : `${seconds} seconds`, { as: 'title', color: INK, edge: 'none' }), soft(388, 24, 'dark spots: radioactive carbon', { anchor: 'end' }),
      ...shape(boxy([20, 36], [366, 34], [367, 276], [19, 277]), '#fffdf2', 0.85, 1.3),
      // The drop starts in one corner; one solvent carries it left, the other up.
      svg('circle', { cx: 352, cy: 262, r: 3.4, fill: INK }), soft(350, 252, 'start', { anchor: 'middle' }),
      svg('path', { d: 'M352,289 H40 m9,-5 l-9,5 l9,5 M379,262 V52 m-5,9 l5,-9 l5,9', fill: 'none', stroke: LOOK.color.soft, 'stroke-width': 1.4 }),
      soft(196, 302, 'first solvent', { anchor: 'middle' }), svg('g', { transform: 'translate(396 160) rotate(-90)' }, soft(0, 0, 'second solvent', { anchor: 'middle' })),
      ...SPOTS.flatMap((s) => {
        const v = share[s.id];
        const [x, y] = at(s);
        const blot = through(cell(x, y, s.r * 2.5, s.r * 1.9, s.r + 3, 0, 0.05), true);
        const on = v > 0.005;
        return [
          svg('path', { d: blot, fill: 'none', stroke: INK, 'stroke-width': 0.9, 'stroke-dasharray': '2 3', opacity: 0.55 }),
          ...(on ? [wash(blot, INK, Math.min(0.92, 0.05 + v * 1.4), [0, 0])] : []),
          (v > 0.05 ? ink : soft)(x, y + s.r + 15, s.name, { anchor: 'middle' }),
          ...(on ? [soft(x, y + s.r + 29, v < 0.01 ? 'under 1%' : `${Math.round(v * 100)}%`, { anchor: 'middle' })] : []),
        ];
      }),
    );
    const top = SPOTS.reduce((a, b) => (share[a.id] > share[b.id] ? a : b));
    f.readout.textContent = share.pga > 0.7
      ? `After ${seconds} second${seconds === 1 ? '' : 's'} almost all the radioactive carbon is in one molecule, PGA: the first thing carbon dioxide becomes.`
      : `After ${seconds} seconds the label has spread round the cycle; the most is in ${top.name}${top.id === 'sucrose' ? ', the sugar the plant ships' : share.sucrose > 0.1 ? ', and sucrose, the sugar the plant ships, has appeared' : ''}.`;
    if (share.pga > 0.7) t.done();
  };
  const steps = [1, 2, 3, 5, 10, 20, 30, 60, 90, 120, 180, 300];
  const s = slider('Seconds before the algae are killed', 0, steps.length - 1, 1, steps.indexOf(seconds), (v) => `${steps[v]} s`, (v) => { seconds = steps[v]; paint(); }, 'heat');
  f.controls.append(s.node);
  paint();
  return f.node;
});
