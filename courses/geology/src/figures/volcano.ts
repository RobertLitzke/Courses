// Lesson 19, Why some volcanoes explode: magma rising up a conduit, where
// the water dissolved in it comes out as bubbles as the pressure falls, and
// how sticky the melt is decides whether the gas leaves quietly or tears the
// foam into ash; and an eruption column that either rises as a plume or, too
// heavy for its speed, falls back and pours down the mountain as a
// pyroclastic flow.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { CREAM, words } from '../../../../models/diagram-art/src/type';
import { blend } from '../../../../models/diagram-art/src/tone';
import { BOT, CX, H as SCENE_H, paintConduit, PER_KM, TOP, W as SCENE_W } from './conduit-art';
import { bed, LOOK } from './look';
import { said } from './pieces';
import { COL, figure, frame, guessFirst, player, slider } from './kit';

const W = 400;

// ---- The conduit -----------------------------------------------------------------------------

/** Pressure in the crust, MPa, at `km` depth (rock about 2,500 kg/m³). */
const pressureAt = (km: number) => Math.max(0.1, 24.5 * km);
/** How much water (weight %) melt can hold dissolved at `mpa`. */
export const solubility = (mpa: number) => 0.41 * Math.sqrt(mpa);
/** log10 of the melt's viscosity, Pa s, from its silica (weight %): about 10² for basalt, 10⁸ for rhyolite. */
export const logViscosity = (silica: number) => 2 + (silica - 50) * 0.24;
/** Below this viscosity bubbles can rise through the melt and leave it. */
const ESCAPE = 4;
/** A foam this full of gas breaks into shreds and ash. */
export const FRAGMENTS = 0.75;

/** Share of the volume that is gas, at `km` depth, for magma holding `water` weight % (none escaping). */
export function gasShare(water: number, km: number): number {
  const p = pressureAt(km);
  const x = Math.max(0, water - solubility(p)) / 100;
  if (x <= 0) return 0;
  const gas = x / (p * 1.81); // steam at about 1,000 °C
  const melt = (1 - x) / 2400;
  return gas / (gas + melt);
}

export type Outcome = 'fountain' | 'dome' | 'explosion';

/** What reaches the surface, and the depth (km) where the foam breaks apart, if it does. */
export function erupt(silica: number, water: number): { outcome: Outcome; breaks?: number } {
  if (logViscosity(silica) < ESCAPE) return { outcome: 'fountain' };
  for (let km = 8; km >= 0; km -= 0.01) {
    if (gasShare(water, km) >= FRAGMENTS) return km > 0.2 ? { outcome: 'explosion', breaks: km } : { outcome: 'dome' };
  }
  return { outcome: 'dome' };
}

