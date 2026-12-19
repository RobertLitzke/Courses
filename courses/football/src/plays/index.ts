// Every play the lessons draw on the board, by id.

import type { Play } from 'playboard/play';
import { firstDown } from './lead';

export const PLAYS: Readonly<Record<string, Play>> = Object.fromEntries([firstDown].map((p) => [p.id, p]));
