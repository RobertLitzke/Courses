// Lesson M1, A map of the world in squares: the pyramid of tiles and how
// many each zoom needs; how far down to draw tiles ahead of time; and the
// versioned tile address that lets every cache keep a tile for ever.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { axes } from '../../../../models/diagram-art/src/axes';
import { boardParts, key } from './board-art';
import { COL, figure, guessFirst, named, pick, slider, tint } from './kit';
import { card, code, deep, LOOK, TONE } from './look';

/** Pixels on a tile's side. */
export const TILE_PX = 256;
/** The equator, m. */
export const EQUATOR = 40_075_016;

/** Tiles at zoom z: 2^z across and 2^z down. */
export const tilesAt = (z: number) => 4 ** z;

/** Tiles in every zoom from 0 to z. */
export const tilesTo = (z: number) => (4 ** (z + 1) - 1) / 3;

/** Metres one pixel covers at the equator at zoom z. */
export const metresPerPixel = (z: number) => EQUATOR / (TILE_PX * 2 ** z);

/** A count in words: 69 billion. */
export function say(n: number): string {
  const r = (v: number) => (v >= 100 ? Math.round(v).toString() : v >= 10 ? v.toFixed(0) : v.toFixed(1).replace(/\.0$/, ''));
  if (n >= 1e12) return `${r(n / 1e12)} trillion`;
  if (n >= 1e9) return `${r(n / 1e9)} billion`;
  if (n >= 1e6) return `${r(n / 1e6)} million`;
  return Math.round(n).toLocaleString('en-US');
}

/** Bytes in words: 1.4 PB. */
export function sayBytes(b: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB'];
  let i = 0;
  while (b >= 1000 && i < units.length - 1) { b /= 1000; i++; }
  return `${b >= 100 ? Math.round(b) : Number(b.toPrecision(2))} ${units[i]}`;
}

const sayMetres = (m: number) => (m >= 1000 ? `${Number((m / 1000).toPrecision(3))} km` : m >= 1 ? `${Number(m.toPrecision(2))} m` : `${Number((m * 100).toPrecision(2))} cm`);

/** The tile holding a point: Web Mercator, as Google Maps and OpenStreetMap number them. */
export function tileOf(lat: number, lon: number, z: number): { x: number; y: number } {
  const n = 2 ** z;
  const x = Math.floor(((lon + 180) / 360) * n);
  const r = (lat * Math.PI) / 180;
  const y = Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n);
  return { x: Math.min(n - 1, Math.max(0, x)), y: Math.min(n - 1, Math.max(0, y)) };
}

// ---------------------------------------------------------------------------
// The pyramid. What the reader should feel: quartering a square again and
// again passes from a sticky note to a city sooner than anyone expects. Each
// zoom's tiles are laid side by side at the size they have on a screen, beside
// something known, drawn to the same scale. The reader may go down to zoom 10
// (a football field) before judging what zoom 18 covers. Goal 'deep'.

/** A tile's side on a desktop screen, m: 256 pixels at 96 to the inch. */
export const TILE_M = (TILE_PX / 96) * 0.0254;
/** How wide the sheet is with every tile of zoom z laid side by side, m. */
export const sheetSide = (z: number) => TILE_M * 2 ** z;

