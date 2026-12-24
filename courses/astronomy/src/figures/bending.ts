// Lesson 14, The Sun bends starlight: the path on which a carried watch ticks
// the most is the path a thrown ball takes; how far out the distance to a GPS
// satellite comes when its clock is left uncorrected; and stills of the 1919 star shifts and an Einstein ring.

import { svg } from 'didactics/dom';
import { arrow, line, redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { glowLine, type Pt } from '../../../../models/diagram-art/src/lines';
import { galaxy, sky } from './atlas';
import { big, COL, figure, guessFirst, player, sig, slider, toggles } from './kit';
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

/** A GPS satellite: km above the ground, and km a second. */
const GPS = { km: 20200, kms: 3.87 };
/** How far out the measured distance to a satellite is, meters, `hours` after its clock was last set right, if these effects are left in: too short (a fast clock, from height) positive. */
export const drift = (hours: number, left: { height: boolean; speed: boolean }) =>
  (((left.height ? heightGain(GPS.km) : 0) - (left.speed ? speedLoss(GPS.kms) : 0)) * 1e-6 * C * hours) / 24;

// What it is for: feeling how much a few millionths of a second matter when
// light is the ruler, and that height and speed push the clocks opposite ways,
// height much the harder. The reader switches a correction off and watches the
// measured distance to a satellite end in the wrong part of town. It shows a
// distance, not a position: an error all satellites share, a phone solves out
// along with the time, so the place it gives would not drift like this.
export const gpsFigure = figure(['gps'], (ctx, t) => {
  const H = 308;
  const f = LOOK.frame(W, H, 5);
  const [town, g] = [svg('g', { 'clip-path': 'url(#gps-town)' }), svg('g')];
  /** The map: its top and foot, and where you really are on it. The satellite is off to the upper right. */
  const [y0, y1, cx, cy] = [36, 208, 192, 134];
  const bx = (us: number) => 170 + us * 3.2;
  const [green, red, rose] = [LOOK.deep(COL.good), LOOK.deep(COL.bad), LOOK.deep(COL.model)];
  f.svg.append(
    svg('clipPath', { id: 'gps-town' }, svg('rect', { x: 0, y: y0, width: W, height: y1 - y0 })), town,
    LOOK.ink(14, 232, 'The satellites’ clocks, in millionths of a second a day'),
    LOOK.ink(14, 254, 'height'), LOOK.ink(14, 274, 'speed'), LOOK.ink(14, 294, 'left in'), g,
  );
  let hours = 1 / 60;
  let fixed = { height: true, speed: true };
  /** Which effects the reader has seen by themselves, after most of a day. */
  const alone = new Set<string>();
  const when = (h: number) => {
    const min = h * 60;
    const one = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;
    return min < 59.5 ? one(Math.round(min), 'minute') : one(Math.round(h), 'hour');
  };
  const far = (m: number) => (m >= 995 ? `${sig(m / 1000, 2)} km` : `${big(Number(m.toPrecision(2)))} m`);
  const paint = () => {
    const left = { height: !fixed.height, speed: !fixed.speed };
    const off = drift(hours, left);
    const size = Math.abs(off);
    const way = off > 0 ? 'short' : 'long';
    // The map draws back as time goes by, by the most the distance could be out, so the two effects can be compared.
    const view = Math.max(130, 2.75 * drift(hours, { height: true, speed: false }));
    const u = W / view;
    const parts: SVGElement[] = [svg('rect', { x: 0, y: y0, width: W, height: y1 - y0, fill: '#dfe5da' })];
    const roads: SVGElement[] = [];
    // Streets every 100 m, main roads every kilometer, highways every ten: each fades as it gets too small to see.
    for (const [gap, wide, least] of [[100, 7, 1], [1000, 9, 2.2], [10000, 11, 3.4]] as const) {
      const shown = Math.max(0, Math.min(1, (gap * u - 7) / 16));
      if (!shown) continue;
      const d: string[] = [];
      const n = Math.ceil(300 / (gap * u)) + 1;
      for (let k = -n; k <= n; k++) d.push(`M${(k * gap * u).toFixed(1)},-320V320`, `M-320,${((k + 0.37) * gap * u).toFixed(1)}H320`);
      const w = Math.max(least, wide * u);
      roads.push(svg('path', { d: d.join(''), stroke: '#93a0a8', 'stroke-width': w + 1.6, opacity: shown }), svg('path', { d: d.join(''), stroke: gap === 10000 ? '#f3d58a' : '#ffffff', 'stroke-width': w, opacity: shown }));
    }
    parts.push(svg('g', { transform: `translate(${cx},${cy}) rotate(12)` }, ...roads));
    // Where the measured distance ends: short of you with a fast clock, beyond you with a slow one.
    parts.push(line(cx, cy, 392, cy - 200 * 0.364, INKS.soft, 1.2, { 'stroke-dasharray': '2 4' }), arrow(362, cy - 170 * 0.364, 392, cy - 200 * 0.364, INKS.soft, 1.6), LOOK.soft(388, 54, 'to a satellite', { anchor: 'end', edge: '#ffffff' }));
    const [dx, dy] = [off * u * 0.94, -off * u * 0.342];
    if (size * u > 3) parts.push(line(cx, cy, cx + dx, cy + dy, rose, 1.8, { 'stroke-dasharray': '5 4' }));
    parts.push(
      svg('circle', { cx: cx + dx, cy: cy + dy, r: 15, fill: rose, opacity: 0.2 }), svg('circle', { cx: cx + dx, cy: cy + dy, r: 7, fill: rose, stroke: '#ffffff', 'stroke-width': 2 }),
      svg('circle', { cx, cy, r: 9.5, fill: 'none', stroke: INKS.ink, 'stroke-width': 2.4 }),
      LOOK.ink(cx + (off >= 0 ? -15 : 15), cy + 22, 'you', { anchor: off >= 0 ? 'end' : 'start', edge: '#ffffff' }),
    );
    if (size * u > 20) parts.push(LOOK.ink(cx + dx + (off > 0 ? 6 : -10), cy + dy + (off > 0 ? 27 : 28), 'measured to here', { anchor: off > 0 ? 'middle' : 'end', color: rose, edge: '#ffffff' }));
    const ruler = [20, 50, 100, 200, 500, 1000, 2000, 5000].filter((m) => m * u < 100).pop() ?? 20;
    parts.push(svg('rect', { x: 0, y: y1 - 28, width: ruler * u + 30, height: 28, fill: '#f8fafc', opacity: 0.85 }), svg('path', { d: `M14,${y1 - 13}v5h${(ruler * u).toFixed(1)}v-5`, fill: 'none', stroke: INKS.ink, 'stroke-width': 1.6 }), LOOK.ink(14, y1 - 15, far(ruler)));
    redraw(town, ...parts);

    const [up, down] = [heightGain(GPS.km), speedLoss(GPS.kms)];
    const net = (left.height ? up : 0) - (left.speed ? down : 0);
    const row = (y: number, us: number, color: string, on: boolean, words: string) => [
      svg('rect', { x: Math.min(bx(0), bx(us)), y, width: Math.max(0.01, Math.abs(bx(us) - bx(0))), height: 12, fill: on ? color : 'none', stroke: color, 'stroke-width': 1.3, ...(on ? {} : { 'stroke-dasharray': '3 3' }) }),
      LOOK.ink(Math.max(bx(0), bx(us)) + 7, y + 10, words, { color }),
    ];
    redraw(g,
      LOOK.ink(14, 24, size < 0.5 ? 'The distance ends at you' : `The distance is ${far(size)} too ${way}`, { as: 'title', ...(size < 0.5 ? {} : { color: rose }) }),
      LOOK.soft(386, 24, `after ${when(hours)}`, { anchor: 'end' }),
      ...row(244, up, green, left.height, left.height ? `+${Math.trunc(up)}, fast` : 'corrected'), ...row(264, -down, red, left.speed, left.speed ? `−${Math.trunc(down)}, slow` : 'corrected'),
      ...row(284, net, INKS.ink, true, Math.abs(net) < 0.5 ? '0' : `${net > 0 ? '+' : '−'}${Math.trunc(Math.abs(net))}`),
      line(bx(0), 240, bx(0), 300, INKS.ink, 1.3),
    );
    const day = hours > 20;
    if (day && left.height !== left.speed) alone.add(left.height ? 'height' : 'speed');
    const place = size < 5 ? 'still on your road' : size < 60 ? 'just off your road' : size < 900 ? `${size < 150 ? 'a street' : `${Math.round(size / 100)} streets`} away` : size < 4000 ? 'in another part of town' : 'in another town';
    f.readout.textContent = alone.size === 2 && left.height !== left.speed
      ? `Height matters more. In a day it puts the distance out by ${far(drift(24, { height: true, speed: false }))}, and speed by only ${far(-drift(24, { height: false, speed: true }))}, the other way. Engineers set the clocks slow before launch by the difference, about ${Math.trunc(up - down)} millionths of a second a day.`
      : size < 0.5
        ? 'With both effects corrected, the satellites’ clocks keep time with yours, and the distance comes out right all day. Now switch a correction off.'
        : `${left.height && left.speed ? 'Neither effect is' : left.height ? 'The height is not' : 'The speed is not'} corrected. After ${when(hours)} the clocks are ${size / C * 1e6 < 0.95 ? 'less than a millionth of a second' : `${sig((size / C) * 1e6, 2)} millionths of a second`} ${off > 0 ? 'fast' : 'slow'}. Light goes ${far(size)} in that time, so the distance comes out too ${way} and ends ${place}.`;
    if (alone.size === 2 && t.goal === 'gps') t.done();
  };
  const chips = toggles(['Correct for height', 'Correct for speed'], [true, true], ([height, speed]) => { fixed = { height, speed }; paint(); });
  const s = slider('Time without a reset', { min: 1 / 60, max: 24, scale: 'log', value: hours, show: when, onInput: (v) => { hours = v; paint(); }, color: 'model' });
  f.controls.append(chips.node, player(s, ctx, { seconds: 7 }).node, s.node);
  paint();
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
