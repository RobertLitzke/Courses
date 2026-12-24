// Lesson 13, Muons that live too long: a clock made of light, seen from the
// train and from the ground; and the light cone, a map of place against time.
// The muons falling down Mount Washington are painted in muon-rain.ts.

import { svg } from 'didactics/dom';
import { arrow, line, redraw } from 'didactics/draw';
import { smooth, type Pt } from '../../../../models/diagram-art/src/lines';
import { stir } from '../../../../models/diagram-art/src/stage';
import { bar } from './atlas';
import { COL, figure, onStop, sig, slider } from './kit';
import { BRASS, edge, INKS, LOOK } from './look';

const W = 400;

/** How much slower a clock moving at `v` (a fraction of light's speed) ticks, as seen by someone it passes. */
export const slowing = (v: number) => 1 / Math.sqrt(1 - v * v);

/** A muon's average life at rest, microseconds. */
export const MUON_LIFE = 2.2;
/** Mount Washington's summit above the sea-level station, metres (Frisch and Smith, 1963). */
export const DROP = 1907;
/** Muons an hour Frisch and Smith counted at the summit, and at sea level. */
export const SUMMIT = 563;
export const SEA = 408;

/** Of `SUMMIT` muons, how many reach sea level at speed `v`, with or without slow clocks. */
export function survivors(v: number, einstein: boolean): number {
  const travel = DROP / (v * 299.792458); // microseconds
  return SUMMIT * Math.exp(-travel / (MUON_LIFE * (einstein ? slowing(v) : 1)));
}

// ---- The light clock (live) ---------------------------------------------------------------

