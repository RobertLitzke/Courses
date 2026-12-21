// Every lesson, written or to come, and the branches of the lesson tree.
// Written lessons are JSON in src/lessons/; the rest are listed here as
// "coming", so the home page shows the whole plan. The plan is Rob's outline
// v2 in the project files (football/outline.md, 19 Dec 2026).

import type { Lesson } from 'didactics/lesson';
import { lessonCodes, type TreeBranch, type TreeLesson } from 'didactics/tree';

export type FootballLesson = Lesson & TreeLesson;

const written = import.meta.glob<FootballLesson>('./lessons/*.json', { eager: true, import: 'default' });

/** A lesson not written yet: its place in the tree and what it will answer. */
export const coming = (id: string, n: number, title: string, teaches: string, more: Partial<FootballLesson> = {}): FootballLesson =>
  ({ id, n, title, teaches, parts: [], coming: true, summary: [], ...more });

const on = (branch: string, needs: string[]) => (id: string, n: number, title: string, teaches: string, more: string[] = []) =>
  coming(id, n, title, teaches, { branch, needs: [...needs, ...more] });
const greats = on('greats', ['pros']);
const plays = on('plays', ['westcoast']);
const seattle = on('seattle', ['match']);

const COMING: FootballLesson[] = [
  // Part I: blood, trickery and the rules of war (1880 to 1933). Rob's
  // restructure of 21 Dec 2026: lessons 1 to 3 are rebuilt; the old reading-
  // the-board lessons and the kicking lesson sit at 4 to 9 until their
  // material moves into the story lessons (harvest map, Claude Doc).
  coming('downs', 1, 'The game that almost bored itself to death', 'The block games of 1880 and 1881, Walter Camp\'s downs, the kicker\'s era of scoring, and why early teams punted on early downs'),
  coming('wedge', 2, 'Human battering rams', 'The flying wedge, mass plays at the line, the deaths of 1905 and 1909, and the rules that put seven men on the line'),
  coming('pass', 3, 'A summer on the beach at Cedar Point', 'The early pass rules, eligible receivers, and Dorais and Rockne at West Point in 1913'),
  coming('formation', 4, 'What makes a formation legal?', 'Seven on the line, eligible receivers, the positions, personnel groups and defensive packages, and reading Xs and Os'),
  coming('gaps', 5, 'Why does an offense count the defenders in the box?', 'Gaps and techniques, the box, and numbers, leverage and space in the run game'),
  coming('routes', 6, 'Why do receivers run past the first-down marker?', 'The route tree, the quarterback\'s drop and timing, stretching a defender, and how long protection holds'),
  coming('fronts', 7, 'How does a defense wall off every gap?', 'Even and odd fronts, one-gap and two-gap play, and the run fits: force, spill and alley'),
  coming('shells', 8, 'What is Cover 2, and how does coverage hide space?', 'Man and zone, Cover 0 to 4, one-high and two-high shells, and cornerback leverage'),
  coming('kick', 9, 'Why was a field goal once worth more than a touchdown?', 'How scoring values changed, the drop kick, and the punt as a weapon'),
  coming('wing', 10, 'How did Carlisle beat the big schools?', 'Pop Warner\'s single wing, Jim Thorpe, and deception in the backfield'),
  coming('seven', 11, 'How did defenses build a wall against the single wing?', 'The 7-diamond, the 6-2 and the 5-3, and two-way players like Nagurski'),
  coming('pros', 12, 'How did a college game become a professional league?', 'Heffelfinger, the Canton founding, Red Grange, the 1933 rules, and the color ban'),
  // Part III: the T, the fronts and television (1940 to 1977)
  coming('motion', 13, 'How did the Bears win a championship 73 to 0?', 'The modern T formation, the man in motion, and the quarterback at the center of the offense'),
  coming('option', 14, 'Why leave a defender unblocked on purpose?', 'The split T, the option read, the veer and the wishbone\'s triple option'),
  coming('fourthree', 15, 'How did the Giants build the modern 4-3?', 'Paul Brown\'s passing, reintegration in 1946, the umbrella defense and the middle linebacker'),
  coming('sweep', 16, 'Why could everyone see the Packers sweep coming?', 'Lombardi\'s power sweep, running to daylight, and Jim Brown'),
  coming('tv', 17, 'Why is the 1958 championship called the greatest game?', 'Unitas and Berry, television, the AFL\'s passing game and Super Bowl III'),
  coming('toe', 18, 'Why did kickers start kicking sideways?', 'Straight-on and soccer-style kicking, the goalposts\' move in 1974, and Groza, Gogolak and Blanda'),
  coming('seventies', 19, 'How did 1970s defenses choke the game down?', 'Landry\'s Flex, the Steel Curtain\'s Cover 2, Deacon Jones and the pass rush, and the nickel back'),
  coming('threefour', 20, 'Why did teams take a lineman off the field?', 'The 3-4 front, the nose tackle, and the disguised fourth rusher'),
  // Part IV: the passing revolution and the blitz arms race (1978 to 1999)
  coming('rules78', 21, 'What changed when defenders could no longer hit receivers?', 'The 1978 contact and blocking rules, narrower hash marks, and the passing boom in the numbers'),
  coming('coryell', 22, 'Why did San Diego number its routes?', 'Air Coryell, the numbered route tree, vertical stretches and the receiving tight end'),
  coming('westcoast', 23, 'How can a short pass replace a run?', 'Bill Walsh\'s West Coast offense, progressions, scripted plays, and The Catch'),
  coming('rush', 24, 'How did Lawrence Taylor and the 46 break pass protection?', 'The edge rusher and the left tackle, the 46 front, stunts, and the hot receiver'),
  coming('zoneblitz', 25, 'Why would a defensive lineman drop into coverage?', 'LeBeau\'s zone blitz: five rushers, three deep, three under, and simulated pressure'),
  coming('shoot', 26, 'What if the receivers choose their routes after the snap?', 'The run and shoot, the Air Raid, option routes, Mesh and Four Verticals'),
  coming('tampa', 27, 'Why did a middle linebacker run 20 yards downfield?', 'Cover 2\'s weak middle, the Tampa 2, and the Smash concept'),
  // Part V: space, match and disguise (2000 to now)
  coming('read', 28, 'Why did the option come back in the shotgun?', 'The zone read, the spread emptying the box, and the scrape exchange'),
  coming('zone', 29, 'How does a run play work without a fixed hole?', 'Zone blocking, the wide zone and its cutback, play action and pre-snap motion'),
  coming('rpo', 30, 'How can one play be a run and a pass?', 'The run-pass option, the conflict defender, and the downfield blocking rule'),
  coming('match', 31, 'How did defenses stop choosing between man and zone?', 'Pattern-match coverage: Cover 3 match and Quarters'),
  coming('fangio', 32, 'Why are modern defenses inviting teams to run?', 'Two-high shells, the nickel as base, light boxes, Tite fronts and creepers'),
  coming('chess', 33, 'What happens in the forty seconds before the snap?', 'Audibles, hard counts, disguise and rotation, the helmet radio, and the week\'s game plan'),
  coming('kickoff', 34, 'Why does the kickoff look so different now?', 'Coverage lanes and returns, onside kicks, punt protection, fakes and the 2024 kickoff'),
  coming('fourth', 35, 'Why do coaches go for it on fourth down now?', 'Expected points, win probability, and the choice between going for it, kicking and punting'),
  coming('filmroom', 36, 'Can you call both sides of the ball?', 'Six real snaps to read from the quarterback\'s seat and the coordinator\'s booth'),

  // Branch P: greats before 1970 (off lesson 12)
  greats('allrounders', 101, 'Who could do everything on a football field?', 'Thorpe, Nevers and Baugh: running, passing, kicking and defending'),
  greats('runners', 102, 'What made the great runners hard to bring down?', 'Grange, Nagurski, Jim Brown and Sayers'),
  greats('receivers', 103, 'How did the first great receivers get open?', 'Hutson, Hirsch and Berry'),
  greats('trenches', 104, 'Who were the best players nobody watched?', 'Bednarik, the last sixty-minute man, Jim Parker and Forrest Gregg'),
  greats('defenders', 105, 'Who were the defenders offenses planned around?', 'Night Train Lane, Butkus, Deacon Jones and LeBeau'),
  greats('pioneers', 106, 'Who broke football\'s color line?', 'Pollard, Washington, Strode, Motley and Willis'),
  // Branch G: great plays (off lesson 23)
  plays('immaculate', 201, 'What really happened on the Immaculate Reception?', 'Pittsburgh against Oakland, December 1972, snap by snap'),
  plays('holyroller', 202, 'How did a fumble change the rule book?', 'The Holy Roller of 1978 and the rule that followed'),
  plays('musiccity', 203, 'Was the Music City Miracle a lateral?', 'Tennessee against Buffalo, January 2000'),
  plays('helmet', 204, 'How did the Helmet Catch happen?', 'Manning to Tyree in Super Bowl XLII'),
  plays('phillyspecial', 205, 'Why would a quarterback catch a pass in the Super Bowl?', 'The Philly Special in Super Bowl LII'),
  plays('minneapolis', 206, 'How did a last-second pass go all the way?', 'The Minneapolis Miracle, January 2018'),
  // Branch L: Seattle (off lesson 31)
  seattle('legion', 301, 'How did the Legion of Boom play Cover 3?', 'Pete Carroll\'s defense, press-bail corners and match rules'),
  seattle('beastquake', 302, 'Why did a run make the ground shake?', 'Marshawn Lynch\'s run against New Orleans in January 2011'),
  seattle('xlix', 303, 'Why throw from the 1-yard line?', 'Second and goal in Super Bowl XLIX, from both sides of the ball'),
  seattle('donjames', 304, 'How did Washington win a national title?', 'Don James and the 1991 Huskies'),
];

