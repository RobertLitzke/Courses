// Figures about the colour of light: that daylight is not one colour, that
// the camera guesses which one it was, and that the guess is a dial you can
// take off automatic when the guess goes wrong (snow, shade, dawn).

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { ramp } from '../../../../../models/diagram-art/src/paint';
import { stage, type Stage } from '../../../../../models/diagram-art/src/stage';
import { lightColor } from '../../core/camera';
import { shoot } from '../../core/shot';
import { photoOptions, shotPhoto, type PhotoOptions } from '../picture';
import { choices, figure, frame, slider } from './kit';
import { CARD, GLOW, LOOK } from './look';
import { noPhoto, shotFrame } from './shot';
import { pointer, rule } from './strips';
import { FALL, FIR, H, SCALE, SCENE, W, paintSun } from './sun-art';

/** What a light of `kelvin` looks like, as a CSS colour, normalised so the brightest channel is full. */
export function swatch(kelvin: number): string {
  const [r, g, b] = lightColor(kelvin);
  const k = 1 / Math.max(r, g, b);
  const to8 = (v: number) => {
    const c = Math.min(1, Math.max(0, v * k));
    return Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0');
  };
  return `#${to8(r)}${to8(g)}${to8(b)}`;
}

/** A scale of colors of light: where each temperature falls between x0 and x1, even steps for equal ratios. */
const along = (k: number, lo: number, hi: number, x0: number, x1: number): number =>
  x0 + (Math.log(Math.min(hi, Math.max(lo, k)) / lo) / Math.log(hi / lo)) * (x1 - x0);

/** That scale as a row of cells. */
const scale = (lo: number, hi: number, x0: number, x1: number, y: number, h: number, n = 40): SVGElement[] => [
  ...Array.from({ length: n }, (_, i) => svg('rect', {
    x: (x0 + ((x1 - x0) * i) / n).toFixed(1), y, width: ((x1 - x0) / n + 0.4).toFixed(1), height: h, fill: swatch(lo * (hi / lo) ** ((i + 0.5) / n)),
  })),
  svg('rect', { x: x0, y, width: x1 - x0, height: h, fill: 'none', stroke: '#fafaf9', 'stroke-width': 2.5 }),
];

export const PLACES: readonly { k: number; name: string }[] = [
  { k: 1900, name: 'candle' },
  { k: 2700, name: 'a lamp indoors' },
  { k: 4000, name: 'just after dawn' },
  { k: 5500, name: 'noon sun' },
  { k: 6500, name: 'overcast' },
  { k: 8000, name: 'blue shade' },
];

/**
 * The scale itself: the colour of the light in each of the places a nature
 * photographer stands, with the number under it. Warm light is a low number,
 * which is the thing everyone has to unlearn once.
 */
