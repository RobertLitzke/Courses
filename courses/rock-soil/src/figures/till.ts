// Lesson 4, What the glaciers left: the order of the Puget Lowland's glacial
// deposits (a still), and a garden bed through a Seattle year over shallow
// till, deeper till or outwash gravel, with a raised bed as the remedy.

import { svg } from 'didactics/dom';
import { label, line, redraw, small, still } from 'didactics/draw';
import { COL, figure, frame, pick, slider, wrapped } from './kit';

const W = 400;

/** Stones in a till: scattered, of every size. */
const stones = (x: number, y: number, w: number, h: number, n: number, seed = 1) =>
  Array.from({ length: n }, (_, i) => {
    const k = (i * 7919 + seed * 104729) % 1000;
    const r = 1.5 + (k % 7) * (k % 3 === 0 ? 1.2 : 0.5);
    return svg('ellipse', { cx: x + ((k * 37) % w), cy: y + ((k * 53) % h), rx: r * 1.3, ry: r, fill: '#45403a', opacity: 0.8 });
  });

/** Gravel in beds: rounded stones of one size per bed. */
const gravelBeds = (x: number, y: number, w: number, h: number) => {
  const out: SVGElement[] = [];
  for (let row = 0, yy = y + 4; yy < y + h; row++, yy += 7) {
    const r = row % 3 === 0 ? 1.2 : 2.6;
    for (let xx = x + (row % 2) * 4 + 3; xx < x + w; xx += r * 3.2) out.push(svg('circle', { cx: xx, cy: yy, r, fill: row % 3 === 0 ? COL.sand : COL.gravel, opacity: 0.8 }));
  }
  return out;
};

// ---- The order of the deposits (still) --------------------------------------------------------------

export const sectionStill = () => {
  const s = still(W, 234);
  const parts: SVGElement[] = [];
  const X = 20;
  const Wd = 250;
  // Advance outwash (Esperance Sand), till over it, recessional outwash in a valley cut into the till.
  parts.push(svg('rect', { x: X, y: 120, width: Wd, height: 80, fill: COL.sandPale }));
  for (let i = 0; i < 6; i++) parts.push(line(X, 130 + i * 12, X + Wd, 128 + i * 12, COL.sand, 0.7));
  parts.push(svg('path', { d: `M${X},60 L${X + Wd},60 L${X + Wd},120 L${X},120 Z`, fill: COL.till }));
  parts.push(...stones(X, 64, Wd, 52, 70));
  // A valley in the till, floored with recessional outwash.
  parts.push(svg('path', { d: `M${X + 140},60 Q${X + 175},104 ${X + 230},60 Z`, fill: '#e6dcc4' }));
  parts.push(...gravelBeds(X + 152, 62, 66, 22));
  // Topsoil.
  parts.push(svg('rect', { x: X, y: 48, width: Wd, height: 12, fill: COL.organic, opacity: 0.55 }));
  parts.push(line(X, 48, X + Wd, 48, COL.organic, 2));
  // Labels.
  const lx = X + Wd + 10;
  parts.push(
    small(lx, 76, 'Recessional outwash', { bold: true }), small(lx, 88, 'sand and gravel, about', { soft: true }), small(lx, 100, '16,000 years ago', { soft: true }),
    line(X + 200, 74, lx - 4, 74, COL.soft, 0.6),
    small(lx, 118, 'Till (hardpan)', { bold: true }), small(lx, 130, 'unsorted, packed by ice', { soft: true }),
    line(X + 100, 112, lx - 4, 114, COL.soft, 0.6),
    small(lx, 160, 'Advance outwash', { bold: true }), small(lx, 172, 'the Esperance Sand', { soft: true }),
  );
  // The two soils.
  parts.push(
    label(X + 60, 26, 'Alderwood soil', { anchor: 'middle', bold: true }), small(X + 60, 40, 'loam over till', { anchor: 'middle', soft: true }),
    line(X + 60, 44, X + 60, 58, COL.ink, 1),
    label(X + 186, 26, 'Everett soil', { anchor: 'middle', bold: true }), small(X + 186, 40, 'gravel on outwash', { anchor: 'middle', soft: true }),
    line(X + 186, 44, X + 186, 58, COL.ink, 1),
  );
  parts.push(...wrapped(X, 212, 'Not to scale: the till is commonly a few metres to tens of metres thick.', 70, { soft: true }, 11));
  s.svg.append(...parts);
  return { node: s.node };
};

// ---- A bed through a Seattle year -------------------------------------------------------------------

