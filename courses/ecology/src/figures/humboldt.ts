// Lesson 17, Humboldt's mountain: zones of life on Chimborazo sliding up as
// the climate warms, and Whittaker's chart of biomes by temperature and rain.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stage } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { block, chart, deep, path, rule, spot } from './chart';
import { COL, figure, frame, pick, slider } from './kit';
import { LOOK } from './look';
import { BELTS, halfAt, level, paintMountain, PEAK } from './mountain-art';

const W = 400;

export const SUMMIT = 6263;
/** Mean yearly temperature at sea level near Chimborazo, °C, and how fast it falls with height, °C per km. Round numbers. */
export const SEA_LEVEL = 26;
export const LAPSE = 5.5;

/** Zones of plant life on the mountain by mean yearly temperature, simplified. */
export const ZONES = [
  { name: 'Lowland rainforest', above: 20, color: '#2f5f2c' },
  { name: 'Cloud forest', above: 12, color: '#4f8a3c' },
  { name: 'High forest and farms', above: 6, color: '#8fb36a' },
  { name: 'Páramo grassland', above: 1, color: '#c7c98f' },
  { name: 'Last plants on rock', above: -2, color: '#cfc8b6' },
  { name: 'Ice and bare rock', above: -99, color: '#eef3f6' },
] as const;

/** Height where the mean temperature falls to `t` °C, after `warming` °C, m. */
export const heightOf = (t: number, warming: number) => ((SEA_LEVEL + warming - t) / LAPSE) * 1000;

/** The bottom and top of each zone on the mountain, m, clipped to the summit. */
export function bands(warming: number): { name: string; from: number; to: number; color: string }[] {
  return ZONES.map((z, i) => {
    const from = i === 0 ? 0 : heightOf(ZONES[i - 1].above, warming);
    const to = i === ZONES.length - 1 ? SUMMIT : heightOf(z.above, warming);
    return { name: z.name, from: Math.min(SUMMIT, from), to: Math.min(SUMMIT, to), color: z.color };
  });
}

/** Ground area of a band on a cone, relative: proportional to the difference of the squared radii. */
export const coneArea = (from: number, to: number) => (1 - from / SUMMIT) ** 2 - (1 - to / SUMMIT) ** 2;

/**
 * A marquee and a playground. What the reader should be able to work out: a
 * warmer climate moves every zone of plants uphill by the same height, and the
 * cone gives the highest ones less ground at each step, then none. So the
 * mountain is drawn to its true height with the temperature beside it, and the
 * bars below weigh each zone's ground against today's.
 */
export const mountainFigure = figure(['shift'], (_ctx, t) => {
  let warming = 0;
  const now = bands(0);
  const scene = { bands: now, key: '0' };
  const art = stage(W, PEAK.h, (c) => paintMountain(c, art, scene), 0.45);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const { cream, pale } = LOOK;
  const signed = (v: number) => (v === 0 ? 'today' : `${v > 0 ? '+' : '−'}${Math.abs(v)} °C`);
  const paint = () => {
    const bs = bands(warming);
    Object.assign(scene, { bands: bs, key: String(warming) });
    art.paint();
    const dark = { edge: 'none', color: COL.ink };
    const rows = (y: number, zones: typeof bs, name: string) => {
      let x = 78;
      return [cream(12, y + 13, name), ...zones.map((b, i) => {
        const w = b.to > b.from ? coneArea(b.from, b.to) * 310 : 0;
        x += w;
        return block(x - w, y, w, 17, BELTS[i], { stroke: LOOK.dusk[1], 'stroke-width': 0.8 });
      })];
    };
    redraw(g,
      words(12, 24, 'Chimborazo', { as: 'title', ...dark }),
      words(W - 12, 24, `${SUMMIT.toLocaleString('en-US')} m`, { anchor: 'end', ...dark }),
      ...[1000, 2000, 3000, 4000, 5000, 6000].flatMap((m) => {
        const c = SEA_LEVEL + warming - (LAPSE * m) / 1000;
        return [
          rule(0, level(m), 6, level(m), COL.ink, 1.2), rule(394, level(m), W, level(m), COL.ink, 1.2),
          words(10, level(m) + 4, `${c < 0 ? '−' : ''}${Math.abs(c).toFixed(0)}°`, dark),
          ...(m % 2000 ? [] : [words(390, level(m) + 4, `${m.toLocaleString('en-US')} m`, { anchor: 'end', ...dark })]),
        ];
      }),
      // Where each zone ends today.
      ...(warming ? now.slice(0, -1).flatMap((b) => [-1, 1].map((side) => rule(200 + side * Math.min(74, halfAt(b.to) - 8), level(b.to), 200 + side * (halfAt(b.to) + 14), level(b.to), '#fffbe8', 1.6, '4 3'))) : []),
      ...bs.flatMap((b, i) => (b.to - b.from > 380 ? [words(200, (level(b.from) + level(b.to)) / 2 + 4.5, ZONES[i].name, { anchor: 'middle', color: i === 5 ? COL.ink : undefined, edge: i === 5 ? 'none' : undefined })] : [])),
      cream(12, 284, 'Share of the mountain’s ground'),
      ...(warming ? [pale(388, 284, 'dashes: the zones today', { anchor: 'end' })] : []),
      ...rows(294, now, 'today'),
      ...(warming ? rows(320, bs, signed(warming)) : [pale(78, 333, 'Change the climate to compare.')]),
    );
    const [lastNow, lastThen] = [now[4], bs[4]];
    const shift = (warming / LAPSE) * 1000;
    f.readout.textContent = warming === 0
      ? `Today each zone ends where the mean temperature (left) falls past its limit, about ${LAPSE} °C colder for every kilometer up.`
      : `${warming > 0 ? 'Warmer' : 'Cooler'} by ${Math.abs(warming)} °C: every zone moves ${(Math.round(Math.abs(shift) / 10) * 10).toLocaleString('en-US')} m ${warming > 0 ? 'up' : 'down'}. ${warming > 0 ? (lastThen.to <= lastThen.from ? 'The highest plants have run out of mountain.' : `The highest plants have ${Math.round((coneArea(lastThen.from, lastThen.to) / coneArea(lastNow.from, lastNow.to)) * 100)}% of the ground they had: the cone narrows toward the top.`) : 'The zones have more room as they spread down the wider slopes.'}`;
    if (warming >= 3) t.done();
  };
  const s = slider('Climate', -3, 6, 0.5, 0, signed, (v) => { warming = v; paint(); }, 'heat');
  f.controls.append(s.node);
  paint();
  return f.node;
});

