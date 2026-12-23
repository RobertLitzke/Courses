// Clouds after sunset, the bridge's marquee: a tall painted sky, true to its
// height scale. What the reader should work out: after sunset the Earth's
// shadow climbs past the clouds one floor at a time, so which clouds still
// glow says how high they are. No guess; the reader plays the twilight.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { fade, glow, land, mix, ramp, sweep, wander } from '../../../../models/diagram-art/src/paint';
import { stage, type Ctx } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { figure, frame, player, slider } from './kit';
import { INK, LIGHT } from './look';

/** Earth's radius in km, and how fast the Sun sinks at Seattle at the equinoxes, in degrees a minute (15° an hour times the cosine of the latitude). */
const EARTH = 6371;
export const SINK = 0.25 * Math.cos((47.6 * Math.PI) / 180);

/** How high the edge of the Earth's shadow is straight overhead, in km, `minutes` after sunset. */
export function shadowHeight(minutes: number): number {
  const d = (SINK * minutes * Math.PI) / 180;
  return EARTH * (1 / Math.cos(d) - 1);
}

const [W, H, GROUND, KM] = [400, 344, 308, 24]; // KM: drawing units to a kilometer
const yOf = (km: number) => GROUND - km * KM;

type Lump = readonly [x: number, y: number, r: number];
/** The three clouds over Seattle, one on each floor, and their heights in km. */
const CLOUDS = [
  { name: 'stratocumulus', km: 1.5, x: 112, half: 62 },
  { name: 'altocumulus', km: 5, x: 166, half: 56 },
  { name: 'cirrus', km: 9.5, x: 284, half: 74 },
] as const;

const rng = makeRng(11);
/** Lumps of a heaped sheet, flat below: `n` across `half` either side of `x`, about `r` big. */
const lumps = (x: number, y: number, half: number, n: number, r: number): Lump[] =>
  Array.from({ length: n }, (_, i) => { const k = (i + 0.5) / n; return [x + (k * 2 - 1) * half + (rng() - 0.5) * r, y - rng() * r * 0.7, r * (0.62 + 0.55 * Math.sin(k * Math.PI)) * (0.85 + rng() * 0.3)]; });
const HEAPS: Record<string, Lump[]> = {
  stratocumulus: lumps(CLOUDS[0].x, yOf(1.5), 56, 9, 12),
  altocumulus: [...lumps(CLOUDS[1].x, yOf(5) - 5, 50, 9, 6), ...lumps(CLOUDS[1].x + 4, yOf(5) + 6, 42, 8, 6)],
};

