// Lesson 13, The bending seedling: the Darwins' canary grass under one lamp,
// with caps, collars, cut tips, mica slips and Went's agar block; and a pot
// laid on its side, its shoot turning up and its root down.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { words } from '../../../../models/diagram-art/src/type';
import { COL, figure, guessFirst, pick, player, slider, toggles } from './kit';
import { cell, INK, inked, LOOK } from './look';
import { bar, blade, leaf, lines, ribbon, shape, soil, stem } from './plate';

const W = 400;

export type Treatment = 'none' | 'cap' | 'collar' | 'cut' | 'micaShade' | 'micaLit' | 'agar';

export const TREATMENTS: { id: Treatment; name: string }[] = [
  { id: 'none', name: 'Nothing' },
  { id: 'cap', name: 'Cap on the tip' },
  { id: 'collar', name: 'Collar below the tip' },
  { id: 'cut', name: 'Tip cut off' },
  { id: 'micaShade', name: 'Mica, shaded side' },
  { id: 'micaLit', name: 'Mica, lit side' },
  { id: 'agar', name: 'Tip on agar, put back' },
];

/**
 * How far a seedling lit from one side bends toward the lamp after a few
 * hours (degrees), and how much auxin reaches its shaded and lit sides
 * below the tip (1 = an unlit seedling's share for that side).
 */
export function bend(t: Treatment): { angle: number; shaded: number; lit: number } {
  switch (t) {
    case 'none':
    case 'collar':
      // The tip sees the light and sends auxin down the shaded side.
      return { angle: 40, shaded: 1.4, lit: 0.6 };
    case 'agar':
      // Auxin passes through the agar, and the tip still sees the light.
      return { angle: 32, shaded: 1.3, lit: 0.6 };
    case 'cap':
      // The tip is dark, so auxin comes down evenly: straight up.
      return { angle: 0, shaded: 1, lit: 1 };
    case 'cut':
      // No tip, no auxin: hardly any growth, no bending.
      return { angle: 0, shaded: 0.1, lit: 0.1 };
    case 'micaShade':
      // Mica blocks the shaded side's path down: no bend.
      return { angle: 0, shaded: 0.15, lit: 0.6 };
    case 'micaLit':
      // Mica on the lit side blocks nothing that matters.
      return { angle: 38, shaded: 1.4, lit: 0.15 };
  }
}

/** The centre line of a seedling standing at (x, y), bent toward +x by `angle` below its tip, which stays straight and is tilted over. */
function stalk(x: number, y: number, h: number, angle: number): [number, number][] {
  const pts: [number, number][] = [];
  const n = 20;
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const a = (Math.max(0, Math.min(1, (s - 0.32) / 0.36)) * angle * Math.PI) / 180;
    if (i === 0) pts.push([x, y]);
    else {
      const [px, py] = pts[i - 1];
      pts.push([px + Math.sin(a) * (h / n), py - Math.cos(a) * (h / n)]);
    }
  }
  return pts;
}

/** A canary grass seedling standing at (x, y) with what was done to it, `k` times full size, bent by `angle`. */
function seedling(x: number, y: number, k: number, t: Treatment, angle: number): SVGElement[] {
  const pts = stalk(x, y, (t === 'cut' ? 96 : 128) * k, angle);
  const at = (s: number) => pts[Math.round(s * 20)];
  const wide = 22 * k;
  const w = 0.5 + 1.1 * k;
  /** A slab laid across the stalk at `s`, from `from` to `to` of its width. */
  const slab = (s: number, from: number, to: number, high: number, color: string) => {
    const [p, q] = [at(s - 0.05), at(s + 0.05)];
    const turn = (Math.atan2(q[0] - p[0], p[1] - q[1]) * 180) / Math.PI;
    return svg('g', { transform: `translate(${at(s)[0].toFixed(1)} ${at(s)[1].toFixed(1)}) rotate(${turn.toFixed(1)})` }, svg('rect', { x: from * wide, y: -high / 2, width: (to - from) * wide, height: high, fill: color, stroke: INK, 'stroke-width': w * 0.8 }));
  };
  const tip = pts.slice(-5);
  const end = pts[pts.length - 1];
  const body = t === 'cut' ? stem(pts, wide, wide * 0.92, COL.leaf, 0.32, w * 1.2) : shape([...ribbon(pts.slice(0, 18), wide, wide * 0.86).slice(1, 19), [end[0] + Math.sin((angle * Math.PI) / 180) * 5 * k, end[1] - Math.cos((angle * Math.PI) / 180) * 5 * k], ...ribbon(pts.slice(0, 18), wide, wide * 0.86).slice(21, 39)], COL.leaf, 0.32, w * 1.2);
  return [
    ...body,
    ...(t === 'cap' ? [svg('path', { d: `M${tip.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' L')}`, stroke: INK, 'stroke-width': wide * 1.12, 'stroke-linecap': 'round', opacity: 0.88 })] : []),
    ...(t === 'collar' ? [svg('path', { d: `M${pts.slice(6, 16).map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' L')}`, stroke: INK, 'stroke-width': wide * 1.18, fill: 'none', 'stroke-linejoin': 'round', opacity: 0.88 })] : []),
    ...(t === 'agar' ? [slab(0.8, -0.62, 0.62, 9 * k, '#e6d27a')] : []),
    ...(t === 'micaShade' || t === 'micaLit' ? [slab(0.8, t === 'micaShade' ? -0.8 : 0, t === 'micaShade' ? 0 : 0.8, 3.4 * k + 0.6, '#5a7f9c')] : []),
  ];
}

