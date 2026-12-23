// Lesson 6, What the stars are made of: Kirchhoff's bench (a hot lamp seen
// through a gas, where the gas's temperature decides whether its lines are
// bright or dark) and matching the Sun's dark lines to the elements.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { oneOf } from 'didactics/rng';
import { glowLine } from '../../../../models/diagram-art/src/lines';
import { oneOf as pickOne, sky, tip } from './atlas';
import { COL, figure, guessFirst, sig, slider, startRng, toggles } from './kit';
import { LINES, planck, wavelengthColour } from './light';
import { GOLD, INKS, LOOK } from './look';

const W = 400;
const LO = 390;
const HI = 700;
const nmX = (nm: number, x0: number, x1: number) => x0 + ((nm - LO) / (HI - LO)) * (x1 - x0);

/** How close to a line center `nm` is, 0 to 1 (a line about 1.8 nm wide, so that it shows on a phone). */
const lineDepth = (nm: number, lines: readonly number[]) => Math.max(0, ...lines.map((l) => Math.exp(-(((nm - l) / 1) ** 2))));

/** A spectrum strip: `bright(nm)` from 0 (black) to 1 (full color) across the visible band. */
function strip(x0: number, x1: number, y: number, h: number, bright: (nm: number) => number): SVGElement[] {
  const out: SVGElement[] = [svg('rect', { x: x0, y, width: x1 - x0, height: h, fill: '#000' })];
  const step = 0.5;
  for (let nm = LO; nm < HI; nm += step) {
    const b = Math.max(0, Math.min(1, bright(nm + step / 2)));
    if (b < 0.01) continue;
    const xa = nmX(nm, x0, x1);
    out.push(svg('rect', { x: xa, y, width: nmX(nm + step, x0, x1) - xa, 'shape-rendering': 'crispEdges', height: h, fill: wavelengthColour(nm + step / 2), opacity: b }));
  }
  return out;
}

// ---- Kirchhoff's bench ----------------------------------------------------------------

/** The lamp's filament, kelvin. */
const LAMP = 3000;

/**
 * Brightness seen at `nm` (W/m² per m per steradian, as Planck): the lamp's
 * glow where the gas has no line; at a line's center the gas, thick there,
 * shows its own glow at its own temperature instead (Kirchhoff's law).
 */
export function seenThrough(nm: number, o: { lamp: boolean; gas: boolean; gasT: number; lines: readonly number[] }): number {
  const behind = o.lamp ? planck(nm, LAMP) : 0;
  if (!o.gas) return behind;
  const d = lineDepth(nm, o.lines);
  return behind * (1 - d) + planck(nm, o.gasT) * d;
}

const ELEMENTS = ['sodium', 'hydrogen'] as const;

