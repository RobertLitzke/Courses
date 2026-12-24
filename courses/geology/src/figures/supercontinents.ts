// Lesson 13, The ocean before the Atlantic: the continents through a billion
// years, from the PALEOMAP plate model (paleomap.ts). The North Atlantic
// played back past the Atlantic to the Iapetus Ocean, with its two kinds of
// trilobites; the dip of a compass needle as a record of latitude; the whole
// world from Rodinia to 50 million years ahead; the Wilson cycle; and how fast
// ridges raise the sea.

import { svg } from 'didactics/dom';
import { line as rule, redraw } from 'didactics/draw';
import { COL, figure, guessFirst, player, slider } from './kit';
import { INK, LOOK, SOFT } from './look';
import { FILL } from './pieces';
import {
  AHEAD, OLDEST, PALEOMAP_CREDIT, anchor, between, carried, centreAt, drawn, globeView, km, land, onPlateModel, plateOf,
  rotationAt, worldClip, worldView, WORLD_ASPECT, xyz, type V3,
} from './paleomap';

const SEA = '#cddfe4';
const SHELF_FILL = '#eae4d6';
const LAND_FILL = '#bba27a';
const BLUE = LOOK.deep(COL.water);
const RED = LOOK.deep(COL.heat);
const PURPLE = LOOK.deep(COL.old);

// ---- Grouping plates by how they moved -------------------------------------------------------

type Qt = [number, number, number, number];
const mul = ([a1, b1, c1, d1]: Qt, [a2, b2, c2, d2]: Qt): Qt => [
  a1 * a2 - b1 * b2 - c1 * c2 - d1 * d2, a1 * b2 + b1 * a2 + c1 * d2 - d1 * c2, a1 * c2 - b1 * d2 + c1 * a2 + d1 * b2, a1 * d2 + b1 * c2 - c1 * b2 + d1 * a2,
];
const inv = ([w, x, y, z]: Qt): Qt => [w, -x, -y, -z];
/** Whether plate `p` moved with plate `ref` between `t1` and `t2` million years ago (same motion within `tol` degrees). */
function movedWith(p: number, ref: number, t1: number, t2: number, tol = 10): boolean {
  const a = mul(rotationAt(p, t1), inv(rotationAt(p, t2)));
  const b = mul(rotationAt(ref, t1), inv(rotationAt(ref, t2)));
  const c = Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]);
  return (2 * Math.acos(Math.min(1, c)) * 180) / Math.PI < tol;
}

// ---- The trilobites of Newfoundland, and the ocean before the Atlantic ----------------------------

/** The sides of Iapetus, by which way each plate moved 490 to 430 million years ago. */
const SIDES = [
  { name: 'Laurentia', ref: 'gros_morne', color: COL.young },
  { name: 'Avalonia', ref: 'wales', color: COL.old },
  { name: 'Baltica', ref: 'scania', color: '#b7a9e0' },
] as const;
const sideCache = new Map<number, string | null>();
function sideOf(p: number): string | null {
  if (!sideCache.has(p)) {
    const s = SIDES.find((s) => movedWith(p, plateOf(s.ref), 490, 430));
    sideCache.set(p, s ? s.color : null);
  }
  return sideCache.get(p) ?? null;
}

/** Where the two kinds of Cambrian trilobites are found. */
const OLENELLUS = ['gros_morne', 'nw_scotland'];
const PARADOXIDES = ['newfoundland_e', 'boston', 'wales', 'scania'];

