// Figures about the limits of sharpness: diffraction, which softens the whole
// frame as the aperture narrows, against defocus, which narrowing cures; and
// the hyperfocal distance, the focus that carries a landscape's sharp band
// from the flowers at your feet to the hills.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { APERTURE_STEPS, P950, apertureLabel, blurCircle, depthOfField, diffraction, fromEquivalent, hyperfocal, sharpEnough, widestAperture } from '../../core/camera';
import { COL, apertureSlider, distance, figure, slider, zoomSlider } from './kit';
import { CARD, LOOK } from './look';
import { rule } from './strips';

/** The P950's pixel pitch, mm: 6.17 mm over 4608 pixels, 1.34 µm. */
const PITCH = P950.sensor.w / P950.pixelsAcross;

/**
 * Two blurs pulling opposite ways. A flower bed a metre away at 100 mm: its
 * front and back are some centimetres either side of the focus, and their
 * defocus discs shrink as the aperture narrows, while the diffraction disc
 * every point gets grows. The total is smallest somewhere between: the
 * reader finds that aperture, for a subject deep or shallow.
 */
export const diffractionFigure = figure(['sweet'], (ctx, t) => {
  const units = ctx.save.units;
  const f = LOOK.frame(400, 262, 4);
  const { ink, soft } = LOOK;

  const eq = 100;
  const focal = fromEquivalent(P950, eq);
  const at = 1; // metres
  const widest = widestAperture(P950, focal);
  const stops = APERTURE_STEPS.filter((n) => n >= widest - 0.05);
  let n = stops[0];
  let depth = 0.1; // metres, front to back
  let movedDepth = false;

  const blurs = (N: number) => {
    const defocus = blurCircle(focal, N, at, at - depth / 2) * 1000; // µm
    const diff = diffraction(N) * 1000;
    return { defocus, diff, total: Math.hypot(defocus, diff) };
  };

  const a = axes(LOOK, {
    x: 186, y: 32, w: 200, h: 176,
    across: { from: stops[0], to: 8, log: true, marks: [[stops[0], apertureLabel(stops[0])], [5.6, 'f/5.6'], [8, 'f/8']], name: 'narrower aperture' },
    up: { from: 0, to: 20, marks: [0, 5, 10, 15, 20], name: 'blur, µm' },
  });
  const g = svg('g');
  f.svg.append(...a.ground, g);
  const across = Array.from({ length: 41 }, (_, i) => stops[0] * (8 / stops[0]) ** (i / 40));
  const enough = sharpEnough(P950) * 1000;

  const paint = () => {
    const b = blurs(n);
    const best = stops.reduce((m, c) => (blurs(c).total < blurs(m).total ? c : m));
    // The sensor, 14 pixels each way, with one point of the bed's front edge on it.
    const px = 9;
    const [cx, cy] = [80, 95];
    const scale = px / (PITCH * 1000); // drawn units per µm
    const r = (um: number) => Math.min(62, (um * scale) / 2);
    const run = (fn: (N: number) => number) => across.map((N) => [N, Math.min(20, fn(N))] as const);
    redraw(
      g,
      soft(cx, 22, 'on the sensor', { anchor: 'middle' }),
      svg('rect', { x: 17, y: 32, width: 126, height: 126, fill: COL.sensor, opacity: 0.16 }),
      ...Array.from({ length: 15 }, (_, i) => [rule(17 + i * px, 32, 17 + i * px, 158, COL.sensor, 0.8, 0.45), rule(17, 32 + i * px, 143, 32 + i * px, COL.sensor, 0.8, 0.45)]).flat(),
      svg('circle', { cx, cy, r: r(b.total), fill: COL.ink, opacity: 0.16 }),
      svg('circle', { cx, cy, r: r(b.total), fill: 'none', stroke: COL.ink, 'stroke-width': 1.8 }),
      svg('circle', { cx, cy, r: r(b.diff), fill: COL.light, 'fill-opacity': 0.4, stroke: CARD.light, 'stroke-width': 1.5 }),
      svg('circle', { cx, cy, r: r(b.defocus), fill: 'none', stroke: CARD.focus, 'stroke-width': 1.8 }),
      soft(17, 178, 'a square is a pixel', { color: CARD.sensor }),
      // Which line is which, in its own color, beside its ring.
      ...([['out of focus', CARD.focus, b.defocus], ['diffraction', CARD.light, b.diff], ['both together', COL.ink, b.total]] as const).flatMap(([name, color, v], i) => [
        rule(17, 197 + i * 19, 33, 197 + i * 19, color, i === 2 ? 2.8 : 2.2), ink(39, 201 + i * 19, name, { color }), soft(156, 201 + i * 19, v.toFixed(1), { anchor: 'end', color }),
      ]),
      // The chart.
      a.curve([[stops[0], enough], [8, enough]], CARD.focus, 1.2, '4 4'),
      a.curve(run((N) => blurs(N).defocus), CARD.focus, 1.8),
      a.curve(run((N) => blurs(N).diff), CARD.light, 1.8),
      a.curve(run((N) => blurs(N).total), COL.ink, 2.6),
      rule(a.X(n), 32, a.X(n), 208, CARD.aperture, 1.3),
      a.dot(n, Math.min(20, b.defocus), CARD.focus, 3.4), a.dot(n, Math.min(20, b.diff), CARD.light, 3.4), a.dot(n, Math.min(20, b.total), COL.ink, 5),
      soft(384, a.Y(enough) + 16, 'fine seen whole', { anchor: 'end', color: CARD.focus, edge: 'rgba(238,239,240,0.9)' }),
    );
    f.readout.textContent = `At ${apertureLabel(n)} the front of a ${distance(depth, units)}-deep flower bed is blurred by ${b.defocus.toFixed(1)} µm from focus and ${b.diff.toFixed(1)} µm from diffraction, ` +
      `about ${(b.total / (PITCH * 1000)).toFixed(0)} pixels in all. ` +
      (n === best ? 'That is as sharp as this scene gets.' : n < best ? 'Narrower would be sharper: focus is the bigger blur.' : 'Wider would be sharper: diffraction is the bigger blur.');
    if (t.goal === 'sweet' && movedDepth && n === best) t.done();
  };

  f.controls.append(
    slider('Aperture', { steps: stops, value: n, show: apertureLabel, onInput: (v) => { n = v; paint(); }, color: 'aperture' }).node,
    slider('Subject depth', { min: 0.02, max: 0.4, scale: 'log', value: depth, show: (v) => distance(v, units), onInput: (v) => { depth = v; movedDepth = true; paint(); }, color: 'focus' }).node,
  );
  paint();
  return f.node;
});

