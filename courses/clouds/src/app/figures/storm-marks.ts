// What is drawn over the painted storm: the wind at three heights, the air
// and rain inside a storm whose near half is off, and a stroke of lightning.

import { makeRng } from 'didactics/rng';
import { fade } from '../../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../../models/diagram-art/src/stage';
import { words } from '../../../../../models/diagram-art/src/type';
import { driftTo, leanAt, levelOf } from '../../core/storm-tower';
import { INK, NIGHT, wind, type Pt } from './look';
import { bodyOf, type V3, type view } from './storm-view';

type View = ReturnType<typeof view>;

/** The same path with its corners worn off. */
const eased = (pts: readonly Pt[], times = 3): readonly Pt[] => {
  let p = pts;
  for (let k = 0; k < times; k++) p = [p[0], ...p.slice(1).flatMap(([x, y], i): Pt[] => [[p[i][0] * 0.75 + x * 0.25, p[i][1] * 0.75 + y * 0.25], [p[i][0] * 0.25 + x * 0.75, p[i][1] * 0.25 + y * 0.75]]), p[p.length - 1]];
  return p;
};

const stroke = (c: Ctx, pts: readonly Pt[], wide: number, color: string, alpha = 1) => {
  const p = new Path2D(wind(eased(pts, pts.length > 3 ? 2 : 0), wide, 2.5));
  c.globalAlpha = alpha;
  c.lineJoin = 'round';
  c.lineWidth = 2.6;
  c.strokeStyle = fade('#160f2c', 0.6);
  c.stroke(p);
  c.fillStyle = color;
  c.fill(p);
  c.globalAlpha = 1;
};

/** The wind past the ground at 0, 3 and 6 km, turning with the reader. */
export function paintWinds(c: Ctx, w: number, kmh: number, heading: number): void {
  const a = (heading * Math.PI) / 180;
  for (const [i, km] of [6, 3, 0].entries()) {
    const y = 34 + i * 16;
    const long = 9 + kmh * (km / 6) * 0.42;
    const [dx, dy] = [Math.sin(a) * long, -Math.cos(a) * long * 0.22];
    stroke(c, [[w - 38 - dx / 2, y - dy / 2], [w - 38, y], [w - 38 + dx / 2, y + dy / 2]], 3.6, INK.cream);
  }
}

/** The air going up, over and round, the rain, and the cold air it brings down, in the cut face of each tower. */
export function paintInside(c: Ctx, eye: View, s: { cape: number; kmh: number; minutes: number }, alpha: number): void {
  const level = levelOf(s.cape) / 1000;
  const p = eye.pool();
  if (p.cold > 0.05) {
    // The cold air: a low mound on the ground, highest at its edges.
    const rim: Pt[] = [];
    for (let i = 0; i <= 40; i++) {
      const k = i / 20 - 1;
      rim.push(eye.at(eye.aside([p.x, p.y, 1.25 * Math.min(1, (1 - Math.abs(k)) * 7) ** 0.5 * (0.55 + 0.45 * k * k)], k * p.r)));
    }
    c.beginPath();
    rim.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fillStyle = fade(NIGHT.ice, 0.62 * p.cold * alpha);
    c.fill();
    c.lineWidth = 1.3;
    c.strokeStyle = fade('#e6f2ff', 0.8 * p.cold * alpha);
    c.stroke();
  }
  for (const t of [...eye.towers()].reverse()) {
    const [x0, y0] = [t.x / 1000, -(t.x / 1000) * 0.18];
    const top = t.top / 1000;
    const lean = leanAt(t.top, s.cape, s.kmh) / 1000;
    const axis = (z: number): V3 => [x0 + lean * Math.max(0, Math.min(1, (z - 1.5) / (top - 1.5))) ** 1.35, y0, z];
    const body = bodyOf(t, s.minutes);
    if (t.cold > 0.7) {
      // Warm air comes as far as the cold and no farther.
      const edge = eye.aside([p.x, p.y, 0.35], -p.r);
      stroke(c, [-4.2, -2.6, -0.9].map((k) => eye.at(eye.aside(edge, k))), 5, NIGHT.parcel, alpha);
    }
    if (t.w > 3) {
      // The updraft: as wide as it is fast.
      const pts: Pt[] = t.cold > 0.7 ? [eye.at(axis(3.4))] : [eye.at([x0 - 8, y0, 0.35]), eye.at([x0 - 3, y0, 0.4]), eye.at([x0 - 0.4, y0, 0.8])];
      const end = Math.min(top - 0.6, level - 0.6);
      for (let z = t.cold > 0.7 ? 4 : 2.4; z < end - 1; z += 1.4) pts.push(eye.at(axis(z)));
      if (end > level - 1.5) for (const on of [0.6, 3, 6.5]) { const p = axis(end); pts.push(eye.at([p[0] + on, y0, end + 0.35])); }
      stroke(c, pts, 3 + t.w * 0.17, NIGHT.parcel, alpha * Math.min(1, t.w / 14));
    }
    if (t.rain > 0.06 && body > 0.05) {
      const from = leanAt(7000, s.cape, s.kmh) / 1000;
      for (const side of [0, 1.7]) {
        const pts: Pt[] = [];
        for (let z = 6.6; z >= 0.5; z -= 0.6) pts.push(eye.at([x0 + from + side + driftTo(z * 1000, s.kmh) / 1000, y0, z]));
        stroke(c, pts, 4.6, NIGHT.ice, alpha * Math.min(1, t.rain * 2.4));
      }
    }
  }
}