// ---- Biomes ------------------------------------------------------------------------------

export const BIOMES = [
  { name: 'Tundra', color: '#cfd8dc' },
  { name: 'Northern conifer forest', color: '#5b7f5a' },
  { name: 'Temperate grassland or desert', color: '#e3cf8a' },
  { name: 'Woodland and shrubland', color: '#c9b36a' },
  { name: 'Temperate broadleaf forest', color: '#7fa65a' },
  { name: 'Temperate rainforest', color: '#2f6b4a' },
  { name: 'Hot desert', color: '#ecd5a0' },
  { name: 'Savanna', color: '#d9b860' },
  { name: 'Tropical seasonal forest', color: '#8fb36a' },
  { name: 'Tropical rainforest', color: '#2f5f2c' },
] as const;

/** Whittaker's biomes, simplified to rules on mean yearly temperature (°C) and rain (cm a year). */
export function biome(temp: number, rain: number): number {
  if (temp < -5) return 0;
  if (temp < 3) return rain < 25 ? 0 : 1;
  if (temp < 20) {
    if (rain < 40) return 2;
    if (rain < 70 + (temp - 3) * 1.5) return 3;
    if (rain < 200) return 4;
    return 5;
  }
  if (rain < 50) return 6;
  if (rain < 120) return 7;
  if (rain < 250) return 8;
  return 9;
}

/** Places to set on the chart: mean yearly temperature and rain, rounded. */
export const PLACES = [
  { name: 'Seattle', temp: 11.5, rain: 95 },
  { name: 'Hoh rainforest', temp: 10, rain: 350 },
  { name: 'Ritzville (Harrow)', temp: 9, rain: 29 },
  { name: 'Quito', temp: 14, rain: 110 },
  { name: 'Manaus', temp: 27, rain: 230 },
  { name: 'Utqiaġvik', temp: -11, rain: 12 },
] as const;

/** The name of each biome where there is room for it on the chart: °C, cm, words, and light words on a dark patch. */
const NAMES_AT: readonly (readonly [number, number, string, boolean?])[] = [
  [-9.6, 40, 'Tundra'], [-1, 52, 'Conifers', true], [11.5, 10.5, 'Grassland or desert'], [11.5, 57, 'Woodland'], [11.5, 145, 'Broadleaf forest'], [11.5, 243, 'Temperate', true], [11.5, 215, 'rainforest', true],
  [25, 22, 'Hot desert'], [25, 80, 'Savanna'], [25, 198, 'Seasonal'], [25, 170, 'forest'], [25, 338, 'Tropical', true], [25, 310, 'rainforest', true],
];

/**
 * What the reader should be able to work out: two numbers, warmth and rain,
 * place a spot in its kind of vegetation, so two places as warm as each other
 * can be forest and grassland. The biome the place is in is outlined.
 */
