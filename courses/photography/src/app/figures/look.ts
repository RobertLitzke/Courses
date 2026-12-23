// The photography course's look: light through glass, on neutral grounds.
//
// - Both grounds are plain neutral grays, because the subject is tone and
//   color: nothing round a picture may tint it.
// - Dark (the darkroom, `dusk`) is for light on its way: cones, lenses, shutters.
// - Light (the gray card, `paper`) is for charts, dials and flat drawings.
// - The material is light. On the dark ground it is a soft amber beam that adds
//   up where it overlaps (`beam`), and glass has depth (`element`). On the card
//   it is the step wedge: tones and amounts go in cells of one stop each.
// - Lines: rays 1.2, marks 1.5, scales 1. No black outlines round shapes.
// - Colors keep COL's meanings: aperture teal, time rose, sensor violet, focus
//   and sharpness green, light amber, blur gray-blue. Words take the darker
//   CARD tint on the card and the paler GLOW tint in the dark.
// - A marquee shows the cause above and the picture it makes below, as a print.
// - Avoid tinted grounds, colored gradients, and glow on anything but light.

import { look } from '../../../../../models/diagram-art/src/look';
import { fade, ramp } from '../../../../../models/diagram-art/src/paint';
import { COL } from './kit';
import type { Ctx } from '../../../../../models/diagram-art/src/stage';

export const LOOK = look({
  paper: ['#e6e7e8', '#d2d4d6'],
  dusk: ['#3b3c3f', '#242528'],
  ink: COL.ink,
  soft: '#535961',
  cream: '#f3f1ec',
  pale: '#c3c5c9',
  grain: 0.42,
});

/** COL's meanings, dark enough for words on the gray card. */
export const CARD = { aperture: '#14666b', time: '#9c3a28', sensor: '#5a3f94', focus: '#2f6539', light: '#85520a' } as const;
/** The same, pale enough for words and lines in the dark. */
export const GLOW = { aperture: '#7ed0d3', time: '#f09c88', sensor: '#c0abea', focus: '#93d6a0', light: '#f7c676', blur: '#b9c4d4' } as const;

/** A mid-gray card (18% reflectance, linear light) `stops` from a right exposure, as the picture shows it. */
export const greyAt = (stops: number, reflects = 0.18): number => Math.min(1, reflects * 2 ** stops) ** (1 / 2.2);
/** That tone as a color. */
export const tone = (stops: number, reflects = 0.18): string => {
  const v = Math.round(greyAt(stops, reflects) * 255);
  return `rgb(${v},${v},${v})`;
};

/**
 * Light between two upright openings: `y` is the middle, `a` and `b` half the
 * height at each end. It adds to what is under it, brighter in its middle and
 * where it is narrow, with a fine ray along each edge.
 */
export function beam(c: Ctx, x0: number, a: number, x1: number, b: number, y: number, color: string, alpha = 1): void {
  if (Math.abs(x1 - x0) < 0.1) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  const dense = (half: number) => alpha * Math.min(0.42, 0.13 + 1.1 / (half + 4));
  for (const k of [1, 0.72, 0.42]) {
    c.beginPath();
    c.moveTo(x0, y - a * k); c.lineTo(x1, y - b * k); c.lineTo(x1, y + b * k); c.lineTo(x0, y + a * k);
    c.fillStyle = ramp(c, x0, 0, x1, 0, [[0, fade(color, dense(a))], [0.5, fade(color, dense((a + b) / 2))], [1, fade(color, dense(b))]]);
    c.fill();
  }
  c.strokeStyle = fade(color, 0.75 * alpha);
  c.lineWidth = 1.2;
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x0, y + s * a); c.lineTo(x1, y + s * b); c.stroke(); }
  c.restore();
}

/** A glass element from the side: half height `h`, its faces bulging by `left` and `right` (negative for hollow). */
export function element(c: Ctx, x: number, y: number, h: number, thick: number, left: number, right: number): void {
  c.save();
  const [l, r] = [x - thick / 2, x + thick / 2];
  c.beginPath();
  c.moveTo(l, y - h);
  c.quadraticCurveTo(l - left * 2, y, l, y + h);
  c.lineTo(r, y + h);
  c.quadraticCurveTo(r + right * 2, y, r, y - h);
  c.closePath();
  c.fillStyle = ramp(c, l - left, 0, r + right, 0, [[0, 'rgba(226,240,246,0.42)'], [0.22, 'rgba(170,196,208,0.14)'], [0.7, 'rgba(150,178,192,0.10)'], [1, 'rgba(226,240,246,0.34)']]);
  c.fill();
  c.strokeStyle = 'rgba(232,243,248,0.6)';
  c.lineWidth = 1;
  c.stroke();
  // The long highlight a window leaves down a polished face.
  c.beginPath();
  c.moveTo(l - left * 0.35 + 2.5, y - h * 0.78);
  c.quadraticCurveTo(l - left * 1.25 + 3, y - h * 0.4, l - left * 0.98 + 3, y - h * 0.1);
  c.strokeStyle = 'rgba(255,255,255,0.75)';
  c.lineWidth = 1.8;
  c.lineCap = 'round';
  c.stroke();
  c.restore();
}

/** An iris seen at a slant: a ring of teal blades round an opening `open` of its half height `h`. */
export function iris(c: Ctx, x: number, y: number, h: number, open: number, color: string, side: 'far' | 'near'): void {
  const flat = 0.24;
  const [from, to] = side === 'far' ? [Math.PI / 2, Math.PI * 1.5] : [-Math.PI / 2, Math.PI / 2];
  c.save();
  c.beginPath();
  c.ellipse(x, y, h * flat, h, 0, from, to);
  c.ellipse(x, y, open * flat, open, 0, to, from, true);
  c.closePath();
  c.fillStyle = ramp(c, 0, y - h, 0, y + h, [[0, side === 'near' ? '#3aa3a7' : '#176569'], [1, side === 'near' ? '#176a6e' : '#0f484b']]);
  c.fill();
  c.clip();
  c.strokeStyle = 'rgba(8,40,42,0.7)';
  c.lineWidth = 1;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    c.beginPath();
    c.moveTo(x + Math.cos(a) * open * flat, y + Math.sin(a) * open);
    c.lineTo(x + Math.cos(a + 0.6) * h * flat, y + Math.sin(a + 0.6) * h);
    c.stroke();
  }
  c.restore();
  c.beginPath();
  c.ellipse(x, y, open * flat, open, 0, from, to);
  c.strokeStyle = color;
  c.lineWidth = 1.5;
  c.stroke();
}
