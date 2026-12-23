// Lesson 11, What makes the Sun shine?: how long the Sun lasts on each fuel
// against the age of the Earth. The core as a thermostat is in thermostat.ts.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { tip } from './atlas';
import { big, COL, figure, guessFirst, sig, slider } from './kit';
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

// What it is for: working out which fuel could have kept the Sun shining as long
// as the Earth has been here: only one passes that line.
export const fuelFigure = figure(['fusion'], (_ctx, t) => {
  const H = 258;
  const f = LOOK.frame(W, H, 6);
  const g = svg('g');
  let logF = Math.log10(FUELS[0].f);
  const [x0, x1, lo, hi] = [14, 386, 2, 11];
  const yx = (yr: number) => x0 + ((Math.log10(yr) - lo) / (hi - lo)) * (x1 - x0);
  const ages: [number, string, number][] = [[5000, 'written history', 152], [1e8, 'Kelvin’s Earth, 100 million', 172], [5.4e8, 'first shelly fossils, 540 million', 193], [4.55e9, 'age of the Earth, 4.55 billion', 214]];
  f.svg.append(
    svg('rect', { x: x0, y: 72, width: x1 - x0, height: 26, fill: '#ffffff', opacity: 0.5 }),
    edge(x0, x1, 102, (x1 - x0) / 9),
    ...Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((p) => p % 2 === 0).map((p) => LOOK.soft(yx(10 ** p), 123, p >= 9 ? `${10 ** (p - 9)} billion` : p >= 6 ? `${10 ** (p - 6)} million` : big(10 ** p), { anchor: p === lo ? 'start' : 'middle' })),
    ...ages.map(([at, name, y]) => LOOK.ink(at < 1e6 ? yx(at) : yx(at) - 6, y, name, { anchor: at < 1e6 ? 'middle' : 'end' })), g,
  );
  /** The fuels tried so far, marked where they got to. */
  const tried = new Set<number>();
  const short = ['burning', 'shrinking', 'fusion'];
  const paint = () => {
    const share = 10 ** logF;
    const yr = lasts(share);
    const end = Math.max(x0 + 2, Math.min(x1, yx(yr)));
    FUELS.forEach((fu, i) => { if (Math.abs(Math.log10(fu.f) - logF) < 0.15) tried.add(i); });
    redraw(g,
      svg('rect', { x: x0, y: 72, width: end - x0, height: 26, fill: COL.sun, stroke: INKS.ink, 'stroke-width': 0.8 }),
      // Each age carried up from its name to the bar: the lines it has to pass.
      ...ages.map(([at, , y]) => line(yx(at), at < 1e6 ? y - 13 : y + 2, yx(at), 129, at > 1e9 ? LOOK.deep(COL.earth) : INKS.soft, at > 1e9 ? 2.2 : 1, at > 1e9 ? {} : { 'stroke-dasharray': '3 3' })),
      line(yx(4.55e9), 66, yx(4.55e9), 108, LOOK.deep(COL.earth), 2.2),
      LOOK.ink(x0, 26, `The Sun lasts ${say(yr)}`, { as: 'title' }),
      ...[...tried].flatMap((i) => [tip(yx(lasts(FUELS[i].f)), 71, 90, BRASS, 6), LOOK.ink(yx(lasts(FUELS[i].f)) + (i === 2 ? 8 : 0), 57, short[i], { anchor: 'middle', color: BRASS })]),
      LOOK.soft(x0, 244, 'years: each mark is ten times the last'),
    );
    const near = FUELS.find((fu) => Math.abs(Math.log10(fu.f) - logF) < 0.15);
    f.readout.textContent = `Turning ${share < 1e-6 ? `${sig(share * 1e9, 2)} billionths` : share < 1e-3 ? `${sig(share * 1e6, 2)} millionths` : `${sig(share * 100, 2)}%`} of its mass into light${near ? ` (${near.name})` : ''}, the Sun shines for ${say(yr)}. ${yr < 4.55e9 ? 'Not enough: the Earth is 4.55 billion years old, and the Sun must be older.' : 'Enough, with room to spare.'}`;
    if (share >= 6.5e-4 && t.goal === 'fusion') t.done();
  };
  const s = slider('Share of the Sun’s mass turned into light', -10, -2, 0.02, logF, (v) => {
    const x = 10 ** v;
    return x < 1e-6 ? `${sig(x * 1e9, 2)} billionths` : x < 1e-3 ? `${sig(x * 1e6, 2)} millionths` : `${sig(x * 100, 2)}%`;
  }, (v) => { logF = v; paint(); }, 'sun');
  f.controls.append(s.node);
  paint();
  guessFirst(t, f, {
    ask: 'Eddington’s idea: four hydrogen atoms become one helium atom, and 0.7% of their mass becomes light. Only the core, about a tenth of the Sun, is hot enough. How long can the Sun shine? Guess first.',
    options: ['Less than the age of the Earth', 'About the age of the Earth', 'About twice the age of the Earth'],
    answer: 2, reveal: 'done',
    sliders: [s],
    after: () => {
      paint();
      f.readout.textContent = `${f.readout.textContent} Slide up through shrinking to fusion.`;
    },
  });
  return f.node;
});
