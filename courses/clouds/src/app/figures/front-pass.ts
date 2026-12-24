// A whole storm goes by. What the reader should work out is that the sky, the
// barometer and the wind tell one story between them: each part of the storm
// has its own cloud, its own wind and its own slope on the barograph. A marquee
// playground: a slice through the storm slides east over a town, and the
// town's instruments write down what they feel.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { frame, player } from 'didactics/figure';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { stage, type Ctx } from '../../../../../models/diagram-art/src/stage';
import { words } from '../../../../../models/diagram-art/src/type';
import { WARM_SECTOR_H, compass, stormSky, stormWeather } from '../../core/storm';
import { GROUND, STRIP, at, paintSky, paintStorm, up } from './front-pass-art';
import { COL, figure, slider } from './kit';
import { INK, LOOK, NIGHT, type Pt } from './look';
import { gust } from './storm-art';

function hoursText(h: number): string {
  const hours = (n: number) => `${n} hour${n === 1 ? '' : 's'}`;
  if (h < 0) return `${hours(-h)} before the warm front`;
  if (h === 0) return 'The warm front is here';
  if (h < WARM_SECTOR_H) return `${hours(h)} after the warm front, in the warm sector`;
  if (h === WARM_SECTOR_H) return 'The cold front is here';
  return `${hours(h - WARM_SECTOR_H)} after the cold front`;
}

function skyText(h: number): string {
  const s = stormSky(h);
  switch (s.genus) {
    case 'cirrus': return 'Cirrus hooks spreading in from the west.';
    case 'cirrostratus': return 'A milky cirrostratus veil, with a halo.';
    case 'altostratus': return 'Altostratus: the Sun a dim disc, no shadows.';
    case 'nimbostratus': return 'Nimbostratus: steady rain.';
    case 'stratocumulus': return 'Muggy, with gray stratocumulus.';
    case 'cumulonimbus': return 'A line of cumulonimbus: a squall of heavy showers.';
    case 'cumulus': return 'Cool, with bright heaps of cumulus.';
    default: return h > 0 ? 'Clearing from the west, crisp and gusty.' : 'Blue sky.';
  }
}

