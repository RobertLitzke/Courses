// Lesson M3's figures: how much of a map each search must look at (a
// marquee), when contracting a junction needs a shortcut, and what a jam makes
// route planning by cells work out again.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { stage, stir } from '../../../../models/diagram-art/src/stage';
import { button, COL, figure, frame, named, pick, player, slider } from './kit';
import { key } from './board-art';
import { boundary, cellOf, CELLS, contract, customiseCell, dijkstra, bidirectional, hierarchyRoute, overlayRoute, roadGraph, straightLine, TRIPS, weights, type Route } from './routing';
import { at, drawMap, FOOT, H, K, W } from './routing-search-art';
import { deep, LIT, LOOK, TONE } from './look';
import { trips } from './trips-art';

const mins = (s: number) => `${Math.round(s / 6) / 10} min`;

const ALGOS = ['dijkstra', 'astar', 'bidi', 'ch'] as const;
type Algo = (typeof ALGOS)[number];
const NAMES: Record<Algo, string> = { dijkstra: 'Dijkstra', astar: 'A*', bidi: 'From both ends', ch: 'Contraction hierarchy' };
const SHORT: Record<Algo, string> = { dijkstra: 'Dijkstra', astar: 'A*', bidi: 'Both ends', ch: 'Hierarchy' };

const searchFigure = figure(['ch'], (ctx, t) => {
  const g = roadGraph();
  const w = weights(g);
  const ch = contract(g, w);
  let algo: Algo = 'dijkstra';
  let trip = 0;
  let step = 1;
  const run = (): Route => {
    const [s, e] = TRIPS[trip];
    if (algo === 'dijkstra') return dijkstra(g, w, s, e);
    if (algo === 'astar') return dijkstra(g, w, s, e, straightLine(g, e));
    if (algo === 'bidi') return bidirectional(g, w, s, e);
    return hierarchyRoute(g, ch, s, e);
  };
  let r = run();
  /** Junctions settled by each method on this trip, once it has been run to the end. */
  let tally = new Map<Algo, number>([['dijkstra', r.settled.length]]);
  const shown = () => Math.round(step * r.settled.length);
  const art = stage(W, H, (c) => drawMap(c, art, g, r, shown()), 0.5);
  const f = frame({ drawing: art.node, lines: 3 });
  const words = svg('g');
  const go = trips();
  art.svg.append(words, go.node);
  // A car takes the route once it is found.
  const live = stir(art.node, ctx, (dt) => go.step(dt), 2.2);

  const paint = () => {
    art.paint();
    const k = shown();
    if (step >= 1) tally.set(algo, r.settled.length);
    const [s, e] = TRIPS[trip];
    const [a, b] = [at(g, s), at(g, e)];
    const edge = 'rgba(14, 22, 40, 0.85)';
    const parts: SVGElement[] = [
      svg('circle', { cx: a[0], cy: a[1], r: 6.4, fill: '#131d33', stroke: '#ffffff', 'stroke-width': 3 }),
      svg('rect', { x: b[0] - 6, y: b[1] - 6, width: 12, height: 12, fill: '#ffffff', stroke: '#131d33', 'stroke-width': 1.4 }),
      LOOK.cream(a[0], a[1] - 12, 'Start', { anchor: a[0] < 30 ? 'start' : 'middle', edge }), LOOK.cream(b[0], b[1] + 21, 'End', { anchor: b[0] > 370 ? 'end' : 'middle', edge }),
      LOOK.cream(12, FOOT + 15, 'Junctions looked at'), LOOK.pale(388, FOOT + 15, `of ${g.nodes.length}`, { anchor: 'end' }),
    ];
    ALGOS.forEach((x, i) => {
      const y = FOOT + 33 + i * 16.5;
      const now = x === algo;
      const n = now ? k : tally.get(x);
      parts.push(now ? LOOK.cream(12, y, SHORT[x]) : LOOK.pale(12, y, SHORT[x]));
      parts.push(svg('rect', { x: 86, y: y - 9, width: 266, height: 10, fill: '#ffffff', 'fill-opacity': 0.07 }));
      if (n) parts.push(svg('rect', { x: 86, y: y - 9, width: (266 * n) / g.nodes.length, height: 10, fill: LIT.busy, 'fill-opacity': now ? 1 : 0.5 }), LOOK.cream(388, y, String(n), { anchor: 'end', color: now ? LIT.busy : TONE.pale }));
    });
    redraw(words, ...parts);
    const extra = algo === 'ch' ? ` Preprocessing added ${ch.shortcuts} shortcuts to the ${g.edges.length} roads.` : '';
    f.readout.textContent = step < 1
      ? `${NAMES[algo]}: ${k} junctions settled so far.`
      : `${NAMES[algo]} settled ${r.settled.length} of ${g.nodes.length} junctions. Fastest route: ${mins(r.time)}.${extra}`;
    if (algo === 'ch' && step >= 1) t.done();
  };
  const time = slider('Search', 0, 1, 0.005, 1, (v) => `${Math.round(v * 100)}%`, (v) => {
    const was = step;
    step = v;
    if (v < 1) go.clear();
    paint();
    if (v >= 1 && was < 1 && live.wake()) go.send(r.path.map((x) => at(g, x)), LIT.answer);
  }, 'busy');
  const play = player(time, ctx, { seconds: 3 });
  const again = () => { r = run(); time.set(0); play.play(); };
  const algos = named(pick(ALGOS.map((x) => SHORT[x]), 0, (i) => { algo = ALGOS[i]; again(); }), 'Search:');
  const another = button('Another trip', () => { trip = (trip + 1) % TRIPS.length; tally = new Map(); again(); });
  f.controls.append(algos.node, play.node, time.node, another);
  paint();
  return f.node;
});

