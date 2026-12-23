// Lesson 19: following a trail of indicator minerals up-ice to its source,
// as prospectors did to find diamond pipes. A map of glacial gravel with sample
// sites on a grid; ice flowed from the top right towards the bottom left. A
// hidden pipe at one site shed garnet and other indicator grains that the ice
// smeared out down-ice in a widening fan. Each site the reader samples shows
// how many indicator grains a bag of gravel holds. Done when the reader samples
// the pipe itself, within a budget of samples.
//
// Grains at a site: none up-ice of the pipe; down-ice, they fall off with
// distance along the flow (over about 4 sites) and spread sideways as the fan
// widens. A rule of thumb, not a model of glacial transport.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, guessFirst } from './kit';
import { frame, ink, soft, words } from './art';

export const COLS = 9;
export const ROWS = 5;
export const PIPE = { c: 6, r: 1 };
export const BUDGET = 14;
/** Unit vector of ice flow on the grid: towards the left and down. */
const FLOW = [-Math.SQRT1_2 * 1.2, Math.SQRT1_2 * 0.6];

/** Indicator grains in a bag of gravel from site (c, r). */
export function grains(c: number, r: number): number {
  const dx = c - PIPE.c;
  const dy = r - PIPE.r;
  const norm = Math.hypot(FLOW[0], FLOW[1]);
  const fx = FLOW[0] / norm;
  const fy = FLOW[1] / norm;
  const along = dx * fx + dy * fy;
  const across = Math.abs(-dx * fy + dy * fx);
  if (along < -0.2) return 0;
  const width = 0.6 + along * 0.35;
  const n = 60 * Math.exp(-Math.max(0, along) / 4) * Math.exp(-((across / width) ** 2));
  return Math.round(n);
}

const W = 400;
const H = 262;

export const trailFigure = figure(['find'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  const sampled = new Map<string, number>();
  let found = false;
  let started = false;
  const x0 = 36;
  const y0 = 80;
  const dx = 41;
  const dy = 41;

  const paint = () => {
    const px = x0 + PIPE.c * dx;
    const py = y0 + PIPE.r * dy;
    const parts: SVGElement[] = [
      svg('rect', { x: 10, y: 54, width: 380, height: 200, rx: 10, fill: '#dfd2b4' }),
      ink(12, 24, 'Bags of glacial gravel', { as: 'title' }),
      ink(388, 24, `${BUDGET - sampled.size} bags left`, { anchor: 'end' }),
      soft(388, 44, 'the ice flowed this way', { anchor: 'end' }), svg('path', { d: 'M232,34 L205,47.5 m2,-8 l-3,9 l9,1', fill: 'none', stroke: '#4f86a3', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
    ];
    // The scratches the ice left, all along its flow.
    for (let k = 0; k < 13; k++) { const [x, y] = [70 + ((k * 97) % 300), 66 + ((k * 53) % 150)]; parts.push(svg('path', { d: `M${x},${y} l-40,20`, stroke: '#4f86a3', 'stroke-width': 2, opacity: 0.28, 'stroke-linecap': 'round' })); }
    // Once found, the whole trail shows: a fan widening down-ice from the pipe.
    if (found) {
      const [ux, uy] = FLOW.map((v) => v / Math.hypot(FLOW[0], FLOW[1]));
      const at = (along: number, side: number) => { const w = side * 1.35 * (0.6 + along * 0.35); return `${(px + (ux * along - uy * w) * dx).toFixed(1)},${(py + (uy * along + ux * w) * dy).toFixed(1)}`; };
      parts.push(svg('clipPath', { id: 'trail-map' }, svg('rect', { x: 10, y: 54, width: 380, height: 200, rx: 10 })), svg('path', { d: `M${at(-0.3, 1)} L${at(9, 1)} L${at(9, -1)} L${at(-0.3, -1)} Z`, fill: COL.garnet, opacity: 0.16, 'clip-path': 'url(#trail-map)' }));
    }
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const key = `${c},${r}`;
        const cx = x0 + c * dx;
        const cy = y0 + r * dy;
        const n = sampled.get(key);
        const site = svg('circle', {
          cx, cy, r: n === undefined ? 8 : 9 + Math.sqrt(n) * 1.25,
          fill: n === undefined ? '#fffaf0' : n === 0 ? '#b3a78c' : COL.garnet,
          stroke: n === undefined ? '#7d6f55' : COL.ink, 'stroke-width': 1.4, 'data-site': key, style: 'cursor:pointer',
        });
        const reach = svg('rect', { x: cx - dx / 2, y: cy - dy / 2, width: dx, height: dy, fill: 'transparent', style: 'cursor:pointer' });
        reach.addEventListener('click', () => sample(c, r));
        parts.push(reach);
        site.addEventListener('click', () => sample(c, r));
        parts.push(site);
        if (n !== undefined) parts.push(words(cx, cy + 4.5, String(n), { edge: 'none', anchor: 'middle', color: n > 0 ? '#ffffff' : COL.ink }));
      }
    }
    if (found) parts.push(svg('circle', { cx: px, cy: py, r: 23, fill: 'none', stroke: COL.good, 'stroke-width': 4 }), words(px + 19, py - 17, 'the pipe', { as: 'title', color: COL.good, edge: '#dfd2b4' }));
    redraw(g, ...parts);
  };

  const sample = (c: number, r: number) => {
    if (!started || found) return;
    const key = `${c},${r}`;
    if (sampled.has(key)) return;
    if (sampled.size >= BUDGET) {
      f.readout.textContent = 'Out of bags. The trail is in the counts you have: follow the rising numbers up-ice. Press Start again to retry.';
      return;
    }
    const n = grains(c, r);
    sampled.set(key, n);
    if (c === PIPE.c && r === PIPE.r) {
      found = true;
      f.readout.textContent = `${n} grains, and nothing up-ice of here: this is the source, a pipe of diamond-bearing rock under the gravel.`;
      t.done();
    } else if (n === 0) {
      f.readout.textContent = 'No indicator grains here: off the trail, or up-ice of its source.';
    } else {
      f.readout.textContent = `${n} indicator grains in the bag. The count rises towards the source, up-ice.`;
    }
    paint();
  };

  const restart = document.createElement('button');
  restart.className = 'chip';
  restart.type = 'button';
  restart.textContent = 'Start again';
  restart.onclick = () => { sampled.clear(); found = false; started = true; f.readout.textContent = 'Tap a site to sample its gravel.'; paint(); };
  f.controls.append(restart);
  paint();
  guessFirst(t, f, {
    ask: 'A bag of gravel here holds garnets from a diamond pipe. Where should the next bag come from?',
    options: ['Up-ice, the way the ice came from', 'Down-ice, the way it went', 'Anywhere nearby'],
    answer: 0,
    why: [
      'Ice carries stones away from their source in the direction it flows, so the source lies up-ice.',
      'Down-ice the grains thin out; the source is the other way.',
      'The grains were carried in one direction, so sampling at random wastes bags.',
    ],
    sliders: [],
    hidden: [restart],
    after: () => { started = true; f.readout.textContent = 'Tap a site to sample its gravel. Ice flowed from top right to bottom left.'; sample(1, 3); },
  });
  return f.node;
});
