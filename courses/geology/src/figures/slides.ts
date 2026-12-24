// Lessons S3 and S4: a bluff of sand on clay through a winter of rain (also
// used on Whidbey), and loose wet fill shaken until it liquefies.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { COL, figure, guessFirst, pills, player, slider } from './kit';
import { bed, INK, LOOK } from './look';
import { arrow, FILL, said, shape, tuck } from './pieces';
import { axes } from '../../../../models/diagram-art/src/axes';

const W = 400;
const SAND = '#dcc08a';
const [BLUE, RED] = [LOOK.deep(COL.water), LOOK.deep(COL.heat)];

// ---- S3 and W3: a bluff of sand on clay through a winter --------------------------------------

const DAYS = 120;
/** Daily rain, mm, for three winters starting 1 December. */
export function winterRain(kind: number): number[] {
  const out: number[] = [];
  for (let d = 0; d < DAYS; d++) {
    if (kind === 0) out.push(5);
    else if (kind === 1) out.push((d >= 20 && d < 30) || (d >= 70 && d < 80) ? 30 : 0);
    else {
      // 1996-97: a snowy Christmas, then warm rain on the snow at New Year, more storms in March.
      const storm = d >= 26 && d < 33 ? 34 : d >= 88 && d < 95 ? 26 : 0;
      out.push(storm + (d % 3 === 0 ? 4 : 2));
    }
  }
  return out;
}
/** Water stored in the sand above the clay, mm, day by day: rain soaks in, the clay lets it out slowly through the bluff face. */
export function stored(rain: readonly number[]): number[] {
  const out: number[] = [];
  let s = 0;
  for (const r of rain) {
    s += 0.8 * r - 0.06 * s;
    out.push(s);
  }
  return out;
}
/** The stored water at which the slope above the clay gives way, mm. */
export const FAILS_AT = 150;
const WINTERS = ['Steady: 5 mm every day', 'Same total, in two stormy fortnights', 'Like 1996–97'];

/** A day of the winter, in words. */
const dayName = (d: number, month: 'long' | 'short') => new Date(Date.UTC(1996, 11, 1 + d)).toLocaleDateString('en-US', { day: 'numeric', month, timeZone: 'UTC' });

