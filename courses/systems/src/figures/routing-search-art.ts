// The night map of routing-search.ts: blocks between streets, two motorways,
// and the junctions a search has settled, lit as it reaches them.

import { glowStroke } from '../../../../models/diagram-art/src/lines';
import { fade, glow, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { COLS, ROWS, type Graph, type Route } from './routing';
import { LIT, LOOK, TONE } from './look';

export const W = 400;
export const H = 336;
/** The map's junctions are laid out 480 wide; the drawing is 400. */
export const K = 0.835;
export const at = (g: Graph, v: number): [number, number] => [4 + g.nodes[v].x * K, 6 + g.nodes[v].y * K];
/** Where the map ends and the tally starts. */
export const FOOT = 246;

function city(c: Ctx, g: Graph): void {
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, '#152038'], [0.7, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
  c.fillRect(0, 0, W, H);
  // Blocks of houses fill the ground between the junctions, no two quite alike.
  for (let r = 0; r < ROWS - 1; r++) for (let q = 0; q < COLS - 1; q++) {
    const v = r * COLS + q;
    const ring = [v, v + 1, v + COLS + 1, v + COLS].map((i) => at(g, i));
    const [mx, my] = [0, 1].map((k) => ring.reduce((s, p) => s + p[k], 0) / 4);
    c.fillStyle = `rgba(120, 146, 186, ${(0.07 + 0.05 * ((q * 7 + r * 13) % 5) / 4).toFixed(3)})`;
    c.beginPath();
    ring.forEach(([x, y], i) => { const [px, py] = [mx + (x - mx) * 0.72, my + (y - my) * 0.72]; if (i) c.lineTo(px, py); else c.moveTo(px, py); });
    c.closePath(); c.fill();
  }
  c.lineCap = 'round';
  for (const fast of [false, true]) for (const e of g.edges.filter((x) => x.fast === fast)) {
    const [a, b] = [at(g, e.a), at(g, e.b)];
    const lay = (color: string, w: number) => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); };
    if (fast) { lay('#0f1830', 9); lay('#7f93b5', 5.4); lay('#1a2744', 1.4); } else lay('rgba(150, 172, 208, 0.42)', 1.6);
  }
}

export function drawMap(c: Ctx, art: Stage, g: Graph, r: Route, shown: number): void {
  art.still(c, 'city', (k) => city(k, g));
  // Roads between two settled junctions, then the junctions, the newest brightest.
  const when = new Map(r.settled.slice(0, shown).map((v, i) => [v, i]));
  c.lineCap = 'round';
  g.edges.forEach((e) => {
    const [i, j] = [when.get(e.a), when.get(e.b)];
    if (i === undefined || j === undefined || r.side[i] !== r.side[j]) return;
    c.strokeStyle = fade(r.side[i] ? TONE.cream : LIT.busy, 0.5); c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(...at(g, e.a)); c.lineTo(...at(g, e.b)); c.stroke();
  });
  const done = shown >= r.settled.length;
  for (let i = 0; i < shown; i++) {
    const [x, y] = at(g, r.settled[i]);
    const hue = r.side[i] ? '#dfe8f6' : LIT.busy;
    const fresh = done ? 0 : Math.max(0, 1 - (shown - i) / 9);
    glow(c, x, y, 13 + 9 * fresh, hue, 0.26 + 0.5 * fresh);
    c.fillStyle = hue; c.strokeStyle = '#131d33'; c.lineWidth = 1.2;
    c.beginPath(); c.arc(x, y, 4.3 + 1.4 * fresh, 0, 7); c.fill(); c.stroke();
  }
  if (done && r.path.length) {
    c.beginPath(); r.path.forEach((v, i) => (i ? c.lineTo(...at(g, v)) : c.moveTo(...at(g, v))));
    glowStroke(c, LIT.answer, 3.4);
  }
  // The tally stands on quiet ground.
  c.fillStyle = 'rgba(12, 19, 35, 0.45)'; c.fillRect(0, FOOT, W, H - FOOT);
}
