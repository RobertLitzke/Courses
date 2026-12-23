// Branch N3, Farmers in the forest: a leafcutter ants' fungus garden, fed
// with leaves, attacked by a weed fungus, defended by bacteria on the ants.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { block, chart, deep, spot } from './chart';
import { COL, figure, slider, toggles } from './kit';
import { LOOK } from './look';
import { shape } from './shapes';

const W = 400;

export interface Garden {
  /** Leaves brought in, relative to what keeps a garden steady. */
  leaves: number;
  /** How often weed-fungus spores land in the garden. */
  spores: number;
  /** The ants carry the bacteria whose chemicals kill the weed. */
  bacteria: boolean;
}

export const DAYS = 120;

/**
 * The garden (share of the chamber the crop fungus fills) and the weed fungus
 * (share it has taken), day by day. The crop grows on the leaves; the weed
 * grows by feeding on the crop; the ants weed some out every day, and the
 * bacteria kill much more. A model.
 */
export function garden(o: Garden): { crop: number[]; weed: number[] } {
  let crop = 0.6;
  let weed = 0;
  const cropOut = [crop];
  const weedOut = [weed];
  const killed = o.bacteria ? 0.5 : 0.03;
  for (let d = 1; d <= DAYS; d++) {
    const grow = 0.12 * o.leaves * crop * (1 - crop - weed);
    const eaten = 0.6 * weed * crop;
    crop = Math.max(0, crop + grow - eaten - 0.02 * crop);
    weed = Math.max(0, Math.min(1, weed + eaten + 0.003 * o.spores * crop - killed * weed));
    cropOut.push(crop);
    weedOut.push(weed);
  }
  return { crop: cropOut, weed: weedOut };
}

const CELLS = 130;

/**
 * What the reader should be able to work out: the ants' own weeding cannot
 * hold the weed fungus; the bacteria on them do. The chart runs the four
 * months and the chamber beside it shows what is left on the last day.
 */
export const gardenFigure = figure(['fails'], (_ctx, t) => {
  const f = LOOK.frame(W, 248, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  const o: Garden = { leaves: 1, spores: 1, bacteria: true };
  const CROP = '#9db05c';
  const a = chart({ x: 36, y: 34, w: 206, h: 150, across: { from: 0, to: DAYS, marks: [0, 30, 60, 90, 120], name: 'days' }, up: { from: 0, to: 100, marks: [0, 50, 100], name: 'Share of the garden, %' } });
  const paint = () => {
    const run = garden(o);
    const line = (v: number[]) => v.map((x, i) => [i, x * 100] as const);
    const [crops, weeds] = [Math.round(run.crop[DAYS] * CELLS), Math.round(run.weed[DAYS] * CELLS)];
    const [cx, cy] = [326, 116];
    redraw(g,
      ...a.ground,
      ...a.ridge(line(run.crop), CROP, { fill: 0.55 }),
      ...a.ridge(line(run.weed), COL.bad, { fill: 0.4 }),
      ink(cx, 26, `The garden, day ${DAYS}`, { anchor: 'middle' }),
      svg('ellipse', { cx, cy, rx: 67, ry: 72, fill: '#5d4a36' }),
      svg('ellipse', { cx, cy, rx: 61, ry: 66, fill: '#33291f' }),
      // Each spot is an equal share of the chamber.
      ...Array.from({ length: CELLS }, (_, i) => {
        const k = (i * 37) % CELLS;
        const [d, w] = [Math.sqrt((k + 0.5) / CELLS) * 0.94, k * 2.39996];
        const at = [cx + Math.cos(w) * d * 57, cy + Math.sin(w) * d * 62] as const;
        return i < crops ? spot(...at, 5, i % 3 ? '#c3d190' : '#d8e0ae') : i < crops + weeds ? spot(...at, 5, COL.bad) : null;
      }),
      ...[[272, 172, -40], [381, 168, 215], [326, 196, 0]].map(([x, y, turn]) => shape('ant', x, y, 21, o.bacteria ? '#a5673a' : '#4a3a2c', { turn })),
      ...(o.bacteria ? [[272, 172], [381, 168], [326, 196]].map(([x, y]) => spot(x + 3, y, 2.6, '#f6f2df')) : []),
      soft(cx, 220, o.bacteria ? 'ants with their bacteria' : 'ants without bacteria', { anchor: 'middle' }),
      block(8, 230, 13, 11, CROP, { rx: 2 }), soft(26, 240, 'the ants’ fungus', { color: deep(CROP) }),
      block(140, 230, 13, 11, COL.bad, { rx: 2 }), soft(158, 240, 'weed fungus', { color: deep(COL.bad) }),
    );
    const crop = run.crop[DAYS];
    const weed = run.weed[DAYS];
    const failed = crop < 0.1;
    f.readout.textContent = failed
      ? `The garden has failed: the weed fungus ate the ants' fungus, peaking at ${Math.round(Math.max(...run.weed) * 100)}% of the chamber, and the colony's food is gone.${o.bacteria ? '' : ' Without the bacteria, the ants can’t weed fast enough.'}`
      : `After ${DAYS} days the ants' fungus fills ${Math.round(crop * 100)}% of the chamber${weed > 0.02 ? ` and the weed ${Math.round(weed * 100)}%` : ', with the weed kept out'}.${o.leaves < 0.5 ? ' With few leaves the garden shrinks.' : ''}`;
    if (!o.bacteria && failed) t.done();
  };
  const ls = slider('Leaves brought in', 0.2, 2, 0.1, o.leaves, (v) => `${v.toFixed(1)}×`, (v) => { o.leaves = v; paint(); }, 'plant');
  const ss = slider('Weed spores landing', 0, 5, 0.5, o.spores, (v) => `${v.toFixed(1)}×`, (v) => { o.spores = v; paint(); }, 'bad');
  const sw = toggles(['Bacteria on the ants'], [true], (on) => { o.bacteria = on[0]; paint(); });
  f.controls.append(ls.node, ss.node, sw.node);
  paint();
  return f.node;
});
