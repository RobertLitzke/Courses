// Figures about the lens itself: compression, which is really about where
// you stand (a far moon behind a near pine grows as you back away and zoom
// in, the pine kept the same size), and reach, where cropping a shorter shot
// stands in for more zoom and costs pixels.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { P950, angleOfView, fromEquivalent } from '../../core/camera';
import { shoot, settingsLine } from '../../core/shot';
import { MOONRISE, place, standFor, type Placed } from '../../core/stage';
import { stagePictures } from '../stage/pictures';
import { stageRenderer } from '../stage/render';
import { COL, choices, distance, figure, frame, slider, zoomSlider } from './kit';
import { CARD, LOOK } from './look';
import { print } from './print';
import { rule } from './strips';

const W = 760;
const H = Math.round((W * P950.sensor.h) / P950.sensor.w);

/** The moon's angular size, degrees. */
const MOON_DEG = (3.474e6 / 3.844e8) * (180 / Math.PI);

/**
 * The reader should be able to work out that only distance changes how big two
 * things look against each other. The strip lays the two angles side by side
 * on one scale: the moon's never changes, the pine's shrinks as you walk back,
 * and zooming moves neither.
 *
 * The moon behind the pine. Zoom with "walk back" on and the camera steps
 * back to keep the pine a fifth of the frame: the moon swells behind it,
 * because it is the only thing that does not get farther away. With "stay
 * put" the zoom only crops, and the moon and the pine grow together: the
 * focal length never changed how big one looks against the other.
 */
export const compressionFigure = figure(['moon-big'], (ctx, t) => {
  const units = ctx.save.units;
  const stage = MOONRISE;
  const canvas = el('canvas.shot', { width: W, height: H, role: 'img', 'aria-label': 'A pine on a ridge with the moon behind it' }) as HTMLCanvasElement;
  const { node, caption, strip } = print(canvas, { strip: 80 });
  const f = frame({ drawing: node, lines: 4 });
  const { ink, soft } = LOOK;
  f.node.classList.add('shot-body');
  const renderer = stageRenderer(canvas);
  let pictures: ReadonlyMap<string, HTMLImageElement | HTMLCanvasElement> = new Map();
  let planes = stage.planes;

  let eqFocal = 200;
  let walk = true;
  /** Where the camera stands when it stays put: where 200 mm frames the pine. */
  const fixed = standFor(stage, fromEquivalent(P950, 200));
  let frameId = 0;
  let latest: Placed[] = [];

  const paint = () => {
    const focal = fromEquivalent(P950, eqFocal);
    const stand = walk ? standFor(stage, focal) : fixed;
    const placed = place({ ...stage, planes }, { focal, n: 5.6, stand, focusAt: stand });
    latest = placed;
    if (!frameId) frameId = requestAnimationFrame(() => { frameId = 0; renderer.draw(latest, pictures); });
    const tall = (angleOfView(P950, focal) * P950.sensor.h) / P950.sensor.w; // the frame's height, degrees
    const moon = MOON_DEG / tall;
    const pine = (stage.subjectTall / stand) * (180 / Math.PI) / tall;
    const ratio = MOON_DEG / ((stage.subjectTall / stand) * (180 / Math.PI));
    caption.textContent = `${settingsLine(shoot({ subjectAt: stand, near: stand, far: null, ev: 10 }, { eqFocal, aperture: 5.6 }))} · ${distance(stand, units)} from the pine`;
    f.readout.textContent = `From ${distance(stand, units)} away the moon is ${(moon * 100).toFixed(0)}% of the frame's height and the pine ${pine > 1 ? 'more than fills it' : `${(pine * 100).toFixed(0)}%`}. ` +
      `The moon looks ${ratio < 1 ? `${(1 / ratio).toFixed(1)} times smaller than` : `${ratio.toFixed(1)} times as tall as`} the pine, and only walking changes that.`;
    const [x0, deg] = [62, 96]; // units to a degree
    const tree = MOON_DEG / ratio;
    const end = Math.min(386, x0 + tree * deg);
    const off = x0 + tree * deg > 386;
    redraw(
      strip,
      ink(x0 - 8, 22, 'moon', { anchor: 'end' }),
      svg('rect', { x: x0, y: 9, width: MOON_DEG * deg, height: 17, rx: 1.5, fill: '#fdf6df', stroke: COL.ink, 'stroke-width': 1 }),
      soft(x0 + MOON_DEG * deg + 8, 22, `${MOON_DEG.toFixed(2)}° across, from anywhere`),
      ink(x0 - 8, 50, 'pine', { anchor: 'end' }),
      off ? svg('path', { d: `M${x0} 37H386l-7 4.25l7 4.25l-7 4.25l7 4.25H${x0}Z`, fill: '#3b5a4d' }) : svg('rect', { x: x0, y: 37, width: Math.max(2, end - x0), height: 17, rx: 1.5, fill: '#3b5a4d' }),
      end - x0 > 200 ? soft(x0 + 8, 50, `${tree < 10 ? tree.toFixed(1) : Math.round(tree)}° tall from ${distance(stand, units)}`, { color: '#ffffff' }) : soft(end + 8, 50, `${tree.toFixed(2)}° tall from ${distance(stand, units)}`),
      soft(x0, 74, 'how big each looks from where you stand'),
    );
    if (t.goal === 'moon-big' && walk && moon >= 0.5) t.done();
  };

  const pick = choices(['Walk back as you zoom', 'Stay put'], (i) => { walk = i === 0; paint(); });
  f.controls.append(el('div.fig-row', {}, pick.node), zoomSlider(eqFocal, (v) => { eqFocal = v; paint(); }).node);
  pick.pick(0);
  t.waitFor(stagePictures(stage).then((got) => { pictures = got.pictures; planes = got.planes; paint(); }));
  paint();
  return f.node;
});