/** Names for what paintInside drew, each clear of the last. */
export function labels(eye: View, s: { cape: number; kmh: number; minutes: number }, w: number): SVGElement[] {
  const t = eye.towers()[0];
  if (!t) return [];
  const x0 = t.x / 1000;
  const y0 = -x0 * 0.18;
  const p = eye.pool();
  const out: SVGElement[] = [];
  const put = (at: V3, dx: number, dy: number, text: string, color: string) => {
    const [x, y] = eye.at(at);
    const half = text.length * 3.4;
    out.push(words(Math.max(half + 8, Math.min(w - half - 8, x + dx)), y + dy, text, { anchor: 'middle', color }));
  };
  if (t.cold > 0.7) put(eye.aside([p.x, p.y, 0.35], -p.r - 3), 0, -12, 'warm air, shut out', NIGHT.parcel);
  else if (t.w > 5) put([x0 - 8, y0, 0.35], 0, -10, 'warm air', NIGHT.parcel);
  if (t.rain > 0.1 && bodyOf(t, s.minutes) > 0.2) put([x0 + driftTo(3500, s.kmh) / 1000 + leanAt(7000, s.cape, s.kmh) / 1000, y0, 3.5], 52, 0, 'rain', NIGHT.ice);
  if (p.cold > 0.15) put([p.x, p.y, 0], 0, 22, 'cold air', NIGHT.ice);
  return out;
}

/** A stroke from the cloud's base to the ground. */
export function strike(c: Ctx, eye: View, at: readonly [number, number], seed: number): void {
  const rng = makeRng(seed);
  const [x0, y0] = eye.at([at[0], at[1], 1.6]);
  const [x1, y1] = eye.at([at[0] + rng() * 2 - 1, at[1], 0]);
  const path = new Path2D();
  path.moveTo(x0, y0);
  for (let k = 1; k < 6; k++) path.lineTo(x0 + ((x1 - x0) * k) / 6 + (rng() - 0.5) * 9, y0 + ((y1 - y0) * k) / 6);
  path.lineTo(x1, y1);
  c.lineJoin = 'round';
  for (const [wide, color] of [[7, 'rgba(190,180,255,0.25)'], [3, 'rgba(225,218,255,0.6)'], [1.2, '#ffffff']] as const) {
    c.lineWidth = wide;
    c.strokeStyle = color;
    c.stroke(path);
  }
}
