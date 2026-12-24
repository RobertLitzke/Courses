// What a fire, a wall and the things held up between them really do: the model
// behind the figure `two-shadows`. Meters. The cave wall is the plane z = 0,
// x runs to the right as a prisoner sees it, and the fire is a point at FIRE.
//
// Two things are held up. One is a horse of clay. The other is a jar, a club,
// a horn and some sticks, each a part of the same horse's outline moved along
// the lines that run out from the fire, larger as it gets farther away. Moving
// a thing along those lines does not change its shadow, so while the carriers
// stand still the two shadows match, and nothing else about the things does.
// The shader (cave-fire-shader.ts) is written from these same numbers.

export type V3 = readonly [number, number, number];

export const FIRE: V3 = [0, 2, 8];
/** Half the width of the fire as a light: what softens the edges of the shadows. */
export const GLEAM = 0.024;
/** The low wall: its middle, half its thickness, its top and half its length. */
export const LOW = { z: 3.6, half: 0.13, top: 1.55, long: 1.75 } as const;
/** How far from the fire the clay horse is, and how far to each side of the middle, as an angle. */
export const REACH = 3.4;
export const SIDE = 0.112;
/** The height the horse's hooves stand at. */
export const BASE = 1.66;

/** A round-ended taper from (x, y) to (x, y), with its two radii: the one shape everything is made of. */
export type Taper = readonly [number, number, number, number, number, number];

/** The horse's outline in tapers, x along it (head at the left) and y up from its hooves. */
export const PART = {
  barrel: [-0.065, 0.3, 0.079, 0.12, 0.286, 0.066],
  chest: [-0.1, 0.303, 0.046, -0.168, 0.308, 0.039],
  lip: [-0.186, 0.283, 0.0135, -0.182, 0.337, 0.0135],
  neck: [-0.145, 0.33, 0.062, -0.212, 0.49, 0.034],
  head: [-0.215, 0.497, 0.036, -0.318, 0.425, 0.018],
  ear: [-0.202, 0.515, 0.0145, -0.176, 0.556, 0.0035],
  fore: [-0.12, 0.26, 0.03, -0.165, 0, 0.0125],
  fore2: [-0.105, 0.26, 0.02, -0.082, 0, 0.0125],
  thigh: [0.14, 0.27, 0.05, 0.19, 0.135, 0.018],
  shank: [0.19, 0.135, 0.018, 0.168, 0, 0.0125],
  thigh2: [0.12, 0.27, 0.05, 0.118, 0.14, 0.019],
  shank2: [0.118, 0.14, 0.019, 0.078, 0, 0.0125],
  dock: [0.175, 0.32, 0.026, 0.237, 0.24, 0.024],
  tail: [0.237, 0.24, 0.024, 0.248, 0, 0.0095],
} as const satisfies Record<string, Taper>;
export type Part = keyof typeof PART;

export interface Held {
  name: string;
  /** Its distance from the fire, against the clay horse's. */
  far: number;
  /** The upright line it turns on. */
  axis: number;
  parts: readonly Part[];
  /** The poles it is held up by, straight down from these places. */
  poles: readonly number[];
  /** Thin sticks that hold it up inside its own outline. */
  props?: readonly Taper[];
}

/** The clay horse. */
export const HORSE: Held = { name: 'a horse of clay', far: 1, axis: 0, parts: Object.keys(PART) as Part[], poles: [] };
/** What makes the other shadow, from the fire's side to the low wall's. */
export const ODDS: readonly Held[] = [
  { name: 'a club and a drinking horn', far: 0.68, axis: -0.165, parts: ['neck', 'head', 'ear', 'fore'], poles: [-0.165] },
  { name: 'a crooked staff', far: 0.84, axis: 0.248, parts: ['dock', 'tail'], poles: [0.248] },
  { name: 'a forked branch', far: 1.02, axis: 0.078, parts: ['thigh', 'shank', 'thigh2', 'shank2'], poles: [0.078] },
  { name: 'a jar on two poles', far: 1.24, axis: 0.01, parts: ['barrel', 'chest', 'lip', 'fore2'], poles: [-0.082, 0.17], props: [[0.17, 0, 0.0125, 0.178, 0.27, 0.0125]] },
];

/** The two things: the sign of the angle each is held at. */
export const SIDES = { horse: -1, odds: 1 } as const;
export type Which = keyof typeof SIDES;

export interface State {
  /** How far the carriers have walked, to the right as a prisoner sees it. */
  walk: number;
  /** How far each has turned what is held, radians. */
  turn: number;
}

