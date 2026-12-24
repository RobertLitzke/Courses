// Lesson 14, The Sun bends starlight: the path on which a carried watch ticks
// the most is the path a thrown ball takes; GPS clocks gaining from height and
// losing from speed; and stills of the 1919 star shifts and an Einstein ring.

import { svg } from 'didactics/dom';
import { arrow, line, redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { glowLine, type Pt } from '../../../../models/diagram-art/src/lines';
import { galaxy, sky } from './atlas';
import { COL, figure, guessFirst, sig, slider } from './kit';
import { GOLD, INKS, LINES, LOOK, orb, starMark } from './look';

const W = 400;
const G = 9.81;
const C = 299792458;

/** Seconds of flight for the thrown ball. */
export const FLIGHT = 2;

/**
 * Extra time a watch carried on an arc of peak height `h` metres collects,
 * against one left on the ground, over a flight of `t` seconds: the gain from
 * being higher (where time runs faster) less the loss from moving (moving clocks
 * run slow). Seconds.
 */
export function arcGain(h: number, t = FLIGHT): number {
  return ((2 / 3) * G * h * t - ((8 / 3) * h * h) / t) / (C * C);
}

/** The peak height the real, free-falling ball reaches, metres: where arcGain is largest. */
export const realPeak = (t = FLIGHT) => (G * t * t) / 8;

const GM = 3.986e14;
const R = 6.371e6;

/** Microseconds a day a clock at `km` above the ground gains from height, against one on the ground. */
export const heightGain = (km: number) => ((GM / (C * C)) * (1 / R - 1 / (R + km * 1000))) * 86400 * 1e6;
/** Microseconds a day a clock moving at `kms` km/s loses from its speed. */
export const speedLoss = (kms: number) => ((kms * 1000) ** 2 / (2 * C * C)) * 86400 * 1e6;

// ---- The path the clock likes best (live) -------------------------------------------------

export const bestPathFigure = figure(['best'], (_ctx, t) => {
  const f = LOOK.frame(W, 320, 4);
  const g = svg('g');
  let h = 1;
  let guessed = false;
  /** The heights tried so far: the total is only drawn where the reader has been. */
  let [low, high] = [1, 1];
  const top = realPeak();
  const best = arcGain(top);
  const air = axes(LOOK, { x: 40, y: 58, w: 166, h: 162, across: { from: 0, to: FLIGHT, marks: [[0, 'thrown'], [1, '1 s'], [2, 'caught, 2 s']] }, up: { from: 0, to: 12, marks: [5, 10] } });
  const sum = axes(LOOK, { x: 268, y: 58, w: 120, h: 162, across: { from: 0, to: 12, marks: [0, 5, 10] }, up: { from: -0.5, to: 1.25, marks: [[0, '0']] } });
  const [brick, rose, blue] = [LOOK.deep(COL.planet), LOOK.deep(COL.model), LOOK.deep(COL.hot)];
  f.svg.append(
    LOOK.ink(14, 24, 'A watch on the ball', { as: 'title' }), LOOK.soft(14, 48, 'height, m'),
    LOOK.ink(256, 24, 'Extra ticks'), LOOK.soft(256, 40, 'against one on the'), LOOK.soft(256, 54, 'ground, by height, m'),
    ...air.ground, ...sum.ground,
    line(14, 246, 386, 246, INKS.soft, 0.8, { opacity: 0.4 }),
    LOOK.ink(14, 264, 'height gives'), LOOK.ink(14, 284, 'speed costs'), LOOK.ink(14, 304, 'left over'),
    g,
  );
  /** Ticks as a length: the same scale for all three bars. */
  const long = (ticks: number) => (ticks / best) * 48;
  const paint = () => {
    const path: Pt[] = Array.from({ length: 41 }, (_, i) => [(FLIGHT * i) / 40, (4 * h * i * (40 - i)) / 1600]);
    const parts: SVGElement[] = [air.curve(path, brick)];
    // Watch faces along the path, evenly in time: far apart where it flies fast.
    for (const i of [0, 5, 10, 15, 20, 25, 30, 35, 40]) {
      const [x, y] = [air.X(path[i][0]), air.Y(path[i][1])];
      const a = (i / 40) * Math.PI * 2;
      parts.push(svg('circle', { cx: x, cy: y, r: 7, fill: '#fbfdff', stroke: INKS.ink, 'stroke-width': 1.3 }), line(x, y, x + 4.6 * Math.sin(a), y - 4.6 * Math.cos(a), INKS.ink, 1.3));
    }
    const run: Pt[] = [];
    for (let m = low; m <= high + 1e-6; m += 0.1) run.push([m, Math.max(-0.5, arcGain(m) / best)]);
    if (guessed) parts.push(...(run.length > 1 ? [sum.curve(run, rose)] : []), sum.dot(h, Math.max(-0.5, arcGain(h) / best), brick, 5.5));
    if (guessed && Math.abs(h - top) < 0.25) parts.push(LOOK.ink(sum.X(top), sum.Y(1) - 11, 'the most', { anchor: 'middle', color: rose }));
    if (guessed) {
      const gain = ((2 / 3) * G * h * FLIGHT) / (C * C);
      const cost = gain - arcGain(h);
      const [x0, net] = [104, gain - cost];
      const block = (from: number, to: number, y: number, color: string) => svg('rect', { x: Math.min(from, to), y, width: Math.max(1, Math.abs(to - from)), height: 12, fill: color });
      parts.push(
        block(x0, x0 + long(gain), 254, blue), block(x0 + long(gain), x0 + long(net), 274, brick), block(x0, x0 + long(net), 294, COL.light),
        line(x0, 250, x0, 310, INKS.ink, 1.3), line(x0 + long(gain), 254, x0 + long(gain), 286, INKS.ink, 0.8), line(x0 + long(net), 274, x0 + long(net), 306, INKS.ink, 0.8),
      );
    } else parts.push(LOOK.soft(104, 264, 'higher up, time runs faster'), LOOK.soft(104, 284, 'moving faster, time runs slower'));
    redraw(g, ...parts);
    if (!guessed) return;
    const share = arcGain(h) / best;
    const found = Math.abs(h - top) < 0.25;
    f.readout.textContent = `Up ${sig(h, 2)} m: the watch collects ${share >= 0 ? `${Math.round(share * 100)}% of the most it can` : 'less than one left on the ground'}.${h < top - 0.25 ? ' Go higher: there is more to gain from the height.' : h > top + 0.25 ? ' Too high: to get up and down in time it must move so fast that speed costs more than height gives.' : ` That is the arc a real ball takes, ${sig(top, 2)} m up. The ball needs no instructions: this is what falling is.`}`;
    if (found && t.goal === 'best') t.done();
  };
  const s = slider('How high the path goes', 0, 12, 0.1, h, (v) => `${sig(v, 2)} m`, (v) => { h = v; [low, high] = [Math.min(low, v), Math.max(high, v)]; paint(); }, 'planet');
  f.controls.append(s.node);
  paint();
  guessFirst(t, f, {
    ask: 'A ball is thrown up and caught two seconds later. A watch riding on it runs faster the higher it goes, and slower the faster it moves. On which path does it tick the most? Guess first.',
    options: ['As high as it can go', 'About five metres up', 'Hardly leaving the ground'],
    answer: 1,
    sliders: [s],
    after: (guess) => {
      guessed = true;
      paint();
      f.readout.textContent = `${guess === 1 ? 'Right. ' : ''}Change the path’s height and watch the total. Find the path on which the watch ticks the most.`;
    },
  });
  return f.node;
});

// ---- GPS clocks (live) ----------------------------------------------------------------------

export const gpsFigure = figure(['gps'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 4, LOOK.dusk);
  const g = svg('g');
  let km = 0;
  let kms = 0;
  let guessed = false;
  const [ex, ey, er] = [78, 142, 11];
  /** Millionths of a second a day, along the bars. */
  const bx = (us: number) => 236 + us * 2.4;
  f.svg.append(
    sky(W, 262, 27, 8),
    LOOK.cream(14, 24, 'Gained or lost in a day', { as: 'title' }), LOOK.pale(14, 41, 'against a clock on the ground, in millionths of a second'),
    svg('path', { d: [-30, -20, -10, 10, 20, 30, 40, 50].map((u) => `M${bx(u)},66v130`).join(''), stroke: LINES.night, 'stroke-width': 0.8, opacity: 0.35 }),
    svg('path', { d: `M${bx(0)},60v142`, stroke: INKS.cream, 'stroke-width': 1.3 }),
    LOOK.pale(bx(0), 216, '0', { anchor: 'middle' }), LOOK.pale(bx(-30), 216, '−30', { anchor: 'middle' }), LOOK.pale(bx(50), 216, '+50', { anchor: 'middle' }),
    g,
  );
  const paint = () => {
    const up = heightGain(km);
    const down = speedLoss(kms);
    const net = up - down;
    // The Earth and the clock's height, to scale.
    const sr = er * (1 + km / 6371);
    const at: Pt = [ex + sr * 0.71, ey - sr * 0.71];
    const parts: SVGElement[] = [
      svg('circle', { cx: ex, cy: ey, r: sr, fill: 'none', stroke: INKS.pale, 'stroke-width': 1, 'stroke-dasharray': '3 3' }),
      orb(ex, ey, er, COL.earth, -50), LOOK.pale(ex, ey + 28, 'Earth', { anchor: 'middle', edge: LOOK.dusk[0] }),
      ...(kms > 0 ? [arrow(at[0], at[1], at[0] - 3 - 4.2 * kms, at[1] - 3 - 4.2 * kms, LOOK.lit(COL.bad), 1.6)] : []),
      starMark(at[0], at[1], 5, { night: true }),
    ];
    const bar = (y: number, us: number, color: string, text: string) => {
      parts.push(svg('rect', { x: Math.min(bx(0), bx(us)), y: y + 6, width: Math.abs(bx(us) - bx(0)), height: 14, fill: color }), LOOK.cream(bx(0) + 6, y, `${text}: ${us >= 0 ? '+' : '−'}${sig(Math.abs(us), 2)}`, { edge: LOOK.dusk[0] }));
    };
    bar(78, up, LOOK.lit(COL.good), 'from height');
    bar(122, -down, LOOK.lit(COL.bad), 'from speed');
    bar(166, net, GOLD, 'together');
    const off = (Math.abs(net) * 1e-6 * C) / 1000;
    if (guessed) parts.push(LOOK.cream(14, 247, `Position out by ${sig(off, 3)} km after a day, uncorrected`, { color: GOLD, edge: LOOK.dusk[1] }));
    redraw(g, ...parts);
    if (!guessed) return;
    const gps = Math.abs(km - 20200) < 1000 && Math.abs(kms - 3.87) < 0.3;
    f.readout.textContent = gps
      ? `That is a GPS satellite: ${sig(up, 2)} µs gained from height, ${sig(down, 2)} lost from speed, about ${Math.round(net)} µs a day ahead. Engineers set the satellites’ clocks slow before launch to cancel it.`
      : `Raise the clock and it runs faster; speed it up and it runs slower. A GPS satellite is 20,200 km up, moving at 3.9 km a second.`;
    if (gps && t.goal === 'gps') t.done();
  };
  const sh = slider('Height above the ground', 0, 36000, 100, km, (v) => `${Math.round(v).toLocaleString('en-US')} km`, (v) => { km = v; paint(); }, 'good');
  const sv = slider('Speed', 0, 8, 0.01, kms, (v) => `${sig(v, 2)} km/s`, (v) => { kms = v; paint(); }, 'bad');
  f.controls.append(sh.node, sv.node);
  paint();
  guessFirst(t, f, {
    ask: 'GPS works by timing signals from satellites. If nobody corrected their clocks for relativity, how far off would your position drift in a day? Guess first.',
    options: ['A few centimetres', 'About ten kilometres', 'Not at all'],
    answer: 1,
    sliders: [sh, sv],
    after: (guess) => {
      guessed = true;
      paint();
      f.readout.textContent = `${guess === 1 ? 'Right. ' : ''}Put a clock where a GPS satellite is, 20,200 km up, moving at 3.9 km a second, and see each effect.`;
    },
  });
  return f.node;
});

