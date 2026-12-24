// Branch H1, Eggs that broke: a poison that lasts, multiplying at each step
// up a food chain, beside what Woodwell's team measured on Long Island.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { block, deep, key, rule, spot } from './chart';
import { big, COL, figure, guessFirst, sig, slider } from './kit';
import { LOOK } from './look';
import { shape, type ShapeName } from './shapes';

const W = 400;

export const STEPS = ['Water', 'Plankton', 'Small fish', 'Fish-eating fish', 'Fish-eating bird'];
/** DDT and its breakdown products in a Long Island salt marsh, ppm (Woodwell, Wurster and Isaacson, 1967): water, plankton, silversides, needlefish, osprey. */
export const WOODWELL = [0.00005, 0.04, 0.23, 2.07, 13.8];
/** Roughly the level in a bird of prey at which its eggshells start to thin, ppm. */
export const THIN = 3;

/**
 * Poison at each step: water, then plankton (which soak it up from the water),
 * then three steps where each kilo of body is built from `eaten` kilos of food
 * and a share `kept` of the poison in that food stays in the body. A model.
 */
export function chainPpm(kept: number, eaten: number): number[] {
  const out = [WOODWELL[0], WOODWELL[1]];
  for (let i = 2; i < STEPS.length; i++) out.push(out[i - 1] * kept * eaten);
  return out;
}

const MIN = -5;
const MAX = 4;
const BODY: readonly (readonly [ShapeName, number, string] | null)[] = [null, ['flea', 13, COL.plant], ['fish', 15, COL.sea], ['fish', 24, COL.sea], ['bird', 25, COL.predator]];

const BOX = 30;
/** The poison in a kilo as dots, one for what a kilo of plankton holds, spread evenly over the box. */
const dots = (x: number, y: number, n: number) => {
  const count = Math.min(900, Math.round(n));
  const d = Array.from({ length: count }, (_, i) => `M${(x + 2 + ((0.5 + i * 0.7549) % 1) * (BOX - 4)).toFixed(1)} ${(y + 2 + ((0.5 + i * 0.5698) % 1) * (BOX - 4)).toFixed(1)}h0`).join('');
  return svg('path', { d, stroke: deep(COL.heat), 'stroke-width': n > 300 ? 1.05 : n > 30 ? 2 : 3, 'stroke-linecap': 'round', fill: 'none' });
};

/**
 * What the reader should feel: a poison the body keeps gathers toward the top
 * of the chain, because each animal is built out of many times its weight in
 * food and keeps the poison from all of it. The guess asks where in the chain
 * it ends up; then the dots gather, kilo for kilo, row by row, beside the bars
 * and what was measured. Rows run from the water up to the bird; those above
 * the plankton are blank until the guess is in.
 */
