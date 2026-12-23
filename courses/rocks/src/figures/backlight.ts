// Branch P, lesson 205: hunting agates with the low sun. A patch of beach
// gravel seen from where the reader stands, looking up the beach. The reader
// turns the sun round with a dial; light coming from ahead passes through
// the thin edges of the translucent agates and they glow, while opaque stones
// stay dark. With the sun behind, every stone is lit from the front and the
// agates look as dull as the rest. Tapping a stone picks it up.
//
// Glow is a rule of thumb, not optics: brightness = max(0, cos(sun angle))
// for an agate, where 0° is the sun straight ahead, low in the sky.
// A marquee: the beach is painted, the sun swings round it, and there is no
// guess: the reader finds the direction that makes agates stand out.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { stage, type Ctx } from '../../../../models/diagram-art/src/stage';
import { fade, glow as shineAt, mix, ramp, sweep, wander } from '../../../../models/diagram-art/src/paint';
import { dial, figure } from './kit';
import { words } from './art';

/** How strongly an agate glows with the sun at `deg` (0 ahead, 180 behind). */
export const glow = (deg: number): number => Math.max(0, Math.cos((deg * Math.PI) / 180));

const W = 400;
const H = 296;
const SEA = 92;
const SHORE = 118;
const OTHER = [
  ['basalt', '#4b4d55'], ['granodiorite', '#b5aea5'], ['greenstone', '#5b7d5c'], ['chert', '#96503f'],
  ['andesite', '#83848c'], ['quartzite', '#d8d0c2'], ['greywacke', '#77705f'], ['jasper', '#a63f2c'],
] as const;

interface Stone { x: number; y: number; rx: number; ry: number; turn: number; agate: boolean; name: string; fill: string; taken: boolean }

function beach(): Stone[] {
  const rng = makeRng(205);
  const out: Stone[] = [];
  // Rows of stones, small and close-set by the water, larger and wider apart at the reader's feet.
  let i = 0;
  for (let row = 0; row < 6; row++) {
    const y = SHORE + 15 + row * 24 + row * row * 1.5;
    const size = 7.5 + row * 1.9;
    const n = Math.round(W / (size * 2.75));
    for (let k = 0; k < n; k++, i++) {
      const agate = i % 11 === 6 && row > 0;
      const o = OTHER[(i * 5 + row) % OTHER.length];
      out.push({ x: ((k + 0.5) / n) * W + (rng() - 0.5) * size, y: y + (rng() - 0.5) * 9, rx: size * (0.95 + rng() * 0.3), ry: size * (0.62 + rng() * 0.2), turn: (rng() - 0.5) * 0.7, agate, name: agate ? 'agate' : o[0], fill: agate ? '#a08b74' : o[1], taken: false });
    }
  }
  return out;
}

