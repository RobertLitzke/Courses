// The Deep Earth branch: Schiehallion's plumb line and a two-layer Earth (D1),
// Mohorovičić's crossover (D3), and how hot rock stops a drill (D6). The quake
// found from three stations (D2) is in epicentre.ts, and the waves traced
// through a core (D4, D5) are in core.ts.

import { svg } from 'didactics/dom';
import { line, polyline, redraw, type P } from 'didactics/draw';
import { oneOf } from 'didactics/rng';
import { axes } from '../../../../models/diagram-art/src/axes';
import { blend } from '../../../../models/diagram-art/src/tone';
import { COL, figure, guessFirst, slider, startRng } from './kit';
import { bed, INK, LOOK } from './look';
import { along, arrow, keyBox, tuck } from './pieces';
import { R_EARTH } from './rays';

const W = 400;
const deg = (d: number) => (d * Math.PI) / 180;
const RED = LOOK.deep(COL.heat);
const BLUE = LOOK.deep(COL.pressure);
const GREEN = LOOK.deep(COL.good);
/** Your reading on a scale: a pointer standing on it. */
const pointer = (x: number, y: number) => svg('path', { d: `M${x.toFixed(1)},${y} l-7,-12 h14Z`, fill: RED, stroke: '#fffaf0', 'stroke-width': 1.2 });

// ---- D1: Schiehallion ---------------------------------------------------------------

/** Maskelyne's measured deflection, both stations together, seconds of arc. */
const MEASURED_ARC = 11.6;
/** Hutton's density for the mountain, and the Earth density his sums gave from the measurement. */
const HILL = 2.5;
const HUTTON = 4.5;
/** The deflection (both sides) the mountain would give if the Earth's mean density were rho. */
export const deflection = (rho: number) => (MEASURED_ARC * HUTTON) / rho;

