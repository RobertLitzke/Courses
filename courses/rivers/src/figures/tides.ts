// Lesson 8, Two tides a day: the Moon's pull at points round the Earth less
// its pull at the centre (what is left raises two bulges), the Earth turning
// under the bulges (a still), and a month of the Sun's and Moon's bulges
// adding at new and full moon and partly cancelling at the quarters.

import { svg } from 'didactics/dom';
import { arrow, redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, guessFirst, pick, player, slider } from './kit';
import { INK, LOOK, type Pt } from './look';
import { box, DASH, key, patch, rule, run } from './pieces';

const W = 400;
const TAU = 2 * Math.PI;

// ---- The numbers ------------------------------------------------------------------------------

/** Masses (kg) and mean distances from the Earth (m), and the Earth's radius and gravity. */
export const SKY = {
  G: 6.674e-11,
  moon: { mass: 7.342e22, distance: 3.844e8 },
  sun: { mass: 1.989e30, distance: 1.496e11 },
  earthRadius: 6.371e6,
  g: 9.81,
} as const;

/** A body's pull on the Earth's centre, m/s². */
export const pullAt = (b: { mass: number; distance: number }) => (SKY.G * b.mass) / b.distance ** 2;

/** The biggest tide-raising pull (under the body, or opposite it), m/s²: about 2 G M a / d³. */
export const tideRaising = (b: { mass: number; distance: number }) => (2 * SKY.G * b.mass * SKY.earthRadius) / b.distance ** 3;

/** The Sun's tide-raising pull over the Moon's: a bit under half. */
export const sunShare = () => tideRaising(SKY.sun) / tideRaising(SKY.moon);

/**
 * The Moon's pull at a point on the Earth's surface less its pull at the
 * Earth's centre, worked out exactly (not the small-angle formula). The point
 * is at angle `theta` from the line to the Moon, the Moon `d` Earth radii
 * away; units are the Moon's pull at one Earth radius. Returns the vector
 * [toward the Moon, across], and its part straight up from the ground.
 */
export function leftover(theta: number, d = 60.3): { x: number; y: number; up: number } {
  const px = Math.cos(theta);
  const py = Math.sin(theta);
  const dx = d - px;
  const dy = -py;
  const r3 = Math.hypot(dx, dy) ** 3;
  const x = dx / r3 - 1 / (d * d);
  const y = dy / r3;
  return { x, y, up: x * px + y * py };
}

/** The days from one new moon to the next. */
export const MONTH = 29.53;

/** How far the Moon is round from the Sun, as seen from the Earth, `day` days after new moon (radians). */
export const elongation = (day: number) => (TAU * day) / MONTH;

/**
 * The range of the tide (high water to low) on `day` days after new moon, as
 * a share of the range the Moon raises alone: the two bulges add when they
 * line up and partly cancel when they lie at right angles. √(1 + s² + 2s cos 2φ).
 */
export function springNeap(day: number, s = sunShare()): number {
  const p = elongation(day);
  return Math.sqrt(1 + s * s + 2 * s * Math.cos(2 * p));
}

/** Hours in the M2 and S2 tides: half a lunar day, and half a solar day. */
export const HALF_LUNAR_DAY = 12.42;

/** The tide at a place on the equator, `hours` after a new moon at which it was high, as a share of the Moon's own tide. */
export function tideAt(hours: number, s = sunShare()): number {
  return Math.cos((TAU * hours) / HALF_LUNAR_DAY) + s * Math.cos((TAU * hours) / 12);
}

// ---- A difference in pull ---------------------------------------------------------------------

const TWELVE = [...Array(12).keys()].map((i) => (i * TAU) / 12);

