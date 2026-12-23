// The blast zone of Mount St Helens from straight above (undersnow.ts), north
// at the top and the open crater at the bottom: each square kilometer painted
// as what the blast left of it, the snow that lay there that month, and what
// is growing.

import { makeRng } from 'didactics/rng';
import { fade, glow, land, mix, ramp, sweep, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { blend } from '../../../../models/diagram-art/src/tone';
import { LOOK } from './look';

export const MAP = { w: 400, h: 346, top: 44, foot: 244 };
const { w: W } = MAP;

export interface Square { zone: 'flow' | 'removed' | 'down' | 'scorched' | 'forest'; north: boolean; high: number }
export interface BlastScene { cells: readonly Square[]; cols: number; rows: number; cover: readonly number[]; snow: readonly number[]; key: string }

const ASH = { flow: '#d3c9b6', removed: '#a79c8a', down: '#9a917f', scorched: '#8e8773', forest: '#355a35' } as const;

export function paintBlast(c: Ctx, art: Stage, s: BlastScene): void {
  art.still(c, 'ground', (g) => ground(g, s));
  art.still(c, 'life', (g) => { snowfall(g, s); life(g, s); crater(g); feet(g); }, { key: s.key });
}

const size = (s: BlastScene) => ({ cw: W / s.cols, ch: (MAP.foot - MAP.top) / s.rows });
const each = (s: BlastScene, draw: (x: number, y: number, q: Square, i: number, r: () => number) => void) => {
  const { cw, ch } = size(s);
  s.cells.forEach((q, i) => draw((i % s.cols + 0.5) * cw, MAP.top + (Math.floor(i / s.cols) + 0.5) * ch, q, i, makeRng(i * 977 + 11)));
};
/** The vent, which every flattened tree points away from. */
const VENT = [200, MAP.foot + 6] as const;

function ground(c: Ctx, s: BlastScene): void {
  c.fillStyle = ramp(c, 0, 0, 0, MAP.top, [[0, '#dfe5cf'], [1, '#eef0dc']]);
  c.fillRect(0, 0, W, MAP.top + 1);
  c.save();
  c.beginPath();
  c.rect(0, MAP.top, W, MAP.foot - MAP.top + 8);
  c.clip();
  const { cw, ch } = size(s);
  each(s, (x, y, q, _i, r) => {
    c.fillStyle = blend(ASH[q.zone], q.north ? '#4d5a5a' : '#fff3d8', q.zone === 'forest' ? 0.05 : 0.08 + 0.12 * r());
    c.beginPath();
    c.ellipse(x, y, cw * 0.86, ch * 0.82, r() * 3, 0, 7);
    c.fill();
  });
  each(s, (x, y, q, _i, r) => {
    const away = Math.atan2(y - VENT[1], x - VENT[0]);
    if (q.zone === 'flow') {
      // Pumice, in tongues running north.
      c.strokeStyle = fade(r() < 0.5 ? '#f2ead9' : '#a99d87', 0.6);
      c.lineWidth = 1.3;
      sweep(c, [[x - Math.cos(away) * 7, y - Math.sin(away) * 7], [x + 2, y], [x + Math.cos(away) * 7, y + Math.sin(away) * 7]]);
      c.stroke();
    } else if (q.zone === 'removed') {
      for (let k = 0; k < 3; k++) {
        c.fillStyle = fade('#5f5648', 0.55);
        c.fillRect(x + (r() - 0.5) * cw, y + (r() - 0.5) * ch, 1.5, 1.2);
      }
    } else if (q.zone === 'down') {
      // Trunks laid flat, pointing away from the crater.
      c.lineCap = 'round';
      for (let k = 0; k < 6; k++) {
        const [px, py, a, len] = [x + (r() - 0.5) * cw, y + (r() - 0.5) * ch, away + (r() - 0.5) * 0.35, 3.4 + r() * 2.2];
        c.strokeStyle = r() < 0.35 ? '#e0d5bd' : r() < 0.6 ? '#6a5c4a' : '#b3a68d';
        c.lineWidth = 0.9;
        c.beginPath();
        c.moveTo(px - Math.cos(a) * len, py - Math.sin(a) * len);
        c.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len);
        c.stroke();
      }
    } else {
      // Tree tops: brown where the heat killed them standing.
      for (let k = 0; k < (q.zone === 'forest' ? 7 : 5); k++) {
        const [px, py, rr] = [x + (r() - 0.5) * cw * 1.15, y + (r() - 0.5) * ch * 1.15, 2 + r() * 1.3];
        c.fillStyle = fade('#14241a', 0.45);
        c.beginPath();
        c.arc(px + 0.9, py + 0.9, rr, 0, 7);
        c.fill();
        c.fillStyle = q.zone === 'forest' ? blend('#2b5230', '#5a8a4a', r()) : blend('#7d6242', '#a88c62', r());
        c.beginPath();
        c.arc(px, py, rr, 0, 7);
        c.fill();
      }
    }
  });
  c.restore();
}

