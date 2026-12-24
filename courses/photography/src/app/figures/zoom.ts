// Figures about the lens: how much of the world it takes in, how big that
// makes a bird, and the three things that come with the long end of an 83×
// zoom (a dimmer lens, a thinner slice of sharpness, and every wobble
// magnified).

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { stage, type Stage } from '../../../../../models/diagram-art/src/stage';
import { P950, angleOfView, apertureLabel, fromEquivalent, widestAperture } from '../../core/camera';
import { settingsLine, shoot } from '../../core/shot';
import { asset } from '../asset';
import { loadPhoto } from '../photo/film';
import { credit, photoOptions, shotPhoto, type PhotoOptions } from '../picture';
import { CAM, H, PRINT, W, paintAngle } from './angle-art';
import { COL, apertureSlider, distance, figure, frame, slider, zoomSlider } from './kit';
import { CARD, GLOW, LOOK } from './look';
import { print } from './print';
import { noPhoto, shotFrame } from './shot';
import { cells, rule } from './strips';

/** The zoom figure's canvas, the sensor's shape. */
const [ZW, ZH] = [760, 570];
/** How the heron's photo sits in the frame at 2000 mm: its height in frame heights, so that the bird is as tall as the arithmetic says. */
const PHOTO_TALL = 1.28;

/** The photo with its sides eased out, so that it melts into the wash beside it rather than ending at an edge. */
const eased = new WeakMap<HTMLImageElement, HTMLCanvasElement>();
function faded(image: HTMLImageElement): HTMLCanvasElement {
  const had = eased.get(image);
  if (had) return had;
  const out = el('canvas', { width: image.naturalWidth, height: image.naturalHeight }) as HTMLCanvasElement;
  const g = out.getContext('2d')!;
  g.drawImage(image, 0, 0);
  g.globalCompositeOperation = 'destination-in';
  const k = g.createLinearGradient(0, 0, out.width, 0);
  for (const [at, a] of [[0, 0], [0.12, 1], [0.9, 1], [1, 0]] as const) k.addColorStop(at, `rgba(0,0,0,${a})`);
  g.fillStyle = k;
  g.fillRect(0, 0, out.width, out.height);
  eased.set(image, out);
  return out;
}

/**
 * The reader should be able to work out what zooming gives (the same animal,
 * from a speck to most of the frame) and what it costs (a narrower view and a
 * dimmer lens). The photo was taken at 2000 mm, so at a shorter zoom it covers
 * only the middle of the frame, outlined as the 2000 mm view; past its edges
 * the canvas carries its colors on as a soft wash.
 */
