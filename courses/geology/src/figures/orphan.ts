// Lesson C1, The orphan tsunami: a tidal marsh dropped and buried by one
// earthquake after another, and the wave of 1700 crossing the Pacific to
// Japan, timed from the depth of the ocean.

import { el, svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { cellSize, heightRamp, hillshade, loadRelief, mapKey, mapLabels, mapLines, mapView, reliefFor, rgb, type Relief } from 'didactics/maps';
import { asset } from '../asset';
import { COL, figure, frame, guessFirst, player, slider } from './kit';
import { bed, INK, LOOK } from './look';
import { cellOf, Heap } from './mapkit';
import { arrow, FILL } from './pieces';

const W = 400;

/** Years (counted from the start of the sketch) of the earthquakes that drop the marsh; Cascadia's gaps vary from a few centuries to a thousand years. */
export const MARSH_QUAKES = [550, 1350, 1700, 2600, 3200] as const;
const SPAN = 3500;

// What it is for: working out that each buried soil capped by sand and mud is
// one earthquake that dropped the coast. So the soils are numbered and dated
// as they go under.
export const marshFigure = figure(['buried'], (ctx, t) => {
  const H = 274;
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  f.svg.append(g);
  f.svg.setAttribute('aria-label', 'A cut through a tidal marsh on the Washington coast, growing upward over 3,500 years. Each earthquake drops the marsh into the reach of the tides: its soil is covered by a thin sheet of tsunami sand and then grey tidal mud, until the mud builds up to marsh level and a new soil grows. Cedar trees on the marsh die when it drops and stand as a ghost forest.');
  let years = 0;
  let isOpen: () => boolean = () => false;
  const PEAT = '#6b4e33';
  const paint = () => {
    const quakes = MARSH_QUAKES.filter((q) => q <= years);
    const X1 = 268;
    const BOT = 252;
    const PX = 0.028; // px per year of peat
    const [SAND, MUD] = [3.5, 10];
    const parts: (SVGElement | null)[] = [];
    const flat = (y: number): [number, number][] => [[0, y], [X1, y]];
    let y = BOT;
    let prev = 0;
    const beds: SVGElement[] = [];
    const soils: { y: number; year: number }[] = [];
    const lay = (thick: number, fill: string, seed: number, brush = 0.7) => {
      if (thick <= 0) return;
      beds.push(thick < 4 ? svg('rect', { x: 0, y: y - thick, width: X1, height: thick + 0.5, fill }) : bed(flat(y - thick), flat(y), fill, seed, brush));
      y -= thick;
    };
    let filled = 1;
    quakes.forEach((q, k) => {
      const peat = Math.max(3, (q - prev) * PX);
      soils.push({ y: y - peat / 2, year: q });
      lay(peat, PEAT, k + 3);
      // Tsunami sand, then tidal mud until the surface is back up to marsh level.
      filled = Math.min(1, (years - q) / 130);
      lay(SAND, '#ecc66f', 1);
      lay(MUD * filled, '#93a0a6', k + 9);
      prev = Math.min(years, q + 130);
    });
    lay((years - prev) * PX, PEAT, 30);
    const last = quakes[quakes.length - 1];
    const since = last === undefined ? Infinity : years - last;
    // High tide stands over the dropped marsh until mud has built it back up.
    const deepWater = 20 * (1 - filled);
    const dead = since < 400;
    const tree = (x: number, tall: number) => svg('g', {},
      dead ? svg('g') : svg('path', { d: `M${x},${y - tall}l-${tall * 0.27},${tall * 0.4}h7l-11,${tall * 0.36}h${tall * 0.54 + 8}l-11,-${tall * 0.36}h7Z`, fill: '#3f6b4c' }),
      svg('path', { d: dead ? `M${x},${y + 1}V${y - tall}M${x},${y - tall * 0.5}l9,-8M${x},${y - tall * 0.68}l-8,-7` : `M${x},${y + 1}v-${tall * 0.26}`, stroke: dead ? '#8c8680' : '#5a4630', 'stroke-width': dead ? 3.4 : 5, fill: 'none', 'stroke-linecap': 'round' }));
    parts.push(
      LOOK.ink(12, 24, `Year ${Math.round(years).toLocaleString('en-US')}`, { as: 'title' }), LOOK.ink(W - 12, 24, `${quakes.length} buried soil${quakes.length === 1 ? '' : 's'}`, { anchor: 'end' }),
      deepWater > 0.5 ? svg('rect', { x: 0, y: y - deepWater, width: X1, height: deepWater + 1, fill: FILL.water }) : null,
      bed(flat(BOT), flat(H), '#8b7a66', 2, 0.5), ...beds,
      line(0, y, X1, y, INK, 1.6), line(X1, y, X1, H, INK, 1.2),
      ...[[52, 62], [112, 50], [166, 58]].map(([x, tall]) => tree(x, tall)),
      LOOK.ink(192, y - 38, dead ? 'dead cedars' : 'red cedars', { color: dead ? LOOK.color.soft : LOOK.deep('#3f6b4c') }),
      line(0, y - deepWater - 1, X1 + 14, y - deepWater - 1, LOOK.deep(COL.water), 1.8, { 'stroke-dasharray': '6 4' }),
      LOOK.ink(X1 + 18, y - deepWater + 3, 'high tide', { color: LOOK.deep(COL.water) }),
      since < 60 ? arrow(X1 + 32, y - 54, X1 + 32, y - 28, LOOK.deep(COL.heat), 3.4) : null, since < 60 ? LOOK.ink(X1 + 44, y - 38, 'drops 1.5 m', { color: LOOK.deep(COL.heat) }) : null,
      LOOK.ink(12, H - 7, 'older mud', { color: '#fff8ea' }),
    );
    // Name each buried soil beside the cut, nudged apart where two lie close.
    let below = Infinity;
    soils.forEach((s, k) => {
      const at = Math.min(s.y + 4, below - 15);
      below = at;
      parts.push(line(X1, s.y, X1 + 16, at - 4, INK, 1), LOOK.ink(X1 + 20, at, `soil ${k + 1}, year ${s.year.toLocaleString('en-US')}`));
    });
    if (soils.length) parts.push(svg('rect', { x: 84, y: H - 16, width: 12, height: 10, fill: '#ecc66f' }), LOOK.ink(101, H - 7, 'tsunami sand', { color: '#fff8ea' }), svg('rect', { x: 188, y: H - 16, width: 12, height: 10, fill: '#93a0a6' }), LOOK.ink(205, H - 7, 'tide mud', { color: '#fff8ea' }));
    redraw(g, ...parts);
    if (!isOpen()) return;
    f.readout.textContent = quakes.length === 0
      ? 'A salt marsh at the edge of a bay. Its grasses trap mud and their roots build soil, so the marsh keeps level with high tide. Play the years.'
      : since < 60
        ? `An earthquake: the coast dropped about 1.5 m in minutes. The tsunami that followed spread a thin sheet of sand over the marsh, which now lies below the tides; grey tidal mud settles on it, and salt water kills the cedars.`
        : `${quakes.length} earthquake${quakes.length > 1 ? 's' : ''} so far. After each, tidal mud built back up to marsh level and a new marsh grew, but the old soil stays buried below, capped by sand and mud: a record of the drop.`;
    if (quakes.length >= 3 && t.goal === 'buried') t.done();
  };
  const ys = slider('Years', 0, SPAN, 10, 0, (v) => `${v}`, (v) => { years = v; paint(); }, 'old');
  isOpen = guessFirst(t, f, {
    ask: 'This marsh sits on the coast above the Cascadia megathrust, inland of the band nearest the trench. What happens to it in a great earthquake? Guess first.',
    options: ['It drops into the reach of the tides', 'It rises out of the reach of the tides', 'It stays where it is'],
    answer: 0, reveal: 'done',
    sliders: [ys],
    after: () => paint(),
  });
  f.controls.append(player(ys, ctx, { seconds: 16 }).node, ys.node);
  paint();
  return f.node;
});

// ---- C1: the tsunami crosses the Pacific -------------------------------------------------------

/** Points along the Cascadia trench, east longitudes past 180 to match the Pacific relief. */
const TRENCH: [number, number][] = [[234.6, 40.4], [234.8, 42.0], [234.7, 44.0], [234.6, 46.0], [234.3, 47.6], [233.6, 48.6], [232.6, 49.6]];

/** Hours for a tsunami from the trench to reach each cell of sea, from the speed of a long wave, √(g × depth). */
export function arrivalHours(r: Relief): Float32Array {
  const Wd = r.width;
  const Hd = r.height;
  const hours = new Float32Array(Wd * Hd).fill(Infinity);
  const heap = new Heap();
  const sea = (i: number) => r.z[i] < -20;
  const speed = (i: number) => Math.sqrt(9.81 * Math.max(50, -r.z[i])) * 3.6; // km/h
  for (let k = 1; k < TRENCH.length; k++)
    for (let u = 0; u <= 1; u += 0.05) {
      const i = cellOf(r, TRENCH[k - 1][0] + (TRENCH[k][0] - TRENCH[k - 1][0]) * u, TRENCH[k - 1][1] + (TRENCH[k][1] - TRENCH[k - 1][1]) * u);
      if (sea(i)) { hours[i] = 0; heap.push(0, i); }
    }
  const km = Array.from({ length: Hd }, (_, row) => cellSize(r, row) / 1000);
  while (heap.size) {
    const [h, i] = heap.pop();
    if (h > hours[i]) continue;
    const x = i % Wd;
    const y = (i - x) / Wd;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if ((dx || dy) && xx >= 0 && yy >= 0 && xx < Wd && yy < Hd) {
          const j = yy * Wd + xx;
          if (!sea(j)) continue;
          const d = km[y] * Math.hypot(dx, dy);
          const nh = h + (2 * d) / (speed(i) + speed(j));
          if (nh < hours[j]) { hours[j] = nh; heap.push(nh, j); }
        }
      }
  }
  return hours;
}