/** A place in the cave, as the held thing's own coordinates (x along, y up from BASE, z away from the fire), before it is walked or turned. */
export function inside(p: V3, side: number, h: Held, s: State): V3 {
  const a = side * SIDE;
  const [dx, dz] = [p[0] - s.walk - FIRE[0], p[2] - FIRE[2]];
  const along = (dx * Math.cos(a) + dz * Math.sin(a)) / h.far - h.axis;
  const away = (dx * Math.sin(a) - dz * Math.cos(a)) / h.far - REACH;
  const [c, n] = [Math.cos(s.turn), Math.sin(s.turn)];
  return [along * c + away * n + h.axis, FIRE[1] + (p[1] - FIRE[1]) / h.far - BASE, away * c - along * n];
}

/** The other way: where a point of a held thing is in the cave. */
export function outside(q: V3, side: number, h: Held, s: State): V3 {
  const a = side * SIDE;
  const [c, n] = [Math.cos(s.turn), Math.sin(s.turn)];
  const x = q[0] - h.axis;
  const along = (x * c - q[2] * n + h.axis) * h.far;
  const away = (x * n + q[2] * c + REACH) * h.far;
  return [FIRE[0] + s.walk + along * Math.cos(a) + away * Math.sin(a), FIRE[1] + (q[1] + BASE - FIRE[1]) * h.far, FIRE[2] + along * Math.sin(a) - away * Math.cos(a)];
}

/** Distance to a taper lying in the plane z = 0 of its own coordinates (after Inigo Quilez's round cone). */
export function taper(p: V3, [ax, ay, r1, bx, by, r2]: Taper): number {
  const [ux, uy] = [bx - ax, by - ay];
  const l2 = ux * ux + uy * uy;
  const rr = r1 - r2;
  const a2 = l2 - rr * rr;
  const [px, py] = [p[0] - ax, p[1] - ay];
  const y = px * ux + py * uy;
  const z = y - l2;
  const x2 = (px * l2 - ux * y) ** 2 + (py * l2 - uy * y) ** 2 + (p[2] * l2) ** 2;
  const y2 = y * y * l2;
  const z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) / l2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) / l2 - r1;
  return (Math.sqrt((x2 * a2) / l2) + y * rr) / l2 - r1;
}

/** Distance from a place in the cave to one of the two things. */
export function distance(p: V3, which: Which, s: State): number {
  let d = 9;
  for (const h of which === 'horse' ? [HORSE] : ODDS) {
    const q = inside(p, SIDES[which], h, s);
    for (const k of h.parts) d = Math.min(d, taper(q, PART[k]) * h.far);
    for (const k of h.props ?? []) d = Math.min(d, taper(q, k) * h.far);
    for (const x of h.poles) d = Math.min(d, taper(q, [x, 0, 0.0125, x, -0.4, 0.0125]) * h.far);
  }
  return d;
}

/** Whether a place on the cave wall is cut off from the fire by one of the things. */
export function shaded(x: number, y: number, which: Which, s: State): boolean {
  const to: V3 = [FIRE[0] - x, FIRE[1] - y, FIRE[2]];
  const len = Math.hypot(...to);
  for (let t = (3.5 / 8) * len; t < 0.75 * len;) {
    const d = distance([x + (to[0] * t) / len, y + (to[1] * t) / len, (to[2] * t) / len], which, s);
    if (d < 0.0008) return true;
    t += Math.max(d, 0.0008);
  }
  return false;
}

/** The lowest place on the cave wall the fire reaches over the low wall. */
export const EDGE = FIRE[1] - ((FIRE[1] - LOW.top) * FIRE[2]) / (FIRE[2] - LOW.z);

/** How many times the size of a thing its shadow is. */
export const larger = (far: number): number => FIRE[2] / (REACH * far * Math.cos(SIDE));

/** The middle of each shadow on the cave wall while the carriers stand still. */
export const MIDDLE = FIRE[2] * Math.tan(SIDE);

/** How much of the two shadows is common to both when one is laid over the other: 1 is a perfect match. */
export function match(s: State, step = 0.02): number {
  let [both, either] = [0, 0];
  for (let y = EDGE + 0.02; y < 2.75; y += step) {
    for (let x = -1.1; x < 1.1; x += step) {
      const a = shaded(x - MIDDLE, y, 'horse', s);
      const b = shaded(x + MIDDLE, y, 'odds', s);
      if (a && b) both++;
      if (a || b) either++;
    }
  }
  return both / either;
}
