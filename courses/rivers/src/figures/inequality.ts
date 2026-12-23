// Lesson 9, Why one low tide is lower: the Moon's tilt seen side on
// (inequality-tilt.ts), two waves adding to a pattern, the tide as a sum of
// four constituents (guess first) and Kelvin's machine that adds them with
// pulleys and a wire (inequality-waves.ts), and a year of Seattle's lowest
// lows against daylight. The tide model behind them is inequality-model.ts.

import { svg } from 'didactics/dom';
import { axes } from '../../../../models/diagram-art/src/axes';
import { daylight, yearOfLows } from './inequality-model';
import { tiltFigure } from './inequality-tilt';
import { beatFigure, machineFigure, sumFigure } from './inequality-waves';
import { COL, type FigureFactory } from './kit';
import { INK, LOOK, type Pt } from './look';
import { key } from './pieces';

export * from './inequality-model';
export { beatFigure, machineFigure, sumFigure, SUM_DAYS, SUM_FROM } from './inequality-waves';
export { tiltFigure } from './inequality-tilt';

const W = 400;

// ---- A year of lowest lows (still) -----------------------------------------------------------
// What it is for: see that Seattle's lowest tides come at midday in spring and
// summer and at midnight in winter, against the hours of daylight.

export const yearStill = () => {
  const s = LOOK.still(W, 312);
  const { ink, soft, deep } = LOOK;
  const sea = deep(COL.salt);
  const months = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  const a = axes(LOOK, {
    x: 68, y: 34, w: 318, h: 212,
    across: { from: 0, to: 365, marks: months.map((m, i) => [i * 30.4 + 15.2, m] as const) },
    up: { from: 0, to: 24, marks: [[0, 'midnight'], [6, '6 am'], [12, 'noon'], [18, '6 pm'], [24, 'midnight']] },
  });
  const [set, rise]: [Pt[], Pt[]] = [[], []];
  for (let d = 0; d <= 365; d += 5) {
    const [r, e] = daylight(d);
    rise.push([d, r]);
    set.push([d, e]);
  }
  const days = yearOfLows();
  s.svg.append(
    ink(12, 21, "Each day's lowest low at Seattle", { as: 'title' }),
    a.ground[0],
    a.between(set, rise, COL.sun, 0.26),
    a.curve(set, deep(COL.sun), 0.8), a.curve(rise, deep(COL.sun), 0.8),
    ...a.ground.slice(1),
    ...days.filter((d) => d.height >= 0).map((d) => svg('circle', { cx: a.X(d.day + 0.5).toFixed(1), cy: a.Y(d.hour).toFixed(1), r: 1.4, fill: INK.soft, opacity: 0.6 })),
    ...days.filter((d) => d.height < 0).map((d) => svg('circle', { cx: a.X(d.day + 0.5).toFixed(1), cy: a.Y(d.hour).toFixed(1), r: (1.8 + Math.min(3, -d.height * 4)).toFixed(1), fill: sea, stroke: '#ffffff', 'stroke-width': 0.5 })),
    svg('circle', { cx: 22, cy: 280, r: 4.4, fill: sea }), soft(33, 284, "minus tide, below the tables' zero"),
    svg('circle', { cx: 22, cy: 299, r: 1.6, fill: INK.soft }), soft(33, 303, 'other days'),
    ...key(264, 284, 'daylight', '#f1d391', { stroke: deep(COL.sun) }),
    soft(268, 303, 'noon: Sun highest'),
  );
  return { node: s.node };
};

export const figures: Record<string, FigureFactory> = {
  'inequality-tilt': tiltFigure,
  'inequality-beat': beatFigure,
  'inequality-sum': sumFigure,
  'inequality-machine': machineFigure,
  'inequality-year': yearStill,
};
