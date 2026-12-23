// Lesson 8: heat moving into a slab of potato in boiling water, and on after
// it is lifted out. A one-dimensional slab, heated from both faces, solved by
// finite differences (explicit scheme, 40 cells across). The potato starts at
// 20 °C; in the water its faces are held at 100 °C; once lifted out they lose
// heat to 20 °C air with a surface coefficient of 15 W/m²K (still air plus a
// little evaporation, a rough figure). Thermal diffusivity of potato is
// about 1.4 × 10⁻⁷ m²/s and its conductivity about 0.55 W/mK. "Cooked" is
// taken as the centre reaching 90 °C, about where potato starch has swelled
// and the cells have softened. The square law: time to cook grows with the
// thickness squared, about 3 minutes for 1 cm and 11 for 2 cm.
//
// What it is for: working out that a slice twice as thick takes about four
// times as long, because heat has only the two faces to come in by, and that
// the center goes on warming after the slice is out. The slice is drawn to
// scale in the pot; under it, its center over time, and the lift-out time set
// against the time each thickness needs (hidden until the guess).
// Goal 'through': after the guess, the centre of a slab 2 cm or thicker
// reaches 90 °C.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { fade } from '../../../../models/diagram-art/src/paint';
import { span } from '../../../../models/diagram-art/src/type';
import { COL, figure, guessFirst, slider } from './kit';
import { heatGradient, INK, LOOK } from './look';

export const ALPHA = 1.4e-7;
export const K = 0.55;
export const H_AIR = 15;
export const START = 20;
export const WATER = 100;
export const DONE = 90;
const CELLS = 40;

export interface Run {
  /** Minutes at each sample. */
  t: number[];
  /** Centre temperature at each sample, °C. */
  centre: number[];
  /** The profile across the slab at the end, °C, CELLS values. */
  profile: number[];
  /** The profile and centre temperature as it was lifted out. */
  atLift: number[];
}

/**
 * Heat a slab `cm` thick in boiling water for `inMin` minutes, then leave it
 * in air until `endMin`. Samples the centre about every 0.1 min.
 */
export function simulate(cm: number, inMin: number, endMin: number): Run {
  const L = cm / 100;
  const dx = L / CELLS;
  const dt = Math.min(0.4 * (dx * dx) / ALPHA, 2);
  const T = new Array(CELLS).fill(START);
  const out: Run = { t: [0], centre: [START], profile: T, atLift: T.slice() };
  let lifted = false;
  let next = 0.1;
  const steps = Math.ceil((endMin * 60) / dt);
  const r = (ALPHA * dt) / (dx * dx);
  for (let s = 1; s <= steps; s++) {
    const time = s * dt;
    const inWater = time <= inMin * 60;
    const N = T.slice();
    for (let i = 0; i < CELLS; i++) {
      // Each face cell exchanges with a boundary half a cell away.
      const left = i === 0 ? null : T[i - 1];
      const right = i === CELLS - 1 ? null : T[i + 1];
      const face = (inside: number) => {
        if (inWater) return 2 * (WATER - inside);
        // Air: flux h(Tair − T) through the surface, as an equivalent gradient.
        const bi = (H_AIR * dx) / K;
        return (2 * bi * (START - inside)) / (2 + bi);
      };
      const dl = left === null ? face(T[i]) : left - T[i];
      const dr = right === null ? face(T[i]) : right - T[i];
      N[i] = T[i] + r * (dl + dr);
    }
    for (let i = 0; i < CELLS; i++) T[i] = N[i];
    if (!lifted && !inWater) { lifted = true; out.atLift = T.slice(); }
    if (time / 60 >= next) {
      out.t.push(time / 60);
      out.centre.push((T[CELLS / 2 - 1] + T[CELLS / 2]) / 2);
      next += 0.1;
    }
  }
  out.profile = T.slice();
  if (!lifted) out.atLift = T.slice();
  return out;
}

