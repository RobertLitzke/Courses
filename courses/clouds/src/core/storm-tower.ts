// One storm, minute by minute, from two things: the fuel its air gains (CAPE)
// and how much the wind changes from the ground to 6 km. Everything is worked
// out from where the storm's own rain comes down. Rain that lands on the foot
// of the updraft cools the air there, and the updraft starves; rain carried
// clear of it leaves the updraft alone.
//
// Left out: the direction of the wind changing with height, dry air drawn in
// at the sides, hail, and every storm but this one.

const MIN = 60;
const KMH = 1 / 3.6;

/** Cloud base, and the height the rain starts down from, m. */
export const BASE = 1500;
export const RAIN_FROM = 7000;
/** Radius of the updraft's foot and of the patch the rain lands in, m. */
export const FOOT = 2500;
export const PATCH = 6000;
/** How fast large raindrops fall, m/s. */
const FALL = 8;
/** The storm keeps pace with the wind a quarter of the way up to 6 km; the rest blows past it. */
const PACE = 0.25;

/** The updraft, m/s: half the speed all the fuel would give (as in violent.ts). */
export const updraftOf = (cape: number): number => 0.5 * Math.sqrt(2 * cape);
/** Where the rising air stops being warmer than the air around, m. */
export const levelOf = (cape: number): number => 9000 + cape;

/** The wind past the storm at height `z`, m/s, when it changes by `kmh` up to 6 km. */
export const windPast = (z: number, kmh: number): number => kmh * KMH * (Math.min(z, 6000) / 6000 - PACE);

/** How far downwind the air of the updraft has been carried by height `z`, m. Rising air takes up about a third of the wind it passes through. */
export function leanAt(z: number, cape: number, kmh: number): number {
  let x = 0;
  for (let h = BASE; h < z; h += 250) x += ((0.35 * windPast(h + 125, kmh)) / (0.6 * updraftOf(cape))) * Math.min(250, z - h);
  return x;
}

/** How far the wind carries rain on its way down from RAIN_FROM to height `z`, m. */
export function driftTo(z: number, kmh: number): number {
  let x = 0;
  for (let h = z; h < RAIN_FROM; h += 250) x += (windPast(h + 125, kmh) / FALL) * Math.min(250, RAIN_FROM - h);
  return x;
}

/** How far from the foot of the updraft the rain lands, m. */
export const landing = (cape: number, kmh: number): number => leanAt(RAIN_FROM, cape, kmh) + driftTo(0, kmh);

/** The share of a disc of radius `r` that a disc of radius `R` covers, their middles `d` apart. */
export function covered(d: number, r: number, R: number): number {
  if (d >= r + R) return 0;
  if (d <= Math.abs(R - r)) return R >= r ? 1 : (R / r) ** 2;
  const a = Math.acos((d * d + r * r - R * R) / (2 * d * r));
  const b = Math.acos((d * d + R * R - r * r) / (2 * d * R));
  return (r * r * (a - Math.sin(2 * a) / 2) + R * R * (b - Math.sin(2 * b) / 2)) / (Math.PI * r * r);
}

export interface Tower {
  /** Where its foot stands along the wind, m, against the first tower's. */
  x: number;
  born: number;
  /** Updraft, m/s, and the top of the tower, m. */
  w: number;
  top: number;
  /** Rain reaching the ground, and how much of the updraft's foot is cold air, 0 to 1. */
  rain: number;
  cold: number;
  /** Minutes at which the updraft gave out; null while it blows. */
  died: number | null;
  /** How far the anvil has spread every way, and how far the wind has carried it on, m. */
  spread: number;
  carried: number;
  /** How well the updraft turns, 0 to 1. */
  turn: number;
}

export interface Storm {
  minutes: number;
  towers: Tower[];
}

/** Below this change of wind in the lowest 2 km, m/s, the cold air runs out from under the storm too fast to lift a new tower. */
const LIFTS = 3.2;

/** The storm `minutes` after its first bubble broke through. */
export function stormAt(cape: number, kmh: number, minutes: number): Storm {
  const full = updraftOf(cape);
  const level = levelOf(cape);
  const wet = covered(landing(cape, kmh), FOOT, PATCH);
  const s = kmh * KMH;
  // How long the wind past the storm takes to bring fresh air across the foot, s.
  const fresh = (2 * FOOT) / Math.max(0.5, s * PACE);
  const dt = 20;
  const make = (x: number, born: number): Tower => ({ x, born, w: 2, top: BASE, rain: 0, cold: 0, died: null, spread: 0, carried: 0, turn: 0 });
  const towers = [make(0, 0)];
  let mothers = 0;
  for (let t = 0; t < minutes * MIN; t += dt) {
    const step = Math.min(dt, minutes * MIN - t);
    for (const c of towers) {
      const alive = c.died === null;
      const goal = alive ? full * Math.max(0, 1 - c.cold) : 0;
      c.w += ((goal - c.w) * step) / (10 * MIN);
      if (alive) c.top = Math.min(level + (0.5 * c.w) / 0.02, c.top + 0.35 * c.w * step);
      c.rain += (((c.top > 6000 && alive ? c.w / full : 0) - c.rain) * step) / (15 * MIN);
      c.cold = Math.min(1, c.cold + ((wet * c.rain) / (9 * MIN) - c.cold / fresh) * step);
      if (alive && c.cold > 0.4 && c.w < 0.35 * full) c.died = t / MIN;
      if (c.top > level - 800) {
        // The air going up has to go somewhere: it spreads out in a sheet 1.5 km deep, three times as thin as it was at the ground. Most of its ice is soon lost.
        const area = Math.PI * c.spread ** 2 + (0.3 * 3 * c.w * Math.PI * FOOT ** 2 * step) / 1500;
        c.spread = Math.sqrt(area / Math.PI);
        c.carried += windPast(level, kmh) * step;
      }
      c.turn += (((alive ? Math.max(0, Math.min(1, (s - 14) / 6)) * (1 - c.cold) * Math.min(1, c.w / 15) : 0) - c.turn) * step) / (20 * MIN);
    }
    // Cold air pushed against the wind near the ground lifts a new tower on the side the warm air comes from.
    const last = towers[towers.length - 1];
    if (last.cold > 0.45 && last.w < 0.5 * full && s / 3 >= LIFTS && mothers < towers.length) {
      mothers = towers.length;
      towers.push(make(last.x - 6500, t / MIN));
    }
  }
  return { minutes, towers };
}

/** How long the first tower's updraft lasts, minutes, or null when it outlives `within`. */
export const lifeOf = (cape: number, kmh: number, within = 240): number | null => stormAt(cape, kmh, within).towers[0].died;
