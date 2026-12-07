// What each kind of stone is like: the properties the home tests read, and
// how it looks. One entry per species (a mineral, a variety worth naming,
// a rock, or a thing that is not a rock at all, such as slag). Values are
// the usual ranges in field guides (Klein and Philpotts, Earth Materials;
// mindat.org); a hand sample can stray outside them, which is what the
// specimens' overrides are for.
//
// Ids are saved in readers' progress (through specimen ids): never change one.

import type { Look } from './look';

export type Kind = 'mineral' | 'rock' | 'gem' | 'not-rock';

/** How a stone breaks, as the flash test sees it. */
export type Breaks = 'flat' | 'shell' | 'specks' | 'dull' | 'sheets';
/** What a magnet does. */
export type Magnet = 'strong' | 'weak' | 'no';
/** What vinegar does: bubbles on the stone, only on scraped powder, or nothing. */
export type Fizz = 'fizzes' | 'powder' | 'no';
/** What a hand lens shows of a rock's make-up. */
export type Texture = 'crystals' | 'grains' | 'layers' | 'glass' | 'holes' | 'one';

export interface Species {
  id: string;
  /** The name the reader picks: "granite", "pyrite". */
  name: string;
  kind: Kind;
  /** Mohs hardness, low to high, of a fresh surface. */
  hardness: [number, number];
  /** Specific gravity (how heavy for its size), low to high. A rock's is its whole bulk. */
  sg: [number, number];
  /** The colour of its powder; null when it leaves none (harder than porcelain) or a white one nobody can see. */
  streak: string | null;
  breaks: Breaks;
  magnet: Magnet;
  fizz: Fizz;
  /** A torch shone through a thin edge makes it glow. */
  edge: boolean;
  /** It floats in water. */
  floats?: boolean;
  /** What a 10x lens shows. Minerals are 'one'. */
  texture: Texture;
  /** One line on what it is, for the tray's answer. */
  about: string;
  /** How it looks, fresh. */
  look: Look;
  /** What a lens shows, where the texture word says too little (a jeweller's loupe on a gem): a value to compare and the words. */
  lens?: [string, string];
}

const m = (id: string, name: string, h: [number, number], sg: [number, number], streak: string | null, breaks: Breaks, about: string, look: Look, more: Partial<Species> = {}): Species =>
  ({ id, name, kind: 'mineral', hardness: h, sg, streak, breaks, magnet: 'no', fizz: 'no', edge: look.translucent === true, texture: 'one', about, look, ...more });

const r = (id: string, name: string, h: [number, number], sg: [number, number], texture: Texture, breaks: Breaks, about: string, look: Look, more: Partial<Species> = {}): Species =>
  ({ id, name, kind: 'rock', hardness: h, sg, streak: null, breaks, magnet: 'no', fizz: 'no', edge: false, texture, about, look, ...more });