/** Minutes for the centre of a slab `cm` thick, left in the water, to reach `target` °C. */
export function minutesTo(cm: number, target = DONE): number {
  const run = simulate(cm, 999, Math.max(2, cm * cm * 8));
  const i = run.centre.findIndex((c) => c >= target);
  return i < 0 ? Infinity : run.t[i];
}

const W = 400;
const H = 330;
/** The pot of water, cut open, and units to a centimeter inside it. */
const POT = { x0: 20, x1: 380, top: 46, water: 58, floor: 150 };
const CM = 46;
const MID = 200;
/** The two charts: the center over time, and minutes against thickness. */
const A = { x0: 52, x1: 246, top: 198, floor: 296 };
const B = { x0: 292, x1: 386, top: 198, floor: 296, max: 100 };
const sayCm = (cm: number) => `${cm.toFixed(1)} cm (${(cm / 2.54).toFixed(1)} in)`;
const sayMin = (m: number) => (m < 10 ? `${m.toFixed(1)} min` : `${Math.round(m)} min`);
const warmth = (c: number) => (c - START) / (WATER - START);
const { ink, soft } = LOOK;
let count = 0;
/** Pale flecks in the potato's flesh: across, down, size. */
const SPECKS = Array.from({ length: 26 }, (_, i) => [0.05 + 0.9 * ((i * 0.618 + 0.3) % 1), 0.1 + 0.8 * ((i * 0.7549) % 1), 1 + ((i * 7) % 5) * 0.28] as const);

