// Lesson 7, Why are there no green stars?: a star whose temperature the reader
// sets, a marquee.
//
// What it is for: working out why no star is green. The glow's peak passes
// through green, but the curve is so broad that red and blue are always there
// beside it, and together they look white.
//
// A playground: one slider. The star is in the color its own curve gives the
// eye, and three bars weigh its red, green and blue light against each other.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { pathOf, type Pt } from '../../../../models/diagram-art/src/lines';
import { fade, glow, mix } from '../../../../models/diagram-art/src/paint';
import { stage, type Ctx } from '../../../../models/diagram-art/src/stage';
import { bar } from './atlas';
import { STAR_COLOURS } from './colour';
import { big, figure, frame, sig, slider } from './kit';
import { colourName, glowColour, peakNm, perArea, planck, wavelengthColour } from './light';
import { GOLD, INKS, LOOK, night } from './look';

const [W, H] = [400, 340];
const [CX, CY, R] = [106, 122, 74];
/** The chart of the glow: its box, and the wavelengths across it, nm. */
const [X0, X1, TOP, FLOOR, LO, HI] = [14, 386, 236, 312, 100, 2500];
const nx = (nm: number) => X0 + ((nm - LO) / (HI - LO)) * (X1 - X0);
/** The three kinds of light the bars weigh, nm. */
const THREE = [['red', 620, '#ff4a2e'], ['green', 535, '#43c95a'], ['blue', 460, '#4a83ff']] as const;

