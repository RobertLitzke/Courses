// Every lesson, written or to come, and the branches of the lesson tree.
// Written lessons are JSON in src/lessons/; the rest are listed here as
// "coming", so the home page shows the whole plan. The plan is outline v3 in
// the project files (cooking/outline.md, 7 Dec 2026).

import type { Lesson } from 'didactics/lesson';
import { lessonCodes, type TreeBranch, type TreeLesson } from 'didactics/tree';

export type CookingLesson = Lesson & TreeLesson;

const written = import.meta.glob<CookingLesson>('./lessons/*.json', { eager: true, import: 'default' });

/** A lesson not written yet: its place in the tree and what it will answer. */
export const coming = (id: string, n: number, title: string, teaches: string, more: Partial<CookingLesson> = {}): CookingLesson =>
  ({ id, n, title, teaches, parts: [], coming: true, summary: [], ...more });

const t = (id: string, n: number, title: string, teaches: string, needs = ['pans']) => coming(id, n, title, teaches, { branch: 'tools', needs });
const c = (id: string, n: number, title: string, teaches: string, needs = ['pot']) => coming(id, n, title, teaches, { branch: 'cuisines', needs });
const l = (id: string, n: number, title: string, teaches: string, needs = ['roasting']) => coming(id, n, title, teaches, { branch: 'lighter', needs });

const COMING: CookingLesson[] = [
  // Part I: taste
  coming('taste', 1, 'Why does restaurant food taste better than mine?', 'The five tastes, richness, chilli heat and aroma; what restaurant cooks add; tasting a dish to find what it lacks'),
  coming('salt', 2, 'When should you salt?', 'What salt does to taste, osmosis and diffusion, salting early or late, the 1 percent anchor and your own pinch'),
  coming('acid', 3, 'Why does a squeeze of lemon fix a heavy dish?', 'pH, sourness against sweetness and richness, acid to finish or to keep things firm, quick pickles'),
  coming('fat', 4, 'Why do spices go into hot oil first, and which fat do you use?', 'Fat as a solvent for aroma, blooming spices, and choosing a fat by heat and then by flavour'),
  coming('umami', 5, 'Why do kombu and shiitake taste stronger together?', 'Glutamate and nucleotides, synergy against stacking, and MSG'),
  coming('chilli', 6, 'How do you rescue a dish that is too hot?', 'Capsaicin and the heat receptors, mustard and wasabi, dairy and dilution, adding heat in stages'),
  coming('aroma', 7, 'Why do some herbs go in at the start, and why is crushed garlic sharper?', 'Smell and flavour, woody and tender herbs, toasting spices, and the raw bite of garlic and onion'),
  // Part II: heat
  coming('heat', 8, 'Why does a thick piece take so much longer?', 'Conduction, convection and radiation, the square law for thickness, and carry-over cooking'),
  coming('pans', 9, 'Why does food stick, and how hot is hot?', 'Pan materials, preheating, searing heat against gentle heat and the cue for each'),
  coming('browning', 10, 'Why do my mushrooms go grey, and how do onions go brown?', 'Water as the thermostat, the Maillard reaction, crowding, deglazing and pH'),
  coming('roasting', 11, 'Why does one tray roast and another steam?', 'Oven heat, tray colour and rack position, fans and air fryers, and cutting for one finish time'),
  coming('water', 12, 'Why does rice come out wet one day and burnt the next?', 'Boiling and simmering, evaporation by pot width and lid, rice water, and how a rice cooker knows'),
  coming('pot', 13, 'How do you build a soup, stew or curry?', 'Layering a wet dish: aromatics, spices and pastes in fat, deglazing, simmering and reducing, the finish'),
  coming('beans', 14, "Why won't my beans soften?", 'Seed coats, salt in the soak, acid and calcium, baking soda, and boiling kidney beans safely'),
  coming('pressure', 15, 'How does a pressure cooker cook chickpeas in 40 minutes?', 'Boiling point and pressure, what pressure suits and what it does not, and altitude'),
  coming('wok', 16, 'Why does a stir-fry need a hot wok and small batches?', 'Heat capacity and recovery, burner power, wok hei, mise en place, and frying in a wok'),
  // Part III: texture
  coming('eggs', 17, 'Why do custards curdle?', 'How heat sets protein, egg temperatures and time, water baths and tempering'),
  coming('vegetables', 18, 'Why does broccoli go grey and soft?', 'Cell walls and pectin, chlorophyll and acid, blanching, and potatoes that hold their shape'),
  coming('starch', 19, 'Why is my sauce lumpy, or thin?', 'Starch swelling, flour and cornflour, roux and slurries, and what thins a sauce'),
  coming('crisp', 20, 'Why is my tofu soggy, and why does crisp go soft?', 'Crisp surfaces, water moving into a crisp crust, starch coats, and how to flavour and crisp tofu'),
  coming('emulsions', 21, 'Why does mayonnaise hold, and how do you bring a split sauce back?', 'Oil, water and emulsifiers, droplet size, and rescuing aioli, vinaigrette and tahini'),
  coming('cheese', 22, 'Why does paneer hold its shape when mozzarella melts?', 'Casein and calcium, cheeses that hold or melt, smooth cheese sauces, and yogurt in a hot curry'),
  coming('bread', 23, 'Can you make bread without kneading?', 'Yeast, gluten, and time doing the work of kneading'),
  coming('dessert', 24, 'Can you make a set dessert in an hour?', 'What sets a dessert and how long each takes: agar, starch, chocolate and eggs'),
  // Part IV: planning
  coming('weeknight', 25, 'How do you get everything done at once?', 'The critical path, mise en place, and flavour bases kept ready'),
  coming('adapt', 26, 'How do you change a recipe and still have it work?', 'Scaling, substituting by job, and fixing a dish mid-cook'),
  coming('meal-prep', 27, 'How do you cook once and eat well all week?', 'Components not meals, cooling and storing safely, and assembling fresh'),
  coming('leftovers', 28, 'Why does day-old rice make better fried rice?', 'Staling and retrogradation, reheating and re-crisping, and leftovers into new dishes'),
  coming('no-recipe', 29, 'Can you cook without a recipe?', 'A framework for any dish, ratios worth knowing, and tasting as you go'),

  // Branch T: tools (off lesson 9)
  t('frying', 101, 'Why isn\'t food fried in hot oil greasy?', 'Steam against oil, oil temperature and recovery, batters, and oil fires'),
  t('knife', 102, 'Why is a sharp knife safer?', 'Edges, cutting rather than crushing, and how the cut changes onion and garlic', ['aroma']),
  t('microwave', 103, 'Why does the microwave heat unevenly?', 'How a microwave heats water, hot and cold spots, and standing time', ['heat']),
  t('blender', 104, 'Why does pounded curry paste taste different from blended?', 'Blenders, food processors and the mortar, and what each does to cells', ['aroma']),
  t('thermometer', 105, 'Is your oven the temperature it says?', 'Thermometers, checking an oven, and what "medium" means on each hob'),
  t('cast-iron', 106, 'How do you look after cast iron and carbon steel?', 'Seasoning as polymerised oil, rust, and what each pan forgives'),
  // Branch C: cuisines as systems (off lesson 13)
  c('thai', 201, 'How does a Thai dish balance four tastes at once?', 'Sour, sweet, salty and hot in one dish, and curry paste'),
  c('indian', 202, 'Why do Indian recipes add spices three times?', 'Whole spices, aromatics, ground spices and a finishing tadka'),
  c('italian', 203, 'How does Italian cooking do so much with so little?', 'Few ingredients, starch and cheese, and timing'),
  c('mexican', 204, 'Why toast a dried chilli before soaking it?', 'Dried chillies, toasting and soaking, and salsas raw and roasted'),
  c('japanese', 205, 'Why does so much Japanese food start with dashi?', 'Dashi, miso and soy as the base of a cuisine', ['pot', 'umami']),
  c('sichuan', 206, 'Why is there no fish in fish-fragrant aubergine?', 'Compound flavours, numbing and hot, and doubanjiang', ['pot', 'chilli']),
  // Branch L: lighter (off lesson 11)
  l('less-salt', 301, 'How do you keep the flavour with less salt?', 'Acid, umami and salt on the surface', ['salt', 'umami']),
  l('creamy', 302, 'How do you make a sauce creamy without cream?', 'Cashews, white beans, blended vegetables and yogurt', ['roasting']),
  l('less-oil', 303, 'How do you get crisp with less oil?', 'Air fryers, hot ovens and thin coats'),
  l('less-sugar', 304, 'What does sugar do in a dessert besides sweeten?', 'Sugar as moisture, browning and structure, and cutting it back', ['roasting']),
  l('protein-bowl', 305, 'How do you build a filling bowl?', 'Legumes, grains, tofu, yogurt and eggs, and how much protein each brings', ['roasting']),
  l('takeaway', 306, 'How do you make takeaway at home, lighter?', 'Fried rice, curry and noodles with less oil and the same flavour', ['roasting']),
];

