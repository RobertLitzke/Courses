// Stills for the three floors of the sky: what a cloud is made of at each
// height, why a low cloud's edge is crisp and a high one's feathery, the six
// names from two parts, and a cloud layer turning over.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { hexagon, wavy } from './draw';
import { COL, height, type FigureFactory } from './kit';
import { INK, LOOK, NIGHT, TONES, bands, blend, heap, type Pt } from './look';
import { bend, earth, flow, gust } from './storm-art';

/** One lump of a layer seen from below: bright thin rims, and a gray belly as deep as `belly`, 0 to 1. */
export function lump(cx: number, cy: number, w: number, belly: number, seed = 1): SVGElement {
  const rng = makeRng(seed);
  const round = Array.from({ length: 9 }, (_, i): readonly [number, number, number] => {
    const a = (i / 9) * 2 * Math.PI + rng() * 0.4;
    return [Math.cos(a) * w * 0.29, Math.sin(a) * w * 0.17, w * (0.17 + rng() * 0.06)];
  });
  const draw = (k: number, dx: number, dy: number, fill: string, opacity = 1) =>
    svg('g', { fill, opacity }, ...[...round, [0, 0, w * 0.26] as const].map(([x, y, r]) => svg('circle', { cx: (cx + x * k + dx).toFixed(1), cy: (cy + y * k + dy).toFixed(1), r: Math.max(0.3, r * k).toFixed(1) })));
  return svg('g', {}, draw(1, 0, 0, TONES.lit),
    ...(belly > 0 ? [draw(0.84, -w * 0.03, w * 0.03, TONES.mid, 0.9 * Math.min(1, belly * 2)), draw(0.66, -w * 0.05, w * 0.05, TONES.shade, Math.min(1, belly * 1.5)), draw(0.44, -w * 0.06, w * 0.06, TONES.deep, belly * 0.75)] : []));
}

// ---- What clouds are made of, by height -------------------------------------------
// A still: every height carries its temperature and the cloud stuff found there.

export const freezingFigure: FigureFactory = (ctx) => {
  const [W, H, GROUND, TOP] = [400, 344, 314, 12800];
  const d = LOOK.still(W, H);
  const yOf = (m: number) => GROUND - (m / TOP) * (GROUND - 6);
  // A standard day: 15 °C at the ground, cooling 6.5 °C a kilometer to 11 km.
  const tAt = (m: number) => 15 - 6.5 * (Math.min(m, 11000) / 1000);
  const [zero, forty] = [(15 / 6.5) * 1000, (55 / 6.5) * 1000];
  const [teal, blue] = [LOOK.deep(COL.dew), LOOK.deep(COL.ice)];
  const wash = blend([0, 0, 0, 1], [[0, '#a9c4f0'], [0.42, '#cfdcf5'], [0.8, '#dff0ee'], [1, '#f4efe2']]);
  const g = svg('g');
  for (let m = 2000; m <= 12000; m += 2000) {
    const c = Math.round(tAt(m));
    g.append(line(0, yOf(m), 8, yOf(m), INK.ink, 1.3), LOOK.soft(12, yOf(m) + 4, height(m, ctx.save.units), { color: INK.ink }), LOOK.ink(128, yOf(m) + 4, `${c < 0 ? '−' : ''}${Math.abs(c)} °C`, { anchor: 'end' }));
  }
  // Droplets are small and packed close, crystals bigger and fewer. In the
  // middle band the share of ice grows with height.
  const rnd = makeRng(11);
  const scatter = (lo: number, hi: number, step: number, mark: (x: number, y: number, k: number) => SVGElement) => {
    const [y0, y1] = [yOf(lo) - 9, yOf(hi) + 9];
    for (let y = y0; y >= y1; y -= step) {
      for (let x = 148; x <= 250; x += step) {
        const at = Math.min(y0, Math.max(y1, y + (rnd() - 0.5) * step * 0.6));
        g.append(mark(x + (rnd() - 0.5) * step * 0.6, at, (y0 - at) / (y0 - y1)));
      }
    }
  };
  const drop = (x: number, y: number) => svg('circle', { cx: x, cy: y, r: 2.7, fill: COL.dew });
  const ice = (x: number, y: number) => hexagon(x, y, 5.4, { fill: '#ffffff', stroke: COL.ice, 'stroke-width': 1.8 });
  scatter(0, zero, 11, drop);
  scatter(zero, forty, 15, (x, y, k) => (rnd() < 0.1 + 0.8 * k ? ice(x, y) : drop(x, y)));
  scatter(forty, TOP, 22, ice);
  d.svg.append(wash.node, svg('rect', { x: 140, y: 0, width: 118, height: GROUND, fill: wash.fill }), g,
    ...([[zero, teal], [forty, blue]] as const).map(([m, color]) => line(138, yOf(m), W, yOf(m), color, 2, { 'stroke-dasharray': '7 5' })),
    LOOK.ink(268, yOf(forty) - 42, 'ice crystals', { color: blue }), LOOK.soft(268, yOf(forty) - 24, 'colder than −40 °C'), LOOK.soft(268, yOf(forty) - 9, 'nothing stays liquid'),
    LOOK.ink(268, (yOf(zero) + yOf(forty)) / 2 - 4, 'ice and'), LOOK.ink(268, (yOf(zero) + yOf(forty)) / 2 + 11, 'supercooled drops'), LOOK.soft(268, (yOf(zero) + yOf(forty)) / 2 + 26, 'still liquid'),
    LOOK.ink(268, yOf(zero) + 18, '0 °C', { color: teal }), LOOK.soft(268, yOf(zero) + 33, 'the freezing level'),
    LOOK.ink(268, GROUND - 7, 'liquid droplets', { color: teal }),
    earth(W, GROUND, H), LOOK.cream(12, GROUND + 20, 'valley floor, 15 °C'),
  );
  return { node: d.node };
};

