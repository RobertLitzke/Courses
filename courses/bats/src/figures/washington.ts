// Lesson N2, Washington's fifteen. The sort by where each species lives and
// the identification key are live charts from the lesson's JSON; the bat
// house is drawn here: its colour, the hours of sun on it, what it is
// mounted on and how high, and the temperature inside over a July day in
// Seattle (a model).

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, named, pick, slider, type FigureFactory } from './kit';
import { LOOK } from './look';
import { chart, key } from './parts';

const W = 400;

/** Paint colours and the share of sunlight each absorbs (rounded). */
export const PAINTS = [
  { name: 'Black', absorb: 0.95 },
  { name: 'Dark brown', absorb: 0.85 },
  { name: 'Mid grey', absorb: 0.6 },
  { name: 'White', absorb: 0.25 },
] as const;

/**
 * What a box is fixed to: how much of the sun reaches it, how slowly it
 * warms and cools (hours), and the warmth a heated house wall adds (°C).
 */
export const MOUNTS = [
  { name: 'Pole', sun: 1, lag: 1.5, wall: 0 },
  { name: 'House wall', sun: 1, lag: 3, wall: 2 },
  { name: 'Tree trunk', sun: 0.3, lag: 2, wall: 0 },
] as const;

/** Where a maternity colony is comfortable, °C, and where a box gets dangerously hot. */
export const COMFORT = { lo: 27, hi: 38, tooHot: 40 } as const;

/** Two Julys: Seattle's, about 13 °C at 4 am to 25 at 4 pm, and Yakima's, east of the Cascades, about 12 to 32. */
export const PLACES = [
  { name: 'Seattle', mid: 19, swing: 6 },
  { name: 'Yakima', mid: 22, swing: 10 },
] as const;
export type Place = (typeof PLACES)[number];

/** Air temperature on a fair July day, °C, at hour `h`. */
export const airTemp = (h: number, place: Place = PLACES[0]): number => place.mid - place.swing * Math.cos((2 * Math.PI * (h - 4)) / 24);

/** How much full sun on a black box raises the inside above the air, once it has caught up, °C. */
export const SUN_RISE = 16;

/**
 * The temperature inside a bat house each hour of a July day, °C (24
 * values, hour 0 first): air temperature, plus sunlight absorbed while the
 * sun is on it (from 6 am, for `sunHours` hours: an east-facing box gets
 * the morning), plus a warm wall, all reached slowly through the box's lag.
 */
export function insideDay(absorb: number, sunHours: number, mount: (typeof MOUNTS)[number], place: Place = PLACES[0]): number[] {
  const dt = 0.05;
  let T = airTemp(0, place);
  const out: number[] = [];
  for (let step = 0; step < (72 / dt); step++) {
    const h = (step * dt) % 24;
    const inSun = h >= 6 && h < 6 + sunHours ? 1 : 0;
    const target = airTemp(h, place) + SUN_RISE * absorb * mount.sun * inSun + mount.wall;
    T += ((target - T) / mount.lag) * dt;
    if (step * dt >= 48 && Math.abs(h - Math.round(h)) < dt / 2 && out.length < 24) out.push(T);
  }
  return out;
}

/** Hours of the day inside the comfortable band. */
export const comfyHours = (temps: readonly number[]): number => temps.filter((v) => v >= COMFORT.lo && v <= COMFORT.hi).length;

/** Whether a box of this paint, sun and mount, at `height` metres, would suit a nursery colony. */
export function suits(absorb: number, sunHours: number, mount: (typeof MOUNTS)[number], height: number, place: Place = PLACES[0]): boolean {
  const temps = insideDay(absorb, sunHours, mount, place);
  return comfyHours(temps) >= 6 && Math.max(...temps) <= COMFORT.tooHot && height >= 3;
}