/** The launch branches: tools, cuisines as systems, and lighter cooking. */
export const BRANCHES: TreeBranch[] = [
  { id: 'tools', title: 'Tools', promise: 'Frying, knives, the microwave, the blender, the thermometer and cast iron', from: 'pans', kind: 'hands-on', color: 'var(--b-violet)', prefix: 'T' },
  { id: 'cuisines', title: 'Cuisines as systems', short: 'Cuisines', promise: 'How Thai, Indian, Italian, Mexican, Japanese and Sichuan cooking build flavour', from: 'pot', kind: 'people', color: 'var(--b-clay)', prefix: 'C' },
  { id: 'lighter', title: 'Lighter', promise: 'Less salt, less cream, less oil and less sugar, with the same flavour', from: 'roasting', kind: 'further', color: 'var(--b-gold)', prefix: 'L' },
];

/** How many lessons the trunk has: "Lesson 3 of 29". */
export const TRUNK = 29;

const done = Object.values(written);
const ids = new Set(done.map((x) => x.id));
const all = [...done, ...COMING.filter((x) => !ids.has(x.id))].sort((a, b) => a.n - b.n);
const codes = lessonCodes(all, BRANCHES);

/** Every lesson in tree order, each with its code ("3", "T2"). */
export const LESSONS: readonly CookingLesson[] = all.map((x) => ({ ...x, code: x.branch ? codes.get(x.id) : undefined }));

/** The lessons that are written. */
export const WRITTEN: readonly CookingLesson[] = LESSONS.filter((x) => !x.coming);

/** A lesson by id. */
export const lessonById = (id: string): CookingLesson | undefined => LESSONS.find((x) => x.id === id);
