// The Seattle branch (S1-S4): the Puget lobe advancing over the lowland and
// back again on a map; the Seattle fault's quake about 900 CE in a cross-
// section, with the raised beach, the landslide into the lake and the wave.
// The bluff (S3) and the shaken fill (S4) are in slides.ts.

import { el, svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { heightRamp, hillshade, loadRelief, mapKey, mapLabels, mapView, makeRelief, reliefFor, rgb, type Relief } from 'didactics/maps';
import { asset } from '../asset';
import { COL, figure, frame, guessFirst, player, slider } from './kit';
import { bed, INK, LOOK } from './look';
import { arrow as pointer, FILL, said } from './pieces';
import { lonLats } from './mapkit';

const W = 400;
const ICE = rgb('#e4eff7');
const SEA_TODAY = rgb('#a9c8dc');

// ---- S1: the Puget lobe ------------------------------------------------------------------

/** Where the ice front stood, latitude, `ya` years ago: at Seattle by 17,400, past Olympia by 16,900, then back north fast. */
export function frontLat(ya: number): number {
  const north = 48.75;
  const south = 47.0;
  if (ya >= 17400) return north - ((20000 - ya) / 2600) * (north - SEATTLE[1]);
  if (ya >= 16900) return SEATTLE[1] - ((17400 - ya) / 500) * (SEATTLE[1] - south);
  return Math.min(north, south + ((16900 - ya) / 900) * (north - south));
}
/** The ice surface, metres, `km` behind the front: the square-root profile of an ice sheet on a soft bed. */
export const iceSurface = (km: number) => (km <= 0 ? -Infinity : 4 * Math.sqrt(km * 1000));
/** Words on the map, px on a phone. */
const TYPE = 13;
const SEATTLE: [number, number] = [-122.33, 47.61];
/** Rows left off the top of the relief, north of Whidbey, so the map and its slider fit one phone screen. */
const TRIM = 112;
const trimmed = (r: Relief) => makeRelief({ ...r.meta, height: r.height - TRIM, y0: r.meta.y0 + TRIM * r.meta.step }, r.z.slice(TRIM * r.width));

export const lobeFigure = figure(['covered'], (ctx, t) => {
  const holder = el('div', {}, el('p.map-note', {}, 'Loading the map…'));
  const f = frame({ drawing: holder, lines: 3 });
  let ya = 20000;
  let maxSeen = false;
  let relief: Relief | null = null;
  let view: ReturnType<typeof mapView> | null = null;
  let lats: Float64Array | null = null;
  let shade: Float32Array | null = null;
  let ramp: ReturnType<typeof heightRamp> | null = null;
  const marks = svg('g');
  const paint = () => {
    const front = frontLat(ya);
    const over = Math.max(0, iceSurface((SEATTLE[1] - front) * 111) - 50);
    if (ya <= 16950 && ya >= 16850) maxSeen = true;
    f.readout.textContent = front >= 48.7
      ? `${ya.toLocaleString('en-US')} years ago. The ice is still in Canada and the north of the Sound; ${ya > 17000 ? 'it is coming south.' : 'it has gone back north, and the sea has flooded in behind it.'}`
      : over >= 25
        ? `${ya.toLocaleString('en-US')} years ago. The front is near latitude ${front.toFixed(1)}°. Over Seattle the ice is about ${(Math.round(over / 50) * 50).toLocaleString('en-US')} m thick, flowing south. Only the Olympics and the Cascades stand above it.`
        : `${ya.toLocaleString('en-US')} years ago. The front is near latitude ${front.toFixed(1)}°, ${ya > 16900 ? 'advancing south toward Seattle' : 'north of Seattle now, wasting back'}.`;
    if (maxSeen && ya <= 16200 && t.goal === 'covered') t.done();
    if (!relief || !view || !lats || !shade || !ramp) return;
    const z = relief.z;
    view.paint({
      shade, relief: 0.85, ground: ramp,
      colorAt: (i) => {
        // Where the ice met the mountains it piled against them but did not bury them.
        const surf = Math.min(1100, iceSurface((lats![i] - front) * 111));
        return z[i] < surf ? ICE : z[i] <= 0 ? SEA_TODAY : null;
      },
    });
    // The front, as a line across the lowland, and the ice over Seattle as a number.
    const [fx0, fy] = view.xy(-123.35, front);
    const [fx1] = view.xy(-121.9, front);
    const shown = fy > 24;
    const [sx, sy] = view.xy(...SEATTLE);
    redraw(marks,
      ...(shown ? [line(fx0, fy, fx1, fy, '#fffaf0', 6), line(fx0, fy, fx1, fy, LOOK.deep(COL.water), 3), LOOK.ink(fx0 + 4, fy - 9, 'ice front', { color: LOOK.deep(COL.water), edge: '#fffaf0' })] : []),
      ...(over >= 25 ? [LOOK.ink(sx + 9, sy + 21, `${(Math.round(over / 50) * 50).toLocaleString('en-US')} m of ice`, { color: LOOK.deep(COL.water), edge: '#fffaf0' })] : []),
      ...mapLabels(view, [
      { lon: SEATTLE[0], lat: SEATTLE[1], text: 'Seattle', side: 'right' },
      { lon: -122.9, lat: 47.04, text: 'Olympia', side: 'right' },
      { lon: -122.44, lat: 47.25, text: 'Tacoma', side: 'right' },
      { lon: -122.62, lat: 48.17, text: 'Whidbey Island', side: 'left' },
    ]));
    for (const n of marks.querySelectorAll('text')) n.style.fontSize = `${TYPE * view.w / 390}px`;
  };
  const ts = slider('Years ago', 0, 100, 0.5, 0, (v) => `${Math.round(20000 - v * 45).toLocaleString('en-US')}`, (v) => { ya = Math.round(20000 - v * 45); paint(); }, 'water');
  f.controls.append(player(ts, ctx, { seconds: 18 }).node, ts.node);
  paint();
  t.waitFor(
    reliefFor((p) => loadRelief(asset(p)), 'maps/puget').then((whole) => {
      const r = trimmed(whole);
      relief = r;
      const ll = lonLats(r);
      lats = new Float64Array(r.z.length);
      for (let i = 0; i < r.z.length; i++) {
        lats[i] = ll[i * 2 + 1];
      }
      shade = hillshade(r, undefined, 2);
      ramp = heightRamp(r);
      view = mapView(r, { alt: 'A shaded relief map of the Puget Lowland from Whidbey Island to Olympia, between the Olympic Mountains and the Cascades. A sheet of ice comes south down the lowland, covers Seattle about a kilometre deep and reaches just past Olympia, then shrinks back north and the sea fills the troughs it leaves.' });
      view.svg.append(marks);
      holder.replaceChildren(view.node, mapKey([{ text: 'Ice', color: '#dcebf5' }, { text: 'Sea today', color: '#a9c8dc' }]), el('p.map-credit', {}, `Heights: ${r.meta.credit}. Ice front and thickness simplified.`));
      paint();
    }).catch(() => holder.replaceChildren(el('p.map-note', {}, 'The map could not be loaded here.'))),
  );
  return f.node;
});

// ---- S2: the Seattle fault --------------------------------------------------------------

const SEA = 110;
/** Pixels for the 7 m of uplift: the heights are greatly exaggerated. */
const LIFT = 24;
const FAULT_TOP: [number, number] = [150, 140];
const FAULT_BOT: [number, number] = [92, 240];
const southSurface: [number, number][] = [[-30, 90], [0, 92], [40, 94], [46, SEA], [62, SEA], [76, 140], [FAULT_TOP[0], 140]];
const northSurface: [number, number][] = [[FAULT_TOP[0], 140], [214, 140], [232, SEA - 2], [250, 88], [292, 86], [302, 98], [306, 100]];
/** The slope above the lake, and the slab of it that fails. */
const LAKE = 102;
const slopeEnd: [number, number][] = [[306, 100], [330, 152], [400, 152]];
/** The time shown, seconds: the quake runs as it did, then the minutes the wave takes to cross go by faster. */
const clockAt = (s: number) => (s <= 14 ? s : 14 + (s - 14) * 6);
const sayClock = (s: number) => { const c = Math.round(clockAt(s)); return c < 60 ? `${c} s` : `${Math.floor(c / 60)} min${c % 60 ? ` ${c % 60} s` : ''}`; };

// What it is for: seeing the south side ride up the sloping fault, and that the
// one slip explains the raised beach, the wave and the drowned forest.
export const seattleFaultFigure = figure(['raised'], (ctx, t) => {
  const DROP = 34;
  const H = 282;
  const f = LOOK.frame(W, H, 4);
  f.svg.setAttribute('aria-label', 'A cross-section from Restoration Point in the south, across Puget Sound to Seattle and Lake Washington. The Seattle fault slopes down to the south. When it slips, the south side rides up it, lifting the shore and the sea floor; a wave spreads across the Sound and a wooded slab slides into the lake.');
  const g = svg('g', { transform: `translate(0 ${DROP})` });
  f.svg.append(g);
  let s = 0;
  let isOpen: () => boolean = () => false;
  const [RED, BLUE] = [LOOK.deep(COL.heat), LOOK.deep(COL.water)];
  const move = (p: [number, number][], dy = 0, dx = 0) => p.map(([x, y]): [number, number] => [x + dx, y + dy]);
  const paint = () => {
    const slip = Math.min(1, s / 12);
    const up = LIFT * slip;
    // Along the fault, not straight up: the south side comes north over the other as it rises.
    const over = (up * (FAULT_TOP[0] - FAULT_BOT[0])) / (FAULT_BOT[1] - FAULT_TOP[1]);
    const slide = Math.max(0, Math.min(1, (s - 14) / 18));
    const waveT = s - 10;
    const hump = (x: number) => {
      if (waveT <= 0) return 0;
      const a = 11 * Math.min(1, waveT / 4);
      const c1 = 110 + waveT * 2.4;
      const c2 = 110 - waveT * 2.4;
      return a * (Math.exp(-(((x - c1) / 16) ** 2)) + (c2 > 40 ? Math.exp(-(((x - c2) / 16) ** 2)) : 0));
    };
    const surf = Array.from({ length: 65 }, (_, i): [number, number] => [44 + i * 3, SEA - hump(44 + i * 3)]);
    const reached = waveT * 2.4 + 110 >= 226;
    const slabX = 34 * slide;
    const slabY = 44 * slide;
    const slab: [number, number][] = [[292, 86], [302, 98], [312, 112], [300, 112], [290, 98]];
    const trees = [292, 299, 306].flatMap((x, k) => {
      const bx = x + slabX;
      const by = [88, 95, 103][k] + slabY;
      return [line(bx, by, bx, by - 24, '#5a4632', 2), svg('polygon', { points: `${bx - 6},${by - 6} ${bx},${by - 28} ${bx + 6},${by - 6}`, fill: '#3f6b45' })];
    });
    const top: [number, number] = [FAULT_TOP[0] + over, FAULT_TOP[1] - up];
    const FOOT = H - DROP;
    // Where the fault line meets the foot of the drawing.
    const footX = FAULT_TOP[0] - ((FOOT - FAULT_TOP[1]) * (FAULT_TOP[0] - FAULT_BOT[0])) / (FAULT_BOT[1] - FAULT_TOP[1]);
    const south = move(southSurface, -up, over);
    const wet = { fill: FILL.water };
    const step = clockAt(s);
    const parts: (SVGElement | null)[] = [
      svg('polygon', { points: `${said([[44, 160], ...surf, [236, 160]])}`, ...wet }),
      svg('polyline', { points: said(surf), fill: 'none', stroke: BLUE, 'stroke-width': 1.6 }),
      svg('rect', { x: 300, y: LAKE, width: 100, height: 60, ...wet }), line(306, LAKE, W, LAKE, BLUE, 1.6),
      bed([...northSurface, ...slopeEnd.slice(1)], [[footX, FOOT], [W, FOOT]], '#a9b0ae', 6),
      ...(slide > 0 ? [svg('polygon', { points: said(move(slab, slabY, slabX)), fill: '#8b8f88' })] : []),
      ...trees,
      bed(south, [[-30, FOOT], [footX, FOOT], top], '#cdb795', 3),
      // The fault, where the two sides touch: the rest of it is the south side's new nose.
      line(footX, FOOT, ...top, '#fff4dc', 4.4), line(footX, FOOT, ...top, RED, 2.4),
      slip > 0 ? svg('polyline', { points: said(southSurface), fill: 'none', stroke: INK, 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }) : null,
      slip > 0.5 ? line(46 + over, SEA - up, 62 + over, SEA - up, BLUE, 3.4) : null,
      LOOK.ink(12, 24 - DROP, s === 0 ? 'Before' : s <= 14 ? `${step} seconds` : `${sayClock(s)} on`, { as: 'title' }),
      LOOK.soft(12, 40 - DROP, '← south'), LOOK.soft(W - 12, 40 - DROP, 'north →', { anchor: 'end' }),
      LOOK.ink(12, 80 - up, 'Restoration Point'),
      LOOK.ink(262, 77, 'Seattle', { anchor: 'middle' }),
      LOOK.ink(392, LAKE - 24, 'Lake', { anchor: 'end', color: BLUE }),
      LOOK.ink(392, LAKE - 9, 'Washington', { anchor: 'end', color: BLUE }),
      LOOK.ink(205, SEA + 16, 'Puget Sound', { anchor: 'middle' }),
      LOOK.ink(footX + 44, 214, 'Seattle fault', { color: RED }),
      LOOK.soft(W - 10, FOOT - 9, 'heights greatly exaggerated', { anchor: 'end', color: INK }),
    ];
    if (slip > 0.5) parts.push(LOOK.ink(12, 154, 'old beach', { color: BLUE }), LOOK.ink(12, 169, `▲ ${Math.round(7 * slip)} m`, { color: BLUE }), svg('path', { d: `M44,142L${54 + over},${SEA - up + 3}`, stroke: BLUE, 'stroke-width': 1.3 }));
    if (slip > 0 && slip < 1) parts.push(pointer(36, 214, 56, 180, RED, 2.8));
    if (waveT > 2 && !reached) parts.push(LOOK.ink(Math.min(214, 110 + waveT * 2.4), SEA - 17, 'wave', { anchor: 'middle', color: BLUE, edge: LOOK.paper[0] }));
    if (reached) parts.push(line(224, SEA - 2, 246, SEA - 14, '#fff4dc', 8), line(224, SEA - 2, 246, SEA - 14, COL.sand, 5), LOOK.ink(206, SEA - 18, 'sand', { anchor: 'end' }), svg('path', { d: `M208,${SEA - 21}L230,${SEA - 8}`, stroke: INK, 'stroke-width': 1.3 }));
    redraw(g, ...parts);
    if (!isOpen()) return;
    f.readout.textContent = s === 0
      ? 'Before: the fault is locked. Run the quake.'
      : s < 12
        ? `The fault slips. The south side rides up the fault over the north side, lifting the seafloor and the shore at Restoration Point.`
        : !reached
          ? `The south side has risen about 7 m. The seafloor's jump has lifted the water above it into a wave. Shaking loosens a slab of hillside above Lake Washington${slide >= 1 ? ', which slid in with its trees still standing' : ''}.`
          : `After about five minutes the wave reaches the north shore of the Sound and leaves a sheet of sand. The old beach at Restoration Point now stands 7 m above the tide, and the slab with its forest rests on the lake floor, the trees still upright.`;
    if (reached && slide >= 1 && t.goal === 'raised') t.done();
  };
  const ss = slider('Time', 0, 60, 1, 0, sayClock, (v) => { s = v; paint(); }, 'heat');
  isOpen = guessFirst(t, f, {
    ask: 'The Seattle fault is a thrust: it slopes down to the south under the city. When it slips, which side goes up? Guess first, then run the quake.',
    options: ['The south side, riding up the slope of the fault', 'The north side, under downtown', 'Neither: the ground only shakes'],
    answer: 0, reveal: 'done',
    sliders: [ss],
    after: () => paint(),
  });
  f.controls.append(player(ss, ctx, { seconds: 14 }).node, ss.node);
  paint();
  return f.node;
});
