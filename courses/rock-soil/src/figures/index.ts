// Each diagram id the lessons name, to its code. The charts (timeline, tree,
// scale, plate) and the live charts are drawn from a lesson's JSON alone.

import { charts } from 'didactics/charts';
import { liveCharts } from 'didactics/live-charts';
import type { FigureFactory } from 'didactics/figure';
import { asset } from '../asset';
import { photoById } from '../photos';
import { checkFigure } from './check';
import { COL } from './kit';
import { photoFigure } from './photo';
import { attacksStill, corestonesFigure } from './rot';
import { leachingFigure, sheetsStill } from './clay';
import { plumeFigure } from './loess';
import { perchedFigure, sectionStill } from './till';

export const FIGURES: Readonly<Record<string, FigureFactory>> = {
  ...charts({ palette: COL, asset }),
  ...liveCharts({ palette: COL, asset, photos: { find: photoById, src: (p) => asset(p.file) } }),
  photo: photoFigure,
  check: checkFigure,
  // Lesson 1
  attacks: attacksStill,
  corestones: corestonesFigure,
  // Lesson 2
  sheets: sheetsStill,
  leaching: leachingFigure,
  // Lesson 3
  plume: plumeFigure,
  // Lesson 4
  section: sectionStill,
  perched: perchedFigure,
};