// What it is for: working out that the bluff fails when rain comes faster than
// the ground can drain it, not from how much falls in all. The line of water
// on the chart is the same water drawn in the sand above it.
export const bluffFigure = figure(['failed'], (ctx, t) => {
  const f = LOOK.frame(W, 292, 4);
  f.svg.setAttribute('aria-label', 'A coastal bluff cut through: sand on top of clay, with the sea at its foot. Rain soaks into the sand and collects on the clay. Below, a chart of each day’s rain and of the water held in the sand, with the level at which the slope fails.');
  const g = svg('g');
  f.svg.append(g);
  let kind = 0;
  let day = 0;
  let isOpen: () => boolean = () => false;
  const [TOP, CONTACT, BEACH, FOOT] = [48, 124, 176, 188];
  const face = (y: number) => 200 + ((y - TOP) / (BEACH - TOP)) * 112; // x of the bluff face at height y
  const a = axes(LOOK, {
    x: 40, y: 212, w: 348, h: 56,
    across: { from: 0, to: DAYS, marks: [[0, 'Dec 1'], [31, 'Jan 1'], [62, 'Feb 1'], [90, 'Mar 1'], [DAYS, 'Mar 31']] },
    up: { from: 0, to: 200, marks: [], name: 'rain each day (bars), water in the sand (line)' },
  });
  tuck(a.ground, 388, 'Mar 31');
  tuck(a.ground, 40, 'Dec 1', 'start');
  const paint = () => {
    const rain = winterRain(kind);
    const st = stored(rain);
    const failDay = st.findIndex((v) => v >= FAILS_AT);
    const failed = failDay >= 0 && day >= failDay;
    const now = Math.min(day, DAYS - 1);
    const h = Math.min(66, (st[now] / FAILS_AT) * 58);
    const wt = CONTACT - h;
    const back = failed ? 30 : 0;
    const edge = (y: number) => face(y) - back - (failed ? (CONTACT - y) * 0.06 : 0);
    const parts: (SVGElement | null)[] = [
      shape([[face(BEACH) - 6, BEACH], [W, BEACH], [W, FOOT], [face(BEACH) - 6, FOOT]], FILL.water),
      line(face(BEACH), BEACH, W, BEACH, BLUE, 1.2),
      bed([[0, CONTACT], [face(CONTACT), CONTACT], [face(BEACH), BEACH], [face(BEACH) + 8, FOOT]], [[0, FOOT], [face(BEACH) + 8, FOOT]], FILL.clay, 4),
      bed([[0, TOP], [edge(TOP), TOP], [edge(CONTACT), CONTACT]], [[0, CONTACT], [edge(CONTACT), CONTACT]], SAND, 2),
      // The water the clay holds up.
      h > 1 ? shape([[0, wt], [edge(wt), wt], [edge(CONTACT), CONTACT], [0, CONTACT]], COL.water, { 'fill-opacity': 0.5 }) : null,
      h > 1 ? line(0, wt, edge(wt), wt, BLUE, 1.6) : null,
    ];
    if (failed) parts.push(
      svg('polyline', { points: said([[face(TOP), TOP], [face(CONTACT), CONTACT]]), fill: 'none', stroke: INK, 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }),
      bed([[edge(CONTACT) - 2, CONTACT - 10], [face(CONTACT) + 4, CONTACT - 5], [face(154) + 10, 146], [face(BEACH) + 18, 167], [face(BEACH) + 62, FOOT - 6]], [[edge(CONTACT) - 2, CONTACT], [face(CONTACT), CONTACT], [face(BEACH), BEACH], [face(BEACH) + 10, FOOT], [face(BEACH) + 62, FOOT]], '#c2a26c', 7),
      LOOK.ink(face(TOP) + 26, TOP + 14, `slid on ${dayName(failDay, 'long')}`, { color: RED }), LOOK.soft(face(TOP) + 26, TOP + 29, 'dashed: the face before'),
    );
    else for (let k = 0; k < Math.min(3, Math.ceil(h / 14)); k++) parts.push(arrow(face(CONTACT - 5 - k * 11) + 1, CONTACT - 5 - k * 11, face(CONTACT - 5 - k * 11) + 19, CONTACT - 3 - k * 11, BLUE, 1.6));
    parts.push(
      LOOK.ink(10, 18, dayName(day, 'long'), { as: 'title' }),
      LOOK.ink(10, TOP + 18, 'sand washed from the ice'),
      LOOK.ink(10, CONTACT + 22, 'clay and silt from an old lake', { color: '#1d2327' }), LOOK.soft(10, CONTACT + 37, 'water passes through it very slowly', { color: '#1d2327' }),
      LOOK.soft(392, BEACH - 6, 'sea', { anchor: 'end', color: BLUE }),
      h > 1 ? LOOK.ink(10, h > 22 ? CONTACT - 6 : wt - 5, 'water held up by the clay', { color: '#173a4d' }) : null,
    );
    const mm = rain[now];
    if (mm > 0) for (let k = 0; k < Math.min(26, 6 + mm); k++) { const [x, y] = [128 + ((k * 47) % 262), 8 + ((k * 13) % 26)]; parts.push(line(x, y, x - 3, y + 9, BLUE, 1.3, { opacity: 0.7 })); }
    // The chart: the whole winter's rain is known, the water is worked out day by day.
    const low = 268;
    parts.push(...a.ground);
    rain.forEach((r, d) => { if (r > 0) parts.push(svg('rect', { x: a.X(d).toFixed(1), y: (low - r * 0.8).toFixed(1), width: 2.2, height: (r * 0.8).toFixed(1), fill: COL.water, opacity: d <= day ? 0.65 : 0.25 })); });
    parts.push(
      a.curve([[0, FAILS_AT], [DAYS, FAILS_AT]], RED, 1.3, '5 4'),
      a.curve(st.slice(0, now + 1).map((v, d) => [d, Math.min(200, v)] as const), BLUE),
      a.dot(now, Math.min(200, st[now]), BLUE),
      LOOK.ink(384, a.Y(FAILS_AT) - 4, 'slope fails', { anchor: 'end', color: RED }),
      LOOK.soft(34, a.Y(FAILS_AT) + 4, '150', { anchor: 'end' }), LOOK.soft(34, low + 1, '0 mm', { anchor: 'end' }),
    );
    redraw(g, ...parts);
    if (!isOpen()) return;
    const total = Math.round(rain.slice(0, day + 1).reduce((x, y) => x + y, 0));
    f.readout.textContent = failed
      ? `${dayName(day, 'long')}: ${total} mm of rain so far. The water above the clay rose faster than the clay and the bluff face could let it out. Soaked and heavy, with water pushing the grains apart, the sand slid onto the beach on ${dayName(failDay, 'long')}.`
      : `${dayName(day, 'long')}: ${total} mm of rain so far. Water seeps out where the sand meets the clay. ${st[now] > FAILS_AT * 0.6 ? 'The water in the sand is getting high.' : 'It drains about as fast as it comes in.'}`;
    if (failed && t.goal === 'failed') t.done();
  };
  const ks = pills('Winter', { options: WINTERS, value: 0, onInput: (v) => { kind = v; paint(); }, color: 'water' });
  const ds = slider('Day', 0, DAYS - 1, 1, 0, (v) => dayName(v, 'short'), (v) => { day = v; paint(); }, 'old');
  isOpen = guessFirst(t, f, {
    ask: 'Two winters bring the bluff the same 600 mm of rain. In one, a little falls every day. In the other, it all comes in two stormy fortnights. Which brings the bluff down? Guess first, then play both winters.',
    options: ['The steady winter', 'The stormy winter', 'Neither: it is the same amount of water', 'Both'],
    answer: 1, reveal: 'done',
    sliders: [ks, ds],
    after: () => paint(),
  });
  f.controls.append(ks.node, player(ds, ctx, { seconds: 14 }).node, ds.node);
  paint();
  return f.node;
});

