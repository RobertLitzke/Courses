// Three rocks for slice.ts: what is in them and how it is packed. A basalt is
// a felt of feldspar laths with a few big crystals that grew first; a granite
// is large grains grown into one another; a peridotite is close-packed olivine.

import { makeRng } from 'didactics/rng';
import type { Key, Lath, Plan, Seed } from './slice-rocks';

export interface Rock {
  name: string;
  /** Width of the field of view, mm. */
  wide: number;
  /** The mineral that is gray at the standard thickness and takes on color in a thicker slice. */
  gray: Key;
  /** What is seen with one polarizer. */
  plain: string;
  /** What lights up at the standard thickness. */
  lit: string;
  seed: number;
  plan: () => Plan;
}

/** Points about evenly spread, `n` across, each given a mineral by `pick`. */
function spread(n: number, rng: () => number, pick: () => Key, loose = 0.8): Seed[] {
  const out: Seed[] = [];
  const gap = 2.3 / n;
  for (let j = 0; j < n * 1.16; j++) for (let i = 0; i < n; i++) {
    const [x, y] = [-1.12 + (i + (j % 2) / 2 + 0.25 + (rng() - 0.5) * loose) * gap, -1.12 + (j * 0.866 + 0.4 + (rng() - 0.5) * loose) * gap];
    out.push({ x, y, kind: pick() });
  }
  return out;
}
const from = (rng: () => number, list: readonly (readonly [Key, number])[]) => (): Key => {
  let r = rng() * list.reduce((s, [, w]) => s + w, 0);
  for (const [k, w] of list) if ((r -= w) < 0) return k;
  return list[0][0];
};

export const ROCKS: readonly Rock[] = [
  {
    name: 'Basalt', wide: 2, gray: 'plagioclase', seed: 11,
    plain: 'pale laths of feldspar, tan augite, clear cracked olivine and brown glass',
    lit: 'Olivine and augite are brightly colored, feldspar is striped gray, and glass is black',
    plan: () => {
      const rng = makeRng(404);
      const seeds = spread(26, rng, from(rng, [['augite', 52], ['glass', 34], ['olivine', 5], ['ore', 9]]));
      const laths: Lath[] = [];
      for (let i = 0; i < 210; i++) {
        const [r, a, half] = [Math.sqrt(rng()) * 1.05, rng() * 6.283, 0.06 + 0.13 * rng() ** 1.6];
        laths.push({ x: r * Math.cos(a), y: r * Math.sin(a), half, wide: half * (0.13 + 0.12 * rng()), long: rng() * Math.PI, kind: 'plagioclase' });
      }
      laths.push(
        { x: -0.36, y: -0.3, half: 0.36, wide: 0.23, long: 0.5, kind: 'olivine', cut: 0.62, round: 0.05, show: 0.8 },
        { x: 0.52, y: 0.36, half: 0.29, wide: 0.19, long: 2.1, kind: 'olivine', cut: 0.55, round: 0.05, show: 0.6 },
        { x: 0.4, y: -0.42, half: 0.34, wide: 0.12, long: 2.75, kind: 'plagioclase' },
        { x: -0.3, y: 0.46, half: 0.27, wide: 0.2, long: 1.2, kind: 'augite', cut: 0.4, show: 0.7 },
        { x: -0.74, y: 0.3, half: 0.25, wide: 0.085, long: 0.35, kind: 'plagioclase' },
        { x: 0.03, y: 0.83, half: 0.16, wide: 0.11, long: 0.2, kind: 'olivine', cut: 0.5, round: 0.03 },
      );
      return { seeds, laths, warp: 0.03 };
    },
  },
  {
    name: 'Granite', wide: 4, gray: 'quartz', seed: 23,
    plain: 'clear quartz, slightly cloudy feldspar and brown mica',
    lit: 'Quartz and striped or cross-hatched feldspar are gray, and only the mica is colored',
    plan: () => {
      const rng = makeRng(77);
      const seeds = spread(6, rng, from(rng, [['quartz', 40], ['potash', 28], ['plagioclase', 32]]), 0.95).map((s) => ({ ...s, pull: s.kind === 'quartz' ? 0 : 0.03 * rng() }));
      const mica = (x: number, y: number, half: number, wide: number, long: number, kind: Key = 'biotite'): Lath => ({ x, y, half, wide, long, kind });
      return { seeds, warp: 0.13, laths: [
        mica(-0.42, 0.16, 0.24, 0.085, 0.6), mica(-0.24, 0.3, 0.17, 0.07, 1.5), mica(-0.52, 0.34, 0.14, 0.06, 2.7),
        mica(0.46, -0.38, 0.2, 0.08, 2.3), mica(0.62, -0.24, 0.17, 0.05, 0.9, 'muscovite'), mica(0.34, -0.55, 0.12, 0.05, 0.4),
        mica(0.2, 0.62, 0.22, 0.06, 0.15, 'muscovite'), mica(0.38, 0.7, 0.14, 0.055, 1.2), mica(-0.3, -0.68, 0.15, 0.06, 1.9), mica(0.8, 0.28, 0.13, 0.05, 1.7),
      ] };
    },
  },
  {
    name: 'Peridotite', wide: 4, gray: 'enstatite', seed: 5,
    plain: 'nearly colorless olivine, a little green and tan pyroxene, and pink garnet',
    lit: 'Olivine is brightly colored, the enstatite beside it is gray, and the garnets stay black',
    plan: () => {
      const rng = makeRng(31);
      const seeds = spread(9, rng, from(rng, [['olivine', 70], ['enstatite', 22], ['diopside', 8]]), 0.85);
      const garnet = (x: number, y: number, r: number): Lath => ({ x, y, half: r * 1.08, wide: r, long: x * 4, kind: 'garnet', round: r * 0.7, cut: 0.25 });
      return { seeds, warp: 0.05, laths: [garnet(0.4, 0.3, 0.19), garnet(-0.5, -0.42, 0.15), garnet(-0.16, 0.74, 0.12)] };
    },
  },
];
