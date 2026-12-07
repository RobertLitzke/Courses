// The specimens: individual stones of each species, as a reader would meet
// them. Every species has a fresh one; the common ones also have a weathered
// one, an odd-coloured one or one with a misleading result, because those are
// what fool people outdoors. A specimen's id is saved in readers' progress:
// never change one, only add.

import type { Look } from './look';
import { SPECIES, species, type Species } from './species';
import { expected, type Result, type TestId } from './tests';

export interface Specimen {
  id: string;
  species: string;
  /** Where it was found or what is odd about it, shown with the answer. */
  note?: string;
  /** A weathered crust over it, until it is wet. */
  weathered?: boolean;
  /** Changes to the species' look: an odd colour, say. */
  look?: Partial<Look>;
  /** Results that differ from the species' usual ones. */
  results?: Partial<Record<TestId, Result>>;
  /** Fixes the drawing. */
  seed: number;
}

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** The odd ones, added to the fresh specimen every species has. */
const EXTRA: Omit<Specimen, 'seed'>[] = [
  { id: 'quartz-pebble', species: 'quartz', note: 'A white vein-quartz pebble from a gravel bar, rounded and frosted.', look: { crystal: undefined, base: '#efece6', translucent: false, sheen: 'wax' } },
  { id: 'quartz-rose', species: 'quartz', note: 'Rose quartz: pink, like many feldspars, but glassy and without flat flashes.', look: { crystal: undefined, base: '#e7b8b8' } },
  { id: 'quartz-rusty', species: 'quartz', note: 'Quartz stained with rust along a crack.', look: { crystal: undefined, base: '#e6dccd', tarnish: '#b5743a' } },
  { id: 'kspar-white', species: 'k-feldspar', note: 'White potassium feldspar: the pink rule does not always hold.', look: { base: '#ece6da' } },
  { id: 'plag-weathered', species: 'plagioclase', weathered: true, note: 'Weathered feldspar turns chalky as it begins to rot to clay.', results: { flash: { value: 'dull', text: 'Chalky and dull; nothing flashes until you find a fresh break.' } } },
  { id: 'calcite-white', species: 'calcite', note: 'Milky white calcite from a vein.', look: { translucent: false, base: '#f2ede2' } },
  { id: 'fluorite-green', species: 'fluorite', note: 'Green fluorite: the same mineral as the purple.', look: { base: '#6faa7a' } },
  { id: 'fluorite-yellow', species: 'fluorite', note: 'Yellow fluorite.', look: { base: '#e2c25a' } },
  { id: 'pyrite-tarnished', species: 'pyrite', note: 'Pyrite tarnished brown; its streak is still greenish black.', look: { tarnish: '#7a5a3a' } },
  { id: 'hematite-red', species: 'hematite', note: 'Earthy red hematite: red-brown streak, like the shiny black kind.', look: { base: '#8a3324', sheen: 'dull' }, results: { scratch: { value: 'steel', text: 'Steel scratches this earthy kind; a fingernail does not.' } } },
  { id: 'hematite-kidney', species: 'hematite', note: 'Kidney ore: rounded lumps of hematite.', look: { crystal: undefined, base: '#2e2a2c' } },
  { id: 'magnetite-sand', species: 'magnetite', note: 'Black sand from a beach, gathered with a magnet.', look: { crystal: undefined, grains: [{ color: '#18181a', share: 0.7, size: 0.02, shape: 'round' }] } },
  { id: 'gold-flake', species: 'gold', note: 'A flake from a gold pan.', look: { base: '#e0b43a' } },
  { id: 'chalcopyrite-peacock', species: 'chalcopyrite', note: 'Tarnished chalcopyrite, sold in rock shops as "peacock ore".', look: { tarnish: '#3a5ab0' } },
  { id: 'garnet-pebble', species: 'garnet', note: 'A worn garnet from a stream.', look: { crystal: undefined } },
  { id: 'agate-beach', species: 'agate', note: 'A beach agate: frosted, but glowing orange with a torch behind it.', weathered: true },
  { id: 'jasper-yellow', species: 'jasper', note: 'Yellow jasper.', look: { base: '#b8902a' } },
  { id: 'jasper-green', species: 'jasper', note: 'Green jasper, easy to take for a greenstone; it is harder.', look: { base: '#4a6a48' } },
  { id: 'granite-weathered', species: 'granite', weathered: true, note: 'A granite boulder with a brown weathered crust.' },
  { id: 'granite-grey', species: 'granite', note: 'Grey granite, with white potassium feldspar.', look: { grains: [{ color: '#ece7df', share: 0.35, size: 0.06, shape: 'block' }, { color: '#bcc0be', share: 0.3, size: 0.05, shape: 'glass' }, { color: '#1f1c1a', share: 0.08, size: 0.03, shape: 'flake' }] } },
  { id: 'granodiorite-weathered', species: 'granodiorite', weathered: true, note: 'A beach cobble of granodiorite, dull until wet.' },
  { id: 'diorite-weathered', species: 'diorite', weathered: true, note: 'A weathered diorite cobble.' },
  { id: 'gabbro-weathered', species: 'gabbro', weathered: true, note: 'A weathered gabbro cobble.', results: { magnet: { value: 'no', text: 'The magnet ignores this one: not every gabbro has enough magnetite to show.' } } },
  { id: 'basalt-weathered', species: 'basalt', weathered: true, note: 'A brown-crusted basalt cobble; dark when wet or broken.' },
  { id: 'basalt-nomag', species: 'basalt', note: 'A basalt whose magnetite is too sparse for a fridge magnet to feel.', results: { magnet: { value: 'no', text: 'The magnet ignores it.' } } },
  { id: 'andesite-weathered', species: 'andesite', weathered: true, note: 'A grey-brown andesite cobble from a volcano\'s flank.' },
  { id: 'andesite-red', species: 'andesite', note: 'Andesite oxidised red-purple near a vent.', look: { base: '#7a4a48' } },
  { id: 'dacite-pink', species: 'dacite', note: 'Pinkish dacite.', look: { base: '#bfa09a' } },
  { id: 'obsidian-snowflake', species: 'obsidian', note: '"Snowflake" obsidian, with white crystals starting to grow in the glass.', look: { grains: [{ color: '#d8d6d0', share: 0.08, size: 0.06, shape: 'round' }] } },
  { id: 'pumice-grey', species: 'pumice', note: 'Grey pumice, with stretched holes.', look: { base: '#b9b6ad' } },
  { id: 'sandstone-red', species: 'sandstone', note: 'Red sandstone, coloured by a film of iron oxide on each grain.', look: { base: '#b0583a', grains: [{ color: '#c06a48', share: 0.5, size: 0.015, shape: 'round' }] } },
  { id: 'sandstone-weathered', species: 'sandstone', weathered: true, note: 'Sandstone that rubs off as loose sand on the fingers.', results: { scratch: { value: null, text: 'Grains rub off under the steel, leaving a trail that is not a scratch: the test tells nothing here.' } } },
  { id: 'greywacke-weathered', species: 'greywacke', weathered: true, note: 'A greywacke cobble, dull grey-brown.' },
  { id: 'shale-red', species: 'shale', note: 'Red shale.', look: { base: '#7a3a2e', bands: { colors: ['#6e342a', '#86443a'], width: 0.04 } } },
  { id: 'argillite-weathered', species: 'argillite', weathered: true, note: 'A smooth, dark beach cobble of argillite.' },
  { id: 'limestone-weathered', species: 'limestone', weathered: true, note: 'Grey limestone with a pitted, rain-etched surface.' },
  { id: 'limestone-tan', species: 'limestone', note: 'Fine tan limestone, easy to take for a sandstone until the vinegar.', look: { base: '#c9b38e' } },
  { id: 'dolostone-cavity', species: 'dolostone', note: 'Dolostone with a cavity lined with clear quartz crystals.', look: { grains: [{ color: '#f4f2ee', share: 0.05, size: 0.06, shape: 'glass' }] } },
  { id: 'chert-red', species: 'chert', note: 'Red ribbon chert.', look: { base: '#8a3a30', bands: { colors: ['#8a3a30', '#6e2c26', '#a2584a'], width: 0.05 } } },
  { id: 'chert-weathered', species: 'chert', weathered: true, note: 'A dull chert cobble; it still scratches glass.' },
  { id: 'coal-shiny', species: 'coal', note: 'Shiny anthracite coal.', look: { sheen: 'glass' } },
  { id: 'slate-green', species: 'slate', note: 'Green roofing slate.', look: { base: '#4d6050' } },
  { id: 'slate-purple', species: 'slate', note: 'Purple roofing slate.', look: { base: '#5a4458' } },
  { id: 'schist-weathered', species: 'schist', weathered: true, note: 'A weathered schist; it still glitters when it catches the light.' },
  { id: 'gneiss-weathered', species: 'gneiss', weathered: true, note: 'A gneiss cobble, its bands faint until wet.' },
  { id: 'gneiss-pink', species: 'gneiss', note: 'Pink-banded gneiss.', look: { bands: { colors: ['#e3b4a0', '#2a2824', '#f0dcd0', '#3a3530'], width: 0.06, wavy: true } } },
  { id: 'marble-grey', species: 'marble', note: 'Grey-veined marble.', look: { bands: { colors: ['#efece6', '#efece6', '#9a9a98'], width: 0.04, wavy: true } } },
  { id: 'marble-weathered', species: 'marble', weathered: true, note: 'An old marble step, its surface sugary and rough.' },
  { id: 'quartzite-pink', species: 'quartzite', note: 'Pink quartzite.', look: { base: '#d9a99a' } },
  { id: 'quartzite-weathered', species: 'quartzite', weathered: true, note: 'A well-rounded quartzite cobble.' },
  { id: 'serpentinite-weathered', species: 'serpentinite', weathered: true, note: 'A pale-crusted serpentinite cobble, slick where fresh.' },
  { id: 'greenstone-weathered', species: 'greenstone', weathered: true, note: 'A dull green greenstone cobble.' },
  { id: 'greenstone-veined', species: 'greenstone', note: 'Greenstone with white veins of quartz and calcite.', look: { bands: { colors: ['#4b5a42', '#4b5a42', '#4b5a42', '#e8e4da'], width: 0.03, wavy: true } } },
  { id: 'slag-blue', species: 'slag', note: 'Glassy blue-black slag from a beach below an old smelter.' },
  { id: 'brick-worn', species: 'brick', note: 'A brick worn round by the waves.' },
  { id: 'concrete-worn', species: 'concrete', note: 'A chunk of concrete rounded on a beach.' },
  { id: 'glass-worn', species: 'glass', weathered: true, note: 'Beach glass, frosted by the sand.' },
  { id: 'petrified-weathered', species: 'petrified-wood', weathered: true, note: 'A piece of petrified wood, its grain clear when wet.' },
  { id: 'labradorite-cobble', species: 'labradorite', weathered: true, note: 'A dull grey cobble that flashes blue at one angle once wet.' },
];

