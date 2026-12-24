// Lesson 10, Why Olympia's tide is nearly twice Port Townsend's: the tide as
// a long wave in a closed channel that reflects and resonates (guess first,
// with a Play button for the wave), and sea level rising under the king tides.
//
// The channel is the textbook model: a channel of even depth, open to the sea
// at one end and closed at the other, driven at the mouth by a tide of one
// period (M2, 12.42 h). The water's height is the standing wave
// η(x) = A cos k(L − x) / cos kL, with a little friction (k slightly complex)
// so the range at resonance is large but finite.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, button, figure, guessFirst, pick, player, slider, type FigureFactory } from './kit';
import { CONSTITUENTS, turns, tideAt, type Amps } from './inequality';
import { INK, LOOK, NIGHT, tints, type Pt } from './look';
import { box, DASH, key, rule, run } from './pieces';

const W = 400;
const G = 9.81;
/** The Moon's twice-daily tide, seconds. */
export const M2_SECONDS = 12.4206 * 3600;
/** Port Townsend's great diurnal range, metres (about 8.5 ft). */
export const MOUTH_RANGE = 2.6;
/** The model's Puget Sound: about 150 km from Admiralty Inlet to Olympia, about 60 m deep on average. */
export const SOUND = { km: 150, depth: 60 };

/** A long wave's speed in water `h` metres deep, m/s. */
export const waveSpeed = (h: number) => Math.sqrt(G * h);

/** The tide's wavelength in water `h` deep, km. */
export const wavelength = (h: number, period = M2_SECONDS) => (waveSpeed(h) * period) / 1000;

// Complex numbers, just enough for cos of a complex angle.
type C = [number, number];
const ccos = ([a, b]: C): C => [Math.cos(a) * Math.cosh(b), -Math.sin(a) * Math.sinh(b)];
const cdiv = ([a, b]: C, [c, d]: C): C => {
  const n = c * c + d * d;
  return [(a * c + b * d) / n, (b * c - a * d) / n];
};

/**
 * Friction in the model: the fraction by which the wave weakens per radian it
 * travels. At 0.1 the tallest tide a 2.6 m mouth can raise is about 16 m, the
 * size of the largest on Earth, in the Bay of Fundy.
 */
export const FRICTION = 0.1;

/** The standing wave at `x` km from the mouth of a channel `L` km long and `h` m deep, as a complex amplitude per metre at the mouth. */
function shape(x: number, L: number, h: number): C {
  const k = (2 * Math.PI) / wavelength(h);
  const at = (d: number): C => [k * d, -FRICTION * k * d];
  return cdiv(ccos(at(L - x)), ccos(at(L)));
}

/** How many times the mouth's range the tide has at the closed end. */
export const headGain = (L: number, h: number) => Math.hypot(...shape(L, L, h));

/** The range at `x` km along, as a multiple of the mouth's. */
export const gainAt = (x: number, L: number, h: number) => Math.hypot(...shape(x, L, h));

/** The water's height (m) at `x` km along, `hours` into the tide, for a mouth range of `range` metres. */
export function heightAt(x: number, L: number, h: number, hours: number, range = MOUTH_RANGE): number {
  const [re, im] = shape(x, L, h);
  const w = (2 * Math.PI * hours * 3600) / M2_SECONDS;
  return (range / 2) * (re * Math.cos(w) - im * Math.sin(w));
}

/** The channel length (km) at which the closed end's range peaks: a quarter of a wavelength. */
export const resonantKm = (h: number) => wavelength(h) / 4;

/** Hours for the tide wave to travel `km` in water `h` m deep. */
export const travelHours = (km: number, h: number) => (km * 1000) / waveSpeed(h) / 3600;

/** How many centimetres a low of `hPa` lifts the sea above an average day's (1013 hPa): about one per hectopascal. */
export const inverseBarometer = (hPa: number) => (1013.25 - hPa) / (1025 * G) * 100 * 100;

const ft = (m: number) => m * 3.28084;

// ---- The channel (live, guess first) ---------------------------------------------------------
// What it is for: find that the range at the closed end peaks when the channel
// is a quarter of the tide's wavelength long. The chart under the channel is on
// the same scale of kilometers, so the closed end stands over its own reading,
// and it is drawn only as far as the reader has tried.

