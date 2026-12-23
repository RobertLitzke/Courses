// How Philosophy's figures look: Greek vase painting, kept plain.
//
// 1. Light ground: pale fired clay. For arguments, charts and anything read closely.
// 2. Dark ground: the black glaze of a red-figure pot. For scenes and thought experiments.
// 3. Material: flat silhouettes with a few fine lines scratched into them. On clay
//    the figures are glaze black; on glaze they are clay red. No shading, no outlines.
// 4. What is given is written dark on clay. What follows from it, a conclusion or a
//    result, is reversed: clay on a black slab.
// 5. Lines: 1.6 for what the reader follows, 0.8 for scratched detail, dashed for a
//    path not yet taken or a line of sight. Square corners, no drop shadows.
// 6. Colors are COL's and keep their meanings: claim blue, objection rose, the reader
//    orange, light yellow. `onClay` deepens one for words and thin lines on clay,
//    `onGlaze` lightens one for the dark ground.
// 7. A marquee is one scene in section, a few figures, one source of light.
// 8. One thin border at most (meander), and never beside data.
// 9. Later thinkers get the same drawing: people of any century are silhouettes in
//    their own dress. Avoid temples, columns and laurels as decoration.

import { el, svg } from 'didactics/dom';
import { look, type Ground } from '../../../../models/diagram-art/src/look';
import { grain } from '../../../../models/diagram-art/src/paint';
import type { Voice } from '../../../../models/diagram-art/src/type';

/** The potter's colors: the glaze, and clay as fired, in light, and in the dark. */
export const GLAZE = '#1c1412';
export const CLAY = { bright: '#e8935c', red: '#cf6d3e', dim: '#8c4529', pale: '#f3dccb' } as const;

const paper: Ground = ['#f2dac9', '#e8c5ae'];
const dusk: Ground = ['#1d1513', '#382019'];

export const LOOK = look({ paper, dusk, ink: '#241815', soft: '#67402f', cream: '#fbe6d5', pale: '#e0b39a', grain: 0.55 });

const blend = (hex: string, to: string, t: number): string => {
  const [a, b] = [hex, to].map((s) => parseInt(s.slice(1), 16));
  const ch = (n: number) => Math.round(((a >> n) & 255) * (1 - t) + ((b >> n) & 255) * t);
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
};
/** A color of the course deep enough for words on the light ground, or light enough for the dark one. */
export const onClay = (hex: string): string => blend(hex, GLAZE, 0.32);
export const onGlaze = (hex: string): string => blend(hex, '#ffe9d6', 0.42);

/** A running meander from `x0` to about `x1`, `h` high, as a path's `d`: for an SVG path or a canvas Path2D. */
export function meander(x0: number, x1: number, y: number, h: number): string {
  const u = h / 4;
  const step = 6 * u;
  let d = `M${x0},${y + h}`;
  for (let x = x0; x + step <= x1 + 0.01; x += step) d += `V${y}H${(x + 4 * u).toFixed(2)}V${y + 3 * u}H${(x + 2 * u).toFixed(2)}V${y + 1.6 * u}M${(x + 4 * u).toFixed(2)},${y + 3 * u}M${x},${y + h}H${(x + step).toFixed(2)}`;
  return d;
}

/** The one thin border a drawing may have. */
export const border = (x0: number, x1: number, y: number, h: number, color: string): SVGElement =>
  svg('path', { d: meander(x0, x1, y, h), fill: 'none', stroke: color, 'stroke-width': Math.max(0.7, h / 7), 'aria-hidden': 'true' });

let ruler: CanvasRenderingContext2D | null | undefined;
/** Break a sentence into lines no wider than `width` units, in the size and weight `words` gives a name or a note. */
export function wrap(text: string, width: number, as: Extract<Voice, 'name' | 'note'> = 'note'): string[] {
  ruler ??= document.createElement('canvas').getContext?.('2d') ?? null;
  if (ruler) ruler.font = `${as === 'name' ? 700 : 500} 12.5px ${getComputedStyle(document.body).fontFamily || 'sans-serif'}`;
  // Type runs up to 4% large on the narrowest phones.
  const wide = (s: string) => (ruler ? ruler.measureText(s).width : s.length * 6.4) * 1.05;
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && wide(next) > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  return [...lines, line];
}

let film: string | undefined;
/** The film of grain as a tile, for a clay panel of any height. */
function grit(): string {
  if (film !== undefined) return film;
  const tile = document.createElement('canvas');
  tile.width = tile.height = 160;
  const c = tile.getContext?.('2d');
  if (!c) return (film = '');
  grain(c, 160, 160, LOOK.grain * 1.7);
  return (film = `url(${tile.toDataURL()})`);
}

/** The light ground under words the reader taps, scrolls or reads at length: HTML on clay, as tall as it needs. */
export function clay(...inside: (Node | string)[]): HTMLElement {
  const node = el('div', {}, ...inside);
  node.style.cssText = `background:${grit() ? `${grit()} 0 0/80px 80px,` : ''}linear-gradient(${paper[0]},${paper[1]});color:${LOOK.color.ink};font-family:var(--font)`;
  return node;
}

/** An element with its styles beside it, since these panels are drawn on pages that load no style sheet of the course. */
export function styled(tag: string, css: string, ...inside: (Node | string)[]): HTMLElement {
  const node = el(tag, {}, ...inside);
  node.style.cssText = css;
  return node;
}
