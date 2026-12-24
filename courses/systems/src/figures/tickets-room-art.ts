// The night scene of tickets-room.ts: the fans' town along the top, a yard
// where they wait (or none, and a crowd at the door), the seat service with
// its eight windows, and the seats table nearest the eye. One light is one fan.

import { makeRng } from 'didactics/rng';
import { fade, glow, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import type { System } from './diagram';
import { LIT, LOOK, spark, streak, tower } from './look';

export const W = 400;
export const H = 400;
const SKY = 84;
/** The yard: rows of marked places, walked from the far end to the gate at the bottom left. */
const YARD = { x: 34, y: 112, w: 318, h: 124 };
const COLS = 60;
const ROWS = 21;
const PLACES = COLS * ROWS;
/** Milliseconds of the system's clock a unit of street takes. */
export const STEP_MS = 0.5;

type Pt = readonly [number, number];
export interface RoomScene {
  room: boolean;
  /** Time runs too fast to follow a light: none is drawn on the streets. */
  lapse: boolean;
  /** Places the line still has to move up, falling to 0. */
  slip: number;
  /** A request sent at `born` whose sender has given up. */
  stale: (born: number) => boolean;
  /** How lit each of the service's windows is. */
  windows: number[];
  /** Fixed small offsets, so a crowd is not a grid. */
  jitter: number[];
}

/** A place in the snaking line, 0 at the gate; it may lie between two places while the line moves up. */
function place(i: number): Pt {
  const row = Math.min(ROWS - 1, Math.floor(i / COLS));
  const along = Math.min(COLS - 1, i - row * COLS);
  const x = row % 2 ? COLS - 1 - along : along;
  return [YARD.x + 9 + x * 5.08, YARD.y + YARD.h - 8 - row * 5.5];
}
/** Where the `i`th of a crowd stands when there is no line: packed round the door, half a ring at a time. */
function mob(i: number, jitter: readonly number[]): Pt {
  const r = 5 + 3.6 * Math.sqrt(i);
  const a = 0.08 + ((i * 0.618034) % 1) * (Math.PI - 0.16);
  return [200 + r * Math.cos(a) * 1.18 + (jitter[i % 64] - 0.5) * 3, 262 - r * Math.sin(a) * 0.98 + (jitter[(i * 7) % 64] - 0.5) * 3];
}

const ROADS: Record<string, readonly Pt[]> = {
  'fans>room': [[200, SKY], [200, YARD.y]],
  'room>fans': [[374, YARD.y + YARD.h + 24], [374, SKY]],
  'room>seats': [[43, YARD.y + YARD.h - 4], [43, 268], [194, 268], [194, 284]],
  'seats>room': [[270, 306], [374, 306], [374, 260]],
  'fans>seats': [[200, SKY], [200, 284]],
  'seats>fans': [[270, 306], [374, 306], [374, SKY]],
  'seats>db': [[196, 322], [196, 350]],
  'db>seats': [[206, 350], [206, 322]],
};
const span = (pts: readonly Pt[]) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
export const streets = { length: (a: string, b: string) => Math.max(span(ROADS[`${a}>${b}`]), span(ROADS[`${b}>${a}`])) };

/** The point `d` along a road, and the way it runs there. */
function on(pts: readonly Pt[], d: number): [number, number, number, number] {
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= l || i === pts.length - 1) {
      const k = Math.min(1, d / l);
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, (b[0] - a[0]) / l, (b[1] - a[1]) / l];
    }
    d -= l;
  }
  return [0, 0, 0, 0];
}

function road(c: Ctx, pts: readonly Pt[], wide: number): void {
  c.lineJoin = 'miter';
  for (const [color, w] of [['rgba(168, 192, 226, 0.1)', wide + 4], ['#141f35', wide]] as const) {
    c.strokeStyle = color; c.lineWidth = w;
    c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  }
}

