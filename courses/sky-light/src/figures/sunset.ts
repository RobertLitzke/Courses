// Lesson 2, Red sunsets and the green flash: the beam's path through the air
// and what survives it; clouds on the three floors as the Earth's shadow
// climbs after sunset; the stacked coloured images of the setting Sun in its
// last seconds; and the red Moon of a lunar eclipse.

import { svg } from 'didactics/dom';
import { label, line, redraw, small, still } from 'didactics/draw';
import { COL, figure, frame, player, sig, slider, toggles } from './kit';
import { airMass, brightness, colourOf, horizonLift, rayleighDepth, throughAir, waveColour } from './light';

/** The wavelengths whose share of the beam the path figure shows as bars. */
const BARS = [420, 460, 500, 540, 580, 620, 660, 700];

/** The fraction of light at `nm` that crosses the air with the Sun `deg` up and haze depth `haze`. */
export const transmitted = (nm: number, deg: number, haze: number) => Math.exp(-airMass(deg) * (rayleighDepth(nm) + haze * (nm / 550) ** -1.3));

export const pathFigure = figure(['horizon'], (_ctx, t) => {
  const f = frame(400, 290, 3);
  const g = svg('g');
  f.svg.append(g);
  let h = 50;
  let haze = 0.05;
  // The Earth as a circle of radius R, with an atmosphere A thick, drawn far thicker than it is.
  const R = 700;
  const A = 70;
  const O: [number, number] = [250, 170];
  const C: [number, number] = [250, 170 + R];
  const paint = () => {
    const a = (h * Math.PI) / 180;
    const d: [number, number] = [-Math.cos(a), -Math.sin(a)];
    // Where the ray toward the Sun leaves the top of the air.
    const ox = O[0] - C[0];
    const oy = O[1] - C[1];
    const b = ox * d[0] + oy * d[1];
    const c = ox * ox + oy * oy - (R + A) ** 2;
    const s = -b + Math.sqrt(b * b - c);
    const top: [number, number] = [O[0] + d[0] * s, O[1] + d[1] * s];
    const sunAt: [number, number] = [O[0] + d[0] * 250, O[1] + d[1] * 250];
    const beam = throughAir(h, haze);
    const col = colourOf(beam);
    const bright = brightness(beam);
    redraw(
      g,
      svg('rect', { x: 0, y: 0, width: 400, height: 190, fill: COL.paper }),
      svg('circle', { cx: C[0], cy: C[1], r: R + A, fill: COL.air }),
      svg('circle', { cx: C[0], cy: C[1], r: R, fill: COL.land }),
      line(O[0], O[1], top[0], top[1], COL.bad, 4),
      line(top[0], top[1], sunAt[0], sunAt[1], COL.ray, 1.5, { 'stroke-dasharray': '4 4' }),
      svg('circle', { cx: Math.max(14, sunAt[0]), cy: Math.max(14, Math.min(176, sunAt[1])), r: 12, fill: col, stroke: COL.ink, 'stroke-width': 0.8 }),
      svg('circle', { cx: O[0], cy: O[1] - 3, r: 4, fill: COL.ink }),
      small(O[0] + 8, O[1] - 6, 'you'),
      small(330, 128, 'the air', { soft: true }),
      svg('rect', { x: 0, y: 190, width: 400, height: 100, fill: COL.paper }),
      small(20, 204, 'Share of each colour that gets through', { bold: true }),
      ...BARS.flatMap((w, i) => {
        const tr = transmitted(w, h, haze);
        const x = 30 + i * 44;
        return [
          svg('rect', { x, y: 280 - tr * 60, width: 32, height: Math.max(0.5, tr * 60), fill: waveColour(w) }),
          svg('rect', { x, y: 220, width: 32, height: 60, fill: 'none', stroke: COL.grid }),
          small(x + 16, 217, `${tr < 0.01 ? '<1' : Math.round(tr * 100)}%`, { anchor: 'middle' }),
        ];
      }),
    );
    f.readout.textContent = `Sun ${h.toFixed(h < 5 ? 1 : 0)}° up: its light crosses ${sig(airMass(h))} air masses and arrives at ${bright < 0.01 ? 'under 1' : Math.round(bright * 100)}% of its brightness above the air. ${h < 2 ? 'Blue is almost gone; the Sun is red.' : h < 10 ? 'Blue is thinning out; the Sun is yellow to orange.' : 'Every colour still gets through well; the Sun is white.'}`;
    if (h <= 0.5 && t.goal === 'horizon') t.done();
  };
  f.controls.append(
    slider('Sun height', { min: 0, max: 60, step: 0.5, value: h, show: (v) => `${v}°`, onInput: (v) => { h = v; paint(); }, color: 'sun' }).node,
    slider('Haze and smoke', { min: 0.02, max: 1.5, scale: 'log', value: haze, show: (v) => (v < 0.08 ? 'clean' : v < 0.3 ? 'hazy' : v < 0.8 ? 'smoky' : 'thick smoke'), onInput: (v) => { haze = v; paint(); }, color: 'soft' }).node,
  );
  paint();
  return f.node;
});

