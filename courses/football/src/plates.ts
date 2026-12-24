// The field guide's plates (Didactics field-guide.ts): a playbook card for
// each lesson, drawn in code from the course's own figures, so a plate costs
// no image file. Four kinds:
//
// `play`: a play from plays/ (or one of the few line-ups below, LOCAL)
// frozen before the snap, every offensive assignment chalked in
// (models/playboard drawBoard), with what the lesson turns on marked: `ring`
// circles players in chalk (the blockers that win the count, the man left
// unblocked), `defense` draws the defenders' drops dashed in red, `zones`
// washes the grass each zone defender owns, as polygons of [x, y] in yards
// from the ball, `space` washes open grass in yellow ([x, y, half width,
// half height] in yards), `links` joins man defenders to their receivers,
// `lines` chalks a dashed line across the field at a depth, with its
// words ({ "y": 5, "label": "5 yards" }), and `throw` draws the ball's
// flight from [x, y] to [x, y]. `variant` picks one version of a play with
// several, and `view` ([x from, x to, y from, y to] in yards) frames it
// tighter than the board does.
//
// `still`: one of the course's stills, by name: `route-tree`, `gaps`,
// `personnel` (a personnel group against the package that meets it,
// `group` "21", "12", "11" or "10") and `fourth` (the best fourth-down
// choice from every spot, the map from figures/fourth.ts).
//
// `field`: the whole field from above (as figures/field.ts draws it), with
// one thing marked by `show`: "downs" (the line of scrimmage and the line
// to gain), "hashes" (the hash marks and a ball brought in to one), or
// "posts" (the goalposts on the goal line before 1974 and on the end line
// since).
//
// `chart`: a timeline or scale chart (didactics/charts) from the lesson's
// own data: `chart` names which, the rest are that chart's options.
//
// The look is the course's own (figures/kit.ts): chalk on turf from nearly
// overhead, blue offense, red defense, a white ring on the man to watch;
// charts and the map on paper.

import { svg } from 'didactics/dom';
import { charts } from 'didactics/charts';
import { testContext } from 'didactics/figure';
import type { PlateDrawing } from 'didactics/field-guide';
import { label } from 'didactics/draw';
import { drawBoard, viewOf } from 'playboard/draw';
import { firstMoment, withVariant, type Play } from 'playboard/play';
import { PAPER, sheet } from '../../../models/diagram-art/src/sheet';
import { words } from '../../../models/diagram-art/src/type';
import { COL } from './figures/kit';
import { def, lineup, off } from './figures/lineups';
import { PERSONNEL } from './figures/formation';
import { routeTreeStill } from './figures/routes';
import { gapsStill } from './figures/gaps';
import { bestMap, CHOICES, COLORS, MAP, mx, NAMES } from './figures/fourth';
import { PLAYS } from './plays';
import { emptySave } from './store';

type Pt = readonly [number, number];
const pts = (v: unknown): Pt[][] => (Array.isArray(v) ? v.filter(Array.isArray).map((z) => (z as unknown[]).filter(Array.isArray).map((p) => [Number((p as unknown[])[0]), Number((p as unknown[])[1])] as const)) : []);
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);

/** Line-ups drawn only for a plate, where a lesson has no play of its own on the board. */
const LOCAL: Readonly<Record<string, Play>> = {
  // The Ice Bowl's last play: a wedge at the goal line, the center and right
  // guard driving one tackle back together, the quarterback keeping behind them.
  'goal-wedge': {
    ...lineup('goal-wedge', [
      off('LT', 'LT', -3.6, -1, [[-3.6, 0.2, 0.6]]),
      off('LG', 'LG', -1.8, -1, [[-1.8, 0.2, 0.6]]),
      off('C', 'C', 0, -1, [[0.9, 0.5, 0.6]]),
      off('RG', 'RG', 1.8, -1, [[1.3, 0.7, 0.6]]),
      off('RT', 'RT', 3.6, -1, [[3.6, 0.2, 0.6]]),
      off('TE', 'Y', 5.4, -1, [[5.4, 0.2, 0.6]]),
      off('QB', 'QB', 0, -2.2, [[1.1, -0.6, 0.5], [1.1, 2.6, 1.2]]),
      off('FB', 'FB', 0, -5, [[0.4, -1.8, 0.8]]),
      off('HB', 'HB', 0, -7),
      def('E1', 'E', -5.4, 1), def('T1', 'T', -2.4, 1), { ...def('T2', 'T', 1.1, 1), key: true }, def('E2', 'E', 4.6, 1),
      def('L1', 'L', -3, 3.4), def('L2', 'L', 0, 3.4), def('L3', 'L', 3.2, 3.4),
      def('C1', 'C', -9, 1.6), def('C2', 'C', 9, 1.6),
    ], [-10, 10, -8, 6]),
    ball: [{ t: 0, to: 'QB' }],
    goal: 1.5,
  },
  // A lateral judged by the yard lines: the thrower on the right sends the
  // ball back across the field to a teammate level with him or behind him.
  lateral: {
    ...lineup('lateral', [
      off('T', 'TE', 3, 0),
      off('R', 'WR', -13, -1.2, [[-13, 0.5, 0.9], [-16, 13, 2.6]]),
      off('B1', 'B', -3, -2.5, [[-7, 3, 1.2]]),
      off('B2', 'B', -8, -3, [[-13, 4, 1.2]]),
      def('K1', 'K', 11, 7, [[6, 2, 1]]), def('K2', 'K', 6, 9, [[4, 3, 1]]), def('K3', 'K', 0, 9, [[1.5, 3.5, 1]]),
      def('K4', 'K', -2, 10), def('K5', 'K', -9, 11),
    ], [-20, 20, -6, 14]),
    ball: [{ t: 0, to: 'T' }],
  },
};