export const backlightFigure = figure(['find'], (_ctx, t) => {
  let sun = 180;
  let found = 0;
  const stones = beach();
  const art = stage(W, H, draw, 0.55);
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  art.svg.append(g);

  function draw(c: Ctx): void {
    const a = (sun * Math.PI) / 180;
    const k = glow(sun);
    const [ahead, right] = [Math.cos(a), Math.sin(a)];
    const sx = W / 2 + right * 260;
    // Sky, sea and hills: gold when the sun is ahead, cool and even when it is behind.
    const warm = Math.max(0, ahead);
    c.fillStyle = ramp(c, 0, 0, 0, SEA, [[0, mix('#6f93b8', '#3f4273', warm)], [0.7, mix('#a9c3d2', '#d97f62', warm)], [1, mix('#cfdcdc', '#ffc874', warm)]]);
    c.fillRect(0, 0, W, SEA);
    if (ahead > -0.1) { shineAt(c, sx, SEA - 16, 130, '#ffe0a0', 0.9 * Math.min(1, ahead + 0.1)); c.fillStyle = fade('#fff6d8', Math.min(1, ahead * 3 + 0.3)); c.beginPath(); c.arc(sx, SEA - 16, 13, 0, 7); c.fill(); }
    const hill = wander(12, 60);
    const pts: [number, number][] = Array.from({ length: 41 }, (_, i) => [i * 10, SEA - 13 - hill(i * 10) * 9]);
    sweep(c, pts); c.lineTo(W, SEA); c.lineTo(0, SEA); c.closePath(); c.fillStyle = mix('#6b8494', '#5a3f5e', warm); c.fill();
    c.fillStyle = ramp(c, 0, SEA, 0, SHORE + 8, [[0, mix('#7fa3b5', '#e5a066', warm)], [1, mix('#5d8494', '#6f5a72', warm)]]);
    c.fillRect(0, SEA, W, SHORE + 8 - SEA);
    if (ahead > 0) for (let i = 0; i < 9; i++) { c.fillStyle = fade('#fff1c4', 0.75 * ahead); const w = 34 - i * 2 + ((i * 7) % 11); c.fillRect(sx - w / 2 + Math.sin(i * 2) * 6, SEA + 2 + i * 3, w, 1.4); }
    // Wet sand, with the light lying on it.
    const lap = wander(4, 40);
    const edge: [number, number][] = Array.from({ length: 41 }, (_, i) => [i * 10, SHORE + lap(i * 10) * 4]);
    sweep(c, edge); c.lineTo(W, H); c.lineTo(0, H); c.closePath();
    c.fillStyle = ramp(c, 0, SHORE, 0, H, [[0, mix('#a89a83', '#9a6d58', warm)], [1, mix('#c2b294', '#54404a', warm)]]);
    c.fill();
    sweep(c, edge); c.strokeStyle = fade('#ffffff', 0.7); c.lineWidth = 2; c.stroke();
    if (ahead > 0) shineAt(c, sx, SHORE + 20, 170, '#ffcf87', 0.4 * ahead, 0.5);

    for (const s of stones) {
      if (s.taken) continue;
      // The shadow falls away from the sun.
      c.save();
      c.translate(s.x - right * s.rx * 0.8, s.y + s.ry * 0.35 * Math.max(0, ahead) + ahead * s.ry * (ahead < 0 ? 1.05 : 0.8));
      c.fillStyle = fade('#22161f', 0.42);
      c.beginPath(); c.ellipse(0, 0, s.rx * (ahead < 0 ? 0.92 : 1.02), s.ry * (0.85 + 0.25 * Math.max(0, -ahead)), 0, 0, 7); c.fill();
      c.restore();
      const shine = s.agate ? k : 0;
      if (shine > 0.15) shineAt(c, s.x, s.y + 2, s.rx * 2.5, '#ffb347', 0.85 * shine, 0.8);
      c.save();
      c.translate(s.x, s.y);
      c.rotate(s.turn);
      // Lit on the side the sun is on; a stone against the light shows its dark side.
      const lit = mixHex(s.fill, '#fff1d6', 0.3);
      const dark = mixHex(s.fill, '#1c1420', 0.3 + 0.42 * Math.max(0, ahead));
      const body = c.createRadialGradient(right * s.rx * 0.5, -s.ry * (0.45 + 0.3 * Math.max(0, ahead)), 1, 0, 0, s.rx * 1.35);
      body.addColorStop(0, shine > 0.05 ? mix(lit, '#fff0b8', shine) : lit);
      body.addColorStop(0.55, mix(mixHex(s.fill, dark, 0.35 + 0.45 * Math.max(0, ahead)), '#ffa63d', shine));
      body.addColorStop(1, mix(dark, '#d9622b', shine * 0.9));
      c.fillStyle = body;
      c.beginPath(); c.ellipse(0, 0, s.rx, s.ry, 0, 0, 7); c.fill();
      if (shine > 0.05) {
        // Bands show as the light comes through.
        c.save(); c.beginPath(); c.ellipse(0, 0, s.rx, s.ry, 0, 0, 7); c.clip();
        for (let b = 0; b < 4; b++) { c.strokeStyle = fade(b % 2 ? '#fff2c2' : '#b5481c', 0.55 * shine); c.lineWidth = 1.5; c.beginPath(); c.ellipse(-s.rx * 0.2, s.ry * 0.3, s.rx * (0.3 + b * 0.28), s.ry * (0.28 + b * 0.27), 0, 0, 7); c.stroke(); }
        c.restore();
      }
      if (ahead > 0.1) { c.strokeStyle = fade('#ffe2ac', 0.7 * ahead); c.lineWidth = 1.3; c.beginPath(); c.ellipse(0, 0, s.rx - 0.6, s.ry - 0.6, 0, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
      c.restore();
    }
  }

  const paint = () => {
    const where = sun === 0 ? 'the sun is ahead, low over the water' : sun === 180 ? 'the sun is behind you' : Math.cos((sun * Math.PI) / 180) > 0.1 ? 'the sun is ahead, to one side' : Math.abs(sun - 180) >= 75 ? 'the sun is at your side' : 'the sun is behind, to one side';
    redraw(g, words(12, 24, `Agates found: ${found} of 3`, { as: 'title' }), words(12, 42, where, { as: 'note' }), ...stones.map((s) => {
      if (s.taken) return svg('ellipse', { cx: s.x, cy: s.y, rx: s.rx, ry: s.ry, fill: 'rgba(255,240,200,0.12)', stroke: '#ffe2ac', 'stroke-width': 2, 'stroke-dasharray': '4 3' });
      const reach = svg('ellipse', { cx: s.x, cy: s.y, rx: Math.max(13, s.rx + 2), ry: Math.max(12, s.ry + 4), fill: 'transparent', style: 'cursor:pointer', 'data-stone': s.name });
      reach.addEventListener('click', () => pick(s));
      return reach;
    }));
    art.paint();
  };

  const say = () => {
    const k = glow(sun);
    f.readout.textContent = k > 0.8
      ? 'With the low sun ahead, light passes through the agates and they glow; opaque stones stay dark. Tap the ones that glow.'
      : k > 0.3
        ? 'With the sun partly ahead, the agates glow a little. Turn to face it.'
        : 'Lit from behind you or from the side, every stone shows only its surface, and the agates look as dull as the rest.';
  };

  const pick = (s: Stone) => {
    if (s.agate) {
      s.taken = true;
      found++;
      f.readout.textContent = found >= 3 ? 'Three agates in the bag. A flashlight on a thin edge at home confirms each one.' : 'An agate: translucent, waxy and glowing at the edge.';
    } else {
      f.readout.textContent = `That one is ${s.name}: opaque, so no light comes through it.`;
    }
    paint();
    if (found >= 3) t.done();
  };

  const sunDial = dial('Sun, seen from you', {
    value: sun, step: 15, labels: ['ahead', 'right', 'behind', 'left'],
    show: (v) => (v === 0 ? 'straight ahead' : v === 180 ? 'behind you' : v < 180 ? `${v}° to the right` : `${360 - v}° to the left`),
    onInput: (v) => { sun = v; paint(); say(); }, color: 'light',
  });
  f.controls.append(sunDial.node);
  paint();
  say();
  return f.node;
});

/** A #rrggbb color part of the way to another. */
function mixHex(a: string, b: string, k: number): string {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k).toString(16).padStart(2, '0')).join('')}`;
}
