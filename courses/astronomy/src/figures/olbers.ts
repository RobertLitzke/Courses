// Lesson 22, Why is the night sky dark?: a sky that fills with stars the
// further back you can see, the course's last marquee.
//
// What it is for: working out that a dark night means a universe with a
// beginning. See out for ever and every line of sight ends on a star; see out
// only as far as light has had time to come and almost none do.
//
// A playground: one slider, how far back you can see. The distances run by
// steps of ten along the foot, with our universe's marked. Up to about 10²¹
// light years the stars are only shown as points, far too many and too big;
// past that, the share of the sky covered in star surface is the true one.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { fade, land, ramp, wander } from '../../../../models/diagram-art/src/paint';
import { stage, type Ctx } from '../../../../models/diagram-art/src/stage';
import { figure, frame, sig, slider } from './kit';
import { glowColour } from './light';
import { edge, GOLD, INKS, LOOK, night } from './look';

/**
 * How far, light years, a line of sight goes on average before it hits a star's
 * surface, in a universe filled with stars as ours is: about a hundred thousand
 * trillion trillion light years (10²³).
 */
export const FOREST = 1e23;
/** The share of the sky covered by stars, seeing out to `ly` light years. */
export const covered = (ly: number) => 1 - Math.exp(-ly / FOREST);

/** A big number as steps of ten: 3 × 10²². */
const ten = (n: number, p: number) => { const m = Math.floor(n / 10 ** p + 1e-6); return `${m > 1 ? `${m} × ` : ''}10${[...String(p)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('')}`; };
const sayLy = (ly: number) => {
  const p = Math.floor(Math.log10(ly) + 1e-9);
  if (p < 6) return `${Number(ly.toPrecision(1)).toLocaleString('en-US')} light years`;
  if (p < 9) return `${sig(ly / 1e6, 2)} million light years`;
  if (p < 12) return `${sig(ly / 1e9, 2)} billion light years`;
  return `${ten(ly, p)} light years`;
};

const [W, H, FOOT] = [400, 330, 262];
/** Our universe: as far as light has had time to come. */
const OURS = Math.log10(13.8e9);
const [L0, L1] = [3, 25];
/** One disc of star surface as painted, units, and how many it takes to cover the sky all but a hundredth. */
const DISC = 5;
const FULL = Math.ceil((4.6 * W * FOOT) / (Math.PI * DISC * DISC));