/** Known things, each drawn 1 unit long, the longer way, about the origin's floor; the zooms they stand beside. */
const KNOWN: readonly { name: string; size: string; m: number; to: number; tall?: boolean; high?: number; d: string; lines?: string }[] = [
  { name: 'a playing card', size: '9 cm', m: 0.089, to: 3, high: 0.71, d: 'M0,0h1v-.71h-1z' },
  { name: 'a chair', size: '90 cm', m: 0.9, to: 4, tall: true, d: 'M0,0V-1H.08V-.53H.5V0H.43V-.42H.08V0Z' },
  { name: 'a person', size: '1.7 m', m: 1.7, to: 6, tall: true, d: 'M.13,0V-.45H.1V-.8H.4V-.45H.37V0H.27V-.42H.23V0ZM.25,-1a.085,.085 0 1 1 -.001,0Z' },
  { name: 'a city bus', size: '12 m', m: 12, to: 9, d: 'M0,-.05h1v-.21h-1zM.16,-.05a.045,.045 0 1 0 .09,0zM.74,-.05a.045,.045 0 1 0 .09,0z', lines: 'M.06,-.2H.94' },
  { name: 'a football field', size: '110 m', m: 110, to: 13, d: 'M0,0h1v-.445h-1z', lines: 'M.083,0v-.445M.5,0v-.445M.917,0v-.445' },
  { name: 'the Golden Gate Bridge', size: '2.7 km', m: 2737, to: 17, d: 'M0,0h1v-.02h-1zM.262,.02h.015v-.12h-.015zM.73,.02h.015v-.12h-.015z', lines: 'M.12,-.02L.27,-.1Q.5,.05 .737,-.1L.88,-.02' },
  // Its outline from ten or so points on the shore, north to the right.
  { name: 'Manhattan', size: '21.6 km', m: 21600, to: 20, d: 'M0,-.08L.03,-.1L.13,-.13L.24,-.13L.33,-.11L.52,-.1L.67,-.1L.82,-.09L.92,-.1L1,-.07L.98,-.03L.87,-.03L.75,.01L.65,.02L.57,.03L.47,.03L.38,.04L.28,.06L.2,.07L.11,.05L.05,-.02Z' },
];
/** What the sheet would cover, in words. */
const COVERS = ['a sticky note', 'a paperback book', 'a dinner plate', 'a chessboard', 'a small table', 'a king-size bed', 'the floor of a big bedroom', 'the floor of a small house', 'a tennis court', 'three basketball courts', 'a football field', 'four football fields', 'a big stadium and its plaza', 'Disneyland', 'a village', 'Central Park and half as much again', 'a small town', 'Manhattan with room to spare', 'Manhattan five times over', 'the city of Los Angeles', 'the state of Delaware'] as const;
const ASK_AT = 10;

