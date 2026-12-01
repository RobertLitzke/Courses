// Lesson 4, Unseen mass, again: the afterglow's ripples as each side predicted
// them (a still), two stars far apart where Newton and MOND part (live), and
// the ledger of predictions and patches for four programmes (a still).

import { svg } from 'didactics/dom';
import { line, note, polyline, redraw, small, type P } from 'didactics/draw';
import { COL, figure, frame, guessFirst, sig, slider, tint } from './kit';

const W = 400;

const still = (s: SVGElement) => {
  const node = document.createElement('div');
  node.className = 'fig-body fig-still';
  node.append(s);
  return { node };
};

// ---- The afterglow's peaks (a still) ---------------------------------------------------------

/** A smooth row of peaks: centres, heights and widths, on a scale of angular size (multipole, 0 to 1200). */
const peaks = (hs: readonly number[]) => (l: number) => {
  const centres = [220, 540, 810, 1120];
  const base = 1000 * Math.min(1, l / 60);
  return hs.reduce((sum, h, i) => sum + h * Math.exp(-(((l - centres[i]) / 115) ** 2)), base * Math.exp(-l / 900));
};
/** Heights in the afterglow's units (microkelvin squared), rounded: with dark matter, as measured; and as McGaugh worked out in 1999 for ordinary matter alone. */
const WITH_DARK = peaks([4800, 1900, 2000, 1000]);
const NO_DARK = peaks([4900, 1300, 700, 250]);

export const peaksStill = () => {
  const H = 220;
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'fig-svg', role: 'img' });
  const x = (l: number) => 40 + (l / 1200) * 340;
  const y = (v: number) => 180 - (v / 6000) * 150;
  const curve = (fn: (l: number) => number): P[] => Array.from({ length: 121 }, (_, i) => [x(i * 10), y(fn(i * 10))] as P);
  s.append(svg('rect', { width: W, height: H, fill: COL.paper }));
  s.append(note(14, 18, 'Ripples in the afterglow: how strong, at each size', { bold: true }));
  s.append(line(40, 180, 380, 180, COL.soft, 1), line(40, 30, 40, 180, COL.soft, 1));
  s.append(small(380, 196, 'smaller patches on the sky →', { anchor: 'end', soft: true }), small(44, 40, 'stronger', { soft: true }));
  s.append(polyline(curve(NO_DARK), COL.law, 2.2, { 'stroke-dasharray': '6 4' }), polyline(curve(WITH_DARK), COL.unseen, 2.2));
  // Measured points sit on the dark matter curve.
  for (let l = 80; l <= 1150; l += 70) s.append(svg('circle', { cx: x(l), cy: y(WITH_DARK(l)), r: 2.6, fill: COL.seen }));
  ['first', 'second', 'third'].forEach((name, i) => s.append(small(x([220, 540, 810][i]), y(WITH_DARK([220, 540, 810][i])) - 10, name, { anchor: 'middle', bold: true })));
  s.append(small(222, 60, 'with dark matter', { fill: COL.unseen, bold: true }), small(222, 72, 'no dark matter (McGaugh 1999)', { fill: COL.law, bold: true }), small(222, 84, 'dots: measured (Planck)', { fill: COL.seen }));
  s.append(small(14, 212, 'Drawn simply. Both predicted a low second peak; only dark matter a high third.', { soft: true }));
  return still(s);
};

// ---- Two stars far apart (live) --------------------------------------------------------------

const G = 6.674e-11;
const SUN = 1.989e30;
const AU = 1.496e11;
/** Milgrom's acceleration, metres per second squared. */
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

