// Lesson 11, What makes the Sun shine?: how long the Sun lasts on each fuel
// against the age of the Earth. The core as a thermostat is in thermostat.ts.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { big, COL, figure, pills, sig } from './kit';
import { BRASS, edge, INKS, LOOK } from './look';

const W = 400;

/** The Sun's mass as energy (mc²) over its output, in years: how long it would last turning all of itself into light. */
const ALL = (1.989e30 * 2.998e8 ** 2) / 3.828e26 / 3.156e7;
/** Years the Sun shines if a share `f` of its mass becomes light. */
export const lasts = (f: number) => f * ALL;

/** The fuels, as the share of the Sun's mass each turns into light. */
export const FUELS = [
  { name: 'burning, like coal', f: 3.3e-10 },
  { name: 'shrinking under its own weight', f: 2.1e-6 },
  { name: 'hydrogen to helium in the core', f: 0.007 * 0.1 },
];

const say = (yr: number) => (yr >= 1e9 ? `${sig(yr / 1e9, 2)} billion years` : yr >= 1e6 ? `${sig(yr / 1e6, 2)} million years` : `${big(Number(yr.toPrecision(2)))} years`);

/** A span of years on a scale where the Earth's age is one day. */
export function asDay(years: number): string {
  const sec = (years / 4.55e9) * 86400;
  return sec < 0.95 ? 'about a tenth of a second' : sec < 5400 ? `${Math.round(sec / 60)} minutes` : `${sig(sec / 86400, 2)} days`;
}

// What it is for: feeling how far short the first two fuels fall. The reader
// sets the Sun going on each and sees how far along the Earth's history it
// gets: only one passes the age of the Earth. No sum, and no share of the mass
// to guess; the figure gives that afterward.
export const fuelFigure = figure(['fusion'], (_ctx, t) => {
  const H = 314;
  const f = LOOK.frame(W, H, 5);
  const g = svg('g');
  const [x0, x1, lo, hi] = [14, 386, 2, 11];
  const [rule, rows] = [174, [54, 95, 136]];
  const yx = (yr: number) => x0 + ((Math.log10(yr) - lo) / (hi - lo)) * (x1 - x0);
  const ages: [number, string, number][] = [[5000, 'written history', 224], [1e8, 'Kelvin’s Earth, 100 million', 243], [5.4e8, 'first shelly fossils, 540 million', 262], [4.55e9, 'age of the Earth, 4.55 billion', 281]];
  const earth = LOOK.deep(COL.earth);
  f.svg.append(
    ...rows.map((y) => svg('rect', { x: x0, y: y + 7, width: x1 - x0, height: 18, fill: '#ffffff', opacity: 0.5 })),
    edge(x0, x1, rule, (x1 - x0) / 9),
    ...Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((p) => p % 2 === 0).map((p) => LOOK.soft(yx(10 ** p), rule + 21, p >= 9 ? `${10 ** (p - 9)} billion` : p >= 6 ? `${10 ** (p - 6)} million` : big(10 ** p), { anchor: p === lo ? 'start' : 'middle' })),
    ...ages.map(([at, name, y]) => (at < 1e6 ? LOOK.ink(yx(at), y, name, { anchor: 'middle' }) : LOOK.ink(yx(at) - 6, y, name, { anchor: 'end', ...(at > 1e9 ? { color: earth } : {}) }))),
    LOOK.soft(x0, 304, 'years: each length of the scale is ten times the last'), g,
  );
  let pick = 0;
  /** The fuels tried so far: their bars stay. */
  const tried = new Set([0]);
  const names = ['Burning coal', 'Shrinking', 'Fusing hydrogen'];
  /** `k` is how far the new bar has grown. */
  const draw = (k: number) => redraw(g,
    LOOK.ink(x0, 26, `The Sun lasts ${say(lasts(FUELS[pick].f))}`, { as: 'title' }),
    ...[...tried].map((i) => svg('rect', { x: x0, y: rows[i] + 7, width: (yx(lasts(FUELS[i].f)) - x0) * (i === pick ? k : 1), height: 18, fill: COL.sun, 'fill-opacity': i === pick ? 1 : 0.55, stroke: INKS.ink, 'stroke-width': 0.8 })),
    // Each age carried up from its name through the bars: the lines the Sun has to pass.
    ...ages.flatMap(([at, , y]) => {
      const style: Record<string, string> = at > 1e9 ? {} : { 'stroke-dasharray': '3 3' };
      return [line(yx(at), 48, yx(at), rule, at > 1e9 ? earth : INKS.soft, at > 1e9 ? 2.4 : 1, style), line(yx(at), rule + 26, yx(at), at < 1e6 ? y - 13 : y + 3, at > 1e9 ? earth : INKS.soft, at > 1e9 ? 2.4 : 1, style)];
    }),
    ...rows.map((y, i) => LOOK.ink(x0, y + 1, names[i], { ...(i === pick ? { color: BRASS } : {}), edge: LOOK.paper[0] })),
  );
  const grow = glide(draw, 0.9);
  const tell = () => {
    const { f: share } = FUELS[pick];
    const yr = lasts(share);
    const part = share < 1e-6 ? 'less than a billionth' : share < 1e-4 ? `${sig(share * 1e6, 2)} millionths` : `${sig(share * 100, 1)}%`;
    f.readout.textContent = `${pick === 0 ? 'A Sun of burning coal' : pick === 1 ? 'A shrinking Sun' : 'A Sun fusing the hydrogen in its core, an idea from 1920,'} lasts ${say(yr)}. If the Earth’s age were one day, that would be ${asDay(yr)}. ${['It could have been shining only since people began to write.', 'It could have been shining only since long after the dinosaurs died out.', 'It outlasts the Earth so far, with as long again to run.'][pick]} It turns ${part} of the Sun’s mass into light.`;
    if (tried.size === FUELS.length && t.goal === 'fusion') t.done();
  };
  const s = pills('Fuel', { options: ['Burning', 'Shrinking', 'Fusing'], value: 0, onInput: (i) => { pick = i; tried.add(i); grow(); tell(); }, color: 'sun' });
  f.controls.append(s.node);
  draw(1);
  tell();
  return f.node;
});