const pyramidFigure = figure(['deep'], (_ctx, t) => {
  const f = LOOK.frame(400, 330, 4);
  const g = svg('g');
  f.svg.append(g);
  let z = ASK_AT;
  let open = false;
  let cut = 1;
  let deepest = ASK_AT;
  const A = axes(LOOK, { x: 252, y: 40, w: 138, h: 104,
    across: { from: -0.6, to: 20.6, marks: [0, 5, 10, 15, 20] },
    up: { from: 1, to: 3e14, log: true, marks: [[1, '1'], [1e3, '1,000'], [1e6, '1 M'], [1e9, '1 B'], [1e12, '1 T']] } });
  // Seattle, to show which tile holds a place.
  const SEA = { lat: 47.6, lon: -122.33 };
  const paint = () => {
    const [S, x0, y0] = [122, 12, 40];
    const parts: SVGElement[] = [LOOK.ink(x0, 17, 'The world in squares'), LOOK.soft(x0, 32, 'from 85° N to 85° S'), LOOK.ink(208, 17, 'Tiles at each zoom'), LOOK.soft(208, 32, 'each line 1,000 times the last'),
      svg('rect', { x: x0, y: y0, width: S, height: S, fill: '#f7fafc', stroke: TONE.ink, 'stroke-width': 1.3 })];
    const shown = Math.min(z, 6);
    const n = 2 ** shown;
    const cell = S / n;
    for (let i = 1; i < n; i++) {
      const p = i * cell;
      // The newest cuts grow out from the middle of each old tile, so one is seen to become four.
      if (i % 2 && z <= 6 && cut < 1) {
        let d = '';
        for (let k = 0; k < n / 2; k++) {
          const mid = (2 * k + 1) * cell;
          d += `M${x0 + p},${y0 + mid - cell * cut}v${2 * cell * cut}M${x0 + mid - cell * cut},${y0 + p}h${2 * cell * cut}`;
        }
        parts.push(svg('path', { d, stroke: TONE.ink, 'stroke-width': 1.4 }));
      } else parts.push(line(x0 + p, y0, x0 + p, y0 + S, TONE.soft, shown > 4 ? 0.5 : 1), line(x0, y0 + p, x0 + S, y0 + p, TONE.soft, shown > 4 ? 0.5 : 1));
    }
    // The tile that holds the place, ringed when it is too small to see.
    const tile = tileOf(SEA.lat, SEA.lon, shown);
    const [tx, ty] = [x0 + tile.x * cell, y0 + tile.y * cell];
    parts.push(svg('rect', { x: tx, y: ty, width: cell, height: cell, fill: tint(COL.data, 0.5), stroke: COL.data, 'stroke-width': 1.6 }));
    if (shown > 3) parts.push(svg('circle', { cx: tx + cell / 2, cy: ty + cell / 2, r: 11, fill: 'none', stroke: COL.data, 'stroke-width': 1.6 }));
    const real = tileOf(SEA.lat, SEA.lon, z);
    parts.push(LOOK.ink(x0, y0 + S + 17, `Seattle: tile ${z}/${real.x}/${real.y}`, { color: deep('data') }));
    if (z > 6) parts.push(LOOK.soft(141, y0 + S - 15, 'drawn at'), LOOK.soft(141, y0 + S - 1, 'zoom 6'));
    parts.push(...A.ground);
    // A bar for each zoom the reader has been to.
    for (let k = 0; k <= deepest; k++) parts.push(svg('rect', { x: A.X(k) - 2.6, y: A.Y(tilesAt(k)) - 1, width: 5.2, height: A.Y(1) - A.Y(tilesAt(k)) + 1, fill: k === z ? COL.data : tint(COL.data, 0.38) }));
    parts.push(LOOK.ink(Math.min(386, A.X(z) + 4), A.Y(tilesAt(z)) - 7, say(tilesAt(z)), { anchor: z > 8 ? 'end' : 'middle', color: deep('data'), edge: '#eef3f7' }));

    // The same tiles side by side at the size they have on a screen, next to something known.
    const side = sheetSide(z);
    const by = KNOWN.find((k) => z <= k.to)!;
    const BOX = 76;
    const unit = BOX / side;
    const [bx, base] = [12, 308];
    parts.push(line(12, 194, 388, 194, tint(TONE.ink, 0.25), 1), LOOK.ink(12, 212, 'Laid side by side, as big as on a screen'),
      svg('rect', { x: bx, y: base - BOX, width: BOX, height: BOX, fill: tint(COL.data, 0.35), stroke: COL.data, 'stroke-width': 1.6 }),
      LOOK.ink(bx + BOX / 2, base - BOX / 2 + 4, sayMetres(side), { anchor: 'middle' }));
    const long = by.m * unit;
    const ox = bx + BOX + 16;
    const thing = (d: string, fill: string, stroke = 'none') => svg('path', { d, fill, stroke, 'stroke-width': 1.2, 'vector-effect': 'non-scaling-stroke', transform: `translate(${ox} ${base - (by.name === 'Manhattan' ? 0.07 * long : 0)}) scale(${long})` });
    parts.push(thing(by.d, TONE.soft));
    if (by.lines) parts.push(thing(by.lines, 'none', by.name === 'the Golden Gate Bridge' ? TONE.soft : '#ffffff'));
    // Words go above it, or beside it when it stands too high.
    const beside = by.tall || (by.high ?? 0) * long > 58;
    const wx = beside ? ox + long * (by.tall ? 0.5 : 1) + 12 : ox;
    const wy = beside ? base - 18 : 234;
    parts.push(LOOK.ink(wx, wy, by.name), LOOK.soft(wx, wy + 15, `${by.size} ${by.tall ? 'tall' : 'long'}, to the same scale`));
    redraw(g, ...parts);
    if (open) f.readout.textContent = `Zoom ${z}: laid side by side, the tiles would cover ${COVERS[z]}. That is ${say(tilesAt(z))} tile${z ? 's' : ''}, each pixel showing ${sayMetres(metresPerPixel(z))} of ground.${z > 9 ? ` Kept with every zoom above it, at 20 KB a tile: ${sayBytes(tilesTo(z) * 20_000)}.` : ''}`;
  };
  const split = glide((k) => { cut = k; paint(); }, 0.4);
  const zoom = slider('Zoom', 0, 20, 1, z, (v) => `${v}`, (v) => {
    const deeper = v === z + 1;
    z = v;
    deepest = Math.max(deepest, z);
    if (deeper && z <= 6) split();
    else { cut = 1; paint(); }
    if (open && z >= 18) t.done();
  }, 'data');
  zoom.input.max = String(ASK_AT);
  f.controls.append(zoom.node);
  guessFirst(t, f, {
    ask: 'Slide from zoom 0 to 10 and watch the tiles laid side by side grow from a sticky note to a football field. Zoom 18, close enough to see the lanes of a road, is eight more steps. What would its tiles cover?',
    // In the order of the counts once asked for, so a guess kept from then still gets its own verdict.
    options: ['A stadium', 'A city', 'A continent'],
    answer: 1,
    sliders: [],
    after: () => {
      open = true;
      zoom.input.max = '20';
      zoom.set(z);
    },
  });
  zoom.set(z);
  return f.node;
});

