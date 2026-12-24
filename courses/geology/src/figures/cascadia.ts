// The Cascadia branch, C3: Mount St Helens' bulge, landslide and blast. C1 is in
// orphan.ts, C2 in lahar.ts.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { figure, frame, player, slider } from './kit';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { leader, words } from '../../../../models/diagram-art/src/type';
import { before, BODY, frontAt, H as BLAST_H, HOT, paintBlast, SLIP, uncovered, W as BLAST_W } from './blast-art';
import { FRAGMENTS, gasShare } from './volcano';

// ---- C3: the bulge and the blast -------------------------------------------------------------

/** Days from 20 March 1980; the bulge grew about 1.5 to 2.5 m a day from late March. */
export const SLIDE_DAY = 59;
/** Water in the 1980 magma, weight %. */
const HELENS_WATER = 4.6;

/** The steps of the slider past 18 May, and the seconds each stands for: 50 of them make a minute. */
const STEP_S = 1.2;
const END = SLIDE_DAY + 50;
/** Depth of the magma's roof, km. */
const ROOF = 0.9;
const shareAt = (sec: number) => gasShare(HELENS_WATER, ROOF * (1 - uncovered(sec)));
/** The second at which the gas passes the share where the magma breaks up. */
const BURST = Array.from({ length: 600 }, (_, i) => i / 10).find((s) => shareAt(s) >= FRAGMENTS) ?? 20;

// What it is for: watching the gas share sit still for weeks while rock presses
// on the magma, then leap past 75% in the seconds after that rock slides away.
export const blastFigure = figure(['blasted'], (ctx, t) => {
  let at = 0;
  let run = 0;
  const now = () => {
    const sec = at >= SLIDE_DAY ? (at - SLIDE_DAY) * STEP_S : null;
    return { sec, grow: Math.max(0, Math.min(1, (at - 7) / (SLIDE_DAY - 7))), share: shareAt(sec ?? 0), burst: BURST, run };
  };
  const art: Stage = stage(BLAST_W, BLAST_H, (c) => paintBlast(c, art, now()), 0.5);
  const f = frame({ drawing: art.node, lines: 5 });
  const g = svg('g');
  art.svg.append(g);
  art.svg.setAttribute('aria-label', 'A cross-section of Mount St Helens from south to north. A body of magma pushes into the volcano and the north flank bulges outward over weeks. Then the bulge slides away as a huge landslide, the magma under it is suddenly unloaded, and it explodes sideways to the north, knocking down the forest.');
  const paint = () => {
    const { sec, grow, share } = now();
    const front = sec === null ? null : frontAt(sec, BURST);
    const press = Math.round(24.5 * ROOF * (1 - uncovered(sec ?? 0)));
    const burst = share >= FRAGMENTS;
    // Some melt is always left between the bubbles, so it never reads 100.
    const percent = Math.min(99, Math.round(share * 100));
    const [bx, by] = [240, before(240, grow)];
    redraw(g,
      words(14, 36, `${percent}%`, { as: 'figure', color: burst ? '#ffc2a0' : undefined }),
      words(15, 55, 'of the magma is gas'),
      words(15, 73, burst ? 'past 75%: it bursts into ash' : 'at 75% it bursts into ash', { as: 'note' }),
      words(386, 26, sec === null ? `day ${Math.round(at)}` : 'May 18, 8:32 a.m.', { anchor: 'end' }),
      sec === null ? null : words(386, 44, `${Math.round(sec)} s after the quake`, { anchor: 'end', as: 'note' }),
      words(10, BLAST_H - 12, '← south'), words(390, BLAST_H - 12, 'north →', { anchor: 'end' }),
      words(232, 292, 'magma', { color: HOT }), leader(230, 286, BODY[0] + 8, BODY[1] + 14, HOT),
      words(232, 309, press > 0 ? `rock on it: about ${press} MPa` : 'rock on it: gone', { as: 'note' }),
      sec === null && grow > 0.08 ? words(262, 118, `the bulge: ${Math.round(grow * 140)} m`) : null,
      sec === null && grow > 0.08 ? leader(272, 124, bx + 4, by - 2) : null,
      sec !== null && sec < SLIP ? words(262, 118, 'an earthquake') : null,
      sec !== null && sec >= SLIP && (front === null || front < 262) ? words(388, 150, 'landslide', { anchor: 'end' }) : null,
      front !== null && front >= 262 ? words(388, 130, 'sideways blast', { anchor: 'end', color: '#ffd9bd' }) : null,
    );
    art.paint();
    f.readout.textContent = sec === null
      ? at < 7
        ? 'March 1980: small earthquakes and steam explosions. Magma is pushing up into the volcano from below, but it has not broken through. Play the weeks.'
        : `Day ${Math.round(at)}: the magma is forcing its way in under the north flank, which bulges outward about 1.5 to 2.5 m a day, ${Math.round(grow * 140)} m so far. The rock above holds the gas in the magma under pressure.`
      : sec < SLIP
        ? 'May 18, 8:32 a.m.: an earthquake shakes the bulge loose. Play on through the next minute.'
        : !burst
          ? 'The whole north flank slides away, the largest landslide on land ever recorded. With less rock on the magma, the pressure in it drops and its gas swells.'
          : `The largest landslide on land ever recorded has taken the rock off the magma. The pressure fell almost at once, the gas swelled to ${percent}% of the volume, and the magma blasted out sideways through the gap, flattening forest over 600 km².`;
    if (at >= END && t.goal === 'blasted') t.done();
  };
  const motion = stir(art.node, ctx, (dt) => { run += dt; art.flow(); }, 3);
  const ds = slider('Time', 0, END, 0.5, 0, (v) => (v < SLIDE_DAY ? `${Math.round(v)} days after March 20` : v > SLIDE_DAY ? `${Math.round((v - SLIDE_DAY) * STEP_S)} s after the quake` : 'May 18, 8:32 a.m.'), (v) => { at = v; motion.wake(); paint(); }, 'heat');
  f.controls.append(player(ds, ctx, { seconds: 20 }).node, ds.node);
  paint();
  return f.node;
});
