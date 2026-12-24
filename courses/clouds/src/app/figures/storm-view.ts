// Where the reader stands to watch a storm, and what the storm of
// core/storm-tower.ts looks like from there: storm-shader.ts paints it, or a
// plain drawing where there is no WebGL. Kilometers throughout: x is downwind,
// y to the left of that, z up.

import { shade, type Shade } from '../../../../../models/diagram-art/src/gl';
import { fade, ramp } from '../../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../../models/diagram-art/src/stage';
import { driftTo, leanAt, levelOf, updraftOf, type Storm, type Tower } from '../../core/storm-tower';
import { NIGHT, TONES, lobes } from './look';
import { PUFFS, PUFFS_SIZE, STORM } from './storm-shader';

export type V3 = readonly [number, number, number];

export interface Scene {
  storm: Storm;
  cape: number;
  kmh: number;
  /** Which way the eye faces, degrees round from downwind, to the left. */
  heading: number;
  /** 0 whole, 1 with its near half taken off. */
  open: number;
  /** How far the swellings have risen, and how far a turning updraft has gone round: only for show. */
  swell: number;
  round: number;
  flash: readonly [number, number, number, number];
}

/** Two towers at most are in the picture: the two that matter most. */
const shown = (s: Storm): Tower[] => [...s.towers].filter((t) => anvilLeft(t, s.minutes, s.towers.length === 1) > 0).sort((a, b) => (b.died ?? 1e9) - (a.died ?? 1e9) || a.born - b.born).slice(0, 2);
/** A tower whose updraft has stopped thins away in about 35 minutes; its anvil takes two hours. */
export const bodyOf = (t: Tower, now: number): number => (t.died === null ? 1 : Math.max(0, 1 - (now - t.died) / 35));
const anvilLeft = (t: Tower, now: number, last: boolean): number => (t.died === null ? 1 : Math.max(0, 1 - (now - t.died) / (last ? 130 : 45)));