// ---------------------------------------------------------------------------
// How far down to draw ahead of time.

/** Share of tile requests at each zoom, 0 to 20: an illustrative mix with most views at street and neighbourhood zooms. */
export const REQUEST_MIX: readonly number[] = (() => {
  const w = Array.from({ length: 21 }, (_, z) => Math.exp(-((z - 14.5) ** 2) / (2 * 2.8 ** 2)) + 0.02);
  const s = w.reduce((a, b) => a + b, 0);
  return w.map((v) => v / s);
})();

/** Share of tiles with land on them at zoom z (at low zooms nearly every tile touches some). */
export const landShare = (z: number) => (z <= 3 ? 1 : Math.max(0.3, 1 - (z - 3) * 0.14));

export interface Plan {
  /** Tiles drawn ahead of time, and those that show land. */
  tiles: number;
  land: number;
  /** Bytes stored: land tiles at 20 KB; ocean tiles at 0.3 KB each, or one copy of the plain blue square. */
  bytes: number;
  /** Days to draw them on 1,000 cores at 50 ms a tile. */
  days: number;
  /** Share of requests for zooms drawn on demand. */
  onDemand: number;
}

/** Draw every tile from zoom 0 to `upTo` in advance; `dedupe` stores the plain ocean tile once. */
export function plan(upTo: number, dedupe: boolean): Plan {
  let tiles = 0;
  let land = 0;
  for (let z = 0; z <= upTo; z++) {
    tiles += tilesAt(z);
    land += tilesAt(z) * landShare(z);
  }
  const ocean = tiles - land;
  const bytes = land * 20_000 + (dedupe ? 300 : ocean * 300);
  const drawn = dedupe ? land : tiles;
  const days = (drawn * 0.05) / 1000 / 86_400;
  const onDemand = REQUEST_MIX.slice(upTo + 1).reduce((a, b) => a + b, 0);
  return { tiles, land, bytes, days, onDemand };
}

const sayDays = (d: number) => (d < 1 / 24 ? (d < 1.5 / 1440 ? 'about a minute' : `${Math.round(d * 1440)} minutes`) : d < 2 ? `${Number((d * 24).toPrecision(2))} hours` : d < 730 ? `${Math.round(d)} days` : `${Math.round(d / 365)} years`);