// What it is for: working out the Earth's density from how far a hill of known
// density pulls a plumb line aside. The hill's arrow never changes; the Earth's
// grows with its density, and the scale sets the lean beside Maskelyne's.
export const plumbFigure = figure(['match'], (_ctx, t) => {
  const H = 296;
  const f = LOOK.frame(W, H, 4);
  f.svg.setAttribute('aria-label', 'The mountain Schiehallion with a plumb line on each side of it, both leaning toward the hill. An arrow down from each bob shows the pull of the Earth, a short one sideways the pull of the hill. Below, a scale compares the lean with the 11.6 seconds of arc that Maskelyne measured.');
  const g = svg('g');
  f.svg.append(g);
  let rho = HILL;
  const FOOT = 206;
  const hill = (x: number) => FOOT - 2 - 142 * Math.exp(-(((x - 200) / 46) ** 2)) - 10 * Math.exp(-(((x - 236) / 22) ** 2));
  const paint = () => {
    const arc = deflection(rho);
    // Drawn about 4,000 times larger than life, so the lean shows.
    const lean = deg((arc / 2 / 3600) * 4000);
    const bob = (x: number, side: 1 | -1): SVGElement[] => {
      const top = 54;
      const len = 80;
      const bx = x + side * Math.sin(lean) * len;
      const by = top + Math.cos(lean) * len;
      return [
        line(x, top, x, top + len + 8, INK, 1.2, { 'stroke-dasharray': '4 3' }),
        line(x, top, bx, by, INK, 2),
        arrow(bx, by, bx, by + 7.4 * rho + 6, BLUE, 3), arrow(bx, by, bx + side * 25, by, RED, 3),
        svg('circle', { cx: bx, cy: by, r: 6.5, fill: INK, stroke: '#fffaf0', 'stroke-width': 1.4 }),
        line(x - 13, top, x + 13, top, INK, 2.4),
      ];
    };
    const X = (v: number) => 30 + (v / 26) * 340;
    const axis = 272;
    redraw(g,
      bed([[0, FOOT - 1], [W, FOOT - 1]], [[0, 222], [W, 222]], '#a89a83', 5, 0.7),
      bed(along(hill, 60, 340, 4), [[60, FOOT], [340, FOOT]], '#b7a68a', 3),
      LOOK.ink(200, 146, 'Schiehallion', { as: 'title', anchor: 'middle' }), LOOK.ink(200, 163, `${HILL} g/cm³`, { anchor: 'middle' }),
      ...bob(64, 1), ...bob(336, -1),
      LOOK.ink(12, 40, 'south station'), LOOK.ink(W - 12, 40, 'north station', { anchor: 'end' }),
      LOOK.ink(12, 20, 'Lean drawn 4,000 times too large', { color: LOOK.color.soft }),
      LOOK.ink(50, 164, 'Earth', { anchor: 'end', color: BLUE }), LOOK.ink(W - 50, 164, 'Earth', { color: BLUE }),
      LOOK.ink(98, 124, 'hill', { color: RED }), LOOK.ink(W - 98, 124, 'hill', { anchor: 'end', color: RED }),
      svg('rect', { y: 222, width: W, height: H - 222, fill: LOOK.paper[1] }), line(0, 222, W, 222, INK, 1.2),
      line(X(0), axis, X(26), axis, INK, 1.3),
      ...[0, 5, 10, 15, 20, 25].flatMap((v) => [line(X(v), axis, X(v), axis + 5, INK, 1.2), LOOK.soft(X(v), axis + 18, v === 25 ? '25″' : `${v}`, { anchor: 'middle' })]),
      line(X(MEASURED_ARC), axis - 30, X(MEASURED_ARC), axis + 5, GREEN, 2.4),
      LOOK.ink(X(MEASURED_ARC) - 7, axis - 24, `measured ${MEASURED_ARC}″`, { anchor: 'end', color: GREEN }),
      pointer(X(Math.min(26, arc)), axis - 1),
      LOOK.ink(X(arc) + (arc > 11.2 ? 11 : -11), axis - 5, `yours ${arc.toFixed(1)}″`, { color: RED, anchor: arc > 11.2 ? 'start' : 'end' }),
    );
    const near = Math.abs(arc - MEASURED_ARC) < 0.5;
    f.readout.textContent = `With the whole Earth at ${rho.toFixed(1)} g/cm³, the mountain pulls the two plumb lines apart by ${arc.toFixed(1)} seconds of arc. Maskelyne measured ${MEASURED_ARC}. ${
      near ? `A match: the Earth is about ${(rho / HILL).toFixed(1)} times as dense as the mountain, so about ${rho.toFixed(1)} g/cm³.`
      : arc > MEASURED_ARC ? 'Too much lean: the Earth must pull harder than this, so it must be denser.' : 'Too little lean: the Earth pulls too hard here, so it must be less dense than this.'}`;
    if (near && t.goal === 'match') t.done();
  };
  const s = slider('Earth’s average density', 2, 8, 0.1, rho, (v) => `${v.toFixed(1)} g/cm³`, (v) => { rho = v; paint(); }, 'pressure');
  f.controls.append(s.node);
  paint();
  return f.node;
});

// ---- D1: a two-layer Earth -----------------------------------------------------------

const MEAN = 5.51;
/** The Earth's moment of inertia as a fraction of M·R², from the wobble of its axis. */
const MOI = 0.3307;
/** Mantle density with a core of radius fraction x and density rc, so the whole Earth averages MEAN. */
export const mantleDensity = (x: number, rc: number) => (MEAN - rc * x ** 3) / (1 - x ** 3);
/** I / (M R²) for that two-layer Earth. */
export const inertia = (x: number, rc: number) => (0.4 * (mantleDensity(x, rc) * (1 - x ** 5) + rc * x ** 5)) / MEAN;

