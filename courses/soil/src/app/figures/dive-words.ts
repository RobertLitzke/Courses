// The names on the dive, each on its own thing and only at the sizes where it
// can be made out; the seedling that shows what the root is getting; and the
// plain picture for a page without WebGL.

import { SIZE } from '../../core/rhizosphere';
import { mix, ramp } from '../../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../../models/diagram-art/src/stage';
import type { Camera } from './dive-life';
import { AIR, burrowY, CROWN, HAIRS, hairY, inPore, PORE, rootAt, ROOT, rootLengths, SURFACE, threadAt, trackX } from './dive-place';

/** The small dark plate the seedling stands on. */
export const PLATE = { x: 326, y: 10, w: 64, h: 98 } as const;

/** The end of the taproot's first length. */
const TAP = ((): readonly [number, number] => { const l = rootLengths()[3]; return [l[3], l[4]]; })();

export interface Name { text: string; x: number; y: number; px: number; py: number; end: boolean }
/** A name: the point in the soil (µm), the closest and widest views it shows in, and where the word stands from it. */
type Tag = [text: string, at: readonly [number, number], from: number, to: number, dx: number, dy: number];

export function namesFor(cam: Camera, seen: { worm: number; nematode: number; grazers: boolean; first: boolean; amoeba: { x: number; y: number; size: number } }): Name[] {
  const tags: Tag[] = [
    ['roots', TAP, 60_000, 240_001, -34, -20],
    ['earthworm', [seen.worm - 50_000, burrowY(seen.worm - 50_000)], 60_000, 240_001, 22, 34],
    ['fine root', [rootAt(3000), 3000], 6500, 60_000, 30, -22],
    ['crumb', [6600, -6400], 6500, 45_000, 16, 28],
    ['root', [rootAt(500), 500], 1100, 6500, -34, -34],
    ['root hair', [-50, hairY(HAIRS[1], -50)], 170, 700, 26, -26],
    ['root hairs', [250, hairY(HAIRS[0], 250)], 1100, 4000, 30, 26],
    ['sand', [592, -1520], 2400, 6500, 24, -24],
    ['fungal thread', threadAt(98), 170, 700, 20, 30],
    ['air', [AIR.x + 20, AIR.y - 8], 200, 520, 40, 12],
    ['clay', [-3.3, 0.9], 11, 30, 24, -26],
    ['wall of the root hair', [0.6, hairY(HAIRS[0], 0.6) + 5.85], 11, 30, 16, 44],
  ];
  if (seen.first) tags.push(['bacterium', [1.5, -1.1], 11, 24, 30, -34]);
  if (seen.grazers) {
    tags.push(['amoeba', [seen.amoeba.x, seen.amoeba.y + seen.amoeba.size * 0.3], 90, 700, 20, -30]);
    const y = seen.nematode + SIZE.nematode.long * 0.45;
    tags.push(['nematode', [trackX(y), y], 260, 3500, 26, 18]);
  }
  const k = cam.w / cam.view;
  const out: Name[] = [];
  for (const [text, [x, y], from, to, dx, dy] of tags) {
    if (cam.view < from || cam.view > to) continue;
    const [px, py] = [cam.w / 2 + (x - cam.x) * k, cam.h / 2 - (y - cam.y) * k];
    if (px < 8 || px > cam.w - 8 || py < 60 || py > cam.h - 34) continue;
    // Behind the seedling's plate there is nothing to point at.
    if (px > PLATE.x - 6 && py < PLATE.y + PLATE.h + 6) continue;
    const half = text.length * 6.8;
    const end = dx < 0 || px + dx + half > cam.w - 8;
    const at = { text, px, py, x: end ? px - Math.abs(dx) : px + dx, y: py + dy, end };
    // Clear of the seedling and of the names already set.
    if (at.x + (end ? 0 : half) > PLATE.x - 4 && at.y < PLATE.y + PLATE.h + 16) continue;
    if (at.y < 62 || at.y > cam.h - 36) at.y = py - dy;
    if (out.some((o) => Math.abs(o.y - at.y) < 15 && Math.abs(o.x - at.x) < 90)) continue;
    out.push(at);
  }
  return out;
}

