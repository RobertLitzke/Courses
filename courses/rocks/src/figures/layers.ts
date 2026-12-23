// Lesson 7: colour from thin layers, the cause of labradorite's flash. Inside
// labradorite, two slightly different plagioclases have separated into
// alternating layers a few hundred nanometres thick. Light reflected from the
// top and bottom of each layer adds up strongly for the one wavelength whose
// round trip fits a whole number of times (first order: wavelength = 2 n d
// cos r, with n about 1.56 and r the angle inside the stone), so the stone
// returns that colour and little else. Only light that leaves along the
// mirror direction of the layers is boosted, so the flash appears when the
// stone is tilted just so and goes out a few degrees away. The figure uses
// the first-order formula with light falling 20° off the layers' normal;
// thicknesses from about 145 nm (blue) to 210 nm (orange-red) cover
// labradorite's usual range of colours; thinner layers boost ultraviolet and
// thicker ones infrared, and the stone shows no flash.
// Goal 'flash': make the stone flash blue, then orange.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { spectral } from './chromium';
import { figure, slider } from './kit';
import { CREAM, DUSK, cream, frame, pale, words } from './art';

const N = 1.56;

/** The wavelength (nm) the layers boost, for layer thickness `d` (nm) and light at `deg` degrees off their normal. */
export function boosted(d: number, deg = 20): number {
  const r = Math.asin(Math.sin((deg * Math.PI) / 180) / N);
  return 2 * N * d * Math.cos(r);
}

/** How bright the flash is, 0 to 1, when the stone is tilted `tilt` degrees from the mirror angle. */
export const flashBrightness = (tilt: number) => Math.exp(-((tilt / 6) ** 2));

export const colourWord = (nm: number) => (nm < 380 ? 'beyond violet, so no flash we can see' : nm < 450 ? 'violet' : nm < 495 ? 'blue' : nm < 570 ? 'green' : nm < 590 ? 'yellow' : nm < 635 ? 'orange' : nm < 700 ? 'red' : 'beyond red, so no flash we can see');

const W = 400;
const H = 268;