// What the reader should be able to work out: a nursery needs hours of real
// warmth without cooking, and paint, sun and what the box hangs on set that,
// differently in cool Seattle and hot Yakima. The box and its day, side by side.
export const houseFigure = figure(['warm'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 3);
  const g = svg('g');
  f.svg.append(g);
  let paint = 2;
  let mount = 0;
  let sunHours = 3;
  let height = 2;
  let where = 0;
  const A = chart({
    x: 200, y: 42, w: 186, h: 162,
    across: { from: 0, to: 23, marks: [[0, '0:00'], [6, '6:00'], [12, 'noon'], [18, '18:00']] },
    up: { from: 10, to: 46, marks: [10, 20, 30, 40], name: 'inside the box, °C' },
  });
  const [heat, bad] = [LOOK.deep(COL.heat), LOOK.deep(COL.bad)];
  const draw = () => {
    const m = MOUNTS[mount];
    const place = PLACES[where];
    const temps = insideDay(PAINTS[paint].absorb, sunHours, m, place);
    const air = Array.from({ length: 24 }, (_, h) => airTemp(h, place));
    const [foot, perM, bx] = [228, 29, 84];
    const boxY = foot - height * perM;
    const face = ['#241f2c', '#5e4433', '#8f8a90', '#f7f4ef'][paint];
    const slat = paint < 2 ? '#ffffff' : '#000000';
    const wood = '#8f7a63';
    const support = mount === 0
      ? [svg('path', { d: `M${bx},${foot} V${boxY - 12}`, stroke: wood, 'stroke-width': 7 })]
      : mount === 1
        ? [svg('path', { d: `M${bx + 15},${foot} V36 H168 V${foot} Z`, fill: '#b9adc0' }), svg('path', { d: `M${bx + 15},36 V${foot}${Array.from({ length: 11 }, (_, i) => `M${bx + 15},${50 + i * 16} H168`).join('')}`, stroke: '#8f8299', 'stroke-width': 1 }), svg('path', { d: `M${bx + 4},36 L${bx + 16},22 H168 V36 Z`, fill: '#6f6380' }), LOOK.ink(142, 224, 'house', { anchor: 'middle' })]
        : [svg('path', { d: `M${bx - 11},${foot} L${bx - 8},30 H${bx + 8} L${bx + 11},${foot} Z`, fill: '#77624f' }), ...[[-26, 56, 27], [24, 58, 28], [0, 40, 30], [-34, 84, 18], [35, 88, 18]].map(([dx, y, r]) => svg('circle', { cx: bx + dx, cy: y, r, fill: COL.plant, opacity: 0.6 }))];
    const peak = Math.max(...temps);
    const sunny = sunHours > 0;
    redraw(g,
      svg('path', { d: `M34,${foot} H176`, stroke: '#7d7466', 'stroke-width': 3, 'stroke-linecap': 'round' }),
      ...[1, 2, 3, 4, 5, 6].flatMap((mm) => [svg('path', { d: `M36,${foot - mm * perM} h6`, stroke: LOOK.color.ink, 'stroke-width': 1.2, opacity: mm < 3 ? 0.5 : 1 }), (mm >= 3 && mm <= 5 ? LOOK.ink : LOOK.soft)(32, foot - mm * perM + 4, `${mm} m`, { anchor: 'end' })]),
      ...support,
      ...(sunny ? [svg('circle', { cx: 26, cy: 26, r: 12, fill: '#f2a93b', opacity: mount === 2 ? 0.45 : 1 }), svg('path', { d: Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return `M${(26 + 15.5 * Math.cos(a)).toFixed(1)},${(26 + 15.5 * Math.sin(a)).toFixed(1)}L${(26 + 20 * Math.cos(a)).toFixed(1)},${(26 + 20 * Math.sin(a)).toFixed(1)}`; }).join(''), stroke: '#c77f1c', 'stroke-width': 1.8, 'stroke-linecap': 'round', opacity: mount === 2 ? 0.45 : 1 })] : []),
      // The box: a lid, a slatted front, and the slot bats go in by.
      svg('path', { d: `M${bx - 17},${boxY - 44} H${bx + 17} V${boxY} H${bx - 17} Z`, fill: face, stroke: LOOK.color.ink, 'stroke-width': 1.3 }),
      svg('path', { d: `M${bx - 20},${boxY - 44} H${bx + 20} l-2,-6 H${bx - 18} Z`, fill: face, stroke: LOOK.color.ink, 'stroke-width': 1.3 }),
      svg('path', { d: `M${bx - 13},${boxY - 32} h26 m-26,11 h26 m-26,11 h26`, stroke: slat, 'stroke-width': 1, opacity: 0.3 }),
      svg('path', { d: `M${bx - 14},${boxY - 2.5} h28`, stroke: '#0d0918', 'stroke-width': 4 }),
      ...(height < 3 ? [LOOK.ink(110, foot - 22, 'cats and', { color: bad, edge: LOOK.paper[0] }), LOOK.ink(110, foot - 8, 'raccoons', { color: bad, edge: LOOK.paper[0] })] : []),
      ...A.ground,
      svg('rect', { x: A.X(0), y: A.Y(COMFORT.hi), width: 186, height: A.Y(COMFORT.lo) - A.Y(COMFORT.hi), fill: COL.good, opacity: 0.24 }),
      svg('rect', { x: A.X(0), y: A.Y(46), width: 186, height: A.Y(COMFORT.tooHot) - A.Y(46), fill: COL.bad, opacity: 0.2 }),
      ...(sunny ? [svg('rect', { x: A.X(6), y: A.Y(10) - 6, width: A.X(Math.min(23, 6 + sunHours)) - A.X(6), height: 6, fill: '#f2a93b' })] : []),
      A.curve(air.map((v, h) => [h, v] as const), LOOK.color.soft, 1.8, '5 4'),
      A.curve(temps.map((v, h) => [h, v] as const), COL.heat, 3),
      LOOK.ink(A.X(0) + 5, A.Y(COMFORT.hi) + 14, 'mothers, pups', { color: LOOK.deep(COL.good), edge: LOOK.paper[0] }),
      LOOK.ink(A.X(0) + 5, A.Y(COMFORT.tooHot) - 6, 'too hot', { color: bad }),
      ...key(200, 250, [{ text: 'inside', color: heat }, { text: `air`, color: LOOK.color.soft, as: 'dash' }, { text: 'sun', color: '#f2a93b', as: 'box' }]),
    );
    const hrs = comfyHours(temps);
    const ok = suits(PAINTS[paint].absorb, sunHours, m, height, place);
    f.readout.textContent = ok
      ? `${hrs} hours a day between ${COMFORT.lo} and ${COMFORT.hi} °C, never above ${COMFORT.tooHot}, and ${height} m up: a box a nursery colony could use in ${place.name}.`
      : peak > COMFORT.tooHot
        ? `It reaches ${Math.round(peak)} °C by mid afternoon. Bats leave a box that hot, or die in it. East of the Cascades a box needs a lighter color or less sun.`
        : hrs < 6
          ? `Only ${hrs} hours in the band mothers need; the box peaks at ${Math.round(peak)} °C. Pups grow slowly in a cool roost. Try a darker paint, more sun or a house wall.`
          : `Warm enough, but at ${height} m a box is within reach of cats and raccoons and hard for bats to drop from into flight. Raise it to 3 to 5 m.`;
    if (ok) t.done();
  };
  const town = named(pick(PLACES.map((p) => p.name), where, (i) => { where = i; draw(); }), 'Town:');
  const colour = named(pick(PAINTS.map((p) => p.name), paint, (i) => { paint = i; draw(); }), 'Paint:');
  const on = named(pick(MOUNTS.map((m) => m.name), mount, (i) => { mount = i; draw(); }), 'On a:');
  const sun = slider('Direct sun from 6 am', 0, 10, 1, sunHours, (v) => `${v} hours`, (v) => { sunHours = v; draw(); }, 'fat');
  const high = slider('Mounted', 1, 6, 0.5, height, (v) => `${v} m up`, (v) => { height = v; draw(); }, 'rock');
  f.controls.append(town.node, colour.node, on.node, sun.node, high.node);
  draw();
  return f.node;
});

export const FIGS: Record<string, FigureFactory> = {
  'wa-house': houseFigure,
};

