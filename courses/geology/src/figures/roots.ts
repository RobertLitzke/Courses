// Lesson 5: the range that was worn down to its roots, so that Barrow could
// walk across rock from 24 km down.

import { svg } from 'didactics/dom';
import { line, polyline, redraw } from 'didactics/draw';
import { blend } from '../../../../models/diagram-art/src/tone';
import { T0, ZONES, type Zone } from './barrow';
import { COL, figure, player, slider } from './kit';
import { bed, INK, LOOK } from './look';
import { arrow, FILL, measure } from './pieces';

// A cross-section across the belt, true to scale (heights and depths in km),
// run as a timeline from 490 million years ago to today. Islands meet the
// continent, the edge thickens and pushes a root into the mantle, the buried
// mud is heated into Barrow's zones, and then weather and rivers wear the top
// away while the light crust floats up, so ever deeper rock reaches the surface.

/** Crust and mantle densities, g/cm³: unloading the top lifts the column by RHO_C / RHO_M of what was removed. */
const RHO_C = 2.8;
const RHO_M = 3.3;
const LIFT = RHO_C / RHO_M;
/** Normal crust, km thick; the range's height at its highest, km; how much rock is gone from its crest by today, km. */
const CRUST = 35;
const PEAK = 5;
const WORN = 27;
/** The marked rock: how deep below the highest surface it grew kyanite, km. */
const MARKED = 24;

/** Each zone's top as depth below the range's highest surface, km, at 25 °C per km: ZONES' temperatures over again. */
const ZONE_DEPTH = ZONES.slice(1).map((z) => (z.from - T0) / 25);
/** How thick the buried muds become in the middle of the belt, km. */
const MUD_DEEP = 30;

const RW = 400;
const RH = 322;
const KM = 2.6;
const ZY = (z: number) => 92 - z * KM;
const COLS = 100;
const XS = Array.from({ length: COLS + 1 }, (_, i) => i / COLS);
const RX = (x: number) => x * RW;

/** How much of the range stands over each place, 0 to 1: a bulge centered on the belt. */
const CORE = 0.6;
const belt = (x: number) => {
  const u = (x - CORE) / 0.33;
  return Math.abs(u) >= 1 ? 0 : Math.cos((Math.PI / 2) * u);
};

/** The timeline: slider positions 0 to 1000 to millions of years ago, slower where most happens. */
const STOPS: [number, number][] = [[0, 490], [150, 475], [350, 465], [450, 455], [850, 380], [1000, 0]];
function maOf(pos: number): number {
  for (let i = 1; i < STOPS.length; i++) {
    const [p1, t1] = STOPS[i];
    const [p0, t0] = STOPS[i - 1];
    if (pos <= p1) return t0 + ((pos - p0) / (p1 - p0)) * (t1 - t0);
  }
  return 0;
}

const smooth = (a: number) => a * a * (3 - 2 * a);
const clamp01 = (a: number) => Math.max(0, Math.min(1, a));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

interface Section {
  /** By column: the ground or seafloor, the base of the crust, the top and bottom of the muds, km above sea level. */
  top: number[];
  moho: number[];
  mudTop: number[];
  mudBot: number[];
  /** How far the islands have come, 0 to 1, and how far the squeeze has gone. */
  near: number;
  squeeze: number;
  /** How hot the buried muds have grown, 0 to 1 (zones fade in). */
  heat: number;
  /** Rock gone from the crest, km. */
  worn: number;
  /** Red sandstone on the lowland beside the range, km thick at its edge. */
  sand: number;
  /** The marked rock, km above sea level. */
  marked: number;
}

const MARGIN = 0.8;

/** The section before the collision: continent on the left, its muddy margin, then the sea and the islands coming. */
function before(near: number): Omit<Section, 'near' | 'squeeze' | 'heat' | 'worn' | 'sand' | 'marked'> {
  const arc = 1.06 - 0.2 * near;
  const top: number[] = [];
  const moho: number[] = [];
  const mudTop: number[] = [];
  const mudBot: number[] = [];
  for (const x of XS) {
    const ocean = smooth(clamp01((x - MARGIN) / 0.04));
    const lump = Math.max(0, 1 - ((x - arc) / 0.06) ** 2);
    top.push(mix(0, -4, ocean) + lump * 5.5);
    moho.push(mix(-CRUST, -11, ocean) - lump * 16);
    const mud = 3 * smooth(clamp01((x - 0.32) / 0.2)) * (1 - ocean);
    mudTop.push(0);
    mudBot.push(-mud);
  }
  return { top, moho, mudTop, mudBot };
}

