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
import { postFigure, rotsStill } from './rots';
import { growerStill, heapFigure } from './heap';
import { borrowFigure, interfaceStill } from './mulch';
import { fateFigure, islandStill } from './humus';

export const FIGURES: Readonly<Record<string, FigureFactory>> = {
  ...charts({ palette: COL, asset }),
  ...liveCharts({ palette: COL, asset, photos: { find: photoById, src: (p) => asset(p.file) } }),
  photo: photoFigure,
  check: checkFigure,
  // Lesson 1
  post: postFigure,
  'rots-still': rotsStill,
  // Lesson 2
  grower: growerStill,
  heap: heapFigure,
  // Lesson 3
  borrow: borrowFigure,
  interface: interfaceStill,
  // Lesson 4
  island: islandStill,
  fate: fateFigure,
};
