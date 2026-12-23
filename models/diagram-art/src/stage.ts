// A drawing in two sheets: a canvas for the painted scene, and an SVG over it
// for the words, so text stays sharp, selectable by a test and readable by a
// screen reader's caption. The canvas takes its size from the column it sits
// in, and parts that do not change are painted once and kept.

import { el, svg } from 'didactics/dom';
import type { FigureContext } from 'didactics/figure';

export type Ctx = CanvasRenderingContext2D;

export interface Stage {
  /** The drawing, to give to `frame({ drawing })`. */
  node: HTMLElement;
  /** The sheet of words, in the same units as the scene. */
  svg: SVGSVGElement;
  /** Paint the scene again. Cheap to call before the drawing is on the page: nothing happens until it has a size. */
  paint: () => void;
  /**
   * A part of the scene that rarely changes: painted once at this size, then
   * only copied in. Paints again when `key` is not what it was last time.
   */
  still: (c: Ctx, name: string, draw: (c: Ctx) => void, key?: string | number) => void;
}

/** The widest backing store, device pixels: past this a dense screen gains nothing but heat. */
const MAX_PX = 1400;

/** A stage `w` by `h` units, whose scene `draw` paints. */
export function stage(w: number, h: number, draw: (c: Ctx) => void): Stage {
  const canvas = el('canvas', { 'aria-hidden': 'true' }) as HTMLCanvasElement;
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  const sheet = svg('svg', { viewBox: `0 0 ${w} ${h}`, role: 'img' }) as SVGSVGElement;
  sheet.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  const node = el('div', {}, sheet, canvas);
  node.style.cssText = `position:relative;aspect-ratio:${w} / ${h};overflow:hidden;background:#14131d`;
  canvas.style.zIndex = '0';
  sheet.style.zIndex = '1';
  const c = canvas.getContext?.('2d') ?? null;
  const kept = new Map<string, { key: string | number; canvas: HTMLCanvasElement }>();
  let scale = 0;

  const paint = () => {
    if (!c || !scale) return;
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.clearRect(0, 0, w, h);
    c.save();
    draw(c);
    c.restore();
  };
  const fit = () => {
    const cw = node.clientWidth;
    if (!cw) return;
    // Words are about 11.5 px on a phone and 14.5 in the wide column, however big the drawing is.
    const px = 11.5 + Math.max(0, Math.min(1, (cw - 366) / 330)) * 3;
    sheet.style.setProperty('--type', Math.min(1.04, px / (12.5 * (cw / w))).toFixed(3));
    const next = Math.min(MAX_PX, cw * Math.min(2, globalThis.devicePixelRatio || 1)) / w;
    if (Math.abs(next - scale) < 0.002) return;
    scale = next;
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    kept.clear();
    paint();
  };
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(fit).observe(node);

  return {
    node,
    svg: sheet,
    paint,
    still: (to, name, drawPart, key = 0) => {
      let k = kept.get(name);
      if (!k || k.key !== key) {
        const sheetOf = k?.canvas ?? document.createElement('canvas');
        sheetOf.width = canvas.width;
        sheetOf.height = canvas.height;
        const kc = sheetOf.getContext('2d')!;
        kc.scale(scale, scale);
        drawPart(kc);
        k = { key, canvas: sheetOf };
        kept.set(name, k);
      }
      to.drawImage(k.canvas, 0, 0, w, h);
    },
  };
}

/**
 * Motion that dies away. `wake()` sets it going and `tick` gets the seconds
 * to move by each frame, slowing to nothing after `linger` seconds with no
 * further wake: flowing water runs while the reader drags or plays, then
 * rests, so nothing burns a phone's battery behind a still picture. Runs once
 * when the figure first comes on screen; never off screen, never under
 * reduced motion. `wake` says whether anything will move, so a figure can go
 * straight to the end of a motion that will not be shown.
 */
export function stir(node: Element, ctx: FigureContext, tick: (dt: number) => void, linger = 2.5): { wake: () => boolean } {
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let left = 0;
  let running = false;
  let visible = false;
  let last = 0;
  const step = (now: number) => {
    if (!visible || ctx.closed.aborted || left <= 0) {
      running = false;
      return;
    }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    left -= dt;
    tick(dt * Math.min(1, Math.max(0, left) / (linger * 0.6)));
    requestAnimationFrame(step);
  };
  const go = () => {
    if (running || !visible || calm || left <= 0) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(step);
  };
  let seen = false;
  const io = new IntersectionObserver((es) => {
    visible = es.some((e) => e.isIntersecting);
    if (visible && !seen) {
      seen = true;
      left = linger;
    }
    go();
  });
  io.observe(node);
  ctx.closed.addEventListener('abort', () => io.disconnect(), { once: true });
  return { wake: () => { left = linger; go(); return running; } };
}
