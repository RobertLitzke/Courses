// Winter rain on the mountains: a wind off the sea wringing rain out on a
// slope, the rain across Washington from the ocean to the dry interior, and
// the snow level on a mountain river's basin.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { line } from 'didactics/draw';
import { stir } from '../../../../../models/diagram-art/src/stage';
import { BASIN_TOP_M, FLOOD_MM, SNOWPACK_FROM_M, basinDay, windwardRain } from '../../core/rivers';
import { ask } from './ask';
import { redraw } from './draw';
import { SEA } from './hurricane-art';
import { snow } from './ice-rain';
import { COL, figure, height, slider, type FigureFactory } from './kit';
import { airTraffic, along, landform, sheetCloud } from './layer-art';
import { INK, LOOK, TONES, bands, blend, type Pt } from './look';
import { rainDepth } from './range';
import { gust, house, level as levelLine } from './storm-art';

/** A gauge standing on `base`: a glass `wide` across and `tall` high, filled to `full`. */
const gauge = (x: number, base: number, tall: number, full: number, color: string, wide = 26) => [
  svg('rect', { x: x - wide / 2, y: base - tall, width: wide, height: tall, rx: 3, fill: '#ffffff', opacity: 0.65 }),
  svg('rect', { x: x - wide / 2, y: base - Math.min(tall, full), width: wide, height: Math.min(tall, full), rx: 3, fill: color }),
  svg('rect', { x: x - wide / 2, y: base - tall, width: wide, height: tall, rx: 3, fill: 'none', stroke: INK.ink, 'stroke-width': 1.3 }),
];

// ---- Rain wrung out on the windward slope ------------------------------------
// What the reader should work out: the rain is the wind times the vapor. Twice
// the wind lifts twice the air up the slope each hour, so twice the rain.

const WINDWARD_GUESSES = ['About the same: the air holds no more water', 'About twice as much', 'Less: the wind blows it over the top'] as const;
/** The day the figure starts from. */
const CALM_DAY = { wind: 30, vapor: 20 } as const;
/** Rain in a day that floods the rivers off the slope, mm. */
const DELUGE_MM = 150;

