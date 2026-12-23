// Lesson 7, Why are there no green stars?: the colors of real stars, from the
// same physics as the glow in glow.ts.

import { sky } from './atlas';
import { big } from './kit';
import { glowColour, SUN_T } from './light';
import { LOOK } from './look';
import { svg } from 'didactics/dom';

const W = 400;

/** Bright stars and their surface temperatures, kelvin. */
export const STAR_COLOURS: { name: string; t: number }[] = [
  { name: 'Antares', t: 3500 },
  { name: 'Betelgeuse', t: 3600 },
  { name: 'Arcturus', t: 4300 },
  { name: 'Sun', t: SUN_T },
  { name: 'Procyon', t: 6500 },
  { name: 'Sirius', t: 9900 },
  { name: 'Rigel', t: 12100 },
  { name: 'Spica', t: 22000 },
];

// What it is for: seeing that the colors run from orange through white to blue
// as stars get hotter, with no green between.
export const starColoursStill = () => {
  const H = 262;
  const s = LOOK.still(W, H, LOOK.dusk);
  s.svg.append(sky(W, H, 8, 22), LOOK.cream(14, 24, 'Coolest', { as: 'title' }), LOOK.cream(386, H - 10, 'hottest', { as: 'title', anchor: 'end' }));
  STAR_COLOURS.forEach((st, i) => {
    const [x, y] = [58 + (i % 4) * 95, i < 4 ? 66 : 176];
    const c = glowColour(st.t);
    s.svg.append(
      ...[38, 32, 27].map((r) => svg('circle', { cx: x, cy: y, r, fill: c, opacity: 0.13 })),
      svg('circle', { cx: x, cy: y, r: 22, fill: c }),
      LOOK.cream(x, y + 44, st.name === 'Sun' ? 'the Sun' : st.name, { anchor: 'middle' }), LOOK.pale(x, y + 59, `${big(st.t)} K`, { anchor: 'middle' }),
    );
  });
  return { node: s.node };
};
