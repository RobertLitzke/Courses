// The cold pool: what the reader should work out is why a basin stays gray in
// January. The weak sun shines on the cloud's top and another calm night only
// deepens the pool; only wind that stirs deeper than the pool clears it.
// A marquee: a basin cut across, hills in the sun and gray below, no guess.

import { svg } from 'didactics/dom';
import { frame } from 'didactics/figure';
import { makeRng } from 'didactics/rng';
import { poolDay, stirDepth } from '../../core/winter-fog';
import { fade, glow, land, ramp, sweep, wander } from '../../../../../models/diagram-art/src/paint';
import { stage, stir, type Ctx } from '../../../../../models/diagram-art/src/stage';
import { words } from '../../../../../models/diagram-art/src/type';
import { redraw } from './draw';
import { deg, figure, height, slider } from './kit';
import { along } from './layer-art';
import { NIGHT, wind as stroke, type Pt } from './look';

const [W, H, FLOOR] = [400, 322, 280];
const yOf = (m: number) => FLOOR - m * 0.182;
const rough = wander(12, 11);
/** The basin floor is flat for 120 units in the middle; the slopes climb to ridges 1,000 m up. */
const groundM = (x: number) => 1000 * Math.min(1, Math.max(0, (Math.abs(x - 200) - 60) / 140) ** 1.5);
const ground = (x: number) => yOf(groundM(x)) - rough(x) * 2.5 * Math.min(1, groundM(x) / 200);