export const frontPassFigure = figure(['pass'], (ctx, t) => {
  const [W, H, TOWN] = [400, 402, 300];
  const [H0, H1] = [-40, 24];
  let hour = H0;
  const art = stage(W, H, draw, 0.5);
  const f = frame({ drawing: art.node, lines: 3 });
  const metric = ctx.save.units === 'metric';
  /** How far the strip has slid: the storm's hour `hour` stands over the town. */
  const slide = () => TOWN - at(hour);

  let strip: HTMLCanvasElement | null = null;
  function draw(c: Ctx): void {
    art.still(c, 'sky', (p) => paintSky(p, W), { box: [0, 0, W, GROUND] });
    if (!strip) {
      strip = document.createElement('canvas');
      const px = Math.min(2.4, c.getTransform().a);
      strip.width = Math.ceil(STRIP * px);
      strip.height = Math.ceil(GROUND * px);
      const p = strip.getContext('2d');
      p?.scale(px, px);
      if (p) paintStorm(p);
    }
    c.drawImage(strip, slide(), 0, STRIP, GROUND);
  }

  // Names that ride along with the storm.
  const name = (h: number, km: number, text: string, color: string = INK.cream) => words(at(h), up(km * 1000), text, { anchor: 'middle', color });
  const upright = (h: number, km: number, text: string) => {
    const w = words(at(h) + 4, up(km * 1000), text, { anchor: 'middle' });
    w.setAttribute('transform', `rotate(-90 ${at(h) + 4} ${up(km * 1000)})`);
    return w;
  };
  const [red, blue] = [LOOK.lit(COL.red), LOOK.lit(COL.blue)];
  const names = svg('g', {},
    name(-34.5, 11.6, 'cirrus'), name(-20.5, 10.9, 'cirrostratus'), upright(-14, 6.3, 'altostratus'), upright(-4.6, 5.0, 'nimbostratus'),
    name(5.6, 3.4, 'strato-'), name(5.6, 2.5, 'cumulus'), name(17, 11.5, 'cumulonimbus'), name(24.6, 3.6, 'cumulus'), name(45, 3.6, 'cumulus'), name(71, 3.6, 'cumulus'),
    name(5, 6.6, 'warm'), name(5, 5.7, 'sector'), name(-21, 1.6, 'cold air'), name(33, 4.8, 'colder air'), name(60, 4.8, 'colder air'));
  const feet = svg('g', {},
    words(at(0) + 6, GROUND + 17, 'warm front', { color: red, edge: 'none' }), words(at(WARM_SECTOR_H) - 6, GROUND + 17, 'cold front', { color: blue, anchor: 'end', edge: 'none' }),
    svg('path', { d: `M${at(0) - 6},${GROUND + 2}a6,6 0 0 0 12,0Z`, fill: '#ff8f78' }), svg('path', { d: `M${at(WARM_SECTOR_H) - 6},${GROUND + 2}h12l-6,9Z`, fill: NIGHT.rain }));
  const elevator = svg('g', { fill: INK.ink, stroke: INK.cream, 'stroke-width': 0.8, 'stroke-linejoin': 'round' },
    svg('path', { d: `M${TOWN - 5},${GROUND + 1}V${GROUND - 24}L${TOWN},${GROUND - 31}L${TOWN + 5},${GROUND - 24}V${GROUND + 1}Z` }),
    svg('path', { d: `M${TOWN - 19},${GROUND + 1}v-9l6,-5l6,5v9Z M${TOWN + 8},${GROUND + 1}v-8l6,-5l6,5v8Z` }),
    svg('path', { d: `M${TOWN - 14.5},${GROUND - 3}h3v-4h-3ZM${TOWN + 12.5},${GROUND - 3}h3v-4h-3Z`, fill: NIGHT.sun, stroke: 'none' }));

  // The barograph, on the same dark ground as the instruments.
  const glass = axes(LOOK, { x: 46, y: 318, w: 338, h: 46, dusk: true, across: { from: H0, to: H1, marks: [[-36, '−36'], [-24, '−24'], [-12, '−12'], [0, '0'], [12, '+12'], [24, '+24']] }, up: { from: 1000, to: 1022, marks: [1000, 1010, 1020].map((p) => [p, `${p}`] as const) } });
  const log = svg('g');
  const dial = svg('g');
  art.svg.append(
    svg('rect', { x: 0, y: GROUND, width: W, height: H - GROUND, fill: '#2c2458' }), svg('rect', { x: 0, y: GROUND, width: W, height: 23, fill: '#231c49' }),
    line(TOWN, 22, TOWN, GROUND - 32, INK.cream, 1.2, { 'stroke-dasharray': '3 5', opacity: 0.8 }),
    names, elevator, feet,
    words(12, 18, 'the storm moves east'), gust(146, 13, 186, 13, INK.cream, 5, INK.ink), words(TOWN, 18, 'over the town', { anchor: 'middle' }),
    dial,
    ...glass.ground,
    words(46, 312, 'barometer, hPa', { edge: 'none', color: NIGHT.env }),
    words(46, H - 6, 'hours from the warm front', { as: 'note', edge: 'none', color: INK.pale }),
    line(glass.X(0), 314, glass.X(0), 364, '#ff8f78', 1.2, { 'stroke-dasharray': '3 3' }), line(glass.X(WARM_SECTOR_H), 314, glass.X(WARM_SECTOR_H), 364, NIGHT.rain, 1.2, { 'stroke-dasharray': '3 3' }),
    log,
  );

  const paint = () => {
    names.setAttribute('transform', `translate(${slide().toFixed(2)} 0)`);
    feet.setAttribute('transform', `translate(${slide().toFixed(2)} 0)`);
    const w = stormWeather(hour);
    const a = ((w.windFrom + 180) * Math.PI) / 180; // the way it blows, north up
    const [cx, cy, r] = [34, 266, 20];
    const speed = metric ? `${Math.round(w.windKmh)} km/h` : `${Math.round(w.windKmh / 1.609)} mph`;
    redraw(dial,
      svg('circle', { cx, cy, r: r + 2, fill: '#1c1640', stroke: INK.pale, 'stroke-width': 1.2 }),
      line(cx, cy - r - 2, cx, cy - r + 4, INK.cream, 1.6),
      gust(cx - Math.sin(a) * (r - 3), cy + Math.cos(a) * (r - 3), cx + Math.sin(a) * (r - 3), cy - Math.cos(a) * (r - 3), NIGHT.env, 5 + w.windKmh * 0.08, '#1c1640'),
      words(66, 256, `wind from the ${compass(w.windFrom)}`, { edge: 'none' }),
      words(66, 272, speed, { as: 'note', edge: 'none', color: INK.pale }),
      words(66, 288, `air ${w.tempC.toFixed(0)} °C`, { edge: 'none', color: NIGHT.parcel }), words(136, 288, `dew point ${w.dewC.toFixed(0)} °C`, { edge: 'none', color: NIGHT.dew }),
      words(388, 280, `${w.hPa.toFixed(0)} hPa`, { as: 'figure', anchor: 'end', edge: 'none', color: NIGHT.env }),
    );
    const run: Pt[] = [];
    for (let h = H0; h < hour; h += 0.5) run.push([h, stormWeather(h).hPa]);
    run.push([hour, w.hPa]);
    redraw(log, glass.curve(run, NIGHT.env, 2.6), glass.dot(hour, w.hPa, NIGHT.env));
    const trend = w.tendency < -0.8 ? 'falling' : w.tendency > 3 ? 'rising fast' : w.tendency > 0.8 ? 'rising' : 'nearly steady';
    f.readout.textContent = `${hoursText(Math.round(hour))}. ${skyText(hour)} Barometer ${(w.hPa / 33.864).toFixed(2)} in, ${trend}.`;
    art.paint();
    if (t.goal === 'pass' && hour >= WARM_SECTOR_H + 3) t.done();
  };
  const clock = slider('Hour', H0, H1, 0.25, H0, (v) => `${v < 0 ? '−' : '+'}${Math.abs(Math.round(v))} h`, (v) => { hour = v; paint(); }, 'env');
  f.controls.append(player(clock, ctx, { seconds: 16 }).node, clock.node);
  paint();
  return f.node;
});
