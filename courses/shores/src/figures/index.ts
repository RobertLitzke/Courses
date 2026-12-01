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
import { rulerFigure, rulersStill } from './bands';
import { liftFigure } from './lifted';
import { marshFigure } from './sunk';
import { cycleFigure } from './next';

export const FIGURES: Readonly<Record<string, FigureFactory>> = {
  ...charts({ palette: COL, asset }),
  ...liveCharts({ palette: COL, asset, photos: { find: photoById, src: (p) => asset(p.file) } }),
  photo: photoFigure,
  check: checkFigure,
  // Lesson 1
  ruler: rulerFigure,
  rulers: rulersStill,
  // Lesson 2
  lift: liftFigure,
  // Lesson 3
  marsh: marshFigure,
  // Lesson 4
  cycle: cycleFigure,
};