// What it is for: feeling how late the effect comes. At speeds that would take
// the train round the Earth twice in a second the two clocks still nearly
// agree; then the light's slanted path stretches quickly and the train's clock
// falls behind. The reader looks for the speed at which it ticks half as often.
export const lightClockFigure = figure(['clock'], (ctx, t) => {
  const f = LOOK.frame(W, 322, 5);
  const g = svg('g');
  /** The two mirrors of each clock, one above the other. */
  const [m0, m1] = [58, 108];
  const [n0, n1] = [148, 198];
  const [x0, x1] = [18, 384];
  f.svg.append(
    LOOK.ink(14, 24, 'The platform’s own clock', { as: 'title' }),
    LOOK.soft(14, 41, 'Light goes straight up and down, as riders see on the train.'),
    LOOK.ink(14, 138, 'The train’s clock, from the platform', { as: 'title' }),
    LOOK.ink(14, 226, 'Ticks for the platform’s 10'),
    edge(100, 330, 283, 23),
    LOOK.soft(14, 301, 'Each traveler’s own watch ticks normally. Only the comparison'),
    LOOK.soft(14, 316, 'differs. One tick is one trip up and down.'),
    g,
  );
  let v = 0.1;
  /** How far the light has gone since the two set off together, in the drawing's units. */
  let gone = 75;
  const tall = m1 - m0;
  /** Height of light that has gone `d`, on a leg `leg` long, between mirrors 1 (low) and 0 (high). */
  const high = (d: number, leg: number) => { const k = (d / leg) % 2; return k < 1 ? k : 2 - k; };
  const pulse = (x: number, y: number) => svg('g', {}, svg('circle', { cx: x, cy: y, r: 10, fill: COL.light, opacity: 0.28 }), svg('circle', { cx: x, cy: y, r: 5.5, fill: COL.light, stroke: INKS.ink, 'stroke-width': 1.2 }));
  const mirrors = (x: number, a: number, b: number, half: number, on = 1) => svg('path', { d: `M${x - half},${a - 3}h${half * 2}M${x - half},${b + 3}h${half * 2}`, stroke: INKS.ink, 'stroke-width': 4, opacity: on });
  /** The train's clock makes about half the platform's ticks. */
  const half = () => Math.abs(1 / slowing(v) - 0.5) < 0.025;
  const paint = () => {
    const k = slowing(v);
    // Each leg climbs `tall` and runs tall·v/√(1−v²) along: true shapes, so the slant is the real slant.
    const along = tall * v * k;
    const leg = tall * k;
    const parts: SVGElement[] = [];
    // The clock at rest, and the ticks it has made since the two lights set off.
    const cx = 60;
    parts.push(line(cx, m0, cx, m1, BRASS, 1.8, { 'stroke-dasharray': '2 4' }), mirrors(cx, m0, m1, 24), pulse(cx, m1 - tall * high(gone, tall)));
    const ticks = (y: number, d: number, l: number) => {
      const n = Math.floor(d / (2 * l) + 1e-6);
      return Array.from({ length: Math.min(n, 11) }, (_, i) => svg('circle', { cx: 216 + i * 16, cy: y, r: 6, fill: COL.light, stroke: INKS.ink, 'stroke-width': 1.2 }));
    };
    parts.push(
      LOOK.ink(108, 76, 'its ticks so far'), ...ticks(72, gone, tall),
      LOOK.ink(108, 100, 'the train’s'), ...ticks(96, gone, leg),
    );
    // The moving clock: where the light has been, and where it will go.
    const legs = Math.max(1, Math.floor((x1 - x0 - 12) / Math.max(along, 1e-6)));
    const pts: Pt[] = [];
    for (let i = 0; i <= Math.min(legs, 40); i++) pts.push([x0 + 6 + along * i, i % 2 ? n0 : n1]);
    const way = (list: readonly Pt[], width: number, dash = '') => svg('path', { d: `M${list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')}`, fill: 'none', stroke: BRASS, 'stroke-width': width, 'stroke-linejoin': 'round', ...(dash ? { 'stroke-dasharray': dash } : {}) });
    const nowX = x0 + 6 + (gone * along) / leg;
    const nowY = n1 - tall * high(gone, leg);
    const done = Math.floor(gone / leg + 1e-6);
    parts.push(
      line(x0 - 10, n1 + 6, x1 + 12, n1 + 6, INKS.soft, 1),
      way(pts, 1.4, '2 4'),
      ...pts.filter((_, i) => i % 2 === 0).map(([x]) => mirrors(x, n0, n1, 11, 0.22)),
      way([...pts.slice(0, done + 1), [nowX, nowY]], 2.6),
      mirrors(nowX, n0, n1, 16), pulse(nowX, nowY),
      arrow(316, 133, 316 + 14 + 50 * v, 133, INKS.ink, 1.6),
    );
    // Ticks counted against the platform's clock.
    const [bx, bw] = [100, 230];
    const tick = (y: number) => svg('path', { d: Array.from({ length: 9 }, (_, i) => `M${bx + (i + 1) * (bw / 10)},${y}v15`).join(''), stroke: LOOK.paper[0], 'stroke-width': 1.2 });
    parts.push(
      LOOK.ink(14, 247, 'platform'), bar(bx, 235, bw, 15, 1, INKS.soft), tick(235), LOOK.ink(bx + bw + 8, 247, '10'),
      LOOK.ink(14, 269, 'train'), bar(bx, 257, bw, 15, 1 / k, COL.light), tick(257), LOOK.ink(bx + bw + 8, 269, sig(10 / k, 3)),
      line(bx + bw / 2, 230, bx + bw / 2, 278, LOOK.deep(COL.bad), 1.8, { 'stroke-dasharray': '4 3' }), LOOK.ink(bx + bw / 2, 226, 'half', { anchor: 'middle', color: LOOK.deep(COL.bad), edge: LOOK.paper[0] }),
    );
    redraw(g, ...parts);
    const at = `At ${Math.round(v * 100)}% of light’s speed`;
    const ticks10 = `${sig(10 / k, 3)} times to the platform’s 10`;
    f.readout.textContent = v < 0.005
      ? 'The train is standing still, and the two clocks tick together.'
      : v < 0.6
        ? `${at} the train ${v < 0.12 ? 'is far faster than any rocket' : `could circle the Earth ${v < 0.21 ? 'about once' : `${Math.round((v * 299792) / 40000)} times`} in a second`}, and the clocks ${v < 0.45 ? 'still nearly agree' : 'are only beginning to part'}: its clock ticks ${ticks10}. The light’s slanted path is only a little longer than the straight one.`
        : half()
          ? `${at} the light’s slanted path is twice as long as the straight one. Light goes at the same speed for both watchers, so the train’s clock ticks half as often as the platform’s.`
          : `${at} the slanted path is ${sig(k, 2)} times as long as the straight one, so the train’s clock ticks ${ticks10}. ${v < 0.86 ? 'Now each little gain in speed costs it more.' : 'Past half, and falling fast: at light’s own speed it would stop.'}`;
  };
  const s = slider('Train’s speed, share of light’s', 0, 0.99, 0.01, v, (x) => `${Math.round(x * 100)}%`, (x) => {
    v = x;
    gone = 0;
    if (!run.wake()) gone = 75;
    paint();
  }, 'light');
  // Both lights go at the same speed, side by side in time, until the train's reaches the end of the strip.
  const run = stir(f.node, ctx, (dt) => {
    const k = slowing(v);
    const end = Math.min(tall * 23, ((x1 - x0 - 12) / Math.max(1e-6, v * k)) * k);
    if (gone >= end) return;
    gone = Math.min(end, gone + dt * 95);
    run.wake();
    paint();
  });
  onStop(s, () => { if (half() && t.goal === 'clock') t.done(); });
  f.controls.append(s.node);
  paint();
  return f.node;
});

