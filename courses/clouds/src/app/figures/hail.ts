// The biggest stone an updraft can hold: what the reader should be able to
// work out is how the size of hail depends on the speed of the updraft. A
// stone rides up and falls back, gaining a coat of ice each trip, until it
// falls faster than the air rises; then it drops out, and stands on the right
// cut in half. A marquee: a storm with its side taken off, no guess.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { makeRng } from 'didactics/rng';
import { hailFall, hailHeld, hailName } from '../../core/violent';
import { fade, glow, ramp, shape, sweep } from '../../../../../models/diagram-art/src/paint';
import { stage, stir, type Ctx } from '../../../../../models/diagram-art/src/stage';
import { span, words } from '../../../../../models/diagram-art/src/type';
import { figure, slider } from './kit';
import { INK, LOOK, NIGHT, wind, type Pt } from './look';
import { backdrop, cloud, field, rain, type Sky } from './sounding-art';
import { speed } from './violent';

const [W, H, GROUND] = [400, 344, 310];
const BASE = 256;
const TOP = 34;
/** Where the air in the cloud passes 0 °C. */
const FROST = 176;
/** The middle of the updraft, and half its width. */
const [CORE, WIDE] = [116, 46];
/** The cut stone: its middle, and drawing units to a centimetre. */
const [SX, SY, CM] = [314, 122, 13];

/** How many trips up through the supercooled water a stone makes before it is too heavy. */
export const hailTrips = (up: number) => Math.max(1, Math.min(6, Math.round(up / 8)));

/** Where the stone is, `k` of the way through its life: up on the left of the updraft, back down on its right, then out. */
export function hailPath(k: number, trips: number, up: number): { x: number; y: number; coats: number } {
  const life = Math.min(1, k / 0.86);
  const trip = life * trips;
  const n = Math.min(trips - 1, Math.floor(trip));
  const p = trip - n;
  const reach = FROST - 24 - 72 * Math.min(1, up / 42);
  const x0 = CORE - 20 + (n / Math.max(1, trips - 1)) * 14;
  const low = FROST + 26;
  if (k > 0.86) {
    const out = (k - 0.86) / 0.14;
    return { x: CORE + 30 + out * 12, y: low + (GROUND - low - 4) * out ** 1.5, coats: trips };
  }
  const rise = 0.5 - 0.5 * Math.cos(p * 2 * Math.PI);
  return { x: x0 + 30 * (0.5 - 0.5 * Math.cos(p * Math.PI)), y: low - (low - reach) * rise, coats: n + Math.min(1, p * 1.6) };
}

