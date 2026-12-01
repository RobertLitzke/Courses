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
import { tiltStill, witnessFigure } from './fault-trees';
import { lastRingFigure } from './ghost-cedars';
import { boundsStill, forefieldFigure } from './overridden';
import { fourClocksFigure } from './wrong-clock';

export const FIGURES: Readonly<Record<string, FigureFactory>> = {
  ...charts({ palette: COL, asset }),
  ...liveCharts({ palette: COL, asset, photos: { find: photoById, src: (p) => asset(p.file) } }),
  photo: photoFigure,
  check: checkFigure,
  // Lesson 1
  tilt: tiltStill,
  witness: witnessFigure,
  // Lesson 2
  'last-ring': lastRingFigure,
  // Lesson 3
  bounds: boundsStill,
  forefield: forefieldFigure,
  // Lesson 4
  'four-clocks': fourClocksFigure,
};