// ---- The 1919 eclipse (a still) -------------------------------------------------------------

export const eclipseStill = () => {
  const s = LOOK.still(W, 324, LOOK.dusk);
  const [cx, cy, r] = [200, 158, 36];
  s.svg.append(sky(W, 324, 2, 0), LOOK.cream(14, 24, 'Stars beside the eclipsed Sun, 29 May 1919', { as: 'title' }));
  // The corona, engraved as fine rays; then the Moon's black disc.
  for (const k of [2, 1.7, 1.42, 1.2]) s.svg.append(svg('circle', { cx, cy, r: r * k, fill: '#f3ead2', opacity: 0.09 }));
  s.svg.append(svg('path', {
    d: Array.from({ length: 90 }, (_, i) => {
      const [a, long] = [(i / 90) * Math.PI * 2, 1.25 + 0.3 * Math.abs(Math.sin(i * 2.4)) + 0.32 * Math.abs(Math.cos((i / 90) * Math.PI * 2)) ** 3];
      return `M${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}L${(cx + r * long * Math.cos(a)).toFixed(1)},${(cy + r * long * Math.sin(a)).toFixed(1)}`;
    }).join(''),
    stroke: '#f7efd9', 'stroke-width': 0.7, opacity: 0.55,
  }), svg('circle', { cx, cy, r, fill: '#04060f', stroke: '#f7efd9', 'stroke-width': 1.3 }));
  // Each star pushed outward from the Sun's center by the shift at its distance: less, the farther out.
  const stars: Pt[] = [[286, 116], [100, 96], [142, 216], [330, 210], [222, 72], [48, 176], [254, 248]];
  for (const [x, y] of stars) {
    const d = Math.hypot(x - cx, y - cy);
    const [ux, uy] = [(x - cx) / d, (y - cy) / d];
    // 1,000 times too big: the Sun is 948″ in radius, and a star at its edge moves 1.75″.
    const push = (1.85 * r * r) / d;
    s.svg.append(
      svg('circle', { cx: x, cy: y, r: 4, fill: 'none', stroke: INKS.pale, 'stroke-width': 1.3 }),
      arrow(x + ux * 5, y + uy * 5, x + ux * (push - 6), y + uy * (push - 6), GOLD, 1.8),
      starMark(x + ux * push, y + uy * push, 4.5, { night: true }),
    );
  }
  s.svg.append(
    svg('circle', { cx: 20, cy: 291, r: 4, fill: 'none', stroke: INKS.pale, 'stroke-width': 1.3 }), LOOK.cream(32, 295, 'where the star is at night'),
    starMark(224, 291, 4.5, { night: true }), LOOK.cream(236, 295, 'where it was seen'),
    LOOK.pale(14, 314, 'Shifts drawn about 1,000 times too big: all were under 2″.'),
  );
  return { node: s.node };
};

