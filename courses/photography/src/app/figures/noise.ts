// Figures about noise and the light running out: how a noisy picture cleans
// up when it is shown smaller (neighbouring pixels pooled, their errors
// averaging out), and dusk as a clock, the light falling a stop every few
// minutes and the ISO a shot needs climbing with it.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { ISO_STEPS, P950, SHUTTER_STEPS, apertureLabel, fromEquivalent, isoFor, pixelNoise, safeShutter, widestAperture } from '../../core/camera';
import { settingsLine, shoot } from '../../core/shot';
import { makeRng } from 'didactics/rng';
import { asset } from '../asset';
import { develop, loadPhoto } from '../photo/film';
import { COL, choices, figure, frame, seconds, slider, type Options } from './kit';
import { CARD, LOOK } from './look';
import { print } from './print';
import { noPhoto } from './shot';
import { grainOf, patch, rule } from './strips';
import { PHOTOS, credit } from '../picture';

/** How the picture is looked at: how many sensor pixels each screen pixel pools. */
const VIEWS = [
  { name: 'Every pixel', say: 'every pixel of the sensor, one to one', pooled: 1 },
  { name: 'Half size', say: 'half size, four pixels to a dot', pooled: 4 },
  { name: 'On a phone', say: 'the whole picture on a phone, some 36 pixels to a dot', pooled: 36 },
] as const;

/** Where the 100% view looks: the heron's eye, as a share of the photo's width and height. */
const EYE = { x: 0.57, y: 0.21 };

/**
 * The reader should be able to work out that grain shrinks when many pixels
 * are averaged into each dot: under the picture, the pixels of an even gray
 * card on the left, and on the right the dots the screen makes of them.
 *
 * The same photo at the same ISO, looked at three ways. At 100% every
 * pixel's own count shows, error and all; shown whole on a phone each dot is
 * the average of dozens of pixels and the errors mostly cancel. Grain is a
 * question of how big the picture will be seen.
 *
 * The exposure is right at every ISO (the shutter makes up the difference),
 * so the picture underneath never changes: it is developed once, and only
 * the view and the noise are redrawn. The noise is shot noise for each
 * pixel's own brightness, added in linear light.
 */