// What it is for: working out why the same gas makes bright lines or dark ones:
// at its own colors it swaps the light behind for its own glow, which is
// weaker or stronger as the gas is cooler or hotter than the lamp.
export const benchFigure = figure(['dark-lines'], (_ctx, t) => {
  const H = 262;
  const f = LOOK.frame(W, H, 5, LOOK.dusk);
  const g = svg('g');
  /** The strip of spectrum, and the prism's face the light leaves by. */
  const [X0, X1, SY, SH] = [14, 386, 178, 46];
  const [LX, CX, PX, BY] = [48, 176, 322, 78];
  f.svg.append(
    sky(W, H, 6, 0),
    svg('linearGradient', { id: 'bench-fan' }, ...Array.from({ length: 13 }, (_, i) => svg('stop', { offset: i / 12, 'stop-color': wavelengthColour(LO + ((HI - LO) * i) / 12) }))),
    LOOK.cream(14, 24, 'Kirchhoff’s bench', { as: 'title' }),
    g,
    LOOK.pale(X0, SY + SH + 17, `${LO} nm, violet`), LOOK.pale(X1, SY + SH + 17, `red, ${HI} nm`, { anchor: 'end' }),
    LOOK.pale(200, H - 8, 'what the prism spreads out', { anchor: 'middle' }),
  );
  // A flash card puts a gas of its own, cooler or hotter than the lamp, in the way.
  const rnd = t.card ? startRng(t) : null;
  let lamp = true;
  let gas = false;
  let gasT = rnd ? oneOf(rnd, [1200, 1500, 2000, 4000, 5000, 6000]) : 1500;
  let el: (typeof ELEMENTS)[number] = rnd ? oneOf(rnd, ELEMENTS) : 'sodium';
  const startT = gasT;
  const colourOf = el === 'sodium' ? 'yellow' : 'red';
  const paint = () => {
    const lines = LINES[el];
    const o = { lamp, gas, gasT, lines };
    let top = 0;
    for (let nm = LO; nm < HI; nm += 2) top = Math.max(top, seenThrough(nm, o));
    for (const l of lines) top = Math.max(top, seenThrough(l, o));
    const own = el === 'sodium' ? '#ffcf4a' : '#d58ad8';
    const beam = (a: number, b: number, color: string, on: number) => glowLine(`M${a},${BY}H${b}`, color, 2.6, on);
    redraw(g,
      ...(lamp ? [beam(LX + 18, CX - 34, '#ffe0a0', 1), beam(CX - 34, PX - 13, '#ffe0a0', gas ? 0.8 : 1)] : gas ? [beam(CX + 34, PX - 13, own, 0.8)] : []),
      // The fan of colors, down from the prism to the strip.
      ...(lamp || gas ? [svg('path', { d: `M${PX},${BY + 6}L${X0},${SY}H${X1}Z`, fill: 'url(#bench-fan)', opacity: lamp ? 0.22 : 0.09 })] : []),
      // The lamp and its filament.
      ...(lamp ? [40, 29].map((r) => svg('circle', { cx: LX, cy: BY, r, fill: '#ffca6a', opacity: 0.16 })) : []),
      svg('path', { d: `M${LX - 7},${BY + 17}v9h14v-9`, fill: '#5b678f', stroke: INKS.cream, 'stroke-width': 1 }),
      svg('circle', { cx: LX, cy: BY, r: 18, fill: lamp ? '#ffd98a' : '#26345f', stroke: INKS.cream, 'stroke-width': 1.2 }),
      svg('path', { d: `M${LX - 5},${BY + 16}l-3,-15l4,-5l4,5l4,-5l4,5l-3,15`, fill: 'none', stroke: lamp ? COL.heat : INKS.pale, 'stroke-width': 1.8 }),
      LOOK.cream(14, 124, lamp ? 'lamp, 3,000 K' : 'lamp off'),
      // The cell of gas.
      svg('rect', { x: CX - 34, y: BY - 25, width: 68, height: 50, rx: 7, fill: gas ? own : 'none', 'fill-opacity': 0.2 + 0.5 * Math.min(1, gasT / 5000), stroke: INKS.cream, 'stroke-width': 1.3, ...(gas ? {} : { 'stroke-dasharray': '4 4', opacity: 0.6 }) }),
      LOOK.cream(CX, 124, gas ? `${el}, ${sig(gasT, 2)} K` : 'no gas', { anchor: 'middle', edge: LOOK.dusk[0] }),
      svg('polygon', { points: `${PX - 25},${BY + 21} ${PX},${BY - 24} ${PX + 25},${BY + 21}`, fill: '#b9c9ea', 'fill-opacity': 0.35, stroke: INKS.cream, 'stroke-width': 1.3, 'stroke-linejoin': 'round' }),
      LOOK.cream(PX + 28, BY - 14, 'prism'),
      ...strip(X0, X1, SY, SH, (nm) => (top > 0 ? (seenThrough(nm, o) / top) ** 0.6 : 0)),
      svg('rect', { x: X0, y: SY, width: X1 - X0, height: SH, fill: 'none', stroke: INKS.pale, 'stroke-width': 0.8 }),
      // Where the gas's own colors fall.
      ...lines.map((nm) => tip(nmX(nm, X0, X1), SY - 2, 90, GOLD, 5)),
      LOOK.cream(nmX(lines[0], X0, X1) + (el === 'sodium' ? 0 : 14), SY - 14, `${el}’s own color${lines.length > 2 ? 's' : ''}`, { anchor: el === 'sodium' ? 'middle' : 'end', color: GOLD, edge: LOOK.dusk[0] }),
    );
    const lineB = gas ? seenThrough(lines[0], o) : 0;
    const around = lamp ? planck(lines[0] + 3, LAMP) : 0;
    const dark = gas && lamp && lineB < around * 0.9;
    f.readout.textContent = !lamp && !gas
      ? 'Nothing glows: the spectrum is black.'
      : !gas
        ? 'A hot solid glows in every color at once: an unbroken rainbow, brighter toward the red for a 3,000 K filament.'
        : !lamp
          ? `Hot ${el} gas on its own glows only at its own few colors: bright lines on black. Each element has its own set.`
          : dark
            ? `The ${el}, cooler than the lamp, takes its own colors out of the lamp’s light and glows them out more weakly than the lamp did: dark lines, exactly where its bright lines were.`
            : Math.abs(gasT - LAMP) < 150
              ? `At the lamp’s own temperature the gas gives back as much as it takes: its lines vanish.`
              : `The ${el}, hotter than the lamp, glows brighter at its colors than the lamp behind it: bright lines on the rainbow.`;
    if (dark && t.goal === 'dark-lines') t.done();
  };
  const tg = toggles(['Lamp on', 'Gas in the way'], [lamp, gas], (on) => { [lamp, gas] = on; paint(); });
  const kinds = pickOne(['Sodium', 'Hydrogen'], ELEMENTS.indexOf(el), (i) => { el = ELEMENTS[i]; paint(); });
  const st = slider('Gas temperature', 1000, 6000, 50, gasT, (v) => `${sig(v, 2)} K`, (v) => { gasT = v; paint(); }, 'heat');
  f.controls.append(tg.node, kinds.node, st.node);
  paint();
  guessFirst(t, f, {
    ask: t.card
      ? `The lamp’s rainbow (3,000 K), then ${el} gas at ${sig(startT, 2)} K put in its way, ${startT < LAMP ? 'cooler' : 'hotter'} than the lamp. ${el === 'sodium' ? 'Sodium' : 'Hydrogen'} glows ${colourOf}. What happens at its ${colourOf}? Guess first.`
      : 'The lamp’s rainbow, then sodium gas at 1,500 K put in its way, cooler than the lamp. Sodium glows yellow. What happens at sodium’s yellow? Guess first.',
    options: [`A bright ${colourOf} line`, 'A dark gap', 'Nothing changes'],
    answer: startT < LAMP ? 1 : 0,
    sliders: [st],
    buttons: [...tg.buttons, ...kinds.buttons],
    after: () => {
      gas = true;
      tg.set(1, true);
      paint();
    },
  });
  return f.node;
}, {
  card: {
    front: 'A gas is put between a hot lamp and a prism. What shows at the gas’s own color: a bright line, a dark gap, or nothing new? Guess, then try it.',
    back: 'It depends on the gas’s temperature against the lamp’s: cooler gas takes its colors out and glows them back more weakly, so dark lines; hotter gas glows brighter there, so bright lines (Kirchhoff).',
  },
});

