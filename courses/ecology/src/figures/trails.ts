// Branch N1, Trails that fade: a colony choosing between a long path it
// already uses and a short one that opens later, as in Goss and Deneubourg's
// double bridge. How fast the trail fades decides whether it can switch.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { pathOf } from '../../../../models/diagram-art/src/lines';
import { stir } from '../../../../models/diagram-art/src/stage';
import { PACE } from '../../../../models/diagram-art/src/traffic';
import { chart, deep, path, spot, type Pt } from './chart';
import { COL, figure, guessFirst, player, slider } from './kit';
import { LOOK } from './look';
import { shape } from './shapes';

const W = 400;

/** Ants setting out each minute. */
const ANTS = 10;
/** Trip times on the long and the short path, minutes. */
const LONG = 2;
const SHORT = 1;
/** Share of ants that ignore the trail and choose at random. */
const WANDER = 0.15;
/** How much trail it takes to sway an ant (Deneubourg's choice rule). */
const K = 5;
/** The minute the short path opens. */
export const OPENS = 15;
export const MINUTES = 60;

/**
 * Share of the ants taking the short path, minute by minute. Each ant picks a
 * path by the square of its trail (plus a little), a few at random, and marks
 * the path it returns along; a short path is walked more often, so it is
 * marked faster. Each minute a share `fade` of the trail evaporates. A model.
 */
export const shortShare = (fade: number): number[] => trails(fade).map((m) => m.share);

/** The same run with the trail lying on each path. */
export function trails(fade: number): { share: number; long: number; short: number }[] {
  let long = 0;
  let short = 0;
  const out: { share: number; long: number; short: number }[] = [];
  for (let m = 0; m < MINUTES; m++) {
    let s = 0;
    if (m >= OPENS) {
      const wl = (K + long) ** 2;
      const ws = (K + short) ** 2;
      s = WANDER / 2 + (1 - WANDER) * (ws / (wl + ws));
    }
    long = long * (1 - fade) + (ANTS * (1 - s)) / LONG;
    short = short * (1 - fade) + (ANTS * s) / SHORT;
    out.push({ share: s, long, short });
  }
  return out;
}

