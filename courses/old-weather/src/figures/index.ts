// Each diagram id the lessons name, to its code. The charts (timeline, tree,
// scale, plate) and the live charts (hotspots, compare, timeline-live,
// scale-guess, groups, id-key, id-drill, clue-board, loop, regroup, map-live)
// are drawn from a lesson's JSON alone. Each lesson's own figures are in
// src/figures/<lesson id>.ts, which exports them as FIGS.

import { charts } from 'didactics/charts';
import { liveCharts } from 'didactics/live-charts';
import type { FigureFactory } from 'didactics/figure';
import { asset } from '../asset';
import { photoById } from '../photos';
import { checkFigure } from './check';
import { COL } from './kit';
import { photoFigure } from './photo';
import { FIGS as fossilDunes } from './fossil-dunes';
import { FIGS as shadowStone } from './shadow-stone';
import { FIGS as iceWinds } from './ice-winds';
import { FIGS as lakeMud } from './lake-mud';

export const FIGURES: Readonly<Record<string, FigureFactory>> = {
  ...charts({ palette: COL, asset }),
  ...liveCharts({ palette: COL, asset, photos: { find: photoById, src: (p) => asset(p.file) } }),
  photo: photoFigure,
  check: checkFigure,
  ...fossilDunes,
  ...shadowStone,
  ...iceWinds,
  ...lakeMud,
};