export function view(w: number, h: number) {
  /** The horizon's height on the picture, and drawing units to a unit of slope. */
  const HORIZON = h * 0.815;
  const ZOOM = w * 1.7;
  let gpu: Shade | null | undefined;
  let scene!: Scene;
  let eye: V3 = [0, 0, 1];
  let face: readonly [number, number] = [1, 0];
  let middle: readonly [number, number] = [0, 0];
  let far = 26;
  let towers: Tower[] = [];

  const at = ([x, y, z]: V3): [number, number] => {
    const [dx, dy] = [x - eye[0], y - eye[1]];
    const deep = Math.max(0.5, dx * face[0] + dy * face[1]);
    return [w / 2 + (ZOOM * (dx * face[1] - dy * face[0])) / deep, HORIZON - (ZOOM * (z - eye[2])) / deep];
  };

  const values = (jitter: number, wide: number): Record<string, number | readonly number[]> => {
    const { cape, kmh, storm, swell, round } = scene;
    const blank = [0, 0, 0, 0];
    const lots = [0, 1].map((i) => {
      const t = towers[i];
      if (!t) return { a: blank, b: blank, c: blank, rain: blank };
      const x = t.x / 1000;
      const y = -(t.x / 1000) * 0.18;
      const top = t.top / 1000;
      const body = bodyOf(t, storm.minutes);
      const grown = Math.min(1, (top - 1.5) / 6);
      return {
        a: [x, y, leanAt(t.top, cape, kmh) / 1000, Math.max(1.9, top)],
        b: [1.5 + 1.9 * grown + 0.35 * (updraftOf(cape) / 45) + 0.5 * t.turn, Math.max(body, 0.001), t.turn * (round + 0.9), Math.min(top, levelOf(cape) / 1000)],
        c: [Math.min(16, t.spread / 1000), Math.min(60, Math.max(0, t.carried / 1000)), anvilLeft(t, storm.minutes, storm.towers.length === 1), swell],
        rain: [x + rainFoot() , y - 0.4, x + leanAt(7000, cape, kmh) / 1000, Math.min(1, t.rain * 1.5)],
      };
    });
    const p = pool();
    return {
      eye, face, reach: w / wide / ZOOM, level: 1 - HORIZON / h, jitter,
      a0: lots[0].a, a1: lots[1].a, b0: lots[0].b, b1: lots[1].b, c0: lots[0].c, c1: lots[1].c, rain0: lots[0].rain, rain1: lots[1].rain,
      pool: [p.x, p.y, p.r, p.cold], flash: scene.flash, open: scene.open,
      high: Math.max(3, ...towers.map((t) => t.top / 1000)) + 1.6,
    };
  };
  const rainFoot = () => (leanAt(7000, scene.cape, scene.kmh) + driftTo(0, scene.kmh)) / 1000;
  /** The cold air on the ground: it spreads from where the rain lands at about 25 km/h, and the wind holds it back on the side it blows from. */
  const pool = () => {
    const t = towers.reduce<Tower | null>((a, b) => (!a || b.rain > a.rain ? b : a), null);
    if (!t || t.rain < 0.04) return { x: 0, y: 0, r: 0.1, cold: 0 };
    const age = Math.max(0, scene.storm.minutes - t.born - 20) / 60;
    const r = Math.min(9, 3 + 14 * age);
    return { x: t.x / 1000 + Math.max(rainFoot() + r * Math.min(0.35, scene.kmh / 220), r + 3 - 3.6 * Math.min(1, t.cold * 2) - r * Math.min(1, t.cold * 1.4)), y: -(t.x / 1000) * 0.18, r, cold: Math.min(1, t.rain * 1.8) };
  };

  const start = () => {
    const g = shade(STORM);
    const bake = g && shade(PUFFS);
    if (!g || !bake) return null;
    g.picture('puffs', bake.draw(PUFFS_SIZE[0], PUFFS_SIZE[1]));
    bake.close();
    return g;
  };

  return {
    at,
    /** A place `along` kilometers to the reader's right of another. */
    aside: ([x, y, z]: V3, along: number): V3 => [x + face[1] * along, y - face[0] * along, z],
    pool,
    towers: () => towers,
    /** Turn to a scene: every later question is about it. */
    set(s: Scene): void {
      scene = s;
      towers = shown(s.storm);
      // Follow the towers, each by how much of it there is, a little downwind of the foot, and step back as the anvils grow.
      const share = (t: Tower) => Math.min(1, (t.top - 1500) / 6000) * bodyOf(t, s.storm.minutes) + 1e-4 * anvilLeft(t, s.storm.minutes, s.storm.towers.length === 1);
      const all = towers.reduce((sum, t) => sum + share(t), 0) || 1;
      const mean = (of: (t: Tower) => number) => towers.reduce((sum, t) => sum + of(t) * share(t), 0) / all;
      const x = mean((t) => t.x / 1000);
      const lean = mean((t) => leanAt(t.top, s.cape, s.kmh) / 1000);
      const spread = mean((t) => Math.min(16, t.spread / 1000) * anvilLeft(t, s.storm.minutes, s.storm.towers.length === 1));
      middle = [x + lean * 0.5 + 0.6 + 0.07 * spread, -x * 0.18];
      far = 38 + 0.9 * spread;
      const a = (s.heading * Math.PI) / 180;
      face = [Math.cos(a), Math.sin(a)];
      eye = [middle[0] - face[0] * far, middle[1] - face[1] * far, 1.15];
    },
    /** Paint it, `fine` device pixels to a unit; `pass` shifts the grain of the picture, for laying several over each other. */
    paint(c: Ctx, fine: number, pass = 0): boolean {
      gpu ??= start();
      if (gpu) {
        const [pw, ph] = [Math.round(w * fine), Math.round(h * fine)];
        c.imageSmoothingQuality = 'high';
        c.drawImage(gpu.draw(pw, ph, values(pass, pw)), 0, 0, w, h);
        return true;
      }
      plain(c);
      return false;
    },
    close: () => gpu?.close(),
  };

  /** Without WebGL: the same storm in flat paint. */
  function plain(c: Ctx): void {
    c.fillStyle = ramp(c, 0, 0, 0, HORIZON, [[0, '#372f66'], [0.6, '#785482'], [1, '#cc8075']]);
    c.fillRect(0, 0, w, HORIZON);
    c.fillStyle = ramp(c, 0, HORIZON, 0, h, [[0, '#7d5a6c'], [1, '#33274a']]);
    c.fillRect(0, HORIZON, w, h - HORIZON);
    const unit = ZOOM / far;
    for (const t of towers) {
      const body = bodyOf(t, scene.storm.minutes);
      const lean = leanAt(t.top, scene.cape, scene.kmh) / 1000;
      const [bx, by] = at([t.x / 1000, 0, 1.5]);
      const [tx, ty] = at([t.x / 1000 + lean, 0, Math.min(t.top, levelOf(scene.cape)) / 1000]);
      const [gx, gy] = at([t.x / 1000 + rainFoot(), 0, 0]);
      c.fillStyle = fade(NIGHT.rain, 0.5 * Math.min(1, t.rain * 1.6));
      c.beginPath(); c.moveTo((bx + tx) / 2 - 30, (by + ty) / 2); c.lineTo((bx + tx) / 2 + 30, (by + ty) / 2); c.lineTo(gx + 36, gy); c.lineTo(gx - 36, gy); c.fill();
      c.globalAlpha = body;
      const tall = Math.max(8, by - ty);
      for (const [x, y, r] of lobes(0, 0, tall, 4.4 * unit, 6)) {
        const px = bx + x + (tx - bx) * Math.max(0, Math.min(1, -y / tall)) ** 1.35;
        c.fillStyle = ramp(c, px - r, by + y - r, px + r, by + y + r, [[0, TONES.lit], [0.5, TONES.mid], [1, TONES.shade]]);
        c.beginPath(); c.arc(px, by + y, r, 0, 7); c.fill();
      }
      c.globalAlpha = anvilLeft(t, scene.storm.minutes, scene.storm.towers.length === 1);
      const r = Math.min(16, t.spread / 1000);
      const on = Math.min(60, t.carried / 1000);
      if (r > 0.5) {
        c.fillStyle = ramp(c, 0, ty - 14, 0, ty + 16, [[0, TONES.lit], [1, TONES.shade]]);
        c.beginPath(); c.ellipse(tx + (on * unit * face[1]) / 2, ty, (r + on / 2) * unit, 13, 0, 0, 7); c.fill();
      }
      c.globalAlpha = 1;
    }
  }
}
