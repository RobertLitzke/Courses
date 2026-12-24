// Lesson 4, Unseen mass, again: the afterglow's ripples as each side predicted
// them (a still), two stars far apart where Newton and MOND part (live), and
// the ledger of predictions and patches for four programs (a still).

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, guessFirst, sig, slider } from './kit';
import { GLAZE, GOLD, INK, LOOK, halo } from './look';

const W = 400;

// ---- The afterglow's peaks (a still) ---------------------------------------------------------

/** A smooth row of peaks: centers, heights and widths, on a scale of angular size (multipole, 0 to 1200). */
const peaks = (hs: readonly number[]) => (l: number) => {
  const centers = [220, 540, 810, 1120];
  const base = 1000 * Math.min(1, l / 60);
  return hs.reduce((sum, h, i) => sum + h * Math.exp(-(((l - centers[i]) / 115) ** 2)), base * Math.exp(-l / 900));
};
/** Heights in the afterglow's units (microkelvin squared), rounded: with dark matter, as measured; and as McGaugh worked out in 1999 for ordinary matter alone, the first peak 2.4 times the second and the second 1.9 times the third. */
const WITH_DARK = peaks([4800, 1900, 2000, 1000]);
const NO_DARK = peaks([4900, 1750, 800, 250]);

// What the reader should see: the two predictions agree about the second peak
// and part at the third, and the measured dots follow the one with dark matter.
export const peaksStill = () => {
  const H = 266;
  const st = LOOK.still(W, H);
  const plot = axes(LOOK, { x: 18, y: 52, w: 370, h: 172, across: { from: 0, to: 1200, marks: [], name: '' }, up: { from: 0, to: 6000, marks: [] } });
  const run = (fn: (l: number) => number, from = 0, to = 1200): P[] => Array.from({ length: 121 }, (_, i) => { const l = from + ((to - from) * i) / 120; return [l, fn(l)] as P; });
  const [dark, none] = [LOOK.deep(COL.unseen), LOOK.deep(COL.law)];
  st.svg.append(
    LOOK.ink(14, 24, 'Ripples in the afterglow: how strong, at each size'), ...plot.ground,
    plot.between(run(WITH_DARK, 670, 960), run(NO_DARK, 670, 960), COL.unseen, 0.28),
    plot.curve(run(NO_DARK), none, 2.4, '6 4'), plot.curve(run(WITH_DARK), dark, 2.4));
  // Measured points sit on the dark matter curve.
  for (let l = 80; l <= 1150; l += 70) st.svg.append(plot.dot(l, WITH_DARK(l), INK.ink, 4));
  ['first', 'second', 'third'].forEach((name, i) => { const l = [220, 540, 810][i]; st.svg.append(LOOK.ink(plot.X(l), plot.Y(WITH_DARK(l)) - 12, name, { anchor: 'middle', as: 'title' })); });
  const key = (y: number, mark: SVGElement, text: string, color: string) => st.svg.append(mark, LOOK.ink(196, y, text, { color }));
  key(72, svg('path', { d: 'M168,68 h20', stroke: dark, 'stroke-width': 2.4 }), 'predicted with dark matter', dark);
  key(89, svg('path', { d: 'M168,85 h20', stroke: none, 'stroke-width': 2.4, 'stroke-dasharray': '6 4' }), 'without it, McGaugh in 1999', none);
  key(106, svg('circle', { cx: 178, cy: 102, r: 4, fill: INK.ink, stroke: '#ffffff', 'stroke-width': 1.4 }), 'measured, by Planck', INK.ink);
  st.svg.append(LOOK.soft(388, 241, 'smaller patches on the sky →', { anchor: 'end' }), LOOK.soft(14, 241, '↑ stronger'),
    LOOK.soft(14, H - 8, 'Drawn simply: heights about right, shapes rounded off.'));
  return { node: st.node };
};

// ---- Two stars far apart (live) --------------------------------------------------------------