export const wideBinaryFigure = figure(['parted'], (_ctx, t) => {
  const H = 220;
  const f = frame(W, H, 4);
  const g = svg('g');
  f.svg.append(g);
  let lg = 2;
  let guessed = false;
  const au = () => 10 ** lg;
  // The curve: speed-up against separation, log 100..30,000 AU across 40..380.
  const gx = (l: number) => 40 + ((l - 2) / (Math.log10(30000) - 2)) * 340;
  const gy = (v: number) => 186 - (v / 0.25) * 90;
  const paint = () => {
    const d = au();
    const up = speedUp(d);
    const parts: SVGElement[] = [svg('rect', { width: W, height: H, fill: COL.paper })];
    // Two stars, drawn apart by the log of their distance.
    const sep = 20 + ((lg - 2) / (Math.log10(30000) - 2)) * 150;
    parts.push(svg('circle', { cx: 200 - sep / 2, cy: 36, r: 6, fill: COL.sun }), svg('circle', { cx: 200 + sep / 2, cy: 36, r: 5, fill: COL.sun }));
    parts.push(line(200 - sep / 2, 52, 200 + sep / 2, 52, COL.soft, 1), small(200, 64, `${Math.round(d).toLocaleString('en-US')} AU`, { anchor: 'middle', bold: true }));
    // Axis and curve.
    parts.push(line(40, gy(0), 380, gy(0), COL.soft, 1), line(40, gy(0.25), 40, gy(0), COL.soft, 1));
    for (const [v, lab] of [[0.1, '10%'], [0.2, '20%']] as const) parts.push(line(40, gy(v), 380, gy(v), COL.grid, 1), small(36, gy(v) + 3, lab, { anchor: 'end', soft: true }));
    for (const a of [100, 1000, 10000]) parts.push(small(gx(Math.log10(a)), gy(0) + 13, `${a.toLocaleString('en-US')} AU`, { anchor: 'middle', soft: true }));
    if (guessed) {
      const pts: P[] = [];
      for (let l = 2; l <= Math.log10(30000) + 1e-9; l += 0.02) pts.push([gx(l), gy(speedUp(10 ** l))]);
      parts.push(polyline(pts, COL.law, 2.4), line(40, gy(0), 380, gy(0), COL.newton, 2.4));
      parts.push(small(376, gy(speedUp(30000)) - 8, 'MOND', { anchor: 'end', fill: COL.law, bold: true }), small(376, gy(0) - 5, 'Newton', { anchor: 'end', fill: COL.newton, bold: true }));
      parts.push(svg('circle', { cx: gx(lg), cy: gy(up), r: 5, fill: COL.law }));
      const thr = Math.sqrt((G * PAIR * SUN) / A0) / AU;
      parts.push(line(gx(Math.log10(thr)), 82, gx(Math.log10(thr)), gy(0), COL.soft, 1, { 'stroke-dasharray': '3 3' }), small(gx(Math.log10(thr)) - 3, 90, 'pull = Milgrom’s threshold', { anchor: 'end', soft: true }));
    }
    parts.push(note(44, 84, 'How much faster MOND says they orbit than Newton', { bold: true }));
    redraw(g, ...parts);
    if (!guessed) return;
    f.readout.textContent = `${Math.round(d).toLocaleString('en-US')} AU apart, they orbit at about ${sig(newtonSpeed(d) * 1000, 2)} metres a second by Newton. MOND says ${up < 0.005 ? 'the same' : `${sig(up * 100, 2)}% faster`}. ${up > 0.1 ? 'This is where the test lives: Gaia can measure differences of this size for thousands of pairs.' : 'Too small a difference to measure here.'}`;
    if (up > 0.1 && t.goal === 'parted') t.done();
  };
  const s = slider('How far apart the stars are', 2, Math.log10(30000), 0.01, lg, (v) => `${Math.round(10 ** v).toLocaleString('en-US')} AU`, (v) => { lg = v; paint(); }, 'law');
  f.controls.append(s.node);
  paint();
  guessFirst(t, f, {
    ask: 'Two Sun-like stars orbit each other. How far apart must they be before Newton and MOND disagree about their speed by more than a few per cent? Guess first.',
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
const ROWS: { name: string; colour: string; from: number; to: number; marks: Mark[] }[] = [
  { name: 'Newton, with Neptune', colour: COL.newton, from: 1845, to: 1850, marks: [{ at: 1846, text: 'planet found', kind: 'won' }] },
  { name: 'Newton, with Vulcan', colour: COL.newton, from: 1859, to: 1915, marks: [{ at: 1860, text: 'searches find nothing', kind: 'lost' }, { at: 1885, text: 'a swarm', kind: 'patch' }, { at: 1906, text: 'fitted dust', kind: 'patch' }] },
  { name: 'Dark matter', colour: COL.unseen, from: 1975, to: 2026, marks: [{ at: 2006, text: 'third peak, Bullet', kind: 'won' }, { at: 2022, text: 'no particle', kind: 'lost' }, { at: 2010, text: 'small galaxies: feedback', kind: 'patch' }] },
  { name: 'MOND', colour: COL.law, from: 1983, to: 2026, marks: [{ at: 1998, text: 'faint galaxies, 2nd peak', kind: 'won' }, { at: 2008, text: 'third peak', kind: 'lost' }, { at: 2010, text: 'clusters: some unseen mass', kind: 'patch' }] },
];

export const ledgerStill = () => {
  const ROW = 92;
  const H = 40 + ROWS.length * ROW + 14;
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'fig-svg', role: 'img' });
  s.append(svg('rect', { width: W, height: H, fill: COL.paper }));
  s.append(note(14, 18, 'Four programmes: predictions above the line, patches below', { bold: true }));
  ROWS.forEach((r, i) => {
    const top = 28 + i * ROW;
    const old = r.from < 1950;
    const x = (yr: number) => (old ? 40 + ((yr - 1840) / 80) * 320 : 40 + ((yr - 1970) / 60) * 320);
    const axis = top + 50;
    s.append(svg('rect', { x: 10, y: top, width: 380, height: ROW - 6, rx: 6, fill: tint(r.colour, 0.07) }));
    s.append(small(18, top + 13, r.name, { bold: true, fill: r.colour }));
    s.append(line(x(old ? 1840 : 1970), axis, x(old ? 1920 : 2030), axis, COL.grid, 1), line(x(r.from), axis, x(r.to), axis, r.colour, 3));
    for (const yr of old ? [1840, 1860, 1880, 1900, 1920] : [1970, 1990, 2010, 2030]) s.append(line(x(yr), axis - 2, x(yr), axis + 2, COL.soft, 1), small(x(yr), top + ROW - 10, String(yr), { anchor: 'middle', soft: true }));
    for (const m of r.marks) {
      const colour = m.kind === 'won' ? COL.good : m.kind === 'lost' ? COL.bad : COL.soft;
      const y = m.kind === 'lost' ? top + 26 : m.kind === 'won' ? top + 38 : axis + 14;
      s.append(svg('circle', { cx: x(m.at), cy: m.kind === 'patch' ? axis + 4 : axis - 4, r: 3.5, fill: colour }));
      s.append(small(Math.min(Math.max(x(m.at), 70), 330), y, `${m.kind === 'won' ? '✓ ' : m.kind === 'lost' ? '✗ ' : ''}${m.text}`, { anchor: 'middle', fill: colour, bold: m.kind !== 'patch' }));
    }
  });
  s.append(small(14, H - 6, '✓ a prediction borne out; ✗ one that failed; grey: a change made after a failure.', { soft: true }));
  return still(s);
};
