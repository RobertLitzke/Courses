// Waves behind a ridge: what the reader should work out is that a lens cloud
// marks the crest of a standing wave. The air streams through; the cloud,
// which is only the stretch lifted past its dew point, stays where it is.
// A marquee: a ridge at dusk with the wind running over it, no guess.

import { svg } from 'didactics/dom';
import { frame } from 'didactics/figure';
import { fade, glow, land, mix, ramp, sweep, wander } from '../../../../../models/diagram-art/src/paint';
import { stage, stir, type Ctx } from '../../../../../models/diagram-art/src/stage';
import { words } from '../../../../../models/diagram-art/src/type';
import { redraw } from './draw';
import { figure, slider } from './kit';
import { NIGHT, wind as stroke, type Pt } from './look';
import { along, track } from './layer-art';

const [W, H, GROUND, RIDGE] = [400, 304, 280, 92];
const PEAK = 84;
/** The level each stream of air runs at before it meets the ridge. */
const LEVELS = [92, 118, 144, 170, 196, 222, 248];

/** The wave behind the ridge, by the wind (0 to 1): faster wind, longer and taller waves. */
export const waveShape = (wind: number) => ({ long: 74 + wind * 96, tall: 5 + wind * 25 });

/** The height on the page of the air that came in at level `y0`, at x. */
export function streamAt(x: number, y0: number, wind: number): number {
  const { long, tall } = waveShape(wind);
  const up = Math.exp(-(GROUND - y0) / 300);
  const over = PEAK * up * 0.92;
  const d = x - RIDGE;
  if (d < 0) return y0 - over * Math.exp(-((d / 40) ** 2));
  // Near the ground there is no room to swing so far.
  const room = tall * Math.min(1, (GROUND - y0) / 80);
  const size = room + (over - room) * Math.exp(-((d / 34) ** 2));
  return y0 - size * Math.cos((d / long) * 2 * Math.PI) * Math.exp(-d / 520);
}
/** The height on the page where the air reaches its dew point, by how moist it is (0 to 1). */
const dewLevel = (moist: number) => 36 + moist * 110;

/** The stretches of each stream that are lifted past the dew point: its clouds. */
export function lenses(wind: number, moist: number): { y0: number; from: number; to: number }[] {
  const out: { y0: number; from: number; to: number }[] = [];
  const level = dewLevel(moist);
  for (const y0 of LEVELS) {
    let from: number | null = null;
    for (let x = -20; x <= W + 60; x += 2) {
      const wet = streamAt(x, y0, wind) < level;
      if (wet && from === null) from = x;
      if (!wet && from !== null) { if (x - from > 10) out.push({ y0, from, to: x }); from = null; }
    }
    if (from !== null) out.push({ y0, from, to: W + 60 });
  }
  return out;
}
/** Whether a lens stands behind the ridge (a cap on the ridge itself does not count). */
export const hasLens = (wind: number, moist: number) => lenses(wind, moist).some((l) => l.from > RIDGE + 24 && l.to < W + 58);

