// Branch S3, The prairie under the wheat: prairie remnants of different sizes
// against the species-area rule, losing the kinds they can't keep as the
// years since plowing pass.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { chart, key, rule } from './chart';
import { COL, figure, slider } from './kit';
import { LOOK } from './look';

const W = 400;

/** Native plant kinds in a large stretch of unbroken Palouse prairie (an illustration). */
export const KINDS = 200;
/** Area that holds them all, ha. */
const FULL = 10000;

/** Kinds a patch of `ha` held while it was part of the unbroken prairie: a shallow curve, since neighbours kept topping it up. */
export const before = (ha: number) => KINDS * Math.min(1, (ha / FULL) ** 0.15);
/** Kinds it can keep once it is an island in wheat: a steep curve, as for true islands. */
export const after = (ha: number) => KINDS * Math.min(1, (ha / FULL) ** 0.3);
/** Years to lose about two-thirds of what it will lose: longer for bigger patches. */
export const lag = (ha: number) => 10 + 15 * Math.log10(1 + ha);
/** Kinds left `years` after the land around it was plowed. */
export const now = (ha: number, years: number) => after(ha) + (before(ha) - after(ha)) * Math.exp(-years / lag(ha));

/** Kinds of remnant, by size, ha. Illustrative, not measured sites. */
export const REMNANTS: readonly [string, number][] = [
  ['roadside strip', 0.1],
  ['cemetery corner', 1],
  ['rocky knob', 10],
  ['butte top', 100],
  ['preserve', 1000],
];

/**
 * What the reader should be able to work out: a remnant goes on losing kinds
 * long after the plow, and the big ones, slowest to pay, still owe the most.
 * Under each dot, what is still to go is a thick bar and what has gone a thin
 * line above it.
 */
export const palouseFigure = figure(['debt'], (_ctx, t) => {
  const f = LOOK.frame(W, 304, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  let years = 0;
  const a = chart({ x: 34, y: 30, w: 352, h: 170, across: { from: 0.03, to: 4000, log: true, marks: REMNANTS.map(([, ha]) => [ha, ha.toLocaleString('en-US')] as const) }, up: { from: 4, to: 250, log: true, marks: [5, 10, 20, 50, 100, 200], name: 'Native plant kinds' } });
  const curve = (fn: (ha: number) => number) => Array.from({ length: 61 }, (_, i) => 0.03 * (4000 / 0.03) ** (i / 60)).map((ha) => [ha, fn(ha)] as const);
  const paint = () => {
    redraw(g,
      ...a.ground,
      soft(386, 22, 'each step across, 10 times the land', { anchor: 'end' }),
      a.curve(curve(before), LOOK.color.soft, 1.4, '5 3'),
      ...a.ridge(curve(after), COL.model, { fill: 0.28 }),
      ...REMNANTS.flatMap(([name, ha]) => {
        const x = a.X(ha);
        const v = now(ha, years);
        const words = name.split(' ');
        return [
          rule(x, a.Y(before(ha)), x, a.Y(v), LOOK.color.soft, 1.4),
          rule(x, a.Y(v), x, a.Y(after(ha)), COL.heat, 6),
          a.dot(ha, v, COL.plant, 6),
          ink(x + 10, a.Y(v) + 4, String(Math.round(v)), { edge: LOOK.paper[0] }),
          ...words.map((w, i) => ink(x, 236 + i * 14, w, { anchor: 'middle' })),
        ];
      }),
      soft(8, 236, 'ha'),
      ...key(8, 276, [{ text: 'in unbroken prairie', color: LOOK.color.soft, as: 'dash' }, { text: 'can keep as an island', color: COL.model }], { gap: 10 }),
      ...key(8, 295, [{ text: 'kinds now', color: COL.plant, as: 'dot' }, { text: 'still to be lost', color: COL.heat, as: 'patch' }, { text: 'gone', color: LOOK.color.soft }], { gap: 10 }),
    );
    const owed = REMNANTS.reduce((s, [, ha]) => s + now(ha, years) - after(ha), 0);
    f.readout.textContent = years < 1
      ? 'Just plowed: each remnant still holds the kinds it had as part of the prairie. Move the years on.'
      : `${years} years after plowing: the small remnants have lost most of what they will lose; the big ones are still losing. Across the five, about ${Math.round(owed)} more losses are still to come.`;
    if (years >= 100) t.done();
  };
  const ys = slider('Years since the land around was plowed', 0, 150, 5, 0, (v) => String(v), (v) => { years = v; paint(); }, 'soil');
  f.controls.append(ys.node);
  paint();
  return f.node;
});
