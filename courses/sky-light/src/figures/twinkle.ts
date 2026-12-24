// Lesson 5, Why stars twinkle and planets don't: how a turbulent layer bends
// a flat wave of starlight into brighter and dimmer patches on the ground,
// and a live pattern of those patches drifting past an opening (an eye's
// pupil or a telescope), collecting the light of a star (one point) and of a
// planet (many points, each casting its own shifted copy of the pattern).

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import type { P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { glowLine, glowStroke, pathOf, smooth } from '../../../../models/diagram-art/src/lines';
import { ramp, trace } from '../../../../models/diagram-art/src/paint';
import { stage, stir, type Ctx } from '../../../../models/diagram-art/src/stage';
import { COL, figure, frame, slider } from './kit';
import { INK, LIGHT, LOOK, WARM } from './look';

/** How far the pattern shifts on the ground per arcsecond of direction, in cm: from a layer about 8 km up. */
export const CM_PER_ARCSEC = 8e5 * (Math.PI / 180 / 3600);

interface Wave { kx: number; ky: number; k: number; phase: number }

/** The pattern of starlight on the ground: a sum of ripples 9 to 26 cm long, so its bright patches are 5 to 13 cm wide, fixed by a seed. */
function waves(seed: number, count = 12): Wave[] {
  const rng = makeRng(seed);
  return Array.from({ length: count }, () => {
    const len = 9 + rng() * 17;
    const a = rng() * Math.PI * 2;
    return { kx: (Math.cos(a) * 2 * Math.PI) / len, ky: (Math.sin(a) * 2 * Math.PI) / len, k: (2 * Math.PI) / len, phase: rng() * Math.PI * 2 };
  });
}

const W = waves(7);
const SCALE = 0.6 / Math.sqrt(W.length / 2);

/** The brightness of starlight at (x, y) cm on the ground, relative to its average, with the pattern moved `drift` cm by the wind. */
export function pattern(x: number, y: number, drift: number): number {
  let s = 0;
  for (const w of W) s += Math.cos(w.kx * (x - drift) + w.ky * y + w.phase);
  return Math.max(0.05, 1 + SCALE * s);
}

/** What is left of a ripple's swing once it is averaged over a disk `z` radians of the ripple in radius: 2 J1(z) / z. */
function smoothing(z: number): number {
  let term = 1;
  let sum = 1;
  if (z > 12) return 2 * Math.sqrt(2 / (Math.PI * z)) * Math.cos(z - 0.75 * Math.PI) / z;
  for (let n = 1; n < 40; n++) { term *= -(z * z) / 4 / (n * (n + 1)); sum += term; }
  return sum;
}

/** How much of each ripple is left for an object `size` arcseconds across and an opening `aperture` cm wide: each averages over its own disk. */
const left = (size: number, aperture: number): number[] => W.map((w) => smoothing((w.k * size * CM_PER_ARCSEC) / 2) * smoothing((w.k * aperture) / 2));

/** The light an opening `aperture` cm wide collects from an object `size` arcseconds across, at drift `drift`. */
export function collected(size: number, aperture: number, drift: number, share = left(size, aperture)): number {
  let s = 0;
  W.forEach((w, i) => { s += share[i] * Math.cos(w.phase - w.kx * drift); });
  return Math.max(0.05, 1 + SCALE * s);
}

/** How much the collected light flickers: its standard deviation over its mean, sampled as the pattern drifts 20 metres past. */
export function flicker(size: number, aperture: number): number {
  const share = left(size, aperture);
  const xs = Array.from({ length: 400 }, (_, j) => collected(size, aperture, j * 5, share));
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length) / mean;
}

/** A flicker as a percentage, either way. */
const swing = (fl: number) => (fl < 0.01 ? 'under ±1%' : `±${Math.round(fl * 100)}%`);
const describe = (fl: number) => (fl > 0.3 ? 'flickers hard' : fl > 0.12 ? 'flickers a little' : 'holds steady');