/** The plant the root belongs to, on its plate: green while the root gets its nitrogen, yellow from the oldest leaves up when it does not. Seen from far enough out, its stem stands on the bed too. */
export function seedling(c: Ctx, green: number, cam: Camera): void {
  const leafs = (x: number, y: number, s: number) => {
    const tone = (old: number) => { const g = Math.max(0, Math.min(1, (green - old * 0.75 + 0.1) * 1.9)); return [mix('#c9a63c', '#5fa03c', g), mix('#efd571', '#a6d667', g)] as const; };
    const droop = (1 - green) * 0.34;
    c.lineCap = 'round';
    c.strokeStyle = mix('#b9a24a', '#79b050', green); c.lineWidth = 2.4 * s;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 1.5 * s, y - 22 * s, x, y - 44 * s); c.stroke();
    // Oldest pair first, the newest at the top.
    [[12, 17, 0.9, 0.12], [25, 16, 0.55, 0.5], [37, 12, 0.18, 0.85]].forEach(([up, long, old, lift]) => {
      for (const d of [-1, 1]) {
        c.save();
        c.translate(x + 0.6 * s, y - up * s);
        c.rotate(d * (-lift + droop * (0.5 + old)));
        c.scale(d * s, s);
        const [dark, pale] = tone(old);
        const g = c.createLinearGradient(0, -5, 0, 5);
        g.addColorStop(0, pale); g.addColorStop(0.55, dark); g.addColorStop(1, dark);
        c.fillStyle = g;
        c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(long * 0.3, -7.5, long * 0.8, -6, long, 0); c.bezierCurveTo(long * 0.75, 5, long * 0.3, 5, 0, 0); c.fill();
        c.strokeStyle = 'rgba(255,255,230,0.35)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(1, 0); c.lineTo(long * 0.9, -0.4); c.stroke();
        c.restore();
      }
    });
  };
  if (cam.view > 60_000) {
    const k = cam.w / cam.view;
    c.save();
    c.globalAlpha = Math.min(1, (cam.view - 60_000) / 60_000);
    leafs(cam.w / 2 + (CROWN - cam.x) * k, cam.h / 2 - (SURFACE + 1500 - cam.y) * k, 0.75);
    c.restore();
  }
  c.save();
  const { x, y, w, h } = PLATE;
  c.beginPath(); c.roundRect(x, y, w, h, 9);
  c.fillStyle = 'rgba(20,16,10,0.72)'; c.fill();
  c.strokeStyle = 'rgba(248,240,216,0.28)'; c.lineWidth = 1; c.stroke();
  c.clip();
  leafs(x + w / 2, y + 62, 1.05);
  c.fillStyle = ramp(c, 0, y + 60, 0, y + 66, [[0, '#6b4a2c'], [1, 'rgba(60,40,24,0)']]);
  c.fillRect(x, y + 61, w, 6);
  c.restore();
}

/** The same place drawn plainly, where the page has no WebGL. */
export function flat(c: Ctx, cam: Camera, lamp: number): void {
  const k = cam.w / cam.view;
  const X = (x: number) => cam.w / 2 + (x - cam.x) * k;
  const Y = (y: number) => cam.h / 2 - (y - cam.y) * k;
  c.fillStyle = '#4a3220';
  c.fillRect(0, 0, cam.w, cam.h);
  if (cam.view < 9000) {
    c.fillStyle = '#17323c';
    c.beginPath();
    for (let i = 0; i <= 90; i++) {
      const a = (i / 90) * 6.2832;
      let r = 2;
      while (r > 0.3 && inPore(PORE.x + Math.cos(a) * r * PORE.w, PORE.y + Math.sin(a) * r * PORE.h) < 0) r -= 0.03;
      c.lineTo(X(PORE.x + Math.cos(a) * r * PORE.w), Y(PORE.y + Math.sin(a) * r * PORE.h));
    }
    c.fill();
    c.fillStyle = '#3b4746'; c.beginPath(); c.ellipse(X(AIR.x), Y(AIR.y), AIR.w * k, AIR.h * k, 0, 0, 7); c.fill();
  }
  c.lineCap = 'round';
  c.strokeStyle = mix('#7a6647', '#ffe2a8', lamp);
  if (cam.view > 9000) for (const [x1, y1, r, x2, y2] of rootLengths()) { c.lineWidth = Math.max(0.7, 2 * r * k); c.beginPath(); c.moveTo(X(x1), Y(y1)); c.lineTo(X(x2), Y(y2)); c.stroke(); }
  else for (const h of HAIRS) { c.lineWidth = SIZE.hair.wide * k; c.beginPath(); for (let x = ROOT.x; x < 300; x += 6) c.lineTo(X(x), Y(hairY(h, x))); c.stroke(); }
  c.lineWidth = Math.max(1, SIZE.root.wide * k);
  c.beginPath();
  for (let i = 0; i <= 60; i++) { const y = cam.y + (i / 60 - 0.5) * Math.min(cam.view * 1.1, 80_000); c.lineTo(X(rootAt(y)), Y(y)); }
  c.stroke();
}