// ---- The Sun's dark lines ------------------------------------------------------------------

/** The dark lines in sunlight the figure shows, and which element makes each. */
export const SUN_LINES: { nm: number; by: string; letter?: string }[] = [
  { nm: 656.3, by: 'hydrogen', letter: 'C' },
  { nm: 486.1, by: 'hydrogen', letter: 'F' },
  { nm: 434.0, by: 'hydrogen' },
  { nm: 410.2, by: 'hydrogen' },
  { nm: 589.0, by: 'sodium', letter: 'D' },
  { nm: 589.6, by: 'sodium' },
  { nm: 516.7, by: 'magnesium', letter: 'b' },
  { nm: 517.3, by: 'magnesium' },
  { nm: 518.4, by: 'magnesium' },
  { nm: 527.0, by: 'iron', letter: 'E' },
  { nm: 495.7, by: 'iron' },
  { nm: 438.4, by: 'iron' },
  { nm: 430.8, by: 'iron', letter: 'G' },
  { nm: 404.6, by: 'iron' },
  { nm: 393.4, by: 'calcium', letter: 'K' },
  { nm: 396.8, by: 'calcium', letter: 'H' },
  { nm: 422.7, by: 'calcium' },
];
/** The 1868 eclipse: the bright lines at the Sun's edge. */
const EDGE = [656.3, 486.1, 434.0, 587.6, 396.8, 393.4];

