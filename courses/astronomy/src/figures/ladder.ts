// Lesson 8, A schoolteacher's number puzzle: Balmer's four lines and the
// ones his rule predicted; hydrogen's energy ladder, where a fall between two
// rungs gives light of one colour; and the notes that fit on a string.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { glowLine, smooth, type Pt } from '../../../../models/diagram-art/src/lines';
import { spectrum } from './atlas';
import { COL, figure, guessFirst, sig, slider } from './kit';
import { wavelengthColour } from './light';
import { edge, INKS, LOOK } from './look';

const W = 400;

/** Balmer's number, nm. */
export const BALMER = 364.56;
/** The line Balmer's rule gives for the n-th rung falling to the second. */
export const balmerLine = (n: number) => (BALMER * n * n) / (n * n - 4);
/** Hydrogen's rungs, electronvolts below free: Bohr's 13.6 over the rung number squared. */
export const rungEnergy = (n: number) => -13.6 / (n * n);
/** The wavelength, nm, of the light given out in a fall from rung `from` to rung `to`. */
export const fallNm = (from: number, to: number) => 1239.84 / (rungEnergy(from) - rungEnergy(to));

/** What a wavelength is called. */
export const band = (nm: number) => (nm < 380 ? 'ultraviolet' : nm > 750 ? 'infrared' : 'visible');

// ---- Balmer's lines (a still) ---------------------------------------------------------

export const balmerStill = () => {
  const s = LOOK.still(W, 226);
  const [x0, x1, top, h] = [14, 386, 74, 52];
  const [a, b] = [352, 672];
  const x = (nm: number) => x0 + ((nm - a) / (b - a)) * (x1 - x0);
  s.svg.append(
    LOOK.ink(x0, 24, 'Four lines measured, the rest predicted', { as: 'title' }),
    ...spectrum(x0, x1, top, h, a, b),
    edge(x0, x1, top + h, (x1 - x0) / 32),
  );
  // Balmer's own predictions, crowding toward the limit; then Ångström's four, alight.
  for (let n = 30; n >= 7; n--) s.svg.append(line(x(balmerLine(n)), top + 2, x(balmerLine(n)), top + h - 2, '#cfd8f2', n === 7 ? 1.4 : 1, { 'stroke-linecap': 'butt', opacity: 0.85 }));
  for (let n = 3; n <= 6; n++) s.svg.append(glowLine(`M${x(balmerLine(n))},${top + 3}V${top + h - 3}`, wavelengthColour(balmerLine(n)), 2.4));
  const lim = x(BALMER);
  s.svg.append(
    line(lim, top - 9, lim, top + h + 5, COL.light, 1.6, { 'stroke-dasharray': '4 3' }),
    LOOK.ink(x0, top - 15, 'the limit, 364.56', { color: LOOK.deep(COL.light) }),
    line(x(balmerLine(7)), top - 9, x(balmerLine(7)), top - 1, INKS.soft, 1.2),
    line(x(balmerLine(7)), top - 9, 146, top - 13, INKS.soft, 1.2),
    LOOK.soft(150, top - 10, 'his fifth, 397'),
  );
  // Under each measured line: its wavelength, and what Balmer multiplied the limit by.
  const says: [number, string, number][] = [[3, '9/5', 0], [4, '4/3', 0], [5, '25/21', 10], [6, '9/8', -8]];
  for (const [n, by, dx] of says) {
    const nm = balmerLine(n);
    const y = top + h + 5;
    s.svg.append(
      svg('path', { d: `M${x(nm)},${y}v7L${x(nm) + dx},${y + 14}`, fill: 'none', stroke: INKS.ink, 'stroke-width': 1.2 }),
      LOOK.ink(x(nm) + dx, y + 28, sig(nm, 4), { anchor: 'middle' }),
      LOOK.soft(x(nm) + dx, y + 44, `× ${by}`, { anchor: 'middle' }),
    );
  }
  s.svg.append(
    LOOK.soft(x0, 197, 'Each is the limit times a simple fraction.'),
    LOOK.soft(x0, 214, 'Wavelengths in nanometers; each length of the edge is 10.'),
  );
  return { node: s.node };
};

// ---- The ladder (live) --------------------------------------------------------------------

const VISIBLE = [3, 4, 5, 6].map((n) => `${n}-2`);
/** Each fall's own column on the ladder, gathered by the rung it lands on. */
const COLUMNS = [1, 2, 3, 4, 5].flatMap((to) => [2, 3, 4, 5, 6].filter((from) => from > to).map((from) => ({ from, to })));

