// Every play the lessons draw on the board, by id.

import type { Play } from 'playboard/play';
import { curlFlat } from './curlflat';
import { firstDown } from './lead';
import { powerBox, runFit } from './power';

export const PLAYS: Readonly<Record<string, Play>> = Object.fromEntries([firstDown, powerBox, runFit, curlFlat].map((p) => [p.id, p]));
