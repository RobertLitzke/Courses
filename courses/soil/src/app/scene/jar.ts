// A jar of soil shaken up in water, `t` seconds after it was set down: layers
// of sand, silt and clay on the bottom as each size settles, and the water as
// cloudy as what is still hanging in it. The jar figure and the drawn stand-in
// for a jar-test photo both draw it.

import { svg } from 'didactics/dom';
import { settled, type Mix } from '../../core/soil';
import { makeRng } from 'didactics/rng';
import { COL, tint } from '../figures/kit';
import { grain, pathOf } from '../figures/look';
import { glass } from '../figures/texture';

export interface JarBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** How tall the soil stands once it has all settled, as a share of the jar. */
export const SOIL_SHARE = 0.36;

/** The tops of the three layers (sand at the bottom), in drawing units, `t` seconds after shaking. */
export function layerTops(box: JarBox, mix: Mix, t: number): { sand: number; silt: number; clay: number } {
  const full = box.h * SOIL_SHARE;
  const floor = box.y + box.h - 6;
  const sand = floor - (full * mix.sand * settled('sand', t)) / 100;
  const silt = sand - (full * mix.silt * settled('silt', t)) / 100;
  const clay = silt - (full * mix.clay * settled('clay', t)) / 100;
  return { sand, silt, clay };
}

export function drawJar(box: JarBox, mix: Mix, t: number): SVGElement {
  const { x, y, w, h } = box;
  const floor = y + h - 6;
  const tops = layerTops(box, mix, t);
  // What is still in the water: silt is yellow-grey, clay reddish; together a muddy brown.
  const hanging = (mix.sand * (1 - settled('sand', t)) + mix.silt * (1 - settled('silt', t)) + mix.clay * (1 - settled('clay', t))) / 100;
  const clayShare = mix.clay * (1 - settled('clay', t));
  const siltShare = mix.silt * (1 - settled('silt', t));
  const murk = clayShare > siltShare ? COL.clay : COL.mineral;
  const water = y + 16;
  // Straight tops: a layer in a jar settles level.
  const rng = makeRng(7);
  const specks = (y0: number, y1: number, n: number, r: number) => Array.from({ length: n }, () => pathOf(grain(x + 7 + rng() * (w - 14), y0 + 2 + rng() * Math.max(0, y1 - y0 - 4), r * (0.6 + rng() * 0.7), rng))).join('');
  const wide = { x: x + 3, width: w - 6 };
  const g = svg('g', {},
    svg('rect', { ...wide, y: water, height: floor + 3 - water, fill: COL.waterPale }),
    svg('rect', { ...wide, y: water, height: Math.max(0, tops.clay - water), fill: tint(murk, Math.min(0.85, 0.12 + hanging * 1.6)) }),
    svg('rect', { ...wide, y: tops.sand, height: floor + 3 - tops.sand, fill: COL.sand }),
    svg('rect', { ...wide, y: tops.silt, height: tops.sand - tops.silt, fill: COL.silt }),
    svg('rect', { ...wide, y: tops.clay, height: tops.silt - tops.clay, fill: COL.clay }),
  );
  if (floor - tops.sand > 6) g.append(svg('path', { d: specks(tops.sand, floor, 34, 2.4), fill: '#e8c273' }));
  if (tops.sand - tops.silt > 6) g.append(svg('path', { d: specks(tops.silt, tops.sand, 46, 0.9), fill: '#a5ae7e' }));
  // A few bits of leaf floating at the top.
  for (const [dx, dw] of [[0.2, 8], [0.55, 6], [0.75, 9]]) g.append(svg('rect', { x: x + w * dx, y: water - 1, width: dw, height: 2.4, rx: 1, fill: COL.organic }));
  g.append(...glass(x, y, w, h));
  return g;
}
