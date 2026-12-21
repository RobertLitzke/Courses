// Every lesson, written or to come, and the branches of the lesson tree.
// Written lessons are JSON in src/lessons/; the rest are listed here as
// "coming", so the home page shows the whole plan. The plan is Rob's
// restructure of 21 Dec 2026 and the harvest map built from it (Claude Doc).

import type { Lesson } from 'didactics/lesson';
import { lessonCodes, type TreeBranch, type TreeLesson } from 'didactics/tree';

export type FootballLesson = Lesson & TreeLesson;

const written = import.meta.glob<FootballLesson>('./lessons/*.json', { eager: true, import: 'default' });

/** A lesson not written yet: its place in the tree and what it will answer. */
export const coming = (id: string, n: number, title: string, teaches: string, more: Partial<FootballLesson> = {}): FootballLesson =>
  ({ id, n, title, teaches, parts: [], coming: true, summary: [], ...more });

const on = (branch: string, needs: string[]) => (id: string, n: number, title: string, teaches: string, more: string[] = []) =>
  coming(id, n, title, teaches, { branch, needs: [...needs, ...more] });
const greats = on('greats', ['option']);
const plays = on('plays', ['toe']);
const seattle = on('seattle', ['match']);

const COMING: FootballLesson[] = [
  // Rob's restructure of 21 Dec 2026 (harvest map, Claude Doc): the trunk is
  // story-led and weighted toward 1969 and earlier, and the mechanics come in
  // where someone first used them to break the game. Lessons keep their old
  // ids where their core carried over, so readers' progress stays.
  // Part I: 1880 to 1933
  coming('downs', 1, 'The game that almost bored itself to death', 'The block games of 1880 and 1881, Walter Camp\'s downs, the kicker\'s era of scoring, and why early teams punted on early downs'),
  coming('wedge', 2, 'Human battering rams', 'The flying wedge, mass plays at the line, the deaths of 1905 and 1909, and the rules that put seven men on the line'),
  coming('pass', 3, 'A summer on the beach at Cedar Point', 'The early pass rules, eligible receivers, and Dorais and Rockne at West Point in 1913'),
  coming('wing', 4, 'The ball under the jersey', 'Carlisle and Pop Warner, the single wing, counting blockers at the hole, and Jim Thorpe at Harvard in 1911'),
  coming('seven', 5, 'Seven Blocks of Granite', 'Fordham and Pitt\'s scoreless ties, and the 7-diamond, the 6-2 and the 5-3 against the single wing'),
  coming('pros', 6, 'Football on a circus floor', 'Heffelfinger, Canton, Grange, the indoor playoff of 1932 and the NFL\'s own rules of 1933'),
  // Part II: 1934 to 1949
  coming('routes', 7, 'Don Hutson and the sharp cut', 'Hutson\'s changes of speed and direction, stems and breaks, and the route tree later coaches numbered'),
  coming('baugh', 8, 'Sammy Baugh and the deep field', 'Washington\'s 1937 title, why safeties retreated, and early man and zone coverage'),
  coming('motion', 9, '73 to 0', 'The 1940 championship, the modern T formation, the man in motion, and the counter'),
  coming('platoons', 10, 'The war and the end of the sixty-minute man', 'Wartime substitution rules, Michigan\'s platoons against Army in 1945, the 1953 college rollback, and personnel groups'),
  coming('pioneers', 11, 'The color line and the AAFC', 'Kenny Washington and Woody Strode, Marion Motley and Bill Willis, and Paul Brown\'s draw play'),
  coming('option', 12, 'Leave him unblocked', 'Don Faurot\'s split T at Missouri in 1941, the option read and the conflict defender'),
  // Part III: 1950 to 1969
  coming('umbrella', 13, 'The ambush in Philadelphia', 'The Browns\' first NFL game in 1950, Steve Owen\'s Umbrella defense, and four deep defenders'),
  coming('fourthree', 14, 'Landry, Huff and the 4-3', 'Tom Landry\'s 4-3 at the Giants, Sam Huff\'s keys, gaps and techniques, one gap or two'),
  coming('rams', 15, 'The 1951 Rams', 'Waterfield and Van Brocklin, Elroy Hirsch at flanker, and stretching one defender with two receivers'),
  coming('tv', 16, 'The Greatest Game', 'The 1958 championship, Unitas and Berry, the two-minute drill and overtime, and television'),
  coming('gaps', 17, 'Jim Brown against eight in the box', 'Counting the box, run fits, force, spill and the alley, and the runner they were built to stop'),
  coming('sweep', 18, 'The Packers Sweep', 'Lombardi\'s power sweep, running to daylight, and the play everyone knew was coming'),
  coming('wishbone', 19, 'The I and the Wishbone', 'The I formation at VMI and USC, Emory Bellard\'s Wishbone at Texas in 1968, and the triple option'),
  coming('afl', 20, 'The other league', 'The AFL, Sid Gillman\'s vertical passing, Al Davis and Lance Alworth'),
  coming('namath', 21, 'Super Bowl III', 'Namath\'s guarantee, Matt Snell behind Winston Hill, audibles against the blitz, and the Colts\' misses'),
  coming('toe', 22, 'Kicking sideways', 'Straight-on and soccer-style kicking, the goalposts\' move in 1974, and Groza, Gogolak and Blanda'),
  // Part IV: 1970 to 1999
  coming('seventies', 23, 'The dead-ball era', 'Landry\'s Flex, the Steel Curtain\'s Cover 2, the sack, and the holes in two deep'),
  coming('threefour', 24, 'The No-Name Defense and the 3-4', 'The 3-4 front, the nose tackle, and the disguised fourth rusher'),
  coming('coryell', 25, '1978 opens the sky', 'The Blount rule, the five-yard chuck zone, Air Coryell and the Epic in Miami'),
  coming('westcoast', 26, 'Bill Walsh\'s short passing game', 'The West Coast offense, progressions, scripted plays, and The Catch'),
  coming('rush', 27, 'Lawrence Taylor and the 46', 'The edge rusher and the left tackle, the 46 front, and the hot receiver'),
  coming('zoneblitz', 28, 'The zone blitz', 'LeBeau\'s zone blitz: five rushers, three deep, three under, and simulated pressure'),
  coming('shoot', 29, 'Receivers who choose their routes', 'The run and shoot, the Air Raid, option routes, Mesh and Four Verticals'),
  coming('tampa', 30, 'Let Thurman Thomas run', 'Belichick\'s Super Bowl XXV plan, Cover 2\'s weak middle, the Tampa 2 and Smash'),
  // Part V: 2000 to now
  coming('zone', 31, 'No fixed hole', 'Zone blocking, the wide zone and its cutback, play action and pre-snap motion'),
  coming('read', 32, 'Old ghosts in the shotgun', 'The zone read, the RPO, the conflict defender again, and the scrape exchange'),
  coming('match', 33, 'Saban\'s pattern matching', 'Pattern-match coverage: Cover 3 match and Quarters'),
  coming('chess', 34, 'The forty seconds before the snap', 'Audibles, disguise, two-high shells and rotation after the snap'),
  coming('fourth', 35, 'Fourth down and the new kickoff', 'Expected points, win probability, two-point tries, and the 2024 kickoff'),
  coming('filmroom', 36, 'Call both sides', 'Six real snaps from a century of football, read from both sides of the ball'),

  // Branch P: greats before 1970 (off lesson 12)
  greats('allrounders', 101, 'The last iron men', 'Ernie Nevers and Chuck Bednarik, who played nearly every minute'),
  greats('runners', 102, 'The blizzard and the runners', 'Van Buren through the snow, Perry, McElhenny, Matson and Moore'),
  greats('trenches', 103, 'Pass blocking with hands tied', 'Jim Parker, Forrest Gregg and the blocking rules before 1978'),
  greats('defenders', 104, 'The outlaws of defense', 'Larry Wilson, Dick Butkus and Willie Wood'),
  greats('icebowl', 105, 'The Ice Bowl', 'Green Bay against Dallas at -13°F, December 31, 1967, and the last drive'),
  greats('bidding', 106, 'The bidding war', 'Rival drafts, baby-sitting draft picks, and the 1966 merger'),
  // Branch G: great plays (off lesson 22)
  plays('immaculate', 201, 'What really happened on the Immaculate Reception?', 'Pittsburgh against Oakland, December 1972, snap by snap'),
  plays('holyroller', 202, 'How did a fumble change the rule book?', 'The Holy Roller of 1978 and the rule that followed'),
  plays('musiccity', 203, 'Was the Music City Miracle a lateral?', 'Tennessee against Buffalo, January 2000'),
  plays('helmet', 204, 'How did the Helmet Catch happen?', 'Manning to Tyree in Super Bowl XLII'),
  plays('phillyspecial', 205, 'Why would a quarterback catch a pass in the Super Bowl?', 'The Philly Special in Super Bowl LII'),
  plays('minneapolis', 206, 'How did a last-second pass go all the way?', 'The Minneapolis Miracle, January 2018'),
  // Branch L: Seattle (off lesson 33)
  seattle('legion', 301, 'How did the Legion of Boom play Cover 3?', 'Pete Carroll\'s defense, press-bail corners and match rules'),
  seattle('beastquake', 302, 'Why did a run make the ground shake?', 'Marshawn Lynch\'s run against New Orleans in January 2011'),
  seattle('xlix', 303, 'Why throw from the 1-yard line?', 'Second and goal in Super Bowl XLIX, from both sides of the ball'),
  seattle('donjames', 304, 'How did Washington win a national title?', 'Don James and the 1991 Huskies'),
];

/** The branches. */
export const BRANCHES: TreeBranch[] = [
  { id: 'greats', title: 'Greats before 1970', short: 'Greats', promise: 'Iron men, runners, linemen, defenders, the Ice Bowl and the bidding war', from: 'option', kind: 'people', color: 'var(--b-madder)', prefix: 'P' },
  { id: 'plays', title: 'Great plays', short: 'Plays', promise: 'Famous plays redrawn and run snap by snap', from: 'toe', kind: 'further', color: 'var(--b-gold)', prefix: 'G' },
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