export const zoomFigure = figure<PhotoOptions>(['fill-frame'], (ctx, t, options) => {
  const units = ctx.save.units;
  const photo = shotPhoto('distant-wildlife', options?.photo);
  if (!photo?.scene) return noPhoto('an animal across a field').node;
  const scene = photo.scene;

  const canvas = el('canvas.shot', { width: ZW, height: ZH, role: 'img', 'aria-label': 'A heron on a dock' }) as HTMLCanvasElement;
  const p = print(canvas, { credit: credit(photo), strip: 66 });
  const f = frame({ drawing: p.node, lines: 3 });
  f.node.classList.add('shot-body');
  const c = canvas.getContext?.('2d') ?? null;
  const { soft } = LOOK;
  let image: HTMLImageElement | null = null;
  let eqFocal = 200;
  const subjectTall = 1; // a gray heron standing, metres

  const draw = () => {
    if (!c || !image) return;
    const share = (PHOTO_TALL * eqFocal) / 2000;
    const h = ZH * share;
    const w = (h * image.naturalWidth) / image.naturalHeight;
    const [x, y] = [(ZW - w) / 2, (ZH - h) / 2 - h * 0.02];
    const [iw, ih] = [image.naturalWidth, image.naturalHeight];
    // Water above and planks below, each a flat wash of the photo's own colors, then its side edges carried outward.
    c.filter = 'none';
    c.drawImage(image, iw * 0.3, 0, iw * 0.65, ih * 0.2, 0, 0, ZW, y + 2);
    c.drawImage(image, iw * 0.3, ih * 0.82, iw * 0.65, ih * 0.18, 0, y + h - 2, ZW, ZH - y - h + 2);
    c.drawImage(image, 0, 0, iw * 0.012, ih, 0, y, x + 2, h);
    c.drawImage(image, iw * 0.985, 0, iw * 0.015, ih, x + w - 2, y, ZW - x - w + 2, h);
    c.filter = 'blur(16px)';
    c.drawImage(canvas, 0, 0);
    c.filter = 'none';
    c.drawImage(faded(image), x, y, w, h);
    // The whole frame of the same lens at 2000 mm, from the same place.
    if (eqFocal < 1300) {
      const [fw, fh] = [(ZW * eqFocal) / 2000, (ZH * eqFocal) / 2000];
      c.strokeStyle = '#ffffff';
      c.lineWidth = 3;
      c.strokeRect((ZW - fw) / 2, (ZH - fh) / 2, fw, fh);
      c.font = `600 ${Math.round(12.5 * (ZW / 390))}px sans-serif`;
      c.textAlign = 'center';
      c.lineWidth = 5;
      c.strokeStyle = 'rgba(40,42,46,0.55)';
      const ty = Math.min(ZH - 14, (ZH + fh) / 2 + 34);
      c.strokeText('all that 2000 mm takes in', ZW / 2, ty);
      c.fillStyle = '#ffffff';
      c.fillText('all that 2000 mm takes in', ZW / 2, ty);
    }
  };

  const paint = () => {
    const shot = shoot(scene, { eqFocal });
    const fills = shot.subjectHeight(subjectTall);
    p.caption.textContent = settingsLine(shot);
    draw();
    const [x0, w] = [120, 262];
    const stops = Math.log2((shot.widest / 2.8) ** 2);
    redraw(
      p.strip,
      soft(x0 - 10, 21, 'heron fills', { anchor: 'end', color: LOOK.color.ink }),
      svg('rect', { x: x0, y: 9, width: w, height: 15, fill: '#ffffff', opacity: 0.45 }),
      svg('rect', { x: x0, y: 9, width: Math.max(1.5, w * Math.min(1, fills)), height: 15, rx: 1.5, fill: COL.subject }),
      rule(x0 + w / 2, 5, x0 + w / 2, 28, COL.ink, 1.3, 1, '3 3'),
      soft(x0 + w, 21, `${Math.round(fills * 100)}%`, { anchor: 'end', color: fills > 0.88 ? '#ffffff' : LOOK.color.ink }),
      soft(x0 + w / 2 + 5, 21, fills < 0.5 ? 'half the height' : ''),
      soft(x0 - 10, 51, 'light lost', { anchor: 'end', color: CARD.light }),
      ...cells(x0, x0 + stops * 36, 39, 15, 36, COL.light),
      soft(x0 + Math.max(0, stops * 36) + 7, 51, stops < 0.05 ? `none: ${apertureLabel(shot.widest)}` : `${stops.toFixed(1)} stops: ${apertureLabel(shot.widest)}, not f/2.8`, { color: CARD.light }),
    );
    f.readout.textContent = `${Math.round(shot.angle)}° of the world across the frame. A heron ${distance(subjectTall, units)} tall, ${distance(scene.subjectAt, units)} away, fills ${Math.round(fills * 100)}% of the height. ` +
      `The lens opens no wider than ${apertureLabel(shot.widest)} here.`;
    if (t.goal === 'fill-frame' && fills > 0.5) t.done();
  };

  f.controls.append(zoomSlider(eqFocal, (v) => { eqFocal = v; paint(); }).node);
  t.waitFor(loadPhoto(photo, asset).then((l) => { image = l.image; paint(); }));
  paint();
  return f.node;
}, { options: photoOptions('distant-wildlife') });

