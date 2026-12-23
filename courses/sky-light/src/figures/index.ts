// Each diagram id the lessons name, to its code. The charts and live charts
// are drawn from a lesson's JSON alone; the course's own figures are below.

import { charts } from 'didactics/charts';
import { liveCharts } from 'didactics/live-charts';
import type { FigureFactory } from 'didactics/figure';
import { asset } from '../asset';
import { photoById } from '../photos';
import { checkFigure } from './check';
import { COL } from './kit';
import { photoFigure } from './photo';
import { particlesFigure, skyMixFigure } from './blue';
import { afterglowFigure } from './afterglow';
import { eclipseStill, flashFigure, pathFigure } from './sunset';
import { bowHeightFigure, dropFigure } from './rainbow';
import { crystalSkyFigure, plateStill, ringsStill } from './halos';
import { patchesStill, twinkleFigure } from './twinkle';

export const FIGURES: Readonly<Record<string, FigureFactory>> = {
  ...charts({ palette: COL, asset }),
  ...liveCharts({ palette: COL, asset, photos: { find: photoById, src: (p) => asset(p.file) } }),
  photo: photoFigure,
  check: checkFigure,
  particles: particlesFigure,
  'sky-mix': skyMixFigure,
  path: pathFigure,
  afterglow: afterglowFigure,
  flash: flashFigure,
  eclipse: eclipseStill,
  drop: dropFigure,
  'bow-height': bowHeightFigure,
  'crystal-sky': crystalSkyFigure,
  plate: plateStill,
  rings: ringsStill,
  patches: patchesStill,
  twinkle: twinkleFigure,
};