const play: PlateDrawing = (o) => {
  const base = PLAYS[String(o.play)] ?? LOCAL[String(o.play)];
  if (!base) throw new Error(`No play ${String(o.play)}`);
  const chosen = withVariant(base, typeof o.variant === 'string' ? o.variant : undefined);
  // A tighter view than the board's, where a plate is about the snap and not the whole run.
  const view = Array.isArray(o.view) && o.view.length === 4 ? (o.view.map(Number) as unknown as Play['view']) : undefined;
  const p = view ? { ...chosen, view } : chosen;
  const into = svg('svg', { role: 'img', 'aria-label': p.title }) as SVGSVGElement;
  const space = Array.isArray(o.space) ? o.space.filter((e): e is number[] => Array.isArray(e) && e.length === 4).map((e) => e.map(Number) as unknown as readonly [number, number, number, number]) : [];
  const links = Array.isArray(o.links) ? o.links.filter((e): e is unknown[] => Array.isArray(e) && e.length === 2).map((e) => [String(e[0]), String(e[1])] as const) : [];
  drawBoard(into, p, firstMoment(p), COL, { clock: false, ringed: strs(o.ring), zones: pts(o.zones), space, links });
  const v = viewOf(p);
  const players = into.querySelector('.pb-players');
  if (o.defense === true) {
    const drops = svg('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    for (const d of p.players) {
      if (d.side !== 'defense' || d.path.length < 2) continue;
      const line = d.path.map((k, i) => `${i ? 'L' : 'M'}${v.px(k[0]).toFixed(1)},${v.py(k[1]).toFixed(1)}`).join(' ');
      const [ex, ey] = d.path[d.path.length - 1];
      drops.append(
        svg('path', { d: line, stroke: d.key ? COL.chalk : COL.defense, 'stroke-width': d.key ? 2.6 : 2.2, 'stroke-dasharray': '5 3' }),
        svg('circle', { cx: v.px(ex), cy: v.py(ey), r: 2.6, fill: d.key ? COL.chalk : COL.defense }));
    }
    // Under the players, over the grass and the offense's chalk.
    into.insertBefore(drops, players);
  }
  if (Array.isArray(o.lines)) {
    const g = svg('g');
    for (const raw of o.lines) {
      const m = (raw ?? {}) as Record<string, unknown>;
      const y = v.py(Number(m.y));
      g.append(svg('line', { x1: 0, x2: v.w, y1: y, y2: y, stroke: COL.chalk, 'stroke-width': 2, 'stroke-dasharray': '7 5', opacity: 0.9 }));
      if (typeof m.label === 'string') g.append(label(v.w - 8, y - 6, m.label, { anchor: 'end', bold: true, fill: COL.chalk }));
    }
    into.insertBefore(g, players);
  }
  if (Array.isArray(o.throw) && o.throw.length === 2) {
    // The ball's flight, in the ball's gold.
    const [[x1, y1], [x2, y2]] = pts([o.throw])[0];
    const [ax, ay, bx, by] = [v.px(x1), v.py(y1), v.px(x2), v.py(y2)];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const [ux, uy] = [(bx - ax) / len, (by - ay) / len];
    const [ex, ey] = [bx - ux * 12, by - uy * 12];
    into.insertBefore(svg('g', {},
      svg('path', { d: `M${ax + ux * 11} ${ay + uy * 11}L${ex} ${ey}`, stroke: COL.ball, 'stroke-width': 2.6, 'stroke-dasharray': '6 4', fill: 'none' }),
      svg('path', { d: `M${ex + ux * 2} ${ey + uy * 2}L${ex - ux * 9 - uy * 5.5} ${ey - uy * 9 + ux * 5.5}L${ex - ux * 9 + uy * 5.5} ${ey - uy * 9 - ux * 5.5}Z`, fill: COL.ball }),
    ), players);
  }
  return into;
};