/** The branches. */
export const BRANCHES: TreeBranch[] = [
  { id: 'greats', title: 'Greats before 1970', short: 'Greats', promise: 'The all-rounders, runners, receivers, linemen, defenders and pioneers of the early game', from: 'pros', kind: 'people', color: 'var(--b-madder)', prefix: 'P' },
  { id: 'plays', title: 'Great plays', short: 'Plays', promise: 'Famous plays redrawn and run snap by snap', from: 'westcoast', kind: 'further', color: 'var(--b-gold)', prefix: 'G' },
  { id: 'seattle', title: 'Seattle', promise: 'The Legion of Boom, the Beast Quake, Super Bowl XLIX and Don James\'s Huskies', from: 'match', kind: 'local', color: 'var(--b-sound)', prefix: 'L' },
];

/** How many lessons the trunk has: "Lesson 3 of 36". */
export const TRUNK = 36;

const done = Object.values(written);
const ids = new Set(done.map((l) => l.id));
const all = [...done, ...COMING.filter((l) => !ids.has(l.id))].sort((a, b) => a.n - b.n);
const codes = lessonCodes(all, BRANCHES);

/** Every lesson in tree order, each with its code ("3", "P2"). */
export const LESSONS: readonly FootballLesson[] = all.map((l) => ({ ...l, code: l.branch ? codes.get(l.id) : undefined }));

/** The lessons that are written. */
export const WRITTEN: readonly FootballLesson[] = LESSONS.filter((l) => !l.coming);

/** A lesson by id. */
export const lessonById = (id: string): FootballLesson | undefined => LESSONS.find((l) => l.id === id);