export const waveFigure = figure(['lens'], (ctx, t) => {
  let speed = 0.35;
  let moist = 0.25;
  let run = 0;
  const art = stage(W, H, draw, 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  let tracks = LEVELS.map((y0) => track(along(-30, W + 30, (x) => streamAt(x, y0, speed), 5)));

  function back(c: Ctx): void {
    c.fillStyle = ramp(c, 0, 0, 0, GROUND, [[0, '#2a2560'], [0.4, '#4d3f86'], [0.72, '#8a5d95'], [1, '#dd8f80']]);
    c.fillRect(0, 0, W, H);
    ['#5a4a92', '#7a5496', '#b06f93', '#d98a86'].forEach((color, i) => {
      const [y, a, b] = [70 + i * 52, wander(20 + i, 150), wander(50 + i, 120)];
      sweep(c, along(-20, W + 20, (x) => y + a(x + 20) * 12, 20));
      sweep(c, along(W + 20, -20, (x) => y + 22 + b(x + 20) * 12, 20), true);
      c.closePath();
      c.fillStyle = fade(color, 0.4);
      c.fill();
    });
    glow(c, 398, GROUND - 8, 130, '#ffc18a', 0.6, 0.6);
    // Far hills, then the ridge, lit on its right side.
    const far = wander(9, 60);
    land(c, 0, W, (x) => GROUND - 9 - far(x) * 7, GROUND + 2, '#7b4f80');
  }
  function ridge(c: Ctx): void {
    const rough = wander(4, 9);
    const top = (x: number) => GROUND - PEAK * Math.exp(-(((x - RIDGE) / 36) ** 2)) - rough(x) * 2.6 * Math.exp(-(((x - RIDGE) / 44) ** 2));
    c.fillStyle = ramp(c, 0, GROUND, 0, H, [[0, '#4b3158'], [1, '#2b1f3f']]);
    c.fillRect(0, GROUND, W, H - GROUND);
    land(c, 0, W, top, GROUND + 1, ramp(c, 0, GROUND - PEAK, 0, GROUND, [[0, '#5c4a86'], [1, '#432c56']]));
    c.save();
    c.beginPath();
    c.moveTo(RIDGE, GROUND - PEAK - 8);
    for (let y = GROUND - PEAK - 8, i = 0; y <= GROUND; y += 9, i++) c.lineTo(RIDGE + (i % 2 ? 6 : -4) + i * 1.4, y);
    c.lineTo(230, GROUND);
    c.lineTo(230, GROUND - PEAK - 8);
    c.clip();
    land(c, RIDGE - 10, 240, top, GROUND + 1, ramp(c, 0, GROUND - PEAK, 0, GROUND, [[0, '#d9a6b0'], [0.5, '#99688f'], [1, '#5a3a63']]));
    c.restore();
    // Snow on the top quarter.
    c.save();
    c.beginPath();
    c.rect(0, 0, W, GROUND - PEAK + 20);
    c.clip();
    land(c, RIDGE - 30, RIDGE + 30, top, GROUND, ramp(c, RIDGE - 18, 0, RIDGE + 18, 0, [[0, '#b9b2dc'], [0.5, '#efe3ee'], [1, '#fff3e4']]));
    c.restore();
  }
  function lens(c: Ctx, l: { y0: number; from: number; to: number }, level: number): void {
    const top = along(l.from, l.to, (x) => streamAt(x, l.y0, speed), 3);
    const high = Math.min(...top.map((p) => p[1]));
    // As thick as the gap to the next stream, and pointed where the air comes in and goes out.
    const deep = Math.min(17, level - high + 1);
    const under = along(l.to, l.from, (x) => {
      const y = streamAt(x, l.y0, speed);
      return y + (Math.min(level, y + deep) - y) * Math.min(1, (level - y) / 7);
    }, 3);
    sweep(c, [...top, ...under]);
    c.closePath();
    c.fillStyle = ramp(c, 0, high, 0, high + deep + 2, [[0, '#fff3df'], [0.38, '#f6cfc6'], [0.72, '#b48fbd'], [1, '#75609f']]);
    c.fill();
  }

  function draw(c: Ctx): void {
    art.still(c, 'back', back);
    const level = dewLevel(moist);
    // Past the dew point the air is a shade paler: anything lifted into it is cloud.
    c.fillStyle = ramp(c, 0, 0, 0, level, [[0, fade(NIGHT.dew, 0.04)], [1, fade(NIGHT.dew, 0.2)]]);
    c.fillRect(0, 0, W, level);
    c.lineWidth = 1.2;
    for (const y0 of LEVELS) {
      c.strokeStyle = fade('#e6dcff', 0.42);
      sweep(c, along(-10, W + 10, (x) => streamAt(x, y0, speed), 6));
      c.stroke();
    }
    const strokes = (alpha: number) => tracks.forEach((way, i) => {
      const long = 26 + speed * 34;
      for (let k = (run + i * 61) % 170 - 170; k < way.long + long; k += 170) {
        const tail = Math.max(0, k - long);
        const head = Math.min(way.long, k);
        if (head - tail < 12) continue;
        const pts: Pt[] = Array.from({ length: 9 }, (_, j) => { const p = way.at(tail + ((head - tail) * j) / 8); return [p.x, p.y] as const; });
        c.fillStyle = fade('#ffffff', alpha);
        c.fill(new Path2D(stroke(pts, 4.2, 2.7)));
      }
    });
    strokes(0.9);
    // Lowest first, so each saucer sits on the one below.
    for (const l of lenses(speed, moist).sort((a, b) => b.y0 - a.y0)) lens(c, l, level);
    // The wind goes on through the cloud, faintly seen.
    strokes(0.34);
    art.still(c, 'ridge', ridge, { box: [0, GROUND - PEAK - 14, W, H - GROUND + PEAK + 14] });
    c.setLineDash([6, 4]);
    c.lineWidth = 1.6;
    c.strokeStyle = mix(NIGHT.dew, '#ffffff', 0.15);
    c.beginPath();
    c.moveTo(0, level);
    c.lineTo(W, level);
    c.stroke();
    c.setLineDash([]);
  }

  const live = svg('g');
  art.svg.append(words(12, H - 9, 'arrows: the wind', { color: '#ffffff' }), words(388, H - 9, 'not to scale', { as: 'note', anchor: 'end' }), live);
  const paint = () => {
    const level = dewLevel(moist);
    const on = hasLens(speed, moist);
    tracks = LEVELS.map((y0) => track(along(-30, W + 30, (x) => streamAt(x, y0, speed), 5)));
    redraw(live,
      words(388, level < 60 ? level + 17 : level - 9 < 20 ? level + 17 : 22, 'past its dew point: cloud', { anchor: 'end', color: NIGHT.dew }),
      words(12, level + 17, 'dew point', { color: NIGHT.dew }), 
      words(12, 24, on ? 'Lens clouds' : 'No lens yet', { as: 'title' }),
    );
    f.readout.textContent = on
      ? 'Lenticular clouds: where a standing wave lifts the air past its dew point, a smooth lens forms. The air streams through it, but the cloud stays put.'
      : 'Air flowing over the ridge bobs in waves behind it. Moisten the air, so that it reaches its dew point lower down, or strengthen the wind, until the crests turn to cloud.';
    art.paint();
    if (t.goal === 'lens' && on) t.done();
  };
  const motion = stir(art.node, ctx, (dt) => { run += dt * (150 + speed * 260); art.flow(); }, 5);
  f.controls.append(
    slider('Wind', 0, 1, 0.01, speed, (v) => (v < 0.35 ? 'light' : v < 0.7 ? 'strong' : 'gale'), (v) => { speed = v; paint(); motion.wake(); }, 'ice').node,
    slider('Moisture', 0, 1, 0.01, moist, (v) => (v < 0.35 ? 'dry' : v < 0.7 ? 'moist' : 'very moist'), (v) => { moist = v; paint(); motion.wake(); }, 'dew').node,
  );
  paint();
  return f.node;
});
