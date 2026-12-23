// How the bridge's figures look. A bridge has no look of its own: arguments and
// charts sit on Philosophy's fired clay, and the sky is Astronomy's star atlas.
// The values and the clay panel are copied from those two courses'
// figures/look.ts; keep them in step.
//
// - Light ground: Philosophy's clay. What is given is dark on clay; what
//   follows from it is reversed, clay on a black slab. Square corners.
// - Dark ground: Astronomy's deep blue night, with its cream and pale.

import { el, svg } from 'didactics/dom';
import { look } from '../../../../models/diagram-art/src/look';
import { grain } from '../../../../models/diagram-art/src/paint';

/** The inks as colors, for lines; the words are LOOK.ink(…) and so on. */
export const INK = { ink: '#241815', soft: '#67402f', cream: '#f5ecd6', pale: '#b4c0de' } as const;
/** The potter's black, for what follows from the rest. */
export const GLAZE = '#1c1412';
/** Philosophy's orange for the reader's own answer, and its light clay on a slab. */
export const YOU = '#d9824a';
export const CLAY = '#fbe6d5';
/** Astronomy's gold: light, and the thing to watch. */
export const GOLD = '#f7cf74';

export const LOOK = look({ ...INK, paper: ['#f2dac9', '#e8c5ae'], dusk: ['#0a1030', '#1b2b5b'], grain: 0.5 });

let made = 0;

/** A soft round light, fading out evenly. */
export function halo(x: number, y: number, r: number, color: string, on = 1): SVGElement {
  const id = `test-halo-${++made}`;
  return svg('g', {},
    svg('radialGradient', { id }, ...[[0, 0.42], [0.3, 0.24], [0.6, 0.08], [1, 0]].map(([at, a]) => svg('stop', { offset: at, 'stop-color': color, 'stop-opacity': Math.min(1, a * on).toFixed(3) }))),
    svg('circle', { cx: x, cy: y, r, fill: `url(#${id})` }));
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

/** The clay under words the reader taps or reads at length: HTML, as tall as it needs. */
export function clay(...inside: (Node | string)[]): HTMLElement {
  const node = el('div', {}, ...inside);
  node.style.cssText = `background:${grit() ? `${grit()} 0 0/80px 80px,` : ''}linear-gradient(${LOOK.paper[0]},${LOOK.paper[1]});color:${INK.ink};font-family:var(--font);padding-bottom:12px`;
  return node;
}

/** An element with its styles beside it. */
export function styled(tag: string, css: string, ...inside: (Node | string)[]): HTMLElement {
  const node = el(tag, {}, ...inside);
  node.style.cssText = css;
  return node;
}

/** A row on the clay to tap: a ring to mark it with, and its words, as a button. */
export function tapRow(words: readonly (Node | string)[], onTap: () => void): { node: HTMLButtonElement; mark: (m: { on?: boolean; slab?: boolean; tried?: boolean; color?: string }) => void } {
  const ring = styled('span', '');
  ring.setAttribute('aria-hidden', 'true');
  const node = el('button', { type: 'button', onclick: onTap }, ...words, ring) as HTMLButtonElement;
  const mark: ReturnType<typeof tapRow>['mark'] = ({ on, slab, tried, color = YOU }) => {
    node.style.cssText = `appearance:none;position:relative;display:block;box-sizing:border-box;width:100%;min-height:44px;margin:0;border:0;border-radius:0;border-bottom:0.8px solid rgba(36,24,21,0.28);text-align:left;font:${on ? 700 : 500} 0.95rem/1.35 var(--font);padding:11px 14px 12px 42px;cursor:${node.disabled ? 'default' : 'pointer'};color:${slab ? CLAY : INK.ink};background:${slab ? GLAZE : on ? 'rgba(255,255,255,0.45)' : 'none'}`;
    // The mark is drawn, not written, so the row's text stays its own words.
    ring.style.cssText = `position:absolute;left:12px;top:12px;box-sizing:border-box;width:18px;height:18px;border-radius:50%;border:1.6px solid ${on || tried ? color : slab ? CLAY : INK.ink};background:${on ? `radial-gradient(circle, ${color} 4.6px, transparent 5.2px)` : tried ? `radial-gradient(circle, ${color} 2px, transparent 2.6px)` : 'none'}`;
    node.setAttribute('aria-pressed', String(!!on));
  };
  mark({});
  return { node, mark };
}
