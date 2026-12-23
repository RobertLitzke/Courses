// Lesson 12, The spiral in the pine cone: a shoot tip seen from above that
// puts each new leaf in the biggest gap (Douady and Couder's rule), and a
// bean root marked with ink dots that spread only near its tip.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { words } from '../../../../models/diagram-art/src/type';
import { COL, figure, guessFirst, pick, player, slider } from './kit';
import { cell, INK, LOOK } from './look';
import { lines, shape } from './plate';

const W = 400;

/**
 * Leaves made one at a time on the rim of a growing tip, each where it is
 * least crowded by the leaves before it (the sum of 1/d³ is smallest), as
 * Hofmeister's rule and Douady and Couder's drops have it. Between one leaf
 * and the next, every leaf drifts outward by a factor e^g: a big `g` means
 * the tip grows a lot before it makes another leaf. Like a seedling's, the
 * tip starts out small, with `g` near 1 (leaves alternate), and settles to
 * the `g` given as it grows. Returns each leaf's angle (degrees) and distance
 * from the centre (the rim is 1), oldest first.
 */
export function shoot(g: number, n = 160): { angle: number; r: number }[] {
  const leaves: { angle: number; r: number }[] = [{ angle: 0, r: 1 }];
  for (let k = 1; k < n; k++) {
    const gk = g + Math.max(0, 1 - g) * Math.exp(-k / 15);
    for (const l of leaves) l.r *= Math.exp(gk);
    // Only leaves near the rim crowd a new one; the rest are far away.
    const near = leaves.filter((l) => l.r < 6);
    let best = 0;
    let bestE = Infinity;
    for (let a = 0; a < 360; a += 0.5) {
      const x = Math.cos((a * Math.PI) / 180);
      const y = Math.sin((a * Math.PI) / 180);
      let e = 0;
      for (const l of near) {
        const dx = x - l.r * Math.cos((l.angle * Math.PI) / 180);
        const dy = y - l.r * Math.sin((l.angle * Math.PI) / 180);
        e += 1 / Math.pow(dx * dx + dy * dy, 1.5);
      }
      if (e < bestE) {
        bestE = e;
        best = a;
      }
    }
    leaves.push({ angle: best, r: 1 });
  }
  return leaves;
}

/** The angle from one leaf to the next, averaged over the last ten, folded to 0 to 180°. */
export function divergence(leaves: readonly { angle: number }[]): number {
  const last = leaves.slice(-11);
  let sum = 0;
  for (let i = 1; i < last.length; i++) {
    const d = (((last[i].angle - last[i - 1].angle) % 360) + 360) % 360;
    sum += d > 180 ? 360 - d : d;
  }
  return sum / Math.max(1, last.length - 1);
}


