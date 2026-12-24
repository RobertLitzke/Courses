// The heat of a pan of mushroom slices, for mushroom-pan.ts. No drawing here.
//
// The pan is 28 cm of cast iron, about 5 mm thick, on a grid of half
// centimetre squares. Each square is fed by the burner (a gas ring), passes
// heat sideways to its neighbors, loses some to the room, boils any water
// standing on it, and heats whatever slice lies on it.
//
// Each slice (7.5 g) has a warm middle, water it lets go once hot, and two
// faces. The face on the metal is a small contest: juice arrives from inside,
// and the pan's heat boils it away at 2.26 MJ/kg. While juice wins, the face is
// wet and held at 100 °C, and the rest runs out onto the pan. When the heat
// wins, a dry layer grows from the metal inward, the face climbs from 100 °C
// toward the pan's own temperature, and it browns at an Arrhenius rate.
//
// Known values: latent heat 2.26 MJ/kg; cast iron 52 W/m·K and 3.6 MJ/m³·K;
// 110 kJ/mol for browning, which doubles it each 10 °C near 160 °C, as the
// lesson says. Rough ones, set so that a loose layer turns golden in 3 to 4
// minutes and a heaped pan stews for more than 8 (the lesson's times): how well a face
// touches the metal, how fast mushrooms weep, and how brown "golden" is.
// Left out: oil soaked up, salt, the glaze (fond) on the metal.

export const N = 56;
export const CELL = 0.5;
/** Radius of the pan's metal, flat and wall together, and of its flat floor, cm. */
export const REACH = 14;
export const FLOOR = 11.4;

const LATENT = 2.26e6;
/** Heat to warm a square meter of pan by a degree, J, and how well it passes heat sideways, W/K. */
const HOLDS = 0.0052 * 3.6e6;
const SPREADS = 0.0052 * 52;
const ROOM = 20;
/** Heat from metal to a face lying on it, and from metal to water standing on it, W/m²K. */
const TOUCH = 330;
const BOIL = 3000;
/** Heat from a hot face into the slice's middle, W/m²K, and through a dried layer, W/m·K. */
const INWARD = 380;
const CRUST = 0.12;
/** What a slice weighs, g, the water it can let go, g, and its flat area, m². */
export const SLICE = 7.5;
export const JUICE = SLICE * 0.5;
const AREA = 11.5e-4;
/** Seconds in which a hot slice lets go of two thirds of that water. */
const WEEP = 50;
/** Water in a cubic meter of slice, kg. */
const DAMP = 560;
const DT = 0.25;

/** How many times faster than at 160 °C the browning runs. */
export const browning = (c: number): number => Math.exp((-110_000 / 8.314) * (1 / (c + 273) - 1 / 433));
/** Brown enough to call golden, and too brown to eat. */
export const GOLD = 0.65;
export const BURNT = 10;
/** Browning a minute at 160 °C, in golds. */
const PER_MIN = 1.5;

export interface Face {
  /** °C, and the dried layer, m. */
  temp: number;
  dry: number;
  /** 0 pale, 0.65 golden, 10 burnt. */
  brown: number;
  /** Which way the browning leans, where only part of the face touched: x, y in the slice's own frame. */
  lean: [number, number];
}

export interface Slice {
  /** Center, cm from the middle of the pan. */
  x: number;
  y: number;
  /** How much of its lower face lies on the metal, 0 to 1. */
  touch: number;
  /** The face on the metal: 0 or 1. */
  down: 0 | 1;
  /** Direction of the part that touches, in the slice's own frame. */
  side: [number, number];
  core: number;
  /** Grams of water it can still let go. */
  juice: number;
  faces: [Face, Face];
}

const face = (): Face => ({ temp: ROOM, dry: 0, brown: 0, lean: [0, 0] });
export const slice = (x = 0, y = 0): Slice => ({ x, y, touch: 1, down: 0, side: [0, 0], core: ROOM, juice: JUICE, faces: [face(), face()] });