export const coldPoolFigure = figure(['scour'], (ctx, t) => {
  let nights = 2;
  let wind = 0;
  let run = 0;
  const art = stage(W, H, draw, 0.5);
  const f = frame({ drawing: art.node, lines: 5 });

  function sky(c: Ctx): void {
    c.fillStyle = ramp(c, 0, 0, 0, FLOOR, [[0, '#4f68ac'], [0.4, '#8c9bcd'], [0.75, '#dcb9c4'], [1, '#f1c9b0']]);
    c.fillRect(0, 0, W, H);
    ['#6f86c0', '#b6add2', '#e9c6c4'].forEach((color, i) => {
      const [y, a, b] = [44 + i * 48, wander(20 + i, 150), wander(50 + i, 120)];
      sweep(c, along(-20, W + 20, (x) => y + a(x + 20) * 9, 20));
      sweep(c, along(W + 20, -20, (x) => y + 18 + b(x + 20) * 9, 20), true);
      c.closePath();
      c.fillStyle = fade(color, 0.45);
      c.fill();
    });
    glow(c, 306, 62, 110, '#fff0c9', 0.75);
    c.fillStyle = '#fff6dc';
    c.beginPath();
    c.arc(306, 62, 12, 0, 7);
    c.fill();
    // The far side of the basin, with snow along its crest.
    const far = wander(9, 44);
    const back = (x: number) => yOf(620) - far(x) * 20;
    land(c, 0, W, back, FLOOR, ramp(c, 0, yOf(760), 0, FLOOR, [[0, '#a79cc9'], [0.5, '#8577ab'], [1, '#6f6196']]));
    c.save();
    crest(c, yOf(630), 5);
    land(c, 0, W, back, yOf(600), '#f6e9ee');
    c.restore();
  }
  /** Keeps to the snow above a ragged line. */
  function crest(c: Ctx, y: number, deep: number): void {
    c.beginPath();
    c.moveTo(0, 0);
    for (let x = 0; x <= W; x += 6) c.lineTo(x, y + ((x / 6) % 2 ? deep : -deep) * (0.5 + 0.5 * Math.sin(x * 1.7)));
    c.lineTo(W, 0);
    c.clip();
  }
  function near(c: Ctx): void {
    land(c, 0, W, ground, H, ramp(c, 0, yOf(1000), 0, H, [[0, '#7a628f'], [0.45, '#574677'], [1, '#2b2147']]));
    // The slope that faces the Sun is lit, and both crests have snow.
    c.save();
    c.beginPath();
    c.rect(0, 0, 150, H);
    c.clip();
    land(c, 0, 150, ground, H, ramp(c, 0, yOf(1000), 60, yOf(150), [[0, fade('#e8b9a4', 0.8)], [1, fade('#c98f9a', 0)]]));
    c.restore();
    c.save();
    crest(c, yOf(820), 7);
    land(c, 0, W, ground, H, '#fdf3f0');
    c.restore();
    const rng = makeRng(9);
    for (let i = 0; i < 90; i++) {
      const x = rng() * W;
      const m = groundM(x);
      if (m < 60 || m > 700) continue;
      const [y, s] = [ground(x) + 2, 5 + rng() * 5];
      c.fillStyle = i % 2 ? '#3b3163' : '#483b70';
      c.beginPath();
      c.moveTo(x - s * 0.34, y);
      c.lineTo(x, y - s);
      c.lineTo(x + s * 0.34, y);
      c.fill();
    }
    // A farm on the basin floor.
    c.fillStyle = '#fff0dc';
    c.fillRect(191, FLOOR - 11, 18, 12);
    c.fillStyle = '#d9694a';
    c.beginPath();
    c.moveTo(187, FLOOR - 10);
    c.lineTo(200, FLOOR - 20);
    c.lineTo(213, FLOOR - 10);
    c.fill();
    c.fillStyle = '#ffce7a';
    c.fillRect(197, FLOOR - 7, 5, 5);
  }

  function draw(c: Ctx): void {
    const day = poolDay(nights, wind);
    const top = yOf(day.depthM);
    art.still(c, 'sky', sky);
    if (!day.scoured) {
      // Mild air just over the lid, cold air under it.
      c.fillStyle = ramp(c, 0, top - 34, 0, top, [[0, fade('#ffb38a', 0)], [1, fade('#ffb38a', 0.55)]]);
      c.fillRect(0, top - 34, W, 34);
      c.fillStyle = ramp(c, 0, top, 0, FLOOR, [[0, fade('#7f9ad2', 0.45)], [1, fade('#5a77bd', 0.75)]]);
      c.fillRect(0, top, W, FLOOR - top);
    }
    if (day.grey) {
      // Gray cloud along the top of the pool, lit from above, and murk under it.
      const deep = Math.min(FLOOR - top, 56);
      c.fillStyle = ramp(c, 0, top, 0, FLOOR, [[0, '#b7aecb'], [Math.min(0.9, deep / (FLOOR - top)), '#8b80aa'], [1, fade('#8f88b2', 0.75)]]);
      c.fillRect(0, top + 3, W, FLOOR - top - 3);
      const rng = makeRng(6);
      for (let i = 0; i < 64; i++) {
        const [x, r] = [((i * 0.618) % 1) * (W + 30) - 15, 9 + rng() * 9];
        const y = top + 7 + (i / 64) * 17;
        c.fillStyle = ramp(c, x + r * 0.4, y - r * 0.6, x - r * 0.3, y + r * 0.6, [[0, i < 34 ? '#fff4e8' : '#e3d6e4'], [0.45, '#d5c5da'], [1, fade('#a497bf', 0)]]);
        c.beginPath();
        c.ellipse(x, y, r * 1.5, r * 0.62, 0, 0, 7);
        c.fill();
      }
    } else if (!day.scoured) {
      // A thin fog by morning, gone by the afternoon.
      c.fillStyle = ramp(c, 0, yOf(110), 0, FLOOR, [[0, fade('#f1e8f2', 0)], [1, fade('#f1e8f2', 0.7)]]);
      c.fillRect(0, yOf(110), W, FLOOR - yOf(110));
    }
    if (wind > 0) {
      // The wind over the hills, and its eddies down to wherever it reaches.
      const speed = run * (70 + wind * 5);
      const say = (pts: Pt[], wide: number, color: string, alpha: number) => { c.fillStyle = fade(color, alpha); c.fill(new Path2D(stroke(pts, wide, 2.6))); };
      for (let k = (speed % 150) - 150; k < W + 80; k += 150) say(along(k, k + 40 + wind, (x) => 104 + Math.sin(x / 40) * 4, 6), 3 + wind / 14, '#ffffff', 0.95);
      const reach = stirDepth(wind);
      const lift = Math.min(yOf(0) - yOf(Math.min(reach, 760)), 150);
      if (lift > 14) for (let j = 0; j < 4; j++) {
        const [cx, r] = [95 + j * 70, Math.min(lift / 2, 60)];
        const cy = FLOOR - 6 - lift / 2;
        const a0 = run * (1.4 + wind / 14) + j * 1.7;
        const pts = Array.from({ length: 15 }, (_, i): Pt => { const a = a0 + (i / 14) * 3.6; return [cx + Math.cos(a) * Math.min(26, r + 6), Math.min(FLOOR - 4, cy + Math.sin(a) * r * 0.86)]; });
        say(pts, 3.4 + wind / 20, day.scoured ? '#fff6ea' : NIGHT.ice, day.scoured ? 0.92 : 0.95);
      }
    }
    art.still(c, 'near', near);
    if (!day.scoured) {
      c.setLineDash([6, 4]);
      c.lineWidth = 1.8;
      c.strokeStyle = '#a8432e';
      c.beginPath();
      c.moveTo(0, top);
      c.lineTo(W, top);
      c.stroke();
      c.setLineDash([]);
    }
  }

  const live = svg('g');
  art.svg.append(live);
  const paint = () => {
    const day = poolDay(nights, wind);
    const { units } = ctx.save;
    const top = yOf(day.depthM);
    const reach = stirDepth(wind);
    const stop = yOf(reach);
    redraw(live,
      words(12, 26, day.scoured ? 'Clear' : day.grey ? 'Gray all day' : 'Clear by afternoon', { as: 'title' }),
      words(12, 44, `ridge ${deg(day.ridgeC)}`, { color: NIGHT.sun }), words(12, 60, `basin floor ${deg(day.floorC)}`, { color: day.grey ? '#cfe2ff' : '#ffffff' }),
      wind ? words(388, 92, `wind ${wind} km/h`, { anchor: 'end' }) : words(388, 26, 'calm, clear and cold at night', { as: 'note', anchor: 'end' }),
      ...(day.scoured ? [words(200, FLOOR - 92, 'mild air mixed', { anchor: 'middle' }), words(200, FLOOR - 77, 'down to the floor', { anchor: 'middle' })] : [
        words(200, top - 7, `the lid, ${height(day.depthM, units)} up`, { anchor: 'middle' }),
        day.grey && FLOOR - top > 90 ? words(200, top + 50, 'cold air, held under it', { anchor: 'middle' }) : null,
      ]),
      ...(wind && !day.scoured ? [svg('path', { d: `M80,${stop}H320`, stroke: NIGHT.ice, 'stroke-width': 1.6, 'stroke-dasharray': '3 4' }), words(200, FLOOR + 32, `the wind stirs only the lowest ${height(reach, units)}`, { anchor: 'middle', color: NIGHT.ice })] : []),
      words(200, FLOOR + 16, day.scoured ? '' : 'a farm', { anchor: 'middle', as: 'note' }),
    );
    const spell = nights === 1 ? 'One calm night' : `${nights} calm nights`;
    f.readout.textContent = day.scoured
      ? `The wind stirs the air ${height(reach, units)} deep, deeper than the cold pool: the cold air is mixed up into the mild air above, and the basin clears.`
      : day.burnsOff
        ? `${spell}: a shallow pool and a thin fog by morning. Even January’s weak sun heats through that by early afternoon.`
        : `${spell}: cold air ${height(day.depthM, units)} deep under the lid, with gray cloud along its top. The weak January sun shines only on the cloud, so the basin stays cold all day, and another clear night only feeds it.${wind > 0 ? ' This wind does not reach the top.' : ''}`;
    art.paint();
    if (t.goal === 'scour' && nights >= 5 && day.scoured) t.done();
  };
  const motion = stir(art.node, ctx, (dt) => { run += dt; if (wind) art.flow(); }, 4);
  f.controls.append(
    slider('Calm nights in a row', 1, 14, 1, nights, (v) => (v === 1 ? '1 night' : `${v} nights`), (v) => { nights = v; paint(); motion.wake(); }, 'ice').node,
    slider('Wind', 0, 50, 1, wind, (v) => (v === 0 ? 'calm' : `${v} km/h`), (v) => { wind = v; paint(); motion.wake(); }, 'ink').node,
  );
  paint();
  return f.node;
});