const NEST: Pt = [92, 126];
const FOOD: Pt = [308, 126];
/** A closed-up walk along a smooth way through points, as evenly spaced steps. */
function steps(pts: readonly Pt[]): Pt[] {
  const fine: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 20; k++) {
    const [p, a, b, q] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    const t = k / 20;
    const f = (d: 0 | 1) => 0.5 * (2 * a[d] + (b[d] - p[d]) * t + (2 * p[d] - 5 * a[d] + 4 * b[d] - q[d]) * t * t + (3 * a[d] - p[d] - 3 * b[d] + q[d]) * t ** 3);
    fine.push([f(0), f(1)]);
  }
  fine.push(pts[pts.length - 1]);
  const far = [0];
  for (let i = 1; i < fine.length; i++) far.push(far[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const n = Math.round(far[far.length - 1] / 3);
  return Array.from({ length: n + 1 }, (_, i) => {
    const at = far.findIndex((d) => d >= (i / n) * far[far.length - 1] - 1e-6);
    return fine[at];
  });
}
/** Twice as long as the short one, to scale. */
const LONG_WAY = steps([NEST, [50, 96], [58, 42], [200, 30], [342, 42], [350, 96], FOOD]);
const SHORT_WAY = steps([NEST, FOOD]);

/**
 * Up to `most` ants out on a path, half going and half coming home, each in the
 * lane on its own left. An ant keeps its element and only its place changes, so
 * it glides; `show` says how many are out.
 */
function walkers(way: readonly Pt[], most: number) {
  const far = (way.length - 1) * 3;
  const half = most / 2;
  let gone = 0;
  const ants = Array.from({ length: most }, (_, i) => ({ node: shape('ant', 0, 0, 14, LOOK.color.ink), home: i % 2 === 1, at: ((Math.floor(i / 2) * 3 + (i % 2) * 0.5) % half + 0.25) / half }));
  const place = () => {
    for (const a of ants) {
      const along = (a.at + gone / far) % 1;
      const k = (a.home ? 1 - along : along) * (way.length - 1);
      const n = Math.min(way.length - 2, Math.floor(k));
      const [[x0, y0], [x1, y1]] = [way[n], way[n + 1]];
      const [back, on] = [way[Math.max(0, n - 2)], way[Math.min(way.length - 1, n + 3)]];
      const turn = Math.atan2(on[1] - back[1], on[0] - back[0]) + (a.home ? Math.PI : 0);
      const [x, y] = [x0 + (x1 - x0) * (k - n) + Math.sin(turn) * 5, y0 + (y1 - y0) * (k - n) - Math.cos(turn) * 5];
      a.node.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${((turn * 180) / Math.PI).toFixed(1)}) scale(.14)`);
    }
  };
  place();
  return {
    node: svg('g', {}, ...ants.map((a) => a.node)),
    show: (n: number) => ants.forEach((a, i) => a.node.setAttribute('opacity', i < Math.round(n) ? '1' : '0')),
    step: (d: number) => { gone += d; place(); },
  };
}

/**
 * What the reader should be able to work out: ants follow the stronger trail,
 * so a colony can only change its mind if the old trail fades. Each path is as
 * wide as the trail on it, and every ant out walking is drawn.
 */
export const trailFigure = figure(['switch'], (ctx, t) => {
  const f = LOOK.frame(W, 296, 3);
  const { ink, soft } = LOOK;
  const g = svg('g');
  const trail = (way: readonly Pt[], color: string) => path(pathOf(way), 'none', { stroke: color, 'stroke-opacity': 0.55, 'stroke-linejoin': 'round' });
  const setTrail = (n: SVGElement, strength: number) => n.setAttribute('stroke-width', (strength ? 1 + Math.min(17, Math.sqrt(strength) * 1.08) : 0).toFixed(1));
  const [longTrail, shortTrail] = [trail(LONG_WAY, '#b98f5e'), trail(SHORT_WAY, COL.rose)];
  const shut = path(`M${NEST.join(',')} L${FOOD.join(',')}`, 'none', { stroke: LOOK.color.soft, 'stroke-width': 1.2, 'stroke-dasharray': '3 5' });
  const [longAnts, shortAnts] = [walkers(LONG_WAY, ANTS * LONG), walkers(SHORT_WAY, ANTS * SHORT)];
  f.svg.append(
    longTrail, shortTrail, shut, longAnts.node, shortAnts.node,
    spot(...NEST, 13, COL.soil), spot(...NEST, 5, LOOK.color.ink),
    spot(...FOOD, 13, COL.sun), spot(FOOD[0] - 3, FOOD[1] - 2, 5, '#f6e3b0'),
    ink(NEST[0], 156, 'nest', { anchor: 'middle' }),
    ink(FOOD[0], 156, 'food', { anchor: 'middle' }),
    soft(200, 60, 'long path', { anchor: 'middle' }),
    g,
  );
  const walk = stir(f.svg, ctx, (dt) => { longAnts.step(dt * PACE); shortAnts.step(dt * PACE); }, 1.6);
  let fade = 0.02;
  let minute = 0;
  const paint = () => {
    const all = trails(fade);
    const run = all.map((x) => x.share);
    const m = Math.min(MINUTES - 1, Math.round(minute));
    const s = run[m];
    const open = m >= OPENS;
    const a = chart({ x: 40, y: 182, w: 344, h: 78, across: { from: 0, to: MINUTES, marks: [0, 15, 30, 45, 60] }, up: { from: 0, to: 100, marks: [0, 50, 100], name: '% on the short path' } });
    setTrail(longTrail, all[m].long);
    setTrail(shortTrail, open ? all[m].short : 0);
    shut.setAttribute('opacity', open ? '0' : '1');
    longAnts.show(ANTS * (1 - s) * LONG);
    shortAnts.show(open ? ANTS * s * SHORT : 0);
    redraw(g,
      soft(200, 112, open ? 'short path, half as long' : `a short path opens at minute ${OPENS}`, { anchor: 'middle' }),
      ...a.ground,
      a.moment(OPENS, LOOK.color.soft),
      soft(384, 174, 'path width: strength of its trail', { anchor: 'end' }),
      soft(40, 293, 'minutes'),
      ...a.ridge(run.slice(0, m + 1).map((v, i) => [i, v * 100] as const), deep(COL.rose)),
      a.dot(m, s * 100, deep(COL.rose)),
    );
    if (!opened()) return;
    f.readout.textContent = m < OPENS
      ? `Minute ${m}: only the long path exists, and every ant that comes back marks it.`
      : `Minute ${m}: ${Math.round(s * 100)}% of the ants take the short path. ${s > 0.7 ? 'The colony has switched: the old trail faded while the new one grew.' : fade < 0.05 ? 'The old trail is so strong that few ants try the new path, so it never builds up.' : 'The new trail is building.'}`;
    if (m >= 50 && s > 0.7) t.done();
  };
  const ms = slider('Minute', 0, MINUTES - 1, 1, 0, (v) => String(v), (v) => { minute = v; paint(); walk.wake(); }, 'model');
  const play = player(ms, ctx, { seconds: 10 });
  const fs = slider('Trail lost each minute', 0, 0.3, 0.01, fade, (v) => `${Math.round(v * 100)}%`, (v) => { fade = v; paint(); walk.wake(); }, 'rose');
  f.controls.append(play.node, ms.node, fs.node);
  const opened = guessFirst(t, f, {
    ask: 'Ants have marked a long path to food for fifteen minutes. Then a path half as long opens. Their trail hardly fades. What does the colony do?',
    options: ['Switches to the short path within minutes', 'Mostly stays on the long path', 'Splits evenly between them'],
    answer: 1,
    sliders: [ms, fs],
    buttons: [play.node],
    after: () => paint(),
  });
  paint();
  return f.node;
});