const renderFigure = figure(['plan'], (_ctx, t) => {
  const f = LOOK.frame(400, 236, 5);
  const g = svg('g');
  f.svg.append(g);
  let upTo = 12;
  let dedupe = true;
  const A = axes(LOOK, { x: 44, y: 46, w: 346, h: 142,
    across: { from: -0.6, to: 20.6, marks: [0, 4, 8, 12, 16, 20], name: 'zoom' },
    up: { from: 0, to: 0.16, marks: [[0, '0'], [0.05, '5%'], [0.1, '10%'], [0.15, '15%']] } });
  const paint = () => {
    const parts: SVGElement[] = [LOOK.ink(12, 17, 'Share of tile requests at each zoom'), LOOK.soft(232, 17, '(a model)'), ...key(12, 35, 'drawn ahead of time', COL.data), ...key(166, 35, 'drawn on first view', COL.busy), ...A.ground];
    REQUEST_MIX.forEach((v, z) => parts.push(svg('rect', { x: A.X(z) - 6.5, y: A.Y(v), width: 13, height: A.Y(0) - A.Y(v), fill: z <= upTo ? COL.data : COL.busy })));
    const xl = A.X(upTo + 0.5);
    const deeper = REQUEST_MIX.slice(upTo + 1).reduce((a, b) => a + b, 0);
    parts.push(line(xl, A.Y(0.16), xl, A.Y(0) + 6, TONE.ink, 1.6, { 'stroke-dasharray': '5 4' }));
    parts.push(LOOK.ink(A.X(-0.3), 64, `${Math.round((1 - deeper) * 100)}% ahead`, { color: deep('data'), edge: '#eef3f7' }), LOOK.ink(A.X(-0.3), 80, `${Math.round(deeper * 100)}% on first view`, { color: deep('busy'), edge: '#eef3f7' }));
    redraw(g, ...parts);
    const p = plan(upTo, dedupe);
    f.readout.textContent = `Ahead of time, zooms 0 to ${upTo}: ${say(p.tiles)} tiles, ${sayBytes(p.bytes)} stored, ${sayDays(p.days)} to draw on 1,000 cores. ${Math.round(p.onDemand * 100)}% of requests are for deeper zooms, drawn the first time someone looks and then cached.`;
    if (upTo >= 18) t.done();
  };
  const cut = slider('Draw ahead to zoom', 6, 20, 1, upTo, (v) => `${v}`, (v) => { upTo = v; paint(); }, 'data');
  const ocean = named(pick(['Once', 'Every tile'], 0, (i) => { dedupe = i === 0; paint(); }), 'Store the plain ocean tile:');
  f.controls.append(cut.node, ocean.node);
  paint();
  return f.node;
});

// ---------------------------------------------------------------------------
// The versioned address.

const versionStill = () => {
  const s = LOOK.still(400, 404);
  const parts: SVGElement[] = [];
  parts.push(...boardParts([
    { id: 'page', kind: 'client', x: 46, y: 46, name: 'Browser' },
    { id: 'edge', kind: 'cache', x: 200, y: 46, name: 'Edge cache', made: 'cache' },
    { id: 'store', kind: 'store', x: 350, y: 46, h: 34, name: 'Tile store', made: 'data' },
  ], [
    { from: 'page', to: 'edge', color: 'request', weight: 0.35 },
    { from: 'edge', to: 'store', color: 'request', weight: 0.05, text: 'only on a miss', at: [276, 36, 'middle'] },
  ]));
  // Two versions of one tile's address: the caches keep both, and only the pages change what they ask for.
  const row = (y: number, version: string, rest: string, note: string, hue: 'request' | 'write') => parts.push(
    card(12, y, 376, 24, hue), code(22, y + 16, '/'), code(29, y + 16, version, { bold: true, color: deep(hue) }), code(58, y + 16, rest), LOOK.soft(380, y + 16, note, { anchor: 'end' }));
  parts.push(LOOK.ink(12, 106, 'One tile, two versions, two addresses'));
  row(114, 'v812', '/14/2624/5722.png', 'kept in every cache', 'request');
  row(142, 'v813', '/14/2624/5722.png', 'a miss at first', 'write');
  const steps: [string, string[], ('write')?][] = [
    ['1', ['On start, a page asks which map version is', 'current: 812. Every tile address carries it.']],
    ['2', ['A tile at a version never changes, so every cache', 'may keep it for as long as it likes.']],
    ['3', ['Roads change all week. The pipeline marks the', 'tiles each edit touches, about one per zoom, draws', 'them again in a batch, and publishes version 813:', 'new tiles, the rest carried over.'], 'write'],
    ['4', ['Pages now ask for /v813/. Edges miss at first,', 'so versions change every few days.']],
    ['5', ['Nothing is purged: /v812/ is no longer asked for', 'and ages out of the caches.']],
  ];
  let y = 188;
  for (const [n, lines, hue] of steps) {
    parts.push(LOOK.ink(12, y, n, { as: 'title', color: deep(hue ?? 'request') }), ...lines.map((l, i) => LOOK.soft(32, y + i * 15, l, { color: hue ? deep(hue) : TONE.ink })));
    y += lines.length * 15 + 6;
  }
  parts.push(LOOK.soft(12, 396, 'A page shows one version, so roads meet at tile edges.'));
  s.svg.append(...parts);
  return { node: s.node };
};

export const FIGS = {
  'tiles-pyramid': pyramidFigure,
  'tiles-render': renderFigure,
  'tiles-version': versionStill,
};