/**
 * The reader should be able to work out that zooming throws away everything
 * outside a narrower wedge, and that what is left fills the frame. A marquee:
 * an evening lakeshore over the camera, the lens's wedge at its true angle,
 * and below it the print, which is the lit part of the view and nothing else.
 */
export const angleDiagram = figure(['narrow'], (_ctx, t) => {
  let eqFocal = 24;
  const half = () => Math.tan(((angleOfView(P950, fromEquivalent(P950, eqFocal)) / 2) * Math.PI) / 180);
  const art: Stage = stage(W, H, (c) => paintAngle(c, art, half()));
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const { cream, pale } = LOOK;

  const paint = () => {
    const angle = angleOfView(P950, fromEquivalent(P950, eqFocal));
    const wide = 2 * half() * 100;
    const times = eqFocal / 24;
    redraw(
      g,
      cream(14, 116, `${angle < 10 ? angle.toFixed(1) : Math.round(angle)}°`, { as: 'figure', color: GLOW.light }),
      pale(14, 134, 'of the world,'), pale(14, 149, 'side to side'),
      cream(386, 116, `${Math.round(eqFocal)} mm`, { as: 'title', anchor: 'end' }),
      pale(386, 134, times < 1.05 ? 'the wide end' : `everything ${times < 10 ? times.toFixed(1) : Math.round(times)}`, { anchor: 'end' }),
      times >= 1.05 && pale(386, 149, 'times bigger', { anchor: 'end' }),
      pale(PRINT.x + 8, PRINT.y + 17, 'the picture', { edge: 'rgba(16,20,28,0.6)' }),
      pale(CAM.x + 34, CAM.y + 28, 'you'),
    );
    art.paint();
    art.svg.setAttribute('aria-label', `A lakeshore above a camera. At ${Math.round(eqFocal)} mm the lens takes in a wedge ${angle.toFixed(1)} degrees wide, and the picture below shows only that part.`);
    f.readout.textContent = `At ${Math.round(eqFocal)} mm the frame holds ${angle < 10 ? angle.toFixed(1) : Math.round(angle)}° of the world, ${wide < 10 ? wide.toFixed(1) : wide.toFixed(0)} m wide at 100 m. Zooming in does not bring you closer: it throws away everything outside the wedge.${eqFocal > 900 ? ' The heron was there all along.' : ''}`;
    if (t.goal === 'narrow' && eqFocal > 800) t.done();
  };

  f.controls.append(zoomSlider(eqFocal, (v) => { eqFocal = v; paint(); }).node);
  paint();
  return f.node;
});

/**
 * The reader should be able to work out how many stops the lens gives up on
 * the way to 2000 mm. The widest aperture at each zoom, on a scale where every
 * stop is the same height, under the f/2.8 it starts from; the drop between
 * them is cut into cells of a stop.
 */
