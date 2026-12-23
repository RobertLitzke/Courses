// Stills about the night and the ground that no lesson uses now: molecules warm
// and cold, day and night, why the ground grows colder than the air, why warm
// air is lighter, and a valley inversion.

import { svg } from 'didactics/dom';
import { arrow, heading, line, polyline, small, still, wavy } from './draw';
import { COL, type FigureFactory } from './kit';

// ---- Molecules, warm and cold -----------------------------------------------

export const moleculesDiagram: FigureFactory = () => {
  const d = still(400, 200);
  const warm: [number, number, number][] = [[40, 60, 0.3], [90, 50, 2.4], [150, 70, 4.2], [60, 110, 5.5], [120, 115, 1.2], [170, 125, 3.3], [35, 155, 1.9], [100, 160, 4.9], [155, 165, 0.8]];
  // The same nine molecules on both sides: seven stuck in a droplet, two still loose.
  const cluster: [number, number][] = [];
  for (let row = -1; row <= 1; row++) {
    const n = 3 - Math.abs(row);
    for (let i = 0; i < n; i++) cluster.push([300 + (i - (n - 1) / 2) * 11, 115 + row * 9.5]);
  }
  const strays: [number, number, number][] = [[235, 60, 0.6], [370, 160, 4.4]];
  const mol = (x: number, y: number) => svg('circle', { cx: x, cy: y, r: 5, fill: COL.dew });
  d.svg.append(
    svg('rect', { x: 0, y: 0, width: 200, height: 200, fill: COL.warmSide }),
    svg('rect', { x: 200, y: 0, width: 200, height: 200, fill: COL.air }),
    heading(100, 22, 'Warm: fast molecules bounce apart'),
    heading(300, 22, 'Cold: slow molecules stick'),
    ...warm.map(([x, y, a]) => arrow(x, y, x + 24 * Math.cos(a), y + 24 * Math.sin(a), COL.parcel, 1.5)),
    ...warm.map(([x, y]) => mol(x, y)),
    ...strays.map(([x, y, a]) => arrow(x, y, x + 16 * Math.cos(a), y + 16 * Math.sin(a), COL.cold, 1.5)),
    ...strays.map(([x, y]) => mol(x, y)),
    svg('circle', { cx: 300, cy: 115, r: 21, fill: 'none', stroke: COL.dew, 'stroke-width': 1, 'stroke-dasharray': '3 3' }),
    ...cluster.map(([x, y]) => mol(x, y)),
    small(100, 190, 'They stay apart as vapour', { anchor: 'middle' }),
    small(300, 190, 'They clump into a droplet', { anchor: 'middle' }),
  );
  return { node: d.node };
};

// ---- Day and night at the ground --------------------------------------------

export const dayNightDiagram: FigureFactory = () => {
  const d = still(400, 210);
  const ground = 160;
  const stars: [number, number][] = [[226, 22], [262, 48], [300, 18], [340, 40], [380, 24], [236, 76], [372, 84]];
  d.svg.append(
    svg('rect', { x: 0, y: 0, width: 200, height: ground, fill: COL.sky }),
    svg('rect', { x: 200, y: 0, width: 200, height: ground, fill: '#2b2843' }),
    ...stars.map(([x, y]) => svg('circle', { cx: x, cy: y, r: 1.3, fill: '#fff' })),
    svg('circle', { cx: 34, cy: 30, r: 14, fill: COL.sun }),
    ...[60, 92, 124].map((x) => arrow(x - 18, 34, x, ground - 4, COL.sun, 3)),
    ...[150, 176].map((x) => wavy(x, ground - 4, 70, COL.warm, 1.2)),
    small(196, 64, 'infrared out', { anchor: 'end', fill: COL.parcel }),
    small(56, 22, 'sunlight in', { fill: COL.sunInk }),
    svg('rect', { x: 200, y: ground - 30, width: 200, height: 30, fill: COL.cold, opacity: 0.55 }),
    ...[222, 266, 310].map((x) => wavy(x, ground - 4, 20, COL.warm, 2)),
    small(394, 100, 'infrared out', { anchor: 'end', fill: COL.warm }),
    small(388, ground - 18, 'coldest air pools', { anchor: 'end', fill: '#fff' }),
    small(388, ground - 6, 'at the bottom', { anchor: 'end', fill: '#fff' }),
    svg('rect', { x: 0, y: ground, width: 400, height: 50, fill: COL.ground }),
    heading(100, ground + 18, 'Day: more in than out', { fill: '#fff' }),
    small(100, ground + 32, 'The ground warms.', { anchor: 'middle', fill: '#fff' }),
    heading(300, ground + 18, 'Night: only out', { fill: '#fff' }),
    small(300, ground + 32, 'The ground cools, and chills', { anchor: 'middle', fill: '#fff' }),
    small(300, ground + 44, 'the air resting on it.', { anchor: 'middle', fill: '#fff' }),
  );
  return { node: d.node };
};