const G = 6.674e-11;
const SUN = 1.989e30;
const AU = 1.496e11;
/** Milgrom's acceleration, meters per second squared. */
export const A0 = 1.2e-10;
/** The pull of the rest of the Milky Way at the Sun, in units of A0. */
export const EXTERNAL = 1.8;
/** The pair's total mass, in Suns. */
const PAIR = 1.5;

/** Newton's pull between the two stars at `au` apart, in units of A0. */
export const newtonPull = (au: number) => (G * PAIR * SUN) / (au * AU) ** 2 / A0;

/** MOND's boost to the pull, with the galaxy's own pull included the simple way: nu(y) = 1/2 + sqrt(1/4 + 1/y), at y = internal + external. */
export const mondBoost = (au: number) => {
  const yy = newtonPull(au) + EXTERNAL;
  return 0.5 + Math.sqrt(0.25 + 1 / yy);
};

/** How much faster MOND says the stars orbit than Newton does: the square root of the boost, less one. */
export const speedUp = (au: number) => Math.sqrt(mondBoost(au)) - 1;

/** Orbital speed, km/s, under Newton. */
export const newtonSpeed = (au: number) => Math.sqrt((G * PAIR * SUN) / (au * AU)) / 1000;

// What the reader should work out: the pull between two stars has to get very
// weak before the two laws part, and that takes thousands of AU.
export const wideBinaryFigure = figure(['parted'], (_ctx, t) => {
  const H = 330;
  const f = LOOK.frame(W, H, 4, LOOK.dusk);
  const g = svg('g');
  const FAR = Math.log10(30000);
  let lg = 2;
  let guessed = false;
  const au = () => 10 ** lg;
  const plot = axes(LOOK, { x: 48, y: 210, w: 336, h: 82, dusk: true,
    across: { from: 100, to: 30000, log: true, marks: [[100, '100 AU'], [1000, '1,000 AU'], [10000, '10,000 AU']] },
    up: { from: 0, to: 0.22, marks: [[0, '0'], [0.1, '10%'], [0.2, '20%']] } });
  const [mond, newton] = [LOOK.lit(COL.law), LOOK.lit(COL.newton)];
  f.svg.append(...plot.ground, LOOK.cream(14, 196, 'How much faster MOND says they orbit than Newton'), g);
  const curve: P[] = [];
  for (let l = 2; l <= FAR + 1e-9; l += 0.02) curve.push([10 ** l, speedUp(10 ** l)]);
  const threshold = Math.sqrt((G * PAIR * SUN) / A0) / AU;
  // The orbit, seen at a slant: its size stands for the log of the distance.
  const [cx, cy] = [200, 88];
  const paint = () => {
    const d = au();
    const up = speedUp(d);
    const rx = 30 + ((lg - 2) / (FAR - 2)) * 120;
    const at = (deg: number, r = rx): P => { const a = (deg * Math.PI) / 180; return [cx + r * Math.cos(a), cy + r * 0.34 * Math.sin(a)]; };
    // After one whole turn by Newton's law his star is back at the start, and MOND's has gone on past it.
    const ahead = guessed ? 360 * up : 0;
    const start = [160, 340];
    const star = ([x, y]: P, r: number) => [halo(x, y, r * 4, GOLD, 1.2), svg('circle', { cx: x, cy: y, r, fill: '#ffe2a0' })];
    const run = (from: number) => svg('path', { d: `M${at(from).join(',')} ${Array.from({ length: 16 }, (_, i) => `L${at(from + (ahead * (i + 1)) / 16).map((n) => n.toFixed(1)).join(',')}`).join(' ')}`, fill: 'none', stroke: mond, 'stroke-width': 2.6 });
    redraw(g,
      svg('ellipse', { cx, cy, rx, ry: rx * 0.34, fill: 'none', stroke: INK.pale, 'stroke-width': 1, opacity: 0.7 }),
      ...(guessed ? start.flatMap((a) => [run(a), svg('circle', { cx: at(a)[0], cy: at(a)[1], r: 7, fill: '#0f1a42', stroke: newton, 'stroke-width': 2 })]) : []),
      ...start.flatMap((a, i) => star(at(a + ahead), 5.4 - i * 0.8)),
      LOOK.cream(200, 24, `two stars, ${Math.round(d).toLocaleString('en-US')} AU apart`, { as: 'title', anchor: 'middle' }),
      ...(guessed ? [
        LOOK.cream(14, 160, 'After one full turn by Newton’s law'),
        svg('circle', { cx: 252, cy: 156, r: 6, fill: 'none', stroke: newton, 'stroke-width': 2 }), LOOK.cream(263, 160, 'Newton', { color: newton }),
        svg('path', { d: 'M316,156 h18', stroke: mond, 'stroke-width': 2.6 }), LOOK.cream(340, 160, 'MOND', { color: mond }),
        svg('path', { d: `M${plot.X(threshold).toFixed(1)},210 V292`, stroke: INK.pale, 'stroke-width': 1.3, 'stroke-dasharray': '4 4' }),
        LOOK.pale(plot.X(threshold) - 6, 222, 'pull = Milgrom’s threshold', { anchor: 'end' }),
        plot.curve(curve, mond), plot.curve([[100, 0], [30000, 0]], newton),
        LOOK.cream(382, plot.Y(0) - 7, 'Newton', { anchor: 'end', color: newton }), LOOK.cream(382, plot.Y(speedUp(30000)) + 18, 'MOND', { anchor: 'end', color: mond }),
        plot.dot(d, up, mond, 6),
      ] : []));
    if (!guessed) return;
    f.readout.textContent = `${Math.round(d).toLocaleString('en-US')} AU apart, they orbit at about ${sig(newtonSpeed(d) * 1000, 2)} meters a second by Newton. MOND says ${up < 0.005 ? 'the same' : `${sig(up * 100, 2)}% faster`}. ${up > 0.1 ? 'This is where the test lives: Gaia can measure differences of this size for thousands of pairs.' : 'Too small a difference to measure here.'}`;
    if (up > 0.1 && t.goal === 'parted') t.done();
  };
  const s = slider('How far apart the stars are', 2, Math.log10(30000), 0.01, lg, (v) => `${Math.round(10 ** v).toLocaleString('en-US')} AU`, (v) => { lg = v; paint(); }, 'law');
  f.controls.append(s.node);
  paint();
  guessFirst(t, f, {
    ask: 'Two Sun-like stars orbit each other. How far apart must they be before Newton and MOND disagree about their speed by more than a few percent? Guess first.',
    options: ['About 100 AU, Pluto’s distance and a bit more', 'A few thousand AU', 'More than a light year, about 63,000 AU'],
    answer: 1,
    sliders: [s],
    after: (guess) => {
      guessed = true;
      paint();
      f.readout.textContent = `${guess === 1 ? 'Right. ' : ''}Move the stars apart until MOND says they orbit more than 10% faster than Newton does.`;
    },
  });
  return f.node;
});