function ground(c: Ctx, room: boolean): void {
  c.fillStyle = ramp(c, 0, 0, 0, SKY, [[0, '#111b33'], [0.5, '#263c62'], [1, '#6f8fb5']]);
  c.fillRect(0, 0, W, SKY + 1);
  const rng = makeRng(23);
  // A town of small houses: the fans are at home, each with a lit window.
  for (let x = -6; x < W; ) { const [w, h] = [14 + rng() * 18, 9 + rng() * 16]; c.fillStyle = '#3a557d'; c.fillRect(x, SKY - h, w, h); x += w + 1; }
  for (let x = -4; x < W; ) {
    const [w, h] = [13 + rng() * 9, 7 + rng() * 8];
    const gap = x + w > 146 && x < 254;
    c.fillStyle = '#16233c';
    if (!gap) {
      c.fillRect(x, SKY - h, w, h);
      c.beginPath(); c.moveTo(x - 1, SKY - h); c.lineTo(x + w / 2, SKY - h - 5); c.lineTo(x + w + 1, SKY - h); c.fill();
      if (rng() < 0.7) { c.fillStyle = fade(LIT.request, 0.85); c.fillRect(x + w / 2 - 1.5, SKY - h + 2, 3, 3.4); }
    }
    x += w + 2;
  }
  c.fillStyle = ramp(c, 0, SKY, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
  c.fillRect(0, SKY, W, H - SKY);
  glow(c, 200, 300, 220, '#5277ad', 0.28, 0.7);
  // The avenue from town, broad enough for a crowd.
  c.fillStyle = '#141f35'; c.fillRect(150, SKY, 100, room ? YARD.y - SKY + 2 : 184);
  road(c, [[374, SKY], [374, 306], [262, 306]], 13);
  road(c, [[200, 318], [200, 352]], 24);
  if (room) {
    road(c, [[43, YARD.y + YARD.h], [43, 268], [194, 268], [194, 288]], 13);
    c.fillStyle = 'rgba(10, 16, 31, 0.72)'; c.fillRect(YARD.x, YARD.y, YARD.w, YARD.h);
    c.strokeStyle = 'rgba(180, 200, 230, 0.55)'; c.lineWidth = 1.3;
    c.strokeRect(YARD.x, YARD.y, YARD.w, YARD.h);
    c.fillStyle = 'rgba(180, 200, 230, 0.16)';
    for (let i = 0; i < PLACES; i++) { const [x, y] = place(i); c.fillRect(x - 0.6, y - 0.6, 1.2, 1.2); }
    // The gate, open a crack.
    c.fillStyle = '#141f35'; c.fillRect(37, YARD.y + YARD.h - 1, 13, 3);
  } else {
    c.strokeStyle = 'rgba(180, 200, 230, 0.2)'; c.lineWidth = 1; c.setLineDash([4, 5]);
    c.strokeRect(YARD.x, YARD.y, YARD.w, YARD.h); c.setLineDash([]);
  }
}

export function drawRoom(c: Ctx, art: Stage, sys: System, s: RoomScene): void {
  art.still(c, 'ground', (k) => ground(k, s.room), { key: s.room ? 1 : 0 });
  const seats = sys.part('seats');

  // Those who wait.
  const line = s.room ? sys.part('room').waiting : seats.waiting;
  if (line.length > 6 && !s.room) glow(c, 200, 236, Math.min(190, 40 + 4 * Math.sqrt(line.length)), LIT.error, 0.26, 0.8);
  const n = Math.min(PLACES, line.length);
  for (let i = n - 1; i >= 0; i--) {
    const [x, y] = s.room ? place(Math.min(PLACES - 1, i + s.slip)) : mob(i, s.jitter);
    if (!s.room && s.stale(line[i].born)) {
      // Given up and gone: only the request is left, and it still takes its turn.
      c.globalAlpha = 0.8; spark(c, x, y, 'error', 1.5); c.globalAlpha = 1;
    } else spark(c, x, y, 'busy', 1.75);
  }
  if (s.room) seats.waiting.slice(0, 40).forEach((_, i) => spark(c, 194 - (i % 10) * 6, 276 - Math.floor(i / 10) * 6, 'busy', 1.9));

  // Lights in the street, each with the streak of its speed.
  c.lineCap = 'round';
  // Fewer are drawn larger: a flood is a stream, a trickle can be followed one by one.
  const size = Math.max(0.55, Math.min(0.85, 0.85 - (sys.wires.length - 40) / 300));
  for (const w of s.lapse ? [] : sys.wires) {
    const pts = ROADS[`${w.from}>${w.to}`];
    const total = span(pts);
    const d = total - (w.arrive - sys.now) / STEP_MS;
    if (d < 0 || (w.what === 'error' && w.to === 'fans' && !s.room && w.key % 3)) continue;
    const [, , dx, dy] = on(pts, d);
    const wide = w.from === 'fans' ? (s.jitter[w.key % 64] - 0.5) * 84 * (s.room ? 1 : 1 - 0.8 * (d / total)) : 0;
    streak(c, [d, d - 9, d - 18, d - 26].filter((q) => q >= 0).map((q) => { const [a, b] = on(pts, q); return [a + wide, b]; }), dx, dy, LIT[w.what], size);
  }

  const warm = s.windows.reduce((a, b) => a + b, 0) / s.windows.length;
  glow(c, 200, 326, 120, LIT.busy, 0.5 * warm, 0.3);
  tower(c, { x: 130, y: 290, w: 132, h: 32, deep: 12, windows: s.windows });
  tower(c, { x: 150, y: 356, w: 100, h: 26, deep: 13, windows: [], color: '#7468a6', drum: true });
}