export const windwardFigure = figure(['flood'], (ctx, t) => {
  const [W, H, SEA_Y, SHORE, PEAK_X, PEAK_Y] = [400, 248, 214, 96, 262, 84];
  const f = LOOK.frame(W, H, 4);
  const units = ctx.save.units;
  const land = (x: number) => (x < SHORE ? SEA_Y : x < PEAK_X ? SEA_Y - ((x - SHORE) / (PEAK_X - SHORE)) ** 1.35 * (SEA_Y - PEAK_Y) : PEAK_Y + Math.min(1, (x - PEAK_X) / 46) ** 0.9 * (SEA_Y - PEAK_Y));
  let wind: number = CALM_DAY.wind;
  let vapor: number = CALM_DAY.vapor;
  const [under, over] = [svg('g'), svg('g')];
  const air = airTraffic({ edge: INK.cream });
  const [GX, GB, GT] = [368, 203, 132];
  const deep = (mm: number) => mm * 0.58;
  f.svg.append(
    bands(W, SEA_Y), under,
    svg('rect', { x: 0, y: SEA_Y, width: SHORE + 2, height: H - SEA_Y, fill: SEA.mid }),
    landform([...along(SHORE, 307, land, 4), [308, SEA_Y]], SEA_Y + 1), svg('rect', { x: SHORE, y: SEA_Y, width: W - SHORE, height: H - SEA_Y, fill: COL.ground }),
    air.node, over,
    LOOK.cream(12, SEA_Y + 21, 'the ocean', { color: '#ffffff', edge: '#51447a' }), LOOK.cream(PEAK_X - 22, SEA_Y + 21, 'coast range', { anchor: 'middle' }),
  );
  const motion = stir(f.node, ctx, (dt) => air.move(dt), 4);
  const paint = () => {
    const mm = windwardRain(wind, vapor);
    const start = windwardRain(CALM_DAY.wind, CALM_DAY.vapor);
    // The cloud: its base lower with more vapor, hugging the slope up to the top.
    const base = 176 - vapor * 1.6;
    const from = Math.max(30, SHORE - 6 - wind * 0.55);
    const to = PEAK_X + 22;
    const low = (x: number) => Math.min(base, land(x) - 1);
    const round = (x: number) => Math.sqrt(Math.max(0, Math.min(1, (x - from) / 70, (to - x) / 34)));
    const n = Math.min(26, 5 + Math.round(mm / 12));
    redraw(under,
      sheetCloud(along(from, to, (x) => low(x) - 6 - (Math.max(18, low(x) - 52) * (0.5 + 0.4 * Math.min(1, (x - from) / (PEAK_X - from))) + 7 * Math.abs(Math.sin(x / 15))) * round(x), 5), along(from, to, (x) => low(x) + 1 - 16 * Math.max(0, 1 - (x - from) / 40) ** 2, 5), Math.min(0.9, 0.3 + mm / 260)),
      ...Array.from({ length: n }, (_, i) => {
        const x = SHORE - 26 + ((i + 0.5) / n) * (PEAK_X - SHORE + 30);
        const y0 = Math.min(low(x) - 3, land(x) - 16);
        return x > from + 16 ? line(x, y0, x - 4, land(x) - 1, COL.blue, 1.4 + mm / 200, { 'stroke-dasharray': '8 5', 'stroke-dashoffset': (i * 5) % 13, 'stroke-linecap': 'round' }) : null;
      }).filter((v) => v !== null) as SVGElement[],
    );
    const lane = (up: number): Pt[] => along(0, PEAK_X + 40, (x) => Math.min(SEA_Y - 10, x > PEAK_X ? PEAK_Y - 4 + (x - PEAK_X) * 0.5 : (land(x - 8) + land(x) + land(x + 8)) / 3) - up, 6);
    const speed = wind ? 20 + wind * 4.3 : 0;
    air.set(wind ? [10, 34].map((up, i) => ({ key: `a${i}`, pts: lane(up), color: COL.parcel, speed, gap: 92 + i * 8 })) : []);
    const asking = q.asking();
    redraw(over,
      LOOK.ink(12, 24, `wind ${wind} km/h`, { as: 'title' }),
      LOOK.ink(12, 41, `vapor ${rainDepth(vapor, units)} deep`, { color: LOOK.deep(COL.dew) }),
      ...gauge(GX, GB, GT, deep(mm), mm >= DELUGE_MM ? COL.red : COL.blue),
      line(GX - 19, GB - deep(DELUGE_MM), GX + 19, GB - deep(DELUGE_MM), LOOK.deep(COL.red), 2, { 'stroke-dasharray': '4 3' }),
      LOOK.ink(GX - 22, GB - deep(DELUGE_MM) - 3, 'rivers', { anchor: 'end', color: LOOK.deep(COL.red) }), LOOK.ink(GX - 22, GB - deep(DELUGE_MM) + 11, 'flood', { anchor: 'end', color: LOOK.deep(COL.red) }),
      ...(asking || mm === start ? [] : [line(GX - 17, GB - deep(start), GX + 17, GB - deep(start), INK.ink, 1.5, { 'stroke-dasharray': '3 3' }), LOOK.soft(GX - 20, GB - deep(start) + 4, 'before', { anchor: 'end' })]),
      LOOK.ink(390, 24, `rain: ${rainDepth(mm, units)}/day`, { as: 'title', anchor: 'end', color: LOOK.deep(mm >= DELUGE_MM ? COL.red : COL.blue) }),
    );
    const kind = mm < 30 ? 'an ordinary showery day' : mm < 90 ? 'a wet day, a steady soaking' : mm < DELUGE_MM ? 'heavy rain: the streams are rising fast' : 'a deluge: the rivers off these slopes will flood within a day';
    const doubled = wind === 60 && vapor === CALM_DAY.vapor;
    if (asking) f.readout.textContent = `A wind of 30 km/h drives damp air up the slope, and ${rainDepth(mm, units)} of rain falls on it a day. Now the wind doubles to 60 km/h, with the same damp air. What happens to the rain on the slope?`;
    else if (mm < 1) f.readout.textContent = 'No wind, so nothing lifts the damp sea air up the slope, and almost no rain falls on it.';
    else f.readout.textContent = q.picked() >= 0 && doubled
      ? `Twice the wind lifts twice the air up the slope each hour, so twice the rain${q.picked() === 1 ? ', as you guessed' : ', not what you guessed'}: ${rainDepth(start, units)} became ${rainDepth(mm, units)}, ${kind}.`
      : `The wind lifts the damp sea air up the slope; it cools, and its vapor is wrung out as rain: ${rainDepth(mm, units)} a day, ${kind}.`;
    if (!asking && q.picked() >= 0 && doubled) q.mark();
    if (t.goal === 'flood' && !asking && mm >= DELUGE_MM) t.done();
  };
  const windS = slider('Wind toward the mountains', 0, 100, 5, wind, (v) => `${v} km/h`, (v) => { wind = v; paint(); motion.wake(); }, 'ink');
  const vaporS = slider('Water vapor in the air', 5, 40, 1, vapor, (v) => rainDepth(v, units), (v) => { vapor = v; paint(); motion.wake(); }, 'dew');
  const q = ask(t, f.controls, { goal: 'flood', options: WINDWARD_GUESSES, right: 1, button: 'Double the wind', sliders: [windS, vaporS], go: () => { wind = 60; windS.set(60); paint(); motion.wake(); } });
  q.begin();
  paint();
  return f.node;
});

