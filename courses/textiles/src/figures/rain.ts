// Branch M6: a waterproof jacket has to keep rain out and let sweat out as
// vapour. Each shell lets out some amount of water vapour per hour; when the
// wearer sweats faster than that, the excess condenses inside and they get
// wet from within. Round, illustrative numbers for a whole jacket in the
// field (lab ratings are several times higher): a rubberized coat lets out
// almost nothing, a polyurethane-coated nylon a little, a microporous
// membrane far more, and a windproof shell more still but not the rain.
// Sweat rates are for an adult in cool weather.
// A marquee and a playground: the reader should be able to work out that a
// jacket keeps you dry only while it lets sweat out as fast as you make it.
// The shell is cut across, close enough to see what each kind is made of; the
// painting is in rain-art.ts.
// Goal 'limits': the membrane keeping up at one effort and failing at another.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { stage, stir } from '../../../../models/diagram-art/src/stage';
import { TRAIL, traffic, type Mover } from '../../../../models/diagram-art/src/traffic';
import { COL, figure, pills } from './kit';
import { LOOK } from './look';
import { FOOT, H, HEAD, SIDE, SKIN, W, backdrop, beads, shell, streaks, type Drop } from './rain-art';

export const SHELLS: readonly { name: string; out: number; dry: boolean }[] = [
  { name: 'Rubberized cotton', out: 0, dry: true },
  { name: 'Coated nylon', out: 80, dry: true },
  { name: 'Membrane', out: 350, dry: true },
  { name: 'Windproof only', out: 900, dry: false },
];

export const EFFORTS: readonly [string, number][] = [['Standing', 60], ['Walking', 250], ['Climbing a hill', 650]];

/** Grams an hour that one bead of sweat left inside stands for. */
const BEAD = 50;
const VAPOR = '#f3cdb8';
/** The bars: units to a gram an hour, and the floor they stand on. */
const [TALL, FLOOR] = [0.21, 274];
/** Units a second, for the vapor and the rain. */
const [RISE, FALL] = [280, 360];

