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
import { SCENES } from './scenes';
import { fieldStill } from './field';
import { downsFigure } from './downs';
import { formationFigure, personnelFigure } from './formation';
import { boxFigure, gapsStill } from './gaps';
import { routeTreeStill } from './routes';
import { frontsStill } from './fronts';
import { coverageFigure } from './shells';
import { pocketFigure } from './pocket';
import { passRulesFigure, scoringFigure } from './rulebook';
import { rulesYearsStill } from './rules-years';
import { fourthFigure } from './fourth';
import { driveFigure } from './drive';

export const FIGURES: Readonly<Record<string, FigureFactory>> = {
  ...charts({ palette: COL, asset }),
  ...liveCharts({ palette: COL, asset, photos: { find: photoById, src: (p) => asset(p.file) } }),
  photo: photoFigure,
  check: checkFigure,
  board: boardFigure({ plays: PLAYS, colors: COL, scenes: SCENES }),
  field: fieldStill,
  downs: downsFigure,
  formation: formationFigure,
  personnel: personnelFigure,
  gaps: gapsStill,
  box: boxFigure,
  'route-tree': routeTreeStill,
  fronts: frontsStill,
  coverage: coverageFigure,
  pocket: pocketFigure,
  scoring: scoringFigure,
  'pass-rules': passRulesFigure,
  fourth: fourthFigure,
  // The Ice Bowl's last drive, the course's one played timeline, is a drive chart.
  'timeline-live': driveFigure,
  'rules-years': rulesYearsStill as unknown as FigureFactory,
};
