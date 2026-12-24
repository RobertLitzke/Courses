// Lesson 18, Why faults snap: a fence across a locked fault, bent by the
// plates and broken by the earthquake (Reid's elastic rebound, played as a
// time lapse); a block on a spring that sticks and slips, where how hard the
// fault sticks sets how big and how often its earthquakes are; and the same
// earthquake felt by buildings on bedrock, stiff soil and old lake mud.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, guessFirst, player, slider } from './kit';
import { bed, INK, LOOK, SOFT } from './look';
import { arrow, FILL, keyLine, measure, said, tuck } from './pieces';

const W = 400;

// ---- The fence across the fault -----------------------------------------------------------

/** How fast the plates move past each other across this fault, metres a year (about the San Andreas north of San Francisco). */
export const FAULT_RATE = 0.03;
/** The strain the locked fault holds before it breaks, as metres of slip owed. */
export const FAULT_HOLDS = 4.5;
/** Depth of the locked part of the fault, km: it sets how wide the bend is. */
const LOCKED_KM = 15;

/** Slip on the fault and slip still owed (the bend) after `years`. */
export function rebound(years: number): { slipped: number; owed: number; quakes: number } {
  const moved = FAULT_RATE * years;
  const quakes = Math.floor(moved / FAULT_HOLDS + 1e-9);
  return { slipped: quakes * FAULT_HOLDS, owed: moved - quakes * FAULT_HOLDS, quakes };
}

// What it is for: seeing that a stuck fault bends the rock beside it, and that
// the slip gives the bend back: each side straight again, broken at the fault.
export const fenceFigure = figure(['snapped'], (ctx, t) => {
  const H = 284;
  const f = LOOK.frame(W, H, 5);
  const g = svg('g');
  f.svg.append(g);
  f.svg.setAttribute('aria-label', 'A map view, north at the top, of a straight fence crossing a fault. As the Pacific side moves north and the North American side south, the fence bends into an S across a wide zone around the locked fault; in the earthquake the fault slips and the fence breaks at the fault, each half straight again but offset.');
  let years = 0;
  const KM = W / 120; // px per km across the map
  const PX_M = 9; // px per metre of displacement, exaggerated
  const FX = W / 2;
  const FY = 132;
  const RED = LOOK.deep(COL.heat);
  const BLUE = LOOK.deep(COL.water);
  const paint = () => {
    const { slipped, owed, quakes } = rebound(years);
    /** Metres north at `km` east of the fault: the west side goes north, the east side south. */
    const north = (km: number, side = Math.sign(km)) => -(slipped / 2) * side - (owed / Math.PI) * Math.atan(km / LOCKED_KM);
    const Y = (km: number, side?: number) => FY - north(km, side) * PX_M;
    const half = (side: number) => Array.from({ length: 61 }, (_, i): [number, number] => [FX + side * i * KM, Y(side * i, side)]);
    const post = (side: number) => Array.from({ length: 14 }, (_, i) => side * (2 + i * 4.3)).filter((km) => Math.abs(km) < 59);
    const parts: (SVGElement | null)[] = [
      svg('rect', { width: FX, height: H, fill: COL.lid, opacity: 0.16 }),
      line(FX, 0, FX, H - 24, RED, 1.6),
      LOOK.ink(12, 24, `Year ${Math.round(years)}`, { as: 'title' }),
      LOOK.ink(FX + 8, 24, 'the fault', { color: RED }),
      LOOK.ink(12, 44, 'Pacific plate'), LOOK.ink(W - 12, 44, 'North American plate', { anchor: 'end' }),
      line(0, FY, W, FY, SOFT, 1.2, { 'stroke-dasharray': '4 4' }),
      LOOK.soft(10, FY + 15, 'where the fence was built'),
      ...[-1, 1].flatMap((side) => [
        ...post(side).map((km) => svg('path', { d: `M${(FX + km * KM).toFixed(1)},${(Y(km) - 5).toFixed(1)}v8`, stroke: COL.fossil, 'stroke-width': 2 })),
        svg('polyline', { points: said(half(side)), fill: 'none', stroke: COL.fossil, 'stroke-width': 2.8, 'stroke-linejoin': 'round' }),
      ]),
    ];
    // Survey markers along the fence: each has moved with its plate, more the farther it is from the
    // fault. The arrow under each is how fast it moves between earthquakes, steady year after year.
    for (const km of [-50, -25, -8, 8, 25, 50]) {
      const x = FX + km * KM;
      const v = (1 / Math.PI) * Math.atan(km / LOCKED_KM);
      parts.push(svg('circle', { cx: x, cy: Y(km), r: 4, fill: '#ffffff', stroke: INK, 'stroke-width': 1.3 }));
      parts.push(line(x - 5, 236, x + 5, 236, BLUE, 1.2), arrow(x, 236, x, 236 + v * 62, BLUE));
    }
    parts.push(LOOK.soft(12, H - 9, 'blue: how fast each marker moves between earthquakes', { color: BLUE }));
    if (quakes > 0) parts.push(measure(FX + 12, Y(-0.01, -1), Y(0.01, 1), RED), LOOK.ink(FX + 24, FY - 8, `${(slipped).toFixed(1)} m offset`, { color: RED }));
    redraw(g, ...parts);
    if (!isOpen()) return;
    const moved = FAULT_RATE * years;
    f.readout.textContent = quakes === 0
      ? years === 0
        ? 'A new, straight fence across the fault. Play the years and watch it.'
        : `Far from the fault, the plates have moved ${moved.toFixed(1)} m past each other, but the fault itself is stuck. The ground on each side has bent instead, and the fence with it, across a zone tens of kilometers wide. (Movements are drawn about 2,700 times too big.)`
      : `When the bend held ${FAULT_HOLDS} m of slip, the fault slipped all of it in seconds: the earthquake. The rock on each side sprang back straight, so the fence broke at the fault, its halves now ${(slipped).toFixed(1)} m apart.${owed > 0.3 ? ' The bending has started again.' : ''}`;
    if (quakes > 0 && t.goal === 'snapped') t.done();
  };
  const ys = slider('Years since it was built', 0, 320, 1, 0, (v) => `${v}`, (v) => { years = v; paint(); }, 'old');
  const isOpen = guessFirst(t, f, {
    ask: 'The plates on either side of this fault slide past each other 3 cm a year, but the fault itself is stuck. The straight fence will bend. When the fault finally slips, what will the fence look like? Guess first.',
    options: ['Broken at the fault, each side straight again but shifted', 'Back on its old straight line, unbroken', 'Still bent, with a break at the fault'],
    answer: 0, reveal: 'done',
    sliders: [ys],
    after: () => paint(),
  });
  f.controls.append(player(ys, ctx, { seconds: 16 }).node, ys.node);
  paint();
  return f.node;
});

