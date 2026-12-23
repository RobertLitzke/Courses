// Current, drawn as yellow marks running along a circuit: the one way every
// figure of the course shows it, on the drafting sheet and on the painted
// boards. The marks are diagram-art's `traffic`, so each keeps its own element
// and glides. How fast they go is the size of the current: twice the current,
// twice the speed, so they are the one thing in the app that does not all
// travel at the same pace. They stand the same distance apart everywhere.

import { TRAIL, traffic, type Mover } from '../../../../../models/diagram-art/src/traffic';
import { COL } from '../figures/kit';

type Pt = readonly [number, number];

/** Units a second at a drawing's typical current, and units between marks. */
export const RATE = 200;
const GAP = 50;

/** How fast marks go for a current `rel` times the typical one: in proportion up to twice it, then only a little faster, so the eye keeps up. */
export const speedOf = (rel: number): number => {
  const a = Math.abs(rel);
  return Math.sign(rel) * RATE * (a <= 2 ? a : Math.min(2.6, 2 + 0.4 * Math.log(a / 2)));
};

interface Lane { path: readonly Pt[]; at: number[]; length: number; closed: boolean; gap: number; travel: number; speed: number }

export interface Currents {
  node: SVGGElement;
  /** Move every lane's marks on by `dt` seconds, at `speed(lane)` units a second; 0 dt draws them where they stand. A lane at rest shows none. */
  run: (dt: number, speed: (lane: number) => number) => void;
}

/** Marks along `paths`, each drawn from its start to its end; a negative speed runs back. `lit` is for the painted boards. */
export function currents(paths: readonly (readonly Pt[])[], o: { edge: string; lit?: boolean }): Currents {
  const layer = traffic({ edge: o.edge, glow: o.lit });
  const color = o.lit ? '#ffdf72' : COL.current;
  // Lanes that follow one another keep step, so the marks come out of a part as they went in.
  let before = 0;
  const lanes: Lane[] = paths.map((path) => {
    const at = [0];
    for (let k = 1; k < path.length; k++) at.push(at[k - 1] + Math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]));
    const length = at[at.length - 1];
    const closed = Math.hypot(path[0][0] - path[path.length - 1][0], path[0][1] - path[path.length - 1][1]) < 0.5;
    const lane = { path, at, length, closed, gap: closed ? length / Math.max(1, Math.round(length / GAP)) : GAP, travel: GAP / 2 - before, speed: 0 };
    before += length;
    return lane;
  });

  const point = (l: Lane, d: number): Pt => {
    if (l.closed) d = ((d % l.length) + l.length) % l.length;
    let k = 1;
    while (k < l.path.length - 1 && d > l.at[k]) k++;
    const t = (d - l.at[k - 1]) / Math.max(1e-6, l.at[k] - l.at[k - 1]);
    return [l.path[k - 1][0] + (l.path[k][0] - l.path[k - 1][0]) * t, l.path[k - 1][1] + (l.path[k][1] - l.path[k - 1][1]) * t];
  };
  /** How far back along the way it came the lane is straight. */
  const straight = (l: Lane, d: number, way: number) => {
    let far = way > 0 ? d : l.length - d;
    for (const c of l.at.slice(l.closed ? 0 : 1, l.closed ? undefined : -1)) {
      const back = (d - c) * way;
      if (back >= 0) far = Math.min(far, back);
    }
    return far;
  };

  const draw = () => {
    const movers: Mover[] = [];
    lanes.forEach((l, lane) => {
      if (Math.abs(l.speed) < 1e-9) return;
      const way = l.speed < 0 ? -1 : 1;
      const count = Math.round(l.length / l.gap);
      const first = l.closed ? 0 : Math.ceil(-l.travel / l.gap);
      const last = l.closed ? count - 1 : Math.floor((l.length - l.travel) / l.gap);
      for (let j = first; j <= last; j++) {
        const raw = l.travel + j * l.gap;
        const d = l.closed ? ((raw % l.length) + l.length) % l.length : raw;
        const [a, b] = [point(l, d - 6), point(l, d + 6)];
        // It grows from the start of its stretch and shrinks into the end, instead of popping.
        const k = l.closed ? 1 : Math.max(0.05, Math.min(1, Math.min(d, l.length - d) / 9));
        movers.push({
          key: `${lane}:${j}`, color, k,
          x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2,
          angle: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI + (way < 0 ? 180 : 0),
          // The trail shortens as it comes to a corner and grows again past it, so it never sticks out of the bend.
          trail: Math.max(0, Math.min((TRAIL * Math.abs(l.speed)) / RATE, TRAIL, straight(l, d, way) - 6)) * Math.max(0, Math.min(1, (straight(l, d, -way) - 6) / 8)),
        });
      }
    });
    layer.draw(movers);
  };

  return {
    node: layer.node,
    run(dt, speed) {
      lanes.forEach((l, k) => {
        l.speed = speed(k);
        l.travel += l.speed * dt;
        // A loop's marks run round in it; a lane's are numbered from wherever they have got to.
        if (l.closed && Math.abs(l.travel) > l.length * 1e4) l.travel %= l.length;
      });
      draw();
    },
  };
}
