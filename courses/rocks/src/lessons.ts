// Every lesson, written or to come, and the branches of the lesson tree.
// Written lessons are JSON in src/lessons/; the rest are listed here as
// "coming", so the home page shows the whole plan. The plan is outline v3 in
// the project files (rocks/outline-v3.md, 7 Dec 2026).

import type { Lesson } from 'didactics/lesson';
import { lessonCodes, type TreeBranch, type TreeLesson } from 'didactics/tree';

export type RocksLesson = Lesson & TreeLesson;

const written = import.meta.glob<RocksLesson>('./lessons/*.json', { eager: true, import: 'default' });

/** A lesson not written yet: its place in the tree and what it will answer. */
export const coming = (id: string, n: number, title: string, teaches: string, more: Partial<RocksLesson> = {}): RocksLesson =>
  ({ id, n, title, teaches, parts: [], coming: true, summary: [], ...more });

const on = (branch: string, needs: string[]) => (id: string, n: number, title: string, teaches: string, more: string[] = []) =>
  coming(id, n, title, teaches, { branch, needs: [...needs, ...more] });
const sky = on('sky', ['gold']);
const pnw = on('pnw', ['cobbles']);
const albany = on('albany', ['cobbles']);
const crystals = on('crystals', ['calcite']);
const gems = on('gems', ['fake']);
const ores = on('ores', ['copper']);
const collecting = on('collecting', ['cobbles']);