// What it is for: working out that two measured numbers together call for a
// dense core. So there are two scales, each with the stretch that is allowed,
// and a core is right only when both pointers are in theirs.
export const layersFigure = figure(['core'], (_ctx, t) => {
  const f = LOOK.frame(W, 230, 4);
  f.svg.setAttribute('aria-label', 'Left, the Earth cut through, with a core and a mantle whose shade darkens with density. Right, two scales: how dense the mantle has to be, with the stretch real mantle rock can have, and how the mass is spread, with the value measured from the wobble of the Earth’s axis.');
  const g = svg('g');
  f.svg.append(g);
  let x = 0.2;
  let rc = 5.5;
  let isOpen: () => boolean = () => false;
  const paint = () => {
    const rm = mantleDensity(x, rc);
    const i = inertia(x, rc);
    const ok = rm >= 3.3 && Math.abs(i - MOI) <= 0.016;
    const [cx, cy, R] = [102, 122, 90];
    const shade = (rho: number) => blend('#f0d9ba', '#6e2a1c', Math.max(0, Math.min(1, (rho - 2) / 12)));
    const scale = (y: number, title: string, from: number, to: number, marks: number[], ok: [number, number], okSays: string, v: number, says: string) => {
      const X = (u: number) => 216 + ((Math.max(from, Math.min(to, u)) - from) / (to - from)) * 168;
      const good = v >= ok[0] && v <= ok[1];
      return [
        LOOK.ink(212, y - 50, title),
        svg('rect', { x: X(ok[0]), y: y - 13, width: Math.max(4, X(ok[1]) - X(ok[0])), height: 13, fill: COL.good, opacity: 0.4 }),
        line(X(from), y, X(to), y, INK, 1.3),
        ...marks.flatMap((m) => [line(X(m), y, X(m), y + 5, INK, 1.2), LOOK.soft(X(m), y + 18, `${m}`, { anchor: 'middle' })]),
        LOOK.soft(212, y - 35, okSays, { color: GREEN }),
        pointer(X(v), y - 1),
        LOOK.ink(Math.max(224, Math.min(376, X(v))), y - 17, `${good ? '✓ ' : ''}${says}`, { anchor: 'middle', color: good ? GREEN : RED }),
      ];
    };
    const [m, c] = [shade(rm), shade(rc)];
    redraw(g,
      LOOK.ink(12, 24, `Whole Earth: ${MEAN} g/cm³`, { as: 'title' }),
      svg('circle', { cx, cy, r: R, fill: m, stroke: INK, 'stroke-width': 1.6 }),
      svg('circle', { cx, cy, r: R * x, fill: c, stroke: INK, 'stroke-width': 1.2 }),
      LOOK.ink(cx, x > 0.68 ? cy - R - 0 + 12 : cy - R + 22, `mantle ${rm.toFixed(1)}`, { anchor: 'middle', edge: x > 0.68 ? '#fff4e0' : m, color: rm > 7 ? '#ffffff' : INK }),
      LOOK.ink(cx, cy + 4, `core ${rc.toFixed(1)}`, { anchor: 'middle', color: rc > 7 ? '#ffffff' : INK, edge: c }),
      ...scale(86, 'mantle density, g/cm³', 0, 6, [0, 2, 4, 6], [3.3, 6], 'mantle rock: 3.3 or more', rm, rm.toFixed(1)),
      // Where the mass sits is the question, so this scale waits for the guess.
      ...(isOpen() ? [...scale(186, 'how the mass is spread', 0, 0.45, [0, 0.1, 0.2, 0.3, 0.4], [MOI - 0.016, MOI + 0.016], `measured: ${MOI.toFixed(3)}`, i, i.toFixed(3)),
      LOOK.soft(212, 219, 'all in the middle'), LOOK.soft(388, 219, 'even ball', { anchor: 'end' })] : []),
    );
    f.readout.textContent = ok
      ? `This fits both: a core ${Math.round(x * R_EARTH)} km in radius at ${rc.toFixed(1)} g/cm³, under a mantle of ${rm.toFixed(1)}. The real core is 3,480 km in radius and averages about 11.`
      : x < 0.3 ? 'A small core barely changes anything. To raise the average to 5.5 the mantle itself must be far denser than any rock at the surface.'
      : `Mantle at ${rm.toFixed(1)} g/cm³; mass spread ${i.toFixed(3)} against the measured ${MOI}. ${i > MOI ? 'Too much mass far from the centre: make the core denser or larger.' : 'Too much mass at the centre.'}`;
    if (ok && t.goal === 'core') t.done();
  };
  const sx = slider('Core radius', 0.05, 0.9, 0.01, x, (v) => `${Math.round(v * R_EARTH).toLocaleString('en-US')} km`, (v) => { x = v; paint(); }, 'heat');
  const sr = slider('Core density', 5.5, 16, 0.1, rc, (v) => `${v.toFixed(1)} g/cm³`, (v) => { rc = v; paint(); }, 'old');
  f.controls.append(sx.node, sr.node);
  paint();
  isOpen = guessFirst(t, f, {
    ask: 'Rock at the surface averages about 2.7 g/cm³, but the whole Earth averages 5.5. Where is the extra mass? Guess first.',
    options: ['Spread evenly: all the rock is denser', 'Packed at the centre', 'In a dense layer near the surface'],
    answer: 1, reveal: 'done',
    sliders: [sx, sr],
    after: (guess) => {
      paint();
      f.readout.textContent = `You guessed ${['spread evenly', 'packed at the centre', 'near the surface'][guess]}. The wobble of the Earth’s axis measures how the mass is spread. Find a core that fits both numbers.`;
    },
  });
  return f.node;
});

