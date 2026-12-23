// Pieces several Fungi figures share, drawn in the course's look (./look):
// lines of quiet words, a chart's key, a spore, a drop, the forest floor and
// a branching net of threads.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { fade } from '../../../../models/diagram-art/src/paint';
import { COL } from './kit';
import { INK, LOOK, stipple } from './look';

type Anchor = 'start' | 'middle' | 'end';

/** Quiet words on several lines, `y` the first baseline. `dusk` is for the dark ground. */
export const notes = (x: number, y: number, texts: readonly string[], o: { anchor?: Anchor; color?: string; dusk?: boolean; edge?: string } = {}): SVGElement[] =>
  texts.map((t, i) => (o.dusk ? LOOK.pale : LOOK.soft)(x, y + i * 15, t, { anchor: o.anchor, ...(o.color ? { color: o.color } : {}), ...(o.edge ? { edge: o.edge } : {}) }));

/** About how wide words in the note voice come out, in drawing units. */
export const wide = (text: string) => text.length * 6.25;

/** A chart's key in a row from (x, y): a line, dashes, a dot or a patch, each with its words. */
export function key(x: number, y: number, items: readonly { text: string; color: string; as?: 'line' | 'dash' | 'dot' | 'patch' }[], gap = 14, dusk = false): SVGElement[] {
  let at = x;
  return items.flatMap(({ text, color, as = 'line' }) => {
    const mark = as === 'dot' ? svg('circle', { cx: at + 6, cy: y - 4, r: 4, fill: color })
      : as === 'patch' ? svg('rect', { x: at, y: y - 10, width: 13, height: 11, rx: 2, fill: color })
        : svg('path', { d: `M${at},${y - 4}h15`, stroke: color, 'stroke-width': 2.6, 'stroke-linecap': as === 'dash' ? 'butt' : 'round', ...(as === 'dash' ? { 'stroke-dasharray': '4 3' } : {}) });
    const from = at + (as === 'dot' ? 15 : as === 'patch' ? 18 : 20);
    at = from + wide(text) + gap;
    return [mark, (dusk ? LOOK.pale : LOOK.soft)(from, y, text)];
  });
}

/** One spore, shaded with finer spores on the side away from the light; `turn` in degrees. */
export function spore(x: number, y: number, rx: number, ry: number, turn = 0, color: string = COL.spore): SVGElement {
  return svg('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn})` },
    svg('ellipse', { rx, ry, fill: color }),
    ...(rx > 5 ? [
      stipple([-rx, -ry, 2 * rx, 2 * ry], (px, py) => ((px / rx) ** 2 + (py / ry) ** 2 < 0.8 ? 0.1 + 0.7 * Math.max(0, px / rx) : 0), '#2c1922', { size: 1, gap: 1.8, opacity: 0.55 }),
      svg('ellipse', { cx: -rx * 0.35, cy: -ry * 0.4, rx: rx * 0.22, ry: ry * 0.26, fill: '#ffffff', opacity: 0.35 }),
    ] : []));
}

/** Water as a drop or a film: blue, with a light on it. */
export const drop = (x: number, y: number, rx: number, ry: number, turn = 0): SVGElement =>
  svg('g', { transform: `translate(${x} ${y}) rotate(${turn})` },
    svg('ellipse', { rx, ry, fill: COL.water, 'fill-opacity': 0.55, stroke: COL.water, 'stroke-width': 1.3 }),
    svg('ellipse', { cx: -rx * 0.3, cy: -ry * 0.35, rx: rx * 0.25, ry: ry * 0.2, fill: '#ffffff', opacity: 0.85 }));

/** The ground a daylight scene stands on, from `y` down `h`: pale soil shaded with grit. */
export const floor = (y: number, h: number, x = 0, w = 400, seed = 9): SVGElement[] => [
  svg('rect', { x, y, width: w, height: h, fill: fade(COL.soil, 0.3) }),
  stipple([x, y, w, h], (_, py) => 0.5 - (py - y) / 70, COL.wood, { seed, opacity: 0.55, size: 1.2 }),
  svg('path', { d: `M${x},${y}h${w}`, stroke: COL.wood, 'stroke-width': 1.5 }),
];

/** Threads branching out from a point: SVG path data, the main threads and the finer ones they put out. */
export function net(x: number, y: number, o: { from: number; to: number; threads: number; reach: (a: number) => number; seed?: number }): { main: string; fine: string } {
  const rng = makeRng(o.seed ?? 5);
  let [main, fine] = ['', ''];
  const grow = (px: number, py: number, a: number, len: number, deep: number) => {
    let d = `M${px.toFixed(1)},${py.toFixed(1)}`;
    for (let k = 0; k < len; k += 9) {
      a += (rng() - 0.5) * 0.5;
      px += Math.cos(a) * 9; py += Math.sin(a) * 9;
      d += `L${px.toFixed(1)},${py.toFixed(1)}`;
      if (deep < 2 && rng() < 0.3) grow(px, py, a + (rng() < 0.5 ? -1 : 1) * (0.5 + rng() * 0.5), (len - k) * 0.55, deep + 1);
    }
    if (deep) fine += d; else main += d;
  };
  for (let i = 0; i < o.threads; i++) {
    const a = o.from + ((i + 0.5) / o.threads) * (o.to - o.from);
    grow(x, y, a, o.reach(a), 0);
  }
  return { main, fine };
}

/** A small round shade, such as a mushroom's cap seen from above. */
export const capAbove = (x: number, y: number, r: number): SVGElement =>
  svg('g', {}, svg('circle', { cx: x + 0.8, cy: y + 1.2, r, fill: INK.ink, opacity: 0.25 }), svg('circle', { cx: x, cy: y, r, fill: '#f6e3c8', stroke: COL.cap, 'stroke-width': 1.1 }), svg('circle', { cx: x, cy: y, r: r * 0.42, fill: COL.cap, opacity: 0.6 }));
