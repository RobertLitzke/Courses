// What a radar sees, one beam at a time. A cubic meter of air: the reader
// should work out that the same water shows or hides by the size of its drops,
// not by how much there is. The bright band: that melting snow echoes most, so
// a bright stripe marks the height where snow turns to rain.

import { el, svg } from 'didactics/dom';
import { hexagon, line, radarImage, redraw } from './draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { pathOf } from '../../../../../models/diagram-art/src/lines';
import { stir } from '../../../../../models/diagram-art/src/stage';
import { radarWords, rainDbz, sameWaterEcho, stratiformDbz } from '../../core/radar';
import { fbm } from '../clouds/noise';
import { COL, figure, height, radarColor, slider } from './kit';
import { INK, LOOK, NIGHT, bands, blend, type Pt } from './look';
import { dishAt, radarScale } from './radar-art';
import { earth } from './storm-art';

/** A count of drops, said the way a person would. */
function many(n: number): string {
  if (n >= 1e6) return `${Math.round(n / 1e6).toLocaleString()} million`;
  if (n >= 1e4) return `${Math.round(n / 1e3).toLocaleString()} thousand`;
  return `About ${n >= 20 ? (Math.round(n / 10) * 10).toLocaleString() : Math.round(n)}`;
}

/** A diameter in mm, to two figures. */
const mmText = (mm: number) => `${mm < 0.1 ? mm.toFixed(2) : mm < 1 ? mm.toFixed(1) : mm.toFixed(1).replace(/\.0$/, '')} mm`;
const signed = (d: number) => `${Math.round(d) < 0 ? '−' : ''}${Math.abs(Math.round(d))} dBZ`;

