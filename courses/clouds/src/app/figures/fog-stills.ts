// Stills for the fog lesson: the clear gap at a kettle's spout, what a droplet
// starts on and how small it is, and the one cloud that is fog on the ground
// and stratus above it, from dawn to late morning.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { COL, type FigureFactory } from './kit';
import { along, landform, sheetCloud } from './layer-art';
import { INK, LOOK, NIGHT, bands, blend, type Pt } from './look';
import { earth, gust } from './storm-art';

/** A person seen from the side, standing at `x`, `y`. */
const person = (x: number, y: number, color: string = INK.ink): SVGElement => svg('g', { fill: color, stroke: color, 'stroke-linecap': 'round' },
  svg('circle', { cx: x, cy: y - 17, r: 3.6, stroke: 'none' }), svg('path', { d: `M${x},${y - 12}V${y - 6}M${x - 3},${y}L${x},${y - 6}L${x + 3},${y}M${x - 4},${y - 7}L${x},${y - 11}L${x + 4},${y - 7}`, 'stroke-width': 2.4, fill: 'none' }));

// What the reader should work out: the clear gap at the spout is the vapor.
// The white starts only where it has cooled and turned to droplets.
export const kettleDiagram: FigureFactory = () => {
  const [W, H, TABLE] = [400, 268, 232];
  const d = LOOK.still(W, H, LOOK.dusk);
  const metal = blend([0, 0, 1, 1], [[0, '#d9cbe6'], [0.45, '#9d8abf'], [1, '#54477f']]);
  const steam = svg('radialGradient', { id: 'kettle-steam' }, svg('stop', { offset: 0, 'stop-color': '#ffffff' }), svg('stop', { offset: 0.55, 'stop-color': '#f4ecfa', 'stop-opacity': 0.75 }), svg('stop', { offset: 1, 'stop-color': '#d9cdec', 'stop-opacity': 0 }));
  // The plume: puffs that swell and thin as they drift off.
  const plume = Array.from({ length: 30 }, (_, i) => {
    const k = i / 29;
    return svg('circle', { cx: 196 + k * 176 + Math.sin(i * 2.4) * 5, cy: 128 - 78 * k ** 0.8 + Math.sin(i * 1.7) * (4 + k * 9), r: 10 + 26 * k ** 0.8, fill: 'url(#kettle-steam)', opacity: 0.95 - k * 0.72 });
  });
  const vapor: Pt[] = [[150, 134], [158, 128], [165, 137], [172, 126], [179, 134], [155, 142], [170, 143], [184, 126], [146, 126], [163, 120]];
  d.svg.append(
    metal.node, steam, earth(W, TABLE, H), ...plume,
    svg('path', { d: `M18,${TABLE}Q10,168 38,152Q64,140 92,152Q118,168 112,${TABLE}Z`, fill: metal.fill }),
    svg('path', { d: 'M104,196Q122,178 130,140L142,130L147,142Q140,196 106,218Z', fill: '#8b78b0' }), svg('ellipse', { cx: 144.5, cy: 136, rx: 3, ry: 7, fill: '#2a2350', transform: 'rotate(-24 144.5 136)' }),
    svg('path', { d: 'M40,150Q64,138 90,150Q64,156 40,150Z', fill: '#c6b5dc' }), svg('circle', { cx: 65, cy: 139, r: 5, fill: '#54477f' }),
    svg('path', { d: 'M28,160Q22,102 65,100Q108,102 102,160', fill: 'none', stroke: '#2a2350', 'stroke-width': 7, 'stroke-linecap': 'round' }),
    svg('path', { d: 'M30,214Q24,182 40,164', fill: 'none', stroke: '#ffffff', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.6 }),
    ...vapor.map(([x, y]) => svg('circle', { cx: x, cy: y, r: 2.1, fill: NIGHT.dew })),
    line(148, 160, 190, 160, INK.cream, 1.4), line(148, 155, 148, 165, INK.cream, 1.4), line(190, 155, 190, 165, INK.cream, 1.4),
    LOOK.cream(148, 180, 'the clear gap: invisible', { color: NIGHT.dew }), LOOK.cream(148, 195, 'vapor, single molecules', { color: NIGHT.dew }),
    LOOK.cream(12, 24, 'the white plume: vapor that has'), LOOK.cream(12, 39, 'cooled and clumped into tiny'), LOOK.cream(12, 54, 'droplets that scatter light'),
  );
  return { node: d.node };
};