export const iapetusFigure = figure(['iapetus'], (ctx, t) => {
  const W = 400;
  const H = 256;
  const END_H = 304;
  const f = LOOK.frame(W, END_H, 4);
  f.svg.setAttribute('aria-label', 'The North Atlantic region on a globe, its lands colored by the side of the old Iapetus Ocean they moved with, and marks where two kinds of trilobites are found.');
  return onPlateModel(t, f, () => {
    const g = svg('g');
    const clipId = `iapetus-clip-${Math.random().toString(36).slice(2, 8)}`;
    f.svg.append(svg('defs', {}, svg('clipPath', { id: clipId }, svg('rect', { x: 0, y: 0, width: W, height: H }))), g);
    g.setAttribute('clip-path', `url(#${clipId})`);
    const over = svg('g');
    f.svg.append(over);
    const START = 0;
    const END = 500;
    let ma = 0;
    const paint = () => {
      const mid = between(anchor('gros_morne', ma), anchor('newfoundland_e', ma), 0.5);
      const view = globeView(W / 2, H / 2 + 6, 300, mid);
      const parts: SVGElement[] = [svg('rect', { x: 0, y: 0, width: W, height: H, fill: SEA })];
      const names: SVGElement[] = [];
      // Lines of latitude, every 15°.
      for (let lat = -75; lat <= 75; lat += 15) {
        const pts: V3[] = [];
        for (let lon = -180; lon <= 180; lon += 3) pts.push(xyz(lon, lat));
        const ps = pts.map(view.at);
        let d = '';
        ps.forEach(([x, y, front], i) => { if (front) d += `${i && ps[i - 1][2] ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`; });
        parts.push(svg('path', { d, fill: 'none', stroke: lat === 0 ? '#9fb7c6' : '#fff', 'stroke-width': lat === 0 ? 1.2 : 0.8, 'stroke-dasharray': lat === 0 ? '5 3' : '' }));
        if (lat === 0) {
          const vis = ps.filter((p) => p[2] && p[0] > 10 && p[0] < W - 60 && p[1] > 20 && p[1] < H - 10);
          if (vis.length) names.push(LOOK.soft(vis[vis.length - 1][0], vis[vis.length - 1][1] - 5, 'equator', { edge: SEA }));
        }
      }
      // Shelf, then land, coloured by the side of Iapetus each piece was on.
      const groups = new Map<string, { land: V3[][]; shelf: V3[][] }>();
      const add = (key: string, kind: 'land' | 'shelf', pts: V3[]) => {
        if (!groups.has(key)) groups.set(key, { land: [], shelf: [] });
        groups.get(key)![kind].push(pts);
      };
      for (const s of carried(land(), ma)) add(sideOf(s.p) ?? LAND_FILL, 'land', s.pts);
      for (const [key, v] of groups) {
        parts.push(svg('path', { d: view.rings(v.land), fill: key, stroke: INK, 'stroke-width': 0.4, 'stroke-opacity': 0.5, 'fill-opacity': key === LAND_FILL ? 0.75 : 0.95 }));
      }
      parts.push(...names);
      // The trilobites.
      const mark = (name: string, kind: 'o' | 'p') => {
        const [x, y, front] = view.at(anchor(name, ma));
        if (!front) return [];
        return kind === 'o'
          ? [svg('circle', { cx: x, cy: y, r: 6, fill: '#fff', stroke: INK, 'stroke-width': 2 })]
          : [svg('rect', { x: x - 5, y: y - 5, width: 10, height: 10, fill: INK, stroke: '#fff', 'stroke-width': 1.4, transform: `rotate(45 ${x} ${y})` })];
      };
      for (const n of OLENELLUS) parts.push(...mark(n, 'o'));
      for (const n of PARADOXIDES) parts.push(...mark(n, 'p'));
      // Names that move with their land.
      const name = (where: string, text: string, color: string, dy = 0) => {
        const [x, y, front] = view.at(anchor(where, ma));
        return front && x > 30 && x < W - 30 && y > 30 && y < H - 30 ? [LOOK.ink(x, y + dy, text, { anchor: 'middle', color, edge: '#fffaf0' })] : [];
      };
      parts.push(
        ...name('laurentia', ma > 300 ? 'Laurentia' : 'North America', INK),
        ...name('baltica', ma > 300 ? 'Baltica' : 'Europe', INK, 18),
        ...name('africa', ma > 300 ? 'Gondwana' : 'Africa', INK),
      );
      if (ma > 445) {
        const [x, y, front] = view.at(between(anchor('gros_morne', ma), anchor('newfoundland_e', ma)));
        if (front) parts.push(LOOK.ink(x, y, 'Iapetus Ocean', { as: 'title', anchor: 'middle', color: BLUE, edge: SEA }));
      } else if (ma < 170) {
        const [x, y, front] = view.at(between(anchor('newfoundland_e', ma), anchor('wales', ma)));
        if (front) parts.push(LOOK.ink(x, y + 34, 'Atlantic', { as: 'title', anchor: 'middle', color: BLUE, edge: SEA }));
      }
      const [ky, ky2] = [H + 21, H + 41];
      const box = (x: number, y: number, fill: string, text: string) => [svg('rect', { x, y: y - 10, width: 14, height: 11, rx: 2, fill }), LOOK.soft(x + 19, y, text, { color: INK })];
      over.replaceChildren(
        rule(0, H, W, H, INK, 1.2),
        svg('circle', { cx: 18, cy: ky - 4, r: 6, fill: '#fff', stroke: INK, 'stroke-width': 2 }), LOOK.soft(31, ky, 'Olenellus trilobites', { color: INK }),
        svg('rect', { x: 13, y: ky2 - 9, width: 10, height: 10, fill: INK, transform: `rotate(45 18 ${ky2 - 4})` }), LOOK.soft(31, ky2, 'Paradoxides trilobites', { color: INK }),
        ...box(190, ky, SIDES[0].color, 'Laurentia'), ...box(296, ky, SIDES[1].color, 'Avalonia'), ...box(190, ky2, SIDES[2].color, 'Baltica'),
        LOOK.ink(12, 24, ma < 0.5 ? 'Today' : `${Math.round(ma)} million years ago`, { as: 'title', edge: SEA }),
      );
      redraw(g, ...parts);
      const width = km(anchor('gros_morne', ma), anchor('newfoundland_e', ma));
      const atlantic = km(anchor('newfoundland_e', ma), anchor('wales', ma));
      f.readout.textContent = ma < 1
        ? 'Today. Western Newfoundland and northwest Scotland (orange) hold Olenellus trilobites; eastern Newfoundland, Boston, Wales and Sweden (purple) hold Paradoxides. Run the clock back.'
        : ma < 190
          ? `${Math.round(ma)} million years ago. The Atlantic narrows as it is run back: Newfoundland is now ${Math.round(atlantic / 100) * 100} km from Wales.`
          : ma < 425
            ? `${Math.round(ma)} million years ago. The Atlantic has closed. Newfoundland lies against Ireland and Britain, all one continent, and the two kinds of trilobite sit side by side.`
            : ma < 445
              ? `${Math.round(ma)} million years ago. Laurentia, Avalonia and Baltica are colliding. The squeezed rock between them is rising into the Caledonian mountains of Scotland and Norway and the northern Appalachians.`
              : `${Math.round(ma)} million years ago. An ocean about ${Math.round(width / 100) * 100} km wide, Iapetus, separates the two halves of Newfoundland. Olenellus lives on the shelves of Laurentia, Paradoxides on the far side, near Gondwana and Baltica.`;
      if (ma >= 490 && t.goal === 'iapetus') t.done();
    };
    const ts = slider('Time', START, END, 1, 0, (v) => (v < 1 ? 'today' : `${v} million years ago`), (v) => { ma = v; paint(); }, 'heat');
    f.controls.append(player(ts, ctx, { seconds: 16 }).node, ts.node);
    paint();
    guessFirst(t, f, {
      ask: 'Western Newfoundland’s trilobites match Scotland’s northwest; eastern Newfoundland’s match Wales. Run the clock back 500 million years. Once the Atlantic has closed, what do you expect next?',
      options: ['Nothing more changes', 'An older ocean opens', 'The island splits'],
      answer: 1, reveal: 'done', sliders: [ts],
      after: () => paint(),
    });
    const credit = document.createElement('p');
    credit.className = 'map-credit';
    credit.textContent = PALEOMAP_CREDIT;
    f.node.append(credit);
  });
});

// ---- A compass needle records latitude ------------------------------------------------------------

/** Field dip for a latitude (degrees, down positive), for a dipole: tan I = 2 tan latitude. */
const dipAt = (lat: number) => (Math.atan(2 * Math.tan((lat * Math.PI) / 180)) * 180) / Math.PI;
/** The Deccan lavas: latitude now, and the dip frozen into them (north end up). */
const DECCAN_NOW = 19;
const DECCAN_THEN = -28;
const DECCAN_DIP = Math.round(dipAt(DECCAN_THEN));