export const radarEchoFigure = figure(['rain'], (ctx, t) => {
  const [W, H, GROUND] = [400, 284, 230];
  const f = LOOK.frame(W, H, 4);
  const [C, R]: [Pt, number] = [[190, 104], 68];
  const dish: Pt = [30, GROUND - 19];
  let mm = 0.02;
  let ice = false;
  // Where each drop is, dealt once so the picture holds still as they change.
  const rng = makeRng(11);
  const spots: Pt[] = [];
  while (spots.length < 260) {
    const [x, y] = [(rng() * 2 - 1) * R, (rng() * 2 - 1) * R];
    // The big ones come first, and keep clear of each other.
    if (Math.hypot(x, y) < R - 10 && (spots.length > 12 || spots.every(([a, b]) => Math.hypot(a - C[0] - x, b - C[1] - y) > 24))) spots.push([C[0] + x, C[1] + y]);
  }
  const [aim, dist] = [Math.atan2(C[1] - dish[1], C[0] - dish[0]), Math.hypot(C[0] - dish[0], C[1] - dish[1])];
  const spread = Math.asin(R / dist);
  const arc = (r: number, a: number) => pathOf(Array.from({ length: 17 }, (_, i): Pt => [dish[0] + r * Math.cos(aim + (i / 8 - 1) * a), dish[1] + r * Math.sin(aim + (i / 8 - 1) * a)]));
  const [drops, screen, key] = [svg('g'), svg('g'), svg('g')];
  const wave = [0, 1, 2].map((i) => svg('path', { fill: 'none', 'stroke-linecap': 'round', opacity: 1 - i * 0.32 }));
  const edge = (s: number): Pt => [dish[0] + dist * Math.cos(spread) * Math.cos(aim + s * spread), dish[1] + dist * Math.cos(spread) * Math.sin(aim + s * spread)];
  const beam = blend([dish[0], dish[1], C[0], C[1]], [[0, COL.env, 0.4], [1, COL.env, 0.12]], true);
  f.svg.append(
    beam.node, bands(W, GROUND),
    svg('path', { d: pathOf([dish, edge(1), edge(-1)], true), fill: beam.fill }),
    svg('circle', { cx: C[0], cy: C[1], r: R, fill: '#ffffff', opacity: 0.72 }),
    svg('circle', { cx: C[0], cy: C[1], r: R, fill: 'none', stroke: LOOK.deep(COL.env), 'stroke-width': 1.2, 'stroke-dasharray': '5 4' }),
    drops, svg('g', {}, ...wave),
    earth(W, GROUND, H), dishAt(30, GROUND, 34),
    LOOK.ink(12, 21, 'a cubic meter of air'), LOOK.soft(12, 37, 'half a gram of water'),
    LOOK.soft(114, 218, 'drops not to scale'),
    LOOK.ink(336, 21, 'on the screen', { anchor: 'middle' }),
    screen, key,
  );
  const echo = () => sameWaterEcho(mm, 0.5, ice);
  const paint = () => {
    const e = echo();
    const n = Math.max(6, Math.min(260, Math.round(6 * (5 / mm) ** 0.8)));
    const r = Math.min(9, 1.1 + 1.6 * mm);
    redraw(drops, ...spots.slice(0, n).map(([x, y]) => ice ? hexagon(x, y, r + 0.6, { fill: NIGHT.ice, stroke: COL.ice, 'stroke-width': Math.min(1.6, r * 0.4) }) : svg('circle', { cx: x, cy: y, r, fill: COL.rain, stroke: LOOK.deep(COL.rain), 'stroke-width': r > 4 ? 1.2 : 0 })));
    const c = radarColor(e.dbz);
    redraw(screen,
      svg('rect', { x: 284, y: 32, width: 104, height: 104, rx: 6, fill: COL.ground }),
      ...[1, 2, 3].flatMap((i) => [line(284 + i * 26, 32, 284 + i * 26, 136, INK.pale, 0.6, { opacity: 0.35 }), line(284, 32 + i * 26, 388, 32 + i * 26, INK.pale, 0.6, { opacity: 0.35 })]),
      c ? svg('rect', { x: 310, y: 58, width: 52, height: 52, fill: c }) : LOOK.cream(336, 89, 'nothing', { anchor: 'middle' }),
      LOOK.ink(346, 168, signed(e.dbz).replace(' dBZ', ''), { as: 'figure', anchor: 'end' }), LOOK.ink(350, 168, 'dBZ'),
      LOOK.soft(332, 186, 'strength of the echo', { anchor: 'middle' }),
    );
    redraw(key, radarScale(12, GROUND + 22, 376, { from: -30, mark: e.dbz }));
    const kind = ice ? 'ice pellets' : mm < 0.1 ? 'cloud droplets' : mm < 0.5 ? 'drizzle drops' : 'raindrops';
    const lesson = ice
      ? 'Frozen, the same water sends back only a fifth of the echo.'
      : mm < 0.1
        ? 'Cloud droplets are so small that even the thickest cloud barely shows on radar.'
        : 'Each time the drops double in width, the echo grows eightfold, though the water is the same.';
    f.readout.textContent = `${many(e.perM3)} ${kind}, ${mmText(mm)} across: ${signed(e.dbz)}, ${radarWords(e.dbz)}. ${lesson}`;
    if (t.goal === 'rain' && e.dbz >= 20) t.done();
  };
  // A pulse goes out to the drops, and its echo comes back as strong as they make it. Then a rest.
  let run = 60;
  const pulse = () => {
    const reach = dist - 16;
    const at = run % (reach * 2);
    const out = at < reach;
    const r = out ? 16 + at : Math.max(16, 16 + 2 * reach - at);
    const s = Math.max(0.04, Math.min(1, (echo().dbz + 25) / 75));
    wave.forEach((w, i) => {
      const rr = Math.max(14, r + (out ? -1 : 1) * i * 9);
      w.setAttribute('d', arc(rr, spread * 0.86));
      w.setAttribute('stroke', out ? COL.env : LOOK.deep(COL.sun));
      w.setAttribute('stroke-width', ((out ? 3.4 : 1 + s * 6) * (1 - i * 0.2)).toFixed(1));
      w.setAttribute('stroke-opacity', out ? '1' : s.toFixed(2));
    });
  };
  const motion = stir(f.node, ctx, (dt) => { run += dt * 280; pulse(); }, 6);
  const change = () => { paint(); pulse(); motion.wake(); };
  const seg = el('div.seg', {}, ...([['Water', false], ['Ice', true]] as const).map(([text, v]) => el('button', {
    type: 'button', className: v === ice ? 'on' : '',
    onclick: (ev: MouseEvent) => {
      ice = v;
      seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === ev.currentTarget));
      change();
    },
  }, text)));
  f.controls.append(
    slider('Drop size', 0, 1, 0.005, Math.log(mm / 0.01) / Math.log(500), (v) => mmText(0.01 * 500 ** v), (v) => { mm = 0.01 * 500 ** v; change(); }, 'rain').node,
    el('label.fig-slider', {}, el('span', {}, 'Made of'), seg),
  );
  run = dist * 0.55;
  paint();
  pulse();
  return f.node;
});

// ---- The bright band --------------------------------------------------------