// What the reader should work out: a star's light comes from one point, so an
// eye smaller than a patch flickers with it; a planet's disk lays many shifted
// patterns over the eye at once, and they even out.
export const twinkleFigure = figure(['steady'], (ctx, t) => {
  const [W, H] = [400, 296];
  const [PXY, SIDE, CM] = [[12, 34], 184, 40]; // the patch of ground shown: 40 by 40 cm
  const [TX, TW, TY, TH] = [212, 176, 34, 184];
  /** The chart shows this many readings, one every so many cm of drift. */
  const [N, STEP] = [120, 1];
  let size = 0;
  let aperture = 0.7;
  let drift = 0;
  let shares = [left(0, aperture), left(size, aperture)] as const;
  const seen = new Map<number, readonly [number, number]>();
  const reading = (k: number) => {
    let v = seen.get(k);
    if (!v) seen.set(k, (v = [collected(0, aperture, k * STEP, shares[0]), collected(size, aperture, k * STEP, shares[1])]));
    if (seen.size > 400) for (const old of seen.keys()) if (old < k - N - 5) seen.delete(old);
    return v;
  };
  const art = stage(W, H, draw, 0.42);
  const f = frame({ drawing: art.node, lines: 4 });
  const live = svg('g');
  art.svg.append(live);
  // The pattern is worked out on a coarse grid and drawn up smoothly.
  const GRID = 46;
  const small = document.createElement('canvas');
  small.width = small.height = GRID;
  const Y = (v: number) => TY + TH - (Math.min(2.4, v) / 2.4) * TH;

  function draw(c: Ctx): void {
    c.fillStyle = ramp(c, 0, 0, W * 0.3, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
    c.fillRect(0, 0, W, H);
    const sc = small.getContext('2d');
    if (sc) {
      const im = sc.createImageData(GRID, GRID);
      for (let k = 0; k < GRID * GRID; k++) {
        const [x, y] = [((k % GRID) / (GRID - 1) - 0.5) * CM, (Math.floor(k / GRID) / (GRID - 1) - 0.5) * CM];
        const v = Math.min(1, (pattern(x, y, drift) / 2.2) ** 1.4);
        im.data.set([14 + 241 * v, 22 + 214 * v, 58 + 128 * v, 255], k * 4);
      }
      sc.putImageData(im, 0, 0);
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      c.drawImage(small, PXY[0], PXY[1], SIDE, SIDE);
    }
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.fillRect(TX, TY, TW, TH);
    c.save();
    c.beginPath(); c.rect(TX, TY, TW, TH); c.clip();
    c.strokeStyle = 'rgba(180,192,222,0.6)'; c.lineWidth = 1; c.setLineDash([5, 4]);
    trace(c, [[TX, Y(1)], [TX + TW, Y(1)]]); c.stroke(); c.setLineDash([]);
    const first = Math.floor(drift / STEP);
    const slip = drift / STEP - first;
    const run = (i: 0 | 1) => Array.from({ length: N + 2 }, (_, j) => [TX + ((j - slip) / N) * TW, Y(reading(first - N + j)[i])] as const);
    trace(c, run(0)); glowStroke(c, COL.star, 1.4, size > 0 ? 0.62 : 1);
    if (size > 0) { trace(c, run(1)); glowStroke(c, COL.planet, 2.2); }
    c.restore();
  }

  const width = () => (aperture < 1 ? `${(aperture * 10).toFixed(0)} mm` : `${aperture.toFixed(0)} cm`);
  const paint = () => {
    const [cx, cy, cm] = [PXY[0] + SIDE / 2, PXY[1] + SIDE / 2, SIDE / CM];
    const reach = size * CM_PER_ARCSEC + aperture;
    const [fs, fp] = [flicker(0, aperture), flicker(size, aperture)];
    const hole = Math.max(3.4, (aperture / 2) * cm);
    const inside = (reach / 2) * cm < SIDE / 2 - 2;
    redraw(live,
      svg('rect', { x: PXY[0], y: PXY[1], width: SIDE, height: SIDE, fill: 'none', stroke: INK.pale, 'stroke-width': 1 }),
      ...(size > 0 && inside ? [svg('circle', { cx, cy, r: (reach / 2) * cm, fill: 'none', stroke: '#1a1030', 'stroke-width': 4, opacity: 0.6 }), svg('circle', { cx, cy, r: (reach / 2) * cm, fill: 'none', stroke: COL.planet, 'stroke-width': 2, 'stroke-dasharray': '6 4' })] : []),
      svg('circle', { cx, cy, r: hole, fill: 'none', stroke: '#1a1030', 'stroke-width': 5, opacity: 0.8 }), svg('circle', { cx, cy, r: hole, fill: 'none', stroke: WARM, 'stroke-width': 2.4 }),
      LOOK.cream(PXY[0], 24, 'Starlight on the ground'), LOOK.cream(TX, 24, 'Light the opening gets'),
      svg('path', { d: `M${PXY[0]},${PXY[1] + SIDE + 9} h${SIDE} m0,-4 v8 m${-SIDE},-8 v8`, stroke: INK.pale, 'stroke-width': 1.3 }),
      LOOK.pale(PXY[0] + SIDE / 2, PXY[1] + SIDE + 25, '40 cm', { anchor: 'middle' }),
      LOOK.cream(PXY[0], 262, `ring: the opening, ${width()}`, { color: WARM }),
      ...(size > 0 ? [LOOK.cream(PXY[0], 280, inside ? `dashed: spread, ${reach.toFixed(0)} cm` : `planet's spread: ${reach < 100 ? `${reach.toFixed(0)} cm` : `${(reach / 100).toFixed(1)} m`}`, { color: LOOK.lit(COL.planet) })] : []),
      LOOK.pale(TX, PXY[1] + SIDE + 17, 'dashed: average'), LOOK.pale(TX + TW, PXY[1] + SIDE + 17, 'time', { anchor: 'end' }),
      LOOK.cream(TX, 262, `the star: ${swing(fs)}`, { color: COL.star }),
      ...(size > 0 ? [LOOK.cream(TX, 280, `a ${size}″ planet: ${swing(fp)}`, { color: LOOK.lit(COL.planet) })] : []),
    );
    f.readout.textContent = `Through an opening ${width()} wide, the star ${describe(fs)} (${swing(fs)})${size > 0 ? `, and a planet ${size} arcseconds across ${describe(fp)} (${swing(fp)})` : ''}. The pattern is shown about 50 times slower than it moves.`;
    art.paint();
    if (t.goal === 'steady' && size > 0 && aperture < 1 && fp < 0.12) t.done();
  };
  const wind = stir(f.node, ctx, (dt) => { drift += dt * 50; art.flow(); }, 7);
  const change = () => { seen.clear(); shares = [left(0, aperture), left(size, aperture)]; paint(); wind.wake(); };
  f.controls.append(
    slider('Planet\'s width', { min: 0, max: 40, step: 1, value: size, show: (v) => (v === 0 ? 'none' : `${v}″`), onInput: (v) => { size = v; change(); }, color: 'planet' }).node,
    slider('Opening', { min: 0.7, max: 30, scale: 'log', value: aperture, show: (v) => (v < 1 ? `${(v * 10).toFixed(0)} mm, an eye` : `${v.toFixed(0)} cm`), onInput: (v) => { aperture = v; change(); }, color: 'you' }).node,
  );
  paint();
  return f.node;
});

/** A flat wave of starlight crossing a turbulent layer and landing as uneven patches. */
export function patchesStill() {
  const [W, H, LAYER, GROUND] = [400, 292, 92, 232];
  const st = LOOK.still(W, H, LOOK.dusk);
  const xs = Array.from({ length: 45 }, (_, k) => -20 + k * 10);
  const tilt = (x: number) => 0.09 * Math.sin(x / 22) + 0.05 * Math.sin(x / 9 + 1.3);
  const lands = xs.map((x) => x + (GROUND - LAYER) * tilt(x));
  const strip = Array.from({ length: 80 }, (_, k) => {
    const a = k * 5 + 2.5;
    return lands.reduce((sum, l) => sum + Math.exp(-(((l - a) / 7) ** 2)), 0);
  });
  // Wavefronts: level above the layer, crumpled below it (each point as far on as its ray has got).
  const front = (y: number) => Array.from({ length: 41 }, (_, k): P => { const x = k * 10; const crumple = 22 * 0.09 * (Math.cos(x / 22) - 0.3) + 9 * 0.05 * Math.cos(x / 9 + 1.3); return [x, y + crumple * 3]; });
  st.svg.append(
    ...xs.map((x, k) => svg('path', { d: pathOf([[x, 0], [x, LAYER], [lands[k], GROUND]]), fill: 'none', stroke: LIGHT, 'stroke-width': 1, opacity: 0.55 })),
    ...[38, 54, 70].map((y) => svg('path', { d: `M0,${y} H${W}`, stroke: INK.cream, 'stroke-width': 1.8, opacity: 0.85 })),
    svg('rect', { x: 0, y: LAYER - 15, width: W, height: 30, fill: '#6f86c6', opacity: 0.5 }),
    ...Array.from({ length: 14 }, (_, k) => svg('ellipse', { cx: 14 + k * 29, cy: LAYER + ((k * 7) % 9) - 4, rx: 13, ry: 8, fill: k % 2 ? '#e8907a' : '#9cc4f0', opacity: 0.75 })),
    ...[124, 140].map((y) => svg('path', { d: smooth(front(y)), fill: 'none', stroke: INK.cream, 'stroke-width': 1.8, opacity: 0.85 })),
    svg('rect', { x: 0, y: GROUND, width: W, height: 26, fill: '#070b22' }),
    ...strip.map((b, k) => svg('rect', { x: k * 5, y: GROUND, width: 5.3, height: 26, fill: '#ffe9ae', opacity: Math.min(1, (b / 3.1) ** 1.8).toFixed(2) })),
    glowLine(`M0,${GROUND} H${W}`, INK.cream, 1, 0.6),
    LOOK.cream(10, 22, 'starlight arrives as a flat wave', { edge: LOOK.dusk[0] }),
    LOOK.cream(W - 10, 176, 'turbulent layer, 5 to 10 km up:', { anchor: 'end', edge: LOOK.dusk[0] }),
    LOOK.pale(W - 10, 192, 'warm and cool pockets bend it a little', { anchor: 'end', edge: LOOK.dusk[0], color: INK.cream }),
    LOOK.cream(10, 280, 'on the ground: bright where rays crowd together'),
  );
  return { node: st.node };
}
