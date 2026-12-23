// Branch S1, Why no trees?: a west-to-east line across Washington from
// Seattle over Snoqualmie Pass into the Columbia Basin. Rain and snow set
// where forest gives way to bunchgrass and sagebrush.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stage } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { block, chart, rule } from './chart';
import { figure, frame, COL, slider } from './kit';
import { LIT, LOOK } from './look';
import { H, km2x, paintCrossing, rise, W } from './notrees-art';

/** Yearly rain and snow along the line, cm, roughly: km east of Seattle, cm. */
const RAIN: readonly [number, number][] = [[0, 95], [40, 150], [90, 250], [115, 130], [135, 55], [160, 24], [200, 19], [260, 22]];
/** Ground height, m. */
const HEIGHT: readonly [number, number][] = [[0, 50], [40, 300], [90, 950], [115, 650], [135, 550], [160, 480], [200, 300], [260, 450]];
export const KM = 260;

const interp = (pts: readonly [number, number][], x: number) => {
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};

export const rainAt = (km: number, wetter = 1) => interp(RAIN, km) * wetter;
export const heightAt = (km: number) => interp(HEIGHT, km);

export const ZONES = [
  { name: 'Wet conifer forest', color: '#2f5f2c' },
  { name: 'Pine and fir forest', color: '#5c7f3a' },
  { name: 'Bunchgrass steppe', color: '#c9b46a' },
  { name: 'Sagebrush steppe', color: '#a8a383' },
] as const;

/** Which zone grows with `rain` cm a year, on the west or east side of the crest. */
export function zoneFor(rain: number, east: boolean): number {
  if (!east && rain > 60) return 0;
  if (rain > 45) return east && rain < 110 ? 1 : 0;
  if (rain > 30) return 2;
  return 3;
}

/** Where the forest ends going east: km from Seattle. */
export function forestEdge(wetter: number): number {
  for (let km = 90; km <= KM; km++) if (zoneFor(rainAt(km, wetter), true) >= 2) return km;
  return KM;
}

const PLACES: readonly [number, string][] = [[0, 'Seattle'], [90, 'Snoqualmie Pass'], [165, 'Ellensburg'], [240, 'Moses Lake']];

/**
 * A marquee and a playground. What the reader should be able to work out: the
 * edge of the forest is a line of rain. Clouds off the ocean drop most of it
 * climbing the mountains; where the yearly total falls to about 45 cm the
 * trees stop, so changing the rain slides the edge. The ground and the chart
 * under it share one line of places.
 */
export const transectFigure = figure(['edge'], (_ctx, t) => {
  let wetter = 1;
  const art = stage(W, H, (c) => paintCrossing(c, art, { key: String(wetter), rain: (km) => rainAt(km, wetter), height: heightAt, zone: (km) => zoneFor(rainAt(km, wetter), km > 90) }), 0.45);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const { cream, pale } = LOOK;
  const tried = new Set<string>();
  const today = forestEdge(1);
  const a = chart({ x: 34, y: 230, w: 352, h: 74, dusk: true, across: { from: 0, to: KM, marks: [] }, up: { from: 0, to: 400, marks: [0, 200, 400] } });
  const line = (k: number) => Array.from({ length: KM / 2 + 1 }, (_, i) => [i * 2, rainAt(i * 2, k)] as const);
  const paint = () => {
    art.paint();
    const edge = forestEdge(wetter);
    const x = km2x(edge);
    const dark = { edge: 'none', color: COL.ink };
    const side = edge > 170 ? 'end' : 'start';
    redraw(g,
      words(12, 22, 'West', { as: 'title', ...dark }), words(388, 22, 'East', { as: 'title', anchor: 'end', ...dark }),
      ...PLACES.map(([km, name]) => words(km ? km2x(km) : 10, 206, name, { anchor: km ? 'middle' : 'start' })),
      ...(edge === today ? [] : [rule(km2x(today), rise(heightAt(today)) - 46, km2x(today), 188, '#fffbe8', 1.4, '4 3')]),
      rule(x, 62, x, 191, '#ffd9a0', 1.8), rule(x, 212, x, 304, '#ffd9a0', 1.8),
      words(x + (side === 'end' ? -6 : 6), 60, 'forest ends', { anchor: side, ...dark }),
      cream(34, 224, 'Rain and snow a year, cm', { color: LIT.water }),
      ...a.ground,
      ...(wetter === 1 ? [] : [a.curve(line(1), LIT.pale, 1.2, '3 3')]),
      ...a.ridge(line(wetter), LIT.water, { fill: 0.4 }),
      a.dot(edge, rainAt(edge, wetter), '#ffd9a0'),
      cream(x + (side === 'end' ? -8 : 8), a.Y(rainAt(edge, wetter)) - 12, `${Math.round(rainAt(edge, wetter))} cm`, { anchor: side, color: '#ffd9a0' }),
      pale(386, 224, wetter === 1 ? `${KM} km across` : 'dashes: today', { anchor: 'end' }),
      ...ZONES.flatMap((z, i) => {
        const [zx, zy] = [12 + (i % 2) * 190, 324 + Math.floor(i / 2) * 18];
        return [block(zx, zy - 10, 12, 12, z.color, { rx: 2 }), pale(zx + 18, zy, z.name)];
      }),
    );
    if (wetter < 0.8) tried.add('dry');
    if (wetter > 1.2) tried.add('wet');
    f.readout.textContent = `With ${wetter === 1 ? 'today’s' : `${Math.round(wetter * 100)}% of today’s`} rain and snow, the forest ends ${edge - 90} km east of the crest, about where the yearly total falls to ${Math.round(rainAt(edge, wetter))} cm. ${wetter > 1.2 ? 'Wetter, and pine pushes out onto the steppe.' : wetter < 0.8 ? 'Drier, and the steppe climbs toward the pass.' : ''}`;
    if (tried.size === 2) t.done();
  };
  const ws = slider('Rain and snow, compared with today', 0.5, 1.6, 0.05, wetter, (v) => `${Math.round(v * 100)}%`, (v) => { wetter = v; paint(); }, 'water');
  f.controls.append(ws.node);
  paint();
  return f.node;
});