/** The section at a moment, in millions of years ago. */
function sectionAt(ma: number): Section {
  const near = clamp01((490 - ma) / 15);
  const squeeze = smooth(clamp01((475 - ma) / 10));
  const heat = clamp01((468 - ma) / 12);
  const worn = ma >= 465 ? 0 : WORN * (1 - Math.exp(-(465 - ma) / 25));
  const sand = 1.6 * clamp01((425 - ma) / 30);
  const a = before(near);
  const top: number[] = [];
  const moho: number[] = [];
  const mudTop: number[] = [];
  const mudBot: number[] = [];
  XS.forEach((x, i) => {
    const b = belt(x);
    const e = worn * b;
    const high = PEAK * b;
    // At the height of the range: crust floating on the mantle (Airy), the muds stacked 30 km deep.
    const mTop = high - (1 - LIFT) * e;
    const mMoho = -CRUST - (RHO_C / (RHO_M - RHO_C)) * mTop;
    const muds = a.mudBot[i] < 0 || x > MARGIN ? MUD_DEEP * b : 0;
    top.push(mix(a.top[i], mTop, squeeze));
    moho.push(mix(a.moho[i], mMoho, squeeze));
    mudTop.push(mix(a.mudTop[i], Math.min(mTop, high + LIFT * e), squeeze));
    mudBot.push(mix(a.mudBot[i], Math.min(mTop, high - muds + LIFT * e), squeeze));
  });
  const c = Math.round(CORE * COLS);
  const markedThen = -1.5;
  const markedNow = Math.min(top[c], PEAK - MARKED + LIFT * worn);
  return { top, moho, mudTop, mudBot, near, squeeze, heat, worn, sand, marked: mix(markedThen, markedNow, squeeze) };
}

const area = (upper: number[], lower: number[], fill: string, extra: Record<string, string | number> = {}) =>
  svg('polygon', {
    points: [...XS.map((x, i) => `${RX(x).toFixed(1)},${ZY(upper[i]).toFixed(1)}`), ...XS.map((x, i) => `${RX(x).toFixed(1)},${ZY(lower[i]).toFixed(1)}`).reverse()].join(' '),
    fill,
    ...extra,
  });

const MANTLE = COL.mantle;
const CRUST_FILL = '#bdb3a4';
const MUD = '#8b7a66';
const SAND = '#b4553a';

/** A zone's color, strong enough for a thin strip and a small swatch. */
const zoneFill = (z: Zone) => blend(z.color, INK, 0.06);
const lineOf = (zs: number[]): [number, number][] => XS.map((x, i) => [RX(x), ZY(zs[i])]);

function drawSection(s: Section): SVGElement[] {
  const parts: SVGElement[] = [];
  const floor = XS.map(() => -76);
  parts.push(area(s.moho, floor, MANTLE));
  // Water wherever the crust lies below sea level.
  parts.push(area(XS.map(() => 0), s.top.map((z) => Math.min(0, z)), FILL.water));
  parts.push(bed(lineOf(s.top), lineOf(s.moho), CRUST_FILL, 5, 0.8));
  parts.push(area(s.mudTop, s.mudBot, MUD, { opacity: 0.75 }));
  // Barrow's zones, set by depth below the highest surface and carried up with the rock as it rises.
  if (s.heat > 0) {
    ZONES.slice(1).forEach((z, k) => {
      const d0 = ZONE_DEPTH[k];
      const d1 = k + 1 < ZONE_DEPTH.length ? ZONE_DEPTH[k + 1] : MUD_DEEP;
      const at = (d: number) => XS.map((x, i) => {
        const b = belt(x);
        const z0 = PEAK * b - Math.min(d, MUD_DEEP * b) + LIFT * s.worn * b;
        return Math.max(s.mudBot[i], Math.min(s.top[i], z0));
      });
      parts.push(area(at(d0), at(d1), zoneFill(z), { opacity: s.heat }));
    });
  }
  if (s.sand > 0) {
    const sandTop = XS.map((x, i) => s.top[i] + s.sand * smooth(clamp01((0.3 - x) / 0.12)));
    parts.push(area(sandTop, s.top, SAND));
  }
  parts.push(polyline(lineOf(s.top), INK, 1.6));
  parts.push(polyline(lineOf(s.moho), INK, 1.2, { opacity: 0.6 }));
  // Where the surface stood at its highest, once the wearing down has begun.
  if (s.worn > 0.5) parts.push(polyline(XS.map((x) => [RX(x), ZY(PEAK * belt(x))]), INK, 1.2, { 'stroke-dasharray': '4 4' }));
  return parts;
}