export const dipFigure = figure(['deccan'], (ctx, t) => {
  void ctx;
  const W = 400;
  const H = 268;
  const f = LOOK.frame(W, H, 4);
  f.svg.setAttribute('aria-label', 'Left, the globe with its magnetic field lines and a compass needle at a chosen latitude. Right, the same needle against the level ground, beside the direction frozen into the Deccan lavas.');
  const g = svg('g');
  const field = svg('g', { 'clip-path': 'url(#dip-left)' });
  f.svg.append(svg('defs', {}, svg('clipPath', { id: 'dip-left' }, svg('rect', { x: 0, y: 0, width: 208, height: H }))), field, g);
  const cx = 96;
  const cy = 134;
  const R = 66;
  let lat = DECCAN_NOW;
  // Field lines of a dipole: r = L cos² latitude.
  const lines: SVGElement[] = [];
  for (const L of [1.25, 1.6, 2.2, 3.2]) {
    for (const side of [1, -1]) {
      let d = '';
      for (let a = -80; a <= 80; a += 2) {
        const r = R * L * Math.cos((a * Math.PI) / 180) ** 2;
        if (r < R) continue;
        const x = cx + side * r * Math.cos((a * Math.PI) / 180);
        const y = cy - r * Math.sin((a * Math.PI) / 180);
        d += `${d ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
      }
      lines.push(svg('path', { d, fill: 'none', stroke: LOOK.deep(COL.pressure), 'stroke-width': 1, opacity: 0.5 }));
    }
  }
  field.append(...lines);
  const needle = (x: number, y: number, len: number, dip: number, tilt: number, color: string, w = 3) => {
    // Along the ground (tilted by `tilt` radians, the local horizontal), north to the left as drawn on the globe's right side.
    const a = tilt + (dip * Math.PI) / 180;
    const dx = Math.cos(a) * len;
    const dy = Math.sin(a) * len;
    return [
      svg('line', { x1: x, y1: y, x2: x - dx, y2: y - dy, stroke: '#a3a7aa', 'stroke-width': w, 'stroke-linecap': 'round' }),
      svg('line', { x1: x + dx, y1: y + dy, x2: x, y2: y, stroke: color, 'stroke-width': w, 'stroke-linecap': 'round' }),
    ];
  };
  const paint = () => {
    const I = dipAt(lat);
    const a = (lat * Math.PI) / 180;
    const px = cx + R * Math.cos(a);
    const py = cy - R * Math.sin(a);
    // Big dial on the right: the ground level, the needle now, and the lava's needle.
    const bx = 304;
    const by = 140;
    const L = 62;
    const match = Math.abs(lat - DECCAN_THEN) <= 2;
    redraw(g,
      svg('circle', { cx, cy, r: R, fill: '#e6e2d8', stroke: INK, 'stroke-width': 1.3 }),
      svg('line', { x1: cx, y1: cy - R - 12, x2: cx, y2: cy + R + 12, stroke: SOFT, 'stroke-width': 1, 'stroke-dasharray': '3 3' }),
      LOOK.ink(cx, cy - R - 17, 'N', { anchor: 'middle' }),
      LOOK.ink(cx, cy + R + 26, 'S', { anchor: 'middle' }),
      svg('line', { x1: cx - R, y1: cy, x2: cx + R, y2: cy, stroke: SOFT, 'stroke-width': 1 }),
      LOOK.soft(cx - R + 5, cy - 5, 'equator'),
      svg('circle', { cx: px, cy: py, r: 4.6, fill: COL.heat, stroke: '#fff', 'stroke-width': 1.2 }),
      ...(() => {
        // The needle beside the point: north end along the field, north and (in the north) down.
        const ii = (I * Math.PI) / 180;
        const ux = Math.cos(ii) * -Math.sin(a) + Math.sin(ii) * -Math.cos(a);
        const uy = Math.cos(ii) * -Math.cos(a) + Math.sin(ii) * Math.sin(a);
        const nx = px + Math.cos(a) * 20;
        const ny = py - Math.sin(a) * 20;
        return [
          svg('line', { x1: nx, y1: ny, x2: nx - ux * 14, y2: ny - uy * 14, stroke: '#a3a7aa', 'stroke-width': 3.4, 'stroke-linecap': 'round' }),
          svg('line', { x1: nx, y1: ny, x2: nx + ux * 14, y2: ny + uy * 14, stroke: COL.heat, 'stroke-width': 3.4, 'stroke-linecap': 'round' }),
        ];
      })(),
      // The dial: the ground at that place, laid level.
      svg('rect', { x: 214, y: by, width: 180, height: 84, fill: COL.landCrust, opacity: 0.45 }),
      rule(214, by, 394, by, INK, 1.6),
      LOOK.soft(218, by - 7, '← north'),
      LOOK.soft(390, by + 16, 'ground', { anchor: 'end' }),
      ...needle(bx, by, L, -DECCAN_DIP, Math.PI, COL.old, 9).map((n) => { n.setAttribute('opacity', '0.5'); return n; }),
      ...needle(bx, by, L, -I, Math.PI, COL.heat, 4),
      svg('circle', { cx: bx, cy: by, r: 4, fill: INK }),
      LOOK.ink(212, 24, `${Math.abs(lat)}°${lat === 0 ? '' : lat > 0 ? ' N' : ' S'}: needle ${Math.abs(I) < 1 ? 'is level' : `points ${Math.abs(Math.round(I))}° ${I > 0 ? 'down' : 'up'}`}`, { color: RED }),
      LOOK.ink(212, 42, `Deccan lava: ${Math.abs(DECCAN_DIP)}° up`, { color: PURPLE }),
      LOOK.soft(304, by + 100, 'colored end: points north', { anchor: 'middle' }),
      LOOK.soft(304, by + 116, 'tan(dip) = 2 × tan(latitude)', { anchor: 'middle' }),
    );
    f.readout.textContent = match
      ? `At ${Math.abs(lat)}° S the north end of the needle points ${Math.abs(Math.round(I))}° up, as it does in the lava. The Deccan lavas cooled about ${Math.abs(DECCAN_THEN)}° south of the equator, some ${Math.round(((DECCAN_NOW - DECCAN_THEN) * 111.2) / 100) * 100} km south of where they are now.`
      : `At ${Math.abs(lat)}° ${lat >= 0 ? 'north' : 'south'} the field ${Math.abs(I) < 2 ? 'runs level' : `dips ${Math.abs(Math.round(I))}° ${I > 0 ? 'into the ground' : 'out of the ground'}`}${lat === DECCAN_NOW ? ', as it does in India today' : ''}. Find the latitude where the needle lies along the lava’s.`;
    if (match && t.goal === 'deccan') t.done();
  };
  const s = slider('Latitude', -80, 80, 1, DECCAN_NOW, (v) => (v === 0 ? '0°' : `${Math.abs(v)}° ${v > 0 ? 'N' : 'S'}`), (v) => { lat = v; paint(); }, 'heat');
  f.controls.append(s.node);
  paint();
  guessFirst(t, f, {
    ask: `The Deccan lavas lie at ${DECCAN_NOW}° N, where a compass needle now dips ${Math.round(dipAt(DECCAN_NOW))}° into the ground. The magnetism frozen into them points ${Math.abs(DECCAN_DIP)}° up out of it. Where did they cool?`,
    options: ['About where they are now', 'On the equator', 'South of the equator'],
    answer: 2, reveal: 'done', sliders: [s],
    after: () => paint(),
  });
  return f.node;
});

// ---- A billion years of continents ---------------------------------------------------------------------

interface Tag { text: string; from: number; to: number; at: (ma: number, lon0: number) => V3 | 'off' | [number, number]; kind: 'land' | 'sea' | 'event' }
const at = (name: string) => (ma: number) => anchor(name, ma);
const mid = (a: string, b: string, k = 0.5) => (ma: number) => between(anchor(a, ma), anchor(b, ma), k);
/** A point out in the open ocean, `dlon` degrees from the map's middle (screen-fixed). */
const open = (dlon: number, lat: number) => (_ma: number, _lon0: number): [number, number] => [dlon, lat];

const TAGS: Tag[] = [
  { text: 'Rodinia', from: 1000, to: 760, at: at('laurentia'), kind: 'land' },
  { text: 'Mirovia', from: 1000, to: 760, at: open(150, -5), kind: 'sea' },
  { text: 'Grenville mountains', from: 1000, to: 960, at: at('grenville'), kind: 'event' },
  { text: 'Laurentia', from: 740, to: 420, at: at('laurentia'), kind: 'land' },
  { text: 'Gondwana', from: 580, to: 340, at: at('africa'), kind: 'land' },
  { text: 'Baltica', from: 560, to: 430, at: at('baltica'), kind: 'land' },
  { text: 'Siberia', from: 560, to: 300, at: at('siberia'), kind: 'land' },
  { text: 'Iapetus Ocean', from: 560, to: 445, at: mid('gros_morne', 'wales'), kind: 'sea' },
  { text: 'Pan-African mountains', from: 620, to: 540, at: at('east_africa'), kind: 'event' },
  { text: 'Caledonian mountains', from: 440, to: 395, at: at('caledonides'), kind: 'event' },
  { text: 'Rheic Ocean', from: 440, to: 345, at: mid('boston', 'morocco'), kind: 'sea' },
  { text: 'Appalachians', from: 330, to: 270, at: at('appalachians'), kind: 'event' },
  { text: 'Urals', from: 300, to: 255, at: at('urals'), kind: 'event' },
  { text: 'Pangaea', from: 320, to: 190, at: mid('atlas', 'africa', 0.75), kind: 'land' },
  { text: 'Panthalassa', from: 340, to: 180, at: open(-125, -10), kind: 'sea' },
  { text: 'Tethys', from: 280, to: 120, at: mid('arabia', 'china', 0.55), kind: 'sea' },
  { text: 'Siberian Traps', from: 256, to: 246, at: at('siberian_traps'), kind: 'event' },
  { text: 'Atlantic opens', from: 195, to: 165, at: mid('appalachians', 'atlas'), kind: 'event' },
  { text: 'Laurasia', from: 175, to: 70, at: at('greenland'), kind: 'land' },
  { text: 'Gondwana', from: 175, to: 115, at: at('africa'), kind: 'land' },
  { text: 'India', from: 110, to: 40, at: at('india'), kind: 'land' },
  { text: 'Himalaya', from: 48, to: -AHEAD, at: at('himalaya'), kind: 'event' },
  { text: 'Atlantic', from: 120, to: -AHEAD, at: mid('newfoundland_e', 'atlas', 0.5), kind: 'sea' },
  { text: 'Pacific', from: 160, to: -AHEAD, at: open(-150, 5), kind: 'sea' },
  { text: 'Southern Ocean opens', from: 36, to: 24, at: mid('drake_sa', 'drake_an'), kind: 'event' },
];

/** Ice on the map: which pole, down to what latitude, and whether the sea froze too. */
const ICE: { from: number; to: number; south?: number; north?: number; sea?: boolean; name: string }[] = [
  { from: 717, to: 660, south: -10, north: 10, sea: true, name: 'Snowball Earth' },
  { from: 650, to: 635, south: -10, north: 10, sea: true, name: 'Snowball Earth' },
  { from: 450, to: 440, south: -55, name: 'Ordovician ice' },
  { from: 340, to: 260, south: -50, name: 'Gondwana ice' },
  { from: 34, to: -AHEAD, south: -66, name: 'Antarctic ice' },
  { from: 3, to: -AHEAD, north: 62, name: 'Northern ice ages' },
];

/** The timeline under the map. */
const BARS: { row: number; from: number; to: number; text: string; color: string }[] = [
  { row: 0, from: 1000, to: 750, text: 'Rodinia', color: COL.old },
  { row: 0, from: 330, to: 175, text: 'Pangaea', color: COL.heat },
  { row: 1, from: 560, to: 175, text: 'Gondwana', color: COL.young },
  { row: 2, from: 717, to: 635, text: 'Snowball', color: '#8fbad4' },
  { row: 2, from: 450, to: 440, text: '', color: '#8fbad4' },
  { row: 2, from: 340, to: 260, text: '', color: '#8fbad4' },
  { row: 2, from: 34, to: 0, text: '', color: '#8fbad4' },
];
/** The five great mass extinctions, million years ago. */
const EXTINCTIONS = [445, 372, 252, 201, 66];

/** What the readout says, by age: each line holds from its age down to the next one's. */
const STORY: [number, string][] = [
  [1000, 'Rodinia. Most of the land is gathered in one supercontinent, with Laurentia, the core of North America, near its middle. The Grenville mountains, where the last pieces were stitched on, run from Labrador to Texas.'],
  [900, 'Rodinia holds together for a quarter of a billion years. Around it lies a single world ocean, sometimes called Mirovia.'],
  [770, 'Rodinia tears apart. Rifts split it into pieces, and new oceans open between them.'],
  [717, 'Snowball Earth. With much of the land near the equator, ice sheets twice reach the sea in the tropics, 717 to 660 and about 650 to 635 million years ago.'],
  [632, 'The pieces regroup. The southern ones collide into Gondwana, raising the Pan-African mountains. Laurentia drifts on its own, and the Iapetus Ocean opens between it, Baltica and Gondwana.'],
  [539, 'The Cambrian. Animals with shells and skeletons appear, on the warm, shallow shelves around the scattered continents.'],
  [450, 'Gondwana drifts over the South Pole. Ice spreads across it, sea level falls, and the shelves drain: the first of the five great mass extinctions follows, 445 million years ago.'],
  [438, 'Iapetus closes. Baltica and Avalonia collide with Laurentia, raising the Caledonian mountains of Scotland and Norway and the northern Appalachians.'],
  [390, 'The Rheic Ocean narrows as Gondwana closes on the northern continents. The second great extinction comes about 372 million years ago, in the Late Devonian.'],
  [330, 'Pangaea. Gondwana collides with North America and Europe. The Appalachians, the Atlas of Morocco and the mountains of central Europe rise as one long range. Ice covers southern Gondwana (lesson 9), while coal swamps grow along the equator.'],
  [290, 'Siberia and Kazakhstan join from the east, raising the Urals. Nearly all the land is one continent, with a dry interior far from any sea, and one ocean, Panthalassa, covers the rest of the globe.'],
  [256, 'The end of the Permian, 252 million years ago: the Siberian Traps pour out millions of cubic kilometres of basalt, and the worst extinction of all kills most species in the sea.'],
  [245, 'Pangaea at its largest. The Tethys Ocean cuts a wedge into its eastern side.'],
  [201, 'Pangaea splits. Basalt floods out along the rift that becomes the central Atlantic, and a fourth great extinction comes with it, 201 million years ago.'],
  [175, 'Two continents again: Laurasia in the north, Gondwana in the south, with Tethys between them.'],
  [130, 'Gondwana breaks up. The South Atlantic opens (lesson 10), and India sets off north. Ridges spread fast, sea level stands 100 to 250 m above today’s, and shallow seas cover much of the continents.'],
  [66, 'An asteroid hits Mexico 66 million years ago, the fifth great extinction. India is still crossing the ocean toward Asia.'],
  [50, 'India hits Asia. The Himalaya and the Tibetan Plateau rise, and are still rising.'],
  [36, 'Australia and South America pull away from Antarctica. A current now circles it unbroken, and an ice sheet grows over it.'],
  [3, 'North and South America join at Panama. Ice sheets begin to come and go over the northern continents (lessons 15 to 17).'],
  [0, 'Today. Every ocean floor in the figure is younger than about 200 million years; the older ones have gone down trenches. The continents keep the record.'],
  [-5, 'Ahead, if today’s plate motions held: the Atlantic keeps widening, Australia pushes into Southeast Asia, and Africa closes the Mediterranean against Europe. Beyond about 50 million years, nobody can say which ocean will close.'],
];
const storyAt = (ma: number) => STORY.find(([from], i) => ma <= from && (i === STORY.length - 1 || ma > STORY[i + 1][0]))?.[1] ?? STORY[0][1];

export const supercontinentsFigure = figure(['played'], (ctx, t) => {
  const W = 400;
  const MAPW = 388;
  const MAPH = MAPW / WORLD_ASPECT;
  const TOP = 34;
  const TL = TOP + MAPH + 12;
  const H = TL + 98;
  const f = LOOK.frame(W, H, 5);
  f.svg.setAttribute('aria-label', 'A world map of the continents moving through a billion years, over a timeline of the supercontinents, the times of ice and the five great mass extinctions.');
  return onPlateModel(t, f, () => {
    const clipView = worldView(6, TOP, MAPW, 0);
    const clip = worldClip(f.svg, clipView);
    const landClipId = `land-clip-${Math.random().toString(36).slice(2, 8)}`;
    const landClipPath = svg('path', { d: '' });
    f.svg.append(svg('defs', {}, svg('clipPath', { id: landClipId }, landClipPath)));
    const map = svg('g', { 'clip-path': clip });
    const over = svg('g');
    const line = svg('g');
    f.svg.append(map, over, line);
    const START = OLDEST;
    const span = START + AHEAD;
    // Until the guess, only Pangaea shows: the older supercontinent is the answer.
    let open = false;
    let ma = 250;
    // The timeline's scale.
    const tx0 = 78;
    const tx1 = W - 12;
    const tx = (a: number) => tx0 + ((START - a) / span) * (tx1 - tx0);
    const rowY = (r: number) => TL + 8 + r * 16;
    const timeline = (): SVGElement[] => [
      ...['Land', '', 'Ice', 'Extinctions'].map((text, r) => LOOK.soft(8, rowY(r) + 4, text)),
      ...[0, 1, 2, 3].map((r) => rule(tx0, rowY(r) + 8, tx1, rowY(r) + 8, INK, 0.8, { opacity: 0.18 })),
      ...BARS.filter((b) => open || b.text === 'Pangaea').flatMap((b) => [
        svg('rect', { x: tx(b.from), y: rowY(b.row) - 7, width: Math.max(3, tx(b.to) - tx(b.from)), height: 14, rx: 2, fill: b.color, opacity: 0.55 }),
        ...(b.text ? [LOOK.ink(tx(b.from) + 4, rowY(b.row) + 4, b.text, { color: INK })] : []),
      ]),
      ...EXTINCTIONS.map((e) => svg('path', { d: `M${tx(e) - 4},${rowY(3) - 4}l8,8m0,-8l-8,8`, stroke: COL.bad, 'stroke-width': 2.4 })),
      rule(tx0, rowY(3) + 10, tx1, rowY(3) + 10, INK, 1.3),
      ...[1000, 750, 500, 250, 0].flatMap((a) => [rule(tx(a), rowY(3) + 10, tx(a), rowY(3) + 15, INK, 1.2), LOOK.soft(tx(a), rowY(3) + 28, a === 0 ? 'today' : `${a}`, { anchor: 'middle' })]),
      LOOK.soft(8, rowY(3) + 28, 'Myr ago'),
    ];
    const paint = () => {
      const lon0 = centreAt(ma);
      const view = worldView(6, TOP, MAPW, lon0);
      const { shelf, land } = drawn(view.rings, ma);
      landClipPath.setAttribute('d', land);
      const ice = ICE.filter((i) => ma <= i.from && ma >= i.to);
      const cap = (lat: number, pole: 90 | -90) => {
        let d = '';
        for (let lon = -180; lon <= 180; lon += 10) d += `${d ? 'L' : 'M'}${view.ll(lon, lat).map((n) => n.toFixed(1)).join(',')}`;
        // Up one curved edge of the map to the pole and down the other.
        const edge = Array.from({ length: 9 }, (_, k) => lat + ((pole - lat) * (k + 1)) / 9);
        for (const l of edge) d += `L${view.ll(180, l).join(',')}`;
        for (const l of edge.reverse()) d += `L${view.ll(-180, l).join(',')}`;
        return `${d}Z`;
      };
      const iceParts: SVGElement[] = [];
      for (const i of ice) {
        for (const [lat, pole] of [[i.south, -90], [i.north, 90]] as const) {
          if (lat === undefined) continue;
          iceParts.push(svg('path', { d: cap(lat, pole), fill: '#fff', opacity: i.sea ? 0.55 : 0.85, 'clip-path': i.sea ? '' : `url(#${landClipId})` }));
        }
      }
      redraw(map,
        svg('path', { d: view.outline, fill: SEA }),
        ...[-60, -30, 30, 60].map((lat) => svg('path', { d: view.parallel(lat), stroke: '#fff', 'stroke-width': 0.8, fill: 'none' })),
        svg('path', { d: view.parallel(0), stroke: '#7f9fae', 'stroke-width': 1.2, 'stroke-dasharray': '5 3', fill: 'none' }),
        svg('path', { d: shelf, fill: SHELF_FILL }),
        svg('path', { d: land, fill: LAND_FILL }),
        ...iceParts,
        svg('path', { d: land, fill: 'none', stroke: '#8f7853', 'stroke-width': 0.5 }),
      );
      // Names.
      const tags: SVGElement[] = [];
      for (const tag of TAGS) {
        if (ma > tag.from || ma < tag.to) continue;
        const p = tag.at(ma, lon0);
        if (p === 'off') continue;
        const [x, y] = Array.isArray(p) && p.length === 2 ? view.ll(p[0], p[1]) : view.at(p as V3);
        if (x < 8 || x > W - 8 || y < TOP + 4 || y > TOP + MAPH - 2) continue;
        if (tag.kind === 'event') {
          tags.push(
            svg('path', { d: `M${x},${y - 7}l7,11h-14z`, fill: COL.heat, stroke: '#fff', 'stroke-width': 1.2 }),
            LOOK.ink(Math.max(64, Math.min(W - 64, x)), y + 18, tag.text, { anchor: 'middle', color: RED, edge: '#fffaf0' }),
          );
        } else if (tag.kind === 'sea') {
          tags.push(LOOK.soft(Math.max(40, Math.min(W - 40, x)), y, tag.text, { anchor: 'middle', color: BLUE, edge: SEA }));
        } else {
          tags.push(LOOK.ink(x, y, tag.text, { anchor: 'middle', edge: '#fffaf0' }));
        }
      }
      const iceName = ice.length ? ice[ice.length - 1].name : '';
      redraw(over,
        svg('path', { d: view.outline, fill: 'none', stroke: SOFT, 'stroke-width': 1 }),
        ...tags,
        LOOK.ink(12, 24, ma < -0.5 ? `${Math.round(-ma)} million years ahead` : ma < 0.5 ? 'Today' : `${Math.round(ma)} million years ago`, { as: 'title' }),
        iceName ? LOOK.ink(W - 12, 24, iceName, { anchor: 'end', color: BLUE }) : null,
      );
      redraw(line,
        ...timeline(),
        svg('line', { x1: tx(ma), y1: rowY(0) - 9, x2: tx(ma), y2: rowY(3) + 10, stroke: '#ffffff', 'stroke-width': 4 }),
        svg('line', { x1: tx(ma), y1: rowY(0) - 9, x2: tx(ma), y2: rowY(3) + 10, stroke: INK, 'stroke-width': 2 }),
        svg('path', { d: `M${tx(ma) - 6},${rowY(0) - 17}h12l-6,9z`, fill: INK }),
      );
      f.readout.textContent = storyAt(ma);
      if (ma <= 0 && t.goal === 'played') t.done();
    };
    const ts = slider('Time', 0, span, 1, 0, (v) => {
      const a = START - v;
      return a < -0.5 ? `${-a} million years ahead` : a < 0.5 ? 'today' : `${a} million years ago`;
    }, (v) => { ma = START - v; paint(); }, 'heat');
    f.controls.append(player(ts, ctx, { seconds: 40 }).node, ts.node);
    paint();
    guessFirst(t, f, {
      ask: 'Pangaea broke up about 200 million years ago. What do you expect to find before it?',
      options: ['No land at all', 'Scattered continents', 'An earlier supercontinent'],
      answer: 2, reveal: 'lock', sliders: [ts],
      after: () => { open = true; ma = START - Number(ts.input.value); paint(); },
    });
    const credit = document.createElement('p');
    credit.className = 'map-credit';
    credit.textContent = `${PALEOMAP_CREDIT}. Ice and named features simplified.`;
    f.node.append(credit);
  });
});

