// Stable and unstable air: what the reader should work out is that a nudged
// bubble always cools the same way, and it is the air around it that decides
// whether it ends up warmer and climbs, or colder and sinks back. A cork held
// under water and a weight on a spring say the same thing beside it.

import { DRY_RATE } from '../../core/air';
import { el, svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { polyline, redraw } from './draw';
import { COL, animate, figure, slider, type FigureFactory } from './kit';
import { along, sheetCloud } from './layer-art';
import { INK, LOOK, bands, heap } from './look';
import { gust } from './storm-art';

const [orange, violet, blue] = [LOOK.deep(COL.parcel), LOOK.deep(COL.env), LOOK.deep(COL.blue)];

/** A spring standing on `y0`, its top at `y1`. */
const spring = (x: number, y0: number, y1: number) => polyline([[x, y0], ...Array.from({ length: 14 }, (_, i): [number, number] => [x + (i % 2 ? 9 : -9), y0 + ((y1 - y0) * (i + 0.5)) / 14]), [x, y1]], INK.ink, 2);
/** The weight on it, standing on `y`, or its outline where it was lifted to. */
const weight = (x: number, y: number, ghost = false) => svg('path', { d: `M${x - 15},${y}L${x - 11},${y - 17}H${x + 11}L${x + 15},${y}Z`, fill: ghost ? 'none' : COL.parcel, stroke: ghost ? orange : INK.ink, 'stroke-width': 1.3, ...(ghost ? { 'stroke-dasharray': '3 3' } : {}) });
/** A cork centered at `y`, or its outline where it was held. */
const cork = (x: number, y: number, ghost = false) => svg('g', {}, svg('rect', { x: x - 13, y: y - 8, width: 26, height: 16, rx: 4, fill: ghost ? 'none' : COL.parcel, stroke: ghost ? orange : INK.ink, 'stroke-width': 1.3, ...(ghost ? { 'stroke-dasharray': '3 3' } : {}) }), ...(ghost ? [] : [line(x - 6, y - 7, x - 6, y + 7, '#ffffff', 1.4, { opacity: 0.7 })]));
const pool = (x: number, y0: number, y1: number, half: number) => [
  svg('rect', { x: x - half, y: y0, width: half * 2, height: y1 - y0, fill: '#8fb4e4' }), svg('rect', { x: x - half, y: y0, width: half * 2, height: 5, fill: '#dcebfb' }),
  svg('path', { d: `M${x - half},${y0 - 7}V${y1}H${x + half}V${y0 - 7}`, fill: 'none', stroke: INK.ink, 'stroke-width': 2, 'stroke-linejoin': 'round' }),
];
const bubble = (x: number, y: number, r: number, ghost = false) => svg('circle', { cx: x, cy: y, r, fill: ghost ? '#ffffff' : '#ffcfae', 'fill-opacity': 1, stroke: orange, 'stroke-width': ghost ? 1.4 : 2.2, ...(ghost ? { 'stroke-dasharray': '3 3' } : {}) });

export const stabilityDiagram: FigureFactory = () => {
  const [W, H, HIGH, LOW] = [400, 316, 100, 176];
  const d = LOOK.still(W, H);
  const panel = (ox: number, unstable: boolean): (SVGElement | null)[] => {
    const [bx, ax, mid] = [ox + 46, ox + 80, ox + 100];
    return [
      LOOK.ink(mid, 26, unstable ? 'Unstable' : 'Stable', { as: 'title', anchor: 'middle' }),
      LOOK.ink(mid, 45, `air cools ${unstable ? 12 : 5} °C per km`, { anchor: 'middle', color: violet }),
      unstable ? gust(bx, HIGH - 24, bx, HIGH - 50, orange, 6) : null,
      line(ox + 14, LOW, ox + 188, LOW, INK.soft, 1, { 'stroke-dasharray': '3 4' }), line(ox + 14, HIGH, ox + 188, HIGH, INK.soft, 1, { 'stroke-dasharray': '3 4' }),
      line(bx, LOW - 20, bx, HIGH + 22, orange, 1.4, { 'stroke-dasharray': '3 3' }),
      bubble(bx, LOW, 18, true), LOOK.ink(bx, LOW + 5, '20°', { anchor: 'middle', color: orange }),
      bubble(bx, HIGH, 20), LOOK.ink(bx, HIGH + 5, '10°', { as: 'title', anchor: 'middle', color: orange }),
      LOOK.ink(ax, LOW - 6, 'air around 20 °C', { color: violet }), LOOK.ink(ax, HIGH - 6, `air around ${unstable ? 8 : 15} °C`, { color: violet }),
      LOOK.soft(ax, (HIGH + LOW) / 2 + 2, 'nudged up 1 km'),
      unstable ? null : gust(bx + 28, HIGH + 8, bx + 28, HIGH + 36, blue, 6),
      LOOK.ink(mid, 218, unstable ? '2° warmer: keeps rising' : '5° colder: sinks back', { anchor: 'middle', color: unstable ? orange : blue }),
      ...(unstable
        ? [...pool(mid, 242, 304, 40), cork(mid, 293, true), cork(mid, 244), gust(mid + 24, 298, mid + 24, 262, INK.ink, 4)]
        : [line(mid - 34, 304, mid + 34, 304, INK.ink, 2.5), spring(mid, 304, 270), weight(mid, 250, true), weight(mid, 270), gust(mid + 28, 236, mid + 28, 268, INK.ink, 4)]),
    ];
  };
  d.svg.append(
    svg('rect', { x: 0, y: 0, width: 200, height: H, fill: COL.warm, opacity: 0.1 }), svg('rect', { x: 200, y: 0, width: 200, height: H, fill: COL.cold, opacity: 0.22 }),
    ...[...panel(0, true), ...panel(200, false)].filter((n): n is SVGElement => n !== null),
  );
  return { node: d.node };
};

// ---- Nudge a bubble -------------------------------------------------------------------------

/** The figure's air, from unstable (-1) to stable (1), as how fast it cools with height in °C per km. Below zero it warms with height. */
const DRY_PER_KM = DRY_RATE * 1000;
const lapseOf = (stability: number) => (stability < 0 ? DRY_PER_KM - stability * 3 : DRY_PER_KM - stability * 13);
const [TOP, START_C] = [130, 15];
const read = (c: number) => c.toFixed(1).replace('-', '−');
const M_PER_UNIT = 1500 / TOP;

export const nudgeFigure = figure(['both'], (ctx, t) => {
  const [W, H, GROUND, REST, BX, TX] = [400, 268, 228, 176, 276, 84];
  const f = LOOK.frame(W, H, 4);
  let stability = -0.6;
  let z = 0;
  let v = 0;
  let running = false;
  let ended: 'heap' | 'back' | 'stays' | null = null;
  const tried = { stable: false, unstable: false };
  const still = svg('g');
  const cloud = svg('g');
  const live = svg('g');
  f.svg.append(bands(W, GROUND), cloud, svg('rect', { x: 0, y: GROUND, width: W, height: H - GROUND, fill: COL.ground }), still, live);
  const kind = () => (stability < -0.05 ? 'unstable' : stability > 0.05 ? 'stable' : 'neutral');
  const paintAir = () => {
    const k = kind();
    redraw(still,
      LOOK.ink(12, 26, `${k[0].toUpperCase()}${k.slice(1)} air`, { as: 'title' }),
      ...(k === 'stable' ? [line(TX - 46, GROUND, TX + 46, GROUND, INK.ink, 3)] : pool(TX, 62, GROUND, 40)),
      LOOK.cream(12, GROUND + 24, k === 'unstable' ? 'a cork held under water' : k === 'stable' ? 'a weight on a spring' : 'a float in still water'),
      LOOK.cream(BX, GROUND + 24, 'a bubble of air', { anchor: 'middle' }),
      line(190, REST, 392, REST, INK.soft, 1.1, { 'stroke-dasharray': '4 4' }), LOOK.soft(392, REST + 15, 'start', { anchor: 'end' }),
    );
  };
  const paintBubble = () => {
    const k = kind();
    const y = REST - z;
    const m = z * M_PER_UNIT;
    // The bubble cools at the dry rate as it climbs; the air around it at the day's own rate.
    const [mine, theirs] = [START_C - DRY_RATE * m, START_C - lapseOf(stability) * (m / 1000)];
    const wide = ended === 'heap' ? 58 : 20;
    redraw(live,
      ...(k === 'stable' ? [spring(TX, GROUND, 150 - z), weight(TX, 150 - z)] : [cork(TX, k === 'unstable' ? Math.max(64, GROUND - 14 - z * 1.2) : 140 - z)]),
      bubble(BX, y, 12),
      LOOK.ink(BX - wide, y - 20, 'bubble', { anchor: 'end', color: orange }), LOOK.ink(BX - wide, y - 5, `${read(mine)} °C`, { anchor: 'end', color: orange }),
      LOOK.ink(BX + wide, y - 20, 'air around', { color: violet }), LOOK.ink(BX + wide, y - 5, `${read(theirs)} °C`, { color: violet }),
      ended === 'heap' ? null : LOOK.ink(BX, y + 34, mine > theirs + 0.05 ? 'warmer, so lighter' : mine < theirs - 0.05 ? 'colder, so heavier' : 'the same', { anchor: 'middle' }),
    );
  };
  const end = (how: 'heap' | 'back' | 'stays', at: number, say: string) => {
    running = false;
    ended = how;
    z = at;
    f.readout.textContent = say;
  };
  animate(f.node, ctx, (dt) => {
    if (!running) return;
    const a = (stability < 0 ? -stability * 9 * z : -stability * 9 * z) - (stability < -0.05 ? 0 : 1.6 * v);
    v += a * dt * 7;
    z += v * dt * 7;
    if (kind() === 'unstable' && z > TOP) {
      end('heap', TOP, 'Unstable air: the air around cools faster with height than the bubble, so the nudged bubble stays warmer than its neighbors and rises on its own until it is a heap of cloud.');
      redraw(cloud, heap(BX, 118, 92, 44, 4));
      tried.unstable = true;
    } else if (kind() === 'neutral' && Math.abs(v) < 0.4) {
      end('stays', z, 'Neutral air: the air around cools just as fast as the bubble, so the bubble is never warmer or colder than its neighbors. It stays wherever it is put.');
    } else if (kind() === 'stable' && Math.abs(v) < 0.4 && Math.abs(z) < 1 && dt > 0) {
      end('back', 0, 'Stable air: the air around cools more slowly than the bubble, so the nudged bubble is soon colder and sinks back. Only a whole layer cooled together makes cloud: a flat sheet.');
      redraw(cloud, sheetCloud(along(176, 404, (x) => 72 + Math.sin(x / 26) * 1.5, 12), along(176, 404, () => 94, 12), 0.5), LOOK.ink(392, 60, 'cool a whole layer: a flat sheet', { anchor: 'end' }));
      tried.stable = true;
    }
    paintBubble();
    if (t.goal === 'both' && tried.stable && tried.unstable) t.done();
  });
  const reset = () => { z = 0; v = 0; ended = null; redraw(cloud); };
  const nudge = el('button.btn.btn-small', { type: 'button' }, 'Nudge the bubble up');
  nudge.addEventListener('click', () => {
    reset();
    z = 6;
    v = 6;
    running = true;
    f.readout.textContent = 'Watch where it goes…';
  });
  f.controls.append(
    slider('Air', -1, 1, 0.05, stability, (s) => `${s < -0.05 ? 'unstable' : s > 0.05 ? 'stable' : 'neutral'}: the air around ${lapseOf(s) >= 0 ? `cools ${lapseOf(s).toFixed(1)} °C` : `warms ${(-lapseOf(s)).toFixed(1)} °C`} per km`, (s) => { stability = s; running = false; reset(); paintAir(); paintBubble(); }, 'env').node,
    nudge,
  );
  paintAir();
  paintBubble();
  f.readout.textContent = 'Set the air, then nudge the bubble.';
  return f.node;
});