// ---- An Einstein ring (a still) -------------------------------------------------------------

export const ringStill = () => {
  const s = LOOK.still(W, 330, LOOK.dusk);
  const y = 104;
  const [far, lens, eye, gap]: [number, number, number, number] = [36, 200, 366, 34];
  const blue = '#a9c8ff';
  s.svg.append(sky(W, 330, 6, 22), LOOK.cream(14, 24, 'A galaxy as a lens, from the side', { as: 'title' }));
  for (const k of [-1, 1]) {
    s.svg.append(
      // Where the light seems to come from: straight back along the arriving ray.
      line(lens, y + k * gap, far, y + k * gap * 2, INKS.pale, 1.2, { 'stroke-dasharray': '4 4' }),
      glowLine(`M${far + 10},${y + k * 2}L${lens - 8},${y + k * (gap - 1)}Q${lens},${y + k * (gap + 1)} ${lens + 8},${y + k * (gap - 1)}L${eye - 12},${y + k * 2}`, GOLD, 1.8),
      svg('path', { d: `M284,${y + k * 17 - 4}l9,${4 - k * 1}l-9,${4 + k * 1}`, fill: 'none', stroke: GOLD, 'stroke-width': 1.8, 'stroke-linejoin': 'round' }),
    );
  }
  s.svg.append(
    galaxy(far, y, 13, blue, 0.5), galaxy(lens, y, 25, '#f0cf93', 0.55, -14), orb(eye, y, 7, COL.earth, -90),
    LOOK.cream(12, y + 27, 'far galaxy', { edge: LOOK.dusk[0] }), LOOK.cream(eye, y + 24, 'us', { anchor: 'middle' }),
    LOOK.cream(lens, y + 60, 'near galaxy', { anchor: 'middle' }), LOOK.pale(lens, y + 75, 'its mass bends the light', { anchor: 'middle' }),
    LOOK.pale(110, 46, 'dashed: where the light seems to come from'),
  );
  // What we see: the same far galaxy, all the way round the near one.
  const [cx, cy, R] = [92, 262, 44];
  s.svg.append(line(14, 198, 386, 198, LINES.night, 0.8, { opacity: 0.5 }));
  for (const [w, o] of [[20, 0.12], [13, 0.22], [7, 0.75], [2.4, 1]] as const) s.svg.append(svg('circle', { cx, cy, r: R, fill: 'none', stroke: w < 3 ? '#e8f1ff' : blue, 'stroke-width': w, opacity: o }));
  s.svg.append(
    svg('circle', { cx, cy, r: 18, fill: '#f0cf93', opacity: 0.25 }), svg('circle', { cx, cy, r: 11, fill: '#f0cf93', opacity: 0.5 }), svg('circle', { cx, cy, r: 6, fill: '#fff0d0' }),
    LOOK.cream(170, 226, 'What we see', { as: 'title' }),
    line(140, 247, 164, 247, blue, 1.3), LOOK.cream(170, 251, 'the far galaxy, as a ring'),
    line(100, 262, 164, 276, '#f0cf93', 1.3), LOOK.cream(170, 280, 'the near galaxy'),
    LOOK.pale(170, 304, 'Only when they line up exactly.'),
  );
  return { node: s.node };
};
