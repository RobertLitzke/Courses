// Each diagram id the lessons name, to its code. The charts (timeline, tree,
// scale, plate) and the live charts are drawn from a lesson's JSON alone; the
// course's own figures (the board, from models/playboard, and the stills and
// live figures in this folder) are below them.

import { charts } from 'didactics/charts';
import { liveCharts } from 'didactics/live-charts';
import type { FigureFactory } from 'didactics/figure';
import { asset } from '../asset';
import { photoById } from '../photos';
import { checkFigure } from './check';
import { COL } from './kit';
import { photoFigure } from './photo';
import { boardFigure } from 'playboard/board';
import { PLAYS } from '../plays';
import { fieldStill } from './field';
import { downsFigure } from './downs';

export const FIGURES: Readonly<Record<string, FigureFactory>> = {
  ...charts({ palette: COL, asset }),
  ...liveCharts({ palette: COL, asset, photos: { find: photoById, src: (p) => asset(p.file) } }),
  photo: photoFigure,
  check: checkFigure,
  board: boardFigure({ plays: PLAYS, colors: COL }),
  field: fieldStill,
  downs: downsFigure,
};
