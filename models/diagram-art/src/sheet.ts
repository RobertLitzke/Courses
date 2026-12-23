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