/** What a picture's pixels across are enough for. */
const USES = [
  { name: 'phone', px: 1080 },
  { name: 'computer screen', px: 1920 },
  { name: 'A4 print', px: 3500 },
] as const;

/**
 * The reader should be able to work out how many pixels a crop leaves, and
 * what that is enough for. The heron should fill a quarter of the finished
 * picture's width. At 2000 mm it does with all 4608 pixels; at a shorter zoom
 * the frame is cropped to put it there. The sensor is drawn with the part the
 * crop keeps, and one scale of pixels across sets what is left against what a
 * phone, a screen and a print need.
 */
export const cropFigure = figure(['screen'], (_ctx, t) => {
  const f = LOOK.frame(400, 274, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  let eqFocal = 2000;

  const paint = () => {
    const keep = eqFocal / 2000; // the share of the frame's width the crop keeps
    const px = Math.round(P950.pixelsAcross * keep);
    // The sensor, 4608 × 3456, drawn 188 wide.
    const [sx, sy, sw, sh] = [14, 30, 188, 141];
    const [kw, kh] = [sw * keep, sh * keep];
    const [kx, ky] = [sx + (sw - kw) / 2, sy + (sh - kh) / 2];
    const ok = (need: number) => px >= need;
    // The finished picture beside it: always the same framing, and coarser as the pixels run out.
    const [fx, fy, fw, fh] = [232, 48, 154, 115.5];
    const x0 = 14;
    const per = 372 / P950.pixelsAcross;
    const x = (v: number) => x0 + v * per;
    redraw(
      g,
      ink(sx, 20, 'the sensor', { color: CARD.sensor }),
      svg('rect', { x: sx, y: sy, width: sw, height: sh, fill: '#93a3ac' }),
      svg('rect', { x: sx, y: sy + sh * 0.62, width: sw, height: sh * 0.38, fill: '#6f838d' }),
      svg('path', { d: `M${sx} ${sy}h${sw}v${sh}h${-sw}ZM${kx} ${ky}v${kh}h${kw}v${-kh}Z`, fill: '#26282b', opacity: 0.5 }),
      heronAt(sx + sw / 2, sy + sh * 0.5, kw * 0.25),
      svg('rect', { x: sx, y: sy, width: sw, height: sh, fill: 'none', stroke: COL.sensor, 'stroke-width': 2 }),
      svg('rect', { x: kx, y: ky, width: kw, height: kh, fill: 'none', stroke: COL.light, 'stroke-width': 2.2 }),
      svg('path', { d: `M${kx + kw} ${ky}L${fx} ${fy}M${kx + kw} ${ky + kh}L${fx} ${fy + fh}`, stroke: CARD.light, 'stroke-width': 1, 'stroke-dasharray': '3 3' }),
      ink(fx, 20, 'the finished picture'),
      soft(fx, 37, keep >= 0.999 ? 'no crop needed' : `crop to ${(keep * 100).toFixed(0)}% of the width`, { color: CARD.light }),
      svg('rect', { x: fx - 3, y: fy - 3, width: fw + 6, height: fh + 6, fill: '#fafaf9', stroke: COL.ink, 'stroke-opacity': 0.25 }),
      svg('rect', { x: fx, y: fy, width: fw, height: fh, fill: '#93a3ac' }),
      svg('rect', { x: fx, y: fy + fh * (0.5 + Math.min(0.5, 0.12 / keep)), width: fw, height: Math.max(0, fh * (0.5 - Math.min(0.5, 0.12 / keep))), fill: '#6f838d' }),
      heronAt(fx + fw / 2, fy + fh / 2, fw * 0.25),
      // Pixels across, on one scale.
      ink(x0, 196, `${px} pixels across`, { color: CARD.sensor }),
      svg('rect', { x: x0, y: 206, width: 372, height: 16, fill: '#ffffff', opacity: 0.45 }),
      svg('rect', { x: x0, y: 206, width: Math.max(2, px * per), height: 16, rx: 1.5, fill: COL.sensor }),
      ...USES.flatMap((u, i) => [
        rule(x(u.px), 202, x(u.px), 236, ok(u.px) ? CARD.focus : CARD.time, 1.8, 1, ok(u.px) ? '' : '3 3'),
        ink(x(u.px) - 4, i === 1 ? 266 : 250, `${ok(u.px) ? '✓' : '✗'} ${u.name}, ${u.px}`, { anchor: 'middle', color: ok(u.px) ? CARD.focus : CARD.time }),
        i === 1 && rule(x(u.px), 236, x(u.px), 254, ok(u.px) ? CARD.focus : CARD.time, 1, 0.6),
      ]),
    );
    const enough = USES.filter((u) => ok(u.px)).map((u) => u.name);
    f.readout.textContent = `Zoomed to ${Math.round(eqFocal)} mm, the heron needs ${keep >= 0.999 ? 'no crop' : `a crop to ${(keep * 100).toFixed(0)}% of the frame's width`}, leaving ${px} pixels across. ` +
      (enough.length ? `Enough for ${enough[enough.length - 1] === 'A4 print' ? 'an A4 print' : `a ${enough[enough.length - 1]}`}.` : 'Not enough even for a phone screen.');
    if (t.goal === 'screen' && Math.round(eqFocal) <= 1000 && px >= 1920) t.done();
  };

  f.controls.append(slider('Zoom', { min: 200, max: 2000, scale: 'log', value: eqFocal, show: (v) => `${Math.round(v)} mm`, onInput: (v) => { eqFocal = v; paint(); }, color: 'aperture' }).node);
  paint();
  return f.node;
});

/** A standing heron, `wide` across from bill to tail, its middle at (x, y). */
export function heronAt(x: number, y: number, wide: number, color: string = COL.subject): SVGElement {
  return svg('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(wide / 60).toFixed(3)})` },
    svg('path', { d: 'M0 22L1 36L-2 50M8 22L10 36L8 50', fill: 'none', stroke: color, 'stroke-width': 2, 'stroke-linecap': 'round' }),
    svg('path', { d: 'M-30 -39L-14 -44C-9 -46 -3 -43 -4 -38C-6 -28 -14 -22 -8 -12C-7 -10 -5 -8 -3 -7C10 -10 20 0 30 18C18 18 4 24 -6 14C-14 6 -14 -4 -15 -10C-22 -22 -11 -28 -12 -37Z', fill: color }));
}