export interface Pan {
  /** °C, water in mm (kg/m²) and boiling in g/s·m² of every square. */
  temp: Float32Array;
  water: Float32Array;
  boil: Float32Array;
  /** Whether a square is on the pan at all. */
  on: Uint8Array;
  seconds: number;
  /** Steam leaving, grams a minute. */
  steam: number;
  run: (seconds: number, watts: number, slices: readonly Slice[]) => void;
  /** Mean °C of the flat floor, and grams of water standing. */
  mean: () => number;
  pool: () => number;
}

/** Cells whose center is within `r` cm of a point. */
export function under(x: number, y: number, r: number, each: (i: number) => void): void {
  const [c, row] = [x / CELL + N / 2 - 0.5, y / CELL + N / 2 - 0.5];
  const k = r / CELL;
  for (let j = Math.max(0, Math.ceil(row - k)); j <= Math.min(N - 1, row + k); j++) {
    const half = Math.sqrt(k * k - (j - row) ** 2);
    for (let i = Math.max(0, Math.ceil(c - half)); i <= Math.min(N - 1, c + half); i++) each(j * N + i);
  }
}

export function makePan(start = 210): Pan {
  const temp = new Float32Array(N * N).fill(start);
  const next = new Float32Array(N * N);
  const water = new Float32Array(N * N);
  const boil = new Float32Array(N * N);
  const on = new Uint8Array(N * N);
  const flame = new Float32Array(N * N);
  const flat: number[] = [];
  const cells: number[] = [];
  let fire = 0;
  for (let i = 0; i < N * N; i++) {
    const r = Math.hypot(((i % N) + 0.5 - N / 2) * CELL, (Math.floor(i / N) + 0.5 - N / 2) * CELL);
    if (r > REACH) continue;
    on[i] = 1;
    cells.push(i);
    if (r < FLOOR) flat.push(i);
    // A gas ring 5 or 6 cm out, spread as its flames lick outward.
    flame[i] = 0.18 + Math.exp(-(((r - 5.6) / 5) ** 2));
    fire += flame[i];
  }
  const cellArea = (CELL / 100) ** 2;
  for (const i of cells) flame[i] /= fire * cellArea;
  const across = SPREADS / (CELL / 100) ** 2;

  const step = (watts: number, slices: readonly Slice[]) => {
    let gone = 0;
    // The metal: burner, sideways, the room, and the water on it.
    for (const i of cells) {
      const t = temp[i];
      let q = watts * flame[i];
      for (const j of [i - 1, i + 1, i - N, i + N]) if (j >= 0 && j < N * N && on[j]) q += across * (temp[j] - t);
      q -= 1.6 * (10 * (t - ROOM) + 5.1e-8 * ((t + 273) ** 4 - 293 ** 4));
      boil[i] = 0;
      if (water[i] > 0 && t > 100) {
        const e = Math.min(water[i] / DT, (BOIL * Math.min(1, water[i] / 0.1) * (t - 100)) / LATENT);
        water[i] -= e * DT;
        boil[i] = e * 1000;
        gone += e * DT * cellArea;
        q -= e * LATENT;
      }
      // The cook never lets the metal past 300 °C.
      next[i] = Math.min(300, t + (q * DT) / HOLDS);
    }
    for (const i of cells) temp[i] = next[i];

    // Water finds its level, but a film thinner than a third of a millimeter clings where it is.
    for (const i of flat) for (const j of [i + 1, i + N]) {
      if (!on[j]) continue;
      const d = water[i] - water[j];
      if (!d) continue;
      const deep = Math.max(water[i], water[j]) - 0.35;
      if (deep <= 0) continue;
      const rise = Math.hypot(((j % N) + 0.5 - N / 2) * CELL, (Math.floor(j / N) + 0.5 - N / 2) * CELL) > FLOOR;
      const move = rise ? 0 : d * Math.min(0.2, deep * 0.5);
      water[i] -= move;
      water[j] += move;
    }

    const fog = Math.min(1, (gone / DT) * 1000 / 0.5);
    for (const s of slices) gone += cook(s, fog);
    steam += ((gone * 60_000) / DT - steam) * 0.12;
  };

  /** One slice for one step; kilograms of steam it gave off. */
  const cook = (s: Slice, fog: number): number => {
    let [t, w, n] = [0, 0, 0];
    under(s.x, s.y, 1.9, (i) => { t += temp[i]; w += water[i]; n++; });
    if (!n) return 0;
    t /= n;
    w /= n;
    const f = s.faces[s.down];
    const top = s.faces[1 - s.down];
    const c = s.touch;
    let gave = 0;

    // Standing water soaks a face again.
    const bath = Math.max(0, Math.min(1, (w - 0.25) / 0.5));
    const through = 1 / (1 / TOUCH + f.dry / CRUST);
    const front = Math.min(100, (through * t + INWARD * s.core) / (through + INWARD));
    const into = INWARD * (front - s.core);
    const spare = Math.max(0, through * (t - front) - into);
    // A slice held off the metal is warmed only by the steam that rises past it.
    const warmth = c * into + (1 - 0.5 * c) * fog * 420 * Math.max(0, 99 - s.core) - 8 * (s.core - ROOM) * (1 - fog);
    s.core = Math.max(ROOM, Math.min(100, s.core + (warmth * AREA * DT) / ((SLICE / 1000) * 3800)));

    // Cells collapse once hot: the ones against the metal at once, the rest as the middle warms.
    const ready = Math.max(0.55 * c * Math.min(1, Math.max(0, front - 60) / 40), Math.min(1, (s.core - 50) / 25));
    const let_ = Math.min(s.juice, (s.juice * ready * DT) / WEEP) / 1000;
    s.juice -= let_ * 1000;
    // Half comes out through the lower face and half runs down the sides.
    const arrives = (let_ * 0.5) / (AREA * DT);
    const leaves = spare / LATENT;
    let run = let_ * 0.5 + let_ * 0.5 * (1 - c);
    if (c > 0.02) {
      const net = arrives - leaves;
      f.dry -= (net * DT) / DAMP;
      if (f.dry < 0) {
        run += Math.min(let_ * 0.5, -f.dry * DAMP * AREA) * c;
        f.dry = 0;
      }
      f.dry = Math.min(0.0009, f.dry) * (1 - bath * 0.25);
      gave = Math.min(leaves * AREA * DT * c, let_ * 0.5 * c + 0.0002 * DT * c);
      const hot = f.dry > 0 ? 100 + (t - 100) * ((f.dry / CRUST) / (1 / TOUCH + f.dry / CRUST)) : front;
      f.temp += (hot - f.temp) * 0.3;
      if (f.temp > 100) {
        const more = Math.min(0.2, (browning(f.temp) * PER_MIN * DT) / 60) * c;
        f.brown = Math.min(15, f.brown + more);
        f.lean = [f.lean[0] + s.side[0] * more, f.lean[1] + s.side[1] * more];
      }
    } else f.temp += (s.core - f.temp) * 0.02;
    top.temp += (s.core * 0.94 - top.temp) * 0.018;
    top.dry *= 0.998;

    const [draw, wet] = [c * through * (t - front) * AREA * DT, run];
    under(s.x, s.y, 1.9, (i) => { if (on[i]) temp[i] -= draw / (n * cellArea * HOLDS); });
    let edge = 0;
    under(s.x, s.y, 2.4, (i) => { if (on[i]) edge++; });
    if (wet > 0) under(s.x, s.y, 2.4, (i) => { if (on[i]) water[i] += wet / (edge * cellArea); });
    return gave;
  };

  let steam = 0;
  let owed = 0;
  return {
    temp, water, boil, on,
    seconds: 0,
    get steam() { return steam; },
    run(seconds, watts, slices) {
      owed += seconds;
      while (owed >= DT) {
        step(watts, slices);
        owed -= DT;
        this.seconds += DT;
      }
    },
    mean: () => flat.reduce((a, i) => a + temp[i], 0) / flat.length,
    pool: () => cells.reduce((a, i) => a + water[i], 0) * cellArea * 1000,
  };
}