export const layersFigure = figure(['flash'], (_ctx, t) => {
  const f = frame(W, H, 3, DUSK);
  const g = svg('g');
  f.svg.append(g);
  let d = 170;
  let tilt = 15;
  const seen = { blue: false, orange: false };

  const paint = () => {
    const nm = boosted(d);
    const bright = flashBrightness(tilt);
    const visible = nm >= 380 && nm <= 700;
    const col = visible ? spectral(nm) : '#555';
    const parts: SVGElement[] = [cream(12, 24, 'thin layers', { as: 'title' }), cream(388, 24, 'what you see', { as: 'title', anchor: 'end' })];
    // The stack, its layers thicker as the spacing grows, and turned as the stone is.
    const th = 5 + (d - 100) / 14;
    const [px, py] = [112, 104];
    const turn = tilt * 0.5;
    const n = Math.floor(76 / th);
    const stack = svg('g', { transform: `rotate(${turn} ${px} ${py})` });
    for (let i = 0; i < n; i++) stack.append(svg('rect', { x: px - 84, y: py + i * th, width: 168, height: th + 0.3, fill: i % 2 ? '#8d97a3' : '#5e6876' }));
    parts.push(stack);
    // Light in from the upper left; each layer sends a little back, and the wavelets leave side by side.
    const rad = (q: number) => (q * Math.PI) / 180;
    const ray = (x: number, y: number, deg: number, len: number, color: string, width: number, opacity = 1) => svg('line', { x1: x, y1: y, x2: x + Math.cos(rad(deg)) * len, y2: y + Math.sin(rad(deg)) * len, stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', opacity });
    parts.push(ray(px, py, -120, 72, '#fff3c4', 4), svg('path', { d: `M${px},${py} l-9,-9 l10,-3 z`, fill: '#fff3c4' }), pale(px - 40, py - 58, 'white light', { anchor: 'end', color: '#fff3c4' }));
    const out = -60 + 2 * turn;
    const down = (i: number) => [Math.sin(rad(turn)) * -i * th + i * 7, i * th];
    // The light that gets past the top goes on to the next layer, and the next.
    parts.push(svg('line', { x1: px, y1: py, x2: px + down(3)[0], y2: py + down(3)[1], stroke: '#fff3c4', 'stroke-width': 1.8 }));
    for (let i = 0; i < 4; i++) {
      const [dx, dy] = down(i);
      parts.push(ray(px + dx, py + dy, out, 74 + i * 4, visible ? col : '#9a93b0', 1.4 + 2.2 * bright, 0.25 + 0.7 * bright));
    }
    // How much farther the second ray goes than the first: down one layer and up again.
    const [ax, ay] = down(1);
    const back = th / Math.sin(rad(-out));
    parts.push(svg('path', { d: `M${px},${py} L${px + ax},${py + ay} l${Math.cos(rad(out)) * back},${Math.sin(rad(out)) * back}`, fill: 'none', stroke: '#ffffff', 'stroke-width': 3.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }), words(px - 10, py + ay + 9, 'extra path', { as: 'note', anchor: 'end', edge: '#4d5664' }));
    parts.push(svg('circle', { cx: px + 44, cy: py - 78, r: 7, fill: 'none', stroke: CREAM, 'stroke-width': 1.6 }), svg('circle', { cx: px + 44, cy: py - 78, r: 2.6, fill: CREAM }), pale(px + 56, py - 74, 'eye'));
    // The stone's polished face as the eye sees it.
    const face = 'M262,58 L352,42 L386,96 L370,154 L286,166 L248,112 Z';
    parts.push(
      svg('ellipse', { cx: 318, cy: 170, rx: 66, ry: 8, fill: '#120a16', opacity: 0.4 }), svg('path', { d: face, fill: '#59626e' }), svg('path', { d: 'M262,58 L352,42 L330,92 L274,104 Z', fill: '#6d7783' }), svg('path', { d: 'M386,96 L370,154 L286,166 L330,92 Z', fill: '#48505b' }));
    if (visible && bright > 0.02) parts.push(
      svg('path', { d: 'M264,64 L350,48 L380,98 L366,148 L290,160 L254,112 Z', fill: col, opacity: bright * 0.75 }), svg('path', { d: 'M276,76 L340,62 L366,102 L352,136 L298,146 L268,112 Z', fill: '#ffffff', opacity: bright * 0.2 }));
    parts.push(svg('path', { d: 'M282,92 l24,-5 M296,128 l30,-6 M330,76 l16,-3', stroke: '#2f353e', 'stroke-width': 1.4, opacity: 0.6 }));
    // Which wavelength the spacing boosts.
    const [L, R, y] = [20, 380, 216];
    const nx = (q: number) => L + ((Math.max(330, Math.min(750, q)) - 330) / 420) * (R - L);
    parts.push(cream(L, y - 12, `layers ${Math.round(d)} nm apart send back ${Math.round(nm)} nm`, { as: 'name' }));
    for (let q = 330; q < 750; q += 5) parts.push(svg('rect', { x: nx(q), y, width: nx(q + 5) - nx(q) + 0.4, height: 20, fill: q < 385 || q > 700 ? '#2a2438' : spectral(q) }));
    parts.push(svg('path', { d: `M${nx(nm)},${y - 3} v26`, stroke: '#ffffff', 'stroke-width': 3 }), svg('path', { d: `M${nx(nm)},${y + 1} l-6,-8 h12 z`, fill: '#ffffff' }),
      pale(L, y + 36, 'ultraviolet'), pale(nx(470), y + 36, 'blue', { anchor: 'middle' }), pale(nx(535), y + 36, 'green', { anchor: 'middle' }), pale(nx(612), y + 36, 'orange', { anchor: 'middle' }), pale(R, y + 36, 'infrared', { anchor: 'end' }));
    redraw(g, ...parts);
    const word = colourWord(nm);
    f.readout.textContent = bright < 0.15
      ? `Tilted ${tilt}° from the angle the layers reflect at: the light goes elsewhere, and the stone looks plain gray.`
      : !visible
        ? `Layers this ${nm < 380 ? 'close together boost ultraviolet' : 'far apart boost infrared'} light, which the eye cannot see, so there is no flash.`
        : `The layers send back ${word} light (about ${Math.round(nm)} nm) and little else${bright < 0.7 ? ', dimmer as the stone tilts away' : ''}.`;
    if (bright > 0.7 && word === 'blue') seen.blue = true;
    if (bright > 0.7 && word === 'orange') seen.orange = true;
    if (seen.blue && seen.orange) t.done();
  };

  const sD = slider('Layer spacing', { min: 110, max: 240, step: 2, value: d, show: (v) => `${v} nm`, onInput: (v) => { d = v; paint(); }, color: 'plagioclase' });
  const sT = slider('Tilt of the stone', { min: -25, max: 25, step: 1, value: tilt, show: (v) => `${v}°`, onInput: (v) => { tilt = v; paint(); }, color: 'light' });
  f.controls.append(sT.node, sD.node);
  paint();
  return f.node;
});