// ---- The Wilson cycle ---------------------------------------------------------------------------

export const wilsonStill = () => {
  const { node, svg: s } = LOOK.still(400, 424);
  const PW = 124;
  const C = COL.landCrust;
  const OC = COL.oceanCrust;
  // In each panel's own coordinates y is sea level + 8: land tops sit at y - 8, the crust ends by
  // y + 24, the stiff mantle lid that makes up the rest of the plate ends at y + 34, and the hot,
  // solid, slowly creeping mantle fills only what lies below that. Nothing hot shows above ground.
  // Two panels to a row, so every word can be read on a phone.
  const panel = (i: number, title: string, where: string, draw: (x: number, y: number) => SVGElement[], words: readonly [number, number, string, string?][] = []) => {
    const [x, y] = [10 + (i % 2) * 194, 24 + Math.floor(i / 2) * 140];
    const [sx, sy] = [1.5, 1.08];
    const art = svg('g', { transform: `translate(${x} ${y + 46}) scale(${sx} ${sy})` },
      svg('clipPath', { id: 'wilson-panel' }, svg('rect', { x: 0, y: -40, width: PW, height: 100 })),
      svg('rect', { x: 0, y: 34, width: PW, height: 26, fill: COL.mantle }),
      svg('rect', { x: 0, y: 22, width: PW, height: 12, fill: COL.lid }),
      svg('g', { 'clip-path': 'url(#wilson-panel)' }, ...draw(0, 0)));
    return [
      art,
      ...words.map(([wx, wy, text, color]) => LOOK.ink(x + wx * sx, y + 46 + wy * sy, text, { color: color ?? INK })),
      LOOK.ink(x, y - 6, `${i + 1}. ${title}`), LOOK.soft(x, y + 10, where),
    ];
  };
  const sea = (x: number, y: number, x1: number, x2: number, depth = 26) => svg('rect', { x: x + x1, y: y - 8, width: x2 - x1, height: depth, fill: FILL.water });
  const block = (pts: [number, number][], fill: string, stroke: string = '#fff4dc') => svg('path', { d: `M${pts.map((p) => p.join(',')).join('L')}Z`, fill, stroke, 'stroke-width': 0.6 });
  /** Hot mantle welling up into the thinned lid under a rift or ridge at x + cx, never above the crust's base. */
  const upwell = (x: number, y: number, cx: number, half: number, top: number) => block([[x + cx - half, y + 34], [x + cx, y + top], [x + cx + half, y + 34]], COL.mantle, 'none');
  s.append(
    ...panel(0, 'A continent rifts', 'East Africa today', (x, y) => [
      upwell(x, y, 60, 24, 19),
      block([[x, y - 8], [x + 52, y - 8], [x + 58, y + 2], [x + 62, y + 2], [x + 66, y - 8], [x + PW, y - 8], [x + PW, y + 24], [x + 72, y + 24], [x + 60, y + 20], [x + 48, y + 24], [x, y + 24]], C),
      svg('path', { d: `M${x + 56},${y + 2}l4,-8l4,8z`, fill: COL.heat }),
      svg('path', { d: `M${x + 60},${y + 56}V${y + 28}`, stroke: COL.heat, 'stroke-width': 3, fill: 'none', opacity: 0.6 }),
    ], [[3, 10, 'crust'], [3, 32.5, 'stiff lid', '#ffffff'], [3, 52, 'hot mantle']]),
    ...panel(1, 'A narrow sea', 'The Red Sea', (x, y) => [
      upwell(x, y, 62, 18, 22),
      sea(x, y, 44, 80),
      block([[x, y - 8], [x + 44, y - 8], [x + 50, y + 16], [x + 50, y + 24], [x, y + 24]], C),
      block([[x + 80, y - 8], [x + PW, y - 8], [x + PW, y + 24], [x + 74, y + 24], [x + 74, y + 16]], C),
      block([[x + 50, y + 16], [x + 74, y + 16], [x + 74, y + 22], [x + 50, y + 22]], OC),
      svg('path', { d: `M${x + 62},${y + 14}v-4`, stroke: COL.heat, 'stroke-width': 2 }),
    ]),
    ...panel(2, 'A wide ocean', 'The Atlantic', (x, y) => [
      upwell(x, y, 62, 30, 22),
      sea(x, y, 18, PW - 18),
      block([[x, y - 8], [x + 18, y - 8], [x + 24, y + 16], [x + 24, y + 24], [x, y + 24]], C),
      block([[x + PW - 18, y - 8], [x + PW, y - 8], [x + PW, y + 24], [x + PW - 24, y + 24], [x + PW - 24, y + 16]], C),
      block([[x + 24, y + 16], [x + 58, y + 10], [x + 62, y + 8], [x + 66, y + 10], [x + PW - 24, y + 16], [x + PW - 24, y + 22], [x + 24, y + 22]], OC),
      svg('path', { d: `M${x + 50},${y + 50}h-14m0,0l4,-3m-4,3l4,3M${x + 74},${y + 50}h14m0,0l-4,-3m4,3l-4,3`, stroke: INK, 'stroke-width': 1.8, fill: 'none' }),
    ]),
    ...panel(3, 'Old floor sinks', 'The Andes, round the Pacific', (x, y) => [
      sea(x, y, 0, 86),
      block([[x + 74, y + 22], [x + 102, y + 64], [x + 95, y + 68], [x + 86, y + 68], [x + 67, y + 34], [x, y + 34], [x, y + 22]], COL.lid, 'none'),
      block([[x + 86, y - 8], [x + PW, y - 8], [x + PW, y + 24], [x + 84, y + 24], [x + 80, y + 14]], C),
      block([[x, y + 16], [x + 78, y + 16], [x + 110, y + 60], [x + 102, y + 64], [x + 74, y + 22], [x, y + 22]], OC),
      svg('path', { d: `M${x + 95},${y - 8}l5,-9l5,9z`, fill: COL.heat }),
    ], [[40, 11, 'trench', BLUE]]),
    ...panel(4, 'The ocean closes', 'The Mediterranean', (x, y) => [
      sea(x, y, 34, 86),
      block([[x + 74, y + 22], [x + 92, y + 60], [x + 82, y + 66], [x + 67, y + 34], [x + 40, y + 34], [x + 40, y + 22]], COL.lid, 'none'),
      block([[x, y - 8], [x + 34, y - 8], [x + 40, y + 16], [x + 40, y + 24], [x, y + 24]], C),
      block([[x + 86, y - 8], [x + PW, y - 8], [x + PW, y + 24], [x + 84, y + 24], [x + 80, y + 14]], C),
      block([[x + 40, y + 16], [x + 78, y + 16], [x + 100, y + 56], [x + 92, y + 60], [x + 74, y + 22], [x + 40, y + 22]], OC),
      svg('path', { d: `M${x + 22},${y + 50}h12m0,0l-4,-3m4,3l-4,3`, stroke: INK, 'stroke-width': 1.8, fill: 'none' }),
    ]),
    ...panel(5, 'Continents collide', 'The Himalaya', (x, y) => [
      block([[x, y - 8], [x + 44, y - 8], [x + 52, y - 26], [x + 62, y - 34], [x + 72, y - 24], [x + 82, y - 12], [x + PW, y - 10], [x + PW, y + 34], [x + 60, y + 40], [x, y + 24]], C),
      svg('path', { d: `M${x + 50},${y - 18}C${x + 56},${y} ${x + 60},${y + 20} ${x + 62},${y + 38}`, stroke: INK, 'stroke-width': 1.4, 'stroke-dasharray': '3 2', fill: 'none' }),
      block([[x + 70, y + 44], [x + 96, y + 48], [x + 98, y + 64], [x + 92, y + 66]], OC),
    ], [[68, 14, 'suture']]),
  );
  s.setAttribute('aria-label', 'The Wilson cycle in six cross-sections. In each, the plates (crust on a stiff mantle lid) lie on top and the hot but solid mantle lies below them. 1: a continent stretches and cracks along a rift valley, as in East Africa today, and hot mantle rises under the thinned plate. 2: the sea floods in and a narrow strip of new ocean floor forms, as in the Red Sea. 3: the ocean widens, with a spreading ridge in the middle and continents on either side, as in the Atlantic. 4: the old, cold ocean floor at one edge sinks down a trench under the continent, as along the Andes. 5: the ocean narrows as it is swallowed, as in the Mediterranean. 6: the continents collide, the ocean is gone, and a mountain range rises over the join, or suture, as in the Himalaya.');
  return { node };
};