// ---- Across Washington ------------------------------------------------------
// What the reader should work out: rain falls where the wind climbs, and the
// driest places sit just behind the wettest.

/** A walk across Washington with a winter storm's wind, schematically: x on the page, ground height in m, and a year's rain where marked. */
const ACROSS: { x: number; m: number; place?: readonly string[]; mm?: number }[] = [
  { x: 0, m: 0 }, { x: 36, m: 0 },
  { x: 58, m: 150, place: ['Hoh rain', 'forest'], mm: 3600 },
  { x: 98, m: 900 }, { x: 122, m: 2430 }, { x: 146, m: 900 },
  { x: 172, m: 30, place: ['Sequim'], mm: 400 },
  { x: 190, m: 0 }, { x: 218, m: 0 },
  { x: 236, m: 60, place: ['Seattle'], mm: 950 },
  { x: 274, m: 800 },
  { x: 298, m: 1200, place: ['Cascades,', 'west side'], mm: 2300 },
  { x: 322, m: 2000 }, { x: 338, m: 1000 },
  { x: 369, m: 400, place: ['Columbia', 'Basin'], mm: 200 },
  { x: 400, m: 400 },
];

export const acrossWashingtonDiagram: FigureFactory = (ctx) => {
  const [W, H, BASE, BARS] = [400, 326, 286, 146];
  const d = LOOK.still(W, H);
  const yOf = (m: number) => BASE - (m / 2500) * 86;
  const tall = (mm: number) => (mm / 3600) * 86;
  const top = ACROSS.map((p): Pt => [p.x, yOf(p.m)]);
  const rain = blend([0, 0, 0, 1], [[0, COL.blue], [1, '#7ea0dd']]);
  const over = (x: number) => { const i = Math.max(1, ACROSS.findIndex((p) => p.x >= x)); const [a, b] = [ACROSS[i - 1], ACROSS[i]]; return yOf(a.m + ((b.m - a.m) * (x - a.x)) / (b.x - a.x)); };
  d.svg.append(
    bands(W, BASE), rain.node,
    LOOK.ink(12, 24, 'A year’s rain and snow', { as: 'title' }),
    line(12, BARS, W - 12, BARS, INK.ink, 1.3),
    ...ACROSS.flatMap((p) => (!p.mm || !p.place ? [] : [
      line(p.x, BARS + 17 + p.place.length * 14 - 6, p.x, yOf(p.m) - 3, INK.soft, 1, { 'stroke-dasharray': '3 4' }),
      svg('rect', { x: p.x - 13, y: BARS - tall(p.mm), width: 26, height: tall(p.mm), fill: rain.fill }),
      LOOK.ink(p.x, BARS - tall(p.mm) - 6, rainDepth(p.mm, ctx.save.units), { anchor: 'middle', color: LOOK.deep(COL.blue) }),
      ...p.place.map((s, i) => LOOK.ink(p.x, BARS + 16 + i * 14, s, { anchor: 'middle' })),
    ])),
    landform(top, BASE + 1),
    // Snow on the two crests.
    ...[122, 322].map((x) => svg('path', { d: `M${x},${over(x)}L${x + 9},${over(x + 9)}L${x + 4},${over(x + 9) - 4}L${x},${over(x + 9) + 2}L${x - 5},${over(x - 9) - 3}L${x - 9},${over(x - 9)}Z`, fill: TONES.lit })),
    svg('rect', { x: 0, y: BASE, width: W, height: H - BASE, fill: COL.ground }),
    svg('rect', { x: 0, y: BASE, width: 37, height: H - BASE, fill: SEA.mid }), svg('rect', { x: 188, y: BASE, width: 31, height: H - BASE, fill: SEA.mid }),
    LOOK.cream(6, BASE + 17, 'sea', { color: '#ffffff', edge: '#51447a' }), LOOK.cream(122, BASE + 17, 'Mount Olympus', { anchor: 'middle' }), LOOK.cream(203, BASE + 34, 'Puget Sound', { anchor: 'middle', edge: '#51447a' }),
    gust(272, BASE + 21, 366, BASE + 21, INK.cream, 6, COL.ground), LOOK.pale(364, BASE + 36, 'storm wind', { anchor: 'end' }),
  );
  return { node: d.node };
};