const shortcutStill = () => {
  const s = LOOK.still(400, 344);
  const parts: SVGElement[] = [];
  const node = (x: number, y: number, name: string, gone = false) => parts.push(
    svg('circle', { cx: x, cy: y, r: 14, fill: gone ? '#e4ecf3' : '#ffffff', stroke: gone ? TONE.soft : TONE.ink, 'stroke-width': gone ? 1.3 : 2, ...(gone ? { 'stroke-dasharray': '4 3' } : {}) }),
    LOOK.ink(x, y + 5, name, { as: 'title', anchor: 'middle', color: gone ? TONE.soft : TONE.ink }));
  const road = (x1: number, y1: number, x2: number, y2: number, words: string, to: [number, number, 'start' | 'middle' | 'end'], o: { color?: string; ink?: string; wide?: number; dash?: string } = {}) => parts.push(
    line(x1, y1, x2, y2, o.color ?? TONE.soft, o.wide ?? 2.4, o.dash ? { 'stroke-dasharray': o.dash } : {}), LOOK.ink(to[0], to[1], words, { anchor: to[2], color: o.ink ?? TONE.ink }));
  const faint = { color: TONE.soft, wide: 1.6, dash: '4 4' };
  // Above: the only quick way runs through v. Below: another way round is quicker.
  parts.push(LOOK.ink(12, 22, 'The quick way from u to w is through v', { as: 'title' }));
  road(60, 128, 200, 68, '3 min', [118, 90, 'end'], faint);
  road(200, 68, 340, 128, '4 min', [282, 90, 'start'], faint);
  road(60, 128, 340, 128, 'shortcut u to w: 3 + 4 = 7 min', [200, 148, 'middle'], { color: COL.answer, ink: deep('answer'), wide: 4 });
  node(60, 128, 'u'); node(200, 68, 'v', true); node(340, 128, 'w');
  parts.push(LOOK.soft(222, 60, 'v is contracted'), line(12, 166, 388, 166, TONE.ink, 0.8, { opacity: 0.25 }));
  parts.push(LOOK.ink(12, 190, 'A quicker way goes round v', { as: 'title' }));
  road(60, 272, 200, 224, '3 min', [118, 242, 'end'], faint);
  road(200, 224, 340, 272, '4 min', [282, 242, 'start'], faint);
  road(60, 272, 200, 300, '3 min', [122, 304, 'end'], { color: COL.request, ink: deep('request'), wide: 4 });
  road(200, 300, 340, 272, '3 min', [278, 304, 'start'], { color: COL.request, ink: deep('request'), wide: 4 });
  node(60, 272, 'u'); node(200, 224, 'v', true); node(200, 300, 'x'); node(340, 272, 'w');
  parts.push(LOOK.soft(200, 334, 'u to x to w is 6 min, less than 7, so no shortcut is needed', { anchor: 'middle' }), LOOK.ink(200, 272, 'a witness path', { anchor: 'middle', color: deep('request') }));
  s.svg.append(...parts);
  return { node: s.node };
};