export const hailstoneFigure = figure(['golf'], (ctx, t) => {
  let up = 15;
  let life = 1;
  let run = 0.2;
  const metric = ctx.save.units === 'metric';
  const sky: Sky = { w: W, h: H, ground: GROUND, cx: CORE };
  const size = (cm: number) => (metric ? `${cm.toFixed(1)} cm` : `${(cm / 2.54).toFixed(1)} in`);
  const art = stage(W, H, draw, 0.5);
  const f = frame({ drawing: art.node, lines: 4 });

  function inside(c: Ctx): void {
    // The storm's near side taken off: a tall window into its dim middle.
    const edge: Pt[] = [];
    const n = 40;
    const round = (k: number) => Math.min(1, 0.86 + k * 2) * Math.sqrt(Math.max(0, 1 - Math.max(0, (k - 0.72) / 0.28) ** 2.4));
    for (let i = 0; i <= n; i++) {
      const y = BASE - 4 - ((BASE - TOP - 26) * i) / n;
      edge.push([CORE - (WIDE + 12 + 5 * Math.sin(i * 0.5)) * round(i / n), y]);
    }
    for (let i = n; i >= 0; i--) {
      const y = BASE - 4 - ((BASE - TOP - 26) * i) / n;
      edge.push([CORE + (WIDE + 14 + 5 * Math.sin(i * 0.45 + 1)) * round(i / n), y]);
    }
    sweep(c, edge);
    c.closePath();
    c.save();
    c.clip();
    c.fillStyle = ramp(c, 0, TOP + 20, 0, BASE, [[0, '#343a78'], [0.55, '#413a78'], [0.72, '#5b3f78'], [1, '#7a4a78']]);
    c.fillRect(0, 0, 220, H);
    glow(c, CORE, BASE, 90, NIGHT.parcel, 0.4, 0.7);
    // Supercooled droplets above the frost line, waiting for something to freeze onto.
    const rng = makeRng(8);
    for (let i = 0; i < 150; i++) {
      const [x, y] = [CORE - WIDE - 20 + rng() * (2 * WIDE + 40), TOP + 30 + rng() * (BASE - TOP - 34)];
      c.fillStyle = fade(NIGHT.dew, y < FROST ? 0.75 : 0.28);
      c.beginPath();
      c.arc(x, y, 1.1 + rng() * 0.7, 0, 7);
      c.fill();
    }
    c.restore();
    sweep(c, edge);
    c.closePath();
    c.lineWidth = 3;
    c.strokeStyle = fade('#fff6ea', 0.75);
    c.stroke();
  }

  function draw(c: Ctx): void {
    art.still(c, 'sky', (p) => {
      backdrop(p, sky);
      field(p, sky, 0.35);
      rain(p, { ...sky, cx: CORE + 74 }, BASE, 0.75, 0.3);
      p.fillStyle = ramp(p, SX - 90, 0, SX, 0, [[0, fade('#241c4c', 0)], [1, fade('#241c4c', 0.5)]]);
      p.fillRect(SX - 90, 0, W - SX + 90, GROUND - 30);
    });
    art.still(c, 'cloud', (p) => {
      p.save();
      // The same cloud as Lesson 5's, twice as large.
      p.translate(CORE, BASE);
      p.scale(1.95, 1);
      p.translate(-CORE, -BASE);
      cloud(p, sky, { base: BASE, top: TOP, ice: 0, frost: FROST - 40 });
      p.restore();
      inside(p);
    });
    // The updraft: longer, wider strokes the faster it blows.
    const long = 22 + up * 1.7;
    for (let i = 0; i < 7; i++) {
      const lane = CORE + [-34, 28, -8, 38, -22, 12, -40][i];
      const k = (i / 7 + run) % 1;
      const y1 = GROUND - 6 - k * (GROUND - TOP - 60);
      const pts: Pt[] = Array.from({ length: 9 }, (_, j) => {
        const y = Math.min(GROUND - 4, y1 + long * (1 - j / 8));
        return [lane + Math.sin(y / 22 + i) * 3, y];
      });
      if (pts[0][1] - pts[8][1] < 8) continue;
      c.fillStyle = fade(NIGHT.parcel, 0.72 * Math.min(1, k * 8, (1 - k) * 6));
      c.fill(new Path2D(wind(pts, 2.4 + up / 11, 2.6)));
    }
    // The stone's way so far, and the stone.
    const [cm, trips] = [hailHeld(up), hailTrips(up)];
    const n = Math.max(2, Math.round(life * 150));
    c.lineWidth = 1.6;
    c.setLineDash([3, 3]);
    c.strokeStyle = fade('#fff6ea', 0.75);
    c.beginPath();
    for (let i = 0; i <= n; i++) {
      const p = hailPath((i / n) * life, trips, up);
      if (i) c.lineTo(p.x, p.y);
      else c.moveTo(p.x, p.y);
    }
    c.stroke();
    c.setLineDash([]);
    const at = hailPath(life, trips, up);
    stone(c, at.x, at.y, 4 + 5 * Math.min(1, cm / 9) * (at.coats / trips), at.coats, trips, false);
    stone(c, SX, SY, Math.max(3, cm * CM * 0.5 * (0.16 + 0.84 * (at.coats / trips))), at.coats, trips, true);
  }

  /** A stone `r` across its half, with a ring for each coat: clear ice, then milky. */
  function stone(c: Ctx, x: number, y: number, r: number, coats: number, trips: number, cut: boolean): void {
    glow(c, x, y, r * 1.7 + 8, '#cfe2ff', 0.45);
    if (!cut) {
      c.fillStyle = '#f4f8ff';
      c.strokeStyle = '#2c2458';
      c.lineWidth = 1.3;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
      c.stroke();
      return;
    }
    const lump = (s: number, k: number): Pt[] => Array.from({ length: 41 }, (_, i) => {
      const a = (i / 40) * 2 * Math.PI;
      return [x + Math.cos(a) * s * (1 + 0.035 * Math.sin(a * 5 + k)), y + Math.sin(a) * s * (1 + 0.035 * Math.sin(a * 4 + k * 2))];
    });
    const whole = Math.ceil(coats);
    for (let i = whole; i >= 1; i--) {
      const s = r * Math.min(1, (i / trips) / Math.max(0.05, Math.min(1, coats / trips)));
      const milky = (trips - i) % 2 === 0;
      shape(c, lump(s, i), milky ? '#f6f8ff' : '#a9c4ea');
      c.lineWidth = 1;
      c.strokeStyle = fade('#5b6fae', 0.7);
      c.stroke();
    }
    c.fillStyle = '#5b6fae';
    c.beginPath();
    c.arc(x, y, Math.min(2.4, r * 0.4), 0, 7);
    c.fill();
  }

  const bar = metric ? 5 * CM : 2.54 * 2 * CM;
  art.svg.append(
    svg('path', { d: `M10,${FROST} H206`, stroke: NIGHT.ice, 'stroke-width': 1.6, 'stroke-dasharray': '6 4' }),
    words(12, FROST - 6, '0 °C', { color: NIGHT.ice }),
    words(12, FROST + 16, 'warmer', { as: 'note', color: '#ffe3cf' }),
    words(12, 26, 'Inside the storm', { as: 'title' }),
    words(390, 23, 'dots: water below 0 °C,', { as: 'note', anchor: 'end', color: NIGHT.dew }), words(390, 38, 'still liquid', { as: 'note', anchor: 'end', color: NIGHT.dew }),
    span(SX - bar / 2, 226, SX + bar / 2, 226), words(SX, 243, metric ? '5 cm' : '2 inches', { as: 'note', anchor: 'middle' }),
    LOOK.pale(390, H - 11, 'storm not to scale', { anchor: 'end' }),
  );
  const live = svg('g');
  art.svg.append(live);

  const paint = () => {
    const cm = hailHeld(up);
    const trips = hailTrips(up);
    const name = hailName(cm);
    const done = life >= 1;
    redraw(live,
      words(CORE, GROUND + 22, `updraft ${speed(up)}`, { anchor: 'middle', color: NIGHT.parcel }),
      words(SX, 262, done ? (cm < 0.54 ? 'small hail' : `${name[0].toUpperCase()}${name.slice(1)} hail`) : 'growing…', { as: 'title', anchor: 'middle' }),
      words(SX, 279, done ? (cm < 0.5 ? `under ${metric ? 'half a cm' : '0.2 in'} across` : `${size(cm)} across`) : 'a new coat each trip', { as: 'note', anchor: 'middle' }),
      ...(done ? [words(SX, 295, `${trips} trip${trips > 1 ? 's' : ''}, a layer for each`, { as: 'note', anchor: 'middle', color: INK.pale })] : []),
    );
    f.readout.textContent = `The stone stays up while the updraft is faster than it falls. Here it drops out at ${cm < 0.5 ? `under ${metric ? 'half a centimeter' : '0.2 inches'}` : size(cm)}, falling at about ${speed(hailFall(Math.max(0.3, cm)))}. Twice the updraft holds a stone four times as wide.`;
    art.paint();
    if (t.goal === 'golf' && cm >= 4) t.done();
  };
  const motion = stir(art.node, ctx, (dt) => {
    run += dt * (0.12 + up * 0.022);
    if (life < 1) {
      life = Math.min(1, life + dt / 4.2);
      if (life >= 1) paint();
    }
    art.flow();
  }, 8);
  f.controls.append(slider('Updraft', 5, 50, 1, up, (v) => speed(v), (v) => { up = v; life = 1; paint(); motion.wake(); }, 'parcel').node);
  // Let go of the slider and a new stone starts its trips.
  f.controls.addEventListener('change', () => { if (motion.wake()) { life = 0; paint(); } });
  paint();
  return f.node;
});
