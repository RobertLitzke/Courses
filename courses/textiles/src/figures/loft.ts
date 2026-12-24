// Branch M3: what keeps you warm is a layer of still air. Heat flows from
// skin at about 34 °C through a layer of insulation and the thin film of
// still air outside it to the cold air beyond. A fibrous insulation conducts
// heat about as well as still air does once radiation is counted, an
// effective conductivity of about 0.04 W per metre per kelvin (the rule of
// thumb that a centimetre of loft gives about 1.6 clo). The outer air film
// adds about 0.12 m²K/W. Sitting still, a person makes about 58 W per square
// metre of skin (1 met). Skin temperature is held at 34 °C, a simplification.
// What it is for: feeling how little still air it takes to keep warm, and that
// the layer has to match the cold, neither thinner nor much thicker. The reader
// thickens the layer until the person beside it stops shivering. The layer is
// drawn on a ruler, shading from skin warm to outside cold, and the two flows
// of heat are bars on one scale below it.
// Goal 'warm': a seated person kept comfortable at -10 °C or colder.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { blend } from '../../../../models/diagram-art/src/tone';
import { rnd } from './cloth-art';
import { COL, figure, slider } from './kit';
import { LOOK, strand } from './look';

export const SKIN = 34;
export const K = 0.04;
export const FILM = 0.12;
export const MET = 58;

/** Heat lost in W/m² through a layer `mm` thick into air at `out` °C. */
export const heatLoss = (mm: number, out: number) => (SKIN - out) / (FILM + mm / 1000 / K);

/** How the seated person feels: a body can hold back a little heat by itself, so too much insulation shows only once the loss falls well below what it makes. */
export const feels = (mm: number, out: number): 'cold' | 'right' | 'hot' => {
  const q = heatLoss(mm, out);
  return q > MET ? 'cold' : q < MET * 0.7 ? 'hot' : 'right';
};

/** A layer's thickness beside things the reader knows. */
const like = (mm: number) => (mm < 1 ? 'bare skin' : mm <= 3 ? 'a shirt' : mm <= 8 ? 'a sweater' : mm <= 14 ? 'a thick fleece' : mm <= 22 ? 'a finger’s width' : mm <= 34 ? 'two fingers’ width' : mm <= 46 ? 'a thick duvet' : 'an arctic sleeping bag');

const [W, H] = [400, 322];
const deg = (v: number) => `${v < 0 ? '−' : ''}${Math.abs(v)} °C`;
/** The skin's face, units to a millimeter of layer, and the drawing's top and foot. */
const [X0, PX, TOP, FOOT] = [44, 4.4, 60, 176];
/** Units to a watt a square meter, on the bars: the most there can be, bare skin at -30 °C, just fits. */
const WATT = 0.51;
/** Where the bars start, right of the seated person. */
const BAR = 108;
const [WARM, COLD] = ['#e58a5c', '#7fb0e6'];