export const magnifyFigure = figure(['breaks'], (_ctx, t) => {
  const f = LOOK.frame(W, 282, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  let kept = 0.9;
  let eaten = 10;
  /** How far up the chain the dots have gathered, 0 to 1. */
  let risen = 0;
  const x0 = 178;
  const w = 196;
  const foot = 222;
  const X = (v: number) => x0 + ((Math.log10(Math.max(v, 10 ** MIN)) - MIN) / (MAX - MIN)) * w;
  const paint = () => {
    const ppm = chainPpm(kept, eaten);
    redraw(g,
      block(x0, 26, w, foot - 26, '#ffffff', { opacity: 0.4 }),
      block(X(THIN), 26, x0 + w - X(THIN), foot - 26, COL.heat, { opacity: 0.12 }),
      soft(BOX / 2 + 140, 18, 'in a kilo', { anchor: 'middle' }),
      soft(x0 + w, 18, 'eggshells thin, roughly', { anchor: 'end', color: deep(COL.heat) }),
      ...[-4, -2, 0, 2, 4].flatMap((p) => [rule(X(10 ** p), 26, X(10 ** p), foot + 4, LOOK.color.ink, 0.8), soft(X(10 ** p), foot + 18, p < 0 ? String(10 ** p).replace(/^0/, '') : big(10 ** p), { anchor: 'middle' })]).map((e) => { if (e.tagName === 'line') e.setAttribute('opacity', '0.25'); return e; }),
      rule(x0, foot, x0 + w, foot, LOOK.color.ink, 1.3),
      soft(x0 + w, foot + 34, 'parts per million of DDT', { anchor: 'end' }),
      // From the bird at the top down to the water it all came from.
      ...ppm.flatMap((v, i) => {
        const y = 182 - i * 37;
        const body = BODY[i];
        const color = i === 0 ? COL.water : body![2];
        const shown = i < 2 || open();
        const part = i < 2 ? 1 : Math.min(1, Math.max(0, risen * 3 - (i - 2)));
        const inside = X(v) - x0 > 60;
        return [
          ...(body ? [shape(body[0], 14, y + 14 + (body[0] === 'bird' ? 7 : 0), body[1], body[2])] : [spot(14, y + 14, 5, COL.water)]),
          ink(30, y + 18, STEPS[i]),
          block(140, y, BOX, BOX, '#ffffff', { rx: 3, opacity: 0.75, stroke: LOOK.color.soft, 'stroke-width': 0.8 }),
          shown ? dots(140, y, (v / ppm[1]) * part) : ink(140 + BOX / 2, y + 20, '?', { anchor: 'middle' }),
          ...(shown ? [
            block(x0, y + 4, Math.max(1.5, (X(v) - x0) * part), 21, color, { rx: 2, opacity: 0.88 }),
            spot(X(WOODWELL[i]), y + 14.5, 4.4, COL.data, { stroke: '#ffffff', 'stroke-width': 1.4 }),
            ink(inside ? x0 + 7 : X(v) + 9, y + 19, i === 0 ? '.00005' : v > 0 && v < 0.001 ? 'under .001' : sig(v), inside ? { color: LOOK.color.cream } : {}),
          ] : []),
        ];
      }),
      ...key(8, 274, [{ text: 'measured, 1967', color: COL.data, as: 'dot' }, { text: 'model', color: COL.sea, as: 'patch' }]),
    );
    if (!open()) return;
    const bird = ppm[ppm.length - 1];
    f.readout.textContent = `${bird > ppm[1] * 1.5 ? `A kilo of bird holds as much poison as ${sig(bird / ppm[1], 2)} kilos of plankton. ` : 'The bird holds no more than the plankton. '}Each step up multiplies it by ${sig(kept * eaten)}. ${bird > THIN ? 'Enough to thin its eggshells.' : 'Too little to thin eggshells: what a body can shed doesn’t pile up.'}`;
    if (bird < THIN) t.done();
  };
  const ks = slider('Share of the poison the body keeps', 0, 1, 0.05, kept, (v) => `${Math.round(v * 100)}%`, (v) => { kept = v; paint(); }, 'heat');
  const es = slider('Food eaten to build each kilo of body', 3, 20, 1, eaten, (v) => `${v} kg`, (v) => { eaten = v; paint(); }, 'prey');
  f.controls.append(ks.node, es.node);
  const gather = glide((k) => { risen = k; paint(); }, 1.6);
  const open = guessFirst(t, f, {
    ask: 'Each animal here eats about ten kilos of food for every kilo it grows, and most of the poison in its food stays in its fat. Take a kilo of each. Which holds the most?',
    options: ['The plankton, which soak it straight out of the water', 'All of them about the same: it is one poison, passed along', 'The bird, which eats nothing but fish'],
    answer: 2,
    version: 2,
    why: [
      'The plankton only start it off. What eats them keeps the poison of ten kilos of plankton in each kilo it grows.',
      'It is the same poison, but the body it passes into is a tenth the size of the food it came in.',
      'Every kilo of bird was built from ten kilos of fish, each built from ten of smaller fish, and most of the poison in all of them stayed.',
    ],
    sliders: [ks, es],
    after: () => gather(),
  });
  paint();
  return f.node;
});