export const longEndDiagram = figure(['price'], (_ctx, t) => {
  const f = LOOK.frame(400, 250, 4);
  const g = svg('g');
  const at = (eq: number) => widestAperture(P950, fromEquivalent(P950, eq));
  const a = axes(LOOK, {
    x: 52, y: 34, w: 326, h: 164,
    across: { from: 24, to: 2000, log: true, marks: [24, 100, 500, [2000, '2000']], name: 'zoom, mm' },
    up: { from: 7.4, to: 2.55, log: true, marks: [[2.8, 'f/2.8'], [4, 'f/4'], [5.6, 'f/5.6'], [6.5, 'f/6.5']], name: 'widest the lens opens' },
  });
  const run = Array.from({ length: 60 }, (_, i) => 24 * (2000 / 24) ** (i / 59)).map((eq) => [eq, at(eq)] as const);
  f.svg.append(...a.ground, g);
  const { ink, soft } = LOOK;
  let eqFocal = 24;

  const paint = () => {
    const widest = at(eqFocal);
    const stops = Math.log2((widest * widest) / (2.8 * 2.8));
    const step = a.Y(2.8 * Math.SQRT2) - a.Y(2.8); // one stop down the scale
    const x = a.X(eqFocal);
    const n = Math.ceil(stops - 0.04);
    redraw(
      g,
      a.curve([[24, 2.8], [2000, 2.8]], COL.ink, 1.3, '5 4'),
      a.curve(run, COL.aperture),
      ...Array.from({ length: Math.max(0, n) }, (_, k) => svg('rect', { x: x - 8, y: a.Y(2.8) + k * step + 0.8, width: 16, height: Math.max(1, Math.min(1, stops - k) * step - 1.6), rx: 1.5, fill: COL.light })),
      a.dot(eqFocal, widest, COL.aperture, 5.5),
      ink(x < 120 ? x + 12 : x - 14, a.Y(widest) + (x < 120 ? 32 : 18), apertureLabel(widest), { anchor: x < 120 ? 'start' : 'end', color: CARD.aperture }),
      stops > 0.25 && ink(x > 250 ? x - 14 : x + 14, a.Y(2.8) + 18, `${stops.toFixed(1)} stops lost`, { anchor: x > 250 ? 'end' : 'start', color: CARD.light }),
      stops <= 0.25 && soft(210, a.Y(2.8) + 18, 'as wide as at 24 mm'),
    );
    f.svg.setAttribute('aria-label', `At ${Math.round(eqFocal)} mm the lens opens to ${apertureLabel(widest)}, ${stops.toFixed(1)} stops less light than f/2.8.`);
    f.readout.textContent = stops < 0.05
      ? 'At 24 mm the lens opens to f/2.8, the most light it ever lets in. Zoom in and watch what that costs.'
      : `At ${Math.round(eqFocal)} mm the lens opens no wider than ${apertureLabel(widest)}: ${stops.toFixed(1)} stops less light than at the wide end. The shutter has to be ${stops.toFixed(1)} stops slower, or the ISO that much higher, for the same picture.`;
    if (t.goal === 'price' && eqFocal >= 1200) t.done();
  };

  f.controls.append(zoomSlider(eqFocal, (v) => { eqFocal = v; paint(); }).node);
  paint();
  return f.node;
});

/** How deep the bee is, metres: it flies across the picture, so front to back is wingtip to wingtip. */
const INSECT = 0.028;

/**
 * The reader should be able to work out that up close the sharp band is about
 * as deep as the bee itself, so the aperture and the exact focus both
 * matter. Under the picture is the same thing from the side, to scale: the
 * bee, and the band sliding over it.
 */