// ---- The ground out-radiates the air ---------------------------------------

export const radiatorsDiagram: FigureFactory = () => {
  const d = still(400, 230);
  const ground = 176;
  const stars: [number, number][] = [[176, 24], [228, 44], [262, 16], [300, 40], [352, 22], [384, 54], [20, 60]];
  // A few molecules of air, far apart; only a couple of them give off a little infrared.
  const air: [number, number][] = [[30, 150], [74, 96], [118, 140], [176, 112], [212, 158], [222, 64], [62, 164], [270, 128], [128, 72]];
  const blades = Array.from({ length: 40 }, (_, i) => 4 + i * 10);
  const tick = (y: number) => line(280, y, 288, y, '#fff', 1);
  d.svg.append(
    svg('rect', { x: 0, y: 0, width: 400, height: ground, fill: '#2b2843' }),
    ...stars.map(([x, y]) => svg('circle', { cx: x, cy: y, r: 1.3, fill: '#fff' })),
    ...air.map(([x, y]) => svg('circle', { cx: x, cy: y, r: 2.4, fill: '#bdb6d6' })),
    ...[[74, 96], [212, 158]].map(([x, y]) => wavy(x + 6, y, y - 22, COL.warm, 1)),
    small(8, 112, 'clear air: thin and', { fill: '#fff' }),
    small(8, 125, 'see-through, it barely', { fill: '#fff' }),
    small(8, 138, 'glows at all', { fill: '#fff' }),
    // The ground's infrared goes straight through the air and away.
    ...[150, 196, 242].map((x) => wavy(x, ground - 4, 8, COL.warm, 2.4)),
    small(140, 22, 'the ground’s infrared', { anchor: 'end', fill: COL.warm }),
    small(140, 35, 'passes straight out', { anchor: 'end', fill: COL.warm }),
    svg('rect', { x: 0, y: ground, width: 400, height: 230 - ground, fill: COL.ground }),
    ...blades.map((x) => line(x, ground, x + 2, ground - 7, '#cfe0f6', 1.4)),
    // Temperatures on a still, clear night, a little before dawn.
    line(284, 70, 284, ground, '#fff', 1),
    tick(80), tick(140), tick(ground - 2),
    small(292, 78, 'head height', { fill: '#fff' }),
    small(292, 91, 'about 4 °C', { fill: COL.cold }),
    small(292, 138, 'knee height', { fill: '#fff' }),
    small(292, 151, 'about 2 °C', { fill: COL.cold }),
    small(292, ground - 12, 'grass: 0 °C, frost', { fill: COL.subzero, bold: true }),
    heading(200, ground + 20, 'The ground radiates far better than the air', { fill: '#fff' }),
    small(200, ground + 36, 'so it cools first, then chills the air touching it.', { anchor: 'middle', fill: '#fff' }),
  );
  return { node: d.node };
};

// ---- Warm air is lighter ----------------------------------------------------