export const poolingFigure = figure<Options>(['phone'], (_ctx, t, options) => {
  const photo = PHOTOS.find((p) => p.id === (options?.photo ?? 'low-light-01'));
  if (!photo?.scene) return noPhoto('a bird after dark').node;
  const scene = photo.scene;
  const W = 760;
  const H = Math.round((W * photo.height) / photo.width);
  const canvas = el('canvas.shot', { width: W, height: H, role: 'img', 'aria-label': 'A night heron on a ledge, with its grain' }) as HTMLCanvasElement;
  const { node, caption, strip } = print(canvas, { credit: credit(photo), strip: 92 });
  const f = frame({ drawing: node, lines: 3 });
  const { ink, soft } = LOOK;
  f.node.classList.add('shot-body');
  const g = canvas.getContext?.('2d', { willReadFrequently: true }) ?? null;

  let iso = 3200;
  let view = 0;
  let touched = false;
  let base: HTMLCanvasElement | null = null;
  const rng = makeRng(5);
  const gauss = () => {
    const u = Math.max(1e-9, rng());
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
  };

  const paint = () => {
    const eqFocal = scene.eqFocal ?? 200;
    const open = shoot(scene, { eqFocal, iso });
    const shutter = (open.widest * open.widest) / 2 ** ((scene.ev ?? 9) + Math.log2(iso / 100));
    const shot = shoot(scene, { eqFocal, iso, shutter, aperture: open.widest });
    const v = VIEWS[view];
    const { sigma } = pixelNoise(P950, iso, 0.18, v.pooled);
    caption.textContent = settingsLine(shot);
    f.readout.textContent = `ISO ${iso}, seen as ${v.say}: in a mid-gray the grain is ${(sigma * 100).toFixed(1)}% of white. ` +
      (sigma < 0.012 ? 'Smooth enough that nobody would call it grainy.' : sigma < 0.025 ? 'Grainy if you look for it.' : 'Plainly grainy.');
    // Twelve by six pixels of a gray card, and what is left of their roughness once pooled.
    const side = Math.sqrt(v.pooled);
    const raw = grainOf(72, pixelNoise(P950, iso, 0.18).sigma, 9);
    const dots = Array.from({ length: 72 / v.pooled }, (_, i) => {
      const [cx, cy] = [(i % (12 / side)) * side, Math.floor(i / (12 / side)) * side];
      let sum = 0;
      for (let a = 0; a < side; a++) for (let b = 0; b < side; b++) sum += raw[(cy + b) * 12 + cx + a];
      return sum / v.pooled;
    });
    redraw(
      strip,
      soft(14, 14, 'a gray card, pixel by pixel'),
      ...patch(14, 21, 12, 11, raw),
      svg('rect', { x: 14, y: 21, width: 11 * side, height: 11 * side, fill: 'none', stroke: COL.light, 'stroke-width': 2.4 }),
      svg('path', { d: 'M156 50h32v-7l13 12l-13 12v-7h-32Z', fill: COL.sensor }),
      ink(177, 38, `${v.pooled} to 1`, { anchor: 'middle', color: CARD.sensor }),
      soft(212, 14, 'as dots on the screen'),
      ...patch(212, 21, 12 / side, 11 * side, dots),
      svg('rect', { x: 212, y: 21, width: 11 * side, height: 11 * side, fill: 'none', stroke: COL.light, 'stroke-width': 2.4 }),
      ink(354, 50, `${(sigma * 100).toFixed(1)}%`, { color: sigma < 0.012 ? CARD.focus : CARD.sensor }), soft(354, 66, 'rough'),
    );
    if (g && base) {
      // The share of the photo's width on screen: 760 of the sensor's 4608 pixels at one to one.
      const share = Math.min(1, (Math.sqrt(v.pooled) * W) / P950.pixelsAcross);
      const sw = base.width * share;
      const sh = (sw * H) / W;
      const sx = Math.min(base.width - sw, Math.max(0, EYE.x * base.width - sw / 2));
      const sy = Math.min(base.height - sh, Math.max(0, EYE.y * base.height - sh / 2));
      g.imageSmoothingEnabled = true;
      g.drawImage(base, sx, sy, sw, sh, 0, 0, W, H);
      const img = g.getImageData(0, 0, W, H);
      const d = img.data;
      const white = P950.fullWell * (P950.iso.min / iso);
      const read = P950.readNoise * P950.readNoise;
      const pool = Math.sqrt(v.pooled);
      for (let i = 0; i < d.length; i += 4) {
        const lum = (TO_LIN[d[i]] * 0.2126 + TO_LIN[d[i + 1]] * 0.7152 + TO_LIN[d[i + 2]] * 0.0722);
        const s = Math.sqrt(lum * white + read) / white / pool;
        const shared = gauss() * s;
        for (let c = 0; c < 3; c++) {
          const lin = Math.max(0, TO_LIN[d[i + c]] + shared + gauss() * s * 0.4);
          d[i + c] = Math.round(255 * toSrgb(Math.min(1, lin)));
        }
      }
      g.putImageData(img, 0, 0);
    }
    if (t.goal === 'phone' && touched && iso >= 3200 && view === 2) t.done();
  };

  t.waitFor(loadPhoto(photo, asset).then((loaded) => {
    const c = document.createElement('canvas');
    c.width = loaded.image.naturalWidth;
    c.height = loaded.image.naturalHeight;
    const shot = shoot(scene, { eqFocal: scene.eqFocal ?? 200, iso: 100, shutter: 1 / 15 });
    develop(c, loaded, { ...shot.render, crop: 1, noise: 0, exposure: 1, shake: 0, smear: 0 });
    base = c;
    paint();
  }));

  const isoSteps = ISO_STEPS.filter((s) => s >= 400);
  const pick = choices(VIEWS.map((v) => v.name), (i) => { view = i; touched = true; paint(); });
  f.controls.append(
    el('div.fig-row', {}, pick.node),
    slider('ISO', { steps: isoSteps, value: iso, show: (v) => String(v), onInput: (v) => { iso = v; touched = true; paint(); }, color: 'sensor' }).node,
  );
  pick.pick(0);
  paint();
  return f.node;
}, { options: (o) => (o?.photo === undefined || PHOTOS.some((p) => p.id === o.photo && p.scene) ? [] : [`no photo "${String(o?.photo)}"`]) });

const TO_LIN = Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const toSrgb = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

/** The light after sunset, as an exposure value: about a stop every four minutes. */
export const duskEv = (minutes: number): number => 12 - minutes / 4;

/** The ISO grain starts to show at. */
const CLEAN = 1600;

/**
 * The reader should be able to work out how long after sunset a clean picture
 * lasts, and how many minutes a slower shutter buys back. A bird on a post at
 * 1000 mm, the lens wide open: the ISO that exposes it climbs a stop every
 * four minutes, past where grain shows and on past the camera's limit. The
 * dashed line is the shutter the figure starts from.
 */
