// Lesson 12's two stills: internal waves and the slicks over them, and the
// drain at the Ballard Locks. Both are cut open on the dark ground.

import { svg } from 'didactics/dom';
import { arrow } from 'didactics/draw';
import { hachures, INK, LOOK, NIGHT, type Pt } from './look';
import { box, rule, run } from './pieces';

const W = 400;

/** What it is for: see why smooth bands on calm water lie over waves on the boundary far below. */
export const slicksStill = () => {
  const s = LOOK.still(W, 226, LOOK.dusk);
  const { cream, pale } = LOOK;
  const [sea, mid, foot] = [62, 132, 226];
  const wave = (x: number) => mid + 22 * Math.sin(((x - 20) / 180) * 2 * Math.PI);
  const line: Pt[] = [];
  for (let x = 0; x <= W; x += 4) line.push([x, wave(x)]);
  const under = (dy: number) => `M0,${foot}L${line.map(([x, y]) => `${x},${(y + dy).toFixed(1)}`).join('L')}L${W},${foot}Z`;
  // Slicks sit where the surface water converges: just ahead of each trough, for a wave traveling right.
  const slicks = [110, 290];
  const ripples: string[] = [];
  for (let x = 6; x < W - 6; x += 11) if (!slicks.some((c) => Math.abs(x + 4 - c) < 32)) ripples.push(`M${x},${sea}q4,-6.5 8,0`);
  s.svg.append(
    box(0, sea, W, foot - sea, '#5fb7c4'),
    svg('path', { d: under(0), fill: '#1b7480' }), svg('path', { d: under(26), fill: '#125d6a' }), svg('path', { d: under(52), fill: '#0c4956' }),
    run(line, NIGHT.salt, 2.4),
    rule(0, sea, W, sea, INK.cream, 1.4),
    svg('path', { d: ripples.join(''), fill: 'none', stroke: INK.cream, 'stroke-width': 1.4, 'stroke-linecap': 'round' }),
    ...slicks.flatMap((c) => [
      box(c - 30, sea - 3.5, 60, 5, '#ffffff', { rx: 2.5 }),
      cream(c, sea - 12, 'slick', { as: 'title', anchor: 'middle' }),
      arrow(c - 62, sea + 13, c - 24, sea + 13, '#a8391a', 2.4), arrow(c + 62, sea + 13, c + 24, sea + 13, '#a8391a', 2.4),
    ]),
    pale(392, 20, 'ripples everywhere else', { anchor: 'end' }), cream(8, 20, 'surface water squeezed together', { color: NIGHT.flow }),
    cream(8, sea + 38, 'fresher', { color: '#062732' }), cream(8, 214, 'saltier'),
    cream(140, 190, 'internal wave on the boundary', { anchor: 'middle' }),
    arrow(318, 200, 372, 200, INK.cream, 2), pale(312, 204, 'the wave travels', { anchor: 'end' }),
  );
  return { node: s.node };
};

/** What it is for: follow the salt that each opening lets in, along the bottom to a drain and back out to the Sound. */
export const locksStill = () => {
  const s = LOOK.still(W, 252, LOOK.dusk);
  const { cream, pale } = LOOK;
  const [lake, sound, bed, pipeY, foot] = [62, 96, 168, 200, 252];
  const deep = '#0f6470';
  const pipe = `M312,${bed + 14}V${pipeY}H78V${bed}`;
  s.svg.append(
    box(0, sound, 146, bed - sound, '#1f7c84'), box(0, sound + 36, 146, bed - sound - 36, deep),
    box(216, lake, 184, bed - lake, '#5aa6c6'), box(216, lake + 53, 184, bed - lake - 53, '#4792b5'),
    // The lock chamber: fresh water over the salt a boat brings up.
    box(158, lake, 46, bed - lake, '#4792b5'), box(158, lake + 60, 46, bed - lake - 60, deep),
    svg('path', { d: `M204,${bed}V${bed - 26}C236,${bed - 24} 262,${bed - 9} 304,${bed - 6}V${bed}Z`, fill: deep }),
    svg('path', { d: `M204,${bed - 26}C236,${bed - 24} 262,${bed - 9} 304,${bed - 6}`, fill: 'none', stroke: NIGHT.salt, 'stroke-width': 2.2 }),
    box(0, bed, W, foot - bed, '#33545a'),
    hachures(() => bed, 4, 296, { color: INK.pale, every: 8 }), hachures(() => bed, 330, 396, { color: INK.pale, every: 8 }),
    rule(0, bed, W, bed, INK.cream, 1.2),
    // The walls and gates, in the color of works.
    ...[[146, 40], [204, 40]].map(([x, y]) => box(x, y, 12, bed - y, '#d9a3c6', { stroke: INK.cream, 'stroke-width': 0.8 })),
    svg('path', { d: pipe, fill: 'none', stroke: '#d9a3c6', 'stroke-width': 11, 'stroke-linejoin': 'round' }),
    svg('path', { d: pipe, fill: 'none', stroke: deep, 'stroke-width': 7, 'stroke-linejoin': 'round' }),
    box(301, bed - 1, 22, 16, deep, { stroke: '#d9a3c6', 'stroke-width': 2 }),
    arrow(196, pipeY, 150, pipeY, NIGHT.salt, 2.4), arrow(78, bed - 2, 78, bed - 24, NIGHT.salt, 2.4),
    arrow(236, bed - 9, 284, bed - 3, NIGHT.salt, 2),
    rule(0, sound, 146, sound, '#e3f4f2', 1.6), rule(158, lake, 204, lake, '#e3f4f2', 1.6), rule(216, lake, W, lake, '#e3f4f2', 1.6),
    cream(8, sound - 9, 'the Sound', { color: NIGHT.salt }),
    cream(181, 28, 'the large lock', { as: 'title', anchor: 'middle', color: '#eba9d3' }),
    cream(392, lake - 25, 'ship canal,', { anchor: 'end', color: NIGHT.water }), cream(392, lake - 10, 'toward Lake Union', { anchor: 'end', color: NIGHT.water }),
    ...['salt let in with each opening', 'slides along the bottom'].map((t, i) => cream(222, lake + 24 + i * 15, t, { color: '#062732' })),
    cream(330, bed + 27, 'drain'),
    pale(195, pipeY + 27, 'salt water sent back below the locks', { anchor: 'middle' }),
  );
  return { node: s.node };
};