function labelsFor(s: Section): SVGElement[] {
  const out: SVGElement[] = [];
  const c = Math.round(CORE * COLS);
  const RED = LOOK.deep(COL.heat);
  out.push(LOOK.ink(10, ZY(-70), 'mantle'), LOOK.ink(10, ZY(-20), 'crust'));
  // A scale: heights and distances are the same.
  out.push(measure(392, ZY(0), ZY(-20), INK, 1.3), LOOK.soft(385, ZY(-10) + 4, '20 km', { anchor: 'end' }));
  if (s.squeeze < 0.5) {
    out.push(LOOK.ink(RX(0.36), ZY(-3) + 16, 'mud and sand', { anchor: 'middle' }));
    out.push(LOOK.ink(392, ZY(5.5) - 8, 'volcanic islands', { anchor: 'end', color: RED }));
    if (s.near < 1) out.push(arrow(RX(0.97 - 0.2 * s.near), ZY(-26), RX(0.85 - 0.2 * s.near), ZY(-26), LOOK.deep(COL.pressure), 2.6));
  }
  if (s.squeeze > 0.6) {
    out.push(LOOK.ink(RX(CORE), ZY(s.moho[c]) - 8, 'root', { anchor: 'middle' }));
    if (s.worn > 0.5) out.push(LOOK.soft(392, ZY(PEAK * belt(0.88)) - 8, 'highest surface', { anchor: 'end' }));
  }
  if (s.sand > 0.6) out.push(LOOK.ink(8, ZY(s.top[0]) - 9, 'red sandstone', { color: '#8c3d27' }));
  // The marked rock.
  const y = ZY(s.marked);
  const [lx, ly] = [RX(CORE) - 58, ZY(PEAK) - 9];
  out.push(line(lx + 10, ly + 3, RX(CORE) - 4, y - 4, INK, 1.3), svg('circle', { cx: RX(CORE), cy: y, r: 5.5, fill: COL.heat, stroke: '#ffffff', 'stroke-width': 1.6 }));
  out.push(LOOK.ink(lx, ly, 'this rock', { anchor: 'middle', color: RED, edge: LOOK.paper[0] }));
  return out;
}

/** What lies at the surface along the section, as a strip over it: the zones a walk across the belt would cross, as on Barrow's map. */
function surfaceStrip(s: Section): SVGElement[] {
  if (s.worn < 0.5) return [];
  const y = 38;
  const out: SVGElement[] = [LOOK.ink(8, y + 10, 'at the surface')];
  const w = RW / COLS;
  XS.forEach((x, i) => {
    if (i === COLS) return;
    const b = belt(x + 0.5 / COLS);
    const d = s.worn * b;
    let fill = CRUST_FILL;
    if (x < 0.3 && s.sand > 0.2) fill = SAND;
    else if (b > 0 && d < MUD_DEEP * b) {
      const k = ZONE_DEPTH.filter((z) => d >= z).length;
      fill = k === 0 ? MUD : zoneFill(ZONES[k]);
    }
    if (RX(x) >= 100) out.push(svg('rect', { x: RX(x), y, width: w + 0.4, height: 12, fill }));
  });
  return out;
}

function legend(heat: number): SVGElement[] {
  if (heat <= 0) return [];
  return [svg('g', { opacity: heat.toFixed(2) }, ...ZONES.slice(1).flatMap((z, k) => {
    const [x, y] = [100 + (k % 3) * 100, 13 + Math.floor(k / 3) * 16];
    return [svg('rect', { x, y: y - 9, width: 12, height: 11, rx: 2, fill: zoneFill(z), stroke: INK, 'stroke-width': 0.5 }), LOOK.soft(x + 17, y + 1, z.name, { color: INK })];
  }), LOOK.soft(8, 14, 'grew here')), ];
}

