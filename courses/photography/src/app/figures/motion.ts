// Figures about time: how long the shutter stays open, what moves while it is
// open, and which of the two blurs you are looking at. A bird's wings and your
// own hands are two different problems with the same dial.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { shoot } from '../../core/shot';
import { photoOptions, shotPhoto, type PhotoOptions } from '../picture';
import { SHUTTER_STEPS } from '../../core/camera';
import { COL, distance, figure, seconds, shutterSlider, slider, zoomSlider } from './kit';
import { CARD, LOOK, tone } from './look';
import { noPhoto, shotFrame } from './shot';
import { cells, pointer, rule } from './strips';

/** A smear shows once it covers this share of the frame's width. */
const SHOWS = 0.004;

/**
 * The reader should be able to tell the bird smearing apart from the whole
 * frame smearing, and find which fix each needs. The two smears are measured
 * under the picture against the width at which a smear starts to show.
 *
 * The shutter on a photograph: a bird in flight, a shutter dial, and a switch
 * for the stabiliser. Slow enough and the bird smears; slower still and the
 * whole frame smears with your hands. The stabiliser helps with one of them
 * and not at all with the other, which is the thing to come away with.
 */
export const shutterFigure = figure<PhotoOptions>(['freeze', 'see-shake'], (_ctx, t, options) => {
  const photo = shotPhoto('bird-in-flight', options?.photo);
  if (!photo?.scene) return noPhoto('a bird in flight').node;
  const scene = photo.scene;

  const f = shotFrame(photo, 3, 88);
  const { ink, soft } = LOOK;
  let shutter = 1 / 60;
  let vr = true;
  const eqFocal = scene.eqFocal ?? 1200;

  const paint = () => {
    // The camera in shutter priority keeps the exposure right (with a grey
    // filter where the light is too bright even at f/8 and ISO 100), so only
    // the blur changes here.
    const taken = shoot(scene, { eqFocal, shutter, vr });
    const shot = { ...taken, render: { ...taken.render, exposure: Math.min(1, taken.render.exposure) } };
    const smear = shot.render.smear;
    const shake = shot.render.shake;
    const blurry = (x: number) => x > SHOWS;
    const say = !blurry(smear) && !blurry(shake)
      ? `Sharp. At ${eqFocal} mm the rule of thumb calls ${seconds(shot.safeShutter)} the slowest safe hand-held shutter${vr ? ' with the stabiliser on' : ''}.`
      : blurry(smear) && blurry(shake)
        ? 'Both blurs at once: the bird is smeared against the sky, and the whole frame is smeared with it.'
        : blurry(smear)
          ? 'The bird smears and the background does not: that is the subject moving, and only a faster shutter fixes it.'
          : 'The whole frame smears together: that is your hands, and the stabiliser or a tripod fixes it.';
    f.paint(shot, say);
    const [x0, w] = [92, 292];
    const x = (v: number) => x0 + (w * Math.log(Math.min(0.2, Math.max(0.0001, v)) / 0.0001)) / Math.log(2000);
    const bar = (y: number, v: number, name: string, color: string, word: string) => [
      soft(x0 - 8, y + 12, name, { anchor: 'end', color: word }),
      svg('rect', { x: x0, y, width: w, height: 15, fill: '#ffffff', opacity: 0.45 }),
      svg('rect', { x: x0, y, width: Math.max(2, x(v) - x0), height: 15, rx: 1.5, fill: color, opacity: blurry(v) ? 1 : 0.45 }),
      // Inside a long bar, else after it, and never across the line where a smear starts to show.
      x(v) > x(SHOWS) + 50 ? ink(x(v) - 6, y + 12, amount(v), { anchor: 'end', color: '#ffffff' })
        : ink((x(v) > x(SHOWS) - 48 ? Math.max(x(SHOWS), x(v)) : Math.max(x0, x(v))) + 6, y + 12, amount(v), { color: word }),
    ];
    const amount = (v: number) => `${v < 0.0001 ? 'under 0.01' : (v * 100).toFixed(v < 0.001 ? 2 : 1)}%`;
    redraw(
      f.view.strip,
      ...bar(8, smear, 'bird smears', COL.time, CARD.time),
      ...bar(32, shake, 'hands smear', COL.sensor, CARD.sensor),
      rule(x(SHOWS), 3, x(SHOWS), 58, COL.ink, 1.6),
      soft(x(SHOWS) + 5, 63, 'starts to show', { color: LOOK.color.ink }),
      ...[0.0001, 0.001, 0.01, 0.1].map((v) => rule(x(v), 50, x(v), 54, COL.ink, 1, 0.5)),
      soft(x0, 63, '0.01%'), soft(384, 79, 'share of the frame’s width (each tick is ten times more)', { anchor: 'end' }),
    );
    if (t.goal === 'freeze' && !blurry(smear) && !blurry(shake)) t.done();
    if (t.goal === 'see-shake' && blurry(shake) && !vr) t.done();
  };

  const vrButton = document.createElement('button');
  vrButton.type = 'button';
  vrButton.className = 'btn btn-small';
  const paintVr = () => (vrButton.textContent = vr ? 'Stabiliser: on' : 'Stabiliser: off');
  vrButton.addEventListener('click', () => {
    vr = !vr;
    paintVr();
    paint();
  });
  paintVr();

  f.controls.append(shutterSlider(shutter, (v) => { shutter = v; paint(); }).node, vrButton);
  f.start(t, paint);
  return f.node;
}, { options: photoOptions('bird-in-flight') });

