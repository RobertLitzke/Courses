// A photograph, or a drawn scene that stands for one, as a print lying on the
// gray card: a white border, its settings under it, and, where the figure has
// something to measure, a strip of the card below it (`strip`) with the
// numbers the picture came from. Every figure with a picture in it is one of
// these, so the picture is always judged against the same neutral gray.
//
// The styles are set here, not in app.css, so a figure looks the same on a
// page that has only Didactics' styles.

import { el, svg } from 'didactics/dom';
import { sheet } from '../../../../../models/diagram-art/src/sheet';
import { LOOK } from './look';

export interface Print {
  /** The drawing, to give to `frame({ drawing })`. */
  node: HTMLElement;
  /** The line of settings under the picture. */
  caption: HTMLElement;
  /** What the strip holds: `redraw` into it. Empty when there is no strip. */
  strip: SVGElement;
  /** The strip's own drawing, for its label. */
  stripSvg: SVGSVGElement | null;
}

export interface PrintOptions {
  /** The picture's credit. */
  credit?: Node | string;
  /** The strip's height, in units of a drawing 400 wide. */
  strip?: number;
  /** The most of the screen's height the picture may take, px: for a tall photo. */
  tall?: number;
}

/** `picture` is a canvas, or a box with a canvas filling it and something over that. */
export function print(picture: HTMLElement, o: PrintOptions = {}): Print {
  const canvas = (picture.matches('canvas') ? picture : picture.querySelector('canvas')) as HTMLCanvasElement;
  canvas.style.cssText = 'display:block;width:100%;height:auto;background:#8b8c8e';
  const width = o.tall ? `min(100%, ${Math.round((o.tall * canvas.width) / canvas.height)}px)` : '100%';
  const mount = el('div', {}, picture);
  mount.style.cssText = `width:${width};margin:0 auto;box-sizing:border-box;border:3px solid #fafaf9;box-shadow:0 1px 4px rgba(0,0,0,0.38)`;
  const caption = el('p.shot-settings');
  caption.style.cssText = `font:600 0.78rem/1.35 var(--font);letter-spacing:0;color:${LOOK.color.ink};margin:7px 2px 0;font-variant-numeric:tabular-nums;min-height:1.35em`;
  const top = el('div', {}, mount, caption);
  top.style.cssText = `padding:10px 10px ${o.strip ? 0 : 8}px`;
  const strip = svg('g');
  const node = el('figure.photo.shot-figure', {}, top);
  node.style.cssText = `margin:0;background:linear-gradient(${LOOK.paper[0]},${LOOK.paper[1]})`;
  let stripSvg: SVGSVGElement | null = null;
  if (o.strip) {
    const art = sheet(400, o.strip, 'transparent', 'transparent', LOOK.grain);
    art.svg.append(strip);
    stripSvg = art.svg;
    node.append(art.node);
  }
  if (o.credit) {
    const credit = el('figcaption', {}, o.credit);
    credit.style.cssText = 'padding:0 12px 8px;background:transparent';
    node.append(credit);
  }
  return { node, caption, strip, stripSvg };
}