/** The Earth seen from over the North Pole: plain land under a chart's own graticule. */
function polar(cx: number, cy: number, r: number): SVGElement {
  const spokes = TWELVE.map((a) => `M${cx},${cy}L${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`).join('');
  return svg('g', {},
    svg('circle', { cx, cy, r, fill: '#d3dccb' }),
    ...[1 / 3, 2 / 3].map((k) => svg('circle', { cx, cy, r: r * k, fill: 'none', stroke: INK.ink, 'stroke-width': 0.8, opacity: 0.22 })),
    svg('path', { d: spokes, stroke: INK.ink, 'stroke-width': 0.8, opacity: 0.16 }),
    svg('circle', { cx, cy, r, fill: 'none', stroke: INK.ink, 'stroke-width': 1.3 }));
}

/** A line round (cx, cy) whose distance out is `out(angle)`. */
const round = (cx: number, cy: number, out: (a: number) => number): Pt[] =>
  Array.from({ length: 97 }, (_, i) => { const a = (i * TAU) / 96; return [cx + out(a) * Math.cos(a), cy - out(a) * Math.sin(a)] as const; });

/** Water round the Earth: a wash, darker where it stands above its undisturbed level, and that level dashed. */
function shell(cx: number, cy: number, level: number, out: (a: number) => number): SVGElement[] {
  return [
    patch(round(cx, cy, out), COL.salt, 0.24),
    patch([...round(cx, cy, (a) => Math.max(level, out(a))), ...round(cx, cy, () => level).reverse()], COL.salt, 0.3),
    run(round(cx, cy, () => level), INK.ink, 0.9, { 'stroke-dasharray': '3 3', opacity: 0.55 }),
    run(round(cx, cy, out), COL.salt, 2.4),
  ];
}

/** The Moon, lit from the left where the Sun is. */
const moonDisc = (x: number, y: number, r: number): SVGElement => svg('g', {},
  svg('circle', { cx: x, cy: y, r, fill: '#4b4766' }),
  svg('path', { d: `M${x},${y - r} A${r} ${r} 0 0 0 ${x},${y + r} Z`, fill: '#fbf8ea' }),
  svg('circle', { cx: x, cy: y, r, fill: 'none', stroke: COL.moon, 'stroke-width': 1.5 }));

const VIEWS = ['The Moon’s pull', 'Minus the pull at the center', 'What is left'] as const;