/**
 * The reader should be able to work out why the slowest safe shutter gets
 * faster in step with the zoom. A hand turns the camera by about the same
 * angle whatever lens is on, and a longer lens spreads that angle over more of
 * the frame. On the chart, both scales in stops, the rule of thumb is a
 * straight line, and the loupe shows what the reader's own setting does to a
 * bird's eye.
 */
export const shakeDiagram = figure(['rule-of-thumb'], (_ctx, t) => {
  const f = LOOK.frame(400, 250, 4);
  const { ink, soft } = LOOK;
  let eqFocal = 1000;
  let shutter = 1 / 125;
  const [slow, fast] = [1 / 15, 1 / 4000];
  const a = axes(LOOK, {
    x: 54, y: 34, w: 196, h: 164,
    across: { from: 24, to: 2000, log: true, marks: [24, 100, 500, [2000, '2000']], name: 'zoom, mm' },
    up: { from: fast, to: slow, log: true, marks: [[1 / 4000, '1/4000'], [1 / 1000, '1/1000'], [1 / 250, '1/250'], [1 / 60, '1/60'], [1 / 15, '1/15']], name: 'shutter, s' },
  });
  const g = svg('g');
  const line = [[24, 1 / 24], [2000, 1 / 2000]] as const;
  f.svg.append(
    ...a.ground,
    a.between([[24, slow], [2000, slow]], line, COL.time, 0.2),
    a.between(line, [[24, fast], [2000, fast]], COL.focus, 0.2),
    a.curve(line, COL.ink, 2.4),
    ink(242, 56, 'smears', { anchor: 'end', color: CARD.time }),
    ink(62, 190, 'stays sharp', { color: CARD.focus }),
    soft(76, 121, 'one over', { color: LOOK.color.ink }), soft(76, 135, 'the zoom', { color: LOOK.color.ink }),
    svg('clipPath', { id: 'shake-loupe' }, svg('circle', { cx: 326, cy: 104, r: 58 })),
    g,
  );

  const paint = () => {
    const shot = shoot({ subjectAt: 30, near: 5, far: null }, { eqFocal, shutter, vr: false });
    const drift = shot.render.shake;
    const safe = shot.safeShutter;
    const ok = shutter <= safe * 1.05;
    // In the loupe one percent of the frame is 60 units; past its rim it is streaks anyway.
    const reach = Math.min(170, drift * 6000);
    const copies = Math.max(1, Math.min(26, Math.round(reach / 3)));
    redraw(
      g,
      // The gap between this shutter and the slowest safe one at this zoom.
      !ok && rule(a.X(eqFocal), a.Y(shutter), a.X(eqFocal), a.Y(safe), CARD.time, 1.6, 1, '3 3'),
      a.dot(eqFocal, Math.min(slow, shutter), ok ? COL.focus : COL.time, 6),
      svg('circle', { cx: 326, cy: 104, r: 58, fill: '#b9bdc0' }),
      svg('g', { 'clip-path': 'url(#shake-loupe)' },
        ...Array.from({ length: copies }, (_, i) => {
          const k = copies > 1 ? i / (copies - 1) - 0.5 : 0;
          return svg('g', { transform: `translate(${(330 + k * reach).toFixed(1)} ${(108 + Math.sin(k * Math.PI) * reach * 0.3).toFixed(1)})`, opacity: (1 / (i + 1)).toFixed(3) }, ...head());
        })),
      svg('circle', { cx: 326, cy: 104, r: 58, fill: 'none', stroke: '#26282b', 'stroke-width': 5 }),
      svg('circle', { cx: 326, cy: 104, r: 58, fill: 'none', stroke: '#e4e5e6', 'stroke-width': 1.6 }),
      soft(326, 36, 'the bird’s eye, enlarged', { anchor: 'middle' }),
      ink(326, 184, `smear: ${(drift * 100).toFixed(2)}%`, { anchor: 'middle', color: ok ? CARD.focus : CARD.time }),
      soft(326, 200, 'of the frame', { anchor: 'middle' }),
      ink(326, 226, `safe: ${seconds(safe)}`, { anchor: 'middle' }),
    );
    f.svg.setAttribute('aria-label', `At ${Math.round(eqFocal)} mm and ${seconds(shutter)} the wobble covers ${(drift * 100).toFixed(2)}% of the frame; the slowest safe shutter is ${seconds(safe)}.`);
    f.readout.textContent = ok
      ? `At ${seconds(shutter)} the wander covers only ${(drift * 100).toFixed(2)}% of the frame, too little to see: sharp.`
      : `A hand wanders about the same amount whatever lens is on. At ${Math.round(eqFocal)} mm that wander covers ${(drift * 100).toFixed(1)}% of the frame in ${seconds(shutter)}, which shows. Without a stabiliser it takes ${seconds(safe)}.`;
    if (t.goal === 'rule-of-thumb' && eqFocal > 600 && ok) t.done();
  };

  f.controls.append(
    zoomSlider(eqFocal, (v) => { eqFocal = v; paint(); }).node,
    slider('Shutter', { steps: SHUTTER_STEPS.filter((s) => s <= slow), value: shutter, show: seconds, onInput: (v) => { shutter = v; paint(); }, color: 'time' }).node,
  );
  paint();
  return f.node;
});