// What the reader should work out: water needs a surface to gather on, and the
// droplet that results is far too small to fall.
export const specksDiagram: FigureFactory = () => {
  const [W, H] = [400, 268];
  const d = LOOK.still(W, H);
  const [X1, X2, X3, CY] = [68, 200, 332, 100];
  const mol = ([x, y]: Pt) => svg('circle', { cx: x, cy: y, r: 3.8, fill: COL.dew, stroke: '#ffffff', 'stroke-width': 0.8 });
  const bare: Pt[] = [[64, 96], [71, 92], [68, 102], [76, 100], [60, 103]];
  const off: [number, number, number][] = [[42, 74, 3.8], [98, 80, 5.7], [94, 122, 0.7], [44, 122, 2.5]];
  const coat = [0, 1].flatMap((ring) => { const [r, n] = [23 + ring * 8.4, 17 + ring * 7]; return Array.from({ length: n }, (_, i): Pt => { const a = (i * 2 * Math.PI) / n + ring * 0.2; return [X2 + r * Math.cos(a), CY + r * Math.sin(a)]; }); });
  const hair = blend([0, 0, 1, 1], [[0, '#a5825f'], [1, '#5a4230']]);
  const R = 52; // the hair's radius: 70 micrometers across, to the droplet's 10
  const say = (x: number, lines: string[]) => lines.map((s, i) => LOOK.ink(x, 184 + i * 15, s, { anchor: 'middle' }));
  d.svg.append(
    bands(W, H), hair.node,
    ...[134, 266].map((x) => line(x, 14, x, H - 14, INK.ink, 1, { opacity: 0.25 })),
    LOOK.ink(X1, 28, 'Alone', { as: 'title', anchor: 'middle' }), LOOK.ink(X2, 28, 'On a speck', { as: 'title', anchor: 'middle' }), LOOK.ink(X3, 28, 'How small?', { as: 'title', anchor: 'middle' }),
    ...bare.map(mol), ...off.flatMap(([x, y, a]) => [gust(x + 5 * Math.cos(a), y + 5 * Math.sin(a), x + 23 * Math.cos(a), y + 23 * Math.sin(a), COL.parcel, 4), mol([x, y])]),
    svg('path', { d: 'M184,92L196,82L212,86L217,100L208,114L192,113L183,104Z', fill: '#b98a57', stroke: '#6d4a26', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }), svg('path', { d: 'M184,92L196,82L212,86L200,97Z', fill: '#dcb684' }),
    ...coat.map(mol),
    svg('circle', { cx: X3, cy: CY, r: R, fill: hair.fill, stroke: '#4a3524', 'stroke-width': 1.4 }), LOOK.cream(X3, CY - 24, 'a hair,', { anchor: 'middle' }), LOOK.cream(X3, CY - 10, 'end on', { anchor: 'middle' }),
    // Seven droplets in a row span it: one solid, the rest ghosts to count by.
    ...[-3, -2, -1, 0, 1, 2, 3].map((i) => svg('circle', { cx: X3 + (i * R * 2) / 7, cy: CY + 12, r: R / 7 - 0.5, fill: i ? 'none' : '#ffffff', stroke: i ? '#ffffff' : COL.dew, 'stroke-width': i ? 1 : 1.8, opacity: i ? 0.7 : 1 })),
    ...say(X1, ['a few molecules', 'make a ball so', 'tiny they escape', 'faster than new', 'ones stick']), ...say(X2, ['dust, smoke or salt', 'gives them a wide', 'surface to gather', 'on: a droplet', 'starts']),
    ...say(X3, ['the white dot is', 'a cloud droplet:', 'seven span a hair.', 'It falls less than', '1 cm a second']),
  );
  return { node: d.node };
};

/** A valley between two ridges, `x0` to `x1`, its floor at `floor`. */
const valley = (x0: number, x1: number, ridge: number, floor: number): Pt[] => along(x0, x1, (x) => { const k = Math.abs((x - (x0 + x1) / 2) / ((x1 - x0) / 2)); return floor - (floor - ridge) * Math.min(1, k * 1.12) ** 2.2 + Math.sin(x / 7) * 1.2; }, 4);
const flat = (x0: number, x1: number, y: number, n = 1): Pt[] => along(x0, x1, (x) => y + n * (Math.sin(x / 13) * 1.8 + Math.sin(x / 5.7)));

/** Fog lying in that valley, up to `top`. */
const pool = (x0: number, x1: number, ridge: number, floor: number, top: number): SVGElement => {
  const bed = valley(x0, x1, ridge, floor).filter(([, y]) => y > top);
  return sheetCloud(bed.map(([x, y]): Pt => [x, Math.min(y, top + Math.sin(x / 13) * 1.8 + Math.sin(x / 5.7))]), bed.map(([x, y]): Pt => [x, y + 1]), 0.3);
};