const COMING: RocksLesson[] = [
  // Part I: how a mineral gives itself away
  coming('carbon', 1, 'Why is diamond hard and graphite soft?', 'Atoms and bonds, what a mineral is and what a rock is, and why to look at a wet or fresh surface'),
  coming('hard', 2, 'Why did the diamond cutter need a hammer?', 'Hardness and the Mohs scale, the pocket scratch bands, and toughness: why jade outlasts diamond under a hammer'),
  coming('calcite', 3, 'Why does a calcite crystal show two of everything?', 'Cleavage and fracture, the flash of cleavage faces, double refraction, and the ordered atoms Haüy guessed at'),
  coming('colour', 4, 'Why is the Black Prince\'s Ruby not a ruby?', 'Why colour misleads, trace atoms in ruby, sapphire and emerald, streak, and luster'),
  coming('gold', 5, 'Is it gold?', 'Heft and specific gravity, the gold pan, gold against pyrite, and the magnet'),
  // Part II: minerals of rocks, roads and rock shops
  coming('feldspar', 6, 'How did Meissen make porcelain?', 'Feldspar and quartz, the commonest minerals, told apart by cleavage flash and fracture'),
  coming('labradorite', 7, 'Why does labradorite flash blue?', 'Colour from structure: labradorite, moonstone and opal, and anorthosite'),
  coming('fibre', 8, 'How can a rock be woven into cloth?', 'The silica tetrahedron and its chains, sheets and frameworks, the dark minerals, garnet and asbestos'),
  coming('flint', 9, 'Why did Stone Age toolmakers want flint?', 'Flint, chert, agate, jasper, opal and petrified wood: quartz too fine to see'),
  coming('geode', 10, 'How does a hollow rock fill with crystals?', 'Crystals growing into open space, Steno\'s constant angles, geodes, and amethyst heated into citrine'),
  coming('copper', 11, 'Why is copper named after an island?', 'Old ocean floor on land, the green minerals, copper ore, and malachite and azurite'),
  // Part III: reading a rock
  coming('texture', 12, 'Where did Stonehenge\'s stones come from?', 'Reading texture: crystals, cemented grains or layers, and tracing a stone to its source'),
  coming('granite', 13, 'How did Egypt quarry granite with stone tools?', 'Granite, granodiorite, diorite, gabbro and anorthosite, porphyry and pegmatite'),
  coming('lava', 14, 'Why did pumice float across an ocean?', 'Basalt, andesite, dacite, obsidian, pumice and scoria, and honest naming of fine-grained rocks'),
  coming('sandstone', 15, 'Why did city sidewalks come from one kind of stone?', 'Grain size, sorting and maturity: sandstone, greywacke, bluestone, shale and conglomerate'),
  coming('limestone', 16, 'Why did one limestone refuse to fizz?', 'The vinegar test, limestone and dolostone, fossils and stromatolites, and fluorite'),
  coming('slate', 17, 'How did slate roof the world?', 'Foliation: slate, phyllite, schist and gneiss, and garnet'),
  coming('marble', 18, 'Why did Michelangelo go to Carrara?', 'Marble, quartzite, serpentinite, greenstone and hornfels'),
  coming('cobbles', 19, 'How did a trail of boulders lead to diamonds?', 'Why a beach or creek bar holds stones from far away, erratics and indicator minerals, and things that are not rocks'),
  // Part IV: stones in human hands
  coming('fake', 20, 'How did Verneuil fool the jewellers?', 'Synthetic, imitation and treated stones, how they are spotted, and what makes a stone valuable'),
  coming('graves', 21, 'Why do old marble gravestones blur?', 'How building stones weather, and naming every stone in a cemetery'),

  // Branch S: stones from the sky (off lesson 5)
  sky('chladni', 101, 'How did a shower of stones convince the scientists?', 'Chladni, the L\'Aigle fall of 1803, and the kinds of meteorite'),
  sky('meteorwrong', 102, 'Meteorite or meteorwrong?', 'Telling a meteorite from slag, iron concretions and basalt'),
  // Branch P: the Pacific Northwest (off lesson 19)
  pnw('canadian-stones', 201, 'Why are there Canadian stones on Seattle beaches?', 'The Vashon ice, Four Mile Rock and Big Rock, and what a Puget Sound beach holds'),
  pnw('cascades', 202, 'What are the Cascade volcanoes made of?', 'Andesite, dacite and basalt, tuff and lahar deposits'),
  pnw('vantage', 203, 'How did a forest end up under lava?', 'Washington\'s state gem, petrified wood, and the Columbia River basalts at Vantage'),
  pnw('twin-sisters', 204, 'Why is a mountain near Bellingham made of olivine?', 'Twin Sisters dunite, serpentinite and the mantle on the surface'),
  pnw('agates', 205, 'Where do the agates on Washington beaches come from?', 'Agate and jasper in Puget Sound gravel, and thundereggs in central Oregon'),
  pnw('stone-walk', 206, 'What is the Capitol in Olympia made of?', 'A stone walk: Wilkeson, Tenino and Chuckanut sandstones'),
  pnw('ruston', 207, 'Why is the beach at Ruston black and glassy?', 'The Asarco smelter, its slag, and the cleanup'),
  pnw('wa-collecting', 208, 'Where may you collect rocks in Washington?', 'Parks, public land, beaches and private tidelands'),
  // Branch N: Albany, Saratoga and nearby (off lesson 19)
  albany('sea-gardens', 301, 'What are the cabbage heads in Saratoga\'s limestone?', 'The Petrified Sea Gardens: Cambrian stromatolites, James Hall and Winifred Goldring'),
  albany('springs', 302, 'Why do Saratoga\'s springs fizz?', 'Carbonated water along faults, and the tufa it leaves'),
  albany('helderbergs', 303, 'What is the Helderberg escarpment made of?', 'Devonian limestone and its fossils at Thacher Park, and the caves of Schoharie'),
  albany('lake-albany', 304, 'Why is Albany built on clay and sand?', 'Glacial Lake Albany, its varves, the Pine Bush dunes, and erratics'),
  albany('slate-valley', 305, 'Why are Granville\'s roofs red, green and purple?', 'The slates of Slate Valley on the Vermont line'),
  albany('herkimer', 306, 'Why are Herkimer diamonds so clear?', 'Double-pointed quartz in the cavities of the Little Falls dolostone'),
  albany('gore', 307, 'How did a mountain of garnet become sandpaper?', 'Gore Mountain\'s giant garnets, and the anorthosite of the High Peaks'),
  albany('ny-collecting', 308, 'Where may you collect rocks in New York?', 'State land, parks and fee-dig mines'),
  // Branch M: crystals up close (off lesson 3)
  crystals('symmetry', 401, 'Why do crystals come in so few shapes?', 'Symmetry and the crystal systems'),
  crystals('laue', 402, 'How did X-rays photograph a crystal\'s atoms?', 'Von Laue\'s photograph and the Braggs\' method'),
  crystals('thin-sections', 403, 'What does a rock look like sliced thinner than paper?', 'Thin sections and polarised colours, from Nicol to Sorby'),
  crystals('polarised', 404, 'Why does polarised light make crystals glow?', 'Double refraction and polarised light'),
  // Branch G: gems further (off lesson 20)
  gems('cut-stone', 501, 'Why does a well-cut diamond sparkle?', 'Refractive index, total internal reflection and dispersion'),
  gems('kimberlite', 502, 'How do diamonds reach the surface?', 'Kimberlite pipes and the deep mantle'),
  gems('organic-gems', 503, 'Can a gem be grown by an animal?', 'Pearls, amber and coral'),
  gems('grading', 504, 'How are gems graded?', 'Colour, clarity, cut and weight'),
  // Branch O: ores and metals (off lesson 11)
  ores('cut-off', 601, 'When is a rock an ore?', 'Grade, price and the cut-off that decides what is mined'),
  ores('agricola', 602, 'What did a Renaissance mine look like?', 'Agricola\'s De re metallica of 1556'),
  ores('tin', 603, 'Why did the Bronze Age need tin?', 'Tin and copper, and the trade that carried them'),
  ores('banded-iron', 604, 'Where does iron ore come from?', 'Banded iron formations and the oxygen in the air'),
  ores('lithium', 605, 'Where will lithium come from?', 'Lithium and the rare earths now'),
  // Branch H: collecting (off lesson 19)
  collecting('collection', 701, 'How do you start a collection?', 'Labels, notes and a box of trays'),
  collecting('cleaning', 702, 'How do you clean a specimen?', 'Water, brushes and what not to use'),
];

