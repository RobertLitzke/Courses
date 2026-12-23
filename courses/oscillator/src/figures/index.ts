// Each diagram id the lessons name, to its code. The charts (timeline, tree,
// scale, plate) and the live charts are drawn from a lesson's JSON alone.

import { charts } from 'didactics/charts';
import type { FigureFactory } from 'didactics/figure';
import { asset } from '../asset';
import { checkFigure } from './check';
import { COL } from './kit';
import { photoFigure } from './photo';
import { ampStill, circuitStill, insideStill, rcStill } from './circuits';
import { astableFigure, batteryFigure } from './timer';
import { tiltFigure } from './shapes';
import { rcFigure } from './filter';
import { sirenFigure } from './siren';
import { cvFigure, octavesStill } from './voltage';

export const FIGURES: Readonly<Record<string, FigureFactory>> = {
  ...charts({ palette: COL, asset }),
  photo: photoFigure,
  check: checkFigure,
  // Lesson 1
  astable: astableFigure,
  battery: batteryFigure,
  inside: insideStill,
  circuit: circuitStill,
  // Lesson 2
  tilt: tiltFigure,
  amp: ampStill,
  // Lesson 3
  rc: rcFigure,
  'rc-circuit': rcStill,
  // Lesson 4
  cv: cvFigure,
  octaves: octavesStill,
  siren: sirenFigure,
};