// ---- Stick and slip ------------------------------------------------------------------------

/** Moment magnitude of a strike-slip break that slips `slip` metres; the break is about 100 km long for each metre (1906: 4–5 m over 470 km) and 12 km deep. */
export function magnitudeOf(slip: number): number {
  const area = (slip * 1e5) * 12e3;
  const moment = 3e10 * area * slip;
  return (2 / 3) * (Math.log10(moment) - 9.1);
}

/** The slips of a fault loaded at FAULT_RATE that holds `holds` metres before it breaks, each break a little different, over `years`. */
export function stickSlip(holds: number, years: number): { at: number; slip: number }[] {
  const out: { at: number; slip: number }[] = [];
  let owed = 0;
  let k = 0;
  const wobble = (i: number) => 1 + 0.18 * Math.sin(i * 2.4 + 0.7) * Math.cos(i * 1.3);
  let need = holds * wobble(0);
  for (let y = 0; y <= years; y += 0.5) {
    owed = FAULT_RATE * y - out.reduce((s, q) => s + q.slip, 0);
    if (owed >= need) {
      const slip = owed * 0.95;
      out.push({ at: y, slip });
      k++;
      need = holds * wobble(k);
    }
  }
  return out;
}

// What it is for: seeing that how hard a fault sticks sets how big and how rare
// its earthquakes are, while over the centuries it slips as far either way. The
// last run of the other kind stays on the graph, pale, to compare with.
export const stickFigure = figure(['compared'], (ctx, t) => {
  const H = 284;
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  f.svg.append(g);
  f.svg.setAttribute('aria-label', 'Top: a block on a rough floor, pulled at a steady speed through a spring; it sticks, the spring stretches, and it lurches forward. Below: a graph of the slip on the fault over the centuries, a staircase of earthquakes beside the steady line of the plates.');
  let holds = 2;
  let years = 0;
  const SPAN = 600;
  const maxM = FAULT_RATE * SPAN;
  const RED = LOOK.deep(COL.heat);
  const BLUE = LOOK.deep(COL.water);
  const FLOOR = 72;
  const a = axes(LOOK, { x: 44, y: 122, w: 340, h: 124,
    across: { from: 0, to: SPAN, marks: [0, 200, 400, [SPAN, `${SPAN} years`]] }, up: { from: 0, to: maxM, marks: [0, 6, 12, [maxM, `${maxM} m`]] } });
  tuck(a.ground, 392, `${SPAN} years`);
  /** How far a fault that holds `h` metres had run when the reader last left it, weak or strong. */
  const ran: { weak: { h: number; to: number } | null; strong: { h: number; to: number } | null } = { weak: null, strong: null };
  const stair = (h: number, to: number): [number, number][] => {
    const out: [number, number][] = [[0, 0]];
    let s = 0;
    for (const q of stickSlip(h, to)) out.push([q.at, s], [q.at, (s += q.slip)]);
    return [...out, [to, s]];
  };
  const paint = () => {
    const quakes = stickSlip(holds, years);
    const slipped = quakes.reduce((s, q) => s + q.slip, 0);
    const pulled = FAULT_RATE * years;
    const owed = pulled - slipped;
    // The block and spring, each metre of slip a few pixels along.
    const M = 11;
    const bx = 14 + slipped * M;
    const px = bx + 86 + owed * M;
    const n = 14;
    const coil = Array.from({ length: n + 1 }, (_, i): [number, number] => [bx + 44 + ((px - bx - 44) * i) / n, 52 + (i > 0 && i < n ? (i % 2 ? -8 : 8) : 0)]);
    const ghost = holds <= 2 ? ran.strong : holds >= 5 ? ran.weak : null;
    redraw(g,
      bed([[0, FLOOR], [W, FLOOR]], [[0, FLOOR + 12], [W, FLOOR + 12]], FILL.rock, 5),
      LOOK.soft(12, FLOOR + 28, 'the fault: rock grinding on rock'),
      bed([[bx, 34], [bx + 44, 34]], [[bx, FLOOR], [bx + 44, FLOOR]], COL.landCrust, 9),
      svg('polyline', { points: said(coil), fill: 'none', stroke: owed > holds * 0.7 ? RED : INK, 'stroke-width': 1.8, 'stroke-linejoin': 'round' }),
      svg('circle', { cx: px, cy: 52, r: 5.5, fill: BLUE }),
      arrow(px, 52, px + 30, 52, BLUE, 2.4),
      LOOK.ink(Math.max(12, Math.min(W - 110, px - 40)), 26, 'the plate pulls', { color: BLUE }),
      ...a.ground,
      ghost ? a.curve(stair(ghost.h, ghost.to), RED, 1.3, '3 3') : null,
      a.curve([[0, 0], [SPAN, maxM]], BLUE, 0.8, '4 4'),
      a.curve([[0, 0], [years, pulled]], BLUE, 1.8),
      a.curve(stair(holds, years), RED),
      a.dot(years, pulled, BLUE), a.dot(years, slipped, RED),
      ...keyLine(52, 137, 'plates have moved', BLUE), ...keyLine(52, 154, 'fault has slipped', RED),
      ...(ghost ? keyLine(52, 171, `one that holds ${ghost.h} m`, RED, '3 3') : []),
    );
    const mean = quakes.length ? slipped / quakes.length : 0;
    const gap = quakes.length > 1 ? (quakes[quakes.length - 1].at - quakes[0].at) / (quakes.length - 1) : 0;
    f.readout.textContent = years === 0
      ? 'The plate pulls the block through the spring at a steady 3 cm a year. Play the centuries.'
      : quakes.length === 0
        ? `Year ${Math.round(years)}: the block has not moved; the spring has stretched ${owed.toFixed(1)} m and is still holding.`
        : `Year ${Math.round(years)}: ${quakes.length} earthquake${quakes.length > 1 ? 's, each' : ','} slipping about ${mean.toFixed(1)} m (about magnitude ${magnitudeOf(mean).toFixed(1)} on a fault like the San Andreas)${gap ? `, roughly every ${Math.round(gap)} years` : ''}. Over the long run it keeps up with the plates.`;
    if (years >= 300) {
      if (holds <= 2) ran.weak = { h: holds, to: years };
      if (holds >= 5) ran.strong = { h: holds, to: years };
    }
    if (ran.weak && ran.strong && t.goal === 'compared') t.done();
  };
  const hs = slider('How hard it sticks', 0.5, 8, 0.5, holds, (v) => `holds ${v} m of slip`, (v) => { holds = v; paint(); }, 'heat');
  const ys = slider('Years', 0, SPAN, 1, 0, (v) => `${v}`, (v) => { years = v; paint(); }, 'old');
  f.controls.append(hs.node, player(ys, ctx, { seconds: 14 }).node, ys.node);
  paint();
  return f.node;
});