export const duskFigure = figure(['late'], (_ctx, t) => {
  const f = LOOK.frame(400, 250, 4);
  const { ink, soft } = LOOK;

  const eqFocal = 1000;
  const focal = fromEquivalent(P950, eqFocal);
  const n = widestAperture(P950, focal);
  const safe = safeShutter(eqFocal, true);

  const FIRST = 1 / 500;
  let minutes = 10;
  let shutter = FIRST;

  const [MAX, lo, hi] = [45, 100, 102400];
  const a = axes(LOOK, {
    x: 58, y: 34, w: 324, h: 168,
    across: { from: 0, to: MAX, marks: [0, 15, 30, 45], name: 'minutes after sunset' },
    up: { from: lo, to: hi, log: true, marks: [[100, '100'], [400, '400'], [1600, '1600'], [6400, '6400'], [25600, '25600']], name: 'ISO needed' },
  });
  const g = svg('g');
  const band = (from: number, to: number, color: string, alpha: number) => a.between([[0, to], [MAX, to]], [[0, from], [MAX, from]], color, alpha);
  f.svg.append(...a.ground, band(lo, CLEAN, COL.focus, 0.2), band(CLEAN, P950.iso.max, COL.sensor, 0.2), band(P950.iso.max, hi, COL.ink, 0.34), g);
  /** The run of ISO needed at a shutter, kept inside the panel. */
  const run = (T: number) => Array.from({ length: 181 }, (_, i) => (i / 180) * MAX).map((m) => [m, isoFor(duskEv(m), n, T)] as const).filter(([, v]) => v >= lo && v <= hi);

  const paint = () => {
    const need = isoFor(duskEv(minutes), n, shutter);
    const shaky = shutter > safe * 1.05;
    const over = need > P950.iso.max;
    const ok = need <= CLEAN && !shaky;
    // When this shutter's ISO reaches the edge of clean.
    const last = 4 * (12 - (Math.log2((n * n) / shutter) - Math.log2(CLEAN / 100)));
    const at = Math.min(hi, Math.max(lo, need));
    const color = ok ? COL.focus : over ? COL.time : COL.sensor;
    redraw(
      g,
      Math.abs(Math.log2(shutter / FIRST)) > 0.2 && a.curve(run(FIRST), COL.ink, 1.3, '5 4'),
      a.curve(run(shutter), CARD.time, 2.6),
      last > 0 && last < MAX && rule(a.X(last), a.Y(CLEAN), a.X(last), a.Y(lo), CARD.focus, 1.4, 1, '3 3'),
      soft(66, a.Y(40000), 'the camera stops at 6400', { color: LOOK.color.ink }),
      soft(376, a.Y(2700), 'grain shows', { anchor: 'end', color: CARD.sensor }),
      soft(376, a.Y(130), 'clean', { anchor: 'end', color: CARD.focus }),
      rule(a.X(minutes), 34, a.X(minutes), 202, CARD.light, 1.4),
      a.dot(minutes, at, color, 6),
      ink(a.X(minutes) + (minutes > 32 ? -9 : 9), Math.max(48, Math.min(196, a.Y(at) + (minutes > 32 ? -9 : 17))), over ? `${Math.log2(need / P950.iso.max).toFixed(1)} stops short` : `ISO ${Math.round(need / 10) * 10}`, { anchor: minutes > 32 ? 'end' : 'start', color: over ? CARD.time : ok ? CARD.focus : CARD.sensor, edge: 'rgba(238,239,240,0.85)' }),
      ink(58, 236, shaky ? `${seconds(shutter)} is too slow to hold` : last > 0 ? `at ${seconds(shutter)}, clean for ${Math.round(Math.min(MAX, last))} min` : `at ${seconds(shutter)}, never clean`, { color: shaky ? CARD.time : LOOK.color.ink }),
    );
    const isoSay = over ? `ISO ${(Math.round(need / 100) * 100).toLocaleString('en-US')}, which the camera does not have: the picture comes out ${Math.log2(need / P950.iso.max).toFixed(1)} stops dark` : `ISO ${Math.round(need / 10) * 10}`;
    f.readout.textContent = `${Math.round(minutes)} minutes after sunset, at ${eqFocal} mm, ${apertureLabel(n)} and ${seconds(shutter)}, the bird needs ${isoSay}. ` +
      (shaky ? 'And the shutter is now slower than a braced hand can hold at this zoom.'
        : ok ? 'Clean, and steady enough to hold braced.' : over ? '' : need > CLEAN ? 'It will be grainy.' : '');
    if (t.goal === 'late' && minutes >= 15 && ok) t.done();
  };

  const shutters = SHUTTER_STEPS.filter((s) => s >= 1 / 2000 && s <= 1 / 8);
  f.controls.append(
    slider('Minutes after sunset', { min: 0, max: MAX, step: 1, value: minutes, show: (v) => `${v} min`, onInput: (v) => { minutes = v; paint(); }, color: 'light' }).node,
    slider('Shutter', { steps: shutters, value: shutter, show: seconds, onInput: (v) => { shutter = v; paint(); }, color: 'time' }).node,
  );
  paint();
  return f.node;
});
