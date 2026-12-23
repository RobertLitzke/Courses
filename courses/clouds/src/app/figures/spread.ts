// Heaps under a lid: what the reader should work out is that a lumpy gray
// sheet is only heaps with nowhere to go. Thermals still rise, but their tops
// flatten under warmer air, spread sideways and, in moist air, join up.
// A marquee: a sky with the sun going off the fields below, no guess.

import { svg } from 'didactics/dom';
import { frame } from 'didactics/figure';
import { fade, glow, land, ramp, sweep, wander } from '../../../../../models/diagram-art/src/paint';
import { stage, stir, type Ctx } from '../../../../../models/diagram-art/src/stage';
import { words } from '../../../../../models/diagram-art/src/type';
import { redraw } from './draw';
import { paintHeap } from './front-pass-art';
import { figure, slider } from './kit';
import { along, eased, track } from './layer-art';
import { NIGHT, wind as stroke, type Pt } from './look';

const [W, H, GROUND, BASE, STEP] = [400, 316, 272, 190, 80];
const CENTERS = [0, 1, 2, 3, 4].map((i) => 40 + i * STEP);

/** The heaps, in units of the drawing: how far the lid lets them up, how deep they are, and half of how wide. They are a sheet once they touch. */
export function heapsUnder(lid: number, moist: number) {
  const room = lid < 0.1 ? Infinity : 28 + (1 - lid) * 104;
  const deep = Math.min(room, 36 + moist * 52);
  const half = 24 + moist * 8 + lid * moist * 30;
  return { room, deep, half, flat: deep === room, sheet: half * 2 >= STEP * 0.98 && deep === room };
}