export const densityDiagram: FigureFactory = () => {
  const d = still(400, 220);
  let seed = 5;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const box = (ox: number, n: number, len: number, color: string): SVGElement[] => {
    const out: SVGElement[] = [svg('rect', { x: ox, y: 40, width: 150, height: 120, rx: 6, fill: '#ffffff', stroke: COL.ink, 'stroke-width': 1.5 })];
    for (let i = 0; i < n; i++) {
      const x = ox + 12 + rnd() * 126;
      const y = 52 + rnd() * 96;
      const a = rnd() * Math.PI * 2;
      out.push(arrow(x, y, x + len * Math.cos(a), y + len * Math.sin(a), color, 1.2), svg('circle', { cx: x, cy: y, r: 3, fill: COL.ink }));
    }
    return out;
  };
  d.svg.append(
    svg('rect', { x: 0, y: 0, width: 400, height: 220, fill: '#f3eff6' }),
    heading(100, 24, 'Warm: fast, fewer'),
    heading(300, 24, 'Cold: slow, more'),
    ...box(25, 9, 22, COL.parcel),
    ...box(225, 20, 14, COL.cold),
    small(100, 180, 'Each fast molecule hits hard, so', { anchor: 'middle' }),
    small(100, 193, 'fewer are needed to push back:', { anchor: 'middle' }),
    small(100, 206, 'lighter, so it rises', { bold: true, anchor: 'middle', fill: COL.parcel }),
    small(300, 180, 'Slow molecules hit gently, so', { anchor: 'middle' }),
    small(300, 193, 'it takes more of them:', { anchor: 'middle' }),
    small(300, 206, 'heavier, so it sinks', { bold: true, anchor: 'middle', fill: COL.coldInk }),
  );
  return { node: d.node };
};

// ---- An inversion on a still morning ----------------------------------------

export const inversionDiagram: FigureFactory = () => {
  const d = still(400, 230);
  const ground = 206;
  const lid = 92;
  const hills = 'M0,120 L40,128 Q130,240 220,132 L262,122 L262,230 L0,230 Z';
  // Smoke climbs from the chimney, then flattens out under the warm layer.
  const smoke: [number, number, number][] = [[128, 150, 4], [127, 140, 5], [127, 132, 7], [129, 118, 8], [128, 104, 8], [142, 98, 8], [158, 99, 8], [176, 98, 8], [196, 99, 7], [114, 98, 8], [98, 99, 7], [80, 98, 6]];
  // The profile on the right: colder going up, except through the warm layer.
  const gy = (h: number) => ground - h;
  d.svg.append(
    svg('rect', { x: 0, y: 0, width: 262, height: ground, fill: COL.air }),
    svg('rect', { x: 0, y: lid - 20, width: 262, height: 20, fill: COL.warm, opacity: 0.25 }),
    svg('rect', { x: 0, y: lid, width: 262, height: ground - lid, fill: COL.cold, opacity: 0.28 }),
    svg('path', { d: hills, fill: COL.ground }),
    svg('rect', { x: 118, y: 170, width: 22, height: 16, fill: '#e8d9c0' }),
    svg('polygon', { points: '114,171 129,160 144,171', fill: '#9b6b52' }),
    svg('rect', { x: 125, y: 156, width: 5, height: 12, fill: '#9b6b52' }),
    ...smoke.map(([x, y, r]) => svg('circle', { cx: x, cy: y, r, fill: '#a9a3b4', opacity: 0.5 })),
    small(6, lid - 26, 'warmer layer above: the lid', { fill: COL.warmInk }),
    small(6, lid + 14, 'smoke rises, then spreads flat', { soft: true }),
    small(6, 200, 'coldest, heaviest air pools in the bottom', { fill: '#fff' }),
    heading(130, 18, 'A still morning in a valley'),
    // The profile.
    svg('rect', { x: 262, y: 0, width: 138, height: ground, fill: '#f6f2ea' }),
    svg('rect', { x: 262, y: ground, width: 138, height: 230 - ground, fill: COL.ground }),
    svg('rect', { x: 0, y: ground, width: 262, height: 230 - ground, fill: COL.ground }),
    line(272, 30, 272, ground, COL.ink, 1),
    polyline([[290, ground], [362, lid], [318, 30]], COL.env, 2.4),
    line(262, lid, 400, lid, COL.grid, 1, { 'stroke-dasharray': '3 3' }),
    heading(331, 18, 'Temperature'),
    small(306, gy(4), 'cold at the ground', { fill: COL.coldInk }),
    small(318, gy(78), 'warmer', { anchor: 'end', fill: COL.env }),
    small(318, gy(66), 'going up', { anchor: 'end', fill: COL.env }),
    small(326, 56, 'then colder', { soft: true, anchor: 'end' }),
    small(326, 68, 'as usual', { soft: true, anchor: 'end' }),
    small(396, 222, 'warmer →', { anchor: 'end', fill: '#fff' }),
    small(270, 222, 'height ↑', { fill: '#fff' }),
  );
  return { node: d.node };
};