export const olbersFigure = figure(['dark'], (_ctx, t) => {
  let logLy = L0;
  const visited = { endless: false, ours: false };
  const rnd = makeRng(1823);
  // Points at random depths, the near ones larger; then discs of star surface to pave the sky with.
  const stars = Array.from({ length: 460 }, () => ({ x: rnd() * W, y: 46 + rnd() * (FOOT - 40), at: 1 + rnd() * 21, r: rnd() })).map((s) => ({ ...s, r: 0.5 + 1.3 * s.r * (1 - s.at / 26) }));
  const discs = Array.from({ length: FULL }, () => [rnd() * W, rnd() * (FOOT + 6)] as const);
  const sun = glowColour(5772);

  const art = stage(W, H, draw, 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);

  function draw(c: Ctx): void {
    const fill = covered(10 ** logLy);
    art.still(c, 'night', (s) => {
      night(s, W, H, 41);
    });
    for (const s of stars) if (s.at <= logLy) { c.fillStyle = fade('#fff3d6', 0.85); c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill(); }
    // As many discs as cover this share of the sky, thrown at random: they overlap, as stars would.
    const n = Math.min(FULL, Math.round((-Math.log(1 - Math.min(0.99, fill)) * W * FOOT) / (Math.PI * DISC * DISC)));
    if (n) {
      c.fillStyle = sun;
      c.beginPath();
      for (let i = 0; i < n; i++) { const [x, y] = discs[i]; c.moveTo(x + DISC, y); c.arc(x, y, DISC, 0, 7); }
      c.fill();
    }
    if (fill > 0.9) { c.fillStyle = sun; c.globalAlpha = (fill - 0.9) / 0.1; c.fillRect(0, 0, W, FOOT + 8); c.globalAlpha = 1; }
    // The ground, always dark: a hill, and someone looking up.
    const hill = wander(8, 70, 0.3);
    land(c, 0, W, (x) => FOOT - 4 + hill(x) * 7, H, ramp(c, 0, FOOT - 10, 0, H, [[0, '#050817'], [1, '#0a1030']]));
    const [px, py] = [318, FOOT - 2 + hill(318) * 7];
    c.fillStyle = '#050817';
    c.beginPath(); c.arc(px - 1.5, py - 22, 3.4, 0, 7); c.fill();
    c.beginPath(); c.moveTo(px - 4, py - 18); c.lineTo(px + 3, py - 18.4); c.lineTo(px + 4.6, py - 7); c.lineTo(px + 3.6, py + 3); c.lineTo(px - 3.4, py + 3); c.lineTo(px - 4.4, py - 7); c.closePath(); c.fill();
  }

  const at = (l: number) => 14 + ((l - L0) / (L1 - L0)) * 372;
  const atOurs = () => Math.abs(logLy - OURS) < 0.15;
  const words = () => {
    const fill = covered(10 ** logLy);
    const share = fill > 0.01 ? `${Math.round(fill * 100)}% of the sky is star surface` : 'almost all of the sky is dark';
    const plate = 'rgba(8,13,38,0.86)';
    redraw(g,
      svg('rect', { x: 0, y: 0, width: W, height: 48, fill: LOOK.dusk[0], opacity: 0.82 }),
      LOOK.cream(14, 22, `Seeing out ${sayLy(10 ** logLy)}`, { as: 'title', color: GOLD }), LOOK.cream(14, 40, share, { edge: plate }),
      edge(14, 386, 290, 372 / 22),
      svg('path', { d: `M${at(OURS)},281V297M${at(24)},281V297`, stroke: '#ffffff', 'stroke-width': 1.8 }),
      LOOK.cream(at(OURS), 277, 'our universe', { anchor: 'middle' }), LOOK.pale(at(OURS), 312, '13.8 billion', { anchor: 'middle' }),
      LOOK.cream(at(24) - 4, 277, 'sky fills', { anchor: 'middle' }), LOOK.pale(388, 312, '10²⁴ light years', { anchor: 'end' }), LOOK.pale(14, 312, '1,000'),
      svg('path', { d: `M${at(logLy)},290l-6.5,-11h13Z`, fill: GOLD, stroke: INKS.ink, 'stroke-width': 1 }),
    );
  };
  const tell = () => {
    if (logLy >= 24) visited.endless = true;
    if (atOurs()) visited.ours = true;
    f.readout.textContent = visited.endless && visited.ours
      ? 'An ageless universe would blaze like the Sun’s surface in every direction. Ours is dark because its starlight has only had 13.8 billion years to arrive: the darkness of night says the universe had a beginning.'
      : logLy >= 24
        ? 'Every line of sight ends on a star: the whole sky as bright as the Sun’s surface. Now bring it back to how far light has had time to travel in our universe, about 14 billion light years.'
        : atOurs()
          ? 'As far as light has had time to come since the universe began, about 14 billion light years. Keep going: how far would you have to see for the sky to fill?'
          : `Out to ${sayLy(10 ** logLy)}. Keep going: how far would you have to see for the sky to fill?`;
    if (visited.endless && visited.ours && t.goal === 'dark') t.done();
  };
  const show = () => { art.paint(); words(); tell(); };
  const s = slider('You can see out to', L0, L1, 0.01, logLy, (v) => sayLy(10 ** v), (v) => { logLy = v; show(); }, 'light');
  f.controls.append(s.node);
  words();
  tell();
  return f.node;
});
