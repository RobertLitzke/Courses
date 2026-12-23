// Each diagram id the lessons name, to its code. The charts (timeline, tree,
// scale, plate) and the live charts are drawn from a lesson's JSON alone; the
// course's own figures are below them, one file per lesson.

import { charts } from 'didactics/charts';
import { liveCharts } from 'didactics/live-charts';
import type { FigureFactory } from 'didactics/figure';
import { asset } from '../asset';
import { photoById } from '../photos';
import { checkFigure } from './check';
import { COL } from './kit';
import { photoFigure } from './photo';
import { angleFigure, retFigure } from './flax';
import { stemStill } from './stem';
import { collapseFigure, growFigure } from './cotton';
import { chainsFigure, scalesStill } from './cellulose';
import { bombFigure, plantsStill } from './dye-plants';

export const FIGURES: Readonly<Record<string, FigureFactory>> = {
  ...charts({ palette: COL, asset }),
  ...liveCharts({ palette: COL, asset, photos: { find: photoById, src: (p) => asset(p.file) } }),
  photo: photoFigure,
  check: checkFigure,
  stem: stemStill,
  ret: retFigure,
  angle: angleFigure,
  grow: growFigure,
  collapse: collapseFigure,
  scales: scalesStill,
  chains: chainsFigure,
  bomb: bombFigure,
  plants: plantsStill,
};