/** What the reader should work out: one rule, form where it is least crowded, gives two straight ranks when leaves drift far apart and spirals at 137.5° when they stay close. */
export const phyllotaxisFigure = figure(['golden'], (_ctx, t) => {
  const f = LOOK.frame(W, 280, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  let growth = 0.08;
  let spirals = 0;
  let sawHalf = false;
  let sawGolden = false;
  const cache = new Map<number, { angle: number; r: number }[]>();
  const leavesFor = (v: number) => {
    if (!cache.has(v)) cache.set(v, shoot(v));
    return cache.get(v)!;
  };
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const paint = () => {
    const shown = open();
    // The seedling's first leaves are left out: only the last 110, made once the tip has settled.
    const leaves = leavesFor(growth).slice(shown ? -110 : -1);
    const d = shown ? divergence(leaves) : 0;
    const [cx, cy] = [126, 140];
    // Drawn as a sunflower is: the oldest leaf outermost, distances squeezed so all of them fit.
    const N = leaves.length;
    const old = (k: number) => Math.sqrt((N - 1 - k) / Math.max(1, N - 1));
    const place = (k: number): [number, number] => {
      const rr = 13 + 97 * old(k);
      return [cx + rr * Math.cos(rad(leaves[k].angle)), cy + rr * Math.sin(rad(leaves[k].angle))];
    };
    // A young leaf from above: a bump that grows as it is carried out. The newest are the palest.
    const bumps = leaves.flatMap((l, k) => {
      const [x, y] = place(k);
      const size = 4.2 + 8 * old(k);
      const a = rad(l.angle);
      const pts = cell(0, 0, size * 0.92, size * 1.25, k, 0, 0.03).map(([px, py]): P => [x + px * Math.cos(a) - py * Math.sin(a), y + px * Math.sin(a) + py * Math.cos(a)]);
      return shape(pts, k > N - 4 ? COL.light : COL.leaf, 0.42 + 0.3 * old(k), 1);
    });
    // Each leaf joined to the one `spirals` leaves after it: the joins run along the spirals.
    const joins: SVGElement[] = [];
    if (spirals && shown) for (const [w, color] of [[4, INK], [2.2, COL.light]] as const) for (let k = 0; k + spirals < N; k++) {
      const [[x1, y1], [x2, y2]] = [place(k), place(k + spirals)];
      joins.push(svg('path', { d: `M${x1.toFixed(1)},${y1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)}`, stroke: color, 'stroke-width': w, 'stroke-linecap': 'round' }));
    }
    // The last two leaves on a dial, with the turn between them.
    const [dx, dy, dr] = [334, 88, 38];
    const from = leaves[N - 2]?.angle ?? -90;
    const to = leaves[N - 1].angle;
    const turn = ((to - from + 540) % 360) - 180;
    const on = (deg: number, r: number): P => [dx + r * Math.cos(rad(deg)), dy + r * Math.sin(rad(deg))];
    const spoke = (deg: number, pale: boolean) => { const [x, y] = on(deg, dr); return [svg('path', { d: `M${dx},${dy} L${x.toFixed(1)},${y.toFixed(1)}`, stroke: INK, 'stroke-width': 1.6 }), ...shape(cell(x, y, 13, 13, 3, 0, 0.03), pale ? COL.light : COL.leaf, 0.85, 1.2)]; };
    const swept = Array.from({ length: 25 }, (_, i) => on(from + (turn * i) / 24, 20).map((v) => v.toFixed(1)).join(','));
    redraw(g,
      svg('circle', { cx, cy, r: 119, fill: COL.leaf, opacity: 0.12 }),
      ...bumps, ...joins,
      svg('circle', { cx, cy, r: 9, fill: '#f3f6e4', stroke: INK, 'stroke-width': 1.2, 'stroke-dasharray': '3 2' }),
      ink(388, 20, 'One leaf to the next', { anchor: 'end' }),
      svg('circle', { cx: dx, cy: dy, r: dr, fill: 'none', stroke: INK, 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: 0.6 }),
      ...(shown ? [svg('path', { d: `M${dx},${dy} L${swept.join(' L')} Z`, fill: COL.light, opacity: 0.35 }), svg('path', { d: `M${swept.join(' L')}`, stroke: INK, 'stroke-width': 1.2, fill: 'none' }), ...spoke(from, false)] : []), ...spoke(shown ? to : -90, true),
      words(388, 162, shown ? `${d.toFixed(1)}°` : '?', { as: 'figure', color: INK, edge: 'none', anchor: 'end' }),
      ...lines(388, 184, !shown ? ['dashed: the rim,', 'where leaves form'] : d > 170 ? ['two straight ranks,', 'no spirals to join'] : spirals ? [`joined ${spirals} apart:`, `${spirals} spirals`] : ['newest leaves yellow,', 'older ones farther out'], soft, { anchor: 'end' }),
      soft(388, 254, 'the tip, from above', { anchor: 'end' }), soft(388, 269, 'distances squeezed', { anchor: 'end' }),
    );
    if (!open()) return;
    if (d > 170) sawHalf = true;
    if (Math.abs(d - 137.5) < 2.5) sawGolden = true;
    f.readout.textContent = d > 170
      ? `The older leaves drift far out between new ones, so each new leaf is crowded only by the one before it, and forms on the far side from it: ${d.toFixed(0)}°, as in grasses and irises.`
      : Math.abs(d - 137.5) < 2.5
        ? `Each new leaf lands ${d.toFixed(1)}° round from the last, close to 137.5°, and the leaves fall into spirals. Join leaves 5, 8, 13 or 21 apart to see them.`
        : `The angle is ${d.toFixed(0)}°, partway between alternating and the spiral angle. Very few plants sit here for long.`;
    if (sawHalf && sawGolden) t.done();
  };
  const gs = slider('How far leaves drift out between new ones', 0.03, 1.2, 0.01, growth, (v) => (v > 0.8 ? 'a lot' : v > 0.25 ? 'some' : 'little'), (v) => { growth = v; paint(); }, 'leaf');
  const colour = pick(['No joins', 'Join 5 apart', 'Join 8 apart', 'Join 13 apart', 'Join 21 apart'], 0, (i) => { spirals = [0, 5, 8, 13, 21][i]; paint(); });
  f.controls.append(gs.node, colour.node);
  const open = guessFirst(t, f, {
    ask: 'Each new leaf forms on the rim of the tip, as far as it can get from the leaves before it. What angle will there be from one leaf to the next?',
    options: ['Half a turn, 180°', 'A third of a turn, 120°', 'An odd angle, near 137.5°'],
    answer: 2,
    reveal: 'lock',
    sliders: [gs],
    buttons: colour.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Sachs's ink dots --------------------------------------------------------------------------------

/**
 * A root marked with ink every millimeter from its tip, after `hours`: the
 * marks' distances from the tip (mm). Cells divide in the first millimeter
 * and stretch from about 1 to 8 mm back; behind that they have stopped.
 */
export function inkDots(hours: number, marks = 12): number[] {
  // Speed of a point relative to the tip: rises across the stretching zone, then constant.
  const speed = (x: number) => 0.6 * Math.min(1, Math.max(0, (x - 0.8) / 7));
  return Array.from({ length: marks }, (_, i) => {
    let x = i + 0.5;
    for (let s = 0; s < hours * 10; s++) x += speed(x) * 0.1;
    return x;
  });
}

/** What the reader should work out: the marks spread only a few millimeters behind the tip, so that is the only place the root gets longer. */
export const rootFigure = figure(['tip'], (ctx, t) => {
  const f = LOOK.frame(W, 288, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let hours = 0;
  const [mm, tip] = [13.6, 374];
  const X = (v: number) => tip - v * mm;
  /** The root with its marks, tip to the right, and the rest of it off to the left. */
  const drawn = (y: number, h: number, marks: number[], alpha: number, end: number) => {
    const from = Math.max(-10, X(end));
    const body: P[] = [[from, y - h / 2], [from, y - h / 2], [from + 40, y - h / 2 + 1], [(from + tip) / 2, y - h / 2], [tip - 24, y - h / 2 + 1], [tip - 5, y - h / 2 + 5], [tip + 7, y], [tip - 5, y + h / 2 - 5], [tip - 24, y + h / 2 - 1], [(from + tip) / 2, y + h / 2], [from + 40, y + h / 2 - 1], [from, y + h / 2], [from, y + h / 2]];
    return [...shape(body, '#dcc48a', alpha, 1.7), ...marks.filter((x) => X(x) > 2).map((x) => svg('path', { d: `M${X(x).toFixed(1)},${y - h / 2 + 1} q2.4,${h / 2} 0,${h - 2}`, stroke: INK, 'stroke-width': 2.6, fill: 'none', opacity: alpha > 0.5 ? 1 : 0.55 }))];
  };
  const paint = () => {
    const shown = open();
    const now = inkDots(hours);
    const start = inkDots(0);
    const FLOOR = 112;
    const tall = (v: number) => v * 13.5;
    redraw(g,
      words(12, 24, hours ? `${hours} hours later` : 'Just marked', { as: 'title', color: INK, edge: 'none' }),
      // How far apart each pair of marks is now, over the gap itself.
      soft(12, 42, 'gap between marks, mm'), soft(12, 57, 'dashed: 1 mm, as marked'),
      ...now.slice(1).map((x, i) => ({ mid: X((x + now[i]) / 2), gap: x - now[i] })).filter((q) => q.mid > 4).flatMap(({ mid, gap }) => [
        svg('rect', { x: (mid - Math.min(13, (gap * mm) / 2 - 2)).toFixed(1), y: (FLOOR - tall(gap)).toFixed(1), width: Math.min(26, gap * mm - 4).toFixed(1), height: tall(gap).toFixed(1), fill: gap > 1.05 ? COL.leaf : COL.co2, 'fill-opacity': 0.75 }),
        ...(gap > 2 ? [ink(mid, FLOOR - tall(gap) - 5, gap.toFixed(1), { anchor: 'middle' })] : []),
      ]),
      svg('path', { d: `M12,${FLOOR} H388`, stroke: INK, 'stroke-width': 1.3 }), svg('path', { d: `M12,${FLOOR - tall(1)} H388`, stroke: INK, 'stroke-width': 1, 'stroke-dasharray': '4 3', opacity: 0.6 }),
      
      ...drawn(140, 32, now, 0.8, 40), ink(388, 174, 'tip', { anchor: 'end' }), soft(12, 174, 'toward the seed'), svg('path', { d: 'M112,170 h-9 m4,-4 l-5,4 l5,4', stroke: INK, 'stroke-width': 1, fill: 'none', transform: 'translate(12 0)' }),
      ...drawn(204, 18, start, 0.35, 40), soft(12, 230, 'the same root when it was marked'),
      ...(shown ? [
        svg('rect', { x: X(1), y: 244, width: mm + 5, height: 9, fill: COL.leaf, opacity: 0.8 }), svg('rect', { x: X(8), y: 244, width: 7 * mm, height: 9, fill: COL.sugar, opacity: 0.7 }), svg('rect', { x: 12, y: 244, width: X(8) - 12, height: 9, fill: INK, opacity: 0.12 }),
        ink(388, 271, 'dividing', { anchor: 'end', color: deep(COL.leaf) }), ink(X(6.1), 271, 'stretching', { anchor: 'middle', color: deep(COL.sugar) }), soft(140, 271, 'done growing', { anchor: 'middle' }),
      ] : []),
    );
    if (!open()) return;
    f.readout.textContent = hours === 0
      ? 'Ink marks a millimeter apart along a growing root. Press Play.'
      : `After ${hours} hours, the marks near the seed haven’t moved apart at all. Only the ones a few millimeters behind the tip have spread: that is the only place the root grows longer.`;
    if (hours >= 18) t.done();
  };
  const hs = slider('Hours', 0, 24, 1, 0, (v) => `${v}`, (v) => { hours = v; paint(); }, 'soil');
  const play = player(hs, ctx, { seconds: 6 });
  f.controls.append(play.node, hs.node);
  const open = guessFirst(t, f, {
    ask: 'A growing root is marked with ink every millimeter. A day later, where will the marks have spread apart?',
    options: ['Evenly all along', 'Just behind the tip', 'Near the seed'],
    answer: 1,
    reveal: 'done',
    sliders: [hs],
    after: () => paint(),
  });
  paint();
  return f.node;
});