function timeline(ma: number): SVGElement[] {
  const y = RH - 24;
  const X = (pos: number) => 10 + (pos / 1000) * (RW - 20);
  const pos = (() => {
    for (let i = 1; i < STOPS.length; i++) {
      const [p1, t1] = STOPS[i];
      const [p0, t0] = STOPS[i - 1];
      if (ma >= t1) return p0 + ((t0 - ma) / (t0 - t1)) * (p1 - p0);
    }
    return 1000;
  })();
  const phases: [number, number, string, string][] = [[0, 150, 'islands', COL.pressure], [150, 450, 'collision', COL.heat], [450, 1000, 'wearing down', COL.mud]];
  return [
    svg('rect', { x: 0, y: y - 9, width: RW, height: 40, fill: LOOK.paper[1] }),
    ...phases.flatMap(([a, b, says, color]) => [
      svg('rect', { x: X(a) + 1, y: y - 3, width: X(b) - X(a) - 2, height: 6, rx: 3, fill: color, opacity: pos >= a ? 0.85 : 0.35 }),
      LOOK.soft((X(a) + X(b)) / 2, y + 17, says, { anchor: 'middle', color: INK }),
    ]),
    svg('circle', { cx: X(pos), cy: y, r: 6, fill: INK, stroke: '#ffffff', 'stroke-width': 1.4 }),
  ];
}

function sayRoots(ma: number, s: Section): string {
  const when = ma < 0.5 ? 'Today' : `${Math.round(ma)} million years ago`;
  if (ma > 475) return `${when}. A chain of volcanic islands rides toward the edge of the continent on the ocean floor. Mud and sand lie on the continent's sunken margin.`;
  if (ma > 465) return `${when}. The islands jam against the continent. Its edge crumples and thickens, pushing the muds down into the crust and a root of light crust down into the mantle, as a loaded barge sinks deeper.`;
  if (s.worn < 2) return `${when}. The range stands about ${PEAK} km high on a root reaching ${Math.round(-s.moho[Math.round(CORE * COLS)])} km down. Buried 20 km and more, the mud warms and recrystallizes into Barrow's zones: the deeper, the hotter.`;
  const c = Math.round(CORE * COLS);
  const high = s.top[c];
  const below = s.top[c] - s.marked;
  const rock = below < 0.3
    ? 'The marked rock, which grew kyanite 24 km down, is now at the surface.'
    : `The marked rock, which grew kyanite ${MARKED} km down, is ${below.toFixed(0)} km below the surface.`;
  if (ma < 0.5) return `Today. About ${Math.round(s.worn)} km of rock has gone from the crest, yet hills about ${high.toFixed(0)} km high remain, on a shallow root. Walking in from the edge you cross every zone in turn, as Barrow did. ${rock}`;
  return `${when}. Weather and rivers have taken ${Math.round(s.worn)} km off the crest, but the peaks are only ${(PEAK - high).toFixed(1)} km lower: as the load comes off, the light crust floats up and the root shrinks. ${rock}`;
}

// What it is for: working out how a rock from 24 km down can lie at the surface
// under low hills: the top wears off and the light crust floats up under it.
export const rootsFigure = figure(['roots'], (ctx, t) => {
  const f = LOOK.frame(RW, RH, 5);
  f.svg.setAttribute('aria-label', 'A slice through the crust, to scale. Volcanic islands meet a continent, its edge thickens into a range with a deep root, and then the top wears away while the crust floats up, until a rock that grew deep down lies at the surface.');
  const g = svg('g');
  f.svg.append(g);
  let pos = 0;
  const paint = () => {
    const ma = maOf(pos);
    const s = sectionAt(ma);
    redraw(g, ...drawSection(s), ...labelsFor(s), ...legend(s.heat), ...surfaceStrip(s), ...timeline(ma));
    f.readout.textContent = sayRoots(ma, s);
    if (pos >= 1000 && t.goal === 'roots') t.done();
  };
  const ts = slider('Time', 0, 1000, 1, 0, (v) => (v >= 1000 ? 'today' : `${Math.round(maOf(v))} million years ago`), (v) => { pos = v; paint(); }, 'old');
  const play = player(ts, ctx, { seconds: 14 });
  f.controls.append(play.node, ts.node);
  paint();
  return f.node;
});
