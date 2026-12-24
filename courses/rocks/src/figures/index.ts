// Each diagram id the lessons name, to its code. The charts (timeline, tree,
// scale, plate) and the live charts are drawn from a lesson's JSON alone; the
// course's own figures are below them.

import { charts } from 'didactics/charts';
import { liveCharts } from 'didactics/live-charts';
import type { FigureFactory } from 'didactics/figure';
import { asset } from '../asset';
import { photoById } from '../photos';
import { checkFigure } from './check';
import { COL } from './kit';
import { photoFigure } from './photo';
import { homeTestStill } from './home-test';
import { trayFig } from './tray';
import { latticeFigure } from './lattice';
import { orderStill } from './order';
import { scratchFigure } from './scratch';
import { mohsStill } from './mohs';
import { cleaveFigure } from './cleave';
import { doubleFigure } from './double';
import { chromiumFigure } from './chromium';
import { streakFigure } from './streak';
import { gemColoursStill } from './gem-colours';
import { panFigure } from './pan';
import { kilnFigure } from './kiln';
import { lensGraniteStill } from './lens-granite';
import { layersFigure } from './layers';
import { silicatesFigure } from './silicates';
import { knapFigure } from './knap';
import { agateStill } from './agate';
import { growerFigure } from './grower';
import { geodeStill, stenoStill } from './geode';
import { ophioliteStill } from './ophiolite';
import { texturesFigure } from './textures';
import { coolingFigure } from './cooling';
import { igneousGridStill } from './igneous-grid';
import { bubblesFigure } from './bubbles';
import { sandFigure } from './sand';
import { grainSizeStill } from './grain-size';
import { fossilLimestoneStill } from './fossil-limestone';
import { squeezeFigure } from './squeeze';
import { throughGrainsStill } from './through-grains';
import { trailFigure } from './trail';
import { growthLinesStill } from './growth-lines';
import { headstonesFigure } from './headstones';
import { meteoriteStill, meteorwrongStill, strewnFigure } from './meteorite';
import { backlightFigure } from './backlight';
import { varvesFigure } from './varves';
import { cutoffFigure, oxygenStill } from './ores';
import { labelStill } from './collecting';
import { caratStill, cutFigure, kimberliteStill } from './gems';
import { braggFigure, polarFigure, thinSectionStill, tilesFigure } from './crystals';
import { sliceFigure } from './slice';
import { goreStill, karstStill, slateColourStill, springsStill, stromatoliteStill, vugStill } from './albany';
import { duniteStill, flowStill, furnaceStill, sourcesStill, volcanoStill } from './pnw';

export const FIGURES: Readonly<Record<string, FigureFactory>> = {
  ...charts({ palette: COL, asset }),
  ...liveCharts({ palette: COL, asset, photos: { find: photoById, src: (p) => asset(p.file) } }),
  photo: photoFigure,
  check: checkFigure,
  'home-test': homeTestStill as unknown as FigureFactory,
  tray: trayFig,
  // Lesson by lesson.
  lattice: latticeFigure,
  order: orderStill,
  scratch: scratchFigure,
  mohs: mohsStill,
  cleave: cleaveFigure,
  double: doubleFigure,
  chromium: chromiumFigure,
  streak: streakFigure,
  'gem-colours': gemColoursStill,
  pan: panFigure,
  kiln: kilnFigure,
  'lens-granite': lensGraniteStill,
  layers: layersFigure,
  silicates: silicatesFigure,
  knap: knapFigure,
  agate: agateStill,
  grower: growerFigure,
  geode: geodeStill,
  steno: stenoStill,
  ophiolite: ophioliteStill,
  textures: texturesFigure,
  cooling: coolingFigure,
  'igneous-grid': igneousGridStill,
  bubbles: bubblesFigure,
  sand: sandFigure,
  'grain-size': grainSizeStill,
  'fossil-limestone': fossilLimestoneStill,
  squeeze: squeezeFigure,
  'through-grains': throughGrainsStill,
  trail: trailFigure,
  'growth-lines': growthLinesStill,
  headstones: headstonesFigure,
  // Branches.
  strewn: strewnFigure,
  meteorite: meteoriteStill,
  meteorwrong: meteorwrongStill,
  sources: sourcesStill,
  volcano: volcanoStill,
  flow: flowStill,
  dunite: duniteStill,
  backlight: backlightFigure,
  furnace: furnaceStill,
  stromatolite: stromatoliteStill,
  springs: springsStill,
  karst: karstStill,
  varves: varvesFigure,
  slatecolour: slateColourStill,
  vug: vugStill,
  gore: goreStill,
  tiles: tilesFigure,
  bragg: braggFigure,
  thinsection: thinSectionStill,
  polar: polarFigure,
  slice: sliceFigure,
  cut: cutFigure,
  kimberlite: kimberliteStill,
  carat: caratStill,
  cutoff: cutoffFigure,
  oxygen: oxygenStill,
  labelcard: labelStill,
};
