// The tests a reader can run on a specimen in the tray: each a home test a
// person can do with a pocket kit (or, for the shop tray, a jeweller's tool).
// A test turns a species' properties into what the reader would see, as a
// short value (to compare candidates) and a sentence. A specimen can override
// a result, for the cases that fool people: a powder trail, a weathered
// crust, a basalt with no magnetite in it.

import type { Species } from './species';

export type TestId = 'wet' | 'lens' | 'scratch' | 'flash' | 'streak' | 'heft' | 'magnet' | 'edge' | 'float' | 'fizz' | 'tester' | 'double';

export interface TestInfo {
  id: TestId;
  /** The button's words. */
  label: string;
  /** The home test's number (the course's Home tests page), if it is one. */
  home?: number;
}

export const TESTS: readonly TestInfo[] = [
  { id: 'wet', label: 'Wet it', home: 1 },
  { id: 'lens', label: 'Hand lens' },
  { id: 'scratch', label: 'Scratch', home: 2 },
  { id: 'flash', label: 'Turn it in the light', home: 3 },
  { id: 'streak', label: 'Streak', home: 4 },
  { id: 'heft', label: 'Heft', home: 5 },
  { id: 'magnet', label: 'Magnet', home: 6 },
  { id: 'edge', label: 'Torch on an edge', home: 7 },
  { id: 'float', label: 'Drop in water', home: 8 },
  { id: 'fizz', label: 'Vinegar', home: 10 },
  { id: 'tester', label: 'Diamond tester' },
  { id: 'double', label: 'Look for doubling' },
];

export const testInfo = (id: TestId): TestInfo => TESTS.find((t) => t.id === id)!;

/** A test's result: a value to compare candidates by (null: tells nothing about candidates), and what the reader sees. */
export interface Result {
  value: string | null;
  text: string;
}

/** The scratch bands a pocket kit gives: fingernail (about 2.5), steel and glass (about 5.5). */
export function scratchBand(h: number): 'nail' | 'steel' | 'glass' {
  return h <= 2.5 ? 'nail' : h < 5.5 ? 'steel' : 'glass';
}

/** Every band a hardness range reaches. */
export const scratchBands = (s: Species): string[] => [...new Set([scratchBand(s.hardness[0]), scratchBand(s.hardness[1])])];

/** How heavy a stone feels against a quartz pebble of the same size. */
export function heftBand(sg: number): 'floats' | 'light' | 'ordinary' | 'heavy' | 'very heavy' {
  return sg < 1 ? 'floats' : sg < 2.3 ? 'light' : sg < 3.2 ? 'ordinary' : sg < 4.6 ? 'heavy' : 'very heavy';
}

export const heftBands = (s: Species): string[] => [...new Set([heftBand(s.sg[0]), heftBand((s.sg[0] + s.sg[1]) / 2), heftBand(s.sg[1])])];

const mid = (r: [number, number]) => (r[0] + r[1]) / 2;

/** Colour names for streaks, by the nearest of a few. */
export function streakName(hex: string | null): string {
  if (!hex) return 'none';
  const named: [string, string][] = [['#1a1918', 'black'], ['#2f3326', 'greenish black'], ['#5d6065', 'lead grey'], ['#8a3324', 'red-brown'], ['#b58238', 'yellow-brown'], ['#d4a72c', 'gold-yellow'], ['#b8643a', 'copper red'], ['#5fa877', 'pale green'], ['#5f86c8', 'pale blue'], ['#b9c4a8', 'pale green-grey'], ['#b5543a', 'brick red'], ['#2a2a2a', 'dark grey'], ['#1c1c1e', 'black'], ['#2a2a26', 'greyish black'], ['#e6dccb', 'brownish white'], ['#5a4632', 'brown']];
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const q = p(hex);
  let best = named[0];
  let d = Infinity;
  for (const n of named) {
    const e = p(n[0]).reduce((s, v, i) => s + (v - q[i]) ** 2, 0);
    if (e < d) { d = e; best = n; }
  }
  return best[1];
}