export const biomesFigure = figure(['three'], (_ctx, t) => {
  const f = LOOK.frame(W, 290, 2);
  const { ink, soft } = LOOK;
  const a = chart({ x: 36, y: 28, w: 352, h: 216, across: { from: -15, to: 30, marks: [-10, 0, 10, 20].map((v): [number, string] => [v, `${v < 0 ? '−' : ''}${Math.abs(v)}°`]), name: 'mean yearly temperature, °C' }, up: { from: 0, to: 420, marks: [0, 100, 200, 300, 400], name: 'Rain and snow, cm a year' } });
  // Hotter places can be wetter: past this no climate on Earth has the rain.
  const most = (temp: number) => 40 + (temp + 15) * 13.5;
  const land = BIOMES.map((b, k) => {
    let d = '';
    for (let temp = -15; temp < 30; temp += 1) {
      let from = -1;
      for (let rain = 0; rain <= 420; rain += 5) {
        const on = rain < Math.min(420, most(temp)) && biome(temp + 0.5, rain + 2.5) === k;
        if (on && from < 0) from = rain;
        if (!on && from >= 0) {
          d += `M${a.X(temp).toFixed(1)},${a.Y(rain).toFixed(1)}H${(a.X(temp + 1) + 0.3).toFixed(1)}V${(a.Y(from) + 0.3).toFixed(1)}H${a.X(temp).toFixed(1)}Z`;
          from = -1;
        }
      }
    }
    return path(d, b.color);
  });
  const g = svg('g');
  f.svg.append(...a.ground, ...land, g);
  let place: { name: string; temp: number; rain: number } = { ...PLACES[0] };
  const seen = new Set<number>();
  const paint = () => {
    const b = biome(place.temp, place.rain);
    seen.add(b);
    land.forEach((n, k) => n.setAttribute('opacity', k === b ? '1' : '0.5'));
    // The name goes to the side with no other place's dot under it.
    const right = place.temp > 15 || PLACES.some((p) => p.temp > place.temp && p.temp < place.temp + 8 && Math.abs(p.rain - place.rain - 14) < 20);
    redraw(g,
      ...NAMES_AT.filter(([temp, rain, words]) => !(Math.abs(a.Y(rain) + 4 - (a.Y(place.rain) - 7)) < 13 && Math.abs(a.X(temp) - a.X(place.temp) - (right ? -1 : 1) * (13 + place.name.length * 3.5)) < (words.length + place.name.length) * 3.5)).map(([temp, rain, words, light]) => (light ? LOOK.cream : ink)(a.X(temp), a.Y(rain) + 4, words, { anchor: 'middle', edge: light ? '#2f5f3c' : 'none' })),
      ...PLACES.map((p) => spot(a.X(p.temp), a.Y(p.rain), 3.4, COL.data, { stroke: LOOK.paper[0], 'stroke-width': 1 })),
      ...[[a.X(place.temp), a.Y(place.rain)]].flatMap(([x, y]) => [
        spot(x, y, 8, 'none', { stroke: LOOK.paper[0], 'stroke-width': 5 }), spot(x, y, 8, 'none', { stroke: COL.heat, 'stroke-width': 2.6 }),
        ink(x + (right ? -13 : 13), y - 7, place.name, { anchor: right ? 'end' : 'start', edge: LOOK.paper[0], color: deep(COL.heat) }),
      ]),
      soft(44, 46, 'too cold for', {}), soft(44, 61, 'this much rain', {}),
    );
    f.readout.textContent = `${place.name}: ${place.temp} °C, ${Math.round(place.rain)} cm a year. ${BIOMES[b].name}.`;
    if (seen.size >= 3) t.done();
  };
  const chips = pick(PLACES.map((p) => p.name), 0, (i) => {
    setting = true;
    place = { ...PLACES[i] };
    temp.input.value = String(place.temp);
    rain.input.value = String(place.rain);
    temp.input.dispatchEvent(new Event('input'));
    rain.input.dispatchEvent(new Event('input'));
    setting = false;
  });
  let setting = false;
  const own = (p: typeof place) => (setting ? p : { ...p, name: 'Your place' });
  const temp = slider('Temperature', -15, 29, 0.5, place.temp, (v) => `${v} °C`, (v) => { place = own({ ...place, temp: v }); paint(); }, 'heat');
  const rain = slider('Rain and snow', 5, 400, 5, place.rain, (v) => `${v} cm`, (v) => { place = own({ ...place, rain: v }); paint(); }, 'water');
  f.controls.append(chips.node, temp.node, rain.node);
  paint();
  return f.node;
});