// ---- Stills ------------------------------------------------------------------

/** A personnel group lined up against the package that usually meets it, the men that package adds ringed. */
function personnel(group: string): Element {
  const g = PERSONNEL.find((x) => x.name === group) ?? PERSONNEL[2];
  const VIEW = [-16, 16, -8.5, 14.5] as const;
  const p = lineup(g.name, [...g.offense(), ...g.defense()], VIEW);
  const added = p.players.filter((x) => x.id === 'N' || x.id === 'D').map((x) => x.id);
  const inner = svg('svg') as SVGSVGElement;
  drawBoard(inner, p, 0, COL, { clock: false, ringed: added });
  const v = viewOf(p);
  inner.setAttribute('width', String(v.w));
  inner.setAttribute('height', String(v.h));
  const [backs, ends] = [...g.name].map(Number);
  const count = (n: number, one: string) => `${n || 'no'} ${one}${n === 1 ? '' : 's'}`;
  const pack = ['against the base defense', 'against nickel: a fifth defensive back, N', 'against dime: N and D, a fifth and sixth'][added.length];
  const outer = svg('svg', { viewBox: `0 0 ${v.w} ${v.h + 76}`, role: 'img', 'aria-label': `${g.name} personnel` }) as SVGSVGElement;
  const big = { style: 'font-size:16px' }, mid = { style: 'font-size:13.5px' };
  inner.setAttribute('y', '42');
  outer.append(
    label(v.w / 2, 17, `${g.name}: ${count(backs, 'back')}, ${count(ends, 'tight end')}, ${5 - backs - ends} receivers`, { anchor: 'middle', bold: true, fill: COL.offense, attrs: big }),
    label(v.w / 2, 35, 'the digits count backs, then tight ends', { anchor: 'middle', soft: true, attrs: mid }),
    inner,
    label(v.w / 2, v.h + 66, pack, { anchor: 'middle', bold: true, fill: COL.defense, attrs: big }),
  );
  return outer;
}

/** The best fourth-down choice from every spot and distance (figures/fourth.ts). */
function fourth(): Element {
  const [W, H, UP] = [400, 182, 140];
  const art = sheet(W, H, ...PAPER);
  const ink = (x: number, y: number, text: string, s: Parameters<typeof words>[3] = {}) => words(x, y, text, { edge: 'none', color: COL.ink, ...s });
  const soft = (x: number, y: number, text: string, anchor: 'start' | 'middle' | 'end' = 'middle') => ink(x, y, text, { as: 'note', anchor, color: COL.soft });
  const map = svg('g', { transform: `translate(0 ${-UP})` });
  map.append(
    bestMap(),
    soft(MAP.x - 8, MAP.y + 10, '10 to go', 'end'), soft(MAP.x - 8, MAP.y + MAP.h, '1 to go', 'end'),
    ...([[20, 'own 20', 'start'], [50, 'midfield', 'middle'], [80, 'opp 20', 'middle']] as const).map(([yard, name, anchor]) => soft(mx(yard), MAP.y + MAP.h + 15, name, anchor)),
    soft(MAP.x + MAP.w, MAP.y + MAP.h + 15, 'goal', 'end'),
  );
  art.svg.append(
    ink(12, 21, 'The best choice by expected points', { as: 'title' }),
    map,
    ...CHOICES.flatMap((c, i) => [svg('rect', { x: 92 + i * 100, y: H - 17, width: 11, height: 11, rx: 2, fill: COLORS[c] }), soft(108 + i * 100, H - 7, NAMES[c].toLowerCase(), 'start')]),
  );
  return art.node;
}

const STILLS: Readonly<Record<string, (o: Record<string, unknown>) => Element>> = {
  'route-tree': () => routeTreeStill().node,
  gaps: () => gapsStill().node,
  personnel: (o) => personnel(String(o.group ?? '11')),
  fourth: () => fourth(),
};