export const kelvinDiagram = figure(['read-scale'], (_ctx, t) => {
  const f = LOOK.frame(400, 218, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  let k = 5500;
  const x = (kelvin: number) => along(kelvin, 1800, 9000, 26, 374);

  const paint = () => {
    const at = x(k);
    const card = Math.min(346, Math.max(54, at));
    redraw(
      g,
      // A white card held in this light, over its place on the scale.
      svg('rect', { x: card - 40, y: 12, width: 80, height: 44, fill: swatch(k), stroke: '#fafaf9', 'stroke-width': 3 }),
      ink(card, 40, `${Math.round(k)} K`, { anchor: 'middle', as: 'title' }),
      pointer(at, 72),
      ...scale(1800, 9000, 26, 374, 74, 38),
      ...PLACES.flatMap((p, i) => {
        const y = i % 2 ? 168 : 134;
        const anchor = i === 0 ? 'start' : 'middle';
        const tx = i === 0 ? 24 : Math.min(338, x(p.k));
        return [
          rule(x(p.k), 114, x(p.k), y - 12, LOOK.color.ink, 1, 0.6),
          ink(tx, y, p.name, { anchor, edge: LOOK.paper[1] }),
          soft(tx, y + 13, `${p.k} K`, { anchor, edge: LOOK.paper[1] }),
        ];
      }),
      soft(24, 208, 'warm light, low number', { color: CARD.light }),
      soft(376, 208, 'cool light, high number', { anchor: 'end', color: '#2d5688' }),
    );
    const near = PLACES.reduce((a, b) => (Math.abs(Math.log(b.k / k)) < Math.abs(Math.log(a.k / k)) ? b : a));
    f.readout.textContent = `${Math.round(k)} K is about ${near.name}. The number is the temperature a lump of iron would glow at to give that colour, which is why the warm end is the low one.`;
    if (t.goal === 'read-scale' && k <= 2800) t.done();
  };

  f.controls.append(slider('The light', { min: 1800, max: 9000, scale: 'log', step: 10, value: k, show: (v) => `${v} K`, onInput: (v) => { k = v; paint(); }, color: 'warm' }).node);
  paint();
  return f.node;
});

/** The light a snow scene can be lit by, for the white balance figure. */
const LIGHTS = [
  { name: 'Noon sun', k: 5500 },
  { name: 'Shade', k: 8000 },
  { name: 'Blue hour', k: 11000 },
] as const;

/**
 * The same thing on a photograph: the light in the picture was one colour,
 * and the camera's setting is a guess at it. Set the dial where the light
 * really was and the snow goes white; set it elsewhere and the whole picture
 * tips warm or cold. Auto sets it to the light, which is right at noon and
 * wrong at blue hour, when the blue is the point.
 */
export const whiteBalanceFigure = figure<PhotoOptions>(['white-snow', 'warm-it', 'keep-blue'], (_ctx, t, options) => {
  const photo = shotPhoto('snow-scene', options?.photo);
  if (!photo?.scene) return noPhoto('snow').node;
  const scene = photo.scene;

  const f = shotFrame(photo, 3, 66);
  let light: number = t.goal === 'keep-blue' ? 11000 : scene.kelvin ?? 5500;
  let setting = light;
  let touched = false;

  const paint = () => {
    // The same light in every setting, held under white so that a tint has room to show in the snow.
    const taken = shoot({ ...scene, kelvin: light }, { eqFocal: scene.eqFocal ?? 50, whiteBalance: setting });
    const shot = { ...taken, render: { ...taken.render, exposure: 0.66 } };
    const off = Math.log(light / setting);
    const say = Math.abs(off) < 0.06
      ? `Set to the light that was really there (${Math.round(light)} K): the snow is white${light > 9000 ? ', and the blue of the hour is gone' : ''}.`
      : off > 0
        ? `The camera is told the light was warmer than it was, so it leaves the picture ${light > 9000 && setting >= 4500 && setting <= 6500 ? 'as blue as the hour really was' : light > 9000 && setting > 6500 ? 'only a little blue: most of the hour’s color is gone' : 'cold: blue snow'}.`
        : 'The camera is told the light was cooler than it was, so it warms the picture up: orange snow.';
    const tens = (k: number) => (Math.abs(k / light - 1) < 0.004 ? light : Math.round(k));
    f.paint(shot, say);
    f.view.caption.textContent = `${tens(setting)} K set · the light was ${Math.round(light)} K`;
    const x = (k: number) => along(k, 2500, 12000, 16, 384);
    const word = (k: number) => Math.min(340, Math.max(60, x(k)));
    redraw(
      f.view.strip,
      ...scale(2500, 12000, 16, 384, 26, 14),
      pointer(x(setting), 24),
      LOOK.ink(word(setting), 12, `you set ${tens(setting)} K`, { anchor: 'middle' }),
      pointer(x(light), 42, LOOK.color.soft, -1),
      LOOK.soft(word(light), 62, `the light ${Math.round(light)} K`, { anchor: 'middle' }),
    );
    if (!touched) return;
    if (t.goal === 'white-snow' && Math.abs(off) < 0.06) t.done();
    if (t.goal === 'warm-it' && setting > light * 1.25) t.done();
    if (t.goal === 'keep-blue' && light > 9000 && setting <= 6000 && setting >= 4500) t.done();
  };

  const dial = slider('White balance', { min: 2500, max: 12000, scale: 'log', step: 10, value: setting, show: (v) => `${v} K`, onInput: (v) => { setting = v; touched = true; paint(); }, color: 'cool' });
  const auto = el('button.chip', { type: 'button' }, 'Auto');
  auto.addEventListener('click', () => { setting = light; dial.set(light); touched = true; paint(); });
  const pick = choices(LIGHTS.map((l) => l.name), (i) => { light = LIGHTS[i].k; touched = true; paint(); });
  f.controls.append(el('div.fig-row', {}, pick.node, auto), dial.node);
  pick.pick(Math.max(0, LIGHTS.findIndex((l) => l.k === light)));
  touched = false;
  f.start(t, paint);
  return f.node;
}, { options: photoOptions('snow-scene') });

/** Roughly how warm sunlight is with the sun this many degrees up, kelvin. */
export function sunKelvin(elevation: number): number {
  if (elevation <= 0) return 2000;
  return Math.min(5600, 2000 + 3600 * (1 - Math.exp(-elevation / 12)));
}

/** The light of the open blue sky, which is all a shadow gets: roughly, kelvin. */
const SKY_K = 11000;

/**
 * The sun's height and the light it gives: low sun is warm and throws long
 * shadows; high sun is white and the shadows are short; under the horizon
 * there is only the sky's light, blue. The shadows are always bluer than the
 * sunlit snow, because the sky fills them in.
 */
export const sunFigure = figure(['golden'], (_ctx, t) => {
  let elevation = 40;
  let touched = false;
  const art: Stage = stage(W, H, (c) => {
    c.fillStyle = ramp(c, 0, SCENE, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
    c.fillRect(0, SCENE, W, H - SCENE);
    paintSun(c, { elevation, sun: swatch(sunKelvin(elevation)), shade: swatch(SKY_K) });
  }, LOOK.grain);
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  art.svg.append(g);
  const { cream, pale } = LOOK;

  const paint = () => {
    const up = elevation > 0;
    const k = up ? sunKelvin(elevation) : SKY_K;
    const heights = up ? 1 / Math.tan((elevation * Math.PI) / 180) : 0;
    const x = (kelvin: number) => along(kelvin, 1800, 14000, SCALE.x, SCALE.x + SCALE.w);
    const edge = 'rgba(20,26,44,0.55)';
    const mark = (n: number) => [FIR.x + FALL.x * FIR.tall * n, FIR.y + FALL.y * FIR.tall * n + 20] as const;
    const end = Math.min(heights, 4);
    const [ex, ey] = mark(end);
    art.paint();
    redraw(
      g,
      cream(12, 24, up ? `sun ${Math.round(elevation)}° up` : `sun ${Math.round(-elevation)}° below the horizon`, { as: 'title', edge }),
      // The shadow measured in trees, on the snow in front of it.
      up && svg('path', { d: `M${mark(0).join(' ')}L${ex.toFixed(1)} ${ey.toFixed(1)}`, stroke: '#23304f', 'stroke-width': 1.5 }),
      ...(up ? Array.from({ length: Math.floor(end + 0.02) + 1 }, (_, n) => { const [mx, my] = mark(n); return rule(mx, my - 5, mx, my + 5, '#23304f', 1.5); }) : []),
      up && LOOK.ink(276, 262, 'its shadow:', { color: '#1b2540', edge: 'rgba(255,255,255,0.5)' }),
      up && LOOK.ink(276, 278, `${heights.toFixed(1)} tree heights`, { color: '#1b2540', edge: 'rgba(255,255,255,0.5)' }),
      ...scale(1800, 14000, SCALE.x, SCALE.x + SCALE.w, SCALE.y, SCALE.h),
      up && pointer(x(k), SCALE.y - 1, GLOW.light),
      up && cream(Math.max(70, x(k)), SCALE.y - 14, `sunlight ${Math.round(k / 100) * 100} K`, { anchor: 'middle', color: GLOW.light, edge: 'none' }),
      // Shade runs from about 8000 K up, bluer the more open the sky; after sunset there is one light, and one mark.
      up ? svg('path', { d: `M${x(8000).toFixed(1)} ${SCALE.y + SCALE.h + 4}v5H${SCALE.x + SCALE.w}v-5`, fill: 'none', stroke: '#b9cdf5', 'stroke-width': 2 })
        : pointer(x(SKY_K), SCALE.y + SCALE.h + 1, '#b9cdf5', -1),
      pale(384, SCALE.y + SCALE.h + 25, up ? 'shade, lit by the blue sky: 8000 K and up' : `only the sky's light: about ${SKY_K} K`, { anchor: 'end', color: '#cbd9f6' }),
    );
    const name = !up ? (elevation >= -6 ? 'Blue hour' : 'Nearly dark') : elevation <= 6 ? 'Golden hour' : elevation <= 20 ? 'Low sun' : 'High sun';
    f.readout.textContent = `${name}. ` + (!up
      ? 'The sun is gone, and the snow is lit only by the blue sky.'
      : `The light is about ${Math.round(k / 100) * 100} K and a tree's shadow is ${(1 / Math.tan((elevation * Math.PI) / 180)).toFixed(1)} times its height. `
        + (elevation <= 6 ? 'Warm, low light raking across the snow.' : elevation >= 30 ? 'White light from high up; short, hard shadows.' : ''));
    if (t.goal === 'golden' && touched && up && elevation <= 6) t.done();
  };

  f.controls.append(slider('Sun height', { min: -8, max: 60, step: 1, value: elevation, show: (v) => `${v}°`, onInput: (v) => { elevation = v; touched = true; paint(); }, color: 'warm' }).node);
  paint();
  return f.node;
});