// ---- Sharp edges and feathery edges --------------------------------------------------

export const edgesDiagram: FigureFactory = () => {
  const [W, H] = [400, 336];
  const d = LOOK.still(W, H, LOOK.dusk);
  const rnd = makeRng(7);
  const R = 72;
  const lens = (cx: number, cy: number, parts: SVGElement[], from: Pt) => svg('g', {},
    svg('circle', { cx: from[0], cy: from[1], r: 9, fill: 'none', stroke: INK.cream, 'stroke-width': 1.5 }),
    ...[-1, 1].map((s) => line(from[0] + s * 8, from[1] + 5, cx + s * R * 0.86, cy - R * 0.5, INK.cream, 1.1, { opacity: 0.8 })),
    svg('circle', { cx, cy, r: R, fill: '#2d265c' }), ...parts, svg('circle', { cx, cy, r: R, fill: 'none', stroke: INK.cream, 'stroke-width': 2.2 }));
  const CY = 196;
  // Left: droplets packed close, ending at a clean edge.
  const drops: SVGElement[] = [];
  for (let y = CY - R; y <= CY + R; y += 6) for (let x = 100 - R; x <= 100 + R; x += 6) {
    const [px, py] = [x + (rnd() - 0.5) * 3, y + (rnd() - 0.5) * 3];
    if (Math.hypot(px - 100, py - CY) < R - 4 && px < 118 + Math.sin(py / 13) * 6) drops.push(svg('circle', { cx: px, cy: py, r: 1.9, fill: NIGHT.dew }));
  }
  // Right: a few large crystals, thinning out into a trail.
  const crystals: SVGElement[] = [];
  const kept: Pt[] = [];
  for (let i = 0; i < 1500 && kept.length < 26; i++) {
    const k = rnd();
    const [x, y] = [300 - R + k * 2 * R, CY - R + rnd() * 2 * R];
    if (rnd() > (1 - k) ** 1.1 || Math.hypot(x - 300, y - CY) > R - 9 || kept.some(([a, b]) => Math.hypot(a - x, b - y) < 14)) continue;
    kept.push([x, y]);
    crystals.push(hexagon(x, y, 4.6 + rnd() * 2, { fill: '#3f4a8c', stroke: NIGHT.ice, 'stroke-width': 1.7 }));
  }
  // A mare's tail: a tuft and its long trail.
  const wisp = (dx: number, dy: number, w: number, o: number) => svg('path', { d: `M${352 + dx},${46 + dy} C${330 + dx},${50 + dy} ${312 + dx},${76 + dy} ${240 + dx},${84 + dy}`, fill: 'none', stroke: TONES.lit, 'stroke-width': w, 'stroke-linecap': 'round', opacity: o });
  d.svg.append(
    svg('rect', { x: 0, y: 34, width: W, height: 66, fill: '#7a6bb0', opacity: 0.35 }),
    heap(84, 94, 48, 46, 4),
    ...[[0, 0, 5, 0.5], [6, -6, 3, 0.6], [-10, 5, 2.4, 0.5], [16, -1, 2, 0.7], [-26, 8, 1.4, 0.55], [4, 7, 1.6, 0.6]].map(([a, b, c, o]) => wisp(a, b, c, o)),
    line(200, 12, 200, H - 12, INK.pale, 1, { opacity: 0.4 }),
    LOOK.cream(100, 24, 'low: liquid droplets', { anchor: 'middle', color: NIGHT.dew }), LOOK.cream(300, 24, 'high: ice crystals', { anchor: 'middle', color: NIGHT.ice }),
    lens(100, CY, drops, [128, 78]), lens(300, CY, crystals, [292, 74]),
    ...['many and tiny', 'at the edge they evaporate', 'in seconds: a crisp outline'].map((s, i) => (i ? LOOK.pale : LOOK.cream)(100, 290 + i * 16, s, { anchor: 'middle' })),
    ...['few and large', 'slow to vanish, they trail', 'away: a feathery edge'].map((s, i) => (i ? LOOK.pale : LOOK.cream)(300, 290 + i * 16, s, { anchor: 'middle' })),
  );
  return { node: d.node };
};