/** Earth's radius in km, and how fast the Sun sinks at Seattle at the equinoxes, in degrees a minute (15° an hour times the cosine of the latitude). */
const EARTH = 6371;
export const SINK = 0.25 * Math.cos((47.6 * Math.PI) / 180);

/** How high the edge of the Earth's shadow is straight overhead, in km, `minutes` after sunset. */
export function shadowHeight(minutes: number): number {
  const d = (SINK * minutes * Math.PI) / 180;
  return EARTH * (1 / Math.cos(d) - 1);
}

/** The three clouds over Seattle, one on each floor, and their heights in km. */
const CLOUDS = [
  { name: 'stratocumulus', km: 1.5, w: 90 },
  { name: 'altocumulus', km: 5, w: 70 },
  { name: 'cirrus', km: 9.5, w: 110 },
];

export const afterglowFigure = figure(['dark'], (ctx, t) => {
  const f = frame(400, 280, 2);
  const g = svg('g');
  f.svg.append(g);
  let min = 0;
  const yOf = (km: number) => 250 - km * 20;
  const paint = () => {
    const H = shadowHeight(min);
    const lit = (km: number) => km > H;
    const sh = Math.min(260, 250 - yOf(Math.min(H, 12.5)));
    redraw(
      g,
      svg('rect', { x: 0, y: 0, width: 400, height: 250, fill: min < 1 ? '#f2c79a' : min < 15 ? '#4f6f9e' : '#25365c' }),
      svg('rect', { x: 0, y: 250 - sh, width: 400, height: sh, fill: COL.shadow, opacity: 0.85 }),
      min > 0 ? line(0, yOf(H), 400, yOf(H), '#9aa6c8', 1, { 'stroke-dasharray': '4 3' }) : null,
      min > 0 && H < 12.5 ? small(392, yOf(H) - 4, `edge of the Earth's shadow, ${H.toFixed(1)} km`, { anchor: 'end', fill: '#e8ecf5' }) : null,
      ...CLOUDS.flatMap((c, i) => {
        const x = 70 + i * 110;
        const on = lit(c.km);
        const fill = min === 0 ? '#fbe7d0' : on ? (min < 6 ? '#f7b267' : '#e8707a') : '#6b7590';
        return [
          svg('ellipse', { cx: x + c.w / 2, cy: yOf(c.km), rx: c.w / 2, ry: c.name === 'cirrus' ? 5 : 11, fill }),
          small(x + c.w / 2, yOf(c.km) + 22, `${c.name}, ${c.km} km`, { anchor: 'middle', fill: min < 1 ? COL.ink : '#e8ecf5' }),
        ];
      }),
      svg('rect', { x: 0, y: 250, width: 400, height: 30, fill: COL.land }),
      label(12, 270, 'Seattle', { fill: '#e8ecf5', size: 'small' }),
    );
    const sunDown = SINK * min;
    f.readout.textContent = min === 0 ? 'Sunset at Seattle: every cloud is in sunlight.' : `${Math.round(min)} minutes after sunset, the Sun is ${sunDown.toFixed(1)}° below the horizon. ${CLOUDS.filter((c) => lit(c.km)).map((c) => c.name).join(' and ') || 'No cloud'} ${CLOUDS.filter((c) => lit(c.km)).length === 1 ? 'is' : 'are'} still lit${CLOUDS.some((c) => lit(c.km)) ? ', from below, by reddened light' : ''}.`;
    if (!lit(9.5) && t.goal === 'dark') t.done();
  };
  const s = slider('Minutes after sunset', { min: 0, max: 30, step: 0.5, value: min, show: (v) => `${v} min`, onInput: (v) => { min = v; paint(); }, color: 'shadow' });
  const p = player(s, ctx, { seconds: 10 });
  f.controls.append(p.node, s.node);
  paint();
  return f.node;
});

/** How far above the red image the green and blue images of the setting Sun sit, in arcseconds. */
export const OFFSETS = { green: horizonLift(530) - horizonLift(650), blue: horizonLift(450) - horizonLift(530) };

/** How bright each image is on the horizon, relative to the red one, softened as the eye adapts to a dim sky. */
export function imageBrightness(extinction: boolean): { red: number; green: number; blue: number } {
  if (!extinction) return { red: 1, green: 1, blue: 1 };
  const tr = (nm: number) => transmitted(nm, 0, 0.05);
  const k = (nm: number) => Math.min(1, (tr(nm) / tr(650)) ** 0.35);
  return { red: 1, green: k(530), blue: k(450) };
}