/** The branches. */
export const BRANCHES: TreeBranch[] = [
  { id: 'sky', title: 'Stones from the sky', promise: 'Meteorites, and how to tell one from a meteorwrong', from: 'gold', kind: 'further', color: 'var(--b-moon)', prefix: 'S' },
  { id: 'pnw', title: 'The Pacific Northwest', short: 'Northwest', promise: 'Beach cobbles, volcanoes, petrified wood, olivine, agates and slag', from: 'cobbles', kind: 'local', color: 'var(--b-sound)', prefix: 'P' },
  { id: 'albany', title: 'Albany, Saratoga and nearby', short: 'Albany', promise: 'Stromatolites, fizzy springs, Herkimer diamonds and a mountain of garnet', from: 'cobbles', kind: 'local', color: 'var(--b-fir)', prefix: 'N' },
  { id: 'crystals', title: 'Crystals up close', promise: 'Symmetry, X-rays and thin sections', from: 'calcite', kind: 'further', color: 'var(--b-ice)', prefix: 'M' },
  { id: 'gems', title: 'Gems further', promise: 'Sparkle, diamond pipes, pearls and grading', from: 'fake', kind: 'further', color: 'var(--b-gold)', prefix: 'G' },
  { id: 'ores', title: 'Ores and metals', promise: 'Cut-off grade, Agricola, tin, banded iron and lithium', from: 'copper', kind: 'people', color: 'var(--b-clay)', prefix: 'O' },
  { id: 'collecting', title: 'Collecting', promise: 'Starting a collection and cleaning specimens', from: 'cobbles', kind: 'hands-on', color: 'var(--b-violet)', prefix: 'H' },
];

/** How many lessons the trunk has: "Lesson 3 of 21". */
export const TRUNK = 21;

const done = Object.values(written);
const ids = new Set(done.map((l) => l.id));
const all = [...done, ...COMING.filter((l) => !ids.has(l.id))].sort((a, b) => a.n - b.n);
const codes = lessonCodes(all, BRANCHES);

/** Every lesson in tree order, each with its code ("3", "P2"). */
export const LESSONS: readonly RocksLesson[] = all.map((l) => ({ ...l, code: l.branch ? codes.get(l.id) : undefined }));

/** The lessons that are written. */
export const WRITTEN: readonly RocksLesson[] = LESSONS.filter((l) => !l.coming);

/** A lesson by id. */
export const lessonById = (id: string): RocksLesson | undefined => LESSONS.find((l) => l.id === id);