/** A small bird's head, close, facing left: the eye is at the origin. */
const head = (): SVGElement[] => [
  svg('path', { d: 'M-52 4C-40 -34 -4 -46 28 -30C52 -16 58 26 62 74H-22C-24 48 -30 30 -40 20Z', fill: '#3f6ca8' }),
  svg('path', { d: 'M-40 20C-24 14 -8 26 0 74H-22C-24 48 -30 30 -40 20Z', fill: '#b8683a' }),
  svg('path', { d: 'M-46 -6L-84 8L-42 14Z', fill: '#25272c' }),
  svg('circle', { r: 10.5, fill: '#0f1013' }),
  svg('circle', { r: 10.5, fill: 'none', stroke: '#dfe6ee', 'stroke-width': 1.6 }),
  svg('circle', { cx: -3.4, cy: -4, r: 2.6, fill: '#ffffff' }),
];

/** The stops a six-stop gray filter (ND64) takes off. */
const FILTER = 6;

/**
 * The reader should be able to work out that a long shutter draws moving
 * water into threads, and that the problem is then too much light. A shutter
 * left open on purpose, on running water; the strip counts the stops past a
 * right exposure, and a six-stop filter takes them off again.
 */
export const silkWaterFigure = figure<PhotoOptions>(['silk'], (ctx, t, options) => {
  const units = ctx.save.units;
  const photo = shotPhoto('running-water', options?.photo);
  if (!photo?.scene) return noPhoto('a waterfall or a stream').node;
  const scene = { ...photo.scene, speed: photo.scene.speed ?? 2 };

  const f = shotFrame(photo, 3, 82);
  const { ink, soft } = LOOK;
  let shutter = 1 / 500;
  let filter = false;

  const paint = () => {
    const taken = shoot(scene, { eqFocal: scene.eqFocal ?? 50, shutter, iso: 100, aperture: 8, tripod: true });
    const shot = { ...taken, render: { ...taken.render, exposure: taken.render.exposure / (filter ? 2 ** FILTER : 1) } };
    const over = Math.log2(shot.render.exposure);
    const say = shot.render.smear < 0.002
      ? `Every drop is stopped where it was. ${distance(scene.subjectAt, units)} away, at ${seconds(shutter)}, the water moves less than a pixel.`
      : over > 0.4
        ? `The water smears, but the picture is ${over.toFixed(1)} stops over: at ISO 100 and f/8 there is nowhere left to go.${filter ? '' : ' This is what a gray filter is for.'}`
        : 'The water draws itself into threads, and the rocks stay put, because only the water moved.';
    f.paint(shot, say);
    if (filter) f.view.caption.textContent += ' · 6-stop filter';
    // Stops from a right exposure, over the gray a mid-gray card comes out at each.
    const [lo, hi, x0] = [-11, 11, 14];
    const stop = 372 / (hi - lo);
    const x = (v: number) => x0 + (Math.min(hi, Math.max(lo, v)) - lo) * stop;
    const right = Math.abs(over) < 0.4;
    redraw(
      f.view.strip,
      ...cells(x(Math.min(0, over)), x(Math.max(0, over)), 24, 14, stop, COL.light, over > 0 ? 1 : 0.45),
      ink(Math.min(330, Math.max(70, x(over / 2))), 15, right ? 'exposed right' : `${Math.abs(over).toFixed(1)} stops too ${over > 0 ? 'bright' : 'dark'}`, { anchor: 'middle', color: right ? CARD.focus : CARD.light }),
      ...Array.from({ length: hi - lo }, (_, k) => svg('rect', { x: x(lo + k), y: 46, width: stop + 0.3, height: 13, fill: tone(lo + k + 0.5) })),
      svg('rect', { x: x0, y: 46, width: 372, height: 13, fill: 'none', stroke: COL.ink, opacity: 0.4 }),
      rule(x(0), 20, x(0), 63, CARD.light, 2),
      pointer(x(over), 47),
      soft(x0, 76, 'black'), soft(x(0), 76, 'right', { anchor: 'middle', color: CARD.light }), soft(x0 + 372, 76, 'white', { anchor: 'end' }),
    );
    if (t.goal === 'silk' && shot.render.smear > 0.01) t.done();
  };

  const button = el('button.btn.btn-small', { type: 'button' }) as HTMLButtonElement;
  const name = () => (button.textContent = filter ? '6-stop filter: on' : '6-stop filter: off');
  button.addEventListener('click', () => { filter = !filter; name(); paint(); });
  name();
  f.controls.append(shutterSlider(shutter, (v) => { shutter = v; paint(); }).node, button);
  f.start(t, paint);
  return f.node;
}, { options: photoOptions('running-water') });