// ---- Floors times textures: six names ---------------------------------------------------

export const nameGridDiagram: FigureFactory = () => {
  const [W, LEFT, TOP, TALL, WIDE] = [400, 88, 48, 92, 156];
  const H = TOP + 3 * TALL;
  const d = LOOK.still(W, H, LOOK.dusk);
  const skies = [['#33306f', '#575096'], ['#4b468c', '#7d6aa6'], ['#6b5f9f', '#b0839f']] as const;
  const names = [['cirrocumulus', 'cirrostratus'], ['altocumulus', 'altostratus'], ['cumulus', 'stratus']] as const;
  const rnd = makeRng(3);
  /** Rows of lumps across a tile. */
  const rows = (x0: number, y0: number, size: number, belly: number, high: number) => {
    const out: SVGElement[] = [];
    for (let y = y0 + size * 0.5, j = 0; y < y0 + high; y += size * (belly ? 0.78 : 1.05), j++) {
      for (let x = x0 + (j % 2 ? size * 0.2 : size * 0.7); x < x0 + WIDE + size * 0.4; x += size * (belly ? 1.12 : 1.42)) out.push(lump(x + (rnd() - 0.5) * size * 0.2, y + (rnd() - 0.5) * size * 0.12, size * (0.88 + rnd() * 0.2), belly, Math.floor(rnd() * 900) + 1));
    }
    return out;
  };
  const sun = (x: number, y: number, r: number, haze: number) => [3.2, 2].map((k) => svg('circle', { cx: x, cy: y, r: r * k, fill: NIGHT.sun, opacity: haze })).concat(svg('circle', { cx: x, cy: y, r, fill: '#fff6d8', opacity: haze > 0.15 ? 0.55 : 1 }));
  const veil = (x: number, y: number, color: string, stops: readonly [number, number, number]) => { const b = blend([0, 0, 0, 1], [[0, color, stops[0]], [0.6, color, stops[1]], [1, color, stops[2]]]); return [b.node, svg('rect', { x, y, width: WIDE, height: TALL, fill: b.fill })]; };
  const art: ((x: number, y: number) => SVGElement[])[][] = [
    [(x, y) => rows(x, y + 5, 8, 0, 58),
      (x, y) => [...veil(x, y, '#dfe3f6', [0.42, 0.34, 0.12]), svg('circle', { cx: x + 78, cy: y + 34, r: 27, fill: 'none', stroke: '#ffffff', 'stroke-width': 3, opacity: 0.75 }), ...sun(x + 78, y + 34, 5, 0.12)]],
    [(x, y) => rows(x, y + 2, 31, 0.6, 52),
      (x, y) => [...sun(x + 78, y + 32, 7, 0.2), ...veil(x, y, '#a9a3c6', [0.8, 0.66, 0.3])]],
    [(x, y) => [heap(x + 44, y + 64, 34, 30, 4), heap(x + 112, y + 64, 48, 34, 9)],
      (x, y) => { const b = blend([0, 0, 0, 1], [[0, '#cfc4dc'], [0.55, '#a99ac2'], [1, '#8778a8']]); return [b.node, svg('path', { d: `M${x},${y + 12} C${x + 40},${y + 7} ${x + 90},${y + 15} ${x + WIDE},${y + 9} V${y + 57} C${x + 120},${y + 64} ${x + 60},${y + 55} ${x},${y + 62}Z`, fill: b.fill }), ...[24, 40].map((v) => svg('path', { d: `M${x},${y + v} C${x + 50},${y + v - 4} ${x + 100},${y + v + 5} ${x + WIDE},${y + v}`, fill: 'none', stroke: '#e6dcea', 'stroke-width': 3, opacity: 0.4 }))]; }],
  ];
  d.svg.append(
    LOOK.cream(LEFT + WIDE / 2, 20, '+ cumulus', { as: 'title', anchor: 'middle' }), LOOK.pale(LEFT + WIDE / 2, 37, 'heaps', { anchor: 'middle' }),
    LOOK.cream(LEFT + WIDE * 1.5, 20, '+ stratus', { as: 'title', anchor: 'middle' }), LOOK.pale(LEFT + WIDE * 1.5, 37, 'a layer', { anchor: 'middle' }),
    ...([['cirro-', 'high'], ['alto-', 'middle'], ['no prefix', 'low']] as const).flatMap(([prefix, floor], r) => {
      const y = TOP + r * TALL;
      const sky = blend([0, 0, 0, 1], [[0, skies[r][0]], [1, skies[r][1]]]);
      return [
        sky.node, LOOK.cream(12, y + 42, prefix, { as: r < 2 ? 'title' : 'name' }), LOOK.pale(12, y + 60, floor),
        ...[0, 1].flatMap((c) => {
          const x = LEFT + c * WIDE;
          const id = `tile-${r}-${c}`;
          return [svg('clipPath', { id }, svg('rect', { x, y, width: WIDE - 2, height: TALL - 2 })),
            svg('g', { 'clip-path': `url(#${id})` }, svg('rect', { x, y, width: WIDE, height: TALL, fill: sky.fill }), ...art[r][c](x, y),
              svg('rect', { x, y: y + TALL - 25, width: WIDE, height: 25, fill: '#2c2458', opacity: 0.72 })),
            LOOK.cream(x + WIDE / 2, y + TALL - 9, names[r][c], { anchor: 'middle' })];
        }),
      ];
    }),
  );
  return { node: d.node };
};