// ---- S4: liquefaction -------------------------------------------------------------------------

/** How fast the water pressure between loose grains builds, per second, at a peak shaking of `g`. Dense ground never gets there. */
export const buildRate = (g: number, loose: boolean) => (loose ? Math.max(0, g - 0.08) * 0.35 : Math.max(0, g - 0.6) * 0.35);
const SHAKE_S = 30;


// What it is for: seeing why loose wet ground flows and dense ground holds.
// The bar under each box is the reason: shaking raises the water's pressure
// until it carries the whole weight and the grains no longer touch.
export const liquefyFigure = figure(['liquefied'], (ctx, t) => {
  const f = LOOK.frame(W, 274, 4);
  f.svg.setAttribute('aria-label', 'Two buildings on two boxes of ground under the same shaking. On the left dense glacial soil, its grains packed tight. On the right loose sand full of water. A bar under each shows how much of the weight the water between the grains carries.');
  let peak = 0.05;
  let sec = 0;
  let isOpen: () => boolean = () => false;
  const [GROUND, DEEP, BW] = [100, 110, 178];
  // Everything is drawn once and only moved after that, so the shaking runs smoothly.
  const ground = (x0: number, loose: boolean) => {
    const r = loose ? 6.1 : 7.6;
    const grains = Array.from({ length: 77 }, (_, i) => {
      const [row, col] = [Math.floor(i / 11), i % 11];
      return { row, col, x: x0 + 9 + col * 15.4 + (row % 2) * 6.6, y: GROUND + 9 + row * 15.2, node: svg('circle', { r, fill: loose ? '#e2c88f' : (row * 3 + col * 5) % 4 ? '#a8946f' : '#96835f' }) };
    });
    const house = svg('g', {}, svg('rect', { x: -31, y: -62, width: 62, height: 70, fill: '#7a5a4a' }), svg('path', { d: 'M-34,-62h68', stroke: INK, 'stroke-width': 3 }),
      ...[0, 1].flatMap((q) => [0, 1, 2].map((c) => svg('rect', { x: -23 + c * 18, y: -51 + q * 23, width: 10, height: 13, fill: '#f3dfae' }))));
    const box = svg('svg', { x: x0, y: GROUND, width: BW, height: DEEP, viewBox: `${x0} ${GROUND} ${BW} ${DEEP}` },
      svg('rect', { x: x0, y: GROUND, width: BW, height: DEEP, fill: loose ? FILL.water : '#6f6049' }), ...grains.map((q) => q.node));
    const boil = svg('g', { visibility: 'hidden' },
      svg('path', { d: `M${x0 + 138},${GROUND}l14,-9l14,9Z`, fill: '#cfb37a' }),
      svg('path', { d: `M${x0 + 152},${GROUND - 8}V${GROUND - 26}M${x0 + 151},${GROUND - 14}q-3,-14 -10,-12M${x0 + 153},${GROUND - 14}q3,-14 10,-12`, fill: 'none', stroke: BLUE, 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
      LOOK.ink(x0 + BW, GROUND - 34, 'sand boil', { anchor: 'end', color: BLUE }));
    const fill = svg('rect', { x: x0, y: 236, width: 0, height: 9, fill: COL.water });
    const says = LOOK.soft(x0, 262, '');
    f.svg.append(house, box, boil,
      LOOK.ink(x0, 227, loose ? 'loose wet fill: weight' : 'dense glacial soil: weight'),
      svg('rect', { x: x0, y: 236, width: BW, height: 9, fill: '#ffffff', opacity: 0.6 }), fill, svg('rect', { x: x0, y: 236, width: BW, height: 9, fill: 'none', stroke: INK, 'stroke-width': 0.8 }), says);
    return () => {
      const rate = buildRate(peak, loose);
      const ru = Math.min(1, rate * sec);
      const after = rate > 0 ? Math.max(0, sec - 1 / rate) : 0;
      const jig = sec > 0 && sec < SHAKE_S ? Math.sin(sec * 7.3) * peak * 11 : 0;
      const gap = loose ? 0.8 + ru * 2.6 : 0;
      for (const q of grains) {
        q.node.setAttribute('cx', (q.x + jig + Math.sin(q.row * 3 + q.col) * gap).toFixed(2));
        q.node.setAttribute('cy', (q.y + Math.cos(q.row + q.col * 2) * gap).toFixed(2));
      }
      house.setAttribute('transform', `translate(${(x0 + 76 + jig).toFixed(2)} ${(GROUND + Math.min(30, after * 4)).toFixed(2)}) rotate(${Math.min(9, after * 1.3).toFixed(2)})`);
      boil.setAttribute('visibility', ru >= 1 ? 'visible' : 'hidden');
      fill.setAttribute('width', (BW * ru).toFixed(1));
      fill.setAttribute('fill', ru >= 1 ? COL.heat : COL.water);
      says.textContent = ru >= 1 ? 'all carried by the water' : `${Math.round(ru * 100)}% carried by the water`;
      says.setAttribute('fill', ru >= 1 ? RED : INK);
    };
  };
  const both = [ground(14, false), ground(208, true)];
  const clock = LOOK.ink(14, 22, '', { as: 'title' });
  f.svg.append(clock);
  const paint = () => {
    both.forEach((move) => move());
    clock.textContent = sec === 0 ? 'before the shaking' : `${Math.round(sec)} s at ${peak.toFixed(2)} g`;
    if (!isOpen()) return;
    const ruL = Math.min(1, buildRate(peak, true) * sec);
    f.readout.textContent = sec === 0
      ? `Peak shaking ${peak.toFixed(2)} g. Start the quake.`
      : ruL >= 1
        ? 'Shaking squeezed the water between the loose grains faster than it could escape, until it carried the whole weight and the grains lost touch. The sand flows, the building sinks and tilts, and water and sand spout out. The dense soil, packed tight already, holds.'
        : `The water pressure between the loose grains is ${Math.round(ruL * 100)}% of the weight they carry. ${peak <= 0.08 ? 'Shaking this gentle never gets there.' : sec >= SHAKE_S ? 'The shaking stopped before it got there.' : 'It is still rising.'}`;
    if (ruL >= 1 && t.goal === 'liquefied') t.done();
  };
  const ps = slider('Peak shaking', 0.05, 0.4, 0.01, peak, (v) => `${v.toFixed(2)} g`, (v) => { peak = v; paint(); }, 'heat');
  const ss = slider('Seconds of shaking', 0, SHAKE_S, 0.1, 0, (v) => `${Math.round(v)} s`, (v) => { sec = v; paint(); }, 'old');
  isOpen = guessFirst(t, f, {
    ask: 'The same earthquake shakes two buildings. One stands on dense soil the glaciers packed down. The other stands on loose sand pumped in as fill a century ago, soaked with seawater. What happens to the building on fill? Guess first.',
    options: ['It sinks and tilts as the sand starts to flow like a liquid', 'Nothing different: sand is sand', 'It is safer, because loose sand soaks up the shaking'],
    answer: 0, reveal: 'done',
    sliders: [ps, ss],
    after: () => paint(),
  });
  f.controls.append(ps.node, player(ss, ctx, { seconds: 10 }).node, ss.node);
  paint();
  return f.node;
});