const LAB = ['hydrogen', 'sodium', 'magnesium', 'iron', 'calcium'] as const;
const LAB_COL: Record<string, string> = { hydrogen: '#7a4fc0', sodium: '#c98a00', magnesium: '#2a8c7a', iron: '#a33a3a', calcium: '#3d6fb0' };

// What it is for: working out what the Sun is made of by matching its dark lines,
// one element at a time, until none is left; and seeing the one that is.
export const sunLinesFigure = figure(['all-matched'], (_ctx, t) => {
  const H = 262;
  const f = LOOK.frame(W, H, 5);
  const [x0, x1] = [14, 386];
  const sunNm = SUN_LINES.map((l) => l.nm);
  const frameOf = (y: number, h: number) => svg('rect', { x: x0, y, width: x1 - x0, height: h, fill: 'none', stroke: INKS.ink, 'stroke-width': 0.8 });
  const g = svg('g');
  f.svg.append(
    LOOK.ink(x0, 24, 'Sunlight', { as: 'title' }),
    ...strip(x0, x1, 48, 44, (nm) => 0.95 * (1 - 0.94 * lineDepth(nm, sunNm))), frameOf(48, 44),
    ...SUN_LINES.filter((l) => l.letter).map((l) => LOOK.soft(nmX(l.nm, x0, x1) + (l.letter === 'K' ? -3 : l.letter === 'H' ? 5 : 0), 125, l.letter!, { anchor: 'middle' })),
    LOOK.ink(x0, 158, 'The Sun’s edge, 1868', { as: 'title' }),
    ...strip(x0, x1, 180, 36, (nm) => 1.3 * lineDepth(nm, EDGE)), frameOf(180, 36),
    LOOK.soft(x0, 250, `${LO} nm`), LOOK.soft(x1, 250, `${HI} nm`, { anchor: 'end' }), g,
  );
  let on = LAB.map(() => false);
  const paint = () => {
    // Each lit element marks its laboratory lines under both strips.
    const ticks = LAB.flatMap((name, i) => (on[i] ? LINES[name].filter((nm) => nm >= LO && nm <= HI).flatMap((nm) => [94, 218].map((y) => svg('rect', { x: nmX(nm, x0, x1) - 1.5, y, width: 3, height: 13, fill: LAB_COL[name] }))) : []));
    const marks = LAB.filter((_, i) => on[i]).flatMap((n) => LINES[n]);
    const unmatched = SUN_LINES.filter((l) => !marks.some((m) => Math.abs(m - l.nm) < 0.3));
    const done = unmatched.length === 0;
    const at = nmX(587.6, x0, x1);
    redraw(g, ...ticks,
      // A pointer over every dark line nobody has explained yet.
      ...unmatched.map((l) => tip(nmX(l.nm, x0, x1), 46, 90, COL.light, 6)),
      LOOK.ink(x1, 24, done ? 'Every dark line has an element' : `${unmatched.length} dark lines unexplained`, { anchor: 'end', color: LOOK.deep(done ? COL.good : COL.light) }),
      ...(done ? [tip(at, 178, 90, LOOK.deep(COL.bad), 6), LOOK.ink(at, 166, 'no known element', { anchor: 'middle', color: LOOK.deep(COL.bad), edge: LOOK.paper[0] })] : []),
    );
    f.readout.textContent = done
      ? 'Hydrogen, sodium, magnesium, iron and calcium account for every dark line in sunlight. But at the Sun’s edge in 1868, a bright yellow line sat close to sodium’s pair and matched no element known on Earth: helium.'
      : marks.length === 0
        ? 'Turn on an element: its laboratory lines are marked under each strip. Match every dark line in sunlight.'
        : `Each lit element’s lines land on dark lines in sunlight. ${unmatched.length} still to explain.`;
    if (done && t.goal === 'all-matched') t.done();
  };
  const tg = toggles(LAB.map((n) => n[0].toUpperCase() + n.slice(1)), on, (v) => { on = v; paint(); });
  tg.buttons.forEach((b, i) => (b.style.borderColor = LAB_COL[LAB[i]]));
  f.controls.append(tg.node);
  paint();
  return f.node;
});
