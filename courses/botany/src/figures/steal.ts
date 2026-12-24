// Lesson O2, Plants that steal: a dodder seedling sweeping round in circles
// and growing toward the smell of a host.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { wheat } from './crops';
import { button, COL, figure, guessFirst, pick } from './kit';
import { curve, INK, LOOK } from './look';
import { blade, shape, stem } from './plate';
import { boxy, many } from './tree';

const W = 400;

export type Host = 'tomato' | 'wheat' | 'none';
/** How strongly a dodder seedling is drawn to each host's smell (0 none). Wheat's mix draws it on the whole, though one part of it repels. */
const PULL: Record<Host, number> = { tomato: 1, wheat: 0.35, none: 0 };

/**
 * A dodder tip's path over `steps` hours from (0, 0), sweeping in circles and
 * leaning toward whichever host smells strongest: `left` at x = -1, `right`
 * at x = +1. Returns points and which side it reached, if any.
 */
export function seek(left: Host, right: Host, seed: number, steps = 120): { path: [number, number][]; reached: 'left' | 'right' | null } {
  const rng = makeRng(seed);
  let x = 0;
  let y = 0;
  let heading = -Math.PI / 2 + (rng() - 0.5) * 0.6;
  const phase = rng() * Math.PI * 2;
  const spin = rng() < 0.5 ? 1 : -1;
  const path: [number, number][] = [[x, y]];
  for (let k = 0; k < steps; k++) {
    // The smell of each host falls off with distance.
    const pl = PULL[left] / (0.15 + Math.hypot(x + 1, y + 0.2) ** 2);
    const pr = PULL[right] / (0.15 + Math.hypot(x - 1, y + 0.2) ** 2);
    const want = Math.atan2(-0.2 - y, (pr > pl ? 1 : -1) - x);
    const bias = Math.min(0.5, 0.08 * Math.abs(pr - pl));
    let d = want - heading;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    heading += bias * d + (rng() - 0.5) * 0.9 + 0.25 * spin * Math.sin(k / 3 + phase);
    x += Math.cos(heading) * 0.03;
    y += Math.sin(heading) * 0.03;
    path.push([x, y]);
    if (Math.hypot(x + 1, y + 0.2) < 0.15) return { path, reached: 'left' };
    if (Math.hypot(x - 1, y + 0.2) < 0.15) return { path, reached: 'right' };
  }
  return { path, reached: null };
}

const HOSTS: Host[] = ['tomato', 'wheat', 'none'];
const NAMES = ['A tomato', 'Wheat', 'Nothing'];

const ORANGE = '#e9a23a';

/** A host in its pot, the pot's rim at (x, y). */
function host(x: number, y: number, h: Host): SVGElement[] {
  const out: SVGElement[] = [...shape(boxy([x - 24, y - 3], [x + 24, y - 3], [x + 18, y + 33], [x - 18, y + 33]), '#c06a3c', 0.6, 1.5), ...shape(boxy([x - 27, y - 8], [x + 27, y - 8], [x + 26, y + 2], [x - 26, y + 2]), '#c06a3c', 0.7, 1.4)];
  if (h === 'tomato') {
    out.push(...stem([[x, y - 6], [x - 3, y - 44], [x + 2, y - 92]], 6, 3, COL.leaf, 0.75, 1.2));
    // Cut leaves, each a stalk of uneven leaflets.
    const cut: P[][] = [];
    for (const [dy, side, len] of [[-26, -1, 40], [-40, 1, 42], [-58, -1, 38], [-72, 1, 34], [-88, -1, 26], [-92, 1, 22]] as const) {
      for (let i = 1; i <= 3; i++) for (const k of [-1, 1]) cut.push(blade(x + side * len * 0.27 * i, y + dy + i * 2 - 5, len * 0.4, len * 0.2, side > 0 ? k * 48 : 180 + k * 48, 0.45));
      cut.push(blade(x + side * len * 0.75, y + dy + 1, len * 0.5, len * 0.28, side > 0 ? 8 : 172, 0.45));
      out.push(svg('path', { d: `M${x},${y + dy} q${side * len * 0.4},-6 ${side * len * 0.8},1`, stroke: INK, 'stroke-width': 1.4, fill: 'none' }));
    }
    out.push(...many(cut, COL.leaf, 0.6, 1));
    for (const [dx, dy, r] of [[12, -30, 8], [-13, -47, 7]]) out.push(svg('circle', { cx: x + dx, cy: y + dy, r, fill: '#d6452f', 'fill-opacity': 0.85, stroke: INK, 'stroke-width': 1.3 }));
  } else if (h === 'wheat') {
    out.push(...wheat([-13, -5, 4, 12].map((dx) => ({ x: x + dx * 0.5, y: y - 6, h: 78 - Math.abs(dx), lean: dx * 1.2 }))));
  } else out.push(LOOK.soft(x, y - 16, 'empty pot', { anchor: 'middle' }));
  return out;
}

