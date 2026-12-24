// Branch T2, The year the sea stars melted: what the shore and the seafloor
// do when the ochre star and the sunflower star are lost, and when the sea
// warms as well.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { apart, block, chart, deep } from './chart';
import { COL, figure, guessFirst, toggles } from './kit';
import { LOOK } from './look';
import { row } from './shapes';

const W = 400;

export interface Stars {
  ochre: boolean;
  sunflower: boolean;
  /** The warm years of 2014 to 2016, when kelp grew poorly. */
  warm: boolean;
}

export const START = 2010;
export const END = 2022;
/** Stars that die, die in this year. */
export const WASTING = 2013;

/**
 * Month by month from 2010: mussel cover on a shore patch (%), urchins on the
 * seafloor (per square metre) and kelp canopy (% of its old extent). Ochre
 * stars eat mussels; sunflower stars eat urchins; urchins eat kelp. A model.
 */
export function coast(o: Stars): { mussels: number[]; urchins: number[]; kelp: number[] } {
  let mussels = 68;
  let urchins = 2;
  let kelp = 100;
  const out = { mussels: [mussels], urchins: [urchins], kelp: [kelp] };
  const dt = 1 / 12;
  for (let m = 1; m <= (END - START) * 12; m++) {
    const year = START + m / 12;
    const ochre = o.ochre || year < WASTING;
    const sunflower = o.sunflower || year < WASTING;
    const warm = o.warm && year >= 2014 && year < 2017;
    mussels += dt * (0.25 * mussels * (1 - mussels / 100) - (ochre ? 0.2 * mussels * 0.4 : 0));
    urchins += dt * (0.6 * urchins * (1 - urchins / 60) - (sunflower ? 0.45 * urchins : 0) + 0.3);
    kelp += dt * ((warm ? 0.3 : 1.2) * kelp * (1 - kelp / 100) - 0.025 * urchins * kelp);
    kelp = Math.max(0.5, kelp);
    out.mussels.push(mussels);
    out.urchins.push(urchins);
    out.kelp.push(kelp);
  }
  return out;
}

/**
 * What the reader should be able to work out: the sunflower star was holding
 * the kelp up by eating what eats it, while the ochre star's loss is felt on
 * the shore instead. The dashes keep the kelp of a coast that lost nothing.
 */
export const meltedFigure = figure(['kelp'], (_ctx, t) => {
  const f = LOOK.frame(W, 276, 5);
  const g = svg('g');
  f.svg.append(g);
  const o: Stars = { ochre: true, sunflower: true, warm: false };
  const kept = coast(o);
  const URCHIN = '#a8448f';
  const paint = () => {
    const { ink, soft } = LOOK;
    const run = coast(o);
    const a = chart({ x: 34, y: 30, w: 276, h: 168, across: { from: START, to: END, marks: [2010, 2013, 2016, 2019, 2022].map((y): [number, string] => [y, String(y)]) }, up: { from: 0, to: 100, marks: [0, 50, 100], name: 'Kelp and mussels, %; urchins per square meter' } });
    const at = (arr: number[]) => arr.map((v, i) => [START + i / 12, v] as const);
    const end = run.kelp.length - 1;
    const wasted = !o.ochre || !o.sunflower;
    const ends = apart([run.kelp[end], run.urchins[end], run.mussels[end]].map((v) => a.Y(v) + 4));
    const urchins = run.urchins[end];
    redraw(g,
      ...a.ground,
      ...(o.warm ? [block(a.X(2014), 30, a.X(2017) - a.X(2014), 168, COL.heat, { opacity: 0.13 }), soft(a.X(2015.5), 130, 'warm sea', { anchor: 'middle', color: deep(COL.heat) })] : []),
      ...(wasted || o.warm ? [a.curve(at(kept.kelp), COL.plant, 1.2, '3 3')] : [ink(a.X(2016), a.Y(38), 'if no stars had died', { anchor: 'middle', edge: LOOK.paper[0] })]),
      ...a.ridge(at(run.kelp), COL.plant, { fill: 0.42 }),
      a.curve(at(run.urchins), URCHIN),
      a.curve(at(run.mussels), COL.rival, 2, '6 3'),
      ...(wasted ? [a.moment(WASTING, LOOK.color.ink), soft(a.X(WASTING) - 5, 130, 'stars die', { anchor: 'end' })] : []),
      ...(['kelp', 'urchins', 'mussels'] as const).map((w, i) => ink(316, ends[i], w, { color: deep([COL.plant, URCHIN, COL.rival][i]) })),
      // A square meter of the seafloor at the end, urchin by urchin.
      soft(8, 246, `One square meter in ${END}`),
      soft(8, 262, `${Math.round(urchins)} urchin${Math.round(urchins) === 1 ? '' : 's'}`),
      ...Array.from({ length: 3 }, (_, k) => row('urchin', 170, 236 + k * 13, Math.max(0, Math.min(20, Math.round(urchins) - k * 20)), 1, 11.5, 11, URCHIN)).flat(),
    );
    if (!open()) return;
    const n = run.kelp.length - 1;
    const kelp = run.kelp[n];
    f.readout.textContent = `By ${END}: kelp at ${Math.round(kelp)}% of its old canopy, ${Math.round(run.urchins[n])} urchins per square meter, mussels over ${Math.round(run.mussels[n])}% of the shore patch. ${!o.sunflower ? 'With no sunflower stars, urchins multiply and graze the kelp away.' : o.warm ? 'The warm years thin the kelp, but the urchins are kept in check and it grows back.' : 'The sunflower stars keep the urchins few.'}${!o.ochre ? ' Without ochre stars, mussels spread over the shore.' : ''}`;
    if (!o.sunflower && kelp < 20) t.done();
  };
  const sw = toggles(['Ochre stars survive', 'Sunflower stars survive', 'Warm years 2014 to 2016'], [true, true, false], (on) => { o.ochre = on[0]; o.sunflower = on[1]; o.warm = on[2]; paint(); });
  f.controls.append(sw.node);
  const open = guessFirst(t, f, {
    ask: 'From 2013, sunflower stars, fast hunters of sea urchins, died from Mexico to Alaska. What happened to the kelp forests where they had hunted?',
    options: ['The kelp grew thicker', 'Little changed', 'Urchins multiplied and ate the kelp'],
    answer: 2,
    sliders: [],
    buttons: sw.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});
