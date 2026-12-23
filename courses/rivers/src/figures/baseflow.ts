// Lesson 3, Where August's river comes from: water in the spaces between
// grains (a still), Darcy's sand column (live, guess first: double the drop),
// and a valley in cross-section where weeks without rain and a pumping well
// decide whether the creek gains water from the ground or loses it (a marquee,
// painted in baseflow-art.ts).

import { svg } from 'didactics/dom';
import { arrow, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../models/diagram-art/src/axes';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { BANK, H as ART_H, LINE, NIGHT_GROUND, paintValley, surface, WELL, W as ART_W } from './baseflow-art';
import { COL, figure, guessFirst, pick, player, slider, animate, sig, frame, type FigureFactory } from './kit';
import { INK, LOOK, NIGHT } from './look';
import { box, rule, run } from './pieces';

const W = 400;

// ---- Water between the grains (a still) ---------------------------------------------------

let clipCount = 0;
const GRAIN = '#c79b5e';
const FULL = '#8fc6b8';

/** A round magnifier at (cx, cy) of radius r, showing grains of one kind with water between them. */
function lens(cx: number, cy: number, r: number, kind: 'gravel' | 'sand' | 'clay', seed: number): SVGElement {
  const id = `baseflow-lens-${++clipCount}`;
  const rng = makeRng(seed);
  const grains: SVGElement[] = [];
  const step = kind === 'gravel' ? 27 : kind === 'sand' ? 12 : 7;
  for (let y = cy - r - step; y <= cy + r + step; y += step * 0.87) {
    const row = Math.round((y - cy) / (step * 0.87));
    for (let x = cx - r - step + (row % 2 ? step / 2 : 0); x <= cx + r + step; x += step) {
      const jx = x + (rng() - 0.5) * step * 0.2;
      const jy = y + (rng() - 0.5) * step * 0.2;
      if (kind === 'clay') grains.push(svg('ellipse', { cx: jx, cy: jy, rx: 3.3, ry: 1.1, fill: '#9a7038', transform: `rotate(${Math.round(rng() * 50 - 25)} ${jx.toFixed(1)} ${jy.toFixed(1)})` }));
      else grains.push(svg('circle', { cx: jx, cy: jy, r: step * (0.4 + rng() * 0.07), fill: GRAIN, stroke: '#6d4d20', 'stroke-width': 0.8 }));
    }
  }
  return svg('g', {},
    svg('defs', {}, svg('clipPath', { id }, svg('circle', { cx, cy, r }))),
    svg('g', { 'clip-path': `url(#${id})` }, svg('circle', { cx, cy, r, fill: '#5fae9f' }), ...grains),
    svg('circle', { cx, cy, r, fill: 'none', stroke: '#ffffff', 'stroke-width': 4 }),
    svg('circle', { cx, cy, r: r + 1.6, fill: 'none', stroke: INK.ink, 'stroke-width': 1.3 }));
}

/** A slice of ground with the water table, a well, and three magnified pinches of what is below it. */
export function poresStill() {
  const H = 302;
  const s = LOOK.still(W, H);
  const { ink, soft, deep } = LOOK;
  const rng = makeRng(7);
  const [x0, x1, top, table, bottom] = [12, 180, 54, 152, 284];
  const g = deep(COL.ground);
  const parts: SVGElement[] = [
    // The slice of ground: damp above the water table, full below, a step darker further down.
    box(x0, top, x1 - x0, table - top, '#e6e6d2'),
    box(x0, table, x1 - x0, bottom - table, FULL),
    box(x0, table + 66, x1 - x0, bottom - table - 66, COL.ground, { opacity: 0.28 }),
  ];
  // Grains, packed but not touching, the pores between them the color of what fills them.
  for (let y = top + 9; y < bottom - 4; y += 12) for (let x = x0 + 8 + ((y / 12) % 2 < 1 ? 7 : 0); x < x1 - 5; x += 13.5) {
    if (x > 142 && x < 170) continue;
    parts.push(svg('circle', { cx: (x + rng() * 3).toFixed(1), cy: (y + rng() * 3).toFixed(1), r: (3.6 + rng() * 1.8).toFixed(1), fill: GRAIN, opacity: 0.8 }));
  }
  const plate = (y: number, lines: string[]) => [box(x0 + 8, y - 14, 88, lines.length * 15 + 6, LOOK.paper[0], { rx: 3, opacity: 0.94 }), ...lines.map((t, i) => (i ? soft : ink)(x0 + 14, y + i * 15, t))];
  parts.push(
    rule(x0, top, x1, top, INK.ink, 1.6),
    // A well: a hole that fills to the water table and no higher.
    box(148, top - 6, 16, bottom - top, '#ffffff', { stroke: INK.ink, 'stroke-width': 1.2 }),
    box(149, table, 14, bottom - table - 7, '#5fae9f'),
    rule(x0, table, x1, table, g, 2.4, { 'stroke-dasharray': '6 3' }),
    ...plate(90, ['Pores hold', 'air and water']),
    ...plate(204, ['Every pore', 'full of water']),
    box(x0 + 8, table - 17, 84, 15, LOOK.paper[0], { rx: 3, opacity: 0.94 }),
    ink(x0 + 14, table - 5, 'water table', { color: g }),
    ink(156, top - 13, 'a well', { anchor: 'middle' }),
    ink(x0, 20, 'A slice of ground', { as: 'title' }),
    ink(212, 20, 'Below the water table', { as: 'title' }),
  );
  // The magnifiers, all from below the water table: how much water, and how freely it moves.
  ([['gravel', 'Gravel', '30% water', 'flows freely'], ['sand', 'Sand', '35% water', 'flows'], ['clay', 'Clay', '50% water', 'barely moves']] as const).forEach(([k, name, share, moves], i) => {
    const y = 72 + i * 88;
    parts.push(
      rule(126, 246, 126, 246),
      svg('path', { d: `M176,240L${246 - 34},${y + 12}`, stroke: INK.ink, 'stroke-width': 0.8, opacity: 0.45, 'stroke-dasharray': '3 3' }),
      lens(250, y, 37, k, 11 + i),
      ink(298, y - 10, name, { as: 'title' }), ink(298, y + 8, share, { color: g }), soft(298, y + 24, moves),
    );
  });
  s.svg.append(...parts);
  return { node: s.node };
}

// ---- Darcy's sand column ------------------------------------------------------------------

/** Grains for the column, with a typical hydraulic conductivity K in metres a second. */
export const GRAINS = [
  { name: 'Clay', K: 1e-9 },
  { name: 'Silt', K: 1e-7 },
  { name: 'Fine sand', K: 1e-5 },
  { name: 'Coarse sand', K: 1e-3 },
  { name: 'Gravel', K: 1e-2 },
] as const;

/** The cross-section of Darcy's pipe, 35 cm across, in square metres. */
export const DARCY_AREA = Math.PI * 0.175 ** 2;

/** Darcy's law: the flow (m³/s) through `length` metres of material of conductivity K under a drop in head of `drop` metres. */
export function darcyFlow(K: number, drop: number, length = 1, area = DARCY_AREA): number {
  return (K * area * drop) / length;
}

/** A flow in m³/s, said in the unit that suits it. */
export function flowWords(q: number): string {
  const perMin = q * 60_000;
  const perDay = q * 86_400_000;
  if (perMin >= 1) return `${sig(perMin, 2)} litres a minute`;
  if (perDay >= 1) return `${sig(perDay, 2)} litres a day`;
  if (perDay * 1000 >= 0.1) return `${sig(perDay * 1000, 2)} millilitres a day`;
  return `${sig(perDay * 1e6, 2)} microlitres a day`;
}

export const darcyFigure = figure(['double'], (ctx, t) => {
  const H = 264;
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  const drops = svg('g');
  f.svg.append(g, drops);
  const { ink, soft, deep } = LOOK;
  let grain = 3;
  let drop = 1;
  let open = false;
  const rng = makeRng(3);
  const speck = Array.from({ length: 60 }, (_, i) => [((i % 10) + 0.2 + rng() * 0.6) / 10, (Math.floor(i / 10) + 0.2 + rng() * 0.6) / 6]);
  // Everything on the left is at one scale, so the drop can be laid against the metre of sand.
  const perM = 48;
  const [colX, colW, headTop, sandTop, sandBot, foot] = [54, 58, 44, 122, 122 + perM, 200];
  const short = (q: number) => flowWords(q).replace(' litres a minute', ' L/min').replace(' litres a day', ' L/day').replace(' millilitres a day', ' mL/day').replace(' microlitres a day', ' µL/day');
  const tube = (x: number, level: number, top: number) => [
    box(x, top, 7, foot - 6 - top, '#ffffff', { opacity: 0.8 }), box(x, level, 7, foot - 6 - level, '#79b2d6'),
    run([[x, top], [x, foot - 6]], INK.ink, 1.2), run([[x + 7, top], [x + 7, foot - 6]], INK.ink, 1.2), rule(x, level, x + 7, level, deep(COL.water), 2.4)];
  const paint = () => {
    const K = GRAINS[grain].K;
    const q = darcyFlow(K, drop);
    const qmax = darcyFlow(K, 3);
    const h2 = headTop + drop * perM;
    const a = axes(LOOK, { x: 236, y: 48, w: 146, h: 152, across: { from: 0, to: 3, marks: [0, 1, 2, 3], name: 'drop in head, m' }, up: { from: 0, to: qmax * 1.12, marks: [], name: 'flow out of the bottom' } });
    const flowInk = deep(COL.flow);
    redraw(g,
      // Water in at the top, standing over the sand; sand; water out at the foot.
      box(colX, headTop, colW, sandTop - headTop, '#b9d7e8'),
      box(colX, headTop + 39, colW, sandTop - headTop - 39, COL.water, { opacity: 0.18 }),
      box(colX, sandTop, colW, perM, '#9fd0c4'),
      ...speck.map(([x, y]) => svg('circle', { cx: (colX + 3 + x * (colW - 6)).toFixed(1), cy: (sandTop + 2 + y * (perM - 4)).toFixed(1), r: [0.9, 1.4, 2, 3, 4.6][grain], fill: '#b98a49', stroke: '#6d4d20', 'stroke-width': grain >= 3 ? 0.7 : 0 })),
      box(colX, sandBot, colW, foot - sandBot, '#8dbbd9'),
      run([[colX, headTop - 12], [colX, foot], [colX + colW, foot], [colX + colW, headTop - 12]], INK.ink, 2),
      arrow(colX + 20, 20, colX + 20, headTop - 3, deep(COL.water), 2.4),
      soft(colX + 28, 26, 'water in'),
      rule(colX + colW, foot - 5, colX + colW + 46, foot - 5, INK.ink, 4), rule(colX + colW, foot - 5, colX + colW + 46, foot - 5, '#79b2d6', 2),
      // The gauges: how high the water stands above the sand and below it.
      ...tube(colX - 20, headTop, headTop - 12).slice(0, -1), rule(colX - 20, headTop, colX - 13, headTop, deep(COL.water), 2.4),
      ...tube(colX + colW + 14, h2, headTop - 12),
      rule(colX - 24, headTop, colX + colW + 46, headTop, flowInk, 1.2, { 'stroke-dasharray': '4 3' }),
      rule(colX + colW + 12, h2, colX + colW + 46, h2, flowInk, 1.2, { 'stroke-dasharray': '4 3' }),
      ...(drop >= 0.35 ? [arrow(colX + colW + 38, headTop + 2, colX + colW + 38, h2 - 1, flowInk, 2.2)] : []),
      ink(colX + colW + 50, (headTop + h2) / 2 + 5, `${drop.toFixed(1)} m`, { color: flowInk }),
      ink(colX - 29, sandTop + 28, '1 m', { anchor: 'end' }), svg('path', { d: `M${colX - 23},${sandTop}h-3v${perM}h3`, fill: 'none', stroke: INK.ink, 'stroke-width': 1.3 }),
      ink(colX - 2, 224, GRAINS[grain].name),
      soft(colX + colW + 54, 244, 'water out'),
      // The chart: flow against drop, for the grain chosen.
      ...a.ground,
      ...(open ? [a.curve([[0, 0], [3, qmax]], COL.model, 2)] : []),
      ...(open && Math.abs(drop - 1) > 0.05 ? [soft(a.X(1) + 9, a.Y(darcyFlow(K, 1)) + 12, short(darcyFlow(K, 1)))] : []),
      svg('circle', { cx: a.X(1), cy: a.Y(darcyFlow(K, 1)), r: 4.5, fill: '#ffffff', stroke: COL.data, 'stroke-width': 1.4 }),
      a.dot(drop, q, COL.data, 5),
      ink(a.X(drop) + (drop > 1.8 ? -9 : 6), a.Y(q) - 9, short(q), { anchor: drop > 1.8 ? 'end' : 'start', edge: LOOK.paper[0] }),
    );
    if (!open) return;
    const k = GRAINS[grain];
    const twice = Math.abs(drop - 2) < 0.05;
    f.readout.textContent = twice
      ? `Twice the drop, twice the flow: ${flowWords(q)} through ${k.name.toLowerCase()} against ${flowWords(darcyFlow(k.K, 1))} at 1 m. Darcy found the same straight line for every sand he tried.`
      : `A ${drop.toFixed(1)} m drop pushes ${flowWords(q)} through a metre of ${k.name.toLowerCase()}. The open circle is the reading at 1 m.${grain <= 1 ? ' Too slow to see a drop fall.' : ''}`;
    if (twice && t.goal === 'double') t.done();
  };
  // Drips from the spout, as often as the flow allows (none for clay or silt: too slow to see).
  let wait = 0;
  let falling: { y: number }[] = [];
  animate(f.node, ctx, (dt) => {
    const perMin = darcyFlow(GRAINS[grain].K, drop) * 60_000;
    const rate = perMin < 0.01 ? 0 : Math.min(14, perMin * 2);
    wait -= dt;
    if (rate > 0 && wait <= 0) {
      falling.push({ y: foot });
      wait = 1 / rate;
    }
    falling = falling.filter((d) => (d.y += dt * 120) < H - 4);
    const x = colX + colW + 46;
    redraw(drops, ...(perMin > 4 ? [rule(x, foot - 4, x, H, COL.water, Math.min(7, 2 + perMin / 15))] : falling.map((d) => svg('path', { d: `M${x},${(d.y - 7).toFixed(1)}q5,8 0,12q-5,-4 0,-12`, fill: COL.water }))));
  });
  const grains = pick(GRAINS.map((x) => x.name), grain, (i) => { grain = i; paint(); });
  const s = slider('Drop in head', 0.2, 3, 0.1, drop, (v) => `${v.toFixed(1)} m`, (v) => { drop = Math.round(v * 10) / 10; paint(); }, 'flow');
  f.controls.append(s.node, grains.node);
  guessFirst(t, f, {
    ask: 'Water runs down through a metre of coarse sand with a 1 m drop in head across it. Darcy doubles the drop to 2 m. What happens to the flow out of the bottom?',
    options: ['About the same', 'It doubles', 'It goes up four times'],
    answer: 1,
    sliders: [s],
    buttons: grains.buttons,
    after: () => {
      open = true;
      paint();
      f.readout.textContent = `${f.readout.textContent} Move the drop to 2 m and see.`;
    },
  });
  paint();
  return f.node;
});

// ---- A valley, a creek and a well ---------------------------------------------------------

/** How much water (litres a second) the ground feeds this reach of creek after `weeks` without rain: a store draining. */
export function reachInflow(weeks: number): number {
  return 60 * Math.exp(-weeks / 9);
}

/** What the creek gains from the ground along the reach (negative: what it loses), once a well pumping `pump` L/s has run long enough to settle. */
export function exchange(weeks: number, pump: number): number {
  return reachInflow(weeks) - pump;
}

const XC = 82; // the creek
const D = 130; // from the creek to the well
const XW = XC + D;
const L0 = 160;
const M = 0.55; // drawdown, pixels per (L/s) per unit of log distance
const C = (2 * M) / D; // chosen so the slope at the creek turns over exactly when pumping equals inflow

/**
 * The water table's height (drawing units, up from the creek's surface) at x:
 * a slope down to the creek that grows with the ground's store, less the cone
 * a well makes, with the creek holding the level under itself (an image well).
 */
export function tableHeight(x: number, weeks: number, pump: number): number {
  const dx = Math.max(0, x - XC);
  const store = C * reachInflow(weeks) * L0 * (1 - Math.exp(-dx / L0));
  const cone = M * pump * Math.log((dx + D) / Math.max(14, Math.abs(XW - x)));
  return store - cone;
}

/** The water table's slope at the creek's bank: positive when water runs into the creek. */
export function slopeAtCreek(weeks: number, pump: number): number {
  return (tableHeight(XC + 0.5, weeks, pump) - tableHeight(XC, weeks, pump)) / 0.5;
}

// What it is for: work out when a well turns a creek that gains water from the
// ground into one that loses it. Every moving line is LINE liters a second, so
// the reader sees the well take the creek's lines before it takes the creek.
export const valleyFigure = figure(['losing'], (ctx, t) => {
  let weeks = 10;
  let pump = 0;
  let flowed = 0;
  const level = () => 201 - (7 + 12 * Math.max(0, Math.min(1, (reachInflow(weeks) + exchange(weeks, pump)) / 120)));
  const table = (x: number) => Math.min(272, Math.max(surface(x) + 3, level() - tableHeight(x, weeks, pump)));
  const art: Stage = stage(ART_W, ART_H, (c) => paintValley(c, art, { weeks, pump, feeds: reachInflow(weeks), level: level(), table, run: flowed }), 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const { cream, pale } = LOOK;
  const over = 'rgba(6, 34, 46, 0.62)';
  const [works, green] = ['#eba9d3', NIGHT_GROUND];

  /** The balance under the rock: what the ground feeds the creek, falling week by week, against what the well takes. */
  const balance = (): SVGElement[] => {
    const a = axes(LOOK, { dusk: true, x: 40, y: 318, w: 348, h: 80, across: { from: 0, to: 16, marks: [[0, 'week 0'], 4, 8, 12, [16, '16']] }, up: { from: 0, to: 60, marks: [0, 20, 40, 60] } });
    const curve = Array.from({ length: 65 }, (_, i) => [i / 4, reachInflow(i / 4)] as const);
    const turn = 9 * Math.log(60 / Math.max(pump, 0.01));
    const gains = curve.filter(([w]) => w <= turn);
    return [
      cream(40, 308, 'Liters a second along this reach'),
      ...a.ground,
      ...(pump && gains.length > 1 ? [a.between(gains, [[0, pump], [Math.min(16, turn), pump]], green, 0.28)] : []),
      ...(pump && turn < 16 ? [a.between([[turn, pump], [16, pump]], [[turn, pump], ...curve.filter(([w]) => w > turn)], NIGHT.flow, 0.34)] : []),
      a.curve(curve, green, 2.4),
      a.curve([[0, pump], [16, pump]], works, 2.4),
      ...(pump && turn > 2 && turn < 15 ? [pale(a.X(turn), 334, 'losing from here', { anchor: turn > 11 ? 'end' : 'start', color: NIGHT.flow, edge: over }), rule(a.X(turn), 338, a.X(turn), a.Y(pump) - 3, NIGHT.flow, 1.2)] : []),
      rule(a.X(weeks), 318, a.X(weeks), 398, INK.cream, 1.2),
      a.dot(weeks, reachInflow(weeks), green, 4.6), a.dot(weeks, pump, works, 4.6),
    ];
  };

  const paint = () => {
    const net = exchange(weeks, pump);
    const B = reachInflow(weeks);
    art.paint();
    const season = weeks <= 2 ? 'Late spring' : weeks <= 7 ? 'Midsummer' : weeks <= 11 ? 'Late summer' : 'Early autumn, still dry';
    const edge = { edge: over };
    redraw(g,
      cream(12, 30, `Week ${weeks} without rain`, { as: 'title', ...edge }),
      pale(12, 47, season.toLowerCase(), edge),
      pale(388, 24, `each line is ${LINE} liters a second`, { anchor: 'end', ...edge }),
      cream(12, 72, `creek ${net >= 0 ? 'gains' : 'loses'} ${Math.round(Math.abs(net))} L/s`, { as: 'title', color: net >= 0 ? green : NIGHT.flow, ...edge }),
      cream(WELL, surface(WELL) - 29, pump ? `well: ${pump} L/s` : 'well, off', { anchor: 'middle', color: works, ...edge }),
      cream(390, Math.min(262, table(390) + 17), 'water table', { anchor: 'end', color: green, ...edge }),
      pale(390, ROCK_WORD, 'rock', { anchor: 'end', ...edge }),
      cream(BANK + 5, 167, 'creek', { color: NIGHT.water, ...edge }),
      ...balance(),
    );
    f.readout.textContent = pump === 0
      ? `${season}: the water table slopes down to the creek, and ${Math.round(B)} litres a second seep in along this reach. That is baseflow, falling week by week as the ground drains.`
      : net >= 0
        ? `${season}: the well takes ${pump} L/s out of the ${Math.round(B)} L/s the ground was sending to the creek. The creek still gains, but only ${Math.round(net)} L/s.`
        : `${season}: the well takes ${pump} L/s, more than the ${Math.round(B)} L/s the ground can supply. The water table now slopes away from the creek, and the creek loses ${Math.round(-net)} L/s to the ground.`;
    if (net < 0 && t.goal === 'losing') t.done();
  };
  const flow = stir(art.node, ctx, (dt) => { flowed += dt * 40; art.flow(); }, 5);
  const w = slider('Weeks without rain', 0, 16, 1, weeks, (v) => `${v}`, (v) => { weeks = v; paint(); flow.wake(); }, 'sun');
  const play = player(w, ctx, { seconds: 8 });
  const p = slider('Pumping', 0, 40, 1, pump, (v) => `${v} L/s`, (v) => { pump = v; paint(); flow.wake(); }, 'works');
  f.controls.append(play.node, w.node, p.node);
  paint();
  return f.node;
});
const ROCK_WORD = 292;

export const figures: Record<string, FigureFactory> = {
  'baseflow-pores': poresStill,
  'baseflow-darcy': darcyFigure,
  'baseflow-valley': valleyFigure,
};
