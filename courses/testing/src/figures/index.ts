// Each diagram id the lessons name, to its code. The charts (timeline, tree,
// scale, plate) and the live charts (groups and the rest) are drawn from a
// lesson's JSON alone.

import { charts } from 'didactics/charts';
import { liveCharts } from 'didactics/live-charts';
import type { FigureFactory } from 'didactics/figure';
import { asset } from '../asset';
import { photoById } from '../photos';
import { checkFigure } from './check';
import { blameFigure, choiceFigure } from './choice';
import { COL } from './kit';
import { photoFigure } from './photo';
import { fixMercuryFigure } from './vulcan';
import { plateStill, scorePlatesFigure } from './eclipse';
import { searchesFigure } from './saving';
import { ledgerStill, peaksStill, wideBinaryFigure } from './dark';

export const FIGURES: Readonly<Record<string, FigureFactory>> = {
  ...charts({ palette: COL, asset }),
  ...liveCharts({ palette: COL, asset, photos: { find: photoById, src: (p) => asset(p.file) } }),
  photo: photoFigure,
  check: checkFigure,
  choice: choiceFigure,
  blame: blameFigure,
  // Lesson 1
  'fix-mercury': fixMercuryFigure,
  // Lesson 2
  plate: plateStill,
  'score-plates': scorePlatesFigure,
  // Lesson 3
  searches: searchesFigure,
  // Lesson 4
  peaks: peaksStill,
  'wide-binaries': wideBinaryFigure,
  ledger: ledgerStill,
};