// What it is for: working out that magma explodes only when it is both sticky
// and full of water. A playground, with no guess.
export const conduitFigure = figure(['both'], (ctx, t) => {
  let silica = 75;
  let water = 6;
  let rise = 0; // 0: at 8 km, 100: at the surface
  let run = 0;
  const seen = { quiet: false, explosive: false };
  const now = () => {
    const sticky = logViscosity(silica) >= ESCAPE;
    // In runny melt the bubbles leave, so the share never climbs far.
    const share = (km: number) => (sticky ? gasShare(water, km) : Math.min(0.25, gasShare(water, km)));
    return { depth: 8 * (1 - rise / 100), ...erupt(silica, water), sticky, share, run };
  };
  const art: Stage = stage(SCENE_W, SCENE_H, (c) => paintConduit(c, art, now()), 0.5);
  const f = frame({ drawing: art.node, lines: 5 });
  art.svg.setAttribute('aria-label', 'A cross-section of a volcano with a conduit running down 8 km to the magma below. A batch of magma rises; bubbles appear in it and grow as it nears the surface. Beside it, a graph of how much of the magma is gas at each depth, with a line at 75% where the foam breaks apart.');
  const g = svg('g');
  art.svg.append(g);
  const HOT = '#ffb27c';
  const paint = () => {
    const { depth, sticky, share: at, ...res } = now();
    const [gx, gw] = [284, 104];
    const [X, Y] = [(s: number) => gx + s * gw, (km: number) => TOP + km * PER_KM];
    const honey = 10 ** Math.round(logViscosity(silica) - 1);
    const times = honey >= 1e6 ? `${honey / 1e6} million` : honey >= 1e3 ? `${(honey).toLocaleString('en-US')}` : `${honey}`;
    const melt = logViscosity(silica) < 3 ? 'runny' : logViscosity(silica) < ESCAPE ? 'thick' : logViscosity(silica) < 7 ? 'sticky' : 'very stiff';
    const curve: string[] = [];
    for (let km = 8; km >= depth - 1e-9; km -= 0.05) curve.push(`${X(at(km)).toFixed(1)},${Y(km).toFixed(1)}`);
    const here = at(depth);
    // Some melt is always left between the bubbles, so it never reads 100.
    const percent = (v: number) => Math.min(99, Math.round(v * 100));
    redraw(g,
      words(14, 36, `${percent(here)}%`, { as: 'figure', color: here >= FRAGMENTS ? '#ffc2a0' : undefined }), words(15, 55, 'of the magma is gas'),
      ...[2, 4, 6].map((km) => words(CX - 18, Y(km) + 4, `${km} km`, { anchor: 'end', as: 'note' })),
      ...[0, 2, 4, 6, 8].map((km) => line(CX - 15, Y(km), CX - 10, Y(km), CREAM, 1.2)),
      words(CX, BOT + 16, 'magma, 8 km down', { anchor: 'middle' }),
      words(14, SCENE_H - 7, `${melt} melt, about ${times} times as thick as honey`),
      line(gx, TOP, gx, BOT, CREAM, 1.2), line(gx, BOT, gx + gw, BOT, CREAM, 1.2),
      line(X(FRAGMENTS), TOP, X(FRAGMENTS), BOT, HOT, 1.4, { 'stroke-dasharray': '5 4' }),
      words(388, TOP - 8, 'foam breaks: 75%', { anchor: 'end', color: HOT }),
      words(gx, BOT + 16, '0', { as: 'note' }), words(388, BOT + 16, '100% gas', { anchor: 'end', as: 'note' }),
      curve.length > 1 ? svg('polyline', { points: curve.join(' '), fill: 'none', stroke: '#ffd9a0', 'stroke-width': 2.4, 'stroke-linejoin': 'round' }) : null,
      svg('circle', { cx: X(here), cy: Y(depth), r: 4.5, fill: '#ffd9a0', stroke: '#1b1523', 'stroke-width': 1.5 }),
    );
    art.paint();
    const share = gasShare(water, depth);
    if (rise === 0 && !seen.quiet && !seen.explosive && silica === 75 && water === 6) {
      f.readout.textContent = 'This is magma like Pinatubo’s in 1991: very stiff, with 6% water dissolved in it under pressure. Play it to the surface and watch what the water does.';
      return;
    }
    if (rise < 100) {
      f.readout.textContent = share < 0.005
        ? `${depth.toFixed(1)} km down, the pressure is high enough to keep all ${water}% of the water dissolved in the melt, the way the gas stays dissolved in an unopened bottle of soda.`
        : sticky
          ? `${depth.toFixed(1)} km down, water is coming out of the melt as bubbles, and in such sticky melt they cannot rise out of it: they stay where they are and grow as the pressure drops. ${percent(share)}% of the magma is now gas.${res.breaks !== undefined && depth < res.breaks ? ' The foam has broken apart into shreds of melt and gas, rushing upward faster and faster.' : ''}`
          : `${depth.toFixed(1)} km down, bubbles are forming, and in this runny melt they rise through it and gather, so the gas can find its way out ahead of the magma.`;
      return;
    }
    f.readout.textContent = res.outcome === 'fountain'
      ? 'At the surface the gas escapes freely: fountains of glowing lava and lava flows, as on Kilauea in Hawaii. Dangerous close by, but you can walk away from it.'
      : res.outcome === 'dome'
        ? 'Sticky but nearly dry: the little gas there is seeps away, and the stiff lava squeezes out to pile into a dome over the vent, as at Mont Pelée in 1902. A dome can still collapse.'
        : `Explosion. The foam broke apart ${(Math.round(res.breaks! * 100) * 10).toLocaleString('en-US')} m down, and gas expanding about a thousand times over blasted the shreds out as ash, as at Pinatubo in 1991.`;
    if (res.outcome === 'explosion') seen.explosive = true;
    else seen.quiet = true;
    if (seen.quiet && seen.explosive && t.goal === 'both') t.done();
  };
  const motion = stir(art.node, ctx, (dt) => { run += dt; art.flow(); }, 3);
  const ss = slider('Silica', 48, 77, 1, silica, (v) => `${v}%`, (v) => { silica = v; motion.wake(); paint(); }, 'crystal');
  const ws = slider('Water dissolved', 0.5, 7, 0.5, water, (v) => `${v}%`, (v) => { water = v; motion.wake(); paint(); }, 'water');
  const rs = slider('Magma rises', 0, 100, 1, 0, (v) => (v >= 100 ? 'at the surface' : `${(8 * (1 - v / 100)).toFixed(1)} km down`), (v) => { rise = v; motion.wake(); paint(); }, 'heat');
  f.controls.append(ss.node, ws.node, player(rs, ctx, { seconds: 10 }).node, rs.node);
  paint();
  return f.node;
});

