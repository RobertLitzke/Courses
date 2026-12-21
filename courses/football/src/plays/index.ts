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
import { packersSweep } from './sweep';
import { twoMinute } from './twominute';
import { steelCover2 } from './cover2';
import { fourthRusher } from './threefour';
import { release } from './release';
import { seamDig } from './seamdig';
import { sprintOption } from './sprintoption';
import { hotRoute } from './hot';
import { fireZone } from './firezone';
import { choiceRoute } from './choice';
import { smash } from './smash';
import { zoneRead } from './zoneread';
import { wideZone } from './widezone';
import { rpo } from './rpo';
import { quarters } from './quarters';
import { rotation } from './rotation';
import { kickoff } from './kickoff';
import { immaculate } from './immaculate';
import { holyRoller } from './holyroller';
import { musicCity } from './musiccity';
import { helmet } from './helmet';
import { phillySpecial } from './phillyspecial';
import { minneapolis } from './minneapolis';
import { legion } from './legion';
import { beastQuake } from './beastquake';
import { xlix } from './xlix';
import { guardsBack } from './guardsback';
import { dorais } from './dorais';
import { hutson } from './hutson';
import { baughRead } from './baugh';
import { brownsDraw } from './draw';
import { splitT } from './splitt';
import { huffKeys } from './huff';
import { ramsStretch } from './rams';
import { gillmanDeep } from './gillman';
import { namathCheck } from './namath';

export const PLAYS: Readonly<Record<string, Play>> = Object.fromEntries(
  [firstDown, powerBox, runFit, curlFlat, flyingWedge, singleWing, sixTwo, tCounter, motionTells, veer, speedOption, umbrella, packersSweep, twoMinute, steelCover2, fourthRusher, release, seamDig, sprintOption, hotRoute, fireZone, choiceRoute, smash, zoneRead, wideZone, rpo, quarters, rotation, kickoff, immaculate, holyRoller, musicCity, helmet, phillySpecial, minneapolis, legion, beastQuake, xlix, guardsBack, dorais, hutson, baughRead, brownsDraw, splitT, huffKeys, ramsStretch, gillmanDeep, namathCheck].map((p) => [p.id, p]),
);
