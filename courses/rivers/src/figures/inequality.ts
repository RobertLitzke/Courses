// Lesson 9, Why one low tide is lower: the Moon's tilt seen side on
// (inequality-tilt.ts), two waves adding to a pattern, the tide as a sum of
// four constituents (guess first) and Kelvin's machine that adds them with
// pulleys and a wire (inequality-waves.ts), and a year of Seattle's lowest
// lows against daylight. The tide model behind them is inequality-model.ts.

import { svg } from 'didactics/dom';
import { label, line, small, still, type P } from 'didactics/draw';
import { daylight, yearOfLows } from './inequality-model';
import { tiltFigure } from './inequality-tilt';
import { beatFigure, machineFigure, sumFigure } from './inequality-waves';
import { COL, tint, type FigureFactory } from './kit';

export * from './inequality-model';
export { beatFigure, machineFigure, sumFigure, SUM_DAYS, SUM_FROM } from './inequality-waves';
export { tiltFigure } from './inequality-tilt';

const W = 400;

// ---- A year of lowest lows (still) -----------------------------------------------------------

export const yearStill = () => {
  const s = still(W, 286);
  const x0 = 50;
  const w = 340;
  const y0 = 22;
  const h = 210;
  const X = (d: number) => x0 + (d / 365) * w;
  const Y = (hr: number) => y0 + h - (hr / 24) * h;
  const days = yearOfLows();
  const band: P[] = [];
  for (let d = 0; d <= 365; d += 5) band.push([X(d), Y(daylight(d)[1])]);
  for (let d = 365; d >= 0; d -= 5) band.push([X(d), Y(daylight(d)[0])]);
  const months = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  const parts: SVGElement[] = [
    svg('rect', { x: x0, y: y0, width: w, height: h, fill: tint(COL.salt, 0.12) }),
    svg('path', { d: `M${band.map((p) => p.map((v) => v.toFixed(1)).join(',')).join('L')}Z`, fill: tint(COL.sun, 0.3) }),
    ...[0, 6, 12, 18, 24].map((hr) => small(x0 - 4, Y(hr) + 3, hr === 0 || hr === 24 ? 'midnight' : hr === 12 ? 'noon' : `${hr}:00`, { anchor: 'end', soft: true })),
    ...[0, 12].map((hr) => line(x0, Y(hr), x0 + w, Y(hr), COL.grid, 1)),
    ...months.map((m, i) => small(X(i * 30.4 + 15), y0 + h + 13, m, { anchor: 'middle', soft: true })),
    ...days.map((d) => d.height < 0
      ? svg('circle', { cx: X(d.day + 0.5), cy: Y(d.hour), r: 1.6 + Math.min(3, -d.height * 4), fill: COL.salt })
      : svg('circle', { cx: X(d.day + 0.5), cy: Y(d.hour), r: 1.2, fill: COL.soft, opacity: 0.6 })),
    label(x0, 14, "Each day's lowest low at Seattle, by time of day", { bold: true }),
    svg('circle', { cx: x0 + 4, cy: 262, r: 4, fill: COL.salt }),
    small(x0 + 12, 265, 'minus tide (below the tables\' zero)'),
    svg('circle', { cx: x0 + 4, cy: 278, r: 1.4, fill: COL.soft }),
    small(x0 + 12, 281, 'other days'),
    svg('rect', { x: x0 + 196, y: 257, width: 12, height: 9, fill: tint(COL.sun, 0.45) }),
    small(x0 + 212, 265, 'daylight'),
    small(x0 + 196, 281, 'sun time: noon = Sun highest', { soft: true }),
  ];
  s.svg.append(...parts);
  return { node: s.node };
};

export const figures: Record<string, FigureFactory> = {
  'inequality-tilt': tiltFigure,
  'inequality-beat': beatFigure,
  'inequality-sum': sumFigure,
  'inequality-machine': machineFigure,
  'inequality-year': yearStill,
};