export const channelFigure = figure(['peak'], (ctx, t) => {
  const f = LOOK.frame(W, 288, 4, LOOK.dusk);
  const g = svg('g');
  f.svg.append(g);
  const { cream, pale } = LOOK;
  let L = 50;
  let depth = SOUND.depth;
  let hours = 0;
  let reached = false;
  let tried = [L, L];
  const [x0, w, sea] = [44, 326, 72];
  const chart = axes(LOOK, { dusk: true, x: x0, y: 190, w, h: 62, across: { from: 0, to: 400, marks: [0, 100, 200, 300, [400, '400 km']] }, up: { from: 0, to: 7, marks: [[1, '1×'], [3, '3×'], [5, '5×']] } });
  const X = chart.X;
  const paint = () => {
    const end = X(L);
    const floor = sea + 38 + depth * 0.2;
    const gain = headGain(L, depth);
    // Heights at one scale while they fit, then drawn smaller; both ranges are named in meters.
    const k = Math.min(14, 32 / ((Math.max(1, gain) * MOUTH_RANGE) / 2));
    const [surf, up, down]: Pt[][] = [[], [], []];
    for (let i = 0; i <= 80; i++) {
      const km = (L * i) / 80;
      const a = ((gainAt(km, L, depth) * MOUTH_RANGE) / 2) * k;
      surf.push([X(km), sea - heightAt(km, L, depth, hours) * k]);
      up.push([X(km), sea - a]);
      down.push([X(km), sea + a]);
    }
    const quarter = wavelength(depth) / 4;
    const span = (x: number, half: number) => run([[x - 4, sea - half], [x + 4, sea - half], [x, sea - half], [x, sea + half], [x - 4, sea + half], [x + 4, sea + half]], NIGHT.flow, 1.6);
    const endHalf = ((gain * MOUTH_RANGE) / 2) * k;
    const right = end > 290;
    const traced: Pt[] = [];
    for (let km = tried[0]; km <= tried[1]; km += 1) traced.push([km, headGain(km, depth)]);
    redraw(g,
      // The sea outside, then the channel to its closed end.
      box(0, surf[0][1], x0, floor - surf[0][1], NIGHT.salt, { opacity: 0.34 }),
      tints(surf, floor, [sea + 32, sea + 48, sea + 64], NIGHT.salt),
      run(up, INK.pale, 1.2, DASH), run(down, INK.pale, 1.2, DASH),
      rule(0, floor, end, floor, INK.cream, 1.3),
      box(end, 28, 9, floor - 28, '#8fa79f'), run([[end, 28], [end + 9, 28], [end + 9, floor], [end, floor]], INK.cream, 1.2),
      cream(4, 22, 'sea'),
      cream(right ? end + 9 : end, 21, 'closed end', { anchor: right ? 'end' : 'start' }),
      span(x0 - 12, (MOUTH_RANGE / 2) * k), span(end + 18, endHalf),
      cream(4, sea - (MOUTH_RANGE / 2) * k - 8, `${MOUTH_RANGE} m`, { color: NIGHT.flow }),
      ...(open() ? [cream(right ? end - 6 : end + 27, right ? 44 : sea + 5, `${(gain * MOUTH_RANGE).toFixed(1)} m`, { anchor: right ? 'end' : 'start', color: NIGHT.flow, edge: '#0c3a49' })] : []),
      pale(396, floor + 17, 'dashed: highest and lowest water; heights exaggerated', { anchor: 'end' }),
      cream(12, 179, "Range at the closed end, against the mouth's"),
      ...chart.ground,
      ...(open() ? [
        ...(quarter <= 400 ? [rule(X(quarter), 190, X(quarter), 252, NIGHT.moon, 1.3, DASH), cream(X(quarter) + (quarter > 300 ? -5 : 5), 203, '¼ wavelength', { anchor: quarter > 300 ? 'end' : 'start', color: NIGHT.moon })] : []),
        ...(traced.length > 1 ? [chart.curve(traced, NIGHT.flow)] : []),
        rule(end, floor + 2, end, chart.Y(gain), INK.cream, 0.8, { 'stroke-dasharray': '2 3', opacity: 0.6 }),
        chart.dot(L, gain, NIGHT.flow, 5),
      ] : [pale(X(200), 232, 'drawn as you try each length', { anchor: 'middle' })]),
    );
    if (!open()) return;
    if (gain > 4) reached = true;
    const c = waveSpeed(depth);
    const lam = wavelength(depth);
    f.readout.textContent = `Wave speed √(g h): ${Math.round(c)} m/s (${Math.round(c * 3.6)} km/h). Wavelength ${Math.round(lam).toLocaleString('en-US')} km; the channel is ${(L / lam).toFixed(2)} of it. Range at the closed end: ${gain.toFixed(1)} × the mouth's, ${(gain * MOUTH_RANGE).toFixed(1)} m (${Math.round(ft(gain * MOUTH_RANGE))} ft).`;
    if (reached && t.goal === 'peak') t.done();
  };
  const len = slider('Length', 20, 400, 5, L, (v) => `${v} km`, (v) => { L = v; tried = [Math.min(tried[0], v), Math.max(tried[1], v)]; paint(); }, 'flow');
  const deep = slider('Depth', 10, 200, 5, depth, (v) => `${v} m`, (v) => { depth = v; paint(); }, 'salt');
  const clock = slider('Hours', 0, 24.84, 0.05, hours, (v) => `${v.toFixed(1)} h`, (v) => { hours = v; paint(); }, 'moon');
  const play = player(clock, ctx, { seconds: 10 });
  const sound = button('Puget Sound', () => {
    len.set(SOUND.km);
    deep.set(SOUND.depth);
  });
  f.controls.append(len.node, deep.node, play.node, clock.node, sound);
  const open = guessFirst(t, f, {
    ask: 'The channel is 50 km long. Make it longer, bit by bit. What happens to the range at the closed end?',
    options: ['It shrinks: the wave wears out', 'It grows steadily with length', 'It peaks at one length, then falls'],
    answer: 2,
    reveal: 'done',
    sliders: [len, deep, clock],
    buttons: [sound, play.node],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Sea level under the king tides (live) ---------------------------------------------------

/** The gauge's year of reference: heights in the figure are above today's chart zero. */
export const NOW = 2025;
/** Seattle's trend since 1899, metres a year (about 2 mm). */
export const TREND = 0.002;
/** Seattle's record high water, 27 December 2022, metres above mean lower low water (15.12 ft at the gauge, NOAA 9447130). */
export const RECORD = 15.12 / 3.28084;

const SEATTLE_ALL: Amps = Object.fromEntries(CONSTITUENTS.map((c) => [c.name, c.seattle]));

/**
 * The model's datums for a year of Seattle tides: mean sea level, mean higher
 * high water and the year's highest predicted high (the king tides), as
 * metres above mean lower low water.
 */
export function datums(amps: Amps = SEATTLE_ALL): { msl: number; mhhw: number; king: number } {
  const { lows, highs } = turns(amps, 0, 365 * 24, 0.1);
  const pairs = (xs: [number, number][], f: (a: number, b: number) => number) => {
    let s = 0;
    let n = 0;
    for (let i = 0; i + 1 < xs.length; i += 2, n++) s += f(xs[i][1], xs[i + 1][1]);
    return s / n;
  };
  const mllw = pairs(lows, Math.min);
  const mhhw = pairs(highs, Math.max);
  const king = Math.max(...highs.map((h) => h[1]));
  return { msl: -mllw, mhhw: mhhw - mllw, king: king - mllw };
}

/** Sea level in `year` above today's, metres, at `rate` metres a year from NOW (and the trend before it). */
export const riseBy = (year: number, rate: number) => (year <= NOW ? (year - NOW) * TREND : (year - NOW) * rate);

/** The first year in which an ordinary day's higher high water reaches today's king tides, at `rate` m a year. */
export function yearOrdinaryReachesKing(rate: number, d = datums()): number {
  return NOW + (d.king - d.mhhw) / rate;
}

// What it is for: work out how soon an ordinary high tide reaches today's king
// tides, and how much that depends on the pace of the sea's rise.
export const riseFigure = figure(['reach'], (ctx, t) => {
  const f = LOOK.frame(W, 325, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  const [sea, king, bad, model] = [COL.salt, COL.warm, COL.bad, COL.model].map(deep);
  const d = datums();
  const rates = [0.002, 0.005, 0.01];
  let rate = rates[0];
  let year = NOW;
  let reached = false;
  const top = axes(LOOK, { x: 48, y: 32, w: 326, h: 76, across: { from: 1900, to: 2150, marks: [1900, 1950, 2000, 2050, 2100, 2150].map((y) => [y, `${y}`] as const) }, up: { from: -0.3, to: 1.3, marks: [[0, '0 m'], [0.5, '0.5'], [1, '1 m']] } });
  const bottom = axes(LOOK, { x: 48, y: 160, w: 326, h: 122, across: { from: 0, to: 3, marks: [0, 1, 2, [3, '3 days']] }, up: { from: 0, to: 16.4, marks: [[0, '0 ft'], [4, '4'], [8, '8'], [12, '12'], [16, '16 ft']] } });
  const from = 74 * 24; // three ordinary days of the model, mid March
  const gap = d.king - d.mhhw;
  const paint = () => {
    const lift = riseBy(year, rate);
    const days: Pt[] = [];
    for (let h = 0; h <= 72; h += 0.5) days.push([h / 24, ft(tideAt(from + h, SEATTLE_ALL) + d.msl + lift)]);
    const mhhw = d.mhhw + lift;
    const over = days.map(([x, y]) => [x, Math.max(ft(d.king), y)] as Pt);
    const meets = yearOrdinaryReachesKing(rate, d);
    redraw(g,
      ink(12, 20, 'Sea level against today'),
      ...top.ground,
      top.curve([[1900, gap], [2150, gap]], king, 1.3, '5 3'),
      ink(top.X(1905), top.Y(gap) - 6, `today's king tides, ${Math.round(gap * 100)} cm up`, { color: king }),
      top.curve([[1900, riseBy(1900, rate)], [NOW, 0]], model),
      top.curve([[NOW, 0], [2150, riseBy(2150, rate)]], model, 2.4, '6 4'),
      ...(meets < 2150 ? [svg('circle', { cx: top.X(meets), cy: top.Y(gap), r: 5, fill: 'none', stroke: king, 'stroke-width': 1.6 })] : []),
      top.dot(year, lift, INK.ink, 5),
      soft(top.X(2146), top.Y(-0.22), "solid: the gauge's trend", { anchor: 'end' }),
      ink(12, 148, "Three ordinary days, feet above today's chart zero"),
      ...bottom.ground,
      bottom.between(over, days.map(([x]) => [x, ft(d.king)] as Pt), bad, 0.45),
      bottom.curve([[0, ft(RECORD)], [3, ft(RECORD)]], bad, 1.3, '5 3'),
      bottom.curve([[0, ft(d.king)], [3, ft(d.king)]], king, 1.3, '5 3'),
      bottom.curve([[0, ft(mhhw)], [3, ft(mhhw)]], sea, 1.3, '1.5 3'),
      bottom.curve(days, sea, 2.2),
      ...key(12, 318, 'average higher high', sea, { dash: true }), ...key(161, 318, "today's king tides", king, { dash: true }), ...key(294, 318, 'record, 2022', bad, { dash: true }),
    );
    if (mhhw >= d.king - 0.005) reached = true;
    const when = yearOrdinaryReachesKing(rate, d);
    const rise = lift >= 0 ? `${Math.round(lift * 100)} cm (${Math.round(ft(lift) * 12)} in) above today` : `${Math.round(-lift * 100)} cm (${Math.round(-ft(lift) * 12)} in) below today`;
    const against = Math.round((d.king - mhhw) * 100);
    f.readout.textContent = `${year}: the sea ${year === NOW ? 'as it is today' : rise}. Ordinary higher high water (dotted) ${ft(mhhw).toFixed(1)} ft, ${against > 0 ? `${against} cm below` : against < 0 ? `${-against} cm above` : 'level with'} today's king tides (${ft(d.king).toFixed(1)} ft). At this pace the two meet around ${Math.round(when / 10) * 10}.`;
    if (reached && t.goal === 'reach') t.done();
  };
  const years = slider('Year', 1900, 2150, 1, year, (v) => `${v}`, (v) => { year = v; paint(); }, 'ink');
  const play = player(years, ctx, { seconds: 12 });
  const pace = pick(['2 mm a year', '5 mm', '10 mm'], 0, (i) => { rate = rates[i]; paint(); });
  f.controls.append(pace.node, play.node, years.node);
  paint();
  return f.node;
});

export const figures: Record<string, FigureFactory> = {
  'olympia-channel': channelFigure,
  'olympia-rise': riseFigure,
};