const crpFigure = figure(['jam'], (_ctx, t) => {
  const f = LOOK.frame(400, 268, 4);
  const map = svg('g', { transform: `translate(4 20) scale(${K})` });
  const [gUnder, gTop, gHit] = [svg('g'), svg('g'), svg('g')];
  map.append(gUnder, gTop, gHit);
  f.svg.append(map, ...key(12, 15, 'boundary junction', COL.data), ...key(158, 15, 'cell to work out again', '#f0d5a2'), ...key(330, 15, 'route', COL.answer));
  const g = roadGraph();
  const bnd = boundary(g);
  const [s, e] = TRIPS[0];
  const jams = new Set<number>();
  const edgesOf = (path: readonly number[]) => new Set(path.slice(1).map((b, i) => g.adj[path[i]].find((x) => x.to === b)?.e ?? -1));
  const base = edgesOf(dijkstra(g, weights(g), s, e).path);
  const cellBox = (c: number) => {
    const cs = g.nodes.filter((nd) => cellOf(nd) === c);
    const [xs, ys] = [cs.map((nd) => nd.x), cs.map((nd) => nd.y)];
    return { x: Math.min(...xs) - 10, y: Math.min(...ys) - 10, width: Math.max(...xs) - Math.min(...xs) + 20, height: Math.max(...ys) - Math.min(...ys) + 20 };
  };
  const paint = () => {
    const w = weights(g, jams);
    const r = dijkstra(g, w, s, e);
    const dirty = new Set([...jams].flatMap((i) => [cellOf(g.nodes[g.edges[i].a]), cellOf(g.nodes[g.edges[i].b])]));
    const cliques = Array.from({ length: CELLS }, (_, c) => customiseCell(g, w, c));
    const under: SVGElement[] = [];
    const xy = (v: number) => g.nodes[v];
    for (let c = 0; c < CELLS; c++) {
      under.push(svg('rect', { ...cellBox(c), fill: dirty.has(c) ? '#f6e6c9' : '#f7fafc', 'fill-opacity': dirty.has(c) ? 1 : 0.55, stroke: dirty.has(c) ? COL.busy : COL.data, 'stroke-width': dirty.has(c) ? 2.6 : 1.4, 'stroke-dasharray': '6 4' }));
      // The shortcuts of a jammed cell, each to be timed again.
      if (dirty.has(c)) for (const k of cliques[c].keys()) {
        const [a, b] = k.split('>').map(Number);
        if (a < b) under.push(line(xy(a).x, xy(a).y, xy(b).x, xy(b).y, COL.data, 0.8, { opacity: 0.2 }));
      }
    }
    g.edges.forEach((ed, i) => {
      const jam = jams.has(i);
      under.push(line(xy(ed.a).x, xy(ed.a).y, xy(ed.b).x, xy(ed.b).y, jam ? COL.busy : ed.fast ? TONE.ink : TONE.soft, jam ? 8 : ed.fast ? 4 : 1.5, { opacity: jam ? 1 : ed.fast ? 0.75 : 0.5 }));
    });
    redraw(gUnder, ...under);
    const top: SVGElement[] = [svg('polyline', { points: r.path.map((v) => `${xy(v).x},${xy(v).y}`).join(' '), fill: 'none', stroke: COL.answer, 'stroke-width': 4.6, 'stroke-linejoin': 'round' })];
    for (const v of bnd) top.push(svg('rect', { x: xy(v).x - 3.6, y: xy(v).y - 3.6, width: 7.2, height: 7.2, fill: COL.data, stroke: '#ffffff', 'stroke-width': 0.8 }));
    for (const i of jams) {
      const [a, b] = [xy(g.edges[i].a), xy(g.edges[i].b)];
      top.push(svg('path', { d: 'M-5,-5l10,10m0,-10l-10,10', transform: `translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2})`, stroke: '#ffffff', 'stroke-width': 6 }), svg('path', { d: 'M-5,-5l10,10m0,-10l-10,10', transform: `translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2})`, stroke: deep('busy'), 'stroke-width': 3 }));
    }
    top.push(svg('circle', { cx: xy(s).x, cy: xy(s).y, r: 8, fill: '#ffffff', stroke: TONE.ink, 'stroke-width': 3.4 }), svg('rect', { x: xy(e).x - 7, y: xy(e).y - 7, width: 14, height: 14, fill: TONE.ink, stroke: '#ffffff', 'stroke-width': 1.4 }));
    redraw(gTop, ...top);
    const o = overlayRoute(g, w, cliques, s, e);
    f.readout.textContent = !jams.size
      ? `Tap a road to put a jam on it. Squares mark the ${bnd.size} junctions on cell boundaries; the route takes ${mins(r.time)}.`
      : `Route now ${mins(r.time)} (found over the overlay, settling ${o.settled} junctions). A contraction hierarchy would preprocess all ${g.nodes.length} junctions again; route planning by cells recomputes the shortcuts of ${dirty.size} cell${dirty.size > 1 ? 's' : ''} of ${CELLS}.`;
  };
  g.edges.forEach((ed, i) => {
    const [a, b] = [g.nodes[ed.a], g.nodes[ed.b]];
    const hit = svg('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: 'transparent', 'stroke-width': 15, style: 'cursor:pointer', 'data-edge': i });
    hit.addEventListener('click', () => {
      if (jams.has(i)) jams.delete(i);
      else jams.add(i);
      paint();
      if ([...jams].some((j) => base.has(j))) t.done();
    });
    gHit.append(hit);
  });
  f.controls.append(button('Clear jams', () => { jams.clear(); paint(); }));
  paint();
  return f.node;
});

export const FIGS = {
  'routing-search': searchFigure,
  'routing-shortcut': shortcutStill,
  'routing-crp': crpFigure,
};
