// Lesson 17: where upland cotton can grow in the American South. Each cell of
// the map is coloured by whether it has enough frost-free days (about 200)
// and enough rain (about 500 mm a year) to grow cotton without irrigation.
// The climate here is a smooth model, not station data: frost-free days fall
// with latitude and with height (the Appalachians and the high plains), and
// rain falls off westward from the Gulf. Overlays show, roughly, where cotton
// was grown in 1860 and where it is grown today.
// The reader should be able to compare what climate allowed with where cotton
// was grown. The climate cells answer the guess, so they come only after it.
// Goal 'overlay': the reader has seen both overlays.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import land from '../data/land110.json';
import { COL, figure, guessFirst, pills } from './kit';
import { linen, LOOK, stitch, woven } from './look';
import { LAND, worldMap, type LonLat } from './world';

const CROP = { lon: [-104, -74] as const, lat: [25, 40] as const };
const W = 400;
const MAP = worldMap(CROP, W, undefined, 36);
const H = MAP.top + MAP.h + 52;
const [WARM, DRY] = ['#7fa36b', '#d9b65a'];
const STEP = 0.5;

/** Frost-free days a year, from a smooth model of the South's climate. */
export function frostFree(lon: number, lat: number): number {
  let d = 290 - 15 * (lat - 30);
  if (lon > -85 && lon < -79 && lat > 34 && lat < 38.5) d -= 35; // the Appalachians
  if (lon < -100) d -= 15 * Math.min(1, (-100 - lon) / 3); // the high plains
  if (lon > -82 && lat < 36) d += 10; // Atlantic coastal plain
  return d;
}

/** Rain in mm a year: wet along the Gulf, drier to the west. */
export const rain = (lon: number, lat: number) => 1400 - Math.max(0, -95 - lon) * 180 - Math.max(0, lat - 35) * 30;

export const COTTON_DAYS = 200;
export const COTTON_RAIN = 500;
export const grows = (lon: number, lat: number) => frostFree(lon, lat) >= COTTON_DAYS && rain(lon, lat) >= COTTON_RAIN;

const SOUTH_1860: LonLat[] = [[-80.5, 34.8], [-82.5, 34.8], [-85, 34.5], [-87.5, 35], [-89, 36.6], [-90.5, 36.5], [-91.5, 35], [-93.5, 33.8], [-96.5, 33.6], [-97.5, 31], [-96, 29.5], [-93, 30.4], [-91, 30.6], [-89, 31], [-86, 31.2], [-84, 30.9], [-82, 31.6], [-80.5, 32.8]];
const TODAY: LonLat[][] = [
  [[-103, 35], [-100, 35], [-100, 31.8], [-103, 31.8]],
  [[-91.6, 36.6], [-89.6, 36.6], [-90.4, 32.4], [-91.6, 32.4]],
  [[-85.2, 32.6], [-81.8, 32.6], [-81.8, 31], [-85.2, 31]],
  [[-98.6, 28.4], [-97, 28.4], [-97, 26.4], [-98.6, 26.4]],
];

function inside(p: readonly number[], ring: readonly (readonly number[])[]): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
const RINGS = (land.rings as number[][][]).filter((r) => r.some(([lon, lat]) => lon > -110 && lon < -70 && lat > 20 && lat < 45));
const onLand = (lon: number, lat: number) => RINGS.some((r) => inside([lon, lat], r));

const poly = (pts: readonly LonLat[], attrs: Record<string, string | number>) => svg('polygon', { points: pts.map((p) => MAP.xy(p).map((v) => v.toFixed(1)).join(',')).join(' '), ...attrs });