// ---- D3: Mohorovičić's crossover --------------------------------------------------------

/** Mohorovičić's speeds, km/s: in the crust and below the boundary. */
const V1 = 5.6;
const V2 = 7.8;
/** His depth for the boundary, km. */
const H_1909 = 54;
const IC = Math.asin(V1 / V2);
export const direct = (x: number) => x / V1;
export const head = (x: number, h: number) => x / V2 + (2 * h * Math.cos(IC)) / V1;
export const crossover = (h: number) => 2 * h * Math.sqrt((V2 + V1) / (V2 - V1));
/** Arrivals made from his model, with a little scatter, as the "records". */
const RECORDS = [60, 110, 160, 210, 260, 320, 390, 460, 540, 620].flatMap((x, k) => {
  const jit = ((k * 37) % 7) / 7 - 0.5;
  const out: { x: number; t: number; deep: boolean }[] = [{ x, t: direct(x) + jit, deep: false }];
  if (x > 2 * H_1909 * Math.tan(IC) + 40) out.push({ x, t: head(x, H_1909) - jit, deep: true });
  return out;
});

// What it is for: working out how deep a boundary is from the distance at which
// waves that take the fast road below it overtake the ones that go straight.
export const mohoFigure = figure(['fit'], (_ctx, t) => {
  const H = 296;
  const f = LOOK.frame(W, H, 4);
  f.svg.setAttribute('aria-label', 'Top, a section through the crust and the mantle with two routes from a quake to a station 520 km away: straight through the crust, and down to the boundary, along it and back up. Below, arrival times against distance for both routes, with circles for the records. Where the two lines cross, the deep waves overtake.');
  const g = svg('g');
  let h = 25;
  const chart = axes(LOOK, { x: 44, y: 142, w: 344, h: 116, across: { from: 0, to: 700, marks: [0, 200, 400, 600], name: 'km from the quake' }, up: { from: 0, to: 130, marks: [0, 50, 100], name: 'arrival time, seconds' } });
  tuck(chart.ground, 388, 'km from the quake');
  f.svg.append(...chart.ground, g);
  const xs = chart.X;
  const ORANGE = LOOK.deep(COL.young);
  const zs = (km: number) => 42 + km * 0.7; // depth, exaggerated about 1.4 times
  const paint = () => {
    const xc = crossover(h);
    const station = 520;
    const down = h * Math.tan(IC);
    const route = (pts: P[], color: string) => [polyline(pts, '#fffaf0', 5), polyline(pts, color, 2.4)];
    const parts: SVGElement[] = [
      bed([[0, zs(0)], [W, zs(0)]], [[0, zs(h)], [W, zs(h)]], COL.landCrust, 4),
      bed([[0, zs(h)], [W, zs(h)]], [[0, 107], [W, 107]], COL.mantle, 7),
      line(0, zs(h), W, zs(h), INK, 1.6), line(0, 107, W, 107, INK, 0.8),
      ...keyBox(12, 18, `crust, ${V1} km/s`, COL.landCrust), ...keyBox(138, 18, `mantle, ${V2} km/s`, COL.mantle),
      ...route([[xs(0), zs(0)], [xs(down), zs(h)], [xs(station - down), zs(h)], [xs(station), zs(0)]], BLUE),
      ...route([[xs(0), zs(0)], [xs(station), zs(0)]], ORANGE),
      svg('circle', { cx: xs(0), cy: zs(0), r: 6, fill: RED, stroke: '#fffaf0', 'stroke-width': 1.4 }), LOOK.ink(xs(0) - 6, zs(0) - 9, 'quake', { color: RED }),
      svg('path', { d: `M${xs(station)},${zs(0) - 11}l-8,12h16Z`, fill: INK, stroke: '#fffaf0', 'stroke-width': 1.2 }), LOOK.ink(xs(station) + 12, zs(0) - 5, 'station'),
      LOOK.ink(W - 12, zs(h) + (h > 58 ? -7 : 16), `${h} km down`, { anchor: 'end', edge: h > 58 ? COL.landCrust : COL.mantle }),
      chart.curve([[0, 0], [700, direct(700)]], ORANGE), chart.curve([[2 * down, head(2 * down, h)], [700, head(700, h)]], BLUE),
      ...RECORDS.map((r) => svg('circle', { cx: xs(r.x), cy: chart.Y(r.t), r: 4, fill: '#fffaf0', stroke: INK, 'stroke-width': 1.5 })),
      LOOK.ink(xs(560), chart.Y(119), 'straight', { anchor: 'end', color: ORANGE }), LOOK.ink(xs(610), chart.Y(56), 'by the deep road', { anchor: 'middle', color: BLUE }),
    ];
    if (xc < 700) parts.push(
      line(xs(xc), chart.Y(0), xs(xc), chart.Y(direct(xc)), RED, 2, { 'stroke-dasharray': '4 3' }), svg('circle', { cx: xs(xc), cy: chart.Y(direct(xc)), r: 7, fill: 'none', stroke: RED, 'stroke-width': 2.2 }),
      LOOK.ink(xs(xc) + 7, chart.Y(5), `deep waves win: ${Math.round(xc)} km on`, { color: RED }));
    redraw(g, ...parts);
    const fits = Math.abs(h - H_1909) <= 4;
    f.readout.textContent = `Crust ${h} km thick. Waves that dive to the boundary and run along it in the faster rock overtake the direct waves ${Math.round(xc)} km from the quake. ${fits ? `That matches the records (circles): Mohorovičić’s answer was ${H_1909} km.` : xc < crossover(H_1909) ? 'In the records the deep waves overtake later than that: the boundary must be deeper.' : 'In the records the deep waves overtake sooner: the boundary must be shallower.'}`;
    if (fits && t.goal === 'fit') t.done();
  };
  const sh = slider('Crust thickness', 10, 70, 1, h, (v) => `${v} km`, (v) => { h = v; paint(); }, 'old');
  f.controls.append(sh.node);
  paint();
  guessFirst(t, f, {
    ask: 'Deep waves take a detour down to faster rock and back. If the crust were thicker, where would they start to arrive first? Guess first.',
    options: ['Nearer the quake', 'Farther from the quake', 'At the same distance'],
    answer: 1, reveal: 'done',
    sliders: [sh],
    after: (guess) => {
      paint();
      f.readout.textContent = `You guessed ${['nearer', 'farther', 'the same distance'][guess]}. Change the crust and watch the crossover.`;
    },
  });
  return f.node;
});