/** What test `t` shows on a fresh, ordinary specimen of species `s`. */
export function expected(s: Species, t: TestId): Result {
  switch (t) {
    case 'wet':
      return { value: null, text: 'Wet, the colours deepen and any dusty crust fades, so the grains show.' };
    case 'lens': {
      if (s.lens) return { value: s.lens[0], text: `Through the lens: ${s.lens[1]}.` };
      const words: Record<Species['texture'], string> = {
        crystals: 'interlocking crystals of several minerals, fitted together with no gaps',
        grains: 'separate grains or pieces stuck together by a finer cement',
        layers: 'thin layers or aligned flat flakes',
        glass: 'smooth glass with no grains at all',
        holes: 'gas holes, round or stretched, in a fine or glassy ground',
        one: s.kind === 'rock' ? 'a fine, even ground with no grains you can pick out' : 'one mineral throughout',
      };
      return { value: s.texture, text: `Through the lens: ${words[s.texture]}.` };
    }
    case 'scratch': {
      const b = scratchBand(mid(s.hardness));
      return { value: b, text: b === 'nail' ? 'A fingernail scratches it.' : b === 'steel' ? 'Steel scratches it; a fingernail does not.' : 'It scratches glass; steel does not scratch it.' };
    }
    case 'flash': {
      const words: Record<Species['breaks'], string> = {
        flat: 'Flat faces flash together as it turns: cleavage.',
        shell: 'No flat flashes; broken surfaces curve like the inside of a shell.',
        specks: 'Many small flat faces wink in the light, grain by grain.',
        dull: 'Nothing flashes; the surface stays dull or uneven.',
        sheets: 'It peels or flakes in thin sheets that catch the light together.',
      };
      return { value: s.breaks, text: words[s.breaks] };
    }
    case 'streak':
      return s.streak
        ? { value: streakName(s.streak), text: `It leaves a ${streakName(s.streak)} streak on the porcelain.` }
        : { value: 'none', text: s.hardness[0] >= 6.5 ? 'No streak: it is harder than the porcelain, which it scratches instead.' : 'No coloured streak, only a faint white powder.' };
    case 'heft': {
      const b = heftBand(mid(s.sg));
      const words = { floats: 'Lighter than water.', light: 'Light for its size.', ordinary: 'About as heavy as a quartz pebble of the same size.', heavy: 'Noticeably heavy for its size.', 'very heavy': 'Startlingly heavy for its size.' };
      return { value: b, text: words[b] };
    }
    case 'magnet':
      return { value: s.magnet, text: s.magnet === 'strong' ? 'The magnet snaps onto it.' : s.magnet === 'weak' ? 'The magnet clings weakly, or tugs when hung on a thread.' : 'The magnet ignores it.' };
    case 'edge':
      return { value: s.edge ? 'glows' : 'dark', text: s.edge ? 'A thin edge glows with the torch behind it.' : 'The torch light does not come through.' };
    case 'float':
      return { value: s.floats ? 'floats' : 'sinks', text: s.floats ? 'It floats.' : 'It sinks.' };
    case 'fizz':
      return { value: s.fizz, text: s.fizz === 'fizzes' ? 'Vinegar on scraped powder bubbles at once.' : s.fizz === 'powder' ? 'Vinegar on scraped powder bubbles only slowly and weakly.' : 'Vinegar does nothing, even on powder.' };
    case 'tester': {
      const conducts = s.id === 'diamond' || s.id === 'moissanite';
      return { value: conducts ? 'beeps' : 'silent', text: conducts ? 'The tester beeps: it carries heat away fast, like diamond.' : 'The tester stays silent: it carries heat away slowly.' };
    }
    case 'double': {
      const doubles = ['moissanite', 'calcite', 'zircon', 'tourmaline'].includes(s.id);
      return { value: doubles ? 'doubled' : 'single', text: doubles ? 'Looking through the top, the back edges are doubled.' : 'The back edges look single.' };
    }
  }
}

/** Whether a candidate species could give result `value` on test `t`. */
export function compatible(s: Species, t: TestId, value: string | null): boolean {
  if (value === null) return true;
  if (t === 'scratch') return scratchBands(s).includes(value);
  if (t === 'heft') return heftBands(s).includes(value);
  // A weakly magnetic rock may hold too little magnetite to show, so "no" leaves it in.
  if (t === 'magnet') return value === 'no' ? s.magnet !== 'strong' : value === 'weak' ? s.magnet !== 'no' : s.magnet === 'strong';
  return expected(s, t).value === value;
}