export const brightBandFigure = figure(['snow'], (ctx, t) => {
  const [W, H, GROUND, SLICE] = [400, 300, 246, 254];
  const f = LOOK.frame(W, H, 4);
  const KM = 29;
  const yOf = (km: number) => GROUND - km * KM;
  const RAIN = rainDbz(3);
  let freezeKm = 2.2;
  const [field, over] = [svg('g'), svg('g')];
  const teal = LOOK.deep(COL.dew);
  // The echo by height, on the slice's own height scale.
  const chart = axes(LOOK, { x: 270, y: yOf(7), w: 118, h: 7 * KM, across: { from: 0, to: 48, marks: [] }, up: { from: 0, to: 7, marks: [] } });
  f.svg.append(
    bands(W, GROUND), field, ...chart.ground.slice(0, 1),
    ...[20, 40].flatMap((d) => [line(chart.X(d), yOf(7), chart.X(d), GROUND, INK.ink, 0.8, { opacity: 0.2 }), LOOK.soft(chart.X(d), yOf(7) - 5, `${d}`, { anchor: 'middle' })]),
    LOOK.ink(388, 20, 'echo by height, dBZ', { anchor: 'end' }), LOOK.ink(12, 20, 'a slice through the rain'),
    over, earth(W, GROUND, H), dishAt(18, GROUND, 42), radarScale(12, GROUND + 22, 376),
  );
  const paint = () => {
    const top = (x: number) => 6.2 + (fbm(x / 50, 3) - 0.5) * 1.6;
    redraw(field, radarImage(0, 30, SLICE, GROUND - 30, 3, (x, y) => (x < 40 + fbm(3, y / 30) * 24 ? -Infinity : stratiformDbz((GROUND - y) / KM, freezeKm, RAIN, top(x)) + (fbm(x / 16, y / 7) - 0.5) * 7)));
    const echo = (km: number) => stratiformDbz(km, freezeKm, RAIN, 6.2);
    const profile = Array.from({ length: 125 }, (_, i): Pt => [echo(i * 0.05), i * 0.05]).filter(([d]) => Number.isFinite(d));
    const melting = freezeKm > 0.15;
    const name = (km: number, text: string, color: string) => LOOK.ink(chart.X(echo(km)) - 6, yOf(km) + 4, text, { anchor: 'end', color: LOOK.deep(color), edge: '#f2eef5' });
    redraw(over,
      ...(melting ? [
        line(0, yOf(freezeKm), 388, yOf(freezeKm), teal, 1.6, { 'stroke-dasharray': '6 4' }),
        svg('rect', { x: SLICE - 40, y: yOf(freezeKm) - 19, width: 38, height: 16, rx: 3, fill: '#ffffff', opacity: 0.88 }), LOOK.ink(SLICE - 21, yOf(freezeKm) - 7, '0 °C', { anchor: 'middle', color: teal }),
      ] : []),
      ...[2, 4, 6].flatMap((km) => [line(0, yOf(km), 5, yOf(km), INK.ink, 1.3), LOOK.ink(8, yOf(km) + 4, height(km * 1000, ctx.save.units), { edge: '#e6e6f4' })]),
      chart.curve(profile, INK.ink, 2.6),
      name(Math.max(freezeKm, 0) + 2.2, 'snow', COL.ice),
      ...(melting ? [LOOK.ink(276, yOf(freezeKm) + (freezeKm > 0.5 ? 16 : -6), 'melting', { color: LOOK.deep(COL.sun), edge: '#f2eef5' })] : []),
      ...(freezeKm > 1.4 ? [name(freezeKm / 2 - 0.2, 'rain', COL.rain)] : []),
    );
    f.readout.textContent = melting
      ? `The bright band lies just under the 0 °C line, where snowflakes melt: about ${Math.round(RAIN + 9)} dBZ, against ${Math.round(RAIN)} in the rain below and less in the snow above. As much water falls at every height; only its form changes.`
      : 'Freezing right down to the ground: nothing melts, so there is no band, and snow reaches the ground. Its echo is weaker than the rain’s, though just as much water is falling.';
    if (t.goal === 'snow' && !melting) t.done();
  };
  f.controls.append(slider('Freezing level', 0, 3, 0.1, freezeKm, (v) => (v <= 0.15 ? 'at the ground' : height(v * 1000, ctx.save.units)), (v) => { freezeKm = v; paint(); }, 'dew').node);
  paint();
  return f.node;
});
