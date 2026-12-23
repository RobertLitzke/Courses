// Each diagram id the lessons name, to its code. The charts (timeline, tree,
// scale, plate) and the live charts are drawn from a lesson's JSON alone.

import { charts } from 'didactics/charts';
import { liveCharts } from 'didactics/live-charts';
import type { FigureFactory } from 'didactics/figure';
import { asset } from '../asset';
import { photoById } from '../photos';
import { checkFigure } from './check';
import { COL } from './kit';
import { illusionFigure, orbitFigure, squashFigure } from './horizon';
import { nightsFigure, weighFigure } from './jupiter';
import { lightFigure, peakFigure } from './moon';
import { driftFigure, poleStill } from './trails';
import { trailsFigure } from './trails-sky';
import { photoFigure } from './photo';

export const FIGURES: Readonly<Record<string, FigureFactory>> = {
  ...charts({ palette: COL, asset }),
  ...liveCharts({ palette: COL, asset, photos: { find: photoById, src: (p) => asset(p.file) } }),
  photo: photoFigure,
  check: checkFigure,
  // Lesson 1
  light: lightFigure,
  peak: peakFigure,
  // Lesson 2
  illusion: illusionFigure,
  squash: squashFigure,
  orbit: orbitFigure,
  // Lesson 3
  drift: driftFigure,
  trails: trailsFigure,
  pole: poleStill,
  // Lesson 4
  nights: nightsFigure,
  weigh: weighFigure,
};