// What the reader should work out: the layer is the same in both halves. Only
// where its base is, on the ground or above it, changes the name.
export const fogStratusDiagram: FigureFactory = () => {
  const [W, H, FLOOR] = [400, 262, 214];
  const d = LOOK.still(W, H);
  const land = (x0: number) => landform(valley(x0, x0 + 199, 108, FLOOR), H, { high: '#8d7bb0', low: '#352c5c' });
  d.svg.append(
    bands(W, H),
    land(0), pool(0, 199, 108, FLOOR, 142), person(100, FLOOR, '#7d6ca6'),
    land(201), sheetCloud(flat(201, 404, 76), flat(201, 404, 128), 0.7), person(300, FLOOR),
    line(314, 196, 314, 132, INK.ink, 1.3, { 'stroke-dasharray': '3 4' }), LOOK.ink(309, 148, 'cloud base', { anchor: 'end' }),
    line(200, 0, 200, H, '#ffffff', 2.4),
    LOOK.ink(12, 26, 'Fog', { as: 'title' }), LOOK.ink(12, 43, 'its base is on the ground:'), LOOK.ink(12, 58, 'you are inside the cloud'),
    LOOK.ink(212, 26, 'Stratus', { as: 'title' }), LOOK.ink(212, 43, 'the same layer, lifted:'), LOOK.ink(212, 58, 'a gray ceiling'),
  );
  return { node: d.node };
};

// What the reader should work out: the Sun clears fog from the bottom up, by
// way of the ground, so it passes through being stratus.
export const burnOffDiagram: FigureFactory = () => {
  const [W, H, FLOOR, P] = [400, 296, 176, 400 / 3];
  const d = LOOK.still(W, H);
  const words: [string, string[]][] = [['Dawn', ['fog: chilled air', 'at its dew point,', 'on the ground']], ['Mid-morning', ['stratus: the Sun', 'warms the ground;', 'its base goes first']], ['Late morning', ['gone: the air is', 'warmer than its', 'dew point again']]];
  const skies = ['#e8c9cf', '#cfdcf2', '#b6d2f3'];
  const suns: Pt[] = [[20, 72], [32, 36], [P / 2, 24]];
  const panel = (i: number): SVGElement[] => {
    const x0 = i * P;
    const sky = blend([0, 0, 0, FLOOR], [[0, ['#c5bfe6', '#b9cff2', '#9cc2f0'][i]], [1, ['#f6cdbb', '#f3e3e4', '#e6eefa'][i]]], true);
    const [sx, sy] = [x0 + suns[i][0], suns[i][1]];
    return [
      sky.node, svg('rect', { x: x0, y: 0, width: P + 1, height: H, fill: skies[i] }), svg('rect', { x: x0, y: 0, width: P + 1, height: FLOOR + 10, fill: sky.fill }),
      svg('circle', { cx: sx, cy: sy, r: 20, fill: '#ffe2a0', opacity: 0.5 }), svg('circle', { cx: sx, cy: sy, r: 11, fill: '#fff0c2', stroke: '#f0b14c', 'stroke-width': 1.6 }),
      landform(valley(x0, x0 + P, 82, FLOOR), 200, { high: ['#8d7bb0', '#9782ae', '#a98ba8'][i], low: '#4a3d6b' }),
      ...(i === 0 ? [pool(x0, x0 + P, 82, FLOOR, 110)] : []),
      ...(i === 1 ? [sheetCloud(flat(x0, x0 + P, 64), flat(x0, x0 + P, 100), 0.6), ...[-26, 0, 26].map((q) => gust(x0 + P / 2 + q, FLOOR - 8 - Math.abs(q) * 0.3, x0 + P / 2 + q, 112, COL.parcel, 6))] : []),
      ...(i === 2 ? [[26, 78, 22], [94, 68, 18]].map(([x, y, r]) => sheetCloud(along(x0 + x - r, x0 + x + r, (q) => y - 6 * Math.cos(((q - x0 - x) / r) * 1.5), 3), along(x0 + x - r, x0 + x + r, () => y + 1, 3), 0.1, 0.9)) : []),
    ];
  };
  d.svg.append(
    ...[0, 1, 2].flatMap(panel), svg('rect', { x: 0, y: 199, width: W, height: H - 199, fill: '#2c2458' }),
    ...[P, 2 * P].map((x) => line(x, 0, x, H, '#ffffff', 2.2)),
    ...words.flatMap(([t, lines], i) => [LOOK.cream(i * P + 9, 220, t, { as: 'title' }), ...lines.map((s, k) => LOOK.cream(i * P + 9, 240 + k * 15, s))]),
  );
  return { node: d.node };
};
