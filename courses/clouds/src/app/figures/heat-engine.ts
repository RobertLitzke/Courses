// The heat engine: what the reader should be able to work out is the two
// things a hurricane needs, a hot sea under it and little change of wind with
// height, and what the storm looks like as it gets or loses them. A marquee
// playground: the storm from above, with a slice through it from the side
// that shows why a sheared storm dies.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { FEED_C, category, hurricaneWind } from '../../core/hurricane';
import { fade, glow, mix, ramp, sweep, wander } from '../../../../../models/diagram-art/src/paint';
import { stage, stir, type Ctx } from '../../../../../models/diagram-art/src/stage';
import { words } from '../../../../../models/diagram-art/src/type';
import { deg, figure, slider } from './kit';
import { lay, puffs, sprite } from './hurricane-art';
import { INK, LOOK, NIGHT, heap, wind, type Pt } from './look';
import { bend, flow, gust } from './storm-art';

const kmh = (ms: number) => `${Math.round(ms * 3.6)} km/h`;
const [W, H] = [400, 340];
const [CX, CY] = [214, 158];

export const heatEngineFigure = figure(['cat3'], (ctx, t) => {
  let sea = 26;
  let shear = 10;
  let turn = 0;
  let run = 0.2;
  const art = stage(W, H, draw, 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const scratch = document.createElement('canvas');
  let low: HTMLCanvasElement | null = null;
  let high: HTMLCanvasElement | null = null;
  let made = '';

  const now = () => {
    const v = hurricaneWind(sea, shear);
    const order = Math.min(1, v / 62);
    return { v, order, size: 60 + order * 74 };
  };

  function draw(c: Ctx): void {
    const { v, order, size } = now();
    const heat = (sea - 22) / 9;
    c.fillStyle = ramp(c, W, 0, 0, H, [[0, mix('#4a5fa3', '#3f86a8', heat)], [0.5, mix('#36447f', '#2f6390', heat)], [1, mix('#262a5c', '#2c3f78', heat)]]);
    c.fillRect(0, 0, W, H);
    // The warmth of the sea, glowing through where the storm draws on it.
    glow(c, CX, CY + 10, 190, '#ff9d66', 0.05 + 0.5 * Math.max(0, heat - 0.25));
    art.still(c, 'swell', (p) => {
      for (let i = 0; i < 26; i++) {
        const drift = wander(30 + i, 60);
        const pts: Pt[] = Array.from({ length: 21 }, (_, k) => [k * 20, i * 13.5 + 6 + drift(k * 20) * 7]);
        sweep(p, pts);
        p.lineWidth = 1 + (i % 3) * 0.8;
        p.strokeStyle = fade(i % 2 ? '#dbe9ff' : '#1d1f52', 0.13);
        p.stroke();
      }
    });
    if (v < 12) {
      // Loose heaps that never join up.
      const key = 'heaps';
      if (made !== key) {
        made = key;
        const blobs = puffs(0.1, 9).filter((p) => p.in > 0.72).map((p) => ({ ...p, r: p.r * 0.95 }));
        low = sprite(blobs, 74, 2);
      }
      for (const [dx, dy, s] of [[-54, -22, 0.8], [26, -38, 1], [58, 34, 0.7], [-20, 40, 0.62], [104, -6, 0.5]] as const) if (low) lay(c, low, scratch, CX + dx + shear * 0.12, CY + dy, 74 * s, dx, 1, 5);
    } else {
      const key = `${order.toFixed(2)}`;
      if (made !== key) {
        made = key;
        const all = puffs(order);
        low = sprite(all, size, 2, (p) => p.in < 0.74);
        high = sprite(all, size, 2, (p) => p.in >= 0.6);
      }
      // The sheared top is carried off to the side of the turning bottom.
      const off = shear * 1.3;
      if (low) lay(c, low, scratch, CX, CY, size, turn);
      if (high) lay(c, high, scratch, CX + off, CY - off * 0.12, size, turn, 1, 4 + off * 0.12);
      if (order > 0.6) {
        c.fillStyle = mix('#36447f', '#2f6390', heat);
        c.beginPath();
        c.arc(CX + off, CY - off * 0.12, size * (0.035 + 0.03 * order), 0, 7);
        c.fill();
        glow(c, CX + off, CY - off * 0.12, size * 0.09, '#ffd9b0', 0.35);
      }
      // Air spiralling in along the sea, faster for more wind.
      for (let i = 0; i < 6; i++) {
        const k = (i / 6 + run * (0.05 + v * 0.0035)) % 1;
        const pts: Pt[] = Array.from({ length: 12 }, (_, j) => {
          const s = Math.max(0, k - (1 - j / 11) * (0.1 + v * 0.0012));
          const r = size * (1.12 - 0.72 * s);
          const a = i * 1.047 + 0.5 + s * 2.6;
          return [CX + r * Math.cos(a), CY - r * Math.sin(a)];
        });
        c.fillStyle = fade(NIGHT.parcel, 0.95 * Math.min(1, k * 6, (1 - k) * 5));
        const d = new Path2D(wind(pts, 4.4, 2.6));
        c.strokeStyle = fade('#241c4c', 0.6 * Math.min(1, k * 6, (1 - k) * 5));
        c.lineWidth = 2;
        c.stroke(d);
        c.fill(d);
      }
    }
    // Quiet corners for the words.
    c.fillStyle = ramp(c, 0, H - 118, 0, H - 60, [[0, fade('#1d1a48', 0)], [1, fade('#1d1a48', 0.62)]]);
    c.fillRect(0, H - 118, W, 118);
    c.fillStyle = ramp(c, 0, 60, 0, 0, [[0, fade('#1d1a48', 0)], [1, fade('#1d1a48', 0.55)]]);
    c.fillRect(0, 0, W, 60);
  }

  const live = svg('g');
  art.svg.append(live);
  // The slice from the side: sea, storm and the heat its rain lets go.
  const [SX, SY, SW, SH] = [12, H - 94, 150, 82];
  const slice = (v: number, order: number): SVGElement[] => {
    const floor = SY + SH - 14;
    const mid = SX + 56;
    const lean = shear * 0.95;
    const top = floor - 18 - 30 * Math.max(0.25, order);
    const at = [mid, floor - 4] as const;
    const heat = Math.max(0, Math.min(1, (sea - 22) / 9));
    return [
      svg('rect', { x: SX, y: SY, width: SW, height: SH, rx: 6, fill: '#1d1a48', opacity: 0.72 }),
      svg('rect', { x: SX, y: floor, width: SW, height: 14, rx: 0, fill: heat > 0.44 ? '#4c8fb0' : '#4a5fa3' }),
      v < 12 && shear < 40 ? heap(mid, floor - 7, 14, 17, 4) : svg('path', { d: `M${mid - 22},${floor - 8} C${mid - 26 + lean * 0.4},${top + 14} ${mid - 40 + lean},${top + 2} ${mid - 44 + lean},${top} H${mid + 46 + lean} C${mid + 40 + lean},${top + 4} ${mid + 26 + lean * 0.4},${top + 14} ${mid + 22},${floor - 8} Z`, fill: '#e6d8e6', opacity: 0.28 + 0.62 * order }),
      flow(bend(at, [mid + lean * 0.15, floor - 24], [mid + lean, v < 12 && shear < 40 ? floor - 26 : top + 2]), NIGHT.parcel, 3 + 4 * order, INK.ink),
      ...(shear >= 20 ? [gust(mid + lean + 8, top - 4, Math.min(SX + SW - 4, mid + lean + 8 + shear * 0.55), top - 4, NIGHT.parcel, 3.4, INK.ink)] : []),
      ...(v >= 12 ? [gust(SX + 6, floor - 5, mid - 12, floor - 5, INK.cream, 3, INK.ink), gust(SX + SW - 8, floor - 5, mid + 14, floor - 5, INK.cream, 3, INK.ink)] : []),
      LOOK.cream(SX + 6, SY - 5, shear >= 20 ? 'from the side: heat blown off' : 'from the side'),
    ];
  };

  const paint = () => {
    const { v, order } = now();
    const name = category(v).replace(/^a /, '');
    // A strip of sea temperatures, with the least that feeds a storm marked on it.
    const [bx, bw, by] = [232, 152, H - 34];
    const X = (c: number) => bx + ((c - 22) / 9) * bw;
    redraw(live,
      words(12, 25, name[0].toUpperCase() + name.slice(1), { as: 'title' }),
      words(12, 42, `strongest wind ${kmh(v)} (${Math.round(v)} m/s)`),
      words(390, 25, 'wind at the top', { anchor: 'end' }),
      shear ? gust(388 - 14 - shear * 1.1, 38, 388, 38, INK.cream, 5, INK.ink) : words(390, 42, 'none', { as: 'note', anchor: 'end' }),
      ...slice(v, order),
      svg('rect', { x: bx, y: by, width: X(FEED_C) - bx, height: 7, fill: '#7f92cf' }),
      svg('rect', { x: X(FEED_C), y: by, width: bx + bw - X(FEED_C), height: 7, fill: NIGHT.parcel }),
      line(X(FEED_C), by - 4, X(FEED_C), by + 11, INK.cream, 1.6),
      svg('circle', { cx: X(sea), cy: by + 3.5, r: 6, fill: INK.cream, stroke: INK.ink, 'stroke-width': 1.6 }),
      words(390, by - 12, `sea ${deg(sea)}`, { anchor: 'end' }),
      words(390, by + 24, `feeds a storm above ${deg(FEED_C)}`, { as: 'note', anchor: 'end' }),
    );
    f.readout.textContent = sea < FEED_C
      ? `Below ${deg(FEED_C)} the sea cannot give the rising air enough heat and vapor: a cluster of showers, nothing more.`
      : shear >= 40
        ? 'The wind at the top shears the storm’s top away from its bottom. The heat its rain lets go is blown off downwind instead of warming the center, and the storm comes apart.'
        : shear >= 20
          ? 'The shear tilts the storm, and some of its heat is blown away downwind. It survives, but lopsided and weaker.'
          : sea >= 29
            ? 'A hot sea and still air aloft: the engine runs flat out, the eye clears, and the wind round it is ferocious.'
            : 'Warm enough to run the engine: air spiraling in picks up heat and vapor from the sea and rises in a ring of storms, and the storm deepens.';
    art.paint();
    if (t.goal === 'cat3' && v >= 50) t.done();
  };
  const motion = stir(art.node, ctx, (dt) => {
    const { v } = now();
    turn += dt * v * 0.006;
    run += dt;
    art.flow();
  }, 5);
  const by = (change: (v: number) => void) => (v: number) => { change(v); paint(); motion.wake(); };
  f.controls.append(
    slider('Sea temperature', 22, 31, 0.5, sea, (v) => deg(v), by((v) => { sea = v; }), 'parcel').node,
    slider('Change in wind, bottom to top', 0, 60, 5, shear, (v) => `${v} km/h`, by((v) => { shear = v; }), 'ink').node,
  );
  paint();
  return f.node;
});