let flashes = 0;

export const flashFigure = figure(['green'], (ctx, t) => {
  const clip = `flash-sky-${++flashes}`;
  const f = frame(400, 260, 2);
  const g = svg('g');
  f.svg.append(g);
  let time = -4;
  let extinction = true;
  let mirage = false;
  const HZ = 180;
  const R = 160;
  /** Pixels per arcsecond, with the images pulled apart about a dozen times wider than they are. */
  const PX = 0.3125 * 12;
  /** The Sun sinks about 10 arcseconds a second at Seattle; drawn at the same exaggerated scale. */
  const RATE = 10 * PX;
  const paint = () => {
    const k = mirage ? 3 : 1;
    const yRed = HZ + RATE * time;
    const tops = { red: yRed, green: yRed - OFFSETS.green * PX * k, blue: yRed - (OFFSETS.green + OFFSETS.blue) * PX * k };
    const b = imageBrightness(extinction);
    const fills = { red: waveColour(650), green: waveColour(530), blue: waveColour(450) };
    const showing = (['blue', 'green', 'red'] as const).filter((c) => tops[c] < HZ && b[c] > 0.2);
    const last = showing.length === 1 ? showing[0] : showing.length ? 'mixed' : 'none';
    redraw(
      g,
      svg('rect', { x: 0, y: 0, width: 400, height: HZ, fill: '#2a2f52' }),
      ...(['red', 'green', 'blue'] as const).map((c) => svg('circle', { cx: 200, cy: tops[c] + R, r: R, fill: fills[c], opacity: b[c], style: 'mix-blend-mode: screen', 'clip-path': `url(#${clip})` })),
      svg('rect', { x: 0, y: HZ, width: 400, height: 80, fill: '#1d3550' }),
      line(0, HZ, 400, HZ, '#8aa0bf', 1),
      small(8, HZ + 16, 'sea horizon', { fill: '#c9d3e6' }),
      small(392, 16, mirage ? 'with a mirage layer' : 'ordinary air', { anchor: 'end', fill: '#c9d3e6' }),
    );
    const words = { red: 'red', green: 'green', blue: 'blue', mixed: 'yellow-orange, the colours overlapping', none: 'gone: the Sun has set' } as const;
    f.readout.textContent = `${time < 0 ? `${(-time).toFixed(1)} s before the red image sets` : `${time.toFixed(1)} s after the red image has set`}. The last of the Sun is ${words[last]}.`;
    if (extinction && last === 'green' && t.goal === 'green') t.done();
  };
  const defs = svg('defs', {}, svg('clipPath', { id: clip }, svg('rect', { x: 0, y: 0, width: 400, height: HZ })));
  f.svg.prepend(defs);
  const s = slider('Seconds', { min: -4, max: 4, step: 0.1, value: time, show: (v) => `${v.toFixed(1)} s`, onInput: (v) => { time = v; paint(); }, color: 'sun' });
  const p = player(s, ctx, { seconds: 12 });
  const sw = toggles(['Air scatters the blue', 'Mirage layer'], [true, false], (on) => { extinction = on[0]; mirage = on[1]; paint(); });
  f.controls.append(sw.node, p.node, s.node);
  paint();
  return f.node;
});

/** A total eclipse of the Moon: sunlight bent through the Earth's air into its shadow, lighting the Moon red. */
export function eclipseStill() {
  const st = still(400, 200);
  const red = '#b5482f';
  st.svg.append(
    svg('rect', { x: 0, y: 0, width: 400, height: 200, fill: COL.night }),
    svg('circle', { cx: 30, cy: 100, r: 26, fill: COL.sun }),
    svg('polygon', { points: '150,60 390,92 390,108 150,140', fill: '#000', opacity: 0.55 }),
    ...[-1, 1].map((sgn) => svg('path', { d: `M50 ${100 + sgn * 22} L148 ${100 + sgn * 43} Q160 ${100 + sgn * 41} 200 ${100 + sgn * 25} L330 ${100 + sgn * 2}`, fill: 'none', stroke: red, 'stroke-width': 1.5, opacity: 0.9 })),
    svg('circle', { cx: 150, cy: 100, r: 42, fill: COL.water }),
    svg('circle', { cx: 150, cy: 100, r: 45, fill: 'none', stroke: red, 'stroke-width': 3 }),
    svg('circle', { cx: 330, cy: 100, r: 12, fill: '#8c3a2a' }),
    small(30, 145, 'Sun', { anchor: 'middle', fill: '#e8ecf5' }),
    small(150, 162, 'Earth, ringed by its air', { anchor: 'middle', fill: '#e8ecf5' }),
    small(330, 130, 'Moon in the shadow', { anchor: 'middle', fill: '#e8ecf5' }),
  );
  return { node: st.node };
}