/** Months from October, with Seattle's average rain and a garden's water use (mm). */
export const MONTHS = [
  { name: 'October', rain: 90, use: 30 },
  { name: 'November', rain: 165, use: 12 },
  { name: 'December', rain: 150, use: 8 },
  { name: 'January', rain: 140, use: 10 },
  { name: 'February', rain: 105, use: 18 },
  { name: 'March', rain: 95, use: 35 },
  { name: 'April', rain: 70, use: 60 },
  { name: 'May', rain: 50, use: 90 },
  { name: 'June', rain: 40, use: 110 },
  { name: 'July', rain: 18, use: 130 },
  { name: 'August', rain: 22, use: 115 },
  { name: 'September', rain: 38, use: 75 },
] as const;

export const GROUNDS = [
  { name: 'Till at 60 cm', till: 60, store: 1.2 },
  { name: 'Till at 100 cm', till: 100, store: 1.2 },
  { name: 'Outwash gravel', till: null, store: 0.6 },
] as const;

/** Centimetres of soil above the till that are saturated in month `m` (a model: what the till and sideways seepage can't carry away stands in the soil). */
export function perched(ground: number, m: number): number {
  const g = GROUNDS[ground];
  if (g.till === null) return 0;
  const { rain, use } = MONTHS[m];
  return Math.max(0, Math.min(g.till, (rain - use - 40) / 3));
}

/** The depth of a vegetable's root zone, cm from the top of the bed: at most 60, and not into the till. */
export const rootZone = (ground: number, bed: number) => Math.min(60, bed + (GROUNDS[ground].till ?? 60));

/** Water the root zone holds for plants, mm, with a raised bed of `bed` cm of good soil on top. */
export function stored(ground: number, bed: number): number {
  const zone = rootZone(ground, bed);
  return Math.min(bed, zone) * 1.6 + Math.max(0, zone - bed) * GROUNDS[ground].store;
}

/** Days a full root zone lasts in month `m` without rain or watering. */
export function daysToDry(ground: number, bed: number, m: number): number {
  const net = Math.max(0.1, (MONTHS[m].use - MONTHS[m].rain) / 30);
  return stored(ground, bed) / net;
}

/** Centimetres of the root zone (bed plus native soil above the water) that hold air in month `m`. */
export function airyRoots(ground: number, bed: number, m: number): number {
  const g = GROUNDS[ground];
  const top = g.till === null ? 60 : g.till - perched(ground, m);
  return Math.min(rootZone(ground, bed), bed + Math.max(0, top));
}