const still: PlateDrawing = (o) => {
  const draw = STILLS[String(o.still)];
  if (!draw) throw new Error(`No still ${String(o.still)}`);
  return draw(o);
};

// ---- The field ---------------------------------------------------------------

/** The field's corner on the sheet, and the field's width on it. */
const [FX, FY, FW] = [14, 44, 396];
/** NFL hash marks: 70 ft 9 in in from each sideline. */
const HASH = 70.75 / 3;

const field: PlateDrawing = (o) => {
  const show = String(o.show ?? 'downs');
  // The part of the field drawn, in yards: along from the left goal line (end zones -10 to 0 and 100 to 110), and across from the top sideline.
  const [x0, x1, y0, y1] = show === 'posts' ? [67, 112, 13, 40.33] : [-10, 110, 0, 53.33];
  const S = FW / (x1 - x0);
  const fx = (yd: number) => (yd - x0) * S;
  const fy = (yd: number) => (yd - y0) * S;
  const ox = (yd: number) => FX + fx(yd);
  const oy = (yd: number) => FY + fy(yd);
  const fh = (y1 - y0) * S;
  const [W, H] = [FX * 2 + FW, FY + fh + 30];
  const art = sheet(W, H, ...PAPER);
  const add = (...e: SVGElement[]) => art.svg.append(...e);
  const ink = (x: number, y: number, text: string, s: Parameters<typeof words>[3] = {}) => words(x, y, text, { edge: 'none', color: COL.ink, ...s });
  const ln = (xa: number, ya: number, xb: number, yb: number, stroke: string, w: number, more: Record<string, string | number> = {}) => svg('line', { x1: xa, y1: ya, x2: xb, y2: yb, stroke, 'stroke-width': w, ...more });
  // The grass, in a window of its own that cuts off what lies outside it.
  const turf = svg('svg', { x: FX, y: FY, width: FW, height: fh }) as SVGSVGElement;
  const put = (...e: SVGElement[]) => turf.append(...e);
  put(svg('rect', { x: fx(-10), y: fy(0), width: 120 * S, height: 53.33 * S, fill: COL.turf }));
  for (let yd = 0; yd < 100; yd += 10) put(svg('rect', { x: fx(yd + 5), y: fy(0), width: 5 * S, height: 53.33 * S, fill: COL.turf2 }));
  for (const e of [-10, 100]) put(svg('rect', { x: fx(e), y: fy(0), width: 10 * S, height: 53.33 * S, fill: COL.offense, 'fill-opacity': 0.55 }));
  for (let yd = 0; yd <= 100; yd += 5) put(ln(fx(yd), fy(0), fx(yd), fy(53.33), COL.chalk, yd % 50 === 0 ? 2 : 1, { 'stroke-opacity': 0.8 }));
  const hashes = show === 'hashes';
  for (let yd = 1; yd < 100; yd++) {
    if (yd % 5 === 0) continue;
    for (const h of [HASH, 53.33 - HASH]) put(ln(fx(yd), fy(h) - (hashes ? 2.6 : 1.6), fx(yd), fy(h) + (hashes ? 2.6 : 1.6), COL.chalk, hashes ? 1.6 : 0.8, { 'stroke-opacity': hashes ? 1 : 0.7 }));
  }
  for (let yd = 10; yd < 100; yd += 10) {
    const n = String(yd <= 50 ? yd : 100 - yd);
    const [top, bottom] = [Math.max(9, y0 + 3.5), Math.min(44.33, y1 - 2.5)];
    put(ink(fx(yd), fy(top) + 4, n, { as: 'note', anchor: 'middle', color: '#ffffff' }), ink(fx(yd), fy(bottom) + 4, n, { as: 'note', anchor: 'middle', color: '#ffffff' }));
  }
  put(svg('rect', { x: fx(-10), y: fy(0), width: 120 * S, height: 53.33 * S, fill: 'none', stroke: COL.chalk, 'stroke-width': 2 }));
  const ball = (x: number, y: number) => svg('ellipse', { cx: x, cy: y, rx: 4.6, ry: 3, fill: '#8a4b22', stroke: '#ffffff', 'stroke-width': 1 });
  // Goalposts from above: the crossbar across the middle, 18 ft 6 in wide.
  const posts = (x: number, ghost = false) => ln(x, fy(26.67 - 3.08), x, fy(26.67 + 3.08), ghost ? '#f6dc8f' : COL.ball, (ghost ? 0.75 : 1) * Math.max(4, S * 0.6), ghost ? { 'stroke-dasharray': '5 4' } : { 'stroke-linecap': 'round' });
  const below = FY + fh + 19;
  if (show === 'downs') {
    put(
      posts(fx(-10)), posts(fx(110)),
      ln(fx(25), fy(0), fx(25), fy(53.33), COL.los, 2.6),
      ln(fx(35), fy(0), fx(35), fy(53.33), COL.first, 2.6),
      ball(fx(25) - 3, fy(26.67)),
      svg('path', { d: `M${fx(25) + 3} ${fy(26.67)}H${fx(35) - 6}`, stroke: '#ffffff', 'stroke-width': 1.6, fill: 'none' }),
      svg('path', { d: `M${fx(35) - 1} ${fy(26.67)}l-7 -4v8z`, fill: '#ffffff' }),
    );
    add(
      ink(ox(25) - 4, FY - 10, 'line of scrimmage', { as: 'name', anchor: 'end', color: COL.offense }),
      ink(ox(35) + 4, FY - 10, 'line to gain, 10 yards on', { as: 'name', color: '#8a6d00' }),
      ln(ox(25), FY - 6, ox(25), FY, COL.ink, 1), ln(ox(35), FY - 6, ox(35), FY, COL.ink, 1),
      ink(W / 2, below, 'four downs to reach it, or the ball goes over', { as: 'note', anchor: 'middle', color: COL.soft }),
    );
  } else if (hashes) {
    // A play ends near the sideline; the next starts on the nearer hash.
    const [ex, ey] = [fx(62), fy(51.6)];
    const hy = fy(53.33 - HASH);
    put(
      posts(fx(-10)), posts(fx(110)),
      svg('circle', { cx: ex, cy: ey, r: 3.2, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.4, 'stroke-dasharray': '2 1.6' }),
      svg('path', { d: `M${ex} ${ey - 5}V${hy + 9}`, stroke: '#ffffff', 'stroke-width': 1.8, fill: 'none' }),
      svg('path', { d: `M${ex} ${hy + 5}l-4 7h8z`, fill: '#ffffff' }),
      ball(ex, hy),
    );
    add(
      ink(ox(30), FY - 10, 'hash marks, a row each side of the middle', { as: 'name', anchor: 'middle', color: COL.ink }),
      ln(ox(30), FY - 6, ox(30), oy(HASH) - 3, COL.ink, 1),
      ink(W / 2, below, 'a play ending near the sideline restarts on the nearer hash', { as: 'note', anchor: 'middle', color: COL.soft }),
    );
  } else if (show === 'posts') {
    const top = fy(26.67 - 3.08);
    put(
      posts(fx(100), true), posts(fx(110)),
      // Ten yards between them, marked across the end zone.
      svg('path', { d: `M${fx(100) + 3} ${fy(26.67 + 7)}H${fx(110) - 3}`, stroke: '#ffffff', 'stroke-width': 1.6 }),
      ln(fx(100) + 3, fy(26.67 + 7) - 4, fx(100) + 3, fy(26.67 + 7) + 4, '#ffffff', 1.6), ln(fx(110) - 3, fy(26.67 + 7) - 4, fx(110) - 3, fy(26.67 + 7) + 4, '#ffffff', 1.6),
      ink(fx(105), fy(26.67 + 7) + 18, '10 yd', { as: 'name', anchor: 'middle', color: '#ffffff' }),
    );
    add(
      ink(ox(100) - 8, FY - 10, 'on the goal line, 1933 to 1973', { as: 'name', anchor: 'end', color: COL.soft }),
      ln(ox(100) - 6, FY - 6, ox(100), FY + top - 6, COL.soft, 1),
      ink(ox(110) - 8, below, 'on the end line since 1974', { as: 'name', anchor: 'end', color: COL.ink }),
      ln(ox(110) - 6, below - 13, ox(110), FY + fy(26.67 + 3.08) + 6, COL.ink, 1),
    );
  }
  art.svg.insertBefore(turf, art.svg.firstChild);
  return art.node;
};

// ---- Charts ------------------------------------------------------------------

const CHARTS = charts({ palette: COL });

const chart: PlateDrawing = (o) => {
  const kind = String(o.chart) as keyof typeof CHARTS;
  const draw = CHARTS[kind];
  if (!draw || (kind !== 'timeline' && kind !== 'scale')) throw new Error(`No chart ${String(o.chart)}`);
  const problems = draw.options?.(o) ?? [];
  if (problems.length) throw new Error(problems.join('; '));
  return draw(testContext(emptySave()), undefined, o).node;
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { play, still, field, chart };
