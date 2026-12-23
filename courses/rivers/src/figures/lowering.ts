// Branch S2, The summer Lake Washington fell: the lake with its old outlet
// (the Black River, south) and its new one (the Montlake Cut, north), falling
// day by day after the cut opens in 1916; and a still of the salt water at the
// locks, with the barrier and the drain that keep it out of the lake.

import { svg } from 'didactics/dom';
import { arrow, redraw } from 'didactics/draw';
import { height } from 'didactics/units';
import { axes } from '../../../../models/diagram-art/src/axes';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { figure, frame, player, sig, slider, type FigureFactory } from './kit';
import { hachures, INK, LOOK, NIGHT, type Pt } from './look';
import { H as ART_H, LINE, paintLake, Y } from './lowering-art';
import { box, rule, run } from './pieces';

const W = 400;

/**
 * The model lake. Heights are metres above low tide in the Sound (the datum
 * the locks gauge uses). Before the cut the lake stood about 9.1 m in late
 * summer, spilling over the Black River's bed at Renton; Lake Union, held by
 * the locks, stands at about 6.4 m.
 */
export const LAKE = {
  /** Lake Washington's area, m². */
  area: 88e6,
  /** What runs into the lake in late summer, m³/s. */
  inflow: 15,
  /** The lake's level before the cut, m. */
  before: 9.1,
  /** The top of the Black River's bed where it left the lake, m. */
  sill: 8.4,
  /** Lake Union's level, held by the locks, m. */
  union: 6.4,
  /** The Black River's outflow over its sill: k (L − sill)^1.5, set so the late-summer inflow just spills at 9.1 m. */
  kBlack: 15 / Math.pow(0.7, 1.5),
  /** The cut's flow, k √(L − union): a channel's flow grows as the root of the fall along it. */
  kCut: 55,
} as const;

/** The two outlets' flows, m³/s, when the lake stands at `level` and the locks hold Lake Union at `union`. */
export function outflows(level: number, union: number = LAKE.union, cut = true): { black: number; cut: number } {
  const black = LAKE.kBlack * Math.pow(Math.max(0, level - LAKE.sill), 1.5);
  const head = level - union;
  const c = cut ? Math.sign(head) * LAKE.kCut * Math.sqrt(Math.abs(head)) : 0;
  return { black, cut: c };
}

/** The lake's level `days` after the cut opens, stepping the water balance a tenth of a day at a time. */
export function lakeLevel(days: number, union: number = LAKE.union): number {
  let level: number = LAKE.before;
  const dt = 0.1;
  for (let d = 0; d < days - 1e-9; d += dt) {
    const o = outflows(level, union);
    level += ((LAKE.inflow - o.black - o.cut) * 86400 * Math.min(dt, days - d)) / LAKE.area;
  }
  return level;
}

const flow = (q: number, units: 'metric' | 'imperial') =>
  units === 'metric' ? `${q < 0.05 ? '0' : sig(q, 2)} m³/s` : `${q < 0.05 ? '0' : sig(q * 35.31, 2)} ft³/s`;

const metresOrFeet = (m: number, units: 'metric' | 'imperial') =>
  units === 'metric' ? `${m.toFixed(1)} m` : `${(m * 3.28084).toFixed(1)} ft`;