/** The far end of the focus slider stands for infinity. */
const FAR = 2000;

/**
 * The hyperfocal distance on a side view of a landscape: flowers at a metre,
 * a tree at 30 m, hills at the horizon. The sharp band follows the focus,
 * aperture and zoom; focused at the hyperfocal distance it runs from half
 * that distance to the horizon, as deep as a picture can be sharp.
 */
export const hyperfocalFigure = figure(['boots-to-hills'], (ctx, t) => {
  const units = ctx.save.units;
  const f = LOOK.frame(400, 214, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;

  let eq = 50;
  let n = 5.6;
  let focusAt = 30;

  const [L, R, Y] = [44, 340, 118];
  const lo = 0.3;
  const x = (m: number) => (m >= FAR ? R + 26 : L + ((R - L) * Math.log(m / lo)) / Math.log(FAR / lo));

  const paint = () => {
    const focal = fromEquivalent(P950, eq);
    const N = Math.max(n, widestAperture(P950, focal));
    const s = focusAt >= FAR ? 1e7 : focusAt;
    const d = depthOfField(P950, focal, N, s);
    const h = hyperfocal(P950, focal, N);
    const farX = isFinite(d.far) && d.far < FAR ? x(d.far) : 394;
    const ok = d.near <= 1.0 && !isFinite(d.far);
    const near = x(Math.max(lo, d.near));
    const at = x(Math.min(focusAt, FAR));
    const hx = Math.min(R, x(h));
    redraw(
      g,
      // The hills, far and pale, then the ground.
      svg('path', { d: `M${R - 34} ${Y}C${R - 14} ${Y - 26} ${R + 2} ${Y - 40} ${R + 18} ${Y - 36}C${R + 32} ${Y - 32} ${R + 42} ${Y - 50} 400 ${Y - 46}V${Y}Z`, fill: '#9aa5ab' }),
      svg('rect', { x: 0, y: Y, width: 400, height: 7, fill: '#a9ab9f' }),
      // The sharp band.
      svg('rect', { x: near, y: 40, width: Math.max(2.5, farX - near), height: Y - 40, fill: COL.focus, opacity: 0.24 }),
      rule(near, 40, near, Y, CARD.focus, 1.6), farX < 394 && rule(farX, 40, farX, Y, CARD.focus, 1.6),
      rule(at, 40, at, Y + 6, CARD.focus, 1.6, 1, '4 4'),
      ink(Math.min(364, Math.max(30, at)), 30, 'focused here', { anchor: at > 340 ? 'end' : at < 60 ? 'start' : 'middle', color: CARD.focus }),
      // The camera on its legs, the flowers, the tree.
      svg('path', { d: `M20 ${Y - 30}L11 ${Y}M20 ${Y - 30}V${Y}M20 ${Y - 30}L29 ${Y}`, stroke: COL.ink, 'stroke-width': 1.8 }),
      svg('rect', { x: 8, y: Y - 43, width: 20, height: 14, rx: 2, fill: COL.subject }), svg('rect', { x: 27, y: Y - 41, width: 9, height: 10, rx: 1, fill: COL.aperture }),
      ...[-13, -4, 5, 14].map((k, i) => svg('g', {}, rule(x(1) + k, Y, x(1) + k, Y - 12 - (i % 2) * 6, '#5b7a4d', 1.8), svg('path', { d: `M${x(1) + k - 4} ${Y - 10 - (i % 2) * 6}l4 -15l4 15Z`, fill: '#7a5fb5' }))),
      svg('path', { d: `M${x(30)} ${Y}V${Y - 14}`, stroke: '#5d4a3b', 'stroke-width': 4 }),
      svg('path', { d: `M${x(30)} ${Y - 64}l10 20h-5l9 17h-6l8 15h-32l8 -15h-6l9 -17h-5Z`, fill: '#3b5a4d' }),
      soft(x(1), Y + 24, `flowers, ${distance(1, units)}`, { anchor: 'middle', color: LOOK.color.ink }),
      soft(x(30), Y + 24, `tree, ${distance(30, units)}`, { anchor: 'middle', color: LOOK.color.ink }),
      soft(392, Y + 24, 'hills', { anchor: 'end', color: LOOK.color.ink }),
      // The hyperfocal distance, and the half of it where the band would begin.
      rule(x(Math.max(lo, h / 2)), 164, Math.max(hx, x(Math.max(lo, h / 2))), 164, CARD.aperture, 2.4), svg('path', { d: `M${hx} 164h${392 - hx}`, stroke: CARD.aperture, 'stroke-width': 2.4, 'stroke-dasharray': '2 5' }),
      svg('path', { d: `M${hx} 157l7 7l-7 7l-7 -7Z`, fill: COL.aperture, stroke: LOOK.paper[0], 'stroke-width': 1 }),
      rule(x(Math.max(lo, h / 2)), 158, x(Math.max(lo, h / 2)), 170, CARD.aperture, 2),
      ink(Math.min(hx, 300), 190, `focus at ${distance(h, units)}: hyperfocal`, { anchor: hx > 280 ? 'end' : hx < 110 ? 'start' : 'middle', color: CARD.aperture }),
      soft(Math.min(hx, 300), 205, `sharp from ${distance(h / 2, units)} to the hills`, { anchor: hx > 280 ? 'end' : hx < 110 ? 'start' : 'middle', color: CARD.aperture }),
    );
    f.readout.textContent = `${Math.round(eq)} mm at ${apertureLabel(N)}: sharp from ${distance(d.near, units)} to ${distance(d.far, units)}. ` +
      (ok ? 'From the flowers to the hills.' : !isFinite(d.far) ? 'The hills are sharp but the flowers are not.' : 'The hills are soft: focus farther, or narrow the aperture.');
    if (t.goal === 'boots-to-hills' && ok) t.done();
  };

  f.controls.append(
    zoomSlider(eq, (v) => { eq = v; paint(); }).node,
    apertureSlider(n, (v) => { n = v; paint(); }).node,
    slider('Focus', { min: lo, max: FAR, scale: 'log', value: focusAt, show: (v) => (v >= FAR * 0.98 ? 'infinity' : distance(v, units)), onInput: (v) => { focusAt = v >= FAR * 0.98 ? FAR : v; paint(); }, color: 'focus' }).node,
  );
  paint();
  return f.node;
});