/** Every species, in no particular order. */
export const SPECIES: readonly Species[] = [
  // Minerals
  m('quartz', 'quartz', [7, 7], [2.65, 2.65], null, 'shell', 'Silicon and oxygen in a framework with no weak plane: hard, glassy, and breaking in curved shells.',
    { base: '#e9e6e0', sheen: 'glass', translucent: true, crystal: 'prism' }),
  m('amethyst', 'amethyst', [7, 7], [2.65, 2.65], null, 'shell', 'Quartz coloured purple by a trace of iron and natural radiation.',
    { base: '#8e5fae', sheen: 'glass', translucent: true, crystal: 'prism' }, { kind: 'gem' }),
  m('k-feldspar', 'potassium feldspar', [6, 6.5], [2.55, 2.63], null, 'flat', 'A feldspar rich in potassium: two cleavages near a right angle, often but not always pink.',
    { base: '#e3a58e', sheen: 'glass', crystal: 'block' }),
  m('plagioclase', 'plagioclase feldspar', [6, 6.5], [2.62, 2.76], null, 'flat', 'The commonest feldspar: white or grey, flashing cleavage faces, often with fine parallel lines.',
    { base: '#e6e2d6', sheen: 'glass', crystal: 'block', striped: true }),
  m('labradorite', 'labradorite', [6, 6.5], [2.68, 2.72], null, 'flat', 'A plagioclase whose thin inner layers send back a blue or gold flash at one angle.',
    { base: '#5c636a', sheen: 'glass', crystal: 'block', flash: '#3fa0d8' }, { kind: 'gem' }),
  m('muscovite', 'muscovite mica', [2, 2.5], [2.76, 2.88], null, 'sheets', 'A sheet silicate that peels into clear, bendy flakes.',
    { base: '#cfc8b0', sheen: 'pearl', crystal: 'sheets', translucent: true }),
  m('biotite', 'biotite mica', [2.5, 3], [2.8, 3.2], null, 'sheets', 'Black mica: peels into thin dark flakes that bend.',
    { base: '#2d2620', sheen: 'pearl', crystal: 'sheets' }),
  m('hornblende', 'hornblende', [5, 6], [3.0, 3.4], null, 'flat', 'An amphibole: long dark crystals with two cleavages at about 56 and 124 degrees.',
    { base: '#26342b', sheen: 'glass', crystal: 'prism' }),
  m('augite', 'augite', [5.5, 6], [3.2, 3.5], null, 'flat', 'A pyroxene: stubby dark crystals with two cleavages near a right angle.',
    { base: '#2c3324', sheen: 'glass', crystal: 'block' }),
  m('olivine', 'olivine', [6.5, 7], [3.2, 4.4], null, 'shell', 'Bottle-green glassy grains of iron and magnesium silicate, with no cleavage.',
    { base: '#8a9a3a', sheen: 'glass', translucent: true, grains: [{ color: '#a7b54c', share: 0.5, size: 0.08, shape: 'round' }] }),
  m('garnet', 'garnet', [6.5, 7.5], [3.6, 4.3], null, 'shell', 'Round dark-red crystals with many faces and no cleavage, heavy for their size.',
    { base: '#7e2328', sheen: 'glass', crystal: 'dodeca' }, { kind: 'gem' }),
  m('tourmaline', 'tourmaline', [7, 7.5], [3.0, 3.3], null, 'shell', 'Long striated prisms, often black, with a rounded triangular cross-section.',
    { base: '#1d1c1e', sheen: 'glass', crystal: 'prism', striped: true }, { kind: 'gem' }),
  m('epidote', 'epidote', [6, 7], [3.3, 3.5], null, 'flat', 'A pistachio-green silicate of altered volcanic rocks and veins.',
    { base: '#7f8a35', sheen: 'glass', crystal: 'prism' }),
  m('chlorite', 'chlorite', [2, 2.5], [2.6, 3.3], '#b9c4a8', 'sheets', 'Soft dark-green flakes that colour altered rocks green.',
    { base: '#3f5a3b', sheen: 'pearl', crystal: 'sheets' }),
  m('serpentine', 'serpentine', [2.5, 4], [2.5, 2.6], null, 'dull', 'A soft, waxy green mineral of altered ocean-floor rock; one form grows as asbestos fibres.',
    { base: '#4e6e46', sheen: 'wax', grains: [{ color: '#7d9a62', share: 0.3, size: 0.2, shape: 'round' }] }),
  m('talc', 'talc', [1, 1], [2.7, 2.8], null, 'sheets', 'The softest mineral: soapy to the touch, scratched by a fingernail.',
    { base: '#dfe0d6', sheen: 'pearl' }),
  m('calcite', 'calcite', [3, 3], [2.71, 2.71], null, 'flat', 'Calcium carbonate: breaks into slanted boxes, fizzes in acid, and doubles what is seen through it.',
    { base: '#efe6cf', sheen: 'glass', translucent: true, crystal: 'rhomb' }, { fizz: 'fizzes' }),
  m('dolomite', 'dolomite', [3.5, 4], [2.84, 2.86], null, 'flat', 'Calcium magnesium carbonate: like calcite, but vinegar barely touches it except as powder.',
    { base: '#e8d9c6', sheen: 'pearl', crystal: 'rhomb' }, { fizz: 'powder' }),
  m('gypsum', 'gypsum', [2, 2], [2.3, 2.33], null, 'sheets', 'Calcium sulfate with water locked in its crystals: soft enough to scratch with a fingernail, splitting into flexible sheets.',
    { base: '#ece9e2', sheen: 'pearl', translucent: true, crystal: 'blade' }),
  m('halite', 'halite', [2.5, 2.5], [2.17, 2.17], null, 'flat', 'Rock salt: clear cubes that break into smaller cubes.',
    { base: '#f2ece6', sheen: 'glass', translucent: true, crystal: 'cube' }),
  m('fluorite', 'fluorite', [4, 4], [3.18, 3.18], null, 'flat', 'Calcium fluoride: cubes in purple, green or yellow, splitting into octahedra; some glow under ultraviolet.',
    { base: '#8b6fb3', sheen: 'glass', translucent: true, crystal: 'cube' }, { kind: 'gem' }),
  m('pyrite', 'pyrite', [6, 6.5], [4.9, 5.2], '#2f3326', 'shell', 'Iron sulfide, "fool\'s gold": brassy cubes, harder than glass, with a greenish-black streak.',
    { base: '#c9b04a', sheen: 'metal', crystal: 'cube', striped: true }),
  m('chalcopyrite', 'chalcopyrite', [3.5, 4], [4.1, 4.3], '#2f3326', 'shell', 'Copper iron sulfide, the main copper ore: brassy, often with a blue-purple tarnish, softer than steel.',
    { base: '#bfa63c', sheen: 'metal', tarnish: '#6a4f9a' }),
  m('galena', 'galena', [2.5, 2.75], [7.4, 7.6], '#5d6065', 'flat', 'Lead sulfide: grey metallic cubes, very heavy; wash hands after handling.',
    { base: '#8d9198', sheen: 'metal', crystal: 'cube' }),
  m('magnetite', 'magnetite', [5.5, 6.5], [5.1, 5.2], '#1c1c1e', 'shell', 'Iron oxide that a magnet grabs: black, heavy, with a black streak.',
    { base: '#2c2c30', sheen: 'metal', crystal: 'octa' }, { magnet: 'strong' }),
  m('hematite', 'hematite', [5, 6.5], [4.9, 5.3], '#8a3324', 'shell', 'Iron oxide: black and shiny, grey, or rusty red, but always with a red-brown streak.',
    { base: '#3d3436', sheen: 'metal' }),
  m('limonite', 'limonite (rust)', [4, 5.5], [3.3, 4.3], '#b58238', 'dull', 'A field name for rusty brown iron oxides, mostly goethite: a yellow-brown streak.',
    { base: '#8a5a2b', sheen: 'dull' }),
  m('pyrrhotite', 'pyrrhotite', [3.5, 4.5], [4.6, 4.7], '#2a2a26', 'shell', 'Bronze-coloured iron sulfide, weakly magnetic.',
    { base: '#a98d55', sheen: 'metal' }, { magnet: 'weak' }),
  m('copper', 'native copper', [2.5, 3], [8.9, 8.9], '#b8643a', 'dull', 'Copper as metal: heavy, soft, bendable, usually with a brown or green crust.',
    { base: '#9c5a34', sheen: 'metal', tarnish: '#4f7d5a' }),
  m('gold', 'gold', [2.5, 3], [15, 19.3], '#d4a72c', 'dull', 'The metal: very heavy, soft enough to dent with a pin, gold-yellow streak, never tarnishes.',
    { base: '#d4a72c', sheen: 'metal' }),
  m('malachite', 'malachite', [3.5, 4], [3.6, 4.0], '#5fa877', 'dull', 'Copper carbonate: banded greens, weathered from copper ore; vinegar on its powder fizzes slowly.',
    { base: '#2e8a58', sheen: 'silk', bands: { colors: ['#1f6b44', '#3fa06a', '#2e8a58'], width: 0.05, wavy: true } }, { fizz: 'powder', kind: 'gem' }),
  m('azurite', 'azurite', [3.5, 4], [3.7, 3.9], '#5f86c8', 'flat', 'Copper carbonate in deep blue, often beside malachite.',
    { base: '#2a4a9a', sheen: 'glass', crystal: 'block' }, { fizz: 'powder', kind: 'gem' }),
  m('graphite', 'graphite', [1, 2], [2.1, 2.3], '#2a2a2a', 'sheets', 'Carbon in sheets: soft, greasy, leaving a grey mark like a pencil.',
    { base: '#3a3a3c', sheen: 'metal' }),
  m('diamond', 'diamond', [10, 10], [3.5, 3.53], null, 'flat', 'Carbon bonded the same way in every direction: the hardest mineral, which still cleaves.',
    { base: '#eef2f4', sheen: 'adamant', translucent: true, crystal: 'octa' }, { kind: 'gem', lens: ['crystals', 'tiny dark crystals of other minerals trapped inside'] }),
  m('corundum', 'corundum', [9, 9], [3.95, 4.05], null, 'shell', 'Aluminium oxide: ruby when chromium colours it, sapphire otherwise.',
    { base: '#6f6a78', sheen: 'adamant', crystal: 'prism' }, { kind: 'gem' }),
  m('ruby', 'ruby', [9, 9], [3.95, 4.05], null, 'shell', 'Corundum coloured red by a trace of chromium.',
    { base: '#b0223a', sheen: 'adamant', translucent: true, crystal: 'prism' }, { kind: 'gem', lens: ['straight', 'straight colour bands and fine needle-like inclusions, as in nature'] }),
  m('sapphire', 'sapphire', [9, 9], [3.95, 4.05], null, 'shell', 'Corundum coloured blue by traces of iron and titanium.',
    { base: '#1f4aa0', sheen: 'adamant', translucent: true, crystal: 'prism' }, { kind: 'gem' }),
  m('spinel', 'spinel', [7.5, 8], [3.5, 3.7], null, 'shell', 'Magnesium aluminium oxide: red spinel was sold as ruby for centuries.',
    { base: '#c0304a', sheen: 'glass', translucent: true, crystal: 'octa' }, { kind: 'gem' }),
  m('beryl', 'beryl', [7.5, 8], [2.63, 2.92], null, 'shell', 'Beryllium aluminium silicate in six-sided prisms: emerald, aquamarine and others.',
    { base: '#9cc8c4', sheen: 'glass', translucent: true, crystal: 'prism' }, { kind: 'gem' }),
  m('emerald', 'emerald', [7.5, 8], [2.67, 2.78], null, 'shell', 'Beryl coloured green by chromium or vanadium.',
    { base: '#178a58', sheen: 'glass', translucent: true, crystal: 'prism' }, { kind: 'gem' }),
  m('chalcedony', 'chalcedony', [6.5, 7], [2.58, 2.64], null, 'shell', 'Quartz in fibres too small to see: waxy, translucent, glowing at a thin edge.',
    { base: '#c9c2b8', sheen: 'wax', translucent: true }, { edge: true }),
  m('agate', 'agate', [6.5, 7], [2.58, 2.64], null, 'shell', 'Banded chalcedony, filling a cavity layer by layer.',
    { base: '#d28a4a', sheen: 'wax', translucent: true, bands: { colors: ['#e9c7a2', '#c86b38', '#f0e2cf', '#b55a2e'], width: 0.06, wavy: true } }, { edge: true, kind: 'gem' }),
  m('jasper', 'jasper', [6.5, 7], [2.58, 2.91], null, 'shell', 'Chalcedony full of iron oxide or clay: opaque red, yellow or green, waxy.',
    { base: '#9a3a2a', sheen: 'wax' }, { kind: 'gem' }),
  m('opal', 'opal', [5.5, 6.5], [1.9, 2.3], null, 'shell', 'Silica with water in it, not a crystal; some show flashes of colour from stacked tiny spheres.',
    { base: '#e6e2dc', sheen: 'wax', translucent: true, flash: '#6ac88a' }, { kind: 'gem' }),
  m('jade', 'jade (nephrite)', [6, 6.5], [2.9, 3.03], null, 'dull', 'A rock of matted amphibole fibres: not very hard, but tougher than almost any stone.',
    { base: '#3f7a4e', sheen: 'wax', grains: [{ color: '#5c9a64', share: 0.3, size: 0.15, shape: 'round' }] }, { kind: 'gem' }),

  // Shop stones that are not what they seem (lesson on synthetics and fakes)
  m('synthetic-ruby', 'synthetic ruby', [9, 9], [3.95, 4.05], null, 'shell', 'Corundum grown in a flame or a melt: the same mineral as ruby, told apart by curved growth lines and gas bubbles.',
    { base: '#c0203a', sheen: 'adamant', translucent: true }, { kind: 'gem', lens: ['curved', 'curved growth lines like a record\'s grooves, and round gas bubbles'] }),
  m('cubic-zirconia', 'cubic zirconia', [8, 8.5], [5.6, 6.0], null, 'shell', 'Man-made zirconium oxide: fiery, but heavier than diamond and silent on a diamond tester.',
    { base: '#f1f3f5', sheen: 'adamant', translucent: true, crystal: 'octa' }, { kind: 'gem', lens: ['clean', 'nothing inside at all: flawless, and sharp single facet edges'] }),
  m('moissanite', 'moissanite', [9.25, 9.25], [3.2, 3.22], null, 'shell', 'Silicon carbide, almost all of it man-made: it beeps on a simple diamond tester, but shows doubled back edges.',
    { base: '#eef0ea', sheen: 'adamant', translucent: true, crystal: 'octa' }, { kind: 'gem', lens: ['needles', 'fine parallel needles inside'] }),
  m('dyed-howlite', 'dyed howlite', [3, 3.5], [2.5, 2.6], null, 'dull', 'A white mineral dyed blue and sold as turquoise; the dye sits in its cracks, and acetone on a cotton bud lifts it.',
    { base: '#3fa0b0', sheen: 'wax', bands: { colors: ['#3fa0b0', '#2a7a88'], width: 0.02, wavy: true } }, { kind: 'gem', lens: ['dye', 'blue dye gathered in the cracks, and white showing where it is chipped'] }),
  m('citrine', 'citrine', [7, 7], [2.65, 2.65], null, 'shell', 'Yellow quartz; most sold today is amethyst heated in a furnace until it turns orange-yellow.',
    { base: '#e0a43a', sheen: 'glass', translucent: true, crystal: 'prism' }, { kind: 'gem' }),
  m('moonstone', 'moonstone', [6, 6.5], [2.56, 2.62], null, 'flat', 'A feldspar whose thin inner layers scatter light into a soft blue-white glow.',
    { base: '#e9e7e2', sheen: 'glass', translucent: true, flash: '#9fc3e8' }, { kind: 'gem' }),

  // Ores and metals (branch on ores)
  m('cassiterite', 'cassiterite', [6, 7], [6.8, 7.1], '#e6dccb', 'shell', 'Tin oxide, the ore of tin: dark brown to black, hard and very heavy, gathering in stream gravels below granite.',
    { base: '#3a2a22', sheen: 'adamant', crystal: 'block' }),
  m('spodumene', 'spodumene', [6.5, 7], [3.1, 3.2], null, 'flat', 'A lithium silicate of pegmatites, in long, flat, grey to pale green laths; pink crystals are the gem kunzite.',
    { base: '#d6d0bf', sheen: 'glass', crystal: 'blade', striped: true }),
  m('lepidolite', 'lepidolite', [2.5, 3.5], [2.8, 2.9], null, 'sheets', 'A lilac mica that holds lithium, found in pegmatites: it peels like any mica.',
    { base: '#b79ac2', sheen: 'pearl', crystal: 'sheets' }),

  // Gems from living things (branch on organic gems)
  m('pearl', 'pearl', [2.5, 4.5], [2.6, 2.85], null, 'dull', 'Layers of aragonite and a little protein laid down by a mollusc around an irritant or a bead: soft, and it fizzes in acid.',
    { base: '#efe9de', sheen: 'pearl', flash: '#f3d9e4' }, { kind: 'gem', fizz: 'fizzes', lens: ['nacre', 'fine wavy edges of overlapping layers, like the contours on a map'] }),
  m('coral', 'coral', [3, 4], [2.6, 2.7], null, 'dull', 'The skeleton of a colony of sea animals, made of calcium carbonate: precious red coral is polished into beads.',
    { base: '#c8463c', sheen: 'wax' }, { kind: 'gem', fizz: 'fizzes', lens: ['grooves', 'fine parallel grooves and stripes running along the branch'] }),
  m('amber', 'amber', [2, 2.5], [1.05, 1.1], null, 'shell', 'Fossil tree resin, millions of years old: light, warm to the touch, and sometimes holding insects.',
    { base: '#d68a24', sheen: 'wax', translucent: true }, { kind: 'gem', edge: true, lens: ['swirls', 'swirls of flow, bubbles, and sometimes bits of plant or insect'] }),
  m('jet', 'jet', [2.5, 4], [1.3, 1.35], '#5a4632', 'shell', 'A black fossil wood, close to coal but tough, that takes a mirror polish: the stone of Victorian mourning jewellery.',
    { base: '#1b1917', sheen: 'wax' }, { kind: 'gem' }),
  m('plastic', 'plastic', [2, 3], [1.05, 1.4], null, 'shell', 'Moulded or cast plastic, the usual imitation of amber, jet and coral: light, warm, and often showing round bubbles or mould lines.',
    { base: '#e0962e', sheen: 'wax', translucent: true }, { kind: 'not-rock', lens: ['moulded', 'perfectly round bubbles and a faint line where the mould joined'] }),

  // Igneous rocks
  r('granite', 'granite', [6, 7], [2.6, 2.7], 'crystals', 'specks', 'A coarse igneous rock of quartz, two feldspars and a little dark mineral, cooled slowly underground.',
    { base: '#d9cfc4', grains: [{ color: '#e3a58e', share: 0.3, size: 0.07, shape: 'block' }, { color: '#cfd0cc', share: 0.3, size: 0.06, shape: 'glass' }, { color: '#2a2622', share: 0.08, size: 0.03, shape: 'flake' }] }),
  r('granodiorite', 'granodiorite', [6, 7], [2.65, 2.75], 'crystals', 'specks', 'Granite\'s commoner cousin: more white plagioclase, less pink feldspar, more dark minerals.',
    { base: '#d7d4cd', grains: [{ color: '#efece4', share: 0.4, size: 0.06, shape: 'block' }, { color: '#bfc2c0', share: 0.2, size: 0.05, shape: 'glass' }, { color: '#22302a', share: 0.18, size: 0.04, shape: 'flake' }] }),
  r('diorite', 'diorite', [5.5, 6.5], [2.8, 2.9], 'crystals', 'specks', 'A coarse rock of white plagioclase and black hornblende in about equal parts: salt and pepper.',
    { base: '#b9b7b1', grains: [{ color: '#eeebe3', share: 0.45, size: 0.06, shape: 'block' }, { color: '#1f2a24', share: 0.4, size: 0.05, shape: 'block' }] }),
  r('gabbro', 'gabbro', [5.5, 6.5], [2.9, 3.1], 'crystals', 'specks', 'A coarse dark rock of plagioclase and pyroxene, basalt cooled slowly.',
    { base: '#3a3a36', grains: [{ color: '#8a8c86', share: 0.3, size: 0.06, shape: 'block' }, { color: '#1b1e19', share: 0.5, size: 0.05, shape: 'block' }] }, { magnet: 'weak' }),
  r('anorthosite', 'anorthosite', [6, 6.5], [2.7, 2.75], 'crystals', 'specks', 'A rock made almost entirely of plagioclase feldspar, grey or white, sometimes with labradorite\'s flash.',
    { base: '#a7a9a6', grains: [{ color: '#c9cbc8', share: 0.6, size: 0.09, shape: 'block' }, { color: '#2a2e2a', share: 0.05, size: 0.03, shape: 'flake' }], flash: '#3f86c8' }),
  r('pegmatite', 'pegmatite', [6, 7], [2.6, 2.7], 'crystals', 'specks', 'Granite with giant crystals, grown from the last watery melt: the home of tourmaline, beryl and big micas.',
    { base: '#e6d6c8', grains: [{ color: '#e7ad92', share: 0.4, size: 0.2, shape: 'block' }, { color: '#d6d6d0', share: 0.3, size: 0.16, shape: 'glass' }, { color: '#1d1c1e', share: 0.06, size: 0.1, shape: 'needle' }] }),
  r('basalt', 'basalt', [5.5, 6.5], [2.8, 3.0], 'one', 'dull', 'Dark lava cooled fast: grains too small to see, heavy, often pulled weakly by a magnet.',
    { base: '#2f2e2c', grains: [{ color: '#45443f', share: 0.3, size: 0.01, shape: 'speck' }] }, { magnet: 'weak' }),
  r('andesite', 'andesite', [5.5, 6.5], [2.6, 2.8], 'one', 'dull', 'Grey lava of a middle silica content, often with white feldspar and dark needles set in a fine ground.',
    { base: '#6e6c69', grains: [{ color: '#e8e4da', share: 0.12, size: 0.03, shape: 'block' }, { color: '#1c1f1c', share: 0.06, size: 0.025, shape: 'needle' }] }),
  r('dacite', 'dacite', [6, 6.5], [2.5, 2.65], 'one', 'dull', 'Pale grey to pinkish lava richer in silica than andesite, often with glassy quartz grains.',
    { base: '#a8a29c', grains: [{ color: '#efebe3', share: 0.12, size: 0.03, shape: 'block' }, { color: '#2a2a2a', share: 0.04, size: 0.02, shape: 'needle' }] }),
  r('rhyolite', 'rhyolite', [6, 6.5], [2.4, 2.6], 'one', 'dull', 'Pale lava of the same make-up as granite, often with flow bands.',
    { base: '#d7b9a8', bands: { colors: ['#c9a592', '#e0c8b9'], width: 0.04, wavy: true } }),
  r('obsidian', 'obsidian', [5, 5.5], [2.35, 2.6], 'glass', 'shell', 'Volcanic glass: lava that froze before crystals could grow, breaking in sharp curved shells.',
    { base: '#121214', sheen: 'glass' }),
  r('pumice', 'pumice', [5, 6], [0.25, 0.9], 'holes', 'dull', 'Pale glass froth: so full of bubbles that it floats.',
    { base: '#ddd8cc', holes: 0.35 }, { floats: true }),
  r('scoria', 'scoria', [5, 6], [1.5, 2.4], 'holes', 'dull', 'Dark basalt froth, full of holes but heavier than pumice; it sinks.',
    { base: '#5a2f26', holes: 0.3 }, { magnet: 'weak' }),
  r('vesicular-basalt', 'vesicular basalt', [5.5, 6.5], [2.3, 2.8], 'holes', 'dull', 'Basalt with gas holes frozen in, sometimes filled later with white minerals.',
    { base: '#34322f', holes: 0.15 }, { magnet: 'weak' }),
  r('tuff', 'tuff', [3, 5], [1.5, 2.3], 'grains', 'dull', 'Volcanic ash and pumice bits settled and stuck together.',
    { base: '#c9b99a', grains: [{ color: '#e8e0cc', share: 0.2, size: 0.03, shape: 'round' }, { color: '#6d5e4a', share: 0.08, size: 0.02, shape: 'block' }] }),

  // Sedimentary rocks
  r('sandstone', 'sandstone', [6, 7], [2.2, 2.6], 'grains', 'dull', 'Sand grains, mostly quartz, held together by a natural cement; it breaks around the grains.',
    { base: '#d7bf95', grains: [{ color: '#e8d6b0', share: 0.5, size: 0.015, shape: 'round' }] }),
  r('bluestone', 'bluestone (flagstone)', [6, 7], [2.5, 2.7], 'grains', 'dull', 'A fine grey-blue sandstone that splits along its layers into flat slabs.',
    { base: '#6f7a82', grains: [{ color: '#8a949a', share: 0.4, size: 0.01, shape: 'round' }], bands: { colors: ['#66717a', '#77828a'], width: 0.08 } }),
  r('greywacke', 'greywacke', [6, 7], [2.6, 2.75], 'grains', 'dull', 'A dark, muddy sandstone full of rock fragments, dumped fast by underwater slides.',
    { base: '#4e524f', grains: [{ color: '#7a7d78', share: 0.3, size: 0.015, shape: 'block' }, { color: '#2a2c2a', share: 0.2, size: 0.015, shape: 'block' }] }),
  r('arkose', 'arkose', [6, 7], [2.5, 2.65], 'grains', 'dull', 'A pinkish sandstone with plenty of feldspar grains, close to its granite source.',
    { base: '#d6a98e', grains: [{ color: '#e7b39a', share: 0.35, size: 0.02, shape: 'block' }, { color: '#e2ddd3', share: 0.35, size: 0.02, shape: 'round' }] }),
  r('conglomerate', 'conglomerate', [6, 7], [2.5, 2.7], 'grains', 'dull', 'Rounded pebbles cemented in finer sand: a river or beach gravel turned to stone.',
    { base: '#b8a48a', grains: [{ color: '#d8d2c6', share: 0.25, size: 0.12, shape: 'round' }, { color: '#4a4c48', share: 0.15, size: 0.1, shape: 'round' }, { color: '#9a5a3a', share: 0.1, size: 0.08, shape: 'round' }] }),
  r('breccia', 'breccia', [5, 7], [2.5, 2.8], 'grains', 'dull', 'Angular broken rock cemented together: it did not travel far.',
    { base: '#a99a88', grains: [{ color: '#d4cbbb', share: 0.25, size: 0.12, shape: 'block' }, { color: '#4f4a44', share: 0.2, size: 0.1, shape: 'block' }] }),
  r('shale', 'shale', [2.5, 3.5], [2.4, 2.7], 'layers', 'dull', 'Hardened mud that splits into thin flaky layers; soft enough to scratch with steel.',
    { base: '#4a4642', bands: { colors: ['#423e3a', '#55514c'], width: 0.04 } }),
  r('argillite', 'argillite', [3.5, 5], [2.6, 2.75], 'one', 'dull', 'Mudstone hardened further, without splitting like shale or slate: dark, dense and smooth.',
    { base: '#2e2f30' }),
  r('limestone', 'limestone', [3, 3], [2.6, 2.75], 'one', 'dull', 'Rock of calcite, mostly from shells and lime mud: grey, scratched by steel, fizzing in acid.',
    { base: '#a9a8a2' }, { fizz: 'fizzes' }),
  r('fossil-limestone', 'fossil limestone', [3, 3], [2.6, 2.75], 'grains', 'dull', 'Limestone packed with shells, corals or crinoid stems.',
    { base: '#b3ada0', fossils: 0.4 }, { fizz: 'fizzes' }),
  r('stromatolite', 'stromatolite', [3, 4], [2.6, 2.8], 'layers', 'dull', 'Limestone or dolostone in domed layers, built by mats of microbes in shallow sea.',
    { base: '#a49c8c', bands: { colors: ['#958c7b', '#bdb5a4'], width: 0.03, wavy: true } }, { fizz: 'fizzes' }),
  r('chalk', 'chalk', [1, 2], [1.9, 2.4], 'one', 'dull', 'Soft white limestone made of the plates of tiny floating algae.',
    { base: '#f1eee6' }, { fizz: 'fizzes' }),
  r('dolostone', 'dolostone', [3.5, 4], [2.8, 2.9], 'one', 'dull', 'Rock of dolomite: like limestone, but vinegar fizzes only on its powder, and slowly.',
    { base: '#c4b6a2' }, { fizz: 'powder' }),
  r('banded-iron', 'banded iron formation', [5.5, 7], [3.2, 3.8], 'layers', 'shell', 'Thin alternating bands of iron oxide and chert from ancient seas, mostly 1.8 to 2.8 billion years old: the source of most iron ore.',
    { base: '#5a3a32', sheen: 'metal', bands: { colors: ['#2e2a2c', '#a83a2a', '#3a3436', '#c25a3a'], width: 0.05, wavy: true } }, { magnet: 'weak' }),
  r('chert', 'chert', [6.5, 7], [2.6, 2.65], 'one', 'shell', 'Microcrystalline quartz in beds and nodules: hard, dull to waxy, breaking in sharp shells.',
    { base: '#5b5650', sheen: 'wax' }),
  r('flint', 'flint', [6.5, 7], [2.6, 2.65], 'one', 'shell', 'Dark chert from chalk: the toolmaker\'s stone.',
    { base: '#2d2a28', sheen: 'wax', rind: '#e9e4d8' }, { edge: true }),
  r('coal', 'coal', [1.5, 2.5], [1.2, 1.5], 'layers', 'dull', 'Plant matter turned to rock: black, light in the hand, leaving a black streak.',
    { base: '#1a1918', sheen: 'dull', bands: { colors: ['#1a1918', '#2a2826'], width: 0.03 } }, { streak: '#1a1918' }),
  r('travertine', 'travertine', [3, 3], [2.4, 2.7], 'layers', 'dull', 'Limestone laid down by springs, in pale bands with holes.',
    { base: '#e0cfb2', bands: { colors: ['#d7c3a2', '#eadbc4'], width: 0.04, wavy: true }, holes: 0.06 }, { fizz: 'fizzes' }),

  // Metamorphic rocks
  r('slate', 'slate', [3, 4], [2.7, 2.8], 'layers', 'dull', 'Mudstone squeezed until it splits into thin, flat, ringing sheets.',
    { base: '#3b4048', foliation: 0.6 }),
  r('phyllite', 'phyllite', [3, 4], [2.7, 2.8], 'layers', 'dull', 'Slate heated further, with a silky sheen from tiny micas.',
    { base: '#5e6466', foliation: 0.8, sheen: 'silk' }),
  r('schist', 'mica schist', [3, 5], [2.7, 3.0], 'layers', 'sheets', 'A rock of glittering mica flakes, all lying one way, often with garnets.',
    { base: '#8a857b', foliation: 1, sheen: 'pearl', grains: [{ color: '#7e2328', share: 0.06, size: 0.05, shape: 'round' }] }),
  r('blueschist', 'blueschist', [4, 6], [3.0, 3.2], 'layers', 'dull', 'A schist coloured blue by glaucophane, made deep in a subduction zone.',
    { base: '#4a5a78', foliation: 0.8 }),
  r('gneiss', 'gneiss', [6, 7], [2.65, 2.9], 'layers', 'specks', 'A coarse, banded rock of light and dark minerals, cooked and squeezed deep in a mountain belt.',
    { base: '#b7aea4', bands: { colors: ['#e6dfd4', '#2a2824', '#d7c3b4', '#3a3530'], width: 0.06, wavy: true } }),
  r('garnet-rock', 'garnet amphibolite', [6, 7], [3.0, 3.3], 'crystals', 'specks', 'A dark rock of hornblende and plagioclase dotted with big red garnets.',
    { base: '#28302a', grains: [{ color: '#8e2a2e', share: 0.2, size: 0.1, shape: 'round' }, { color: '#cfcfc8', share: 0.12, size: 0.04, shape: 'block' }] }),
  r('marble', 'marble', [3, 3], [2.7, 2.75], 'crystals', 'specks', 'Limestone recrystallised by heat: interlocking sugary grains, scratched by steel, fizzing in acid.',
    { base: '#efece6', grains: [{ color: '#e4e0d8', share: 0.5, size: 0.02, shape: 'block' }] }, { fizz: 'fizzes' }),
  r('quartzite', 'quartzite', [7, 7], [2.6, 2.7], 'crystals', 'shell', 'Sandstone recrystallised so the grains grew together: it breaks through the grains.',
    { base: '#e2d8cc', sheen: 'glass', grains: [{ color: '#ece4d8', share: 0.4, size: 0.015, shape: 'round' }] }),
  r('serpentinite', 'serpentinite', [3, 4], [2.5, 2.7], 'one', 'dull', 'Ocean-floor mantle rock turned to serpentine: green, slick, waxy and soft. Don\'t make dust of it.',
    { base: '#3f5c3c', sheen: 'wax', bands: { colors: ['#2e4a2d', '#5f7d4f'], width: 0.05, wavy: true } }),
  r('greenstone', 'greenstone', [5, 6], [2.8, 3.0], 'one', 'dull', 'Basalt altered by hot sea water to chlorite and epidote: dull green, tough.',
    { base: '#4b5a42', grains: [{ color: '#7f8a35', share: 0.08, size: 0.02, shape: 'speck' }] }),
  r('hornfels', 'hornfels', [6, 7], [2.7, 3.0], 'one', 'shell', 'Mudstone baked hard beside a body of magma: dark, very fine, splintery.',
    { base: '#2b2a2c' }),

  // Things that are not rocks
  { id: 'slag', name: 'slag', kind: 'not-rock', hardness: [5, 6], sg: [2.8, 3.6], streak: null, breaks: 'shell', magnet: 'weak', fizz: 'no', edge: false, texture: 'holes',
    about: 'Waste from smelting metal: glassy, full of round bubbles, often heavy and oddly coloured. Some carries arsenic or lead; leave it be.',
    look: { base: '#2d3a3e', sheen: 'glass', holes: 0.2, tarnish: '#5a7a8a' } },
  { id: 'brick', name: 'brick', kind: 'not-rock', hardness: [4, 6], sg: [1.6, 2.0], streak: '#b5543a', breaks: 'dull', magnet: 'no', fizz: 'no', edge: false, texture: 'grains',
    about: 'Fired clay: evenly red-orange through, light, with a few tiny holes and rounded edges once a beach has worn it.',
    look: { base: '#b45a3c', holes: 0.04, grains: [{ color: '#d98a5a', share: 0.1, size: 0.01, shape: 'speck' }] } },
  { id: 'concrete', name: 'concrete', kind: 'not-rock', hardness: [4, 6], sg: [2.2, 2.4], streak: null, breaks: 'dull', magnet: 'no', fizz: 'fizzes', edge: false, texture: 'grains',
    about: 'Gravel set in grey cement: the cement between the pebbles fizzes in vinegar.',
    look: { base: '#9d9b94', grains: [{ color: '#c9c2b4', share: 0.2, size: 0.07, shape: 'round' }, { color: '#4a4c48', share: 0.15, size: 0.06, shape: 'round' }] } },
  { id: 'glass', name: 'glass', kind: 'not-rock', hardness: [5, 5.5], sg: [2.4, 2.6], streak: null, breaks: 'shell', magnet: 'no', fizz: 'no', edge: true, texture: 'glass',
    about: 'Made glass: often clear, green or brown, with round bubbles inside and no grains at all.',
    look: { base: '#5f8a6a', sheen: 'glass', translucent: true, holes: 0.02 } },
  { id: 'iron-meteorite', name: 'iron meteorite', kind: 'not-rock', hardness: [4, 5], sg: [7.5, 8.0], streak: null, breaks: 'dull', magnet: 'strong', fizz: 'no', edge: false, texture: 'one',
    about: 'Iron and nickel metal from space: very heavy, strongly magnetic, with a dark crust and thumbprint hollows.',
    look: { base: '#3a332e', sheen: 'dull', rind: '#5a3a22' } },
  { id: 'stony-meteorite', name: 'stony meteorite', kind: 'not-rock', hardness: [5, 6], sg: [3.3, 3.7], streak: null, breaks: 'dull', magnet: 'strong', fizz: 'no', edge: false, texture: 'grains',
    about: 'Stone from space with flecks of metal: a thin black fusion crust, heavier than an Earth rock, and drawn to a magnet.',
    look: { base: '#8a857c', grains: [{ color: '#c9c9c4', share: 0.06, size: 0.01, shape: 'speck' }, { color: '#a59e92', share: 0.2, size: 0.02, shape: 'round' }], rind: '#1c1a18' } },
  { id: 'petrified-wood', name: 'petrified wood', kind: 'rock', hardness: [6.5, 7], sg: [2.6, 2.7], streak: null, breaks: 'shell', magnet: 'no', fizz: 'no', edge: false, texture: 'layers',
    about: 'Wood whose cells were filled and replaced by silica: the grain and rings of wood in stone as hard as quartz.',
    look: { base: '#8a6a4a', sheen: 'wax', bands: { colors: ['#7a5a3a', '#a0805c', '#6a4a30'], width: 0.03 } } },
];

const byId = new Map(SPECIES.map((s) => [s.id, s]));

/** A species by id; throws on an unknown one, which is a slip in the data. */
export function species(id: string): Species {
  const s = byId.get(id);
  if (!s) throw new Error(`No species "${id}"`);
  return s;
}

export const hasSpecies = (id: string): boolean => byId.has(id);