// ---- Fast ridges raise the sea ---------------------------------------------------------------------

/** Depth of ocean floor of a given age, m (Stein and Stein 1992, GDH1). */
const depthAt = (age: number) => (age < 20 ? 2600 + 365 * Math.sqrt(age) : 5651 - 2473 * Math.exp(-0.0278 * age));
/** Distance from the ridge to the far edge of the ocean floor, km. */
const BASIN = 3000;
const meanDepth = (cmYr: number) => {
  const T = BASIN / (10 * cmYr);
  let s = 0;
  for (let i = 0; i < 200; i++) s += depthAt((T * (i + 0.5)) / 200);
  return s / 200;
};
const TODAY_RATE = 3;
/** Sea level against today's, m: the water the shallower floor pushes out, less the floor's sinking under the extra water's weight. */
export const seaRise = (cmYr: number) => 0.7 * (meanDepth(TODAY_RATE) - meanDepth(cmYr));
const CRETACEOUS = 200;

export const seaLevelFigure = figure(['flooded'], (_ctx, t) => {
  const W = 400;
  const H = 262;
  const f = LOOK.frame(W, H, 4);
  f.svg.setAttribute('aria-label', 'Left, the ocean floor from a ridge to its far edge, deepening with age, with today\u2019s shape dashed. Right, the edge of a continent with the sea standing against it and the Cretaceous shore marked.');
  const g = svg('g');
  f.svg.append(g);
  let rate = TODAY_RATE;
  // Left: the ocean floor from the ridge out, depth to 6.5 km. Right: the continent's edge, heights to 600 m.
  const ox0 = 12;
  const ox1 = 192;
  const oy0 = 60;
  const oy = (m: number) => oy0 + (m / 6500) * 164;
  const cx0 = 210;
  const cx1 = W - 12;
  const cy = (m: number) => 166 - (m / 600) * 106;
  /** The continent's height, m, from its coast (0) inland (1). */
  const ground = (k: number) => -60 + 560 * k ** 1.15;
  const paint = () => {
    const rise = seaRise(rate);
    const T = BASIN / (10 * rate);
    const floor = (cm: number) => {
      const TT = BASIN / (10 * cm);
      let d = '';
      for (let i = 0; i <= 60; i++) {
        const x = (i / 60) * BASIN;
        d += `${i ? 'L' : 'M'}${(ox0 + (x / BASIN) * (ox1 - ox0)).toFixed(1)},${oy(depthAt((x / BASIN) * TT)).toFixed(1)}`;
      }
      return d;
    };
    let land = `M${cx0},${cy(-150)}`;
    for (let i = 0; i <= 50; i++) land += `L${(cx0 + (i / 50) * (cx1 - cx0)).toFixed(1)},${cy(ground(i / 50)).toFixed(1)}`;
    land += `L${cx1},${oy(6500)}L${cx0},${oy(6500)}Z`;
    // Where the shore stands now.
    let k = 0;
    while (k < 1 && ground(k) < rise) k += 0.002;
    const shoreX = cx0 + k * (cx1 - cx0);
    let kc = 0;
    while (kc < 1 && ground(kc) < CRETACEOUS) kc += 0.002;
    const cretX = cx0 + kc * (cx1 - cx0);
    const flooded = Math.round((k * 2000) / 50) * 50;
    const match = Math.abs(rise - CRETACEOUS) <= 25;
    redraw(g,
      LOOK.ink(ox0, 22, 'The ocean floor'),
      LOOK.soft(ox0, 38, 'ridge to edge, 3,000 km'),
      svg('rect', { x: ox0, y: oy(0), width: ox1 - ox0, height: oy(6500) - oy(0), fill: FILL.water }),
      svg('path', { d: `${floor(rate)}L${ox1},${oy(6500)}L${ox0},${oy(6500)}Z`, fill: COL.oceanCrust }),
      svg('path', { d: floor(TODAY_RATE), fill: 'none', stroke: '#fff', 'stroke-width': 1.8, 'stroke-dasharray': '5 4' }),
      rule(ox0, oy(0), ox1, oy(0), BLUE, 1.6),
      LOOK.ink(ox0 + 8, oy(6500) - 9, `oldest ${Math.round(T)} million years`, { color: '#ffffff' }),
      LOOK.soft(ox1 - 6, oy(1500), 'dashed: today’s', { anchor: 'end', color: INK }),
      LOOK.soft(ox1 - 6, oy(1500) + 14, `${TODAY_RATE} cm a year`, { anchor: 'end', color: INK }),
      LOOK.ink(ox0 + 5, oy(2600) - 7, 'ridge'),
      LOOK.soft(ox0, H - 16, '0 to 6.5 km deep'),
      // The continent, zoomed.
      LOOK.ink(cx0, 22, 'The continent’s edge'),
      LOOK.soft(cx0, 38, '2,000 km, heights × 10'),
      svg('rect', { x: cx0, y: cy(rise), width: cx1 - cx0, height: Math.max(0, oy(6500) - cy(rise)), fill: FILL.water }),
      svg('path', { d: land, fill: COL.landCrust }),
      svg('path', { d: land.slice(land.indexOf('L') + 1).replace(/^/, 'M').split('L').slice(0, 51).join('L'), fill: 'none', stroke: INK, 'stroke-width': 1.6 }),
      rule(cx0, cy(0), cx1, cy(0), INK, 1.2, { 'stroke-dasharray': '4 4' }),
      LOOK.soft(cx1 - 5, cy(0) + 16, 'today’s sea level', { anchor: 'end', color: INK }),
      rule(cretX, cy(CRETACEOUS) - 26, cretX, cy(CRETACEOUS), LOOK.deep(COL.fossil), 2.4),
      LOOK.ink(cretX, cy(CRETACEOUS) - 32, 'Cretaceous shore', { anchor: 'middle', color: LOOK.deep(COL.fossil), edge: LOOK.paper[0] }),
      k > 0 ? rule(cx0, cy(rise), shoreX, cy(rise), BLUE, 2.4) : null,
      LOOK.ink(cx0, H - 16, `sea level ${rise >= 0 ? '+' : '−'}${Math.abs(Math.round(rise / 5) * 5)} m`, { as: 'title', color: BLUE }),
    );
    f.readout.textContent = match
      ? `At ${rate} cm a year the young, swollen floor makes the ocean basin ${Math.round(meanDepth(TODAY_RATE) - meanDepth(rate))} m shallower on average, and the sea rises about ${Math.round(rise / 10) * 10} m, flooding the continent ${flooded} km inland to the Cretaceous shoreline.`
      : `Ridges spreading ${rate} cm a year: the oldest floor is ${Math.round(T)} million years old when it reaches the far edge, and the basin is ${Math.abs(Math.round(meanDepth(TODAY_RATE) - meanDepth(rate)))} m ${rate >= TODAY_RATE ? 'shallower' : 'deeper'} on average than at today’s ${TODAY_RATE} cm. ${rise > 10 ? `The sea spills ${flooded} km inland.` : rise < -10 ? 'The sea draws back off the shelf.' : ''}`;
    if (match && t.goal === 'flooded') t.done();
  };
  const s = slider('Spreading rate', 1, 8, 0.5, TODAY_RATE, (v) => `${v} cm a year`, (v) => { rate = v; paint(); }, 'heat');
  f.controls.append(s.node);
  paint();
  guessFirst(t, f, {
    ask: 'Suppose the ridges spread faster, with no change in the amount of water in the sea. What happens to sea level on the continents?',
    options: ['It rises', 'It falls', 'It stays the same'],
    answer: 0, sliders: [s],
    after: () => paint(),
  });
  return f.node;
});