export const rainFigure = figure(['limits'], (ctx, t) => {
  let k = 2;
  let e = 1;
  const seen = new Set<'ok' | 'wet'>();
  const drops: Drop[] = Array.from({ length: 11 }, (_, i) => ({ x: 14 + i * 24, y: (i * 97) % HEAD, on: false }));
  let vapor: { key: object; x: number; y: number; out: boolean }[] = [];
  /** Beads hanging inside so far, and what is owed to the next mark out of the skin and the next one turned back. */
  let [held, due, back, n] = [0, 0, 0, 0];
  const now = () => {
    const [shellOut, dry, sweat] = [SHELLS[k].out, SHELLS[k].dry, EFFORTS[e][1]];
    return { dry, sweat, out: Math.min(sweat, shellOut), left: Math.max(0, sweat - shellOut), can: shellOut };
  };

  const art = stage(W, H, (c) => {
    art.still(c, 'backdrop', backdrop);
    streaks(c, drops, SHELLS[k].dry);
    art.still(c, 'shell', (d) => shell(d, k), { key: k, box: [0, HEAD - 14, SIDE, FOOT - HEAD + 34] });
    beads(c, held);
  }, 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  const marks = traffic({ edge: '#7d4a3c' });
  art.svg.append(marks.node, g);

  const show = () => {
    marks.draw(vapor.map((v): Mover => ({ key: v.key, x: v.x, y: v.y, color: VAPOR, angle: -90, trail: Math.min(TRAIL, SKIN - v.y), k: 0.95 })));
    art.flow();
  };
  const tick = (dt: number) => {
    const { dry, sweat, left } = now();
    for (const d of drops) {
      d.y += FALL * dt;
      const foot = dry ? HEAD : SKIN;
      if (d.y > foot + 14) { d.y -= foot + 26 + (n++ % 5) * 7; }
    }
    // One mark for each 50 g an hour, each second; the share the shell cannot pass turns to beads.
    due += (sweat / 50) * dt;
    while (due >= 1) {
      due -= 1;
      back += left / sweat;
      const stays = back >= 0.999;
      if (stays) back -= 1;
      vapor.push({ key: {}, x: 24 + ((n++ * 71) % 236), y: SKIN - 4, out: !stays });
    }
    for (const v of vapor) v.y -= RISE * dt;
    const most = Math.round(left / BEAD);
    vapor = vapor.filter((v) => {
      if (!v.out && v.y < FOOT + 12) { held = Math.min(most, held + 1); return false; }
      return v.y > 42;
    });
    show();
  };
  const run = stir(art.node, ctx, tick, 5);

  const paint = () => {
    const { dry, sweat, out, left, can } = now();
    const wet = !dry || left > 0;
    const blue = '#8cc0ec';
    const bar = (x: number, grams: number, dye: string, from = 0) => svg('rect', { x, y: FLOOR - (from + grams) * TALL, width: 38, height: Math.max(1, grams * TALL), fill: dye });
    redraw(g,
      LOOK.cream(12, 22, !dry ? 'Wet from the rain' : left ? 'Wet from the inside' : 'Dry inside', { as: 'title' }),
      LOOK.pale(SIDE - 12, 22, 'outside', { anchor: 'end' }), LOOK.cream(12, SKIN - 10, 'inside', { edge: '#3b3350' }),
      LOOK.cream(12, SKIN + 22, 'skin', { edge: '#a8644f' }), LOOK.cream(SIDE - 12, SKIN + 22, 'sweat rises as vapor', { anchor: 'end', edge: '#a8644f' }),
      ...(left ? [LOOK.cream(SIDE - 10, FOOT + 40, `each bead: ${BEAD} g an hour`, { anchor: 'end', color: blue, edge: '#22264f' })] : []),
      LOOK.cream(388, 22, 'grams an hour', { anchor: 'end' }),
      svg('line', { x1: 292, y1: FLOOR, x2: 388, y2: FLOOR, stroke: LOOK.color.cream, 'stroke-width': 1.3 }),
      bar(296, out, VAPOR), ...(left ? [bar(296, left, '#4f93cf', out)] : []), bar(346, can, '#aab3c8'),
      LOOK.cream(315, FLOOR - sweat * TALL - 7, `${sweat}`, { anchor: 'middle' }), LOOK.cream(365, FLOOR - can * TALL - 7, `${can}`, { anchor: 'middle' }),
      LOOK.pale(315, FLOOR + 17, 'sweat', { anchor: 'middle' }), LOOK.pale(315, FLOOR + 31, 'made', { anchor: 'middle' }),
      LOOK.pale(365, FLOOR + 17, 'shell can', { anchor: 'middle' }), LOOK.pale(365, FLOOR + 31, 'let out', { anchor: 'middle' }),
      ...(left ? [LOOK.cream(388, 42, `${left} stay inside`, { anchor: 'end', color: blue })] : []));
    f.readout.textContent = !dry
      ? 'Sweat escapes easily, but the rain soaks straight through. A windproof shell is only for dry days.'
      : left > 0
        ? `The rain stays out, but the body makes ${left} g more sweat an hour than the shell lets out. It condenses inside, and the wearer gets wet from within.`
        : 'The rain stays out and the shell lets out the sweat as fast as the body makes it. The wearer stays dry.';
    if (k === 2) { seen.add(wet ? 'wet' : 'ok'); if (seen.size === 2) t.done(); }
  };
  const change = () => {
    held = back = 0;
    // With no motion to come, the beads are there at once.
    if (!run.wake()) held = Math.round(now().left / BEAD);
    paint();
    art.paint();
  };

  f.controls.append(
    pills('Shell', { options: SHELLS.map((s) => s.name), value: k, color: COL.cloth, onInput: (i) => { k = i; change(); } }).node,
    pills('Effort', { options: EFFORTS.map(([name]) => name), value: e, color: COL.yarn, onInput: (i) => { e = i; change(); } }).node);
  paint();
  // Rain and vapor already on their way in the first picture.
  for (let i = 0; i < 60; i++) tick(1 / 40);
  return f.node;
});
