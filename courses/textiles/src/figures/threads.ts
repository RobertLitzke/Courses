// Branch M4: what a thread count counts. Thread count is the number of warp
// threads plus weft threads in a square inch of cloth. How many fit depends
// on how fine the yarn is: here threads lie at 1.15 times their own diameter
// apart, a close plain weave. Counting each ply of a plied yarn as a thread
// multiplies the number without changing the cloth.
// An everyday figure: the reader should be able to work out that past about
// 550 the yarn can hardly get finer, so a bigger number comes from the way of
// counting while the cloth stays as it was.
// Goal 'ply': a count of 800 or more reached by counting plies.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { weaveTile } from './cloth-art';
import { COL, figure, pills, slider } from './kit';
import { linen, LOOK, stitch, strand } from './look';

export const PACK = 1.15;
export const PLIES = 3;
/** Honest thread count (warp plus weft per square inch) for yarn of this diameter in mm. */
export const threadCount = (d: number) => 2 * Math.round(25.4 / (PACK * d));

const [W, H] = [400, 262];
/** The magnified square: its corner, its side, and the millimeters it stands for. */
const [BX, BY, BOX, MM] = [16, 40, 184, 2.5];

export const threadsFigure = figure(['ply'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  f.svg.append(linen(W, H), LOOK.ink(BX, 26, 'The cloth', { as: 'title' }), LOOK.soft(BX, BY + BOX + 17, `${MM} mm of it, magnified`), LOOK.ink(222, 26, 'Its label', { as: 'title' }), g);
  let d = 0.15;
  let ply = false;

  const paint = () => {
    const per = threadCount(d) / 2;
    const count = threadCount(d) * (ply ? PLIES : 1);
    const px = BOX / MM;
    const cloth = weaveTile({ pitch: PACK * d * px, wide: d * px, warp: '#4d83bd', weft: '#ead9b4', x: BX, y: BY, plies: PLIES });
    const dye = LOOK.deep(ply ? COL.you : COL.cloth);
    const parts: SVGElement[] = [cloth.defs, svg('rect', { x: BX, y: BY, width: BOX, height: BOX, fill: cloth.url }),
      // The label sewn into the hem.
      svg('rect', { x: 222, y: 40, width: 162, height: 74, rx: 3, fill: '#ffffff' }), stitch([[227, 45], [379, 45], [379, 109], [227, 109]], dye, { closed: true, wide: 1.3, opacity: 0.8 }),
      LOOK.ink(303, 79, String(count), { as: 'figure', anchor: 'middle', color: dye }), LOOK.soft(303, 98, 'thread count', { anchor: 'middle' }),
      LOOK.ink(222, 136, `${per} warp + ${per} weft`), LOOK.soft(222, 151, `yarns to the inch${ply ? `, times ${PLIES}` : ''}`),
      LOOK.ink(222, 180, ply ? `One yarn counts as ${PLIES}` : 'One yarn counts as 1', { color: dye })];
    // One yarn, its three plies wound round each other, and how it is counted.
    const wave = (k: number, from: number, to: number) => { let s = ''; for (let x = from; x <= to; x += 2) s += `${s ? 'L' : 'M'}${x},${(205 + 7 * Math.sin((x - 222) / 11 + (k * 2 * Math.PI) / PLIES)).toFixed(1)}`; return s; };
    const near = (k: number, x: number) => Math.cos((x - 222) / 11 + (k * 2 * Math.PI) / PLIES);
    for (const front of [false, true]) for (let k = 0; k < PLIES; k++) {
      let start = -1;
      for (let x = 222; x <= 350; x += 2) {
        const on = near(k, x) > 0 === front && x < 350;
        if (on && start < 0) start = x;
        if (!on && start >= 0) { parts.push(strand(wave(k, start, x), 8.5, ply ? ['#4d83bd', '#7fa6cf', '#35679c'][k] : '#4d83bd')); start = -1; }
      }
    }
    if (ply) [0, 1, 2].forEach((k) => parts.push(LOOK.ink(364, 197 + k * 14, `${k + 1}`, { color: dye })));
    else parts.push(LOOK.ink(364, 210, '1', { color: dye }));
    redraw(g, ...parts);
    f.readout.textContent = ply
      ? `The same cloth. Each yarn is twisted from ${PLIES} finer plies, and now every ply is counted. The number is ${PLIES} times bigger, and the cloth is no denser and no softer.`
      : `Yarn ${d.toFixed(2)} mm across fits ${per} threads to the inch each way. Finer yarn packs more threads in, which is what a high count honestly means.`;
    if (ply && count >= 800) t.done();
  };

  const s = slider('Yarn diameter', { min: 0.08, max: 0.3, step: 0.01, value: d, show: (v) => `${v.toFixed(2)} mm`, onInput: (v) => { d = v; paint(); }, color: 'cloth' });
  const c = pills('Count', { options: ['Count each yarn', `Count each of ${PLIES} plies`], value: 0, color: COL.you, onInput: (i) => { ply = i === 1; paint(); } });
  f.controls.append(s.node, c.node);
  paint();
  return f.node;
});
