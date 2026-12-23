// Chimborazo as Humboldt drew it (humboldt.ts): one mountain, its belts of
// plants at their heights, seen from the west in low light. Heights are to
// scale from the sea to the summit; the width of the cone is not.

import { makeRng } from 'didactics/rng';
import { fade, glow, land, mix, ramp, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { blend } from '../../../../models/diagram-art/src/tone';
import { LOOK, MIST } from './look';

export const PEAK = { w: 400, h: 352, top: 40, foot: 262, x: 200, summit: 6263 };
const { w: W } = PEAK;

/** Height above the sea, m, to a level on the drawing. */
export const level = (m: number) => PEAK.foot - (m / PEAK.summit) * (PEAK.foot - PEAK.top);
/** Half the mountain's width at height `m`. */
export const halfAt = (m: number) => { const k = 1 - m / PEAK.summit; return 9 + 176 * k ** 1.08 + 11 * Math.exp(-(((k - 0.17) / 0.13) ** 2)) * Math.min(1, k * 9); };

export interface Belt { from: number; to: number }

/** Each belt's ground color, low to high. */
export const BELTS = ['#2d5c34', '#4f8344', '#9aac5c', '#c4bd7e', '#a99d8b', '#f1f5f3'] as const;

export function paintMountain(c: Ctx, art: Stage, s: { bands: readonly Belt[]; key: string }): void {
  art.still(c, 'sky', sky);
  art.still(c, 'peak', (g) => peak(g, s.bands), { key: s.key, box: [0, PEAK.top - 10, W, PEAK.h - PEAK.top + 10] });
}

const rough = wander(1802, 26, 0.6);
/** The outline: straight flanks with shoulders and gullies. */
const edge = (side: -1 | 1, m: number) => PEAK.x + side * halfAt(m) + rough(m / 26 + side * 400) * 8 * (1 - m / PEAK.summit * 0.45);

function sky(c: Ctx): void {
  c.fillStyle = ramp(c, 0, 0, 0, PEAK.foot, [[0, '#9fbcc0'], [0.42, '#d2dfcf'], [0.8, '#f3ebc8'], [1, '#e9dfb8']]);
  c.fillRect(0, 0, W, PEAK.foot + 4);
  glow(c, 78, 176, 170, '#fff0bd', 0.75, 0.7);
  for (const [seed, y, roll, far] of [[31, 214, 16, 0.72], [32, 234, 12, 0.55]] as const) {
    const w = wander(seed, 70, 0.4);
    land(c, 0, W, (x) => y - w(x) * roll, PEAK.foot + 4, mix('#5f8579', MIST, far));
  }
}

function peak(c: Ctx, bands: readonly Belt[]): void {
  const outline = () => {
    c.beginPath();
    c.moveTo(edge(-1, 0), PEAK.foot + 3);
    for (let m = 0; m <= PEAK.summit; m += 60) c.lineTo(edge(-1, m), level(m));
    c.lineTo(PEAK.x - 3, PEAK.top + 1);
    c.lineTo(PEAK.x + 5, PEAK.top + 2);
    for (let m = PEAK.summit; m >= 0; m -= 60) c.lineTo(edge(1, m), level(m));
    c.lineTo(edge(1, 0), PEAK.foot + 3);
    c.closePath();
  };
  c.save();
  outline();
  c.clip();
  c.fillStyle = BELTS[0];
  c.fillRect(0, PEAK.top - 4, W, PEAK.foot);
  // Belt over belt from the foot up, each with a ragged lower edge.
  bands.forEach((b, i) => {
    if (b.to <= b.from) return;
    const ragged = wander(60 + i, 11, 0.8);
    c.fillStyle = BELTS[i];
    c.beginPath();
    c.moveTo(0, 0);
    for (let x = 0; x <= W; x += 2) c.lineTo(x, level(b.from) + (b.from > 0 ? ragged(x) * 2.6 : 6));
    c.lineTo(W, 0);
    c.closePath();
    c.fill();
  });
  const rng = makeRng(23);
  bands.forEach((b, i) => cover(c, rng, i, b));
  // Gullies down from the summit, and the light from the left.
  for (let k = 0; k < 15; k++) {
    const lean = (k - 7) / 7;
    const w = wander(90 + k, 22, 0.6);
    c.beginPath();
    for (let m = PEAK.summit - 200; m >= 0; m -= 120) c.lineTo(PEAK.x + lean * halfAt(m) * 0.95 + w(m / 40) * 7, level(m));
    c.strokeStyle = fade(lean < -0.1 ? '#fff6d8' : '#1d3030', lean < -0.1 ? 0.13 : 0.15);
    c.lineWidth = 3 + (k % 3) * 2.5;
    c.lineJoin = 'round';
    c.stroke();
  }
  c.fillStyle = ramp(c, 60, 0, 350, 40, [[0, fade('#fff2c8', 0.24)], [0.42, fade('#fff2c8', 0.02)], [0.6, fade('#1c3236', 0.08)], [1, fade('#1c3236', 0.42)]]);
  c.fillRect(0, 0, W, PEAK.foot + 6);
  c.restore();
  // The belt of cloud that waters the forest below it.
  for (let k = 0; k < 9; k++) glow(c, (k % 2 ? 330 : 40) + (rng() - 0.5) * 90, level(1900) + (rng() - 0.5) * 16, 30 + rng() * 26, '#f7f6e6', 0.42, 0.24);
  const w = wander(7, 110, 0.3);
  land(c, 0, W, (x) => PEAK.foot - 1 + w(x) * 2, PEAK.h, ramp(c, 0, PEAK.foot - 4, 0, PEAK.h, [[0, LOOK.dusk[0]], [0.3, '#223029'], [1, LOOK.dusk[1]]]));
}

/** What grows on a belt, as marks of its own kind. */
function cover(c: Ctx, rng: () => number, i: number, b: Belt): void {
  if (b.to <= b.from) return;
  const n = Math.round(((level(b.from) - level(b.to)) * halfAt((b.from + b.to) / 2)) / [9, 9, 16, 11, 20, 30][i]);
  for (let k = 0; k < n; k++) {
    const m = b.from + rng() * (b.to - b.from);
    const x = PEAK.x + (rng() * 2 - 1) * (halfAt(m) + 4);
    const y = level(m);
    const r = rng();
    c.beginPath();
    if (i < 2) {
      // Crowns of the forest, smaller and mossier in the cloud.
      c.fillStyle = fade(i ? blend('#3b6d38', '#7ba85d', r) : blend('#1f4629', '#4a7c42', r), 0.8);
      c.ellipse(x, y, i ? 3 : 4.2, i ? 2.3 : 2.8, 0, 0, 7);
    } else if (i === 2) {
      // Fields and clumps of trees.
      if (r < 0.55) c.fillStyle = fade(['#d0c26c', '#b3bd69', '#86a04d'][k % 3], 0.85), c.rect(x, y, 7 + r * 5, 3);
      else c.fillStyle = fade('#4c7a3f', 0.85), c.ellipse(x, y, 2.6, 2, 0, 0, 7);
    } else if (i === 3) {
      c.strokeStyle = fade(r < 0.5 ? '#8f8747' : '#e4dda6', 0.85);
      c.lineWidth = 0.9;
      for (const d of [-1.6, 0, 1.6]) { c.moveTo(x, y + 2); c.lineTo(x + d, y - 2); }
      c.stroke();
      continue;
    } else if (i === 4) {
      c.fillStyle = fade(r < 0.4 ? '#6f665b' : r < 0.8 ? '#c7bfac' : '#93a35c', 0.8);
      c.ellipse(x, y, 2.2, 1.2, 0, 0, 7);
    } else {
      c.fillStyle = fade('#a9c3cc', 0.6);
      c.ellipse(x, y, 3 + r * 6, 0.8, -0.3, 0, 7);
    }
    c.fill();
  }
}