// ---- A cloud layer turning over -------------------------------------------------------------
// What the reader should work out: the lumps are where warm air rises, the
// gaps where chilled air sinks, because the layer loses heat from its top.

export const overturnDiagram: FigureFactory = () => {
  const [W, H, TOP, BASE, CELL] = [400, 312, 112, 206, 100];
  const d = LOOK.still(W, H);
  const cloud = blend([0, TOP - 14, 0, BASE + 12], [[0, '#cfd8f2'], [0.3, '#fbf3f0'], [0.7, '#f6dcd6'], [1, '#c5afd2']], true);
  const [warm, cold] = [LOOK.deep(COL.parcel), LOOK.deep(COL.blue)];
  const lumps = [0, 1, 2, 3].map((i) => {
    const [a, b, m] = [i * CELL + 3, (i + 1) * CELL - 3, (TOP + BASE) / 2];
    return svg('path', { d: `M${a},${m} C${a - 2},${TOP + 8} ${a + 18},${TOP - 8} ${a + 47},${TOP - 9} C${b - 18},${TOP - 8} ${b + 2},${TOP + 8} ${b},${m} C${b + 2},${BASE - 8} ${b - 18},${BASE + 5} ${a + 47},${BASE + 5} C${a + 18},${BASE + 5} ${a - 2},${BASE - 8} ${a},${m}Z`, fill: cloud.fill, stroke: '#ffffff', 'stroke-width': 1.4 });
  });
  const turning = [0, 1, 2, 3].flatMap((i) => {
    const cx = i * CELL + 50;
    return [
      gust(cx, BASE - 4, cx, TOP + 4, COL.parcel, 8),
      ...[-1, 1].map((s) => flow(bend([cx + s * 9, TOP + 8], [cx + s * 40, TOP - 6], [cx + s * 38, TOP + 40]), COL.ice, 4.6)),
    ];
  });
  d.svg.append(
    bands(W, H), cloud.node,
    // Thin cloud between the lumps, then the lumps.
    svg('rect', { x: 0, y: TOP + 26, width: W, height: 36, fill: '#e9dfee', opacity: 0.75 }),
    ...lumps, ...turning,
    ...[1, 2, 3].map((i) => gust(i * CELL, TOP + 26, i * CELL, BASE + 16, COL.ice, 6)),
    ...[50, 150, 250, 350].map((x) => svg('g', { transform: `translate(${x} ${TOP - 18}) scale(1.15 -1.15)` }, wavy(0, 0, 34, COL.warm, 2))),
    ...[170, 200, 230].map((x) => svg('g', { transform: `translate(${x} ${H - 34}) scale(1.2 -1.2)` }, wavy(0, 0, 26, COL.warm, 2))),
    LOOK.ink(12, 22, 'the top radiates heat to the cold sky and cools', { color: cold }),
    LOOK.ink(12, 238, 'lumps', { color: warm }), LOOK.soft(12, 253, 'where warm air rises'),
    LOOK.ink(388, 238, 'gaps', { anchor: 'end', color: cold }), LOOK.soft(388, 253, 'where chilled air sinks', { anchor: 'end' }),
    earth(W, H - 28, H),
    LOOK.cream(12, H - 10, 'Heat from the ground keeps the base warm.'),
  );
  return { node: d.node };
};
