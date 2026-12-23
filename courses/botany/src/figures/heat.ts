// Lesson O4, Flowers that make heat: a lotus flower holding itself warm on a
// cooling night, and the starch it burns to do it.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { blend } from '../../../../models/diagram-art/src/tone';
import { words } from '../../../../models/diagram-art/src/type';
import { COL, figure, guessFirst, slider, toggles } from './kit';
import { LOOK } from './look';
import { bar, blade, shape, stem } from './plate';

const W = 400;

/** Heat lost per degree the flower is warmer than the air (W per °C). */
export const LOSS = 0.05;
/** The most heat the flower can make (W), and the temperature it aims for (°C). */
export const MAX = 1.1;
export const AIM = 32;
/** Energy in a gram of starch (J). */
const STARCH = 17000;

/** The flower's temperature and heat output at air temperature `air`, with the thermostat on or making a steady half-watt. */
export function flower(air: number, thermostat = true): { temp: number; watts: number } {
  if (!thermostat) return { temp: air + 0.5 / LOSS, watts: 0.5 };
  const need = Math.max(0, (AIM - air) * LOSS);
  const watts = Math.min(MAX, need);
  return { temp: air + watts / LOSS, watts };
}

/** Grams of starch burned in a 10-hour night at that output. */
export const starch = (watts: number) => (watts * 10 * 3600) / STARCH;