// What it is for: work out that a lake's lowest lip sets its level and takes
// its outflow, so a lower outlet dug at one end dries the river at the other.
// Every line of moving water is worth LINE m³/s, so the lines leaving can be
// counted against the three that come in.
export const outletFigure = figure(['dry'], (ctx, t) => {
  const units = ctx.save.units;
  let day = 0;
  let union: number = LAKE.union;
  let moved = 0;
  const level = () => lakeLevel(day, union);
  const art: Stage = stage(W, ART_H, (c) => { const L = level(); paintLake(c, art, { level: L, before: LAKE.before, sill: LAKE.sill, union, ...outflows(L, union), inflow: LAKE.inflow, run: moved }); }, 0.5);
  const f = frame({ drawing: art.node, lines: 5 });
  const g = svg('g');
  art.svg.append(g);
  const { cream, pale } = LOOK;
  const over = { edge: 'rgba(6, 34, 46, 0.66)' };
  const [old, cutInk] = [NIGHT.water, NIGHT.flow];
  /** Both outlets' flows through the days, as far as the reader has run them; the streams' flow in is the dashed line. */
  const flows = (): SVGElement[] => {
    const imperial = units === 'imperial';
    const per = imperial ? 35.31 : 1;
    const a = axes(LOOK, { dusk: true, x: 46, y: 342, w: 338, h: 66, across: { from: 0, to: 120, marks: [[0, 'day 0'], 30, 60, 90, [120, '120']] }, up: { from: 0, to: 95, marks: (imperial ? [0, 1000, 2000, 3000] : [0, 25, 50, 75]).map((v) => [v / per, v.toLocaleString('en-US')] as const) } });
    const [black, cut]: [Pt[], Pt[]] = [[], []];
    for (let d = 0; d <= day; d += 2) { const o = outflows(lakeLevel(d, union), union); black.push([d, o.black]); cut.push([d, Math.max(0, o.cut)]); }
    const o = outflows(level(), union);
    black.push([day, o.black]);
    cut.push([day, Math.max(0, o.cut)]);
    return [
      cream(46, 332, `Flow out of the lake, ${imperial ? 'ft³/s' : 'm³/s'}`),
      cream(236, 332, 'the cut', { color: cutInk }), cream(296, 332, 'Black River', { color: old }),
      ...a.ground,
      a.curve([[0, LAKE.inflow], [120, LAKE.inflow]], INK.cream, 1.2, '5 3'),
      pale(380, a.Y(LAKE.inflow) - 5, 'streams in', { anchor: 'end' }),
      a.curve(cut, cutInk), a.curve(black, old),
      a.dot(day, Math.max(0, o.cut), cutInk, 4.6), a.dot(day, o.black, old, 4.6),
    ];
  };
  const paint = () => {
    const L = level();
    const o = outflows(L, union);
    const fell = LAKE.before - L;
    const dry = o.black < 0.05;
    art.paint();
    redraw(g,
      cream(12, 32, `Day ${day}`, { as: 'figure', ...over }),
      pale(12, 50, day ? `${metresOrFeet(Math.max(0, fell), units)} lower` : 'the cut opens', over),
      pale(388, 22, `each line is ${units === 'metric' ? `${LINE} m³/s` : 'about 180 ft³/s'}`, { anchor: 'end', ...over }),
      pale(388, 38, 'south at the left, west at the right', { anchor: 'end', ...over }),
      cream(12, 104, 'Black River', { color: old, ...over }), ...(dry ? [cream(12, 120, 'dry', { as: 'title', color: '#ff9d8c', ...over })] : [pale(12, 119, flow(o.black, units), over)]),
      pale(12, 248, 'Duwamish', over),
      cream(182, 70, 'streams in', { anchor: 'middle', color: old, ...over }),
      cream(177, 232, 'Lake Washington', { anchor: 'middle', ...over }), pale(177, 248, `top at ${metresOrFeet(L, units)}`, { anchor: 'middle', ...over }),
      pale(177, 290, `on down to ${height(65, units)}`, { anchor: 'middle', ...over }),
      pale(130, Y(LAKE.before) - 13, 'dock', { ...over }),
      cream(251, 82, 'Montlake Cut', { anchor: 'middle', color: cutInk, ...over }), pale(251, 97, flow(Math.max(0, o.cut), units), { anchor: 'middle', ...over }),
      cream(282, 184, 'Lake', { anchor: 'middle' }), cream(282, 199, 'Union', { anchor: 'middle' }),
      cream(328, Y(union) - 16, 'locks', { color: '#eba9d3', ...over }),
      cream(362, 236, 'the Sound', { anchor: 'middle', color: NIGHT.salt, ...over }),
      ...flows(),
    );
    f.readout.textContent = `Day ${day}: the lake stands ${metresOrFeet(L, units)} above low tide in the Sound, ${metresOrFeet(Math.max(0, fell), units)} lower than before. Black River ${flow(o.black, units)}, Montlake Cut ${flow(Math.max(0, o.cut), units)}.${dry && day > 0 ? ' The lake is below the Black River\u2019s bed, and the river has nothing to carry.' : ''}`;
    if (t.goal === 'dry' && day > 0 && dry) t.done();
  };
  const water = stir(art.node, ctx, (dt) => { moved += dt * 130; art.flow(); }, 3);
  const days = slider('Days after the cut opens', 0, 120, 1, day, (v) => `${v}`, (v) => { day = v; paint(); water.wake(); }, 'flow');
  const play = player(days, ctx, { seconds: 10 });
  const locks = slider('Locks hold Lake Union at', 5.5, 9, 0.1, union, (v) => height(v, units), (v) => { union = v; paint(); water.wake(); }, 'works');
  f.controls.append(play.node, days.node, locks.node);
  paint();
  return f.node;
});

// ---- The salt water at the locks (still) -----------------------------------------------------

