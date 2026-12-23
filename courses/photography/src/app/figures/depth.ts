// The depth-of-field figure: a bird on a branch, bushes behind it, trees and
// hills beyond, each a sharp flat picture standing at its real distance
// (core/stage.ts). The reader zooms, sets the aperture and the focus, and
// moves the bushes nearer or farther; every plane is blurred by the blur
// circle the P950 would really give it, and scaled by what the lens really
// magnifies it by.
//
// Zooming keeps the bird the same size: the camera steps back as the lens gets
// longer, as a photographer would. That is the fair comparison, and it shows
// the two things a long lens does to a background at once: it blurs it more,
// and makes it look bigger and nearer ("compression").
//
// A strip under the picture shows the same thing from the side: where you
// stand, the bird, the bushes and the trees, and the band that looks sharp.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import {
  P950, apertureLabel, blurCircle, depthOfField, fromEquivalent, sharpEnough, widestAperture,
} from '../../core/camera';
import { shoot, settingsLine } from '../../core/shot';
import { BEHIND_RANGE, PERCHED, place, standFor, type Placed } from '../../core/stage';
import { stagePictures } from '../stage/pictures';
import { stageRenderer } from '../stage/render';
import { COL, apertureSlider, distance, figure, frame, slider } from './kit';
import { CARD, LOOK } from './look';
import { print } from './print';
import { rule } from './strips';

/** The picture's size in canvas pixels: the P950 sensor's proportions. */
const W = 760;
const H = Math.round((W * P950.sensor.h) / P950.sensor.w);

/** The zoom range this figure offers, equivalent mm: the long half, where birds are shot. */
const ZOOM = { min: 200, max: 2000 } as const;

/** The background counts as melted away past this blur (a fiftieth of the frame), and as readable under a 250th. */
const MELTED = 0.02;
const READABLE = 0.004;
/** Pines are big shapes: they read as pines up to a hundredth of the frame's blur. */
const PINES_READABLE = 0.01;

export const apertureFigure = figure(['blur-background', 'all-sharp', 'in-place'], (ctx, t) => {
  const units = ctx.save.units;
  const stage = PERCHED;

  const canvas = el('canvas.shot', { width: W, height: H, role: 'img' }) as HTMLCanvasElement;
  const { node, caption, strip: g } = print(canvas, { strip: 88 });
  const f = frame({ drawing: node, lines: 5 });
  f.node.classList.add('shot-body');

  const renderer = stageRenderer(canvas);
  let pictures: ReadonlyMap<string, HTMLImageElement | HTMLCanvasElement> = new Map();
  let planes = stage.planes;

  let eqFocal = 1000;
  let n = 8;
  let focusRatio = 1; // focus distance over the bird's
  let behind = stage.planes.find((p) => p.movable)?.behind ?? 8;

  let frameId = 0;
  let latest: Placed[] = [];

  const paint = () => {
    const focal = fromEquivalent(P950, eqFocal);
    const stand = standFor(stage, focal);
    const focusAt = stand * focusRatio;
    const aperture = Math.max(n, widestAperture(P950, focal));
    const placed = place({ ...stage, planes }, { focal, n: aperture, stand, focusAt, behind });
    const bushes = placed.find((p) => p.plane.movable);
    const soft = bushes?.blur ?? 0;
    const depth = depthOfField(P950, focal, aperture, focusAt);
    const birdSharp = blurCircle(focal, aperture, focusAt, stand) <= sharpEnough(P950);

    latest = placed;
    if (!frameId) frameId = requestAnimationFrame(() => { frameId = 0; renderer.draw(latest, pictures); });

    // The settings line, as the camera's own display would show them.
    const shot = shoot({ subjectAt: stand, near: stand, far: null, ev: 12 }, { eqFocal, aperture, focusAt });
    caption.textContent = settingsLine(shot);

    const clamped = aperture > n + 0.05 ? ` The lens opens no wider than ${apertureLabel(aperture)} here.` : '';
    const where = `You stand ${distance(stand, units)} back.`;
    const band = birdSharp
      ? `Sharp from ${distance(depth.near, units)} to ${distance(depth.far, units)}.`
      : `The lens is focused at ${distance(focusAt, units)}, so the bird is soft.`;
    const word = (b: number) => (b >= MELTED ? 'melted' : b <= READABLE ? 'readable' : 'soft but busy');
    const pines = placed.find((p) => p.plane.id === 'trees')?.blur ?? 0;
    const back = `Blur, as a share of the frame: bushes ${distance(behind, units)} behind ${(soft * 100).toFixed(1)}%, ${word(soft)}; pines ${(pines * 100).toFixed(1)}%, ${pines <= PINES_READABLE ? 'readable' : word(pines)}.`;
    f.readout.textContent = `${where} ${band} ${back}${clamped}`;
    canvas.setAttribute('aria-label', `A bird on a branch at ${eqFocal.toFixed(0)} mm and ${apertureLabel(aperture)}; the bushes behind are ${soft >= MELTED ? 'a smooth blur' : soft <= READABLE ? 'sharp' : 'soft'}.`);

    drawSide(g, { stand, focusAt, near: depth.near, far: depth.far, behind, units });

    if (t.goal === 'blur-background' && birdSharp && soft >= MELTED) t.done();
    if (t.goal === 'all-sharp' && birdSharp && soft <= READABLE) t.done();
    if (t.goal === 'in-place' && birdSharp && pines <= PINES_READABLE) t.done();
  };

  const focusText = (v: number) => (Math.abs(v - 1) < 0.004
    ? 'on the bird'
    : `${v < 1 ? 'in front' : 'behind'}, ${distance(standFor(stage, fromEquivalent(P950, eqFocal)) * v, units)}`);
  const focusSlider = slider('Focus', {
    min: 0.6, max: 2.5, scale: 'log', value: 1, show: focusText,
    onInput: (v) => { focusRatio = Math.abs(v - 1) < 0.004 ? 1 : v; paint(); },
    color: 'focus',
  });
  // The focus is kept as a share of the bird's distance, so it follows the
  // bird as you step back; its label, in metres, has to follow too.
  const refreshFocus = () => {
    const out = focusSlider.node.querySelector('output');
    if (out) out.textContent = focusText(focusRatio);
  };

  // The planes are drawn for the long half of the zoom, where birds are shot.
  const zoomHere = slider('Zoom', {
    min: ZOOM.min, max: ZOOM.max, scale: 'log', step: 1, value: eqFocal, show: (v) => `${Math.round(v)} mm`,
    onInput: (v) => { eqFocal = v; refreshFocus(); paint(); }, color: 'subject',
  });

  f.controls.append(
    zoomHere.node,
    apertureSlider(n, (v) => { n = v; paint(); }).node,
    focusSlider.node,
    slider('Bushes behind', { min: BEHIND_RANGE.min, max: BEHIND_RANGE.max, scale: 'log', value: behind, show: (v) => distance(v, units), onInput: (v) => { behind = v; paint(); }, color: 'soften' }).node,
  );

  const ready = stagePictures(stage).then((got) => {
    pictures = got.pictures;
    planes = got.planes;
    paint();
  });
  t.waitFor(ready.then(() => new Promise<void>((done) => requestAnimationFrame(() => done()))));
  paint();
  return f.node;
});

