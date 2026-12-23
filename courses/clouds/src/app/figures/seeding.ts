// Figures about seeding that no lesson uses now: why ice wins, silver iodide
// posing as ice, and which agent works where.

import { makeRng } from 'didactics/rng';
import { svg } from 'didactics/dom';
import { arrow, flake, heading, line, note, points, still } from './draw';
import { COL, deg, type FigureFactory } from './kit';

// ---- Why ice wins -----------------------------------------------------------

/** A cloud droplet: a white ball with a teal rim. */
const droplet = (x: number, y: number, r: number) => svg('circle', { cx: x, cy: y, r, fill: '#ffffff', stroke: COL.dew, 'stroke-width': 1.2 });

export const iceStealDiagram: FigureFactory = () => {
  const d = still(400, 210);
  const stage = (cx: number, n: string, minutes: string, eaten: number, fall: number) => {
    const cy = 100;
    const parts: SVGElement[] = [svg('rect', { x: cx - 62, y: 34, width: 124, height: 134, rx: 8, fill: COL.air })];
    const rng = makeRng(4);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + rng() * 0.4;
      const r = 34 + rng() * 14;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r * 0.9;
      const dr = 6.5 * Math.cbrt(Math.max(0, 1 - eaten));
      if (dr > 0.8) parts.push(droplet(x, y, dr));
      if (eaten < 1 && dr > 0.8) {
        // Vapour leaving the droplet for the crystal.
        const k1 = 0.35;
        const k2 = 0.62;
        parts.push(arrow(x + (cx - x) * k1, y + (cy - y) * k1, x + (cx - x) * k2, y + (cy - y) * k2, COL.dew, 1.1));
      }
    }
    const size = 5 + 17 * Math.sqrt(eaten);
    parts.push(flake(cx, cy + fall, size, COL.ice, 2.2));
    if (fall) parts.push(arrow(cx + 26, cy + fall - 14, cx + 26, cy + fall + 10, COL.ice, 1.6));
    parts.push(
      svg('circle', { cx: cx - 50, cy: 46, r: 8, fill: COL.ink }),
      heading(cx - 50, 50, n, { fill: '#fff' }),
      note(cx + 56, 50, minutes, { bold: true, anchor: 'end' }),
    );
    return svg('g', {}, ...parts);
  };
  d.svg.append(
    svg('rect', { x: 0, y: 0, width: 400, height: 210, fill: COL.paper }),
    heading(200, 18, 'One crystal among supercooled droplets, at −10 °C'),
    stage(68, '1', 'start', 0.05, 0),
    stage(200, '2', '5 minutes', 0.5, 0),
    stage(332, '3', '15 minutes', 1, 34),
    note(68, 182, 'droplets (liquid)', { anchor: 'middle', fill: COL.dew }),
    note(68, 194, 'and one ice crystal', { anchor: 'middle', fill: COL.ice }),
    note(200, 182, 'vapour leaves the droplets', { anchor: 'middle', fill: COL.dew }),
    note(200, 194, 'and freezes onto the ice', { anchor: 'middle', fill: COL.dew }),
    note(332, 182, 'droplets gone; the crystal', { anchor: 'middle', fill: COL.ice }),
    note(332, 194, 'is heavy enough to fall', { anchor: 'middle', fill: COL.ice }),
  );
  return { node: d.node };
};

// ---- Silver iodide looks like ice -------------------------------------------

