// The ground of an everyday figure: a plain SVG drawing on a quiet two-tone
// sheet, with the same film of grain the painted scenes have. The grain is
// painted once for a size and never again, so a drag costs only the SVG.

import { el, svg } from 'didactics/dom';
import { grain } from './paint';

export interface Sheet {
  /** The drawing, to give to `frame({ drawing })`. */
  node: HTMLElement;
  svg: SVGSVGElement;
}

/** A sheet `w` by `h` units, shading from `top` to `bottom`. */
export function sheet(w: number, h: number, top: string, bottom: string, film = 0.5): Sheet {
  const drawing = svg('svg', { viewBox: `0 0 ${w} ${h}`, role: 'img' }) as SVGSVGElement;
  drawing.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  const over = el('canvas', { 'aria-hidden': 'true' }) as HTMLCanvasElement;
  over.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  const node = el('div', {}, drawing, over);
  node.style.cssText = `position:relative;aspect-ratio:${w} / ${h};overflow:hidden;background:linear-gradient(${top},${bottom})`;
  const fit = () => {
    const cw = node.clientWidth;
    const px = Math.round(cw * Math.min(2, globalThis.devicePixelRatio || 1));
    if (!cw || over.width === px) return;
    // The same sizes of type as a painted scene has.
    const type = 11.5 + Math.max(0, Math.min(1, (cw - 366) / 330)) * 3;
    drawing.style.setProperty('--type', Math.min(1.04, type / (12.5 * (cw / w))).toFixed(3));
    over.width = px;
    over.height = Math.round((px * h) / w);
    const c = over.getContext?.('2d');
    if (!c) return;
    c.scale(px / w, px / w);
    grain(c, w, h, film);
  };
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(fit).observe(node);
  return { node, svg: drawing };
}

/** A sheet that is a whole still figure by itself, with no controls. */
export function stillSheet(w: number, h: number, ground: readonly [string, string], film = 0.5): Sheet {
  const art = sheet(w, h, ...ground, film);
  art.node.classList.add('fig-drawing');
  return { node: el('div.fig-body.fig-still', {}, art.node), svg: art.svg };
}

/** The two grounds everyday figures stand on: paper for charts and flat drawings, dusk for cross-sections and things with light on them. */
export const PAPER = ['#fbf1dc', '#efdcc0'] as const;
export const DUSK = ['#33304f', '#6d4a5e'] as const;

/**
 * A short move from 0 to 1, slowing as it lands: `draw` gets how far along it
 * is. Goes straight to 1 under reduced motion or with no screen to draw on.
 * Starting again cuts off the move before.
 */
export function glide(draw: (k: number) => void, seconds = 0.45): () => void {
  let run = 0;
  return () => {
    const me = ++run;
    const calm = typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm || typeof requestAnimationFrame !== 'function') return draw(1);
    const from = performance.now();
    const step = (now: number) => {
      if (me !== run) return;
      const k = Math.min(1, Math.max(0, (now - from) / 1000 / seconds));
      draw(1 - (1 - k) ** 3);
      if (k < 1) requestAnimationFrame(step);
    };
    draw(0);
    requestAnimationFrame(step);
  };
}
