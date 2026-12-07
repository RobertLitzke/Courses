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
import { label, line, redraw } from 'didactics/draw';
import { spectral } from './chromium';
import { COL, figure, frame, slider } from './kit';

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
const H = 210;

export const layersFigure = figure(['flash'], (_ctx, t) => {
  const f = frame(W, H, 3);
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
    const parts: SVGElement[] = [label(16, 18, 'Inside the stone: layers of two plagioclases', { bold: true })];
    // The layer stack, drawn thicker as d grows.
    const th = 4 + (d - 100) / 25;
    const tiltRad = (tilt * Math.PI) / 180 / 3;
    const g2 = svg('g', { transform: `rotate(${(tiltRad * 180) / Math.PI} 110 115)` });
    for (let i = 0; i < 9; i++) g2.append(svg('rect', { x: 30, y: 60 + i * th * 1.3, width: 160, height: th * 1.3, fill: i % 2 ? '#7f878e' : '#6a7279' }));
    parts.push(g2);
    // Light in and out.
    parts.push(line(40, 30, 100, 62, COL.light, 2.5), svg('path', { d: 'M100,62 l-9,-1 l5,-6 z', fill: COL.light }));
    parts.push(line(120, 62, 180 + tilt * 3, 30 - tilt, col, 2 + 4 * bright, { opacity: 0.3 + 0.7 * bright }));
    // The eye's view: the stone's face.
    const face = visible ? col : '#59606a';
    parts.push(
      svg('path', { d: 'M250,60 L360,52 L380,140 L270,160 Z', fill: '#59606a', stroke: COL.ink, 'stroke-width': 1.2 }),
      svg('path', { d: 'M262,72 L352,66 L368,134 L280,148 Z', fill: face, opacity: visible ? bright * 0.9 : 0 }),
      label(315, 182, 'what you see', { size: 'small', anchor: 'middle', soft: true }),
      label(110, 196, `layers repeat every ${Math.round(d)} nm`, { size: 'small', anchor: 'middle', soft: true }),
    );
    redraw(g, ...parts);
    const word = colourWord(nm);
    f.readout.textContent = bright < 0.15
      ? `Tilted ${tilt}° from the angle the layers reflect at: the light goes elsewhere, and the stone looks plain grey.`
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
