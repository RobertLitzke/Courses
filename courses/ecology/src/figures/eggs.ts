// Branch H1, Eggs that broke: a poison that lasts, multiplying at each step
// up a food chain, beside what Woodwell's team measured on Long Island.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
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

/**
 * What the reader should be able to work out: a poison the body keeps is
 * multiplied by the food eaten at every step, so three equal steps on this
 * scale take it past what an eggshell can stand. Rows run from the water up
 * to the bird; the steps the guess asks about are blank until it is made.
 */
export const magnifyFigure = figure(['breaks'], (_ctx, t) => {
  const f = LOOK.frame(W, 282, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  let kept = 0.9;
  let eaten = 10;
  const x0 = 134;
  const w = 236;
  const foot = 222;
  const X = (v: number) => x0 + ((Math.log10(Math.max(v, 10 ** MIN)) - MIN) / (MAX - MIN)) * w;
  const paint = () => {
    const ppm = chainPpm(kept, eaten);
    redraw(g,
      block(x0, 26, w, foot - 26, '#ffffff', { opacity: 0.4 }),
      block(X(THIN), 26, x0 + w - X(THIN), foot - 26, COL.heat, { opacity: 0.12 }),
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
        const inside = X(v) - x0 > 60;
        return [
          ...(body ? [shape(body[0], 14, y + 14 + (body[0] === 'bird' ? 7 : 0), body[1], body[2])] : [spot(14, y + 14, 5, COL.water)]),
          ink(30, y + 18, STEPS[i]),
          ...(shown ? [
            block(x0, y + 4, Math.max(1.5, X(v) - x0), 21, color, { rx: 2, opacity: 0.88 }),
            spot(X(WOODWELL[i]), y + 14.5, 4.4, COL.data, { stroke: '#ffffff', 'stroke-width': 1.4 }),
            ink(inside ? x0 + 7 : X(WOODWELL[i]) + 9, y + 19, v < 0.001 ? '.00005' : sig(v), inside ? { color: LOOK.color.cream } : {}),
          ] : [ink(x0 + 8, y + 19, '?')]),
        ];
      }),
      ...key(8, 274, [{ text: 'measured, 1967', color: COL.data, as: 'dot' }, { text: 'model', color: COL.sea, as: 'patch' }]),
    );
    if (!open()) return;
    const bird = ppm[ppm.length - 1];
    f.readout.textContent = `Each step up multiplies the poison by ${sig(kept * eaten)}. The bird carries ${sig(bird)} ppm, ${sig(bird / ppm[0], 2)} times the water. ${bird > THIN ? 'Enough to thin its eggshells.' : 'Below where shells start to thin: a poison the body breaks down or sheds doesn’t pile up.'}`;
    if (bird < THIN) t.done();
  };
  const ks = slider('Share of the poison the body keeps', 0, 1, 0.05, kept, (v) => `${Math.round(v * 100)}%`, (v) => { kept = v; paint(); }, 'heat');
  const es = slider('Food eaten to build each kilo of body', 3, 20, 1, eaten, (v) => `${v} kg`, (v) => { eaten = v; paint(); }, 'prey');
  f.controls.append(ks.node, es.node);
  const open = guessFirst(t, f, {
    ask: 'The water holds 0.00005 ppm of DDT and the plankton 0.04 ppm. At each step after that, an animal eats about ten kilos of food for each kilo it grows and keeps most of the poison. What does a fish-eating bird three steps above the plankton carry?',
    options: ['About 0.04 ppm, like the plankton', 'About 0.4 ppm', 'About 30 ppm'],
    answer: 2,
    sliders: [ks, es],
    after: () => paint(),
  });
  paint();
  return f.node;
});
