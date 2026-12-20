// Every play the lessons draw on the board, by id.

import type { Play } from 'playboard/play';
import { curlFlat } from './curlflat';
import { firstDown } from './lead';
import { speedOption, veer } from './option';
import { powerBox, runFit } from './power';
import { motionTells, tCounter } from './tform';
import { umbrella } from './umbrella';
import { flyingWedge } from './wedge';
import { singleWing, sixTwo } from './wing';

export const PLAYS: Readonly<Record<string, Play>> = Object.fromEntries(
  [firstDown, powerBox, runFit, curlFlat, flyingWedge, singleWing, sixTwo, tCounter, motionTells, veer, speedOption, umbrella].map((p) => [p.id, p]),
);