/** The scene from the side, on a log scale of distance: you, the sharp band, the bird, the bushes, the trees. */
function drawSide(
  g: SVGElement,
  o: { stand: number; focusAt: number; near: number; far: number; behind: number; units: Parameters<typeof distance>[1] },
): void {
  const { ink, soft } = LOOK;
  const [L, R, Y] = [46, 386, 56];
  const [lo, hi] = [3, 1000];
  const x = (m: number) => L + ((R - L) * Math.log(Math.min(hi, Math.max(lo, m)) / lo)) / Math.log(hi / lo);
  const bird = x(o.stand);
  const bushes = x(o.stand + o.behind);
  const trees = x(o.stand + (PERCHED.planes.find((p) => p.id === 'trees')?.behind ?? 80));
  const [near, far] = [x(o.near), x(isFinite(o.far) ? o.far : hi)];
  const mid = Math.min(R - 40, Math.max(L + 40, (near + far) / 2));
  redraw(
    g,
    rule(L - 14, Y, R + 6, Y, COL.ink, 1, 0.5),
    ...[10, 100, 1000].map((m) => rule(x(m), Y, x(m), Y + 4, COL.ink, 1, 0.6)),
    // You, with the camera.
    svg('rect', { x: 8, y: Y - 22, width: 20, height: 15, rx: 2.5, fill: COL.subject }),
    svg('rect', { x: 27, y: Y - 19, width: 9, height: 9, rx: 1, fill: COL.aperture }),
    soft(8, Y + 21, 'you'),
    // The band that looks sharp, and where the lens is focused.
    svg('rect', { x: near, y: Y - 34, width: Math.max(2.5, far - near), height: 34, fill: COL.focus, opacity: 0.28 }),
    rule(near, Y - 34, near, Y, CARD.focus, 1.3), rule(Math.max(near + 2.5, far), Y - 34, Math.max(near + 2.5, far), Y, CARD.focus, 1.3),
    rule(x(o.focusAt), Y - 38, x(o.focusAt), Y + 3, CARD.focus, 1.3, 1, '3 3'),
    ink(mid, Y - 42, 'looks sharp', { anchor: 'middle', color: CARD.focus }),
    // The trees, the bushes and the bird.
    svg('path', { d: `M${trees - 7} ${Y}l7 -27l7 27ZM${trees + 3} ${Y}l5 -20l5 20Z`, fill: '#3b5a4d' }),
    svg('path', { d: `M${bushes - 11} ${Y}c-3 -9 3 -13 7 -12c1 -7 9 -7 10 0c5 -1 8 5 5 12Z`, fill: '#6c8f55' }),
    svg('path', { d: `M${bird + 7} ${Y - 1}l-4 -9c0 -7 -5 -10 -9 -9c-3 0 -4 2 -4 4l-3 1.5l3 1c0 6 3 9 8 10Z`, fill: '#3d6fb6' }),
    soft(bird, Y + 21, `bird ${distance(o.stand, o.units)}`, { anchor: 'middle', color: LOOK.color.ink }),
    bushes - bird > 62 && soft(Math.min(trees - 52, bushes), Y + 21, 'bushes', { anchor: 'middle' }),
    soft(R + 6, Y + 21, 'pines', { anchor: 'end' }),
  );
}