export const loftFigure = figure(['warm'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 4, LOOK.dusk);
  const id = `loft-${Math.floor(performance.now() * 1000) % 1e9}`;
  const shade = svg('linearGradient', { id }, svg('stop', { offset: 0, 'stop-color': WARM, 'stop-opacity': 0.62 }), svg('stop', { offset: 1, 'stop-color': COLD, 'stop-opacity': 0.3 }));
  const g = svg('g');
  // The skin, and the ruler the layer is measured on.
  f.svg.append(svg('defs', {}, shade), svg('rect', { x: 0, y: TOP, width: X0, height: FOOT - TOP, fill: '#d99a80' }), svg('rect', { x: X0 - 5, y: TOP, width: 5, height: FOOT - TOP, fill: '#efbfa8' }),
    svg('line', { x1: X0, y1: FOOT + 5, x2: X0 + 60 * PX, y2: FOOT + 5, stroke: LOOK.color.pale, 'stroke-width': 1.2 }),
    ...[0, 10, 20, 30, 40, 50, 60].flatMap((mm) => [svg('line', { x1: X0 + mm * PX, y1: FOOT + 5, x2: X0 + mm * PX, y2: FOOT + 10, stroke: LOOK.color.pale, 'stroke-width': 1.2 }), LOOK.pale(X0 + mm * PX, FOOT + 24, mm === 60 ? '60 mm' : `${mm}`, { anchor: 'middle' })]),
    g);
  let mm = 5;
  let out = 0;

  /** Someone sitting on a box, facing right: hunched and trembling, at ease, or flushed. */
  const person = (how: 'cold' | 'right' | 'hot') => {
    const skin = { cold: '#a9bfe0', right: '#efbfa8', hot: '#f08a6c' }[how];
    const coat = '#5d93c9';
    const lean = how === 'cold' ? 5 : 0;
    const limb = (d: string, wide: number, color: string) => svg('path', { d, fill: 'none', stroke: color, 'stroke-width': wide, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    const wide = 17 + Math.min(14, mm * 0.25);
    return [
      svg('rect', { x: 24, y: 280, width: 30, height: 28, rx: 2, fill: '#6d5b48' }),
      limb('M42,274 H66 V304 H74', 10, '#3a4a7c'),
      limb(`M42,270 Q${40 + lean},254 ${43 + lean * 1.6},243`, wide, coat),
      limb(how === 'cold' ? 'M50,247 Q64,254 53,264' : 'M46,247 Q50,260 66,264', 7, '#8ab4dd'),
      svg('circle', { cx: 46 + lean * 2, cy: 223 + lean * 0.6, r: 10, fill: skin }),
      ...(how === 'cold' ? [22, 74].map((x, k) => limb(`M${x},${228 + k * 4} q4,5 0,10 t0,10`, 1.8, '#a9cdf3')) : []),
      ...(how === 'hot' ? [[63, 218], [68, 232], [29, 220]].map(([x, y]) => svg('path', { d: `M${x},${y} q-4,6 0,8 q4,-2 0,-8Z`, fill: '#8cc6ee' })) : []),
    ];
  };

  const paint = () => {
    const q = heatLoss(mm, out);
    const how = feels(mm, out);
    const ok = how === 'right';
    const x1 = X0 + mm * PX;
    const mid = (TOP + FOOT) / 2;
    const parts: SVGElement[] = [
      LOOK.cream(16, 25, { cold: 'Shivering', right: 'Comfortable, sitting still', hot: 'Too hot, and sweating' }[how], { as: 'title' }),
      LOOK.cream(8, TOP - 9, 'skin 34 °C', { color: '#f3b9a0' }),
      LOOK.cream(392, TOP - 9, `outside ${deg(out)}`, { anchor: 'end', color: '#a9cdf3' }),
      svg('rect', { x: X0, y: TOP, width: mm * PX, height: FOOT - TOP, fill: `url(#${id})` }),
    ];
    // Loose curls that hold the air in pockets: their number goes with the thickness.
    for (let i = 0; i < mm * 1.5; i++) {
      const room = mm * PX - 20;
      if (room <= 0) break;
      const [x, y] = [X0 + 3 + rnd(i) * room, TOP + 12 + rnd(i + 500) * (FOOT - TOP - 24)];
      const s = i % 2 ? 1 : -1;
      parts.push(svg('path', { d: `M${x.toFixed(1)},${y.toFixed(1)} q${4},${-8 * s} ${8},0 t${8},${2 * s}`, fill: 'none', stroke: blend('#f0e6cd', '#9fb4d6', rnd(i + 90) * 0.5), 'stroke-width': 1.7, 'stroke-linecap': 'round' }));
    }
    if (mm) parts.push(strand(`M${x1},${TOP + 2} V${FOOT - 2}`, 5, '#5d93c9'));
    // Heat leaving: the arrow's body is as thick as the flow.
    const wide = Math.max(2, q * 0.13);
    const [ax, bx] = [x1 + 8, Math.min(388, x1 + 62)];
    parts.push(svg('path', { d: `M${ax},${mid - wide / 2} H${bx - 14} V${mid - wide / 2 - 8} L${bx},${mid} L${bx - 14},${mid + wide / 2 + 8} V${mid + wide / 2} H${ax} Z`, fill: WARM }));
    // The two flows on one scale.
    const bar = (y: number, name: string, watts: number, dye: string) => [
      LOOK.cream(BAR, y - 5, name), LOOK.cream(384, y - 5, `${Math.round(watts)} W/m²`, { anchor: 'end' }),
      svg('rect', { x: BAR, y, width: 276, height: 11, fill: '#000000', opacity: 0.2 }), svg('rect', { x: BAR, y, width: watts * WATT, height: 11, rx: 2, fill: dye }),
    ];
    parts.push(...bar(236, 'heat leaving', q, WARM), ...bar(276, 'heat the body makes', MET, COL.gold),
      ...[234, 274].map((y) => svg('path', { d: `M${BAR + MET * WATT},${y} v15`, stroke: LOOK.color.cream, 'stroke-width': 2 })),
      LOOK.pale(BAR, 308, { cold: 'more leaves than the body makes', right: 'the two are close', hot: 'the body cannot shed its heat' }[how]),
      ...person(how));
    redraw(g, ...parts);
    f.readout.textContent = ok
      ? `At ${deg(out)}, a layer ${mm} mm thick, about ${like(mm)}, lets heat out only as fast as a seated body makes it. This person stays warm.${out > -10 ? ' Now make it −10 °C or colder outside.' : ''}`
      : how === 'cold'
        ? `At ${deg(out)}, a layer ${mm} mm thick, about ${like(mm)}, lets heat out faster than a seated body makes it. Shivering makes more. Thicken the layer.`
        : `At ${deg(out)}, a layer ${mm} mm thick holds in more heat than this person can lose by sitting still, so they sweat. Sweat would wet the layer. Thin it.`;
    if (ok && out <= -10) t.done();
  };

  const sT = slider('Thickness of the layer', { min: 0, max: 60, step: 1, value: mm, show: (v) => `${v} mm`, onInput: (v) => { mm = v; paint(); }, color: 'you' });
  const sO = slider('Outside air', { min: -30, max: 20, step: 1, value: out, show: deg, onInput: (v) => { out = v; paint(); }, color: 'water' });
  f.controls.append(sT.node, sO.node);
  paint();
  return f.node;
});