/** Japanese towns whose records of the 1700 tsunami Satake's team used, [east lon, lat]. */
const JAPAN: { name: string; at: [number, number] }[] = [
  { name: 'Miyako', at: [141.96, 39.64] },
  { name: 'Nakaminato', at: [140.6, 36.34] },
  { name: 'Tanabe', at: [135.38, 33.73] },
];

export const pacificFigure = figure(['crossed'], (ctx, t) => {
  const holder = el('div', {}, el('p.map-note', {}, 'Loading the map…'));
  const f = frame({ drawing: holder, lines: 3 });
  let hrs = 0;
  let relief: Relief | null = null;
  let view: ReturnType<typeof mapView> | null = null;
  let arrive: Float32Array | null = null;
  let shade: Float32Array | null = null;
  let ramp: ReturnType<typeof heightRamp> | null = null;
  let japan = 10;
  const marks = svg('g');
  const words = svg('g');
  const STILL = rgb('#cfe0e2');
  const SWEPT = rgb('#8fb9cd');
  const HOUR = rgb('#f4f8f6');
  const FRONT = rgb('#c4462f');
  /** Where the wave has got to every two hours, along the way to Japan. */
  let hours: { h: number; x: number; y: number }[] = [];
  const paint = () => {
    f.readout.textContent = hrs === 0
      ? 'Cascadia breaks along about 1,000 km of its length, and the sea floor above it lifts. Play the hours that follow.'
      : hrs < japan
        ? `${hrs.toFixed(1)} hours: the wave crosses the deep Pacific at 700 to 800 km an hour, slowing over shallower water. Nobody in Japan feels anything.`
        : `${hrs.toFixed(1)} hours: the wave reaches the Pacific coast of Japan, about ${Math.round(japan)} hours after the earthquake, with no earthquake felt there. That is the orphan tsunami.`;
    if (hrs >= japan && t.goal === 'crossed') t.done();
    if (!relief || !view || !arrive || !shade || !ramp) return;
    const a = arrive;
    view.paint({
      shade, relief: 0.6, ground: ramp,
      colorAt: (i, z) => (z >= -20 ? null : Math.abs(a[i] - hrs) < 0.16 && hrs > 0 ? FRONT : a[i] > hrs ? STILL : a[i] > 1 && Math.abs(a[i] - 2 * Math.round(a[i] / 2)) < 0.05 ? HOUR : SWEPT),
    });
    redraw(words, ...hours.filter((m) => m.h <= hrs - 0.3).map((m) => LOOK.ink(m.x, m.y, `${m.h} h`, { anchor: 'middle', edge: '#e4eff2' })));
  };
  const ts = slider('Hours after the earthquake', 0, 12, 0.1, 0, (v) => v.toFixed(1), (v) => { hrs = v; paint(); }, 'water');
  f.controls.append(player(ts, ctx, { seconds: 14 }).node, ts.node);
  paint();
  t.waitFor(
    reliefFor((p) => loadRelief(asset(p)), 'maps/pacific').then((r) => {
      relief = r;
      arrive = arrivalHours(r);
      const near = (lon: number, lat: number) => {
        const c = cellOf(r, lon, lat);
        let best = Infinity;
        for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
          const j = c + dy * r.width + dx;
          if (j >= 0 && j < arrive!.length) best = Math.min(best, arrive![j]);
        }
        return best;
      };
      japan = near(JAPAN[0].at[0], JAPAN[0].at[1]);
      if (!Number.isFinite(japan)) japan = 10;
      shade = hillshade(r, undefined, 4);
      ramp = heightRamp(r);
      view = mapView(r, { alt: 'A map of the North Pacific from Japan to North America. A red wave front spreads out from the Cascadia coast, crosses the ocean, and reaches Japan about ten hours later.' });
      view.svg.append(marks, words);
      for (const h of [2, 4, 6, 8]) {
        // Follow the straight way from Cascadia to Miyako until the wave's time is `h` hours.
        for (let u = 0; u <= 1; u += 0.004) {
          const [lon, lat] = [233 + (143 - 233) * u, 43 + (39 - 43) * u];
          const at = arrive[cellOf(r, lon, lat)];
          if (at < h || !Number.isFinite(at)) continue;
          const [x, y] = view.xy(lon, lat);
          hours.push({ h, x, y });
          break;
        }
      }
      redraw(marks, ...mapLines(view, [{ points: TRENCH, color: '#c4462f', width: 3 }]), ...mapLabels(view, [
        ...JAPAN.map((j) => ({ lon: j.at[0], lat: j.at[1], text: j.name, side: 'right' as const })),
        { lon: 233.6, lat: 46.4, text: 'Cascadia', side: 'left' },
      ]));
      for (const n of marks.querySelectorAll('text')) n.style.fontSize = '13.5px';
      holder.replaceChildren(view.node, mapKey([{ text: 'Wave front', color: '#c4462f' }, { text: 'Sea it has crossed, a line every 2 hours', color: '#8fb9cd' }]), el('p.map-credit', {}, `Depths: ${r.meta.credit}. Travel times computed from the ocean depth, as a long wave travels at √(g × depth).`));
      paint();
    }).catch(() => holder.replaceChildren(el('p.map-note', {}, 'The map could not be loaded here.'))),
  );
  return f.node;
});