// ---- The snow level on a mountain river ------------------------------------
// What the reader should work out: the same water floods the river or not by
// how much of the basin gets it as rain, which the snow level decides.

const SNOW_GUESSES = ['Much the same: the water is the same', 'Rises a little', 'Floods'] as const;

export const snowLevelFigure = figure(['flood'], (ctx, t) => {
  const [W, H, GROUND, X0, X1] = [400, 270, 236, 34, 314];
  const f = LOOK.frame(W, H, 5);
  const units = ctx.save.units;
  const yOf = (m: number) => GROUND - (m / BASIN_TOP_M) * 186;
  const mAt = (x: number) => Math.max(0, BASIN_TOP_M * ((x - X0) / (X1 - X0)) ** 1.15 + 60 * Math.sin(x / 13) * ((x - X0) / (X1 - X0)));
  const slope = along(X0, X1, (x) => yOf(mAt(x)), 4);
  const [GX, GB, GT] = [360, 222, 170];
  const deep = (mm: number) => Math.min(GT, (mm / 140) * GT);
  let level = 800;
  const g = svg('g');
  f.svg.append(
    bands(W, GROUND), landform([...slope, [X1 + 12, GROUND]], GROUND + 1),
    svg('rect', { x: 0, y: GROUND, width: W, height: H - GROUND, fill: COL.ground }), svg('rect', { x: 0, y: GROUND, width: 22, height: H - GROUND, fill: SEA.mid }),
    house(34, GROUND, 14), LOOK.cream(30, GROUND + 20, 'the town at the river’s mouth'), g,
  );
  const paint = () => {
    const { rainShare, meltMm, runoffMm } = basinDay(level);
    const y = yOf(Math.min(level, BASIN_TOP_M + 200));
    const pack = slope.filter(([x]) => mAt(x) >= SNOWPACK_FROM_M);
    const bare = pack.filter(([x]) => mAt(x) < level);
    const strip = (pts: readonly Pt[], color: string) => (pts.length > 1 ? svg('path', { d: `M${pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join('L')}`, fill: 'none', stroke: color, 'stroke-width': 8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) : null);
    const falls: SVGElement[] = [];
    const rng = makeRng(5);
    for (let i = 0; i < 70; i++) {
      const [x, v] = [X0 - 24 + (i % 14) * 21 + rng() * 14, 46 + Math.floor(i / 14) * 32 + rng() * 20];
      if (v > yOf(mAt(x)) - 14 || Math.abs(v - y) < 9) continue;
      falls.push(v < y ? snow(x, v, 5.5, '#ffffff', 1.7) : line(x + 2, v - 6, x - 1, v + 7, COL.blue, 2, { 'stroke-linecap': 'round' }));
    }
    const flood = runoffMm >= FLOOD_MM;
    const ice = LOOK.deep(COL.blue);
    redraw(g,
      svg('rect', { x: 0, y: 0, width: X1 + 12, height: Math.max(0, y), fill: '#7ea3dc', opacity: 0.42, 'clip-path': 'none' }),
      landform([...slope, [X1 + 12, GROUND]], GROUND + 1),
      strip(pack, '#ffffff'), strip(bare, '#9db4d6'), ...falls,
      level <= BASIN_TOP_M ? levelLine(0, X1 + 12, y, ice) : null,
      LOOK.ink(10, level <= BASIN_TOP_M ? y + (y < 70 ? 17 : -7) : 24, level <= BASIN_TOP_M ? `snow above ${height(level, units)}` : 'rain right to the top', { color: ice }),
      ...(level < 2300 ? [LOOK.cream(X1 - 4, GROUND - 10, 'old snow above ' + height(SNOWPACK_FROM_M, units), { anchor: 'end' })] : [LOOK.cream(X1 - 4, GROUND - 10, 'the old snow is melting', { anchor: 'end' })]),
      ...gauge(GX, GB, GT, deep(runoffMm), flood ? COL.red : COL.blue, 30),
      line(GX - 22, GB - deep(FLOOD_MM), GX + 22, GB - deep(FLOOD_MM), LOOK.deep(COL.red), 2, { 'stroke-dasharray': '4 3' }),
      LOOK.ink(390, 24, 'the river', { anchor: 'end' }), LOOK.ink(390, 41, `${runoffMm} mm a day`, { anchor: 'end', color: LOOK.deep(flood ? COL.red : COL.blue) }),
      flood ? LOOK.cream(GX, GB - deep(FLOOD_MM) + 17, 'flood', { anchor: 'middle' }) : LOOK.ink(GX, GB - deep(FLOOD_MM) - 6, 'flood', { anchor: 'middle', color: LOOK.deep(COL.red), edge: '#ffffff' }),
    );
    const melt = meltMm >= 1 ? `, and melts the old snow it falls on (darker), adding ${Math.round(meltMm)} mm more` : '';
    if (q.asking()) {
      f.readout.textContent = `A cold storm: 100 mm of water falls on the basin, as snow above ${height(800, units)} and rain below. The river carries off ${runoffMm} mm a day, well within its banks. A warm storm brings the same 100 mm, with the snow level at ${height(2000, units)}. What will the river do?`;
      return;
    }
    if (q.picked() >= 0 && level === 2000) q.mark();
    f.readout.textContent = `The same 100 mm of water falls. Below the snow level it is rain, on ${Math.round(rainShare * 100)}% of the basin, and runs straight off${melt}. Above, it is snow and stays put. The river carries off ${runoffMm} mm a day: ${flood ? 'it floods.' : 'high, but in its banks.'}`;
    if (t.goal === 'flood' && flood) t.done();
  };
  const levelS = slider('Snow level', 300, 3000, 100, level, (v) => height(v, units), (v) => { level = v; paint(); }, 'ice');
  const q = ask(t, f.controls, { goal: 'flood', options: SNOW_GUESSES, right: 2, button: 'Bring the warm storm', sliders: [levelS], go: () => { level = 2000; levelS.set(2000); paint(); } });
  q.begin();
  paint();
  return f.node;
});
