// Branch S2, Cheatgrass and fire: a century of sagebrush steppe, with and
// without an annual grass that fills the gaps between shrubs with fuel.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { chart, deep, rule } from './chart';
import { flame } from './fires';
import { COL, figure, guessFirst, toggles } from './kit';
import { LOOK } from './look';
import { shape } from './shapes';

const W = 400;
export const YEARS = 100;
/** The year cheatgrass arrives, if it does. */
export const ARRIVES = 10;

/**
 * Sagebrush and cheatgrass cover (0 to 1) year by year, and the years that
 * burned. Lightning may light a fire in any dry summer; it spreads only if
 * there is enough fine fuel between the shrubs, which cheatgrass provides.
 * Fire kills sagebrush, which comes back from seed over decades; cheatgrass
 * comes back the next spring and takes the burned ground. Seeded. A model.
 */
export function steppe(cheat: boolean): { sage: number[]; cheat: number[]; fires: number[] } {
  const rng = makeRng(1893);
  let sage = 0.35;
  let grass = 0;
  const out = { sage: [sage], cheat: [grass], fires: [] as number[] };
  for (let y = 1; y <= YEARS; y++) {
    if (cheat && y === ARRIVES) grass = 0.02;
    const spreads = 0.02 + 0.3 * grass;
    if (rng() < spreads) {
      out.fires.push(y);
      sage = 0.02;
      if (grass > 0) grass = Math.max(grass, 0.5);
    } else {
      sage = Math.min(0.45, sage + 0.06 * sage * (1 - sage / 0.45) * (1 - grass) + 0.004);
      grass = Math.min(0.9, grass + 0.35 * grass * (1 - grass - 0.8 * sage));
    }
    out.sage.push(sage);
    out.cheat.push(grass);
  }
  return out;
}

const SAGE = '#74836a';
const CHEAT = '#cf9a35';

/**
 * What the reader should be able to work out: the grass carries fire, fire
 * clears the sagebrush, and the cleared ground goes to the grass. The strip
 * is one patch of ground at four-year steps over the same line of years as
 * the chart, so a run of fires and a loss of sagebrush are seen together.
 */
export const cheatFigure = figure(['loop'], (_ctx, t) => {
  const f = LOOK.frame(W, 284, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  let cheat = false;
  const a = chart({ x: 36, y: 126, w: 350, h: 116, across: { from: 0, to: YEARS, marks: [0, 25, 50, 75, 100], name: 'years' }, up: { from: 0, to: 100, marks: [0, 50, 100], name: 'Cover of the ground, %' } });
  const FLOOR = 88;
  const paint = () => {
    const run = steppe(cheat);
    const line = (v: number[]) => v.map((x, i) => [i, x * 100] as const);
    const steps = Array.from({ length: 25 }, (_, i) => i * 4 + 2);
    redraw(g,
      ink(8, 18, `${run.fires.length} fires in a century`),
      soft(392, 18, 'one patch, every four years', { anchor: 'end' }),
      ...run.fires.map((y) => flame(a.X(y), FLOOR + 1, 34, COL.heat)),
      ...steps.flatMap((y) => [
        ...(run.cheat[y] > 0.04 ? [shape('grass', a.X(y) - 5, FLOOR, 8 + 11 * run.cheat[y], CHEAT), shape('grass', a.X(y) + 5, FLOOR, 7 + 10 * run.cheat[y], CHEAT, { flip: true })] : []),
        shape('bush', a.X(y), FLOOR, 5 + 42 * run.sage[y], SAGE),
      ]),
      rule(28, FLOOR, 392, FLOOR, COL.soil, 2.4),
      ...a.ground,
      ...run.fires.map((y) => a.moment(y, COL.heat, '2 3')),
      ...a.ridge(line(run.sage), SAGE, { fill: 0.6 }),
      ...(cheat ? [...a.ridge(line(run.cheat), CHEAT, { fill: 0.35 })] : []),
      shape('bush', 16, 276, 15, SAGE), soft(28, 276, 'sagebrush', { color: deep(SAGE) }),
      shape('grass', 116, 276, 16, CHEAT), soft(128, 276, 'cheatgrass', { color: deep(CHEAT) }),
      flame(214, 277, 17, COL.heat), soft(226, 276, 'fire'),
    );
    if (!open()) return;
    const n = run.fires.length;
    const after = run.fires.filter((y) => y >= ARRIVES);
    f.readout.textContent = cheat
      ? `${n} fires in a century, ${after.length} of them after cheatgrass arrived in year ${ARRIVES}: about one every ${Math.max(1, Math.round((YEARS - ARRIVES) / Math.max(1, after.length)))} years. Each fire clears sagebrush and hands the ground to the grass that fuels the next one.`
      : `${n} fire${n === 1 ? '' : 's'} in a century. Bare ground between the shrubs stops most fires spreading, and sagebrush has decades to grow back.`;
    if (cheat && after.length >= 5) t.done();
  };
  const sw = toggles(['Cheatgrass arrives in year 10'], [false], (on) => { cheat = on[0]; paint(); });
  f.controls.append(sw.node);
  const open = guessFirst(t, f, {
    ask: 'Cheatgrass fills the bare gaps between sagebrush with a grass that dries out by early summer. How does that change how often fire comes?',
    options: ['Fires come far more often', 'Little change', 'Fires come less often'],
    answer: 0,
    sliders: [],
    buttons: sw.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});