// ---- The light cone (a still) ---------------------------------------------------------------

export const lightConeStill = () => {
  const s = LOOK.still(W, 316);
  const [cx, cy, r] = [200, 172, 112];
  const cone = (up: 1 | -1, color: string) => {
    const y = cy - up * r;
    // Drawn as the flash makes it, a ring that widens; its far side is dashed.
    const ring = (k: number, w: number) => [
      svg('path', { d: `M${cx - r * k},${cy - up * r * k}a${r * k},${r * k * 0.13} 0 0 0 ${2 * r * k},0`, fill: 'none', stroke: color, 'stroke-width': w, opacity: k === 1 ? 1 : 0.55 }),
      svg('path', { d: `M${cx - r * k},${cy - up * r * k}a${r * k},${r * k * 0.13} 0 0 1 ${2 * r * k},0`, fill: 'none', stroke: color, 'stroke-width': w, opacity: k === 1 ? 0.7 : 0.4, 'stroke-dasharray': '3 3' }),
    ];
    return [svg('path', { d: `M${cx},${cy}L${cx - r},${y}a${r},${r * 0.13} 0 0 ${up > 0 ? 1 : 0} ${2 * r},0Z`, fill: color, opacity: 0.2 }), ...[1, 0.75, 0.5, 0.25].flatMap((k) => ring(k, k === 1 ? 1.4 : 0.8))];
  };
  const [gold, blue] = [BRASS, LOOK.deep(COL.hot)];
  s.svg.append(
    LOOK.ink(14, 24, 'A map of place and time', { as: 'title' }),
    ...cone(1, gold), ...cone(-1, blue),
    line(cx - r, cy - r, cx + r, cy + r, BRASS, 1.8), line(cx - r, cy + r, cx + r, cy - r, BRASS, 1.8),
    arrow(22, 270, 22, 218, INKS.soft, 1.5), LOOK.soft(30, 228, 'time'),
    arrow(22, 270, 70, 270, INKS.soft, 1.5), LOOK.soft(22, 288, 'place'),
    LOOK.ink(cx - 6, cy - 78, 'the future', { anchor: 'middle', edge: '#e9e6dc' }), LOOK.ink(cx - 6, cy - 63, 'you can reach', { anchor: 'middle', edge: '#e9e6dc' }),
    LOOK.ink(cx, cy + 72, 'the past that', { anchor: 'middle', edge: '#cfdaf0' }), LOOK.ink(cx, cy + 87, 'can reach you', { anchor: 'middle', edge: '#cfdaf0' }),
    LOOK.ink(58, cy - 8, 'elsewhere', { anchor: 'middle' }), LOOK.soft(58, cy + 8, 'too far to', { anchor: 'middle' }), LOOK.soft(58, cy + 23, 'reach in time', { anchor: 'middle' }),
    LOOK.ink(342, cy - 8, 'elsewhere', { anchor: 'middle' }),
    LOOK.ink(cx - r - 14, cy - r - 4, 'a flash of', { anchor: 'end', color: BRASS }), LOOK.ink(cx - r - 14, cy - r + 11, 'light: 45°', { anchor: 'end', color: BRASS }),
    // A slower traveler's path stays inside.
    svg('path', { d: smooth([[cx, cy], [cx + 20, cy - 38], [cx + 42, cy - 66], [cx + 47, cy - 94], [cx + 44, cy - 126]]), fill: 'none', stroke: LOOK.deep(COL.planet), 'stroke-width': 2.4 }),
    LOOK.ink(cx + 46, cy - 132, 'you, traveling', { color: LOOK.deep(COL.planet) }),
    svg('circle', { cx, cy, r: 5, fill: INKS.ink, stroke: '#ffffff', 'stroke-width': 1.4 }),
    LOOK.ink(cx + 14, cy + 5, 'here, now', { edge: LOOK.paper[0] }),
  );
  return { node: s.node };
};
