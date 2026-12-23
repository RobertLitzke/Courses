// Figures about light: how much of it reaches the sensor, the three dials
// that decide that, and what you pay for turning each one. ISO is the dial
// that costs grain, and grain is easiest to understand as counting: too few
// photons, and the count comes out rough.

import { svg } from 'didactics/dom';
import { label, line, note, redraw } from 'didactics/draw';
import { P950, SHUTTER_STEPS, apertureLabel, exposureValue, pixelNoise, shutterLabel } from '../../core/camera';
import { shoot } from '../../core/shot';
import { photoOptions, shotPhoto, type PhotoOptions } from '../picture';
import { COL, apertureSlider, figure, frame, isoSlider, slider, tint } from './kit';
import { CARD, LOOK, tone } from './look';
import { noPhoto, shotFrame } from './shot';

/** The scene in the stops figure: a bright overcast day. */
const OVERCAST = 12;
/** The darkest setting the figure offers: f/8, 1/4000 s, ISO 100. Every amount is counted in stops up from it. */
const DARKEST = exposureValue(8, 1 / 4000, 100);
/** The stops each dial adds to the darkest setting; what the scene needs is about six. */
export const stopsGiven = (n: number, shutter: number, iso: number) =>
  [DARKEST - exposureValue(n, 1 / 4000, 100), Math.log2(shutter * 4000), Math.log2(iso / 100)] as const;
const NEEDED = DARKEST - OVERCAST;

/**
 * The reader should be able to work out that exposure is a total: the three
 * dials' stops add up, so a stop given up on one can come back on any other.
 * Each dial's bar starts where the one above ends, on one scale of stops, and
 * the last bar's end is read against what the scene needs. Under the scale is
 * a step wedge, the gray a mid-gray card would come out at each total, and
 * the little picture is that exposure of a white egret on a dull day.
 */