export const closeUpFigure = figure<PhotoOptions>(['thin-band', 'whole-subject'], (ctx, t, options) => {
  const units = ctx.save.units;
  const photo = shotPhoto('flower-close', options?.photo);
  if (!photo?.scene) return noPhoto('a flower, close up').node;
  const scene = photo.scene;

  const f = shotFrame(photo, 4, 92);
  const { ink, soft } = LOOK;
  let n = 2.8;
  let focusAt = scene.subjectAt;

  const paint = () => {
    // Macro: at the wide end this camera focuses within a centimetre, which is
    // the only way to be this close to a flower at all.
    const shot = shoot(scene, { eqFocal: scene.eqFocal ?? 100, aperture: n, focusAt, macro: true });
    const band = shot.depth.far - shot.depth.near;
    const holds = shot.depth.near <= scene.subjectAt - INSECT / 2 + 0.002 && shot.depth.far >= scene.subjectAt + INSECT / 2 - 0.002;
    const clamped = shot.aperture > n + 0.05 ? ` The lens opens no wider than ${apertureLabel(shot.aperture)} at this zoom.` : '';
    f.paint(shot, `Sharp from ${distance(shot.depth.near, units)} to ${distance(shot.depth.far, units)}: a band ${band < 0.1 ? `${Math.round(band * 1000)} mm` : distance(band, units)} thick. ${holds ? 'The whole bee fits inside it.' : band >= INSECT ? 'It is thick enough for the bee, but in the wrong place.' : 'The bee is deeper than that, wingtip to wingtip.'}${clamped}`);
    // From the side, 1 mm of the world to 3.6 units.
    const mid = 200;
    const x = (m: number) => Math.min(396, Math.max(4, mid + (m - scene.subjectAt) * 3600));
    const [x1, x2] = [x(shot.depth.near), x(shot.depth.far)];
    const half = INSECT * 1800;
    const away = x1 > 392 ? 1 : x2 < 8 ? -1 : 0; // the band is off this end of the scale
    const lx = Math.min(300, Math.max(60, (x1 + x2) / 2));
    redraw(
      f.view.strip,
      ...(away ? [] : [
        svg('rect', { x: x1, y: 22, width: Math.max(2, x2 - x1), height: 44, fill: COL.focus, opacity: 0.26 }),
        rule(x1, 22, x1, 66, CARD.focus, 1.5), rule(x2, 22, x2, 66, CARD.focus, 1.5),
        ink(lx, 15, `sharp: ${Math.round(band * 1000)} mm`, { anchor: 'middle', color: CARD.focus }),
      ]),
      away !== 0 && ink(away > 0 ? 392 : 8, 15, away > 0 ? 'the sharp band is behind it →' : '← the sharp band is in front', { anchor: away > 0 ? 'end' : 'start', color: CARD.focus }),
      rule(8, 66, 392, 66, COL.ink, 1, 0.4),
      bee(mid, 46, half),
      soft(8, 84, 'nearer you'), soft(392, 84, 'farther', { anchor: 'end' }),
      soft(mid, 84, holds ? 'all of it sharp' : `bee, ${Math.round(INSECT * 1000)} mm wingtip to wingtip`, { anchor: 'middle', color: holds ? CARD.focus : LOOK.color.ink }),
    );
    if (t.goal === 'thin-band' && band < 0.08) t.done();
    if (t.goal === 'whole-subject' && holds) t.done();
  };

  f.controls.append(
    apertureSlider(n, (v) => { n = v; paint(); }).node,
    slider('Focus on', { min: scene.near, max: scene.subjectAt * 2.5, scale: 'log', value: focusAt, show: (v) => distance(v, units), onInput: (v) => { focusAt = v; paint(); }, color: 'focus' }).node,
  );
  f.start(t, paint);
  return f.node;
}, { options: (o) => (photoOptions('insect-close')(o).length ? photoOptions('flower-close')(o) : []) });

/** A bumblebee flying across the view, so seen here head on: its wings `half` toward you and `half` away. */
function bee(x: number, y: number, half: number): SVGElement {
  const wing = (k: 1 | -1) => svg('path', { d: `M${k * 9} -8C${k * 20} -23 ${k * 44} -24 ${k * 50} -14C${k * 47} -5 ${k * 24} -1 ${k * 9} -4Z`, fill: '#ffffff', 'fill-opacity': 0.75, stroke: COL.ink, 'stroke-width': 1 });
  return svg('g', { transform: `translate(${x} ${y}) scale(${(half / 50).toFixed(3)})` },
    wing(-1), wing(1),
    svg('path', { d: 'M-8 11L-13 20M8 11L13 20M-3 13L-4 21M3 13L4 21', stroke: COL.ink, 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round' }),
    svg('ellipse', { cx: 0, cy: 0, rx: 16.5, ry: 15, fill: '#25232a' }),
    svg('path', { d: 'M-16 -4C-13 -20 13 -20 16 -4C8 -9 -8 -9 -16 -4Z', fill: '#e2bd3c' }),
    svg('ellipse', { cx: 0, cy: 4, rx: 9.5, ry: 8.5, fill: '#25232a' }),
    svg('path', { d: 'M-4 -2Q0 -4 4 -2L3 8Q0 10 -3 8Z', fill: '#e2bd3c' }),
    svg('path', { d: 'M-4 -4L-8 -11M4 -4L8 -11', stroke: '#25232a', 'stroke-width': 1.6, fill: 'none', 'stroke-linecap': 'round' }));
}
