// A photograph in a figure: a canvas the figure redraws as the reader turns
// the dials, with the credit under it. Loading is asynchronous, so the canvas
// appears at once, grey, and fills in when the photo arrives.
//
// Redrawing is throttled to one frame: a slider dragged across its range asks
// for a hundred redraws a second and gets as many as the phone can give.

import { el } from 'didactics/dom';
import type { Photo } from '../../core/photos';
import type { Render } from '../../core/shot';
import { asset } from '../asset';
import { credit } from '../picture';
import { print } from '../figures/print';
import { develop, loadPhoto, type Loaded } from './film';

export interface PhotoView {
  node: HTMLElement;
  /** Draw this shot as soon as the browser will let us. Safe before the photo has loaded. */
  show: (render: Render) => void;
  /** The photo, once it has loaded. */
  ready: Promise<Loaded>;
  /** The caption line under the picture, for the settings. */
  caption: HTMLElement;
  /** The strip of gray card under the print, when it was given a height. */
  strip: SVGElement;
}

/**
 * The picture as the figure's own drawing: `width` by `height` pixels of
 * canvas (the figure's own aspect, not the photo's; the photo is cropped to
 * fill it). `strip` is the height of the strip of card under it (figures/print.ts).
 */
export function photoView(photo: Photo, strip = 0, width = 760): PhotoView {
  const height = Math.round((width * photo.height) / photo.width);
  const canvas = el('canvas.shot', { width, height }) as HTMLCanvasElement;
  const { node, caption, strip: under } = print(canvas, { credit: credit(photo), strip });

  let loaded: Loaded | null = null;
  let pending: Render | null = null;
  let frame = 0;
  const paint = () => {
    frame = 0;
    if (!loaded || !pending) return;
    develop(canvas, loaded, pending);
  };

  const ready = loadPhoto(photo, asset).then((l) => {
    loaded = l;
    paint();
    return l;
  });
  void ready.catch(() => {
    caption.textContent = 'This photo could not be loaded.';
  });

  return {
    node,
    caption,
    strip: under,
    ready,
    show: (render) => {
      pending = render;
      if (!frame) frame = requestAnimationFrame(paint);
    },
  };
}
