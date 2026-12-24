// The model behind the wood of lesson 6 (pipes.ts): how hard the water is
// pulled at a height, and how air gets from one pipe of the wood to the next.
//
// Pull. Holding water up takes its weight, 0.0098 MPa a meter; drawing it
// through the pipes takes more, the drier the air; dry soil adds its own hold.
// On a dry afternoon this gives the 1.9 MPa that Koch and others (2004) found
// at 110 m in coast redwoods, and before dawn the weight alone.
//
// Air. Each wall between two pipes has pits, with a small disc in each that the
// pull shuts against its opening once one side holds air. A shut pit leaks at a
// pull of its own, the weakest of a wall first, so air crosses a wall when the
// pull passes that wall's limit. The limits are drawn at random: the first
// near 2 MPa, where Koch and others found redwood wood starting to lose pipes.
//
// Left out: the leaves shutting their pores, pipes overlapping end to end, and
// wood higher in the tree being made tougher (Burgess and others, 2006).

import { makeRng } from 'didactics/rng';

/** The weight of a column of water, MPa a meter: density times gravity. */
export const WEIGHT = 0.0098;
/** What a perfect suction pump pulls: one atmosphere, MPa. */
export const PUMP = 0.101;
/** The redwood's height, meters. */
export const TOP = 116;

export interface Air { /** 0 in fog to 1 in a drought worse than redwoods meet. */ dry: number }

/** The pull that dry soil adds, and the drag on the way to the top with every pipe working, MPa. */
export const soilPull = (dry: number) => 0.05 + 1.7 * Math.max(0, (dry - 0.5) / 0.5) ** 1.5;
export const drag = (dry: number) => 1.65 * dry;

/** How hard the water is pulled at a height, MPa below zero. `left` is the share of pipes here that still carry water: the drag of the last stretch is shared among them. */
export function pullAt(height: number, dry: number, left = 1): number {
  const flow = drag(dry) * (height / TOP);
  return soilPull(dry) + WEIGHT * height + flow + 0.45 * flow * (1 / Math.max(0.12, left) - 1);
}

/** The widest gap (micrometers) whose water film holds air back against a pull: 4 x surface tension / pull. */
export const gapFor = (mpa: number) => (4 * 0.0728) / mpa;

/** Pipes across the face of the block, and rows back into it. */
export const NX = 128;
export const NZ = 64;

export interface Wood {
  /** 1 where a pipe holds air. */
  air: Uint8Array;
  /** 1 where air came through the wall on a pipe's right. */
  slipped: Uint8Array;
  /** How many hold air, and how many of them the reader opened. */
  empty: number;
  opened: number;
  /** Let air into a pipe; false if it holds air already. */
  open: (i: number) => boolean;
  /** Air crosses up to `most` walls that cannot stand this pull, weakest first. The pipes it reached. */
  spread: (pull: number, most: number) => number[];
  /** The share of all pipes that still carry water. */
  left: () => number;
}

/** The pull at which a wall lets air by: about 2 MPa for the weakest in thousands. Walls front to back have fewer pits, so they are tougher. */
const limit = (chance: number, side: boolean) => 2 + (side ? 1.75 : 3.3) * (-Math.log(1 - chance)) ** (1 / 1.25);

export function wood(seed = 6): Wood {
  const rng = makeRng(seed);
  const n = NX * NZ;
  const right = Float32Array.from({ length: n }, () => limit(rng(), true));
  const back = Float32Array.from({ length: n }, () => limit(rng(), false));
  const air = new Uint8Array(n);
  const slipped = new Uint8Array(n);
  /** Walls with air on one side at least, to try. */
  let edge: { hold: number; to: number; wall: number }[] = [];
  const reach = (i: number) => {
    const x = i % NX;
    if (x > 0) edge.push({ hold: right[i - 1], to: i - 1, wall: i - 1 });
    if (x < NX - 1) edge.push({ hold: right[i], to: i + 1, wall: i });
    if (i >= NX) edge.push({ hold: back[i - NX], to: i - NX, wall: -1 });
    if (i < n - NX) edge.push({ hold: back[i], to: i + NX, wall: -1 });
  };
  const w: Wood = {
    air, slipped, empty: 0, opened: 0,
    open(i) {
      if (air[i]) return false;
      air[i] = 1;
      w.empty++;
      w.opened++;
      reach(i);
      return true;
    },
    spread(pull, most) {
      edge = edge.filter((e) => !air[e.to]);
      const go = edge.filter((e) => e.hold < pull).sort((a, b) => a.hold - b.hold);
      const out: number[] = [];
      for (const e of go) {
        if (out.length >= most) break;
        if (air[e.to]) continue;
        air[e.to] = 1;
        if (e.wall >= 0) slipped[e.wall] = 1;
        w.empty++;
        reach(e.to);
        out.push(e.to);
      }
      return out;
    },
    left: () => 1 - w.empty / n,
  };
  return w;
}