export const cottonBeltFigure = figure(['overlay'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 4);
  const cloth = woven(COL.cloth, 3);
  const cells = svg('g');
  const top = svg('g');
  f.svg.append(linen(W, H), cloth.defs, MAP.base, cells, top);
  const [x0, y0] = MAP.xy([CROP.lon[0], CROP.lat[1]]);
  const [x1, y1] = MAP.xy([CROP.lon[0] + STEP, CROP.lat[1] - STEP]);
  const cw = x1 - x0;
  const ch = y1 - y0;
  /** The answer to the guess, so it is laid on only once that is in. */
  const lay = () => {
    for (let lon = CROP.lon[0]; lon < CROP.lon[1]; lon += STEP) {
      for (let lat = CROP.lat[0]; lat < CROP.lat[1]; lat += STEP) {
        const c = [lon + STEP / 2, lat + STEP / 2] as const;
        if (!onLand(c[0], c[1]) || frostFree(c[0], c[1]) < COTTON_DAYS) continue;
        const [x, y] = MAP.xy([lon, lat + STEP]);
        cells.append(svg('rect', { x, y, width: cw + 0.3, height: ch + 0.3, fill: grows(c[0], c[1]) ? WARM : DRY, opacity: 0.62 }));
      }
    }
  };
  let view = 0;
  let guessed = false;
  const seen = new Set<number>();
  const states: [LonLat, string][] = [[[-98.6, 32.6], 'Texas'], [[-92.4, 31.2], 'La.'], [[-89.7, 32.6], 'Miss.'], [[-86.8, 32.6], 'Ala.'], [[-83.4, 32.6], 'Ga.'], [[-81, 33.8], 'S.C.'], [[-79, 35.4], 'N.C.'], [[-86.5, 35.6], 'Tenn.'], [[-85.3, 37.4], 'Ky.'], [[-92.5, 34.7], 'Ark.'], [[-92.5, 38.1], 'Mo.'], [[-78.6, 37.4], 'Va.'], [[-97.3, 35.4], 'Okla.'], [[-98.4, 38.4], 'Kans.'], [[-81.6, 28.2], 'Fla.']];

  const paint = () => {
    const parts: SVGElement[] = [];
    if (view === 1) parts.push(poly(SOUTH_1860, { fill: COL.enslaved, 'fill-opacity': 0.16 }), stitch(SOUTH_1860.map(MAP.xy), LOOK.deep(COL.enslaved), { wide: 2.6, closed: true }));
    if (view === 2) for (const r of TODAY) parts.push(poly(r, { fill: cloth.url, 'fill-opacity': 0.85, stroke: LOOK.deep(COL.cloth), 'stroke-width': 1.3 }));
    parts.push(...states.map(([p, n]) => { const [x, y] = MAP.xy(p); return LOOK.ink(x, y, n, { anchor: 'middle', edge: LAND }); }));
    parts.push(LOOK.ink(16, 25, [guessed ? 'Where the climate allows it' : 'How far north will it grow?', 'The Cotton South, 1860', 'The main cotton areas today'][view], { as: 'title', ...(view ? { color: LOOK.deep(view === 1 ? COL.enslaved : COL.cloth) } : {}) }),
      LOOK.soft(384, 25, view ? 'rough outlines' : guessed ? 'a simplified model' : '', { anchor: 'end' }));
    const ky = MAP.top + MAP.h + 20;
    if (guessed) parts.push(
      svg('rect', { x: 16, y: ky - 10, width: 13, height: 12, fill: WARM, opacity: 0.7 }), LOOK.soft(36, ky, `${COTTON_DAYS} or more frost-free days and enough rain`),
      svg('rect', { x: 16, y: ky + 9, width: 13, height: 12, fill: DRY, opacity: 0.7 }), LOOK.soft(36, ky + 19, 'warm enough, but too dry without irrigation'));
    else parts.push(LOOK.soft(16, ky, `Cotton needs about ${COTTON_DAYS} days a year without frost.`));
    redraw(top, ...parts);
    if (!guessed) return;
    f.readout.textContent = [
      'Green marks the long warm season and the rain upland cotton needs. Climate sets where it can grow; it does not decide who grows it.',
      "In 1860 cotton filled most of the land the climate allowed, from the Carolinas to east Texas, on land taken from Native nations and worked by about four million enslaved people.",
      'Today much of the crop grows in places the climate model calls too dry, on the high plains of west Texas, using irrigation from groundwater. The old cotton South grows far less.',
    ][view];
    seen.add(view);
    if (seen.has(1) && seen.has(2)) t.done();
  };
  const views = pills('Show', { options: ['Climate', 'Add 1860', 'Add today'], value: 0, color: COL.cloth, onInput: (i) => { view = i; paint(); } });
  f.controls.append(views.node);
  guessFirst(t, f, {
    ask: 'Upland cotton needs about 200 days without frost. How far north in the eastern United States can it be grown?',
    options: ['Only near the Gulf coast', 'To about the Tennessee and Kentucky border', 'To about the Great Lakes'],
    answer: 1,
    sliders: [],
    hidden: [views.node],
    after: () => { guessed = true; lay(); paint(); },
  });
  paint();
  return f.node;
});