// ---- D6: how hot rock stops a drill ---------------------------------------------------------

const HOLES = [
  { name: 'Kola, 1989', depth: 12.26, temp: 180 },
  { name: 'KTB, 1994', depth: 9.1, temp: 265 },
];
/** Temperature at depth z km for a surface at 10 °C. */
export const tempAt = (z: number, grad: number) => 10 + z * grad;
/** How deep the drill can go before the rock is hotter than it can stand. */
export const reach = (grad: number, limit: number) => (limit - 10) / grad;

// What it is for: working out that a hole ends where the rock's warming line
// meets the most heat the drill can stand. Hole and chart share one scale of depth.
export const drillFigure = figure(['ktb'], (_ctx, t) => {
  const H = 262;
  const f = LOOK.frame(W, H, 3);
  f.svg.setAttribute('aria-label', 'Left, a drill hole going down through rock that gets redder as it warms. Right, on the same scale of depth, the temperature of the rock as a sloping line and the most the drill can stand as a dashed upright line. The hole stops where they cross.');
  const g = svg('g');
  let grad = 15;
  let limit = 200;
  let isOpen: () => boolean = () => false;
  const chart = axes(LOOK, { x: 142, y: 44, w: 236, h: 178, across: { from: 0, to: 400, marks: [0, 100, 200, 300, [400, '400']], name: 'temperature of the rock, °C' }, up: { from: 16, to: 0, marks: [0, 4, 8, 12, 16], name: 'km down' } });
  tuck(chart.ground, 100, 'km down', 'start');
  f.svg.append(...chart.ground, g);
  const [tx, zy] = [chart.X, chart.Y];
  const PURPLE = LOOK.deep(COL.old);
  const paint = () => {
    const z = Math.min(16, reach(grad, limit));
    const holes = isOpen() ? HOLES : HOLES.slice(0, 1);
    const rock: SVGElement[] = [];
    for (let k = 0; k < 16; k++) {
      const heat = Math.min(1, tempAt(k + 0.5, grad) / 420);
      rock.push(bed([[12, zy(k)], [104, zy(k)]], [[12, zy(k + 1)], [104, zy(k + 1)]], blend('#cbbfa8', '#c8412a', heat), k + 2, 0.45));
    }
    redraw(g,
      LOOK.ink(12, 24, 'The hole', { as: 'title' }), ...rock,
      line(12, zy(0), 104, zy(0), INK, 1.6),
      svg('path', { d: `M52,${zy(0)}V${zy(z)}M64,${zy(0)}V${zy(z)}`, stroke: '#fff4dc', 'stroke-width': 1.4 }), svg('rect', { x: 53, y: zy(0) - 8, width: 10, height: zy(z) - zy(0) + 8, fill: INK }),
      svg('path', { d: `M50,${zy(z) - 5}h16l-8,11Z`, fill: '#fff4dc', stroke: INK, 'stroke-width': 1.6 }),
      z < 16 ? line(66, zy(z), tx(limit), zy(z), INK, 1.2, { 'stroke-dasharray': '2 3' }) : null,
      line(tx(limit), zy(0) - 2, tx(limit), zy(16), INK, 2, { 'stroke-dasharray': '6 4' }),
      LOOK.ink(tx(limit), zy(0) - 8, `drill’s limit ${limit}°`, { anchor: 'middle' }),
      line(tx(10), zy(0), tx(100), zy(12), LOOK.color.soft, 1.4, { 'stroke-dasharray': '2 4' }),
      LOOK.soft(tx(10) - 2, zy(15.6), 'Kola, as predicted', { edge: '#f8f1e3' }),
      chart.curve([[10, 0], tempAt(16, grad) <= 400 ? [tempAt(16, grad), 16] : [400, 390 / grad]], RED, 2.8),
      LOOK.ink(tx(Math.min(330, tempAt(2.6, grad))) + 12, zy(2.6), 'the rock', { color: RED }),
      ...holes.flatMap((o) => [chart.dot(o.temp, o.depth, COL.old, 6), LOOK.ink(tx(o.temp) + (o.depth > 10 ? -9 : 11), zy(o.depth) + (o.depth > 10 ? 17 : 4), o.name, { color: PURPLE, anchor: o.depth > 10 ? 'end' : 'start', edge: '#f8f1e3' })]),
      z < 16 ? svg('circle', { cx: tx(limit), cy: zy(z), r: 9, fill: 'none', stroke: INK, 'stroke-width': 2.2 }) : null,
      svg('rect', { x: 14, y: Math.min(zy(16) - 24, zy(z) + 10), width: 88, height: 20, rx: 4, fill: '#fff8ea', opacity: 0.92 }), LOOK.ink(58, Math.min(zy(16) - 10, zy(z) + 24), z < 16 ? `stops: ${z.toFixed(1)} km` : 'past 16 km', { anchor: 'middle' }),
    );
    const ktb = grad >= 25 && grad <= 31 && Math.abs(z - 9.1) <= 0.5;
    f.readout.textContent = `Rock warming ${grad} °C per km reaches ${limit} °C at ${z.toFixed(1)} km. ${ktb ? 'That is about where KTB in Germany stopped, at 9.1 km and 265 °C.' : grad <= 16 ? 'Cold old crust like Kola’s lets a hole go deep before the heat wins.' : 'In hotter crust the limit comes sooner.'}`;
    if (ktb && t.goal === 'ktb') t.done();
  };
  const sg = slider('Warming with depth', 8, 40, 1, grad, (v) => `${v} °C per km`, (v) => { grad = v; paint(); }, 'heat');
  const sl = slider('Hottest the drill can stand', 120, 320, 5, limit, (v) => `${v} °C`, (v) => { limit = v; paint(); }, 'bad');
  f.controls.append(sg.node, sl.node);
  paint();
  // A flash card: the same drill as Kola's (its rock was 180 °C at the bottom), in rock of its own.
  const cardGrad = t.card ? oneOf(startRng(t), [8, 10, 11, 20, 24, 28, 35]) : 0;
  if (t.card) isOpen = guessFirst(t, f, {
    ask: `Kola’s drill stopped at 12.3 km, where the rock was 180 °C, warming about 14 °C per kilometre. The same drill goes down through rock that warms ${cardGrad} °C per kilometre. Does it get deeper or shallower than Kola? Guess first.`,
    options: ['Deeper', 'Shallower', 'About the same'],
    answer: cardGrad < 14 ? 0 : 1,
    sliders: [sg, sl],
    after: () => {
      grad = cardGrad;
      sg.set(grad);
      limit = 180;
      sl.set(limit);
      paint();
    },
  });
  else isOpen = guessFirst(t, f, {
    ask: 'Germany’s KTB hole went through rock that warms about 28 °C per kilometre, nearly twice Kola’s rate. Did it get deeper or shallower than Kola? Guess first.',
    options: ['Deeper', 'Shallower', 'About the same'],
    answer: 1, reveal: 'done',
    sliders: [sg, sl],
    after: (guess) => {
      paint();
      f.readout.textContent = `You guessed ${['deeper', 'shallower', 'about the same'][guess]}. Set the warming to 28 °C per km and the drill’s limit to 265 °C.`;
    },
  });
  return f.node;
}, {
  card: {
    front: 'A drill can stand only so much heat. Given how fast the rock warms with depth, will a hole go deeper or shallower than Kola’s 12.3 km? Guess, then set it.',
    back: 'The faster the rock warms with depth, the sooner it reaches what the drill can stand: hot young crust stops a hole early, cold old crust like Kola’s lets it go deep.',
  },
});