export const rungsFigure = figure(['balmer'], (_ctx, t) => {
  const f = LOOK.frame(W, 312, 4);
  const g = svg('g');
  let from = 2;
  let to = 1;
  const found = new Set<string>();
  /** Every fall tried since the guess: they stay on the ladder. */
  const tried = new Set<string>();
  const [l0, l1] = [14, 246];
  const ey = (e: number) => 44 + (-e / 13.6) * 176;
  const X = (k: string) => {
    const i = COLUMNS.findIndex((c) => `${c.from}-${c.to}` === k);
    return l0 + 12 + i * 12.6 + (COLUMNS[i].to - 1) * 7.5;
  };
  const tint = (nm: number) => (band(nm) === 'visible' ? wavelengthColour(nm) : band(nm) === 'ultraviolet' ? '#7466a8' : '#8f5a5a');
  // The names of the rungs, fanned out where the rungs crowd.
  const NAMES: [string, number, number][] = [['free', 0, 32], ['rung 6', rungEnergy(6), 47], ['rung 5', rungEnergy(5), 62], ['rung 4', rungEnergy(4), 77], ['rung 3', rungEnergy(3), 92], ['rung 2', rungEnergy(2), 107], ['rung 1, the bottom', rungEnergy(1), 224]];
  const [s0, s1, sy] = [14, 386, 262];
  const xs = (v: number) => s0 + ((v - 380) / 320) * (s1 - s0);
  f.svg.append(
    LOOK.ink(14, 24, 'Energy of the electron, to scale', { as: 'title' }),
    line(l0, ey(0), l1, ey(0), INKS.soft, 1.3, { 'stroke-dasharray': '4 3' }),
    ...NAMES.map(([, e, y]) => svg('path', { d: `M${l1 + 2},${ey(e)}L${l1 + 16},${y - 4}h4`, fill: 'none', stroke: INKS.soft, 'stroke-width': 0.9 })),
    ...spectrum(s0, s1, sy, 24, 380, 700),
    edge(s0, s1, sy + 24, (s1 - s0) / 32),
    LOOK.ink(s0, sy - 7, 'Visible lines you have made'),
    LOOK.soft(s0, sy + 43, '380 nm'), LOOK.soft(s1, sy + 43, '700 nm', { anchor: 'end' }),
    g,
  );
  const paint = () => {
    const ok = from > to;
    const nm = ok ? fallNm(from, to) : 0;
    const now = `${from}-${to}`;
    if (ok) tried.add(now);
    if (ok && band(nm) === 'visible') found.add(now);
    const parts: SVGElement[] = [];
    for (let n = 1; n <= 6; n++) {
      const y = ey(rungEnergy(n));
      const on = n === from || n === to;
      parts.push(line(l0, y, l1, y, on ? INKS.ink : '#7f8fb0', on ? 2.4 : 1.3, { 'stroke-linecap': 'butt' }));
    }
    for (const [i, [name, , y]] of NAMES.entries()) {
      const n = i ? 7 - i : 0;
      const on = n === from || n === to;
      parts.push((on ? LOOK.ink : LOOK.soft)(l1 + 24, y, n ? name : 'free: atom ionized'));
    }
    for (const k of tried) {
      const [a, b] = k.split('-').map(Number);
      const [y0, y1] = [ey(rungEnergy(a)), ey(rungEnergy(b))];
      const c = tint(fallNm(a, b));
      const live = k === now;
      const head = Math.min(live ? 9 : 5, (y1 - y0) * 0.6);
      parts.push(svg('g', { opacity: live ? 1 : 0.6 },
        line(X(k), y0, X(k), y1 - head * 0.7, c, live ? 3.2 : 1.6, { 'stroke-linecap': 'butt' }),
        ...(live && y1 - y0 < 9 ? [svg('circle', { cx: X(k), cy: (y0 + y1) / 2, r: 8, fill: 'none', stroke: c, 'stroke-width': 1.6 })] : []),
        svg('path', { d: `M${X(k) - head * 0.6},${y1 - head}h${head * 1.2}L${X(k)},${y1}Z`, fill: c })));
    }
    // The packet of light this fall gives out: the longer the fall, the shorter its waves.
    if (ok) {
      const c = tint(nm);
      const step = Math.max(5, Math.min(34, 20 * (nm / 500) ** 0.62));
      const wave: Pt[] = Array.from({ length: 101 }, (_, i) => [276 + i * 1.08, 146 + 15 * Math.sin((Math.PI * i) / 100) ** 0.8 * Math.sin((i * 1.08 * 2 * Math.PI) / step)]);
      parts.push(svg('path', { d: smooth(wave), fill: 'none', stroke: c, 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
        LOOK.ink(330, 183, `${sig(nm, 3)} nm`, { as: 'title', anchor: 'middle' }), LOOK.soft(330, 199, band(nm), { anchor: 'middle' }));
    }
    for (const k of found) {
      const [a, b] = k.split('-').map(Number);
      const v = fallNm(a, b);
      parts.push(glowLine(`M${xs(v)},${sy + 2}v20`, wavelengthColour(v), 2.4));
    }
    redraw(g, ...parts);
    if (!ok) {
      f.readout.textContent = 'An electron gives out light when it falls. Pick a lower rung to fall to.';
      return;
    }
    f.readout.textContent = `From rung ${from} to rung ${to}: one packet of light, ${sig(nm, 3)} nm, ${band(nm) === 'visible' ? `visible (${found.size} of hydrogen’s four visible lines so far)` : band(nm) === 'ultraviolet' ? 'ultraviolet: a big gap gives a packet too energetic to see' : 'infrared: a small gap gives a packet too feeble to see'}.`;
    if (VISIBLE.every((v) => found.has(v))) {
      f.readout.textContent += ' All four: every visible line is a fall that ends on rung 2.';
      if (t.goal === 'balmer') t.done();
    }
  };
  const sFrom = slider('Start on rung', 2, 6, 1, from, (v) => String(v), (v) => { from = v; paint(); }, 'ink');
  const sTo = slider('Fall to rung', 1, 5, 1, to, (v) => String(v), (v) => { to = v; paint(); }, 'ink');
  f.controls.append(sFrom.node, sTo.node);
  paint();
  guessFirst(t, f, {
    ask: 'Hydrogen’s four visible lines are four different falls. What do you think they have in common? Guess first.',
    options: ['They all end on the bottom rung', 'They all end on the second rung', 'They all start on the top rung'],
    answer: 1,
    sliders: [sFrom, sTo],
    after: (guess) => {
      paint();
      f.readout.textContent = `${guess === 1 ? 'Right. ' : ''}Try falls of every size. Find all four visible lines, and see where the falls to the bottom rung end up.`;
    },
  });
  return f.node;
});

// ---- Notes on a string (a still) ----------------------------------------------------------

export const stringsStill = () => {
  const s = LOOK.still(W, 250);
  const [x0, x1] = [26, 292];
  const at = (k: number, amp: number, y: number, to = 1): Pt[] => Array.from({ length: 49 }, (_, i) => [x0 + (i / 48) * to * (x1 - x0), y - amp * Math.sin((i / 48) * to * Math.PI * k)]);
  const wave = (k: number, y: number, amp: number, color: string, width: number, o: Record<string, string | number> = {}) => svg('path', { d: smooth(at(k, amp, y)), fill: 'none', stroke: color, 'stroke-width': width, ...o });
  s.svg.append(LOOK.ink(14, 24, 'What fits on a string held at both ends', { as: 'title' }));
  const blue = LOOK.deep(COL.hot);
  for (let k = 1; k <= 4; k++) {
    const y = 20 + k * 38;
    // The string at moments of one swing: finest where it only passes through.
    s.svg.append(
      ...[0.7, 0.35, -0.35, -0.7, -1].map((m) => wave(k, y, 13 * m, blue, m === -1 ? 1.2 : 0.7, { opacity: m === -1 ? 0.7 : 0.4 })),
      wave(k, y, 13, blue, 2.4),
      ...[x0, x1].map((x) => svg('path', { d: `M${x},${y - 13}v26`, stroke: INKS.ink, 'stroke-width': 3 })),
      LOOK.ink(x1 + 12, y + 4, `${k} half-wave${k > 1 ? 's' : ''}`),
    );
  }
  const y = 212;
  s.svg.append(
    wave(2.5, y, 13, LOOK.deep(COL.model), 1.8, { 'stroke-dasharray': '5 4' }),
    svg('path', { d: `M${x0},${y - 13}v26M${x1},${y - 13}v26`, stroke: INKS.ink, 'stroke-width': 3 }),
    svg('circle', { cx: x1, cy: y - 13, r: 4.4, fill: LOOK.paper[0], stroke: LOOK.deep(COL.model), 'stroke-width': 1.8 }),
    LOOK.ink(x1 + 12, y - 3, '2½ misses', { color: LOOK.deep(COL.model) }), LOOK.ink(x1 + 12, y + 12, 'the end', { color: LOOK.deep(COL.model) }),
    LOOK.soft(14, 242, 'An electron held in by its nucleus is a wave held in, too.'),
  );
  return { node: s.node };
};