export const spreadFigure = figure(['sheet'], (ctx, t) => {
  let lid = 0.2;
  let moist = 0.5;
  let run = 0;
  const art = stage(W, H, draw, 0.5);
  const f = frame({ drawing: art.node, lines: 5 });

  function sky(c: Ctx): void {
    c.fillStyle = ramp(c, 0, 0, 0, GROUND, [[0, '#4763ad'], [0.45, '#8ea3d6'], [0.8, '#e0c3cd'], [1, '#f6d0b6']]);
    c.fillRect(0, 0, W, H);
    ['#7189c6', '#b9b2d6', '#ecc9c6'].forEach((color, i) => {
      const [y, a, b] = [40 + i * 72, wander(24 + i, 150), wander(54 + i, 120)];
      sweep(c, along(-20, W + 20, (x) => y + a(x + 20) * 9, 20));
      sweep(c, along(W + 20, -20, (x) => y + 20 + b(x + 20) * 9, 20), true);
      c.closePath();
      c.fillStyle = fade(color, 0.42);
      c.fill();
    });
    glow(c, 372, 20, 130, '#fff0c9', 0.6);
    const far = wander(9, 60);
    land(c, 0, W, (x) => GROUND - 10 - far(x) * 7, GROUND + 2, '#8d7fae');
  }

  function draw(c: Ctx): void {
    const now = heapsUnder(lid, moist);
    const lidY = BASE - now.room;
    const gap = Math.max(0, STEP - now.half * 2);
    art.still(c, 'sky', sky);
    if (lid >= 0.1) {
      c.fillStyle = ramp(c, 0, lidY - 44, 0, lidY, [[0, fade('#ff9c6b', 0)], [1, fade('#ff9c6b', 0.25 + lid * 0.4)]]);
      c.fillRect(0, lidY - 44, W, 44);
    }
    // Sun through the gaps, onto the fields.
    c.fillStyle = ramp(c, 0, GROUND, 0, H, [[0, '#5a4a6e'], [1, '#332850']]);
    c.fillRect(0, GROUND, W, H - GROUND);
    for (const cx of [CENTERS[0] - STEP, ...CENTERS]) {
      const x = cx + now.half;
      if (gap < 3) continue;
      c.fillStyle = ramp(c, 0, BASE, 0, GROUND, [[0, fade('#fff0c4', 0.1)], [1, fade('#fff0c4', 0.42)]]);
      c.beginPath();
      c.moveTo(x + 4, BASE);
      c.lineTo(x + gap - 4, BASE);
      c.lineTo(x + gap - 24, GROUND);
      c.lineTo(x - 16, GROUND);
      c.fill();
      c.fillStyle = ramp(c, 0, GROUND, 0, H, [[0, '#f0c46f'], [1, '#a8744f']]);
      c.beginPath();
      c.moveTo(x - 16, GROUND);
      c.lineTo(x + gap - 24, GROUND);
      c.lineTo(x + gap - 36, H);
      c.lineTo(x - 28, H);
      c.fill();
    }
    if (now.sheet) {
      c.fillStyle = ramp(c, 0, BASE - 6, 0, GROUND, [[0, fade('#54467c', 0.6)], [1, fade('#54467c', 0.18)]]);
      c.fillRect(0, BASE - 6, W, GROUND - BASE + 6);
    }
    c.save();
    c.beginPath();
    if (now.flat) { sweep(c, [...along(-10, W + 10, (x) => lidY + 1.5 + Math.sin(x / 17) * 1.2, 10), [W + 10, H], [-10, H]]); c.closePath(); c.clip(); }
    // Pressed flat, a heap is wider than it is tall, and fuller at its shoulders.
    for (const [i, cx] of CENTERS.entries()) paintHeap(c, cx, BASE, now.flat ? now.deep * 1.35 : now.deep, now.half * (now.flat ? 1.1 : 1), 3 + i * 4);
    if (now.sheet) {
      c.fillStyle = ramp(c, 0, BASE - 16, 0, BASE, [[0, fade('#6d5c97', 0)], [1, '#6d5c97']]);
      c.fillRect(0, BASE - 16, W, 16);
    }
    c.restore();
    // One bubble of air after another, up from the ground and then out along the lid.
    for (const [i, cx] of CENTERS.entries()) for (const side of [-1, 1] as const) {
      const top = BASE - now.deep + (now.flat ? 9 : 14);
      const way = track(eased([...along(0, 8, () => 0, 1).map(([k]): Pt => [cx + side * 5, GROUND - 6 + ((top - GROUND + 6) * k) / 8]), ...(now.flat ? along(0, 5, () => 0, 1).map(([k]): Pt => [cx + side * (9 + k * now.half * 0.17), top]) : [])], 2));
      const lap = way.long + 130;
      const head = (run * 150 + i * 97 + (side > 0 ? 0 : lap / 2)) % lap;
      const [a, b] = [Math.max(0, head - 44), Math.min(way.long, head)];
      if (b - a < 12) continue;
      const pts = Array.from({ length: 11 }, (_, k): Pt => { const p = way.at(a + ((b - a) * k) / 10); return [p.x, p.y]; });
      const shine = Math.min(1, (way.long + 44 - head) / 44);
      for (const [wide, color, alpha] of [[6.6, '#4a2f55', 0.5], [4.6, NIGHT.parcel, 1]] as const) {
        c.fillStyle = fade(color, alpha * shine);
        c.fill(new Path2D(stroke(pts, wide, 2.4)));
      }
    }
    if (lid >= 0.1) {
      c.setLineDash([6, 4]);
      c.lineWidth = 1.8;
      c.strokeStyle = '#a8432e';
      c.beginPath();
      c.moveTo(0, lidY);
      c.lineTo(W, lidY);
      c.stroke();
      c.setLineDash([]);
    }
  }

  const live = svg('g');
  art.svg.append(live);
  const paint = () => {
    const now = heapsUnder(lid, moist);
    redraw(live,
      words(12, 28, now.sheet ? 'Stratocumulus' : now.flat ? 'Flattened cumulus' : 'Cumulus', { as: 'title' }),
      lid >= 0.1 ? words(12, BASE - now.room - 8, `the lid: ${lid < 0.6 ? 'slightly ' : ''}warmer air`, {}) : words(388, 28, 'no lid', { anchor: 'end' }),
      words(200, GROUND + 28, now.sheet ? 'no sun on the fields' : 'sun on the fields between', { anchor: 'middle' }),
    );
    f.readout.textContent = now.sheet
      ? 'Stratocumulus: the heaps hit the lid, flatten and spread until they join into a lumpy gray sheet. It looks gloomy but rarely gives more than drizzle.'
      : now.flat
        ? `The heaps climb until they meet the lid, where they are no longer warmer than the air around them. Their tops flatten and spread sideways${moist < 0.7 ? ', but in air this dry the edges evaporate before they meet' : ', but a lid this high leaves them room to stay apart'}.`
        : 'Separate heaps: cumulus, with room to grow up.';
    art.paint();
    if (t.goal === 'sheet' && now.sheet) t.done();
  };
  const motion = stir(art.node, ctx, (dt) => { run += dt; art.flow(); }, 4);
  f.controls.append(
    slider('Lid', 0, 1, 0.05, lid, (v) => (v < 0.1 ? 'none' : v < 0.6 ? 'weak' : 'strong'), (v) => { lid = v; paint(); motion.wake(); }, 'env').node,
    slider('Moisture', 0, 1, 0.05, moist, (v) => (v < 0.35 ? 'dry' : v < 0.7 ? 'moist' : 'very moist'), (v) => { moist = v; paint(); motion.wake(); }, 'dew').node,
  );
  paint();
  return f.node;
});