/** What the reader should work out: sweeping round and leaning toward the stronger smell brings most seedlings to the tomato, with nothing to see or touch on the way. */
export const dodderFigure = figure(['tomato'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 3);
  const g = svg('g');
  const vines = svg('g');
  const front = svg('g');
  f.svg.append(g, vines, front);
  const { ink, soft } = LOOK;
  let left: Host = 'tomato';
  let right: Host = 'wheat';
  let seed = 1;
  const X = (x: number) => 200 + x * 132;
  const Y = (y: number) => 206 + y * 100;
  /** Each seedling's stem and tip, drawn once and then only drawn out. */
  let stems: { lines: SVGElement[]; tip: SVGElement; pts: P[] }[] = [];
  const stretch = (k: number) => {
    for (const { lines, tip, pts } of stems) {
      for (const l of lines) l.setAttribute('stroke-dashoffset', (1 - k).toFixed(4));
      const at = k * (pts.length - 1);
      const [a, b] = [pts[Math.floor(at)], pts[Math.min(pts.length - 1, Math.floor(at) + 1)]];
      tip.setAttribute('transform', `translate(${(a[0] + (b[0] - a[0]) * (at % 1)).toFixed(2)} ${(a[1] + (b[1] - a[1]) * (at % 1)).toFixed(2)})`);
    }
    front.setAttribute('visibility', k === 1 ? 'visible' : 'hidden');
  };
  const paint = () => {
    const shown = open();
    const tries = shown ? 5 : 0;
    const runs = Array.from({ length: tries }, (_, k) => seek(left, right, seed * 10 + k));
    const results = runs.map((r) => r.reached);
    redraw(g,
      ink(X(-1), 22, NAMES[HOSTS.indexOf(left)], { anchor: 'middle' }), ink(X(1), 22, NAMES[HOSTS.indexOf(right)], { anchor: 'middle' }),
      // Bare ground, seen from a little above.
      svg('path', { d: 'M0,104 H400 V262 H0 Z', fill: COL.soil, opacity: 0.2 }), svg('path', { d: 'M0,104 H400', stroke: INK, 'stroke-width': 1, opacity: 0.35 }),
      ...host(X(-1), Y(-0.2), left), ...host(X(1), Y(-0.2), right),
      svg('ellipse', { cx: X(0), cy: Y(0) + 1, rx: 8, ry: 4.5, fill: '#a9824f', stroke: INK, 'stroke-width': 1.3 }), soft(X(0), Y(0) + (shown ? 46 : 20), shown ? 'five dodder seedlings start here' : 'a dodder seedling', { anchor: 'middle' }),
    );
    stems = runs.map((r) => {
      const all = r.path.map(([x, y]): P => [X(x), Y(y)]);
      // One that wanders out of the picture is left at its edge.
      const gone = all.findIndex(([x, y]) => y < 110 || y > 236 || x < 8 || x > 392);
      const pts = all.slice(0, Math.max(2, gone < 0 ? all.length : gone));
      const lines = curve(pts, ORANGE, 2.6);
      for (const l of lines) for (const [k, v] of [['pathLength', '1'], ['stroke-dasharray', '1 1']]) l.setAttribute(k, v);
      return { lines, pts, tip: svg('circle', { r: 4.2, fill: ORANGE, stroke: INK, 'stroke-width': 1.3 }) };
    });
    redraw(vines, ...stems.flatMap((s) => [...s.lines, s.tip]));
    redraw(front, ...(shown ? [ink(X(-1), 252, `${results.filter((r) => r === 'left').length} of 5`, { anchor: 'middle' }), ink(X(1), 252, `${results.filter((r) => r === 'right').length} of 5`, { anchor: 'middle' })] : []));
    stretch(1);
    if (!shown) return;
    const l = results.filter((r) => r === 'left').length;
    const r = results.filter((x) => x === 'right').length;
    const towards = left === right ? 'either way' : null;
    f.readout.textContent = towards
      ? 'With the same smell on both sides, the seedlings go either way, or wander.'
      : `Five seedlings: ${l} reached the left, ${r} the right${tries - l - r ? `, ${tries - l - r} still searching` : ''}. ${[left, right].includes('wheat') && [left, right].includes('none') ? 'Wheat’s smell draws them too, but more weakly than a tomato’s does.' : 'Each tip sweeps round in circles, and leans a little each sweep toward the stronger smell.'} A model.`;
    if (left === 'tomato' && right === 'wheat' && l >= 3) t.done();
  };
  const move = glide(stretch, 1.1);
  const grow = () => { paint(); move(); };
  const pl = pick(NAMES.map((n) => `Left: ${n.toLowerCase()}`), 0, (i) => { left = HOSTS[i]; grow(); });
  const pr = pick(NAMES.map((n) => `Right: ${n.toLowerCase()}`), 1, (i) => { right = HOSTS[i]; grow(); });
  const again = button('Five more seedlings', () => { seed += 1; grow(); });
  f.controls.append(pl.node, pr.node, again);
  const open = guessFirst(t, f, {
    ask: 'A dodder seedling, with no leaves and a few days of food, comes up between a tomato and a wheat plant. Which way does it grow?',
    options: ['Towards the tomato', 'Towards the wheat', 'Up, then whatever it touches'],
    answer: 0,
    reveal: 'done',
    sliders: [],
    buttons: [...pl.buttons, ...pr.buttons, again],
    after: () => grow(),
  });
  paint();
  return f.node;
});
