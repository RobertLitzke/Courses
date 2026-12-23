// A drawing in two sheets: a canvas for the painted scene, and an SVG over it
// for the words, so text stays sharp, selectable by a test and readable by a
// screen reader's caption. The canvas takes its size from the column it sits
// in, and parts that do not change are painted once and kept.

import { el, svg } from 'didactics/dom';
import type { FigureContext } from 'didactics/figure';
import { grain } from './paint';

export type Ctx = CanvasRenderingContext2D;

export interface Stage {
  /** The drawing, to give to `frame({ drawing })`. */
  node: HTMLElement;
  /** The sheet of words, in the same units as the scene. */
  svg: SVGSVGElement;
  /** Paint the scene again. Cheap to call before the drawing is on the page: nothing happens until it has a size. */
  paint: () => void;
  /** Paint for motion's sake (see stir): left out while a drag or Play is painting already, so no frame is painted twice. */
  flow: () => void;
  /**
   * A part of the scene that rarely changes: painted once at this size, then
   * only copied in. Paints again when `key` is not what it was last time. With
   * a `box` (x, y, width, height) only that part is kept and copied, which is
   * what makes a drag cheap on a phone: give one to anything short of the whole.
   */
  still: (c: Ctx, name: string, draw: (c: Ctx) => void, o?: { key?: string | number; box?: readonly [number, number, number, number] }) => void;
}

/** The widest backing store, device pixels: past this a dense screen gains nothing but heat. */
const MAX_PX = 1400;

/** A stage `w` by `h` units, whose scene `draw` paints, under a film of grain `film` strong that is laid over it once. */
export function stage(w: number, h: number, draw: (c: Ctx) => void, film = 0.55): Stage {
  const sheetOfPaint = (z: number) => {
    const canvas = el('canvas', { 'aria-hidden': 'true' }) as HTMLCanvasElement;
    canvas.style.cssText = `position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:${z}`;
    return canvas;
  };
  const canvas = sheetOfPaint(0);
  const over = sheetOfPaint(1);
  const sheet = svg('svg', { viewBox: `0 0 ${w} ${h}`, role: 'img' }) as SVGSVGElement;
  sheet.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;z-index:2';
  const node = el('div', {}, sheet, canvas, over);
  node.style.cssText = `position:relative;aspect-ratio:${w} / ${h};overflow:hidden;background:#14131d`;
  const c = canvas.getContext?.('2d') ?? null;
  const kept = new Map<string, { key: string | number; canvas: HTMLCanvasElement }>();
  let scale = 0;

  let direct = -1e9;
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
    over.width = canvas.width;
    over.height = canvas.height;
    const oc = over.getContext('2d');
    if (oc) {
      oc.scale(scale, scale);
      grain(oc, w, h, film);
    }
  };
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(fit).observe(node);

  return {
    node,
    svg: sheet,
    paint: () => {
      paint();
      direct = performance.now();
    },
    flow: () => {
      if (performance.now() - direct > 90) paint();
    },
    still: (to, name, drawPart, o = {}) => {
      const [bx, by, bw, bh] = o.box ?? [0, 0, w, h];
      // Whole device pixels, so a copied part lies exactly where it would have been painted.
      const [x0, y0] = [Math.floor(bx * scale), Math.floor(by * scale)];
      const [pw, ph] = [Math.ceil((bx + bw) * scale) - x0, Math.ceil((by + bh) * scale) - y0];
      let k = kept.get(name);
      if (!k || k.key !== (o.key ?? 0)) {
        const part = k?.canvas ?? document.createElement('canvas');
        part.width = pw;
        part.height = ph;
        const pc = part.getContext('2d')!;
        pc.setTransform(scale, 0, 0, scale, -x0, -y0);
        drawPart(pc);
        k = { key: o.key ?? 0, canvas: part };
        kept.set(name, k);
      }
      to.drawImage(k.canvas, x0 / scale, y0 / scale, pw / scale, ph / scale);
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
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); // the first frame can be stamped before the call that asked for it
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