/** What it is for: follow the sea water a lift leaves behind, and find the two things that stop it reaching the lake. */
export const locksStill = () => {
  const s = LOOK.still(W, 268, LOOK.dusk);
  const { cream, pale } = LOOK;
  const lie = (h: number) => 58 + (8 - h) * 7;
  const floor = lie(-14);
  const [gateD, gateU, fresh, tide, pipe] = [132, 238, 6.4, 1, 240];
  const [river, river2, salt, works] = ['#5aa6c6', '#4792b5', '#0f5a68', '#d9a3c6'];
  const over = { edge: '#33545a' };
  const line = `M302,${floor}V${pipe}H60V${floor}`;
  s.svg.append(
    // The Sound at low tide, the chamber raised to the lake's level, Salmon Bay above the locks.
    box(0, lie(tide), gateD, floor - lie(tide), '#1f7c84'), box(0, lie(-6), gateD, floor - lie(-6), salt),
    box(gateD, lie(fresh), W - gateD, floor - lie(fresh), river), box(gateD, lie(-1), W - gateD, floor - lie(-1), river2),
    box(gateD, lie(-9.4), gateU - gateD - 18, floor - lie(-9.4), salt),
    svg('path', { d: `M${gateU - 12},${floor}V${lie(-11)}C300,${lie(-11.6)} 340,${lie(-13)} ${W},${lie(-13.3)}V${floor}Z`, fill: salt }),
    svg('path', { d: `M${gateU - 12},${lie(-11)}C300,${lie(-11.6)} 340,${lie(-13)} ${W},${lie(-13.3)}M${gateD},${lie(-9.4)}H${gateU - 18}`, fill: 'none', stroke: NIGHT.salt, 'stroke-width': 2 }),
    box(0, floor, W, 268 - floor, '#33545a'), hachures(() => floor, 4, 396, { color: INK.pale, every: 8 }), rule(0, floor, W, floor, INK.cream, 1.2),
    rule(0, lie(tide), gateD, lie(tide), '#e3f4f2', 1.6), rule(gateD, lie(fresh), W, lie(fresh), '#e3f4f2', 1.6),
    svg('path', { d: `M154,${lie(fresh)}h62l-8,9h-46zM176,${lie(fresh)}v-10h20v10z`, fill: INK.ink, stroke: INK.cream, 'stroke-width': 1 }),
    // The lower gates shut, the upper ones folded back; the barrier; the drain and its pipe.
    box(gateD - 5, lie(8.6), 10, floor - lie(8.6), works, { stroke: INK.cream, 'stroke-width': 0.8 }), box(gateU - 4, lie(8.6), 8, 22, works, { opacity: 0.75, stroke: INK.cream, 'stroke-width': 0.8 }),
    box(gateU - 21, lie(-7.6), 8, floor - lie(-7.6), works, { stroke: INK.cream, 'stroke-width': 0.8 }),
    svg('path', { d: line, fill: 'none', stroke: works, 'stroke-width': 11, 'stroke-linejoin': 'round' }), svg('path', { d: line, fill: 'none', stroke: salt, 'stroke-width': 7, 'stroke-linejoin': 'round' }),
    box(289, floor - 4, 26, 8, works),
    arrow(218, pipe, 160, pipe, NIGHT.salt, 2.4), arrow(60, floor - 2, 60, floor - 26, NIGHT.salt, 2.4), arrow(332, lie(-12.2), 382, lie(-12.8), NIGHT.salt, 2),
    // The lift.
    run([[gateD - 20, lie(fresh)], [gateD - 12, lie(fresh)], [gateD - 16, lie(fresh)], [gateD - 16, lie(tide)], [gateD - 20, lie(tide)], [gateD - 12, lie(tide)]], INK.cream, 1.3),
    pale(gateD - 24, (lie(fresh) + lie(tide)) / 2 + 4, 'the lift', { anchor: 'end' }),
    cream(8, lie(tide) + 20, 'Puget Sound'), pale(8, lie(tide) + 35, 'at low tide', { color: INK.cream }),
    cream(184, 32, 'lock chamber', { as: 'title', anchor: 'middle' }),
    cream(394, 26, 'Salmon Bay,', { anchor: 'end', color: NIGHT.water }), cream(394, 41, 'at the lake\u2019s level', { anchor: 'end', color: NIGHT.water }),
    cream(gateD + 9, lie(-9.4) - 21, 'sea water', { color: '#062732' }), cream(gateD + 9, lie(-9.4) - 7, 'left behind', { color: '#062732' }),
    cream(gateU - 8, lie(-7.6) + 6, 'barrier', { color: '#062732' }),
    cream(394, lie(-11) - 22, 'salt wedge,', { anchor: 'end', color: '#062732' }), cream(394, lie(-11) - 8, 'creeping upstream', { anchor: 'end', color: '#062732' }),
    cream(320, floor + 20, 'drain', { color: works, ...over }), cream(180, pipe - 11, 'back to the Sound', { anchor: 'middle', color: NIGHT.salt, ...over }),
  );
  return { node: s.node };
};

export const figures: Record<string, FigureFactory> = {
  'lowering-outlet': outletFigure,
  'lowering-locks': locksStill,
};