/** Every specimen: one fresh one per species, then the odd ones. */
export const SPECIMENS: readonly Specimen[] = [
  ...SPECIES.map((s) => ({ id: s.id, species: s.id, seed: hash(s.id) })),
  ...EXTRA.map((x) => ({ ...x, seed: hash(x.id) })),
];

const byId = new Map(SPECIMENS.map((s) => [s.id, s]));

export function specimen(id: string): Specimen {
  const s = byId.get(id);
  if (!s) throw new Error(`No specimen "${id}"`);
  return s;
}

export const hasSpecimen = (id: string): boolean => byId.has(id);

/** The specimens of a species. */
export const specimensOf = (speciesId: string): Specimen[] => SPECIMENS.filter((x) => x.species === speciesId);

/** What test `t` shows on specimen `x`: its own result if it has one, else its species' usual one. */
export function resultFor(x: Specimen, t: TestId): Result {
  const own = x.results?.[t];
  if (own) return own;
  if (t === 'wet' && x.weathered) return { value: null, text: 'Wet, the dull crust fades and the colours and grains underneath show.' };
  return expected(species(x.species), t);
}

/** A specimen's look: its species' look with its own changes. */
export function lookOf(x: Specimen): Look {
  const base = species(x.species).look;
  return { ...base, ...x.look };
}

export const speciesOf = (x: Specimen): Species => species(x.species);
