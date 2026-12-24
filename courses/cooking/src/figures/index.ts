// Each diagram id the lessons name, to its code. The charts (timeline, tree,
// scale, plate) and the live charts (hotspots, groups, clue-board and the
// rest) are drawn from a lesson's JSON alone; the course's own figures are
// below them.

import { charts } from 'didactics/charts';
import { liveCharts } from 'didactics/live-charts';
import type { FigureFactory } from 'didactics/figure';
import { asset } from '../asset';
import { photoById } from '../photos';
import { checkFigure } from './check';
import { COL } from './kit';
import { photoFigure } from './photo';
import { saltBenchFigure } from './salt-bench';
import { phLadderStill } from './ph-ladder';
import { heatBenchFigure } from './heat-bench';
import { crowdedPanFigure } from './crowded-pan';
import { mushroomPanFigure } from './mushroom-pan';
import { splitRescueFigure } from './split-rescue';
import { kitchenTimelineFigure } from './kitchen-timeline';

export const FIGURES: Readonly<Record<string, FigureFactory>> = {
  ...charts({ palette: COL, asset }),
  ...liveCharts({ palette: COL, asset, photos: { find: photoById, src: (p) => asset(p.file) } }),
  photo: photoFigure,
  check: checkFigure,
  'salt-bench': saltBenchFigure,
  'ph-ladder': phLadderStill,
  'heat-bench': heatBenchFigure,
  'crowded-pan': crowdedPanFigure,
  'mushroom-pan': mushroomPanFigure,
  'split-rescue': splitRescueFigure,
  'kitchen-timeline': kitchenTimelineFigure,
};
