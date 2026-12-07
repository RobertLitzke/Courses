// The home tests: a fixed set of eleven, numbered, each done with a pocket
// kit at the kitchen table or on a walk. A lesson's collapsed "Home test" box
// names one or two by number (figures/home-test.ts), and the Home tests page
// lists them all with the kit (home-tests-page.ts). The tray's tests are the
// same ones (models/specimens tests.ts carries the numbers).

export interface HomeTest {
  n: number;
  title: string;
  /** What to do, in one or two sentences. */
  how: string;
  /** What it tells you. */
  tells: string;
  /** A safety note, if it needs one. */
  safety?: string;
  /** About how long it takes. */
  time: string;
}

export const KIT = [
  'your fingernail',
  'a steel pocket knife',
  'a glass bottle or jar',
  'unglazed porcelain: the rough ring under a mug, or the back of a plain porcelain tile',
  'a fridge magnet',
  'a 10x hand lens',
  'white vinegar, and a nail to scrape a little powder',
  'a spray bottle of water',
  'a torch',
  'safety glasses, for any hammering',
];

export const HOME_TESTS: readonly HomeTest[] = [
  { n: 1, title: 'The wet look', time: '1 minute', how: 'Spray the stone with water, or dip it, and look again, with the lens if you have one.', tells: 'Water fills the scratches in a dull or weathered surface, so the true colours and grains show through.' },
  { n: 2, title: 'Scratch bands', time: '2 minutes', how: 'Try to scratch the stone with a fingernail, then with steel; then try to scratch glass with a sharp corner of the stone. Rub the mark with a wet finger: a powder trail wipes off, a scratch stays.', tells: 'Softer than a fingernail (below about 2.5 on the Mohs scale), softer than steel and glass (below about 5.5), or harder than glass.', safety: 'Hold the glass flat on a table, not in your hand.' },
  { n: 3, title: 'The flash', time: '1 minute', how: 'Turn the stone slowly under a lamp or in sunlight, watching for flat faces that light up all at once.', tells: 'Faces that flash together are cleavage; curved, shell-like breaks that never flash together are fracture.' },
  { n: 4, title: 'Streak', time: '1 minute', how: 'Rub the stone firmly across unglazed porcelain and look at the colour of the powder it leaves.', tells: 'The colour of the mineral\'s powder, which is steadier than the colour of the stone. A hard mineral leaves no streak and scratches the porcelain instead.' },
  { n: 5, title: 'Heft', time: '1 minute', how: 'Hold the stone in one hand and a quartz pebble of about the same size in the other.', tells: 'Whether it is light, ordinary or heavy for its size: metal ores, garnet and meteorites are heavy, pumice and coal light.' },
  { n: 6, title: 'The magnet', time: '1 minute', how: 'Touch a fridge magnet to the stone. For a weak pull, hang the magnet on a thread and bring the stone close.', tells: 'Magnetite, many basalts and gabbros, and most meteorites pull on a magnet.' },
  { n: 7, title: 'Edge light', time: '1 minute', how: 'Shine a torch through a thin edge of the stone in a dim room.', tells: 'Agate, chalcedony and flint glow at a thin edge; jasper, most cherts and most rocks stay dark.' },
  { n: 8, title: 'The float', time: '1 minute', how: 'Drop the stone into a glass of water.', tells: 'Pumice floats; nearly every other stone sinks.' },
  { n: 9, title: 'The rub', time: '1 minute', how: 'Rub a pinch of fine sediment, or powder scraped from a soft rock, between finger and thumb.', tells: 'Sand feels gritty; silt feels smooth and floury, like talc; clay feels sticky and can be rolled into a thread when damp.', safety: 'Never taste a stone or test its grit on your teeth.' },
  { n: 10, title: 'The fizz', time: '3 minutes', how: 'Scrape a little powder from the stone with a nail onto a saucer and add a few drops of white vinegar. Watch closely.', tells: 'Calcite, limestone, marble and concrete bubble at once; dolomite and dolostone only slowly; quartz and most other stones never.' },
  { n: 11, title: 'Sort a handful', time: '10 minutes', how: 'Wet ten cobbles from a beach, creek or garden, and sort them with the lens: interlocking crystals, cemented grains, layers or bands, or none of these.', tells: 'The three rock families, and the stones that fit none of them (glass, slag, brick, concrete).' },
];

export const homeTest = (n: number): HomeTest | undefined => HOME_TESTS.find((t) => t.n === n);