export const perchedFigure = figure(['remedy'], (_ctx, t) => {
  const f = frame(W, 262, 3);
  const g = svg('g');
  f.svg.append(g);
  let ground = 0;
  let m = 2;
  let bed = 0;
  let drowned = false;
  let saved = false;
  const X = 40;
  const GROUND = 96; // y of the native ground surface
  const px = 1.15; // pixels per cm
  const paint = () => {
    const gr = GROUNDS[ground];
    const parts: SVGElement[] = [];
    const w = 160;
    // Raised bed.
    if (bed > 0) {
      parts.push(svg('rect', { x: X + 20, y: GROUND - bed * px, width: w - 40, height: bed * px, fill: '#5a4330' }));
      parts.push(svg('rect', { x: X + 14, y: GROUND - bed * px - 2, width: 6, height: bed * px + 2, fill: '#8a6a44' }), svg('rect', { x: X + w - 20, y: GROUND - bed * px - 2, width: 6, height: bed * px + 2, fill: '#8a6a44' }));
    }
    // Native soil and what lies below.
    const deep = 130; // cm drawn below the ground
    if (gr.till === null) {
      parts.push(svg('rect', { x: X, y: GROUND, width: w, height: deep * px, fill: '#e6dcc4' }));
      parts.push(...gravelBeds(X, GROUND + 4, w, deep * px - 6));
    } else {
      parts.push(svg('rect', { x: X, y: GROUND, width: w, height: gr.till * px, fill: '#8a6c4c' }));
      parts.push(svg('rect', { x: X, y: GROUND + gr.till * px, width: w, height: (deep - gr.till) * px, fill: COL.till }));
      parts.push(...stones(X, GROUND + gr.till * px + 3, w, (deep - gr.till) * px - 6, 40, 3));
      parts.push(small(X + w + 6, GROUND + gr.till * px + 14, 'dense till', { bold: true }));
      const h = perched(ground, m);
      if (h > 0) {
        parts.push(svg('rect', { x: X, y: GROUND + (gr.till - h) * px, width: w, height: h * px, fill: COL.water, opacity: 0.55 }));
        if (h > 12) parts.push(small(X + 6, GROUND + (gr.till - h / 2) * px + 4, 'perched water', { fill: '#ffffff', bold: true }));
      }
    }
    parts.push(line(X - 10, GROUND, X + w + 10, GROUND, COL.organic, 2));
    // Roots: a plant whose roots fill the root zone, drawn dark where they sit in water.
    const plantTop = GROUND - bed * px;
    const zone = rootZone(ground, bed);
    const airy = airyRoots(ground, bed, m);
    parts.push(svg('path', { d: `M${X + w / 2},${plantTop} c-8,-20 -22,-26 -30,-24 M${X + w / 2},${plantTop} c8,-22 20,-28 30,-26 M${X + w / 2},${plantTop} l0,-30`, stroke: COL.good, 'stroke-width': 3, fill: 'none' }));
    for (const dx of [-30, -14, 0, 14, 30]) {
      const yEnd = plantTop + zone * px * (0.75 + Math.abs(dx) / 140);
      const yWet = plantTop + airy * px;
      parts.push(line(X + w / 2, plantTop, X + w / 2 + dx, Math.min(yEnd, yWet), '#e8dcc0', 1.6));
      if (yEnd > yWet) parts.push(line(X + w / 2 + dx * ((yWet - plantTop) / (yEnd - plantTop)), yWet, X + w / 2 + dx, yEnd, COL.bad, 1.6));
    }
    // Depth ticks.
    for (const d of [0, 50, 100]) parts.push(small(X - 14, GROUND + d * px + 4, `${d}`, { anchor: 'end', soft: true }));
    parts.push(small(X - 14, GROUND + 130 * px, 'cm', { anchor: 'end', soft: true }));
    // The year's rain and water use, the month picked.
    const bx = 260;
    parts.push(small(bx, 20, 'Each month, mm:', { soft: true }), small(bx, 32, 'rain', { fill: COL.water, bold: true }), small(bx + 32, 32, 'water used', { fill: COL.good, bold: true }));
    MONTHS.forEach((mo, i) => {
      const x = bx + i * 11;
      parts.push(svg('rect', { x, y: 112 - mo.rain * 0.4, width: 4.5, height: mo.rain * 0.4, fill: COL.water, opacity: i === m ? 1 : 0.4 }));
      parts.push(svg('rect', { x: x + 4.5, y: 112 - mo.use * 0.4, width: 4.5, height: mo.use * 0.4, fill: COL.good, opacity: i === m ? 1 : 0.4 }));
      parts.push(small(x + 4.5, 124, mo.name[0], { anchor: 'middle', soft: i !== m, bold: i === m }));
    });
    parts.push(label(bx, 148, MONTHS[m].name, { bold: true }));
    parts.push(small(bx, 164, bed ? `raised bed ${bed} cm` : 'no raised bed', { soft: true }));
    redraw(g, ...parts);
    const wet = zone - airy;
    const summer = MONTHS[m].use > MONTHS[m].rain + 20;
    if (summer) {
      const days = daysToDry(ground, bed, m);
      f.readout.textContent = `In ${MONTHS[m].name} plants use more water than falls. A well-watered root zone here holds about ${Math.round(stored(ground, bed))} mm, enough for about ${Math.round(days)} days without rain or watering.` + (gr.till === null ? ' Gravel holds little.' : '');
    } else if (wet > 2) {
      drowned = true;
      f.readout.textContent = `${MONTHS[m].name}: rain arrives faster than the dense till can pass it, and water stands in the bottom ${Math.round(wet)} cm of a ${Math.round(zone)} cm root zone. Roots there have no air.`;
    } else {
      f.readout.textContent = `${MONTHS[m].name}: ${gr.till === null ? 'the rain drains straight down through the gravel, and the whole root zone holds air.' : bed ? `the perched water sits below the bed, and all ${Math.round(zone)} cm of the root zone holds air.` : 'the soil above the till is wet but not saturated, and the roots have air.'}`;
      if (drowned && bed > 0 && gr.till !== null && perched(ground, m) > 0) saved = true;
    }
    if (saved) t.done();
  };
  const which = pick(GROUNDS.map((x) => x.name), ground, (i) => { ground = i; paint(); });
  const ms = slider('Month', 0, 11, 1, m, (v) => MONTHS[v].name, (v) => { m = v; paint(); }, 'water');
  const bs = slider('Raised bed', 0, 45, 15, bed, (v) => (v ? `${v} cm` : 'none'), (v) => { bed = v; paint(); }, 'organic');
  f.controls.append(which.node, ms.node, bs.node);
  paint();
  return f.node;
});