/** Late snow: on high ground and north slopes first and last. */
function snowfall(c: Ctx, s: BlastScene): void {
  const { cw, ch } = size(s);
  each(s, (x, y, q, i, r) => {
    const deep = s.snow[i];
    if (deep < 0.12 || q.zone === 'flow') return;
    const k = Math.sqrt(deep);
    c.fillStyle = fade('#f7fbfc', q.zone === 'forest' ? 0.3 * k : 0.8);
    c.beginPath();
    c.ellipse(x + (r() - 0.5) * 7, y + (r() - 0.5) * 7, cw * 0.84 * k, ch * 0.58 * k, r() * 3, 0, 7);
    c.ellipse(x + (r() - 0.5) * 12, y + (r() - 0.5) * 12, cw * 0.5 * k, ch * 0.4 * k, r() * 3, 0, 7);
    c.fill();
  });
}

/** Living plants: tufts that close up as the cover grows. */
function life(c: Ctx, s: BlastScene): void {
  const { cw, ch } = size(s);
  each(s, (x, y, q, i, r) => {
    const v = s.cover[i];
    if (q.zone === 'forest' || v <= 0.05) return;
    c.fillStyle = mix('#8fcf4f', '#4f8f3c', v, 0.2 + 0.5 * v);
    c.beginPath();
    c.ellipse(x, y, cw * (0.3 + 0.3 * v), ch * (0.3 + 0.3 * v), 0, 0, 7);
    c.fill();
    for (let k = 0; k < 3 + Math.round(v * 6); k++) {
      const [px, py, rr] = [x + (r() - 0.5) * cw * (0.4 + 0.7 * v), y + (r() - 0.5) * ch * (0.4 + 0.7 * v), 1.3 + 1.1 * v];
      c.fillStyle = fade('#1f3a16', 0.5);
      c.beginPath();
      c.arc(px + 0.6, py + 0.7, rr, 0, 7);
      c.fill();
      c.fillStyle = blend('#a5e05a', '#5c9f42', Math.min(1, v * 0.7 + r() * 0.4));
      c.beginPath();
      c.arc(px, py, rr, 0, 7);
      c.fill();
    }
  });
}

/** The crater, open to the north. */
function crater(c: Ctx): void {
  const [x, y] = [VENT[0], MAP.foot + 2];
  glow(c, x, y - 4, 52, '#6d6256', 0.6, 0.6);
  c.lineCap = 'round';
  for (const [wide, color] of [[17, '#5e5549'], [10, '#7d7263'], [3, '#b8ab97']] as const) {
    c.strokeStyle = color;
    c.lineWidth = wide;
    c.beginPath();
    c.moveTo(x - 21, y - 17);
    c.quadraticCurveTo(x - 36, y + 15, x, y + 17);
    c.quadraticCurveTo(x + 36, y + 15, x + 21, y - 17);
    c.stroke();
  }
  c.fillStyle = '#e6dcc8';
  c.beginPath();
  c.ellipse(x, y - 1, 7, 5, 0, 0, 7);
  c.fill();
}

function feet(c: Ctx): void {
  const w = wander(18, 100, 0.3);
  land(c, 0, W, (x) => MAP.foot + 1 + w(x) * 2, MAP.h, ramp(c, 0, MAP.foot - 4, 0, MAP.h, [[0, LOOK.dusk[0]], [0.3, '#223029'], [1, LOOK.dusk[1]]]));
}