/** What the reader should work out: which treatments stop the bend, and so that the tip sees the light and what it sends comes down the shaded side. */
export const darwinFigure = figure(['all'], (_ctx, t) => {
  const f = LOOK.frame(W, 300, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let which: Treatment = 'cap';
  const tried = new Set<Treatment>();
  const paint = () => {
    const shown = open();
    if (shown) tried.add(which);
    const r = shown ? bend(which) : { angle: 0, shaded: 1, lit: 1 };
    const [x, ground] = [104, 190];
    const pts = stalk(x, ground, which === 'cut' ? 96 : 128, r.angle);
    // Auxin on its way down each side: more drops where more of it comes.
    const drops = ([[-1, r.shaded], [1, r.lit]] as const).flatMap(([side, much]) => Array.from({ length: Math.round(much * 5) }, (_, k) => {
      const s = 0.68 - (k + 0.5) * (0.6 / Math.max(5, Math.round(much * 5)));
      const i = Math.round(s * 20);
      const [p, q] = [pts[Math.max(0, i - 1)], pts[i + 1]];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return svg('circle', { cx: (pts[i][0] - ((q[1] - p[1]) / len) * side * 5).toFixed(1), cy: (pts[i][1] + ((q[0] - p[0]) / len) * side * 5).toFixed(1), r: 3.6, fill: COL.hormone, stroke: INK, 'stroke-width': 0.7 });
    }));
    redraw(g,
      // The lamp, to the right.
      ...shape(cell(228, 52, 30, 34, 4, 0, 0.02), COL.light, 0.75, 1.5), svg('path', { d: 'M221,34 v-10 h14 v10 M228,24 V0', stroke: INK, 'stroke-width': 1.4, fill: 'none' }),
      ...[0, 1, 2].map((k) => svg('path', { d: `M${208 - k * 2},${50 + k * 9} L${176 - k * 2},${58 + k * 14}`, stroke: '#a97b12', 'stroke-width': 2, 'stroke-linecap': 'round' })),
      soft(228, 84, 'lamp', { anchor: 'middle' }),
      ...soil(8, ground, 246, 14), ...seedling(x, ground, 1, which, r.angle), ...(which === 'collar' ? [] : drops),
      soft(x - 20, 118, 'shaded', { anchor: 'end' }), soft(x - 20, 133, 'side', { anchor: 'end' }), soft(x + 26, 164, 'lit side'),
      which === 'cut' ? ink(x + 18, 98, 'tip cut off') : null,
      ink(268, 24, TREATMENTS.find((q) => q.id === which)!.name),
      words(268, 50, shown ? (r.angle ? `bends ${r.angle}°` : 'no bend') : 'not lit yet', { as: 'title', color: r.angle ? deep(COL.leaf) : INK, edge: 'none' }),
      ink(268, 88, 'auxin coming down', { color: deep(COL.hormone) }),
      ...(shown ? [soft(268, 108, 'shaded side'), ...bar(268, 113, 116, r.shaded / 1.5, COL.hormone), soft(268, 144, 'lit side'), ...bar(268, 149, 116, r.lit / 1.5, COL.hormone), soft(268, 184, 'mark: unlit seedling'), ...[113, 149].map((y) => svg('path', { d: `M${268 + 116 / 1.5},${y - 4} v19`, stroke: INK, 'stroke-width': 1.2, 'stroke-dasharray': '3 2' }))] : [soft(268, 108, 'even on both sides')]),
      // Every result so far, side by side.
      soft(8, 222, tried.size ? 'Results so far' : 'Results will line up here'),
      ...TREATMENTS.flatMap(({ id }, i) => {
        const cx = 36 + i * 55;
        return [
          svg('rect', { x: cx - 25, y: 230, width: 50, height: 62, fill: id === which && shown ? COL.leaf : INK, opacity: id === which && shown ? 0.2 : 0.05 }),
          ...(tried.has(id) ? [...seedling(cx - 5, 287, 0.38, id, bend(id).angle), svg('path', { d: `M${cx - 22},287.6 h44`, stroke: INK, 'stroke-width': 1.2 })] : []),
        ];
      }),
    );
    if (!shown) return;
    const says: Record<Treatment, string> = {
      none: 'Left alone, the seedling bends toward the lamp, and the bend is well below the tip.',
      cap: 'With only the tip covered, it grows straight up. The tip is where the light is seen.',
      collar: 'Everything but the tip covered, and it still bends, below the collar. Something travels down from the tip.',
      cut: 'With the tip cut off it hardly grows and doesn’t bend. Whatever comes from the tip makes it grow.',
      micaShade: 'A slip of mica on the shaded side stops the bend. The signal has to come down the shaded side.',
      micaLit: 'Mica on the lit side makes no difference. Nothing needed comes down that side.',
      agar: 'A cut tip set back on a slice of jelly still makes the stump bend: the signal is a chemical that soaks through.',
    };
    f.readout.textContent = says[which];
    if (tried.size >= 5) t.done();
  };
  const choose = pick(TREATMENTS.map((x) => x.name), 1, (i) => { which = TREATMENTS[i].id; paint(); });
  f.controls.append(choose.node);
  const open = guessFirst(t, f, {
    ask: 'The Darwins put a tiny cap over just the tip of a canary grass seedling and lit it from one side. Does it bend toward the lamp?',
    options: ['Yes, as usual', 'No, it grows straight', 'It bends away'],
    answer: 1,
    reveal: 'lock',
    sliders: [],
    buttons: choose.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- A pot on its side ---------------------------------------------------------------------------------

/** Degrees the shoot has turned up and the root down, `hours` after the pot is laid on its side. */
export function sideways(hours: number, capOff: boolean): { shoot: number; root: number } {
  const turn = (rate: number) => Math.min(90, 90 * (1 - Math.exp(-hours / rate)));
  return { shoot: turn(5), root: capOff ? 0 : turn(4) };
}

/** What the reader should work out: the same extra auxin on the lower side speeds a shoot's cells and slows a root's, so one turns up and the other down. */
export const gravityFigure = figure(['down'], (ctx, t) => {
  const f = LOOK.frame(W, 266, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let hours = 0;
  let capOff = false;
  /** A line of points that runs level (`way` 1 right, -1 left) and then turns `deg` (up is positive) after `from` of its length. */
  const turning = (x: number, y: number, len: number, way: number, deg: number, from: number): [number, number][] => {
    const pts: [number, number][] = [[x, y]];
    for (let i = 1; i <= 24; i++) {
      const a = (Math.max(0, Math.min(1, (i / 24 - from) / 0.5)) * deg * Math.PI) / 180;
      const [px, py] = pts[i - 1];
      pts.push([px + (way * Math.cos(a) * len) / 24, py - (Math.sin(a) * len) / 24]);
    }
    return pts;
  };
  /** Drops along the side of a line that lies lowest. */
  const low = (pts: [number, number][], way: number, from: number, off: number) => pts.filter((_, i) => i >= from && i < 22 && i % 3 === 0).map((p) => {
    const i = pts.indexOf(p);
    const [a, b] = [pts[i - 1], pts[i + 1]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return svg('circle', { cx: (p[0] - ((b[1] - a[1]) / len) * off * way).toFixed(1), cy: (p[1] + ((b[0] - a[0]) / len) * off * way).toFixed(1), r: 3.3, fill: COL.hormone, stroke: INK, 'stroke-width': 0.7 });
  });
  const paint = () => {
    const s = sideways(hours, capOff);
    const [x, y] = [118, 130];
    const shoot = turning(x, y, 122, 1, s.shoot, 0.42);
    const root = turning(x, y, 84, -1, -s.root, 0.36);
    const tip = root[24];
    const aim = Math.atan2(tip[1] - root[22][1], tip[0] - root[22][0]);
    const [ix, iy] = [338, 214];
    redraw(g,
      // The pot on its side, cut open: its mouth faces right.
      svg('path', { d: 'M22,66 L154,50 V216 L22,200 Z', fill: COL.soil, opacity: 0.24 }), inked([[154, 50], [110, 55], [66, 61], [22, 66], [22, 66], [21, 110], [22, 160], [22, 200], [22, 200], [66, 205], [110, 211], [154, 216]], '#7d4a35', 5), svg('path', { d: 'M154,54 V212', stroke: INK, 'stroke-width': 1, 'stroke-dasharray': '2 4' }),
      ...stem(root, 11, 7, '#d9c49a', 0.9, 1.4), ...stem(shoot, 11, 8, COL.leaf, 0.5, 1.6),
      ...leaf(shoot[24][0], shoot[24][1], 34, 15, -s.shoot - 24, { alpha: 0.6 }), ...leaf(shoot[24][0], shoot[24][1], 34, 15, -s.shoot + 24, { alpha: 0.6 }),
      ...shape(cell(x, y, 30, 21, 6, 0, 0.05), '#c9a36a', 0.9, 1.6),
      ...low(shoot, 1, 9, 5.5), ...low(root, -1, 9, 5),
      capOff ? svg('path', { d: `M${tip[0]},${tip[1] - 6} v12`, stroke: INK, 'stroke-width': 2 }) : svg('g', {}, ...shape(blade(tip[0] - Math.cos(aim) * 2, tip[1] - Math.sin(aim) * 2, 11, 9, (aim * 180) / Math.PI, 0.4, true), COL.wood, 0.8, 1.2)),
      soft(24, 40, 'pot laid on its side'),
      ink(166, 160, 'shoot'), ink(62, 116, 'root', { anchor: 'middle' }),
      words(388, 26, `${hours} hours`, { as: 'title', anchor: 'end', color: INK, edge: 'none' }),
      ink(388, 50, `shoot up ${Math.round(s.shoot)}°`, { anchor: 'end', color: deep(COL.leaf) }),
      ink(388, 68, `root down ${Math.round(s.root)}°`, { anchor: 'end', color: deep(COL.wood) }),
      svg('circle', { cx: 21, cy: 238, r: 3.6, fill: COL.hormone, stroke: INK, 'stroke-width': 0.7 }), ink(30, 242, 'auxin collects on', { color: deep(COL.hormone) }), ink(30, 257, 'the lower side', { color: deep(COL.hormone) }),
      // The cap, close up: its starch grains lie on whichever side is lowest.
      ...(capOff
        ? [...lines(272, 206, ['cap cut off: nothing', 'to feel which way'])]
        : [
          ...shape(blade(ix - Math.cos(aim) * 36, iy - Math.sin(aim) * 36, 78, 66, (aim * 180) / Math.PI, 0.45, true), COL.wood, 0.25, 1.6),
          ...[-16, -8, 0, 8, 16, -11, -3, 5, 12].map((dx, i) => svg('circle', { cx: ix + dx, cy: iy + (i < 5 ? 25 - (dx * dx) / 45 : 17 - (dx * dx) / 45), r: 4, fill: '#f3ecd2', stroke: INK, 'stroke-width': 1 })),
          ...lines(286, 196, ['root cap:', 'heavy grains', 'settle low'], soft, { anchor: 'end' }),
        ]),
    );
    if (!open()) return;
    f.readout.textContent = hours === 0
      ? 'A seedling laid flat. Press Play.'
      : capOff
        ? 'With its cap cut off, the root grows on sideways: the cap is where gravity is felt. The shoot still turns up.'
        : 'Auxin collects on the lower side of both. In the shoot it makes those cells stretch more, so the shoot curls up. In the root the same extra auxin slows stretching, so the root curls down.';
    if (!capOff && hours >= 12) t.done();
  };
  const hs = slider('Hours', 0, 20, 1, 0, (v) => `${v}`, (v) => { hours = v; paint(); }, 'hormone');
  const play = player(hs, ctx, { seconds: 6 });
  const cap = toggles(['Cut off the root cap'], [false], (on) => { capOff = on[0]; hs.set(0); });
  f.controls.append(play.node, hs.node, cap.node);
  const open = guessFirst(t, f, {
    ask: 'Lay a seedling on its side, and auxin collects on the lower side of its shoot and its root. The shoot curls up. Which way does the root go?',
    options: ['Down', 'Up, like the shoot', 'Straight on'],
    answer: 0,
    reveal: 'lock',
    sliders: [hs],
    buttons: cap.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});