// ---- The ledger (a still) --------------------------------------------------------------------

interface Mark { at: number; text: string; kind: 'won' | 'lost' | 'patch' }
interface Row { name: string; color: string; from: number; to: number; marks: Mark[] }
/** The programs, by the stretch of years they share. */
const AGES: { title: string; years: readonly number[]; rows: Row[] }[] = [
  { title: 'Saving Newton’s law', years: [1840, 1860, 1880, 1900, 1920], rows: [
    { name: 'with Neptune', color: COL.newton, from: 1845, to: 1850, marks: [{ at: 1846, text: 'planet found', kind: 'won' }] },
    { name: 'with Vulcan', color: COL.newton, from: 1859, to: 1915, marks: [{ at: 1860, text: 'searches find nothing', kind: 'lost' }, { at: 1885, text: 'a swarm', kind: 'patch' }, { at: 1906, text: 'fitted dust', kind: 'patch' }] },
  ] },
  { title: 'Galaxies that turn too fast', years: [1970, 1990, 2010, 2030], rows: [
    { name: 'dark matter', color: COL.unseen, from: 1975, to: 2026, marks: [{ at: 2006, text: 'third peak, Bullet Cluster', kind: 'won' }, { at: 2022, text: 'no particle', kind: 'lost' }, { at: 2010, text: 'small galaxies: feedback', kind: 'patch' }] },
    { name: 'MOND', color: COL.law, from: 1983, to: 2026, marks: [{ at: 1998, text: 'faint galaxies, 2nd peak', kind: 'won' }, { at: 2008, text: 'third peak', kind: 'lost' }, { at: 2010, text: 'clusters: some unseen mass', kind: 'patch' }] },
  ] },
];