/** What the reader should work out: to hold one temperature the flower has to make up the whole gap to the air, so a colder night costs it more starch. */
export const lotusHeatFigure = figure(['cold'], (_ctx, t) => {
  const f = LOOK.frame(W, 292, 4, LOOK.dusk);
  const g = svg('g');
  f.svg.append(g);
  const { cream, pale, lit } = LOOK;
  let air = 20;
  let thermo = true;
  let sawCold = false;
  let sawWarm = false;
  const a = axes(LOOK, { x: 212, y: 38, w: 172, h: 146, dusk: true, across: { from: 0, to: 35, marks: [0, 10, 20, 30], name: 'air, °C' }, up: { from: 0, to: 45, marks: [0, 15, 30, 45], name: 'flower, °C' } });
  const xs = Array.from({ length: 36 }, (_, i) => i);
  const [hot, cool] = [lit(COL.heat), lit(COL.water)];
  const paint = () => {
    const shown = open();
    const s = flower(air, thermo);
    const k = Math.min(1, s.watts / MAX);
    const [cx, cy] = [92, 116];
    const petal = blend('#e9b9c4', '#ff9a6b', k);
    const edge = '#fbe6dc';
    redraw(g,
      svg('defs', {}, svg('radialGradient', { id: 'lotus-glow' }, svg('stop', { offset: 0, 'stop-color': COL.light, 'stop-opacity': (0.75 * k).toFixed(2) }), svg('stop', { offset: 0.5, 'stop-color': COL.heat, 'stop-opacity': (0.3 * k).toFixed(2) }), svg('stop', { offset: 1, 'stop-color': COL.heat, 'stop-opacity': 0 }))),
      svg('circle', { cx, cy: cy - 10, r: 90, fill: 'url(#lotus-glow)' }),
      ...stem([[cx, cy + 16], [cx + 3, cy + 46], [cx - 2, cy + 76]], 9, 9, COL.leaf, 0.8, 1.2).slice(0, 1),
      ...[-78, 78, -52, 52, -26, 26, 0].flatMap((d) => shape(blade(cx + d * 0.12, cy + 18, 88 - Math.abs(d) * 0.14, 33, -90 + d, 0.6, true), petal, 0.42, 1.5, edge)),
      // The flat-topped middle, where the heat is made.
      ...[-20, -13, 13, 20].map((d) => svg('path', { d: `M${cx + d * 0.7},${cy + 14} L${cx + d * 1.3},${cy - 12}`, stroke: '#ffe08a', 'stroke-width': 3.4, 'stroke-linecap': 'round' })),
      ...shape([[cx - 21, cy - 14], [cx - 21, cy - 14], [cx, cy - 17], [cx + 21, cy - 14], [cx + 21, cy - 14], [cx + 11, cy + 14], [cx, cy + 18], [cx - 11, cy + 14]], blend('#8fa53f', '#f0a53a', k), 0.95, 1.4, edge),
      ...[-12, -4, 4, 12].map((d) => svg('circle', { cx: cx + d, cy: cy - 13, r: 1.7, fill: LOOK.dusk[1] })),
      words(14, 32, `${s.temp.toFixed(0)} °C`, { as: 'title', edge: 'none', color: hot }), pale(14, 48, 'flower'),
      words(174, 32, `${air} °C`, { as: 'title', edge: 'none', color: cool, anchor: 'end' }), pale(174, 48, 'air', { anchor: 'end' }),
      ...a.ground,
      a.curve(xs.map((x) => [x, x] as const), cool, 1.6, '4 4'),
      pale(a.X(10), a.Y(10) + 17, 'the air itself', { color: cool }),
      ...(shown ? [
        a.curve(xs.map((x) => [x, flower(x, thermo).temp] as const), hot, 3),
        svg('path', { d: `M${a.X(air)},${a.Y(air)} V${a.Y(s.temp)}`, stroke: lit(COL.sugar), 'stroke-width': 5, opacity: 0.75 }),
        ...(s.temp - air > 9 ? [cream(a.X(air) + (air > 20 ? -7 : 7), a.Y((air + s.temp) / 2 + 2), `+${Math.round(s.temp - air)}°`, { anchor: air > 20 ? 'end' : 'start', color: lit(COL.sugar) })] : []),
        a.dot(air, s.temp, hot, 5),
      ] : [pale(a.X(17.5), a.Y(38), '?', { anchor: 'middle' })]),
      cream(14, 234, 'heat made'), ...bar(108, 224, 190, shown ? s.watts / MAX : 0, COL.heat, 12, LOOK.color.cream), cream(386, 234, shown ? `${s.watts.toFixed(2)} W` : '?', { anchor: 'end' }),
      pale(298, 218, 'the most it can', { anchor: 'end' }),
      cream(14, 260, 'starch burned'), ...bar(108, 250, 190, shown ? starch(s.watts) / starch(MAX) : 0, COL.sugar, 12, LOOK.color.cream), cream(386, 260, shown ? `${starch(s.watts).toFixed(1)} g` : '?', { anchor: 'end' }),
      pale(14, 281, thermo ? 'in a 10-hour night, thermostat on' : 'in a 10-hour night, the same heat whatever the air'),
    );
    if (!shown) return;
    if (thermo && air <= 12) sawCold = true;
    if (thermo && air >= 28) sawWarm = true;
    f.readout.textContent = !thermo
      ? 'Making the same heat all night, the flower simply stays 10 °C above the air: too hot on a warm night, too cold on a cold one. A real lotus doesn’t do this.'
      : s.watts >= MAX - 1e-9
        ? `At ${air} °C the flower is burning starch as fast as it can and still slips below ${AIM} °C.`
        : s.watts === 0
          ? 'On a hot day the air is warm enough on its own; the flower makes no extra heat.'
          : `To hold ${AIM} °C in ${air} °C air the flower burns more starch the colder it gets: a thermostat.`;
    if (sawCold && sawWarm) t.done();
  };
  const as = slider('Air temperature', 0, 35, 1, air, (v) => `${v} °C`, (v) => { air = v; paint(); }, 'heat');
  const sw = toggles(['Turn the thermostat off'], [false], (on) => { thermo = !on[0]; paint(); });
  f.controls.append(as.node, sw.node);
  const open = guessFirst(t, f, {
    ask: 'A sacred lotus flower keeps itself warm at night. As the night grows colder, what does it do?',
    options: ['Burns more and stays warm', 'Burns the same and cools', 'Stops heating to save starch'],
    answer: 0,
    reveal: 'done',
    sliders: [as],
    buttons: sw.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});