// ---- The same earthquake on three kinds of ground ------------------------------------------

export interface Ground { name: string; period: number | null; gain: number; color: string }
/**
 * Each ground's own period of ringing in seconds (null for bedrock, which passes the waves on
 * without ringing) and how much stronger its shaking is than that of bare bedrock.
 */
export const GROUNDS: Ground[] = [
  { name: 'Bedrock', period: null, gain: 1, color: '#97a0a4' },
  { name: 'Stiff soil', period: 0.6, gain: 1.6, color: '#d2b98c' },
  { name: 'Old lake mud', period: 2, gain: 4, color: '#8b7a66' },
];
/** A building sways back and forth about once every 0.1 s per storey. */
export const buildingPeriod = (storeys: number) => 0.1 * storeys;

/*
 * The shaking is a spread of periods, not one steady wave. The waves that reach the bedrock
 * carry most of their energy between about 0.1 s and 1 s, with a weaker tail of slower waves.
 * A layer of soft ground acts as a damped oscillator on top of the rock: it passes slow waves,
 * swells the ones near its own period, and soaks up the quick ones. A building is a second
 * damped oscillator on top of that. Each period is added up by its energy (random phases), and
 * the answer is the shaking at the top of the building compared with bare bedrock.
 */
const PERIODS = Array.from({ length: 110 }, (_, i) => 0.04 * 1.06 ** i);
/** How a damped oscillator of natural period `own` passes on base shaking of period `T`. */
const pass = (own: number, T: number, damping: number) => {
  const r = own / T;
  const d = 2 * damping * r;
  return Math.sqrt(1 + d * d) / Math.sqrt((1 - r * r) ** 2 + d * d);
};
const fromRock = (T: number) => 1 / Math.sqrt(1 + (0.1 / T) ** 4) / Math.sqrt(1 + T * T);
const layer = (g: Ground, T: number) => (g.period === null ? 1 : pass(g.period, T, g.period > 1 ? 0.12 : 0.25));
const rms = (f: (T: number) => number) => Math.sqrt(PERIODS.reduce((sum, T) => sum + f(T) ** 2, 0));
const ROCK = rms(fromRock);
/** Scale each layer so that its ground shakes `gain` times as hard as bare bedrock. */
const SCALE = GROUNDS.map((g) => (g.gain * ROCK) / rms((T) => fromRock(T) * layer(g, T)));
const BUILDING_DAMPING = 0.1;
/** How hard the top of a building of `storeys` shakes on `g`, as a multiple of the shaking of bare bedrock. */
export const sway = (g: Ground, storeys: number): number => {
  const k = SCALE[GROUNDS.indexOf(g)];
  const own = buildingPeriod(storeys);
  return rms((T) => k * fromRock(T) * layer(g, T) * pass(own, T, BUILDING_DAMPING)) / ROCK;
};