// What the reader should see: the old pair is clear only because we know how it
// ended; the two live programs each have a win, a loss and a patch.
export const ledgerStill = () => {
  const [ROW, AGE] = [78, 208];
  const H = 40 + AGES.length * AGE + 14;
  const st = LOOK.still(W, H);
  const [good, bad] = [LOOK.deep(COL.good), LOOK.deep(COL.bad)];
  const sign = (kind: Mark['kind'], x: number, y: number) => kind === 'patch'
    ? svg('rect', { x: x - 5, y: y - 5, width: 10, height: 10, fill: LOOK.paper[0], stroke: INK.ink, 'stroke-width': 1.8 })
    : svg('g', {}, svg('circle', { cx: x, cy: y, r: 7, fill: kind === 'won' ? good : bad }), svg('path', { d: kind === 'won' ? `M${x - 3.4},${y} l2.6,3 4.4,-5.6` : `M${x - 2.8},${y - 2.8} l5.6,5.6 m0,-5.6 l-5.6,5.6`, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.8 }));
  // The key.
  st.svg.append(...([['won', 20, 'came true'], ['lost', 112, 'failed'], ['patch', 186, 'changed after a failure']] as const).flatMap(([kind, x, text]) => [sign(kind, x, 20), LOOK.ink(x + 12, 24, text)]));
  AGES.forEach((age, a) => {
    const top = 44 + a * AGE;
    const [first, last] = [age.years[0], age.years[age.years.length - 1]];
    const x = (year: number) => 24 + ((year - first) / (last - first)) * 352;
    const floor = top + 26 + 2 * ROW;
    st.svg.append(svg('rect', { x: 0, y: top, width: W, height: 22, fill: GLAZE }), LOOK.ink(12, top + 15.5, age.title, { color: '#fbe6d5' }),
      svg('path', { d: `M${x(first)},${floor} H${x(last)}${age.years.map((y) => ` M${x(y)},${floor} v5`).join('')}`, stroke: INK.ink, 'stroke-width': 1.2 }),
      ...age.years.map((y) => LOOK.soft(x(y), floor + 18, String(y), { anchor: 'middle' })));
    age.rows.forEach((r, i) => {
      const y = top + 22 + i * ROW;
      const bar = y + 48;
      st.svg.append(LOOK.ink(12, y + 18, r.name, { as: 'title', color: LOOK.deep(r.color) }), svg('path', { d: `M${x(r.from)},${bar} H${x(r.to)}`, stroke: r.color, 'stroke-width': 5 }));
      for (const m of r.marks) {
        const mx = x(m.at);
        // Room for the words inside the sheet, whichever end the year is at.
        const lost = r.marks.find((k) => k.kind === 'lost');
        const beside = m.kind === 'won' && lost;
        const anchor = beside || mx > 300 ? 'end' : mx < 100 ? 'start' : 'middle';
        const tx = beside ? x(beside.at) - 9 : anchor === 'end' ? Math.min(392, mx + 40) : anchor === 'start' ? mx - 8 : mx;
        const high = m.kind === 'lost' && r.marks.some((k) => k.kind === 'won');
        const ty = m.kind === 'patch' ? bar + 20 : high ? y + 17 : y + 35;
        st.svg.append(sign(m.kind, mx, bar), LOOK.ink(tx, ty, m.text, { anchor, color: m.kind === 'won' ? good : m.kind === 'lost' ? bad : INK.ink }));
        if (high) st.svg.append(svg('path', { d: `M${mx},${y + 21} V${bar - 8}`, stroke: bad, 'stroke-width': 1.2 }));
      }
    });
  });
  return { node: st.node };
};