// ---- Plume or flow -----------------------------------------------------------------------------

/** Speed of the gas and ash leaving the vent, m/s, for magma with `water` weight %. */
export const ventSpeed = (water: number) => 180 * Math.sqrt(water);
/** Speed a jet from a vent `radius` metres across needs to draw in enough air to rise, m/s. */
export const speedNeeded = (radius: number) => 150 * Math.sqrt(radius / 40);
export const collapses = (water: number, radius: number) => ventSpeed(water) < speedNeeded(radius);

/** Puffs of ash, the same ones in every state: where along the cloud, how far off its middle, how big and how pale. */
const PUFFS = (() => {
  const rng = makeRng(19);
  return Array.from({ length: 130 }, () => ({ u: rng(), v: rng() * 2 - 1, r: rng(), tone: rng() }));
})();

// What it is for: working out that the column stands only while the gas leaves
// faster than its width demands. So the two speeds stand on one scale below it.
export const columnFigure = figure(['collapsed'], (_ctx, t) => {
  const H = 306;
  const f = LOOK.frame(W, H, 5, LOOK.dusk);
  f.svg.setAttribute('aria-label', 'A volcano at dusk with an eruption jet rising from its summit. Either the jet mixes in air and climbs as a tall plume that spreads into an umbrella, or it falls back and pours down the slopes toward a town at the foot. Below, a scale compares the speed at which gas and ash leave with the speed the vent needs.');
  const g = svg('g');
  f.svg.append(g);
  let water = 5;
  let radius = 60;
  let isOpen: () => boolean = () => false;
  const [HOT, COOL] = [LOOK.lit(COL.heat), LOOK.lit(COL.water)];
  const paint = () => {
    const falls = collapses(water, radius);
    const [vx, vy, FOOT] = [186, 142, 230];
    const jw = 4 + radius / 24;
    const slope = (x: number) => { const u = Math.min(1, Math.abs(x - vx) / 190); return vy + (212 - vy) * (1 - (1 - u) ** 1.9); };
    const edge: [number, number][] = Array.from({ length: 101 }, (_, i) => [i * 4, slope(i * 4)]);
    const puff = (x: number, y: number, r: number, tone: number, warm = 0) => svg('g', {},
      svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: r.toFixed(1), fill: blend(tone > 0.5 ? '#8f8482' : '#756b70', '#ff9c58', warm) }),
      svg('circle', { cx: (x - r * 0.22).toFixed(1), cy: (y - r * 0.28).toFixed(1), r: (r * 0.62).toFixed(1), fill: '#f4e3d0', opacity: 0.2 }));
    const cloud: SVGElement[] = [];
    // The jet, then the umbrella; or a short jet, its fall, and the flows down both sides.
    const top = falls ? 84 : 40;
    PUFFS.forEach((q, i) => {
      if (i < 46) {
        const y = vy - q.u * (vy - top);
        const wide = jw + q.u * (falls ? 20 : 17);
        cloud.push(puff(vx + q.v * wide, y, 5 + jw * 0.35 + q.u * 7, q.tone, 0.75 * (1 - q.u) ** 2));
      } else if (!falls) cloud.push(puff(vx + 12 + q.v * 128 * Math.sqrt(q.u), 38 + (q.r - 0.5) * 16 * (1 - Math.abs(q.v) * 0.5), 9 + q.r * 7, q.tone));
      else if (i < 74) {
        const side = i % 2 ? 1 : -1;
        cloud.push(puff(vx + side * (jw + 12 + q.u * 26), top + 4 + q.u * q.u * 52, 7 + q.r * 5, q.tone));
      } else {
        const side = i % 2 ? 1 : -1;
        const far = 26 + q.u * (side > 0 ? 146 : 150);
        const x = vx + side * far;
        cloud.push(puff(x, slope(x) - 3 - q.r * (9 + 6 * q.u), 6 + q.r * 6, q.tone, 0.35 * (1 - q.u)));
      }
    });
    const hut = (x: number, h: number) => svg('path', { d: `M${x},${slope(x) + 2}v${-h}l5,-5 5,5v${h}Z`, fill: '#f3dcb4' });
    const X = (v: number) => 18 + (v / 620) * 364;
    const axis = 280;
    const [v, need] = [ventSpeed(water), speedNeeded(radius)];
    const mark = (at: number, color: string, y: number, says: string, up: boolean) => [
      svg('path', { d: up ? `M${X(at)},${axis - 1}l-7,-12h14Z` : `M${X(at)},${axis + 1}l-7,12h14Z`, fill: color }),
      LOOK.cream(Math.max(18, Math.min(382, X(at) + (X(at) > 210 ? -12 : 12))), y, says, { color, anchor: X(at) > 210 ? 'end' : 'start' }),
    ];
    redraw(g,
      svg('polygon', { points: said([...edge, [W, FOOT], [0, FOOT]]), fill: '#5b4a4c' }),
      bed(edge, edge.map(([x, y]) => [x, Math.min(FOOT, y + 22)] as [number, number]), '#7d6a66', 5, 0.8),
      svg('polygon', { points: said([[vx - jw, vy - 1], [vx + jw, vy - 1], [vx + 7, FOOT], [vx - 7, FOOT]]), fill: COL.heat }),
      svg('path', { d: `M${vx - jw},${vy}h${2 * jw}`, stroke: '#ffd28a', 'stroke-width': 3 }),
      hut(352, 8), hut(366, 11), hut(379, 7),
      ...cloud,
      LOOK.cream(388, 182, 'town', { anchor: 'end' }),
      falls ? LOOK.cream(12, 26, 'The column falls back', { as: 'title' }) : LOOK.cream(12, 88, 'A plume', { as: 'title' }),
      falls ? LOOK.cream(12, 46, 'pyroclastic flows run down both sides') : LOOK.pale(12, 106, '20 to 40 km high'),
      svg('rect', { y: FOOT, width: W, height: H - FOOT, fill: '#241a26', opacity: 0.72 }),
      line(X(0), axis, X(620), axis, LOOK.color.cream, 1.3),
      ...[0, 200, 400, 600].flatMap((n) => [line(X(n), axis - 3, X(n), axis + 3, LOOK.color.cream, 1.3)]),
      ...(isOpen() ? [
        svg('rect', { x: X(Math.min(v, need)), y: axis - 3, width: Math.abs(X(v) - X(need)), height: 6, fill: falls ? HOT : COOL, opacity: 0.6 }),
        ...mark(v, COOL, axis - 7, `leaves at ${Math.round(v)} m/s`, true), ...mark(need, HOT, axis + 14, `needs ${Math.round(need)} m/s`, false),
      ] : []),
      LOOK.cream(12, FOOT + 18, 'Speed at the vent', { as: 'title' }), LOOK.pale(388, FOOT + 18, '0 to 600 m/s', { anchor: 'end' }),
    );
    if (!isOpen()) return;
    f.readout.textContent = falls
      ? `Gas and ash leave the vent at about ${Math.round(v)} m/s, but a jet this wide needs ${Math.round(need)} m/s to draw in enough air before it slows. It runs out of speed while still heavier than air, falls back, and pours down the slopes as a pyroclastic flow, faster than anyone can run.`
      : `Gas and ash leave at about ${Math.round(v)} m/s, more than the ${Math.round(need)} m/s that a vent with a radius of ${radius} m needs. The jet draws in air, the air heats and expands, and the whole mixture turns lighter than the air around it and climbs as a plume.`;
    if (falls && t.goal === 'collapsed') t.done();
  };
  const ws = slider('Water in the magma', 1, 7, 0.5, water, (v) => `${v}%`, (v) => { water = v; paint(); }, 'water');
  const rs = slider('Vent radius', 20, 600, 10, radius, (v) => `${v} m`, (v) => { radius = v; paint(); }, 'heat');
  isOpen = guessFirst(t, f, {
    ask: 'An explosive eruption is throwing ash high above the volcano. Now the vent widens as its walls are blasted away, so far more ash pours out each second, while the gas in the magma stays the same. What happens to the column? Guess first.',
    options: ['It rises even higher', 'It falls back and pours down the mountain', 'Nothing changes'],
    answer: 1, reveal: 'done',
    sliders: [ws, rs],
    after: () => paint(),
  });
  f.controls.append(ws.node, rs.node);
  paint();
  return f.node;
});
