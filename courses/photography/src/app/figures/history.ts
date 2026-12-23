// Figures for the history lesson: why the first street photographs are
// empty (anything that moves through a minutes-long exposure leaves too
// faint a trace to see), and why f-numbers run 1.4, 2, 2.8, 4 (each a step of
// the square root of two in width, which halves the hole's area).

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { H, W, paintStreet } from './ghosts-art';
import { COL, figure, frame, slider } from './kit';
import { CARD, LOOK } from './look';
import { print } from './print';
import { rule } from './strips';

/** A walker's width, meters. */
const BODY = 0.5;

/** A time the way an early photographer would say it. */
function timeLabel(t: number): string {
  if (t < 1) return `1/${Math.round(1 / t)} s`;
  if (t < 60) return `${Math.round(t)} s`;
  return `${Math.round(t / 60)} min`;
}

/**
 * A boulevard drawn in the manner of 1838: buildings, trees, people walking
 * and a cart, and one man standing still having his boots shined. With a
 * short exposure everyone is there; as it lengthens, walkers smear into
 * streaks, and once the exposure is far longer than the time anyone spends
 * in one spot, they fade out altogether. The standing man stays.
 */
export const ghostsFigure = figure(['vanish'], (_ctx, t) => {
  const canvas = el('canvas.shot', { width: W, height: H, role: 'img', 'aria-label': 'A boulevard with people walking' }) as HTMLCanvasElement;
  const view = print(canvas);
  const f = frame({ drawing: view.node, lines: 3 });
  f.node.classList.add('shot-body');
  const g = canvas.getContext?.('2d', { willReadFrequently: true }) ?? null;
  let exposure = 1 / 100;

  const paint = () => {
    if (g) paintStreet(g, exposure);
    view.caption.textContent = `Shutter open for ${timeLabel(exposure)}`;
    const presence = Math.min(1, BODY / Math.max(BODY, 1.4 * exposure));
    f.readout.textContent = `${timeLabel(exposure)}: ` + (presence > 0.6 ? 'everyone is there, sharp or nearly so.'
      : presence > 0.05 ? `a walker spends ${(presence * 100).toFixed(0)}% of the exposure in any one spot, so each is a faint streak.`
        : `a walker spends ${(presence * 100).toFixed(2)}% of the exposure in any one spot: too little to show. Only the man who stood still is left.`);
    if (t.goal === 'vanish' && exposure >= 60 && presence < 0.05) t.done();
  };

  f.controls.append(slider('Exposure', { min: 1 / 250, max: 900, scale: 'log', value: exposure, show: timeLabel, onInput: (v) => { exposure = v; paint(); }, color: 'time' }).node);
  paint();
  return f.node;
});

const STOPS = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16] as const;

/**
 * The f-number series as holes in a 50 mm lens: each step is the last
 * divided by the square root of two across, so its area, and the light it
 * lets through, halves. The odd numbers are just the powers of √2, rounded.
 */
export const fNumberFigure = figure(['halve'], (_ctx, t) => {
  const f = LOOK.frame(400, 254, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  const focal = 50;
  let i = 0;
  let moved = 0;

  const paint = () => {
    const n = STOPS[i];
    const d = focal / n;
    const r = (d * 3.6) / 2; // 3.6 units to a millimeter
    const [cx, cy] = [82, 80];
    const lit = 128 / 2 ** i; // cells of light: f/1.4 fills 128, f/16 one
    redraw(
      g,
      // The hole at this setting, inside the widest one.
      svg('circle', { cx, cy, r: 70, fill: '#2b2d31' }),
      svg('circle', { cx, cy, r: 64.3, fill: 'none', stroke: '#8fc9cb', 'stroke-width': 1, 'stroke-dasharray': '3 4', opacity: 0.7 }),
      svg('circle', { cx, cy, r, fill: '#fbdc9f', stroke: COL.aperture, 'stroke-width': 3 }),
      rule(cx - r, cy, cx + r, cy, CARD.aperture, 1.5),
      ink(168, 24, `f/${n} on a ${focal} mm lens`, { color: CARD.aperture, as: 'title' }),
      ink(168, 43, `the hole is ${d.toFixed(1)} mm across`),
      soft(168, 60, `√2 to the power ${i + 1} is ${(Math.SQRT2 ** (i + 1)).toFixed(2)}`),
      ...Array.from({ length: 128 }, (_, k) => svg('rect', { x: 168 + Math.floor(k / 8) * 13.5, y: 72 + (k % 8) * 8.4, width: 12, height: 7, rx: 1, fill: k < lit ? COL.light : '#ffffff', opacity: k < lit ? 1 : 0.42 })),
      ink(168, 155, `light let in: ${i === 0 ? 'all of it' : `1/${2 ** i} of f/1.4's`}`, { color: CARD.light }),
      rule(16, 168, 384, 168, COL.ink, 1, 0.25),
      ...STOPS.flatMap((m, k) => {
        const x = 32 + k * 48;
        return [
          svg('circle', { cx: x, cy: 202, r: ((focal / m) * 1.2) / 2, fill: k === i ? COL.aperture : '#8d9499' }),
          (k === i ? ink : soft)(x, 242, `f/${m}`, { anchor: 'middle', color: k === i ? CARD.aperture : LOOK.color.soft }),
        ];
      }),
    );
    f.readout.textContent = i === 0
      ? 'The f-number is the focal length divided by the hole\'s width. Step along the series and watch the hole.'
      : `From f/${STOPS[i - 1]} to f/${n} the width shrinks by √2 (1.41 times), so the area, and the light, halves: one stop.`;
    if (t.goal === 'halve' && moved >= 3) t.done();
  };

  f.controls.append(slider('f-number', { steps: [...STOPS], value: STOPS[0], show: (v) => `f/${v}`, onInput: (v) => { i = STOPS.indexOf(v as (typeof STOPS)[number]); moved++; paint(); }, color: 'aperture' }).node);
  paint();
  return f.node;
});