export const afterglowFigure = figure(['dark'], (ctx, t) => {
  let min = 0;
  const art = stage(W, H, draw, 0.45);
  const f = frame({ drawing: art.node, lines: 3 });
  const live = svg('g');
  art.svg.append(live);

  function draw(c: Ctx): void {
    const [late, high] = [Math.min(1, min / 26), shadowHeight(min)];
    // The sky: warm at sunset, blue in the shadow that climbs through it.
    c.fillStyle = ramp(c, 0, 0, 0, GROUND, [[0, mix('#7f9ad6', '#161a45', late)], [0.55, mix('#d9b3c9', '#2a2a5e', late)], [1, mix('#fbc391', '#4a3a68', late)]]);
    c.fillRect(0, 0, W, GROUND);
    for (let i = 0; i < 4; i++) {
      const [y, a, b] = [GROUND * (0.08 + i * 0.24), wander(5 + i, 150), wander(31 + i, 120)];
      sweep(c, Array.from({ length: 21 }, (_, k) => [k * 20, y + a(k * 20) * 10] as const));
      sweep(c, Array.from({ length: 21 }, (_, k) => [W - k * 20, y + 22 + b(W - k * 20) * 10] as const), true);
      c.closePath();
      c.fillStyle = mix('#fff1df', '#5a5a9c', late, 0.17);
      c.fill();
    }
    if (min > 0) {
      const edge = Math.max(-30, yOf(high));
      c.fillStyle = ramp(c, 0, edge - 5, 0, edge + 16, [[0, fade('#1a2050', 0)], [1, fade('#1a2050', 0.62)]]);
      c.fillRect(0, edge - 5, W, GROUND - edge + 5);
    }
    for (const cloud of CLOUDS) {
      const on = cloud.km > high;
      const y = yOf(cloud.km);
      // Lit from under by light that has already crossed the long way through the air, redder as the minutes pass.
      const warm = mix('#ffe3b4', '#ff7d5e', min / 9);
      const [lit, body, top] = on ? [min < 1 ? '#fff4e0' : warm, mix('#f0c2b4', '#c06a80', min / 12), mix('#c3a9c9', '#6d5b92', min / 9)] : ['#7d84a6', '#5f678e', '#4d557d'];
      if (on) glow(c, cloud.x, y + 6, cloud.half * 1.25, '#ffb27a', 0.34, 0.42);
      if (cloud.name === 'cirrus') {
        c.lineCap = 'round';
        for (let i = 0; i < 13; i++) {
          const [x, dy] = [cloud.x - cloud.half + i * 10.5, ((i * 7) % 5) * 2.6 - 6];
          sweep(c, [[x - 20, y + dy + 7], [x + 2, y + dy + 5], [x + 18, y + dy], [x + 30, y + dy - 7], [x + 27, y + dy - 10]]);
          c.strokeStyle = i % 3 ? lit : body;
          c.globalAlpha = i % 2 ? 0.9 : 0.6;
          c.lineWidth = 1.6 + (i % 3) * 0.8;
          c.stroke();
        }
        c.globalAlpha = 1;
        continue;
      }
      for (const [x, ly, r] of HEAPS[cloud.name]) {
        const g = c.createLinearGradient(0, ly - r, 0, ly + r * 0.8);
        g.addColorStop(0, top); g.addColorStop(0.55, body); g.addColorStop(0.95, lit);
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(x, ly, r * 1.25, r * 0.86, 0, 0, 7);
        c.fill();
      }
    }
    art.still(c, 'ground', (p) => {
      const hills = wander(9, 70);
      land(p, 0, W, (x) => GROUND - 5 + hills(x) * 4, H, ramp(p, 0, GROUND - 8, 0, H, [[0, '#3b335f'], [1, '#231d44']]));
      p.fillStyle = '#231d44';
      [[318, 9, 7], [328, 14, 6], [336, 20, 7], [345, 12, 6], [353, 24, 6], [361, 15, 8], [371, 10, 7]].forEach(([x, tall, w]) => p.fillRect(x, GROUND + 1 - tall, w, tall + 6));
      p.fillRect(303, GROUND - 18, 1.8, 22);
      p.beginPath(); p.ellipse(303.9, GROUND - 18, 6, 2, 0, 0, 7); p.fill(); // the Space Needle
      p.fillRect(303.4, GROUND - 27, 1, 9);
    }, { box: [0, GROUND - 40, W, H - GROUND + 40] });
  }

  const paint = () => {
    const high = shadowHeight(min);
    const y = yOf(high);
    const lit = CLOUDS.filter((c) => c.km > high);
    redraw(live,
      ...[2, 4, 6, 8, 10, 12].flatMap((km) => [svg('path', { d: `M0,${yOf(km)} h7`, stroke: INK.cream, 'stroke-width': 1.3 }), words(11, yOf(km) + 4, km === 12 ? '12 km up' : String(km), { as: 'note' })]),
      ...(min > 0 && y > 0 ? [
        svg('path', { d: `M${y > 32 && y < 50 ? 70 : 34},${y.toFixed(1)} H${W}`, stroke: LIGHT, 'stroke-width': 1.8, 'stroke-dasharray': '7 5' }),
        words(high > 5.6 ? 40 : W - 10, y - 8, `edge of the shadow, ${high.toFixed(1)} km`, { anchor: high > 5.6 ? 'start' : 'end', color: LIGHT }),
      ] : []),
      ...CLOUDS.flatMap((c) => {
        const [x, dy] = c.name === 'cirrus' ? [c.x, 26] : [c.x, 27];
        return [words(x, yOf(c.km) + dy, `${c.name}, ${c.km} km`, { anchor: 'middle' }), words(x, yOf(c.km) + dy + 15, c.km > high ? 'in sunlight' : 'in the shadow', { anchor: 'middle', as: 'note', color: c.km > high ? '#ffeab4' : INK.pale })];
      }),
      words(W - 12, H - 11, 'Seattle', { as: 'title', anchor: 'end' }),
      words(12, H - 11, min === 0 ? 'the Sun is on the horizon' : `the Sun is ${(SINK * min).toFixed(1)}° below the horizon`, { as: 'note' }),
    );
    f.readout.textContent = min === 0 ? 'Sunset at Seattle: every cloud is in sunlight.'
      : `${Math.round(min)} minutes after sunset, the Sun is ${(SINK * min).toFixed(1)}° below the horizon. ${lit.length ? `${lit.map((c, i) => (i ? c.name : c.name[0].toUpperCase() + c.name.slice(1))).join(lit.length > 2 ? ', ' : ' and ')} ${lit.length === 1 ? 'is' : 'are'} still lit, from below, by reddened light.` : 'Every cloud is in the shadow, and gray.'}`;
    art.paint();
    if (high >= 9.5 && t.goal === 'dark') t.done();
  };
  const s = slider('Minutes after sunset', { min: 0, max: 30, step: 0.5, value: min, show: (v) => `${v} min`, onInput: (v) => { min = v; paint(); }, color: 'shadow' });
  f.controls.append(player(s, ctx, { seconds: 10 }).node, s.node);
  paint();
  return f.node;
});