export const stopsFigure = figure(['trade'], (_ctx, t) => {
  const f = LOOK.frame(400, 266, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;

  let n = 5.6;
  let shutter = 1 / 250;
  let iso = 400;
  let moved = false;

  const [X0, STOP, TOP, ROW] = [94, 17.6, 132, 26];
  const x = (stops: number) => X0 + stops * STOP;
  const paint = () => {
    const given = stopsGiven(n, shutter, iso);
    const total = given[0] + given[1] + given[2];
    const over = total - NEEDED;
    const right = Math.abs(over) < 0.34;
    const size = Math.abs(over).toFixed(1);
    const count = (s: number) => `${size === '1.0' && s ? '1 stop' : `${size} stops`}`;
    const need = x(NEEDED);
    let from = 0;
    const rows = ([['aperture', apertureLabel(n)], ['time', `${shutterLabel(shutter)} s`], ['sensor', `ISO ${iso}`]] as const).flatMap(([key, value], i) => {
      const y = TOP + i * ROW;
      const [a, b] = [x(from), x(from + given[i])];
      from += given[i];
      // A bar is cut at every whole stop, like the wedge under it.
      const cells = Array.from({ length: Math.ceil(given[i] - 0.08) }, (_, k) => svg('rect', {
        x: a + k * STOP + 0.5, y, width: Math.max(1, Math.min(STOP, b - a - k * STOP) - 1.2), height: 17, rx: 1.5, fill: COL[key],
      }));
      return [
        ink(84, y + 13, value, { anchor: 'end', color: CARD[key] }),
        svg('line', { x1: X0, x2: x(16.2), y1: y + 8.5, y2: y + 8.5, stroke: COL.ink, opacity: 0.14, 'stroke-width': 1 }),
        ...cells,
        given[i] < 0.05 ? svg('rect', { x: a - 1, y, width: 2, height: 17, fill: COL[key] }) : null,
        svg('line', { x1: b, x2: b, y1: y + 17, y2: i < 2 ? y + ROW : WEDGE, stroke: CARD[key], 'stroke-width': 1.5, 'stroke-dasharray': '2 2' }),
      ];
    });
    redraw(
      g,
      picture(over),
      ink(190, 42, right ? 'Exposed right' : `${count(1)} ${over > 0 ? 'bright' : 'dark'}`, { as: 'title', ...(right ? { color: CARD.focus } : {}) }),
      soft(190, 62, 'scene: overcast day'),
      soft(190, 78, `needs ${NEEDED.toFixed(0)} stops of light`, { color: CARD.light }),
      soft(190, 94, `dials give ${total.toFixed(1)}`),
      // What the scene needs, and how far the total is from it.
      svg('rect', { x: Math.min(need, x(total)), y: TOP - 8, width: Math.abs(x(total) - need), height: WEDGE - TOP + 8, fill: COL.light, opacity: right ? 0 : 0.26 }),
      ...rows,
      svg('line', { x1: need, x2: need, y1: TOP - 10, y2: WEDGE + 17, stroke: CARD.light, 'stroke-width': 2 }),
      soft(need, TOP - 14, 'needed', { anchor: 'middle', color: CARD.light }),
      // The wedge: a gray card's tone at each total.
      ...Array.from({ length: 16 }, (_, k) => svg('rect', { x: x(k), y: WEDGE, width: STOP + 0.3, height: 17, fill: tone(k + 0.5 - NEEDED) })),
      svg('rect', { x: X0, y: WEDGE, width: 16 * STOP, height: 17, fill: 'none', stroke: COL.ink, opacity: 0.4 }),
      soft(84, WEDGE + 13, 'gray card', { anchor: 'end' }),
      svg('path', { d: `M${x(total)} ${WEDGE + 2}l-6 -9h12z`, fill: COL.ink, stroke: LOOK.paper[0], 'stroke-width': 1 }),
      soft(X0, WEDGE + 33, 'comes out black'), soft(x(16), WEDGE + 33, 'white', { anchor: 'end' }),
    );
    f.svg.setAttribute('aria-label', `${apertureLabel(n)}, ${shutterLabel(shutter)} s and ISO ${iso} add up to ${total.toFixed(1)} stops of light; the scene needs ${NEEDED.toFixed(0)}.`);
    f.readout.textContent = right
      ? 'Right. Any pair of changes that cancel keeps it right: a stop narrower on the aperture, a stop longer on the shutter.'
      : `${count(1)} too ${over > 0 ? 'bright' : 'dark'}. ${over > 0 ? 'Take' : 'Put'} the same amount ${over > 0 ? 'off' : 'back on'} any dial, not only the one you moved.`;
    if (t.goal === 'trade' && moved && right) t.done();
  };

  const mark = () => (moved = true);
  f.controls.append(
    apertureSlider(n, (v) => { n = v; mark(); paint(); }).node,
    slider('Shutter', { steps: SHUTTER_STEPS.filter((s) => s <= 1 / 30), value: shutter, show: (v) => `${shutterLabel(v)} s`, onInput: (v) => { shutter = v; mark(); paint(); }, color: 'time' }).node,
    isoSlider(iso, (v) => { iso = v; mark(); paint(); }).node,
  );
  paint();
  return f.node;
});

/** The top of the step wedge in the stops figure. */
const WEDGE = 218;

/** A white egret in a gray marsh, `stops` from a right exposure, every tone by its reflectance. */
function picture(stops: number): SVGElement {
  const t = (reflects: number) => tone(stops, reflects);
  const d = (path: string, fill: string, more = {}) => svg('path', { d: path, fill, ...more });
  return svg('g', { transform: 'translate(16 14)' },
    svg('rect', { x: -3, y: -3, width: 162, height: 98, fill: '#fbfbfb', stroke: COL.ink, 'stroke-opacity': 0.25, 'stroke-width': 1 }),
    svg('rect', { width: 156, height: 92, fill: t(0.42) }),
    d('M0 40 C20 32 38 37 56 33 S104 29 122 35 S146 33 156 30 V58 H0Z', t(0.07)),
    d('M0 50 C30 46 60 51 90 48 S140 50 156 47 V62 H0Z', t(0.13)),
    svg('rect', { y: 58, width: 156, height: 34, fill: t(0.27) }),
    d('M0 66 H60 M96 70 H156 M10 80 H48 M100 84 H150', 'none', { stroke: t(0.4), 'stroke-width': 1.4 }),
    // Its reflection, then the bird: legs, body, neck, bill.
    d('M66 78 C72 88 90 88 100 80 L94 92 H74Z', t(0.35)),
    d('M80 60 V80 M87 60 V79', 'none', { stroke: t(0.03), 'stroke-width': 1.8 }),
    d('M66 48 C70 36 88 36 100 46 C108 53 116 60 120 68 C104 66 84 66 74 60 C68 57 65 53 66 48Z', t(0.92)),
    d('M84 47 C96 48 108 58 116 65 C102 63 88 58 84 47Z', t(0.62)),
    d('M71 52 C60 44 78 34 70 25 C67 21 64 20 62 20', 'none', { stroke: t(0.92), 'stroke-width': 6, 'stroke-linecap': 'round' }),
    d('M61 17 L44 21 L61 23.5Z', t(0.3)),
    svg('circle', { cx: 62.5, cy: 19, r: 1.1, fill: t(0.02) }),
    // Reeds, nearly black.
    d('M132 92 C133 70 130 56 126 44 M137 92 C138 66 141 52 146 40 M142 92 C143 76 148 66 154 58 M8 92 C9 76 6 66 2 58 M14 92 C14 74 17 64 21 54', 'none', { stroke: t(0.03), 'stroke-width': 2 }));
}

/**
 * Noise on a real photograph. The scene's light is fixed, so raising ISO
 * buys a faster shutter and pays in grain; the reader can see the trade
 * instead of being told about it.
 */
export const isoFigure = figure<PhotoOptions>(['grain', 'enough-light'], (_ctx, t, options) => {
  const photo = shotPhoto('low-light', options?.photo) ?? shotPhoto('overcast-forest');
  if (!photo?.scene) return noPhoto('a bird after dark').node;
  const scene = photo.scene;

  const f = shotFrame(photo, 3);
  let iso = 100;
  let ev = scene.ev ?? 9;

  const paint = () => {
    // The camera is in shutter-priority: the aperture is wide open, and the
    // shutter is whatever this ISO can afford.
    const open = shoot(scene, { eqFocal: scene.eqFocal ?? 200, iso });
    const shutter = 1 / 2 ** (ev + Math.log2(iso / 100) - Math.log2(open.aperture * open.aperture));
    const shot = shoot({ ...scene, ev }, { eqFocal: scene.eqFocal ?? 200, iso, shutter, aperture: open.widest });
    const say = `${shutterLabel(shot.shutter)} s at ISO ${iso}. ` +
      (shot.render.noise > 0.02
        ? 'The grain is in every flat area now: that is the sensor counting too few photons.'
        : shot.shaky
          ? 'Clean, but the shutter is too slow to hold by hand at this zoom.'
          : 'Clean, and fast enough to hold.');
    f.paint(shot, say);
    if (t.goal === 'grain' && shot.render.noise > 0.02) t.done();
    if (t.goal === 'enough-light' && !shot.shaky && shot.render.noise < 0.012) t.done();
  };

  f.controls.append(
    isoSlider(iso, (v) => { iso = v; paint(); }).node,
    slider('The light', 5, 15, 0.5, ev, (v) => (v >= 14 ? 'bright sun' : v >= 12 ? 'overcast' : v >= 9 ? 'under trees' : v >= 7 ? 'dusk' : 'almost dark'), (v) => { ev = v; paint(); }, 'light').node,
  );
  f.start(t, paint);
  return f.node;
}, { options: photoOptions('low-light') });

/**
 * Why grain is counting: a patch of sensor shown as the photons that land on
 * it. Raising ISO does not add light; it multiplies a smaller count, and the
 * roughness of a small count is what grain is.
 */
export const photonsDiagram = figure(['count'], (_ctx, t) => {
  const W = 400;
  const H = 180;
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let iso = 100;

  const paint = () => {
    const { electrons, sigma } = pixelNoise(P950, iso, 0.18, 1);
    // One dot stands for a fixed number of electrons, so the dots thin out as
    // ISO rises: the same brightness, counted from less light.
    const dots = Math.max(1, Math.round(electrons / 18));
    const rng = mulberry(1234);
    redraw(
      g,
      svg('rect', { x: 20, y: 20, width: 170, height: 120, fill: tint(COL.sensor, 0.1), stroke: COL.sensor, 'stroke-width': 1.4 }),
      ...Array.from({ length: Math.min(600, dots) }, () =>
        svg('circle', { cx: 24 + rng() * 162, cy: 24 + rng() * 112, r: 1.5, fill: COL.light }),
      ),
      note(105, 156, `${Math.round(electrons)} photons caught`, { anchor: 'middle', soft: true }),
      // The same patch, amplified to the same brightness, with its roughness.
      ...Array.from({ length: 36 }, (_, i) => {
        const v = Math.min(1, Math.max(0, 0.45 + gaussish(rng) * sigma * 2.2));
        return svg('rect', {
          x: 230 + (i % 6) * 22,
          y: 24 + Math.floor(i / 6) * 19,
          width: 22,
          height: 19,
          fill: `rgb(${Math.round(v * 255)},${Math.round(v * 250)},${Math.round(v * 240)})`,
        });
      }),
      svg('rect', { x: 230, y: 24, width: 132, height: 114, fill: 'none', stroke: COL.sensor, 'stroke-width': 1.4 }),
      note(296, 156, 'as the picture shows it', { anchor: 'middle', soft: true }),
      line(196, 80, 224, 80, COL.soft, 1.2),
      label(210, 72, `×${Math.round(iso / 100)}`, { anchor: 'middle', size: 'small', soft: true }),
    );
    f.readout.textContent = `At ISO ${iso} a mid-grey is made from about ${Math.round(electrons)} photons a pixel. The count is out by about its own square root every time, which is ${(sigma * 100).toFixed(1)}% of white: that is the grain.`;
    if (t.goal === 'count' && iso >= 1600) t.done();
  };

  f.controls.append(isoSlider(iso, (v) => { iso = v; paint(); }).node);
  paint();
  return f.node;
});

/** A small deterministic generator, so the dots stay put between redraws. */
function mulberry(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Roughly normal, from three uniforms: enough for a drawing. */
const gaussish = (rng: () => number) => rng() + rng() + rng() - 1.5;

