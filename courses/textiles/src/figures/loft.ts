// Branch M3: what keeps you warm is a layer of still air. Heat flows from
// skin at about 34 °C through a layer of insulation and the thin film of
// still air outside it to the cold air beyond. A fibrous insulation conducts
// heat about as well as still air does once radiation is counted, an
// effective conductivity of about 0.04 W per metre per kelvin (the rule of
// thumb that a centimetre of loft gives about 1.6 clo). The outer air film
// adds about 0.12 m²K/W. Sitting still, a person makes about 58 W per square
// metre of skin (1 met). Skin temperature is held at 34 °C, a simplification.
// An everyday figure on the dark ground: the reader should be able to work out
// how thick a layer brings the heat lost down to the heat a body makes. The
// layer is drawn on a ruler, shading from skin warm to outside cold, and the
// two flows of heat are bars on one scale below it.
// Goal 'warm': a guess first, then a layer that keeps a seated person warm at
// -10 °C or colder.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { blend } from '../../../../models/diagram-art/src/tone';
import { rnd } from './cloth-art';
import { COL, figure, guessFirst, slider } from './kit';
import { LOOK, strand } from './look';

export const SKIN = 34;
export const K = 0.04;
export const FILM = 0.12;
export const MET = 58;

/** Heat lost in W/m² through a layer `mm` thick into air at `out` °C. */
export const heatLoss = (mm: number, out: number) => (SKIN - out) / (FILM + mm / 1000 / K);

const [W, H] = [400, 322];
const deg = (v: number) => `${v < 0 ? '−' : ''}${Math.abs(v)} °C`;
/** The skin's face, units to a millimeter of layer, and the drawing's top and foot. */
const [X0, PX, TOP, FOOT] = [44, 4.4, 60, 176];
/** Units to a watt a square meter, on the bars: the most there can be, bare skin at -30 °C, just fits. */
const WATT = 0.68;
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
  let opened = false;

  const paint = () => {
    const q = heatLoss(mm, out);
    const ok = q <= MET;
    const x1 = X0 + mm * PX;
    const mid = (TOP + FOOT) / 2;
    const parts: SVGElement[] = [
      LOOK.cream(16, 25, ok ? 'Stays warm sitting still' : 'Loses heat faster than it is made', { as: 'title' }),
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
      LOOK.cream(16, y - 5, name), LOOK.cream(384, y - 5, `${Math.round(watts)} W/m²`, { anchor: 'end' }),
      svg('rect', { x: 16, y, width: 368, height: 11, fill: '#000000', opacity: 0.2 }), svg('rect', { x: 16, y, width: watts * WATT, height: 11, rx: 2, fill: dye }),
    ];
    parts.push(...bar(236, 'heat lost through the layer', q, WARM), ...bar(276, 'heat a body makes sitting still', MET, COL.gold),
      ...[234, 274].map((y) => svg('path', { d: `M${16 + MET * WATT},${y} v15`, stroke: LOOK.color.cream, 'stroke-width': 2 })),
      LOOK.pale(16, 308, ok ? 'the body makes at least as much as it loses' : `lost ${(q / MET).toFixed(1)} times as fast as it is made`));
    redraw(g, ...parts);
    f.readout.textContent = ok
      ? 'The layer holds the heat loss to what a seated body makes, so this person stays warm. Each extra millimeter of still air adds resistance to the flow of heat.'
      : `The body loses heat ${(q / MET).toFixed(1)} times as fast as it makes it sitting still. The person cools, and has to move, shiver or add a thicker layer.`;
    if (opened && ok && out <= -10) t.done();
  };

  const sT = slider('Thickness of the layer', { min: 0, max: 60, step: 1, value: mm, show: (v) => `${v} mm`, onInput: (v) => { mm = v; paint(); }, color: 'you' });
  const sO = slider('Outside air', { min: -30, max: 20, step: 1, value: out, show: deg, onInput: (v) => { out = v; paint(); }, color: 'water' });
  f.controls.append(sT.node, sO.node);
  paint();
  guessFirst(t, f, {
    ask: 'At 0 °C, sitting still, about how thick a layer of trapped still air keeps a person warm?',
    options: ['About 2 mm', 'About 2 cm', 'About 20 cm'],
    answer: 1,
    sliders: [sT, sO],
    after: () => { opened = true; paint(); },
  });
  return f.node;
});