export const pullFigure = figure(['left'], (_ctx, t) => {
  const f = LOOK.frame(W, 236, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  const violet = LOOK.deep(COL.moon);
  let view = 0;
  const [cx, cy, R, D] = [156, 130, 68, 60.3];
  const paint = () => {
    const left = view === 2;
    const parts: SVGElement[] = [
      ...shell(cx, cy, R + 12, (a) => R + 12 + (left ? 9 * Math.cos(2 * a) : 0)),
      polar(cx, cy, R),
      svg('circle', { cx: 366, cy, r: 13, fill: '#e4def3', stroke: COL.moon, 'stroke-width': 1.5 }),
      ink(392, cy + 32, 'Moon', { anchor: 'end', color: violet }),
      soft(392, cy + 47, '60 Earth radii away,', { anchor: 'end' }), soft(392, cy + 61, 'not to scale', { anchor: 'end' }),
    ];
    const pullLen = 46;
    const centre = 1 / (D * D);
    // The biggest leftover, under the Moon, sets the scale of the leftover arrows.
    const scale = 36 / leftover(0, D).x;
    for (const th of TWELVE) {
      const x = cx + R * Math.cos(th);
      const y = cy - R * Math.sin(th);
      const lo = leftover(th, D);
      // The pull itself, toward the Moon: almost the same everywhere.
      const px = (lo.x + centre) * D * D;
      const py = lo.y * D * D;
      if (left) parts.push(arrow(x, y, x + scale * lo.x, y - scale * lo.y, violet, 2.6));
      else {
        parts.push(arrow(x, y, x + pullLen * px, y - pullLen * py, view ? '#ab9bd3' : violet, 2.2));
        if (view) parts.push(arrow(x, y, x - pullLen, y, INK.ink, 1.8));
      }
      parts.push(svg('circle', { cx: x, cy: y, r: 2.8, fill: INK.ink }));
    }
    if (!left) parts.push(arrow(cx, cy, cx + pullLen, cy, violet, 2.2), soft(cx - 8, cy + 18, 'center', { anchor: 'middle' }));
    parts.push(svg('circle', { cx, cy, r: 3.2, fill: INK.ink }), ink(12, 24, VIEWS[view], { as: 'title', color: violet }));
    const more = Math.round(100 * (D * D / (D - 1) ** 2 - 1));
    if (view === 0 && open()) parts.push(ink(266, 84, `${more}% stronger`), soft(266, 99, 'on the near side'), ink(12, 214, `${more}% weaker`), soft(12, 229, 'on the far side'));
    if (view === 1) parts.push(soft(12, 42, 'Black: the center’s pull, taken away at every point'));
    if (left) parts.push(soft(12, 42, `Drawn ${Math.round((scale * centre) / pullLen)} times longer than the pull arrows`), soft(12, 229, 'dashed: the water with no Moon'));
    redraw(g, ...parts);
    if (!open()) return;
    f.readout.textContent = view === 0
      ? 'The Moon pulls every point toward it, a little harder on the near side (closer) and a little less on the far side. The differences are only about 3% either way, too small to see at this scale.'
      : view === 1
        ? 'The whole Earth falls round the Moon as if pulled at its center. Take that shared pull (black) away from each point, and only the differences remain.'
        : 'What is left points away from the Earth’s center on both the near and the far side, and inward round the middle. The ocean is stretched into two bulges, one under the Moon and one opposite it.';
    if (left) t.done();
  };
  const views = pick(VIEWS, 0, (i) => { view = i; paint(); });
  f.controls.append(views.node);
  const open = guessFirst(t, f, {
    ask: 'Take away the pull the whole Earth feels at its center. On the side of the Earth facing away from the Moon, which way is the water left being pulled?',
    options: ['Toward the Moon, a little', 'Away from the Moon', 'Nowhere: it all cancels'],
    answer: 1,
    sliders: [],
    buttons: views.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- The Earth turns under the bulges (a still) -----------------------------------------------

export const turnStill = () => {
  const s = LOOK.still(W, 286);
  const { ink, soft } = LOOK;
  const violet = LOOK.deep(COL.moon);
  const [cx, cy, R] = [190, 152, 62];
  const place = (a: number, name: string, when: string, x: number, y: number, anchor: 'start' | 'middle' | 'end'): SVGElement[] => [
    svg('circle', { cx: cx + R * Math.cos(a), cy: cy - R * Math.sin(a), r: 5, fill: INK.ink, stroke: '#ffffff', 'stroke-width': 1.5 }),
    ink(x, y, name, { anchor }), soft(x, y + 15, when, { anchor }),
  ];
  // The Earth turns anticlockwise seen from above the North Pole.
  const turn: Pt[] = [];
  for (let a = -0.9; a <= 3.5; a += 0.1) turn.push([cx + 34 * Math.cos(a), cy - 34 * Math.sin(a)]);
  const [p1, p2] = turn.slice(-2);
  // A day on, the Moon has moved about 13 degrees round its orbit.
  const [far, on] = [178, (13 * Math.PI) / 180];
  const later: Pt = [cx + far * Math.cos(on), cy - far * Math.sin(on)];
  s.svg.append(
    ...shell(cx, cy, R + 11, (a) => R + 11 + 9 * Math.cos(2 * a)),
    polar(cx, cy, R),
    run(turn, INK.ink, 1.8), arrow(p1[0], p1[1], p2[0], p2[1], INK.ink, 1.8),
    soft(cx, cy + 5, 'turns', { anchor: 'middle' }),
    svg('circle', { cx: later[0], cy: later[1], r: 11, fill: 'none', stroke: COL.moon, 'stroke-width': 1.3, 'stroke-dasharray': '3 3' }),
    soft(394, later[1] - 20, 'a day later', { anchor: 'end' }),
    svg('circle', { cx: cx + far, cy, r: 12, fill: '#e4def3', stroke: COL.moon, 'stroke-width': 1.5 }),
    ink(394, cy + 30, 'to the Moon', { anchor: 'end', color: violet }),
    ...place(0, 'High water', '0 h', cx + R + 27, cy - 26, 'start'),
    ...place(Math.PI / 2, 'Low water', '6 h 12 min', cx, cy - R - 34, 'middle'),
    ...place(Math.PI, 'High water', '12 h 25 min', cx - R - 27, cy - 6, 'end'),
    ...place(-Math.PI / 2, 'Low water', '18 h 37 min', cx, cy + R + 26, 'middle'),
    ink(12, 24, 'Looking down on the North Pole', { as: 'title' }),
    soft(12, 276, 'Back to high water after 24 h 50 min: the Moon has moved on'),
  );
  return { node: s.node };
};

// ---- Spring and neap --------------------------------------------------------------------------

const phaseName = (day: number): string => {
  const near = (d: number) => Math.abs(day - d) <= 1;
  if (near(0) || near(MONTH)) return 'New moon';
  if (near(MONTH / 4)) return 'First quarter';
  if (near(MONTH / 2)) return 'Full moon';
  if (near((3 * MONTH) / 4)) return 'Last quarter';
  if (day < MONTH / 4) return 'Waxing crescent';
  if (day < MONTH / 2) return 'Waxing gibbous';
  if (day < (3 * MONTH) / 4) return 'Waning gibbous';
  return 'Waning crescent';
};

/** The Moon's face as we see it at a share of the month: new, first quarter (lit on the right), full, last quarter. */
const face = (x: number, y: number, quarter: number): SVGElement => svg('g', {},
  svg('circle', { cx: x, cy: y, r: 6, fill: quarter === 2 ? '#fbf8ea' : '#4b4766' }),
  ...(quarter % 2 ? [svg('path', { d: `M${x},${y - 6} A6 6 0 0 ${quarter === 1 ? 1 : 0} ${x},${y + 6} Z`, fill: '#fbf8ea' })] : []),
  svg('circle', { cx: x, cy: y, r: 6, fill: 'none', stroke: INK.ink, 'stroke-width': 1 }));

export const monthFigure = figure(['month'], (ctx, t) => {
  const f = LOOK.frame(W, 330, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  const [violet, gold, sea] = [LOOK.deep(COL.moon), LOOK.deep(COL.sun), LOOK.deep(COL.salt)];
  let day = 0;
  const s = sunShare();
  const A = axes(LOOK, { x: 34, y: 218, w: 350, h: 72, across: { from: 0, to: MONTH, marks: [0, 7, 14, 21, 28], name: 'days after new moon' }, up: { from: -1.6, to: 1.6, marks: [[-1, '−1'], [0, '0'], [1, '1']] } });
  const paint = () => {
    const [cx, cy, R, orbit] = [116, 88, 38, 76];
    const phi = elongation(day);
    // The Sun is far to the left; the Moon starts between us and it (new moon) and goes round anticlockwise.
    const [lamS, lamM] = [Math.PI, Math.PI + phi];
    const [mean, k] = [R + 15, 9.5];
    const ofMoon = (a: number) => k * Math.cos(2 * (a - lamM));
    const ofSun = (a: number) => k * s * Math.cos(2 * (a - lamS));
    const parts: SVGElement[] = [
      svg('circle', { cx, cy, r: orbit, fill: 'none', stroke: INK.ink, 'stroke-width': 0.8, opacity: 0.35 }),
      ...shell(cx, cy, mean, (a) => mean + ofMoon(a) + ofSun(a)),
      polar(cx, cy, R),
      run(round(cx, cy, (a) => mean + ofMoon(a)), violet, 1.6, DASH), run(round(cx, cy, (a) => mean + ofSun(a)), gold, 1.6, DASH),
      moonDisc(cx + orbit * Math.cos(lamM), cy - orbit * Math.sin(lamM), 9),
      arrow(38, 164, 10, 164, gold, 2.4), ink(10, 183, 'to the Sun', { color: gold }),
    ];
    const ratio = springNeap(day, s);
    const kind = ratio > 1.3 ? 'spring tides' : ratio < 0.7 ? 'neap tides' : ratio > 1 ? 'toward springs' : 'toward neaps';
    const seen = open();
    if (seen) {
      const per = 100;
      parts.push(
        ink(222, 28, phaseName(day), { as: 'title' }), soft(222, 45, `day ${day.toFixed(1)}`),
        ink(222, 70, `Range ${ratio.toFixed(2)} ×`, { color: sea }), ink(384, 70, kind, { anchor: 'end' }), soft(222 + per, 107, 'the Moon’s alone', { anchor: 'middle' }),
        box(222, 78, 1.5 * per, 10, '#ffffff', { opacity: 0.6 }), box(222, 78, ratio * per, 10, sea), rule(222 + per, 74, 222 + per, 94, violet, 1.6, { 'stroke-dasharray': '3 2' }),
        ...key(222, 143, 'Moon’s bulge', violet, { dash: true }), ...key(222, 160, 'Sun’s bulge', gold, { dash: true }), ...key(222, 177, 'the two added', sea, { line: true }),
      );
    }
    // The tide at one place through the month, drawn up to today.
    parts.push(...A.ground, soft(384, 197, 'Tide on the equator', { anchor: 'end' }), ...[0, 1, 2, 3, 4].map((q) => face(A.X((q * MONTH) / 4), 209, q % 4)),
      ...[1, -1].map((v) => rule(A.X(0), A.Y(v), A.X(MONTH), A.Y(v), violet, 1.2, { 'stroke-dasharray': '3 3' })));
    const curve: Pt[] = [];
    for (let h = 0; h <= day * 24; h += 0.75) curve.push([h / 24, tideAt(h, s)]);
    if (curve.length > 1) parts.push(A.curve(curve, sea, 1.3));
    parts.push(rule(A.X(day), 218, A.X(day), 290, INK.ink, 1.2), A.dot(day, tideAt(day * 24, s), sea, 4));
    redraw(g, ...parts);
    if (!seen) return;
    const name = phaseName(day);
    f.readout.textContent = name === 'New moon'
      ? `New moon: the Moon and the Sun lie on the same line, so their bulges line up and add. The range is ${ratio.toFixed(2)} times the Moon's alone: spring tides.`
      : name === 'Full moon'
        ? `Full moon: the Moon is on the far side from the Sun, but each makes a bulge on both sides of the Earth, so the bulges still line up. Spring tides again, ${ratio.toFixed(2)} times the Moon's alone.`
        : name.endsWith('quarter')
          ? `${name}: the Sun's bulge lies across the Moon's and partly fills its low places. The range falls to ${ratio.toFixed(2)} of the Moon's alone: neap tides.`
          : `Day ${Math.round(day)}: the bulges lie at an angle, and the range is ${ratio.toFixed(2)} times the Moon's alone, ${ratio < springNeap(day + 0.5, s) ? 'growing toward the next springs' : 'shrinking toward the next neaps'}.`;
    if (day >= MONTH - 0.5) t.done();
  };
  const days = slider('Day', 0, MONTH, 0.25, 0, (v) => `${v.toFixed(1)}`, (v) => { day = v; paint(); }, 'moon');
  const play = player(days, ctx, { seconds: 14 });
  f.controls.append(play.node, days.node);
  const open = guessFirst(t, f, {
    ask: 'Over one month, at which phases of the Moon will the range of the tide be biggest?',
    options: ['New moon and full moon', 'Full moon only', 'First and last quarter'],
    answer: 0,
    sliders: [days],
    after: () => paint(),
  });
  paint();
  return f.node;
});

export const figures = {
  'tides-pull': pullFigure,
  'tides-turn': turnStill,
  'tides-month': monthFigure,
};
