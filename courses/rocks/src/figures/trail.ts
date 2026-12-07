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
import { label, line, redraw } from 'didactics/draw';
import { COL, figure, frame, guessFirst } from './kit';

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
const H = 250;

export const trailFigure = figure(['find'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  const sampled = new Map<string, number>();
  let found = false;
  let started = false;
  const x0 = 30;
  const y0 = 50;
  const dx = 38;
  const dy = 38;

  const paint = () => {
    const parts: SVGElement[] = [
      svg('rect', { x: 12, y: 32, width: 336, height: 196, rx: 8, fill: '#e9e4d6', stroke: COL.ink }),
      label(16, 18, 'Glacial gravel: bags of indicator grains', { bold: true }),
    ];
    // Ice-flow arrows.
    for (const [ax, ay] of [[335, 64], [240, 102], [335, 140], [160, 178]]) {
      parts.push(line(ax, ay, ax - 30, ay + 12, '#9ab6c8', 2), svg('path', { d: `M${ax - 30},${ay + 12} l9,0 l-4,-7 Z`, fill: '#9ab6c8' }));
    }
    parts.push(label(356, 48, 'ice', { size: 'small', soft: true }), label(356, 62, 'flowed', { size: 'small', soft: true }), label(356, 76, 'this way', { size: 'small', soft: true }));
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const key = `${c},${r}`;
        const cx = x0 + c * dx;
        const cy = y0 + r * dy;
        const n = sampled.get(key);
        const site = svg('circle', {
          cx, cy, r: n === undefined ? 5 : 6 + Math.sqrt(n) * 1.6,
          fill: n === undefined ? '#fff' : n === 0 ? '#c9c4b6' : COL.garnet,
          'fill-opacity': n === undefined ? 1 : 0.8,
          stroke: COL.ink, 'stroke-width': 0.8, 'data-site': key, style: 'cursor:pointer',
        });
        site.addEventListener('click', () => sample(c, r));
        parts.push(site);
        if (n !== undefined) parts.push(label(cx, cy + 4, String(n), { size: 'small', anchor: 'middle', fill: n > 20 ? '#fff' : COL.ink }));
      }
    }
    if (found) parts.push(svg('circle', { cx: x0 + PIPE.c * dx, cy: y0 + PIPE.r * dy, r: 16, fill: 'none', stroke: COL.good, 'stroke-width': 3 }));
    parts.push(label(356, 140, 'bags left', { size: 'small', soft: true }), label(356, 156, String(BUDGET - sampled.size), { bold: true }));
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