export const glowFigure = figure(['no-green'], (_ctx, t) => {
  let logT = Math.log10(5800);
  let sawOrange = false;
  let sawBlue = false;
  const rnd = makeRng(1900);
  /** The boiling surface: soft patches, a little darker or brighter than the rest. */
  const grains = Array.from({ length: 260 }, () => {
    const [a, d] = [rnd() * Math.PI * 2, Math.sqrt(rnd()) * R];
    return { x: d * Math.cos(a), y: d * Math.sin(a), r: 2.5 + rnd() * 4, up: rnd() > 0.5, flat: Math.sqrt(1 - (d / R) ** 2) };
  });
  const art = stage(W, H, draw, 0.5);
  const f = frame({ drawing: art.node, lines: 5 });
  const g = svg('g');
  art.svg.append(g);

  function draw(c: Ctx): void {
    art.still(c, 'night', (s) => night(s, W, H, 27));
    const col = glowColour(10 ** logT);
    glow(c, CX, CY, R * 1.75, col, 0.62);
    const skin = c.createRadialGradient(CX, CY, R * 0.2, CX, CY, R);
    skin.addColorStop(0, mix(col, '#ffffff', 0.18)); skin.addColorStop(0.72, col); skin.addColorStop(1, mix(col, '#5a1c10', 0.34));
    c.save();
    c.beginPath(); c.arc(CX, CY, R, 0, 7); c.clip();
    c.fillStyle = skin; c.fillRect(CX - R, CY - R, 2 * R, 2 * R);
    for (const p of grains) glow(c, CX + p.x, CY + p.y, p.r * 1.8, p.up ? '#ffffff' : mix(col, '#40160c', 0.5).replace(/rgba\((\d+),(\d+),(\d+),1\)/, (_m, r, gg, b) => `#${[r, gg, b].map((v) => Number(v).toString(16).padStart(2, '0')).join('')}`), 0.16 * p.flat + 0.03);
    c.restore();
    c.strokeStyle = fade('#ffffff', 0.7); c.lineWidth = 1.1; c.beginPath(); c.arc(CX, CY, R, 0, 7); c.stroke();
  }

  const words = () => {
    const T = 10 ** logT;
    const pk = peakNm(T);
    const top = planck(Math.min(Math.max(pk, LO), HI), T);
    const ny = (v: number) => FLOOR - (v / top) * (FLOOR - TOP);
    const curve: Pt[] = [];
    for (let nm = LO; nm <= HI; nm += 10) curve.push([nx(nm), ny(planck(nm, T))]);
    const three = THREE.map(([, nm]) => planck(nm, T));
    const most = Math.max(...three);
    const like = STAR_COLOURS.find((s) => Math.abs(s.t / T - 1) < 0.02);
    const share = (pk - LO) / (HI - LO);
    redraw(g,
      LOOK.cream(206, 28, `${big(T)} K`, { as: 'title', color: GOLD }),
      LOOK.cream(206, 46, `looks ${colourName(T)}`),
      LOOK.pale(206, 62, like ? `as hot as ${like.name === 'Sun' ? 'the Sun' : like.name}` : `${sig(perArea(T), 2)} × the Sun’s light per m²`),
      LOOK.cream(206, 98, 'What reaches the eye'),
      ...THREE.flatMap(([name, , ink], i) => [LOOK.pale(206, 120 + i * 21, name), bar(250, 109 + i * 21, 136, 13, three[i] / most, ink, true)]),
      LOOK.pale(386, 180, 'each against the strongest', { anchor: 'end' }),
      // The glow at every wavelength, the part we can see in its own colors.
      svg('rect', { x: X0, y: TOP - 14, width: X1 - X0, height: FLOOR - TOP + 14, fill: '#000000', opacity: 0.3 }),
      ...Array.from({ length: 74 }, (_, i) => 380 + i * 5).map((nm) => { const y = ny(planck(nm + 2.5, T)); return svg('rect', { x: nx(nm), y, width: nx(nm + 5) - nx(nm) + 0.2, height: FLOOR - y, fill: wavelengthColour(nm + 2.5) }); }),
      svg('path', { d: `${pathOf(curve)}L${X1},${FLOOR}L${X0},${FLOOR}Z`, fill: INKS.cream, opacity: 0.1 }),
      svg('path', { d: pathOf(curve), fill: 'none', stroke: INKS.cream, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }),
      svg('path', { d: `M${X0},${FLOOR}H${X1}`, stroke: INKS.cream, 'stroke-width': 1.3 }),
      LOOK.cream(X0, 213, 'Glow at each wavelength, scaled to its peak', { edge: LOOK.dusk[1] }),
      LOOK.pale(X0, FLOOR + 17, String(LO)), LOOK.cream(nx(565), FLOOR + 17, 'what we see', { anchor: 'middle' }), LOOK.pale(nx(1500), FLOOR + 17, '1,500', { anchor: 'middle' }), LOOK.pale(X1, FLOOR + 17, '2,500 nm', { anchor: 'end' }),
      ...(share < 1 && share > 0 ? [svg('path', { d: `M${nx(pk)},${TOP - 12}V${FLOOR}`, stroke: GOLD, 'stroke-width': 1.2, 'stroke-dasharray': '4 3' }), LOOK.cream(nx(pk) + (share > 0.7 ? -7 : 7), TOP, `peak ${big(pk)} nm`, { color: GOLD, anchor: share > 0.7 ? 'end' : 'start', edge: LOOK.dusk[0] })] : [LOOK.cream(X0 + 24, TOP, `← peak ${big(pk)} nm, off the chart`, { color: GOLD, edge: LOOK.dusk[0] })]),
    );
  };
  const tell = () => {
    const T = 10 ** logT;
    const pk = peakNm(T);
    if (T < 4000) sawOrange = true;
    if (T > 9000) sawBlue = true;
    const where = pk < 380 ? 'in the ultraviolet, beyond violet' : pk > 750 ? 'in the infrared, beyond red' : pk < 450 ? 'in the blue-violet' : pk < 495 ? 'in the blue' : pk < 570 ? 'in the green' : pk < 590 ? 'in the yellow' : pk < 620 ? 'in the orange' : 'in the red';
    f.readout.textContent = `At ${big(T)} K the glow peaks ${where}, and each square meter gives off ${Math.abs(perArea(T) - 1) < 0.06 ? 'about' : `${sig(perArea(T), 2)} times`} as much light as the Sun’s surface. The eye sees ${colourName(T)}${pk >= 495 && pk < 570 ? ': the curve is so broad that every color is there, and together they look white' : ''}.`;
    if (sawOrange && sawBlue && t.goal === 'no-green') t.done();
  };
  const show = () => { art.paint(); words(); tell(); };
  const s = slider('Temperature', Math.log10(1500), Math.log10(40000), 0.005, logT, (v) => `${big(10 ** v)} K`, (v) => { logT = v; show(); }, 'heat');
  f.controls.append(s.node);
  words();
  tell();
  return f.node;
});