export const heatBenchFigure = figure(['through'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 3);
  const id = `slice-${++count}`;
  const g = svg('g');
  f.svg.append(g);
  let cm = 1;
  let inMin = 3;
  let opened = false;
  /** How much of the thickness curve has been drawn, 0 to 1. */
  let shown = 0;
  const needs = Array.from({ length: 24 }, (_, i) => 0.25 + i * 0.25).map((x) => [x, minutesTo(x)] as const);

  const axis = (d: string) => svg('path', { d, fill: 'none', stroke: INK.soft, 'stroke-width': 1.2, 'stroke-linecap': 'round' });
  const dash = (d: string, color: string) => svg('path', { d, fill: 'none', stroke: color, 'stroke-width': 1.2, 'stroke-dasharray': '4 4' });

  /** The slice in its pot as it is lifted out. */
  const slice = (atLift: number[], centre: number): SVGElement[] => {
    const [x0, x1, y0, y1] = [MID - (cm * CM) / 2, MID + (cm * CM) / 2, 70, 140];
    // The peel is at the narrow ends, top and bottom; heat comes in by the cut faces, left and right.
    const w = (x1 - x0) / 4;
    const bumpy = (y: number, out: number) => `Q${x0 + w},${y + out} ${MID},${y + out * 0.2} T${x1},${y}`;
    const body = `M${x0},${y0 + 3} ${bumpy(y0 + 3, -5)} V${y1 - 3} H${x0} Z`;
    const peel = `M${x0},${y0 + 3} ${bumpy(y0 + 3, -5)} M${x0},${y1 - 3} H${x1}`;
    const arrow = (x: number, way: number) => svg('path', { d: `M${x - way * 30},0 H${x - way * 7} m${-way * 6},-5 l${way * 6},5 l${-way * 6},5`, fill: 'none', stroke: COL.hot, 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    const { x0: L, x1: R, top, water, floor } = POT;
    const pot = `M${L},${top} V${floor - 14} Q${L},${floor} ${L + 14},${floor} H${R - 14} Q${R},${floor} ${R},${floor - 14} V${top}`;
    return [
      heatGradient(id, [x0, 0], [x1, 0], (k) => warmth(atLift[Math.min(CELLS - 1, Math.floor(k * CELLS))]), 39),
      svg('path', { d: `M${L},${water} V${floor - 14} Q${L},${floor} ${L + 14},${floor} H${R - 14} Q${R},${floor} ${R},${floor - 14} V${water} Z`, fill: fade(COL.water, 0.24) }),
      svg('path', { d: `M${L},${water} H${R}`, stroke: COL.water, 'stroke-width': 1.6, opacity: 0.7 }),
      ...[[38, 132, 3], [52, 112, 2], [44, 92, 2.4], [60, 76, 1.8], [360, 128, 3], [346, 106, 2.2], [364, 88, 2], [340, 72, 1.7]].map(([x, y, r]) => svg('circle', { cx: x, cy: y, r, fill: '#fbfdf6', opacity: 0.85 })),
      svg('path', { d: pot, fill: 'none', stroke: '#46502b', 'stroke-width': 5, 'stroke-linecap': 'round' }),
      svg('path', { d: `M${L - 1.4},${top + 4} V${floor - 16} M${R - 1.4},${top + 4} V${floor - 16}`, stroke: '#a9b283', 'stroke-width': 1.3, 'stroke-linecap': 'round' }),
      svg('path', { d: body, fill: fade('#26301a', 0.22), transform: 'translate(4 5)' }),
      svg('path', { d: body, fill: '#f3e6b8' }),
      svg('path', { d: body, fill: `url(#${id})`, opacity: 0.86 }),
      ...SPECKS.map(([u, v, r]) => svg('ellipse', { cx: x0 + u * (x1 - x0), cy: y0 + v * (y1 - y0), rx: r, ry: r * 0.7, fill: '#fff8dc', opacity: 0.32 })),
      svg('path', { d: peel, fill: 'none', stroke: '#8a5f36', 'stroke-width': 3, 'stroke-linecap': 'round' }),
      svg('path', { d: `M${x0 + 3},${y0 + 10} V${y1 - 18}`, stroke: '#fffdf2', 'stroke-width': 1.8, 'stroke-linecap': 'round', opacity: 0.7 }),
      svg('g', { transform: 'translate(0 108)' }, arrow(x0, 1), arrow(x1, -1)),
      dash(`M${MID},${y0 + 4} V${y1 - 4}`, fade(COL.ink, 0.55)),
      svg('circle', { cx: MID, cy: 105, r: 3.4, fill: COL.ink }),
      ...(cm > 1.6
        ? [ink(MID + 7, 101, `${Math.round(centre)} °C`, centre > 45 && centre < 93 ? {} : { edge: fade('#f6f6ea', 0.8) })]
        : [svg('path', { d: `M${MID},105 L${MID + 58},86`, stroke: COL.ink, 'stroke-width': 1.3 }), ink(MID + 61, 88, `${Math.round(centre)} °C`)]),
      span(x0, floor + 12, x1, floor + 12, COL.ink),
    ];
  };

  const overTime = (run: Run, end: number, peak: number): SVGElement[] => {
    const { x0, x1, top, floor } = A;
    const tx = (m: number) => x0 + (m / end) * (x1 - x0);
    const ty = (c: number) => floor - warmth(c) * (floor - top);
    const pts = run.t.map((m, i) => `${tx(m).toFixed(1)},${ty(run.centre[i]).toFixed(1)}`).join(' ');
    const top1 = run.t[run.centre.indexOf(peak)];
    return [
      heatGradient(`${id}-t`, [0, floor], [0, top]),
      ink(12, top - 14, 'Center of the slice'),
      svg('rect', { x: x0, y: top, width: tx(inMin) - x0, height: floor - top, fill: fade(COL.water, 0.16) }),
      dash(`M${x0},${ty(DONE)} H${x1}`, COL.good),
      axis(`M${x0},${top} V${floor} H${x1}`),
      soft(x0 - 6, ty(DONE) + 6, '90 °C', { anchor: 'end', color: '#2b6b41' }), soft(x0 - 6, floor + 4, '20 °C', { anchor: 'end' }),
      svg('polyline', { points: pts, fill: 'none', stroke: `url(#${id}-t)`, 'stroke-width': 3.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }),
      svg('path', { d: `M${tx(inMin)},${top} V${floor}`, stroke: COL.ink, 'stroke-width': 1.2 }),
      svg('circle', { cx: tx(top1), cy: ty(peak), r: 3.6, fill: COL.ink }),
      ...(tx(inMin) - x0 > 40 ? [soft(x0, floor + 17, '0')] : []),
      ...(peak < 80 ? [ink(tx(top1), ty(peak) + 18, `${Math.round(peak)} °C`, { anchor: 'middle' })] : []),
      soft(x1, floor + 17, sayMin(end), { anchor: 'end' }),
      soft(tx(inMin), floor + 17, 'lifted out', { anchor: 'middle' }),
    ];
  };

  const byThickness = (): SVGElement[] => {
    const { x0, x1, top, floor, max } = B;
    const bx = (x: number) => x0 + (x / 6) * (x1 - x0);
    const by = (m: number) => floor - (Math.min(max, m) / max) * (floor - top);
    const curve = needs.slice(0, Math.max(1, Math.round(shown * needs.length))).filter(([, m]) => m <= max);
    const line = `M${bx(0)},${by(0)} ${curve.map(([x, m]) => `L${bx(x).toFixed(1)},${by(m).toFixed(1)}`).join(' ')}`;
    return [
      ink(x1, top - 14, 'Minutes needed', { anchor: 'end' }),
      ...(shown ? [soft(bx(0.5), top + 26, 'cooked', { color: '#8c3215' }), svg('path', { d: `${line} V${top} H${x0} Z`, fill: fade(COL.hot, 0.1 * shown) }), svg('path', { d: line, fill: 'none', stroke: COL.hot, 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })] : []),
      axis(`M${x0},${top} V${floor} H${x1}`),
      soft(x0 - 5, top + 8, '100', { anchor: 'end' }), soft(x0 - 5, by(50) + 4, '50', { anchor: 'end' }), soft(x0 - 5, floor + 4, '0', { anchor: 'end' }),
      ...[0, 3, 6].map((x) => soft(bx(x), floor + 17, x === 6 ? '6 cm' : `${x}`, { anchor: x === 6 ? 'end' : 'middle' })),
      dash(`M${bx(cm)},${floor} V${by(inMin)} H${x0}`, COL.you),
      svg('circle', { cx: bx(cm), cy: by(inMin), r: 5, fill: COL.you, stroke: LOOK.paper[0], 'stroke-width': 1.6 }),
    ];
  };

  const paint = () => {
    const end = Math.max(inMin * 2, inMin + 5);
    const run = simulate(cm, inMin, end);
    const { atLift } = run;
    const atOut = (atLift[CELLS / 2 - 1] + atLift[CELLS / 2]) / 2;
    const peak = Math.max(...run.centre);
    redraw(g,
      ink(14, 26, `Potato slice, ${sayMin(inMin)} in 100 °C water`, { as: 'title' }),
      soft(W - 14, 26, 'to scale', { anchor: 'end' }),
      ...slice(atLift, atOut), ...overTime(run, end, peak), ...byThickness());
    f.readout.textContent = `The center is at ${Math.round(atOut)} °C when the slice comes out and peaks at ${Math.round(peak)} °C as it rests. Left in the water, a ${cm.toFixed(1)} cm slice needs about ${sayMin(minutesTo(cm))} to reach 90 °C.`;
    if (opened && cm >= 2 && peak >= DONE) t.done();
  };

  const sT = slider('Thickness', { min: 0.5, max: 6, step: 0.1, value: cm, show: sayCm, onInput: (v) => { cm = v; paint(); }, color: 'crunch' });
  const sM = slider('Lift out after', { min: 0.5, max: 90, step: 0.5, value: inMin, scale: 'log', show: sayMin, onInput: (v) => { inMin = v; paint(); }, color: 'you' });
  f.controls.append(sT.node, sM.node);
  paint();
  const reveal = glide((k) => { shown = k; paint(); }, 0.9);
  guessFirst(t, f, {
    ask: 'The center of a 1 cm potato slice in boiling water reaches 90 °C in about 3 minutes. About how long for a 2 cm slice?',
    options: ['About 6 minutes', 'About 11 minutes', 'About 25 minutes'],
    answer: 1,
    sliders: [sT, sM],
    after: () => { opened = true; reveal(); },
  });
  return f.node;
});