export const latticeDiagram: FigureFactory = () => {
  const d = still(400, 250);
  const hexGrid = (cx: number, cy: number, s: number, a: string, b: string | null) => {
    const out: SVGElement[] = [];
    for (let row = -2; row <= 2; row++) {
      for (let col = -2; col <= 2; col++) {
        const x = cx + (col + (row % 2 ? 0.5 : 0)) * s;
        const y = cy + row * s * 0.866;
        if (Math.abs(x - cx) > 2.6 * s) continue;
        const alt = b && (row + col) % 2 !== 0;
        out.push(svg('circle', { cx: x, cy: y, r: 5, fill: alt ? b! : a }));
      }
    }
    // One six-sided ring outlined.
    const ring = [[1, 0], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1]].map(([c, r]) => [cx + (c + (r % 2 ? 0.5 : 0)) * s, cy + r * s * 0.866]);
    out.push(svg('polygon', { points: points(ring), fill: 'none', stroke: COL.ink, 'stroke-width': 1.6 }));
    return out;
  };
  const square = (cx: number, cy: number, s: number) => {
    const out: SVGElement[] = [];
    for (let row = -2; row <= 2; row++) for (let col = -2; col <= 2; col++) out.push(svg('circle', { cx: cx + col * s, cy: cy + row * s, r: (row + col) % 2 ? 4 : 6, fill: (row + col) % 2 ? COL.dust : '#c8c2b6' }));
    out.push(svg('rect', { x: cx - s, y: cy - s, width: s, height: s, fill: 'none', stroke: COL.ink, 'stroke-width': 1.6 }));
    return out;
  };
  const key = (x: number, y: number, fill: string, r: number, text: string) => svg('g', {}, svg('circle', { cx: x, cy: y - 3, r, fill }), note(x + 8, y, text));
  // Spacing, as bars: the difference drawn ten times bigger than it is.
  const sp = (y: number, w: number, color: string, text: string) => svg('g', {}, svg('rect', { x: 120, y, width: w, height: 7, fill: color }), note(124 + w, y + 7, text));
  d.svg.append(
    svg('rect', { x: 0, y: 0, width: 400, height: 250, fill: COL.paper }),
    heading(200, 16, 'Looking straight down on one flat layer of each crystal'),
    heading(68, 36, 'Ice'),
    ...hexGrid(68, 96, 21, COL.ice, null),
    key(30, 150, COL.ice, 4, 'water molecule'),
    heading(200, 36, 'Silver iodide'),
    ...hexGrid(200, 96, 21.3, '#a0a6b0', '#7a5ca3'),
    key(158, 150, '#a0a6b0', 4, 'silver'),
    key(206, 150, '#7a5ca3', 4, 'iodine'),
    heading(332, 36, 'Salt'),
    ...square(332, 96, 21),
    key(292, 150, '#c8c2b6', 5, 'chlorine'),
    key(346, 150, COL.dust, 3.5, 'sodium'),
    note(68, 170, 'six-sided', { bold: true, anchor: 'middle' }),
    note(200, 170, 'six-sided, nearly the same size', { bold: true, anchor: 'middle' }),
    note(332, 170, 'square: the wrong shape', { bold: true, anchor: 'middle' }),
    note(10, 194, 'spacing,', { soft: true }),
    note(10, 206, 'gap drawn ×10:', { soft: true }),
    sp(186, 120, COL.ice, 'ice 0.452 nm'),
    sp(198, 139, '#7a5ca3', 'silver iodide 0.459 nm (+1.5%)'),
    note(200, 230, 'A supercooled droplet freezes on whatever looks enough like ice. Salt is a fine speck', { soft: true, anchor: 'middle' }),
    note(200, 242, 'for droplets to form on (Lesson 1), but useless for starting ice.', { soft: true, anchor: 'middle' }),
  );
  return { node: d.node };
};

// ---- Which agent works where ------------------------------------------------

export const agentRangeDiagram: FigureFactory = () => {
  const d = still(400, 200);
  const x0 = 96;
  const x1 = 384;
  const xOf = (c: number) => x0 + (-c / 45) * (x1 - x0);
  const bar = (y: number, name: string, from: number, to: number, color: string, says: string, fade?: number) => svg('g', {},
    note(x0 - 6, y + 4, name, { bold: true, anchor: 'end' }),
    fade != null ? svg('rect', { x: xOf(from), y: y - 7, width: xOf(fade) - xOf(from), height: 14, rx: 3, fill: color, opacity: 0.35 }) : null as unknown as SVGElement,
    svg('rect', { x: xOf(fade ?? from), y: y - 7, width: xOf(to) - xOf(fade ?? from), height: 14, rx: 3, fill: color }),
    note(xOf(fade ?? from) + 6, y + 4, says, { bold: true, fill: '#fff' }),
  );
  d.svg.append(
    svg('rect', { x: 0, y: 0, width: 400, height: 200, fill: COL.paper }),
    heading(200, 18, 'What starts ice, by the cloud’s temperature'),
    svg('rect', { x: xOf(-38), y: 30, width: x1 - xOf(-38), height: 132, fill: COL.subzero, opacity: 0.6 }),
    bar(46, 'dry ice', 0, -45, COL.ice, 'works at any temperature below 0 °C'),
    bar(76, 'silver iodide', -5, -45, '#7a5ca3', 'below −5 °C; strong below −10', -10),
    bar(106, 'natural specks', -12, -38, COL.dust, '', -25),
    note(xOf(-12) + 6, 110, 'few, then plenty by −25 °C', { bold: true, fill: COL.ink }),
    note(x0, 128, 'pale: works only weakly', { soft: true }),
    note(xOf(-38) - 4, 136, 'below −38 °C, the cloud', { bold: true, anchor: 'end', fill: COL.ice }),
    note(xOf(-38) - 4, 148, 'freezes by itself →', { anchor: 'end', fill: COL.ice }),
    line(x0, 166, x1, 166, COL.ink, 1),
    ...[0, -5, -10, -20, -30, -40].map((c) => note(xOf(c), 180, deg(c), { soft: true, anchor: 'middle' })),
    note(200, 196, 'Above 0 °C nothing works: there is no supercooled water to freeze.', { soft: true, anchor: 'middle' }),
  );
  return { node: d.node };
};