// What it is for: seeing that a building sways hardest when it sways as slowly
// as the ground under it rings. The buildings stand over a line of periods, so
// the building's own can be seen to meet the mud's.
export const groundFigure = figure(['resonant'], (_ctx, t) => {
  const H = 314;
  const f = LOOK.frame(W, H, 5);
  const g = svg('g');
  f.svg.append(g);
  f.svg.setAttribute('aria-label', 'Three columns side by side: a building on bedrock, one on stiff soil, and one on soft old lake mud, each drawn at the far ends of its sway. The waves come up from the same rock below all three. A line under them compares how slowly the building sways with how slowly each ground rings.');
  let storeys = 4;
  const RED = LOOK.deep(COL.heat);
  let isOpen: () => boolean = () => false;
  const paint = () => {
    const open = isOpen();
    const parts: (SVGElement | null)[] = [];
    const colW = W / 3;
    const top = 180;
    const foot = 238;
    GROUNDS.forEach((gr, i) => {
      const x0 = i * colW;
      const cx = x0 + colW / 2;
      const depth = gr.gain > 2 ? 32 : gr.gain > 1 ? 18 : 0;
      const flat = (y: number): [number, number][] => [[x0, y], [x0 + colW, y]];
      parts.push(bed(flat(top + depth), flat(foot), GROUNDS[0].color, i + 3));
      if (depth) parts.push(bed(flat(top), flat(top + depth), gr.color, i + 6));
      parts.push(LOOK.ink(x0 + 8, top + 14, gr.name, { color: depth > 20 ? '#ffffff' : INK }));
      // The waves come up from the rock below, the same under all three.
      parts.push(svg('path', { d: `M${cx - 24},${foot - 9} q6,-7 12,0 q6,7 12,0 q6,-7 12,0 q6,7 12,0`, fill: 'none', stroke: '#ffffff', 'stroke-width': 2 }));
      const s = sway(gr, storeys);
      const hgt = 5 + storeys * 3.3;
      const bw = 26;
      const lean = open ? Math.min(46, s * 3) : 0;
      if (open) for (const side of [-1, 1]) {
        const dx = side * lean;
        parts.push(svg('polygon', { points: `${cx - bw / 2},${top} ${cx + bw / 2},${top} ${cx + bw / 2 + dx},${top - hgt} ${cx - bw / 2 + dx},${top - hgt}`, fill: COL.heat, opacity: 0.2 }));
      }
      parts.push(svg('rect', { x: cx - bw / 2, y: top - hgt, width: bw, height: hgt, fill: '#fffaf0', stroke: INK, 'stroke-width': 1.3 }));
      for (let k = 0; k < storeys; k++) parts.push(svg('path', { d: `M${cx - 8},${(top - 4 - k * 3.3).toFixed(1)}h16`, stroke: SOFT, 'stroke-width': 1.4, 'stroke-dasharray': '4 2' }));
      const strong = s >= 6;
      if (open) parts.push(LOOK.ink(cx, 22, `top ×${s.toFixed(1)}`, { as: 'title', anchor: 'middle', color: strong ? RED : INK }));
      if (open) parts.push(LOOK.soft(cx, 39, `ground ×${gr.gain}`, { anchor: 'middle' }));
    });
    // The line of periods: where each ground rings, and where the building sways now.
    const P = (s: number) => 84 + (s / 3) * 290;
    const y = 270;
    const own = buildingPeriod(storeys);
    parts.push(
      line(0, foot, W, foot, INK, 1.2),
      LOOK.soft(8, y - 5, 'seconds for'), LOOK.soft(8, y + 9, 'one swing'),
      line(P(0), y, P(3), y, INK, 1.2),
      ...[0, 1, 2, 3].flatMap((v) => [line(P(v), y, P(v), y + 5, INK, 1.2), LOOK.soft(P(v), y + 18, `${v}`, { anchor: 'middle' })]),
      ...GROUNDS.flatMap((gr) => (gr.period === null ? [] : [
        svg('rect', { x: P(gr.period) - 9, y: y - 8, width: 18, height: 8, fill: gr.color }),
        LOOK.soft(P(gr.period), y - 13, gr.gain > 2 ? 'lake mud rings' : 'stiff soil rings', { anchor: 'middle', color: INK })])),
      svg('path', { d: `M${P(own)},${y - 1}l-6,-11h12Z`, fill: RED, stroke: '#ffffff', 'stroke-width': 1 }),
      LOOK.ink(Math.min(W - 66, P(own)), y + 35, `this building: ${own.toFixed(1)}`, { color: RED, anchor: 'middle' }),
    );
    redraw(g, ...parts);
    if (!isOpen()) return;
    const lake = GROUNDS[2];
    const bp = buildingPeriod(storeys);
    const mud = lake.period ?? 2;
    const vs = (sway(lake, storeys) / lake.gain).toFixed(1);
    const near = Math.abs(bp - mud) / mud < 0.2;
    f.readout.textContent = `${storeys} storeys: the building sways back and forth about once every ${bp.toFixed(1)} s. ` + (near
      ? `That is close to the ${mud} s that the lake mud rings at, so each push of the ground arrives in time with the last sway and adds to it. This is resonance, and the top shakes ${vs} times as hard as the mud under it.`
      : bp <= mud / 2
        ? `It is much stiffer than the mud’s ${mud} s swing, so it moves with the mud more or less as one piece, and its top shakes about as hard as the ground (×${vs}).`
        : bp < mud
          ? `That is getting closer to the mud’s ${mud} s, so the mud’s pushes start to add to its sway. The top shakes ${vs} times as hard as the ground.`
          : `It sways more slowly than the mud rings, so many of the mud’s pushes arrive out of step and partly cancel. The top shakes ${vs} times as hard as the ground.`);
    if (near && t.goal === 'resonant') t.done();
  };
  const ss = slider('Building height', 1, 30, 1, storeys, (v) => (v === 1 ? '1 storey' : `${v} storeys`), (v) => { storeys = v; paint(); }, 'heat');
  isOpen = guessFirst(t, f, {
    ask: 'The same earthquake waves arrive, through the same rock, under three four-storey buildings: one on bedrock, one on stiff soil and one on soft mud that settled in an old lake. Which sways hardest? Guess first.',
    options: ['On bedrock', 'On stiff soil', 'On the old lake mud'],
    answer: 2,
    sliders: [ss],
    after: () => paint(),
  });
  f.controls.append(ss.node);
  paint();
  return f.node;
});
