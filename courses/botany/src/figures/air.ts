// Lesson 2, Restoring the air: Priestley's jar of spent air with a sprig of
// mint, in light and dark, and a leaf's light curve for sun and shade leaves.

import { svg } from 'didactics/dom';
import { label, line, redraw, small, type P } from 'didactics/draw';
import { words } from '../../../../models/diagram-art/src/type';
import { COL, figure, frame, guessFirst, player, slider, toggles } from './kit';
import { cell, curve, INK, inked, LOOK, through, wash } from './look';

const W = 400;
const f1 = (v: number) => v.toFixed(1);

/** Oxygen below which a candle goes out, percent. */
export const CANDLE = 16.5;

/** Oxygen and carbon dioxide (percent) in a closed jar of spent air with a sprig of mint, day by day. */
export function mintJar(light: boolean, days: number): { o2: number; co2: number }[] {
  let o2 = 16;
  let co2 = 3;
  const out = [{ o2, co2 }];
  for (let d = 1; d <= days; d++) {
    // In light the leaf makes more oxygen than it uses; in the dark it only breathes.
    const net = light ? Math.min(0.32, co2 * 0.2) : -0.12;
    o2 = Math.max(0, o2 + net);
    co2 = Math.max(0, co2 - net);
    out.push({ o2, co2 });
  }
  return out;
}

export const mintFigure = figure(['both'], (ctx, t) => {
  const f = frame(W, 220, 3);
  const g = svg('g');
  f.svg.append(g);
  let light = true;
  let day = 0;
  let sawLight = false;
  let sawDark = false;
  const DAYS = 10;
  const paint = () => {
    const now = mintJar(light, DAYS)[day];
    const burns = now.o2 >= CANDLE;
    const gauge = (x: number, name: string, v: number, max: number, color: string, mark?: number) => [
      label(x, 30, name, { bold: true, fill: color }),
      svg('rect', { x, y: 40, width: 22, height: 130, fill: COL.grid, rx: 3 }),
      svg('rect', { x, y: 170 - (v / max) * 130, width: 22, height: (v / max) * 130, fill: color, rx: 3 }),
      small(x + 11, 186, `${v.toFixed(1)}%`, { anchor: 'middle', bold: true }),
      ...(mark !== undefined ? [line(x - 5, 170 - (mark / max) * 130, x + 27, 170 - (mark / max) * 130, COL.heat, 1.4, { 'stroke-dasharray': '3 2' }), small(x + 30, 174 - (mark / max) * 130, 'candle burns', { fill: COL.heat })] : []),
    ];
    redraw(g,
      svg('rect', { width: 170, height: 220, fill: light ? '#fbf3d6' : '#2c3138' }),
      ...(light ? [svg('circle', { cx: 150, cy: 22, r: 12, fill: COL.light })] : [small(150, 26, 'night', { anchor: 'middle', fill: '#c9d2dc' })]),
      svg('path', { d: 'M30,190 L30,70 Q30,46 54,46 L106,46 Q130,46 130,70 L130,190', fill: '#ffffff', 'fill-opacity': 0.25, stroke: '#7fa7b8', 'stroke-width': 2 }),
      svg('rect', { x: 20, y: 190, width: 120, height: 10, fill: COL.wood }),
      // The candle, and a sprig of mint in water.
      svg('rect', { x: 48, y: 158, width: 10, height: 32, fill: '#efe6d0' }),
      burns && day > 0 ? svg('path', { d: 'M53,156 q-5,-8 0,-16 q5,8 0,16', fill: COL.light }) : line(53, 158, 53, 152, COL.ink, 1),
      svg('rect', { x: 88, y: 170, width: 20, height: 20, fill: COL.water, opacity: 0.4 }),
      line(98, 172, 98, 110, COL.leaf, 2),
      ...[120, 134, 148].flatMap((y, i) => [svg('ellipse', { cx: 98 - 8, cy: y + i, rx: 8, ry: 3.5, fill: COL.leaf }), svg('ellipse', { cx: 98 + 8, cy: y - 3, rx: 8, ry: 3.5, fill: COL.leaf })]),
      ...gauge(200, 'Oxygen', now.o2, 22, COL.o2, CANDLE),
      ...gauge(310, 'CO₂', now.co2, 4, COL.co2),
      small(200, 212, `Day ${day}`, { soft: true }),
    );
    if (!open()) return;
    f.readout.textContent = day === 0
      ? `Air in which a candle has burned out, with a sprig of mint, sealed. ${light ? 'In daylight.' : 'Kept dark.'} Press Play.`
      : light
        ? `Day ${day}: in the light the mint takes in carbon dioxide and gives out oxygen. ${burns ? 'There is enough oxygen for a candle again.' : 'Not enough oxygen for a candle yet.'}`
        : `Day ${day}: in the dark the mint only breathes, like an animal: it uses oxygen and gives out carbon dioxide. The air is getting worse.`;
    if (day >= DAYS) {
      if (light && burns) sawLight = true;
      if (!light) sawDark = true;
    }
    if (sawLight && sawDark) t.done();
  };
  const days = slider('Day', 0, DAYS, 1, 0, (v) => `${v}`, (v) => { day = v; paint(); }, 'leaf');
  const play = player(days, ctx, { seconds: 6 });
  const sw = toggles(['Keep it dark'], [false], (on) => { light = !on[0]; days.set(0); });
  f.controls.append(sw.node, play.node, days.node);
  const open = guessFirst(t, f, {
    ask: 'In daylight the mint restores the air so a candle burns again. Keep the jar dark instead. What does the mint do to the air?',
    options: ['Restores it, only more slowly', 'Makes it worse', 'Nothing'],
    answer: 1,
    reveal: 'done',
    sliders: [days],
    buttons: sw.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- The light curve ---------------------------------------------------------------------------

/** Two leaves from the same tree: carbon fixed at full light, breathing, and gain per unit of light at low light. */
export const LEAVES = {
  sun: { name: 'Sun leaf', top: 20, breathe: 2, color: COL.light },
  shade: { name: 'Shade leaf', top: 6, breathe: 0.4, color: COL.leaf },
} as const;
const SLOPE = 0.05;

/** A leaf's net carbon gain (made minus breathed) at a light level, in micromoles of photons per square metre per second. */
export const net = (leaf: keyof typeof LEAVES, light: number) => {
  const l = LEAVES[leaf];
  return l.top * (1 - Math.exp((-SLOPE * light) / l.top)) - l.breathe;
};

/** The light at which a leaf breaks even. */
export const breakEven = (leaf: keyof typeof LEAVES) => {
  const l = LEAVES[leaf];
  return (-l.top / SLOPE) * Math.log(1 - l.breathe / l.top);
};

/** Full summer sun, micromoles of photons per square meter per second. */
const FULL = 2000;
/** The sheet behind the chart's words, and the same under the green band. */
const GROUND = '#ebf1da';
const BAND = '#ccdcb9';

/** A piece of leaf cut through: how many rows of tall cells it has is what its light and its upkeep pay for. */
function slice(x: number, y: number, w: number, rows: number, light: number): SVGElement[] {
  const cw = w / 8;
  const out: SVGElement[] = [];
  const layer = (at: number, h: number, box: number, k: number, color: string, alpha: number, wide = cw) => {
    for (let i = 0; i < Math.round(w / wide); i++) {
      const pts = cell(x + (i + 0.5) * wide, at + h / 2, wide * 0.97, h, 17 * k + i, box, 0.03);
      out.push(wash(through(pts, true), color, alpha, [1.1, 0.9]), inked(pts, INK, 1, true));
    }
  };
  layer(y, 5, 1, 1, COL.light, 0.12, w / 4);
  for (let r = 0; r < rows; r++) layer(y + 5 + r * 16, 16, 0.6, 2 + r, COL.leaf, 0.62 - r * 0.12);
  const low = y + 5 + rows * 16;
  layer(low, 10, 0, 6, COL.leaf, 0.34, w / 5);
  layer(low + 10, 5, 1, 8, COL.light, 0.12, w / 4);
  // The light on it, by the same tenfold steps as the chart.
  const k = Math.log10(light / 2) / 3;
  for (let i = 0; i < 4; i++) out.push(svg('path', { d: `M${x + 9 + i * 17},${y - 4 - 11 * k} L${x + 6 + i * 17},${y - 3}`, stroke: '#a97b12', 'stroke-width': 0.8 + 1.8 * k, 'stroke-linecap': 'round', opacity: 0.35 + 0.65 * k }));
  return out;
}

/** What the reader should work out: a leaf gains only while what it makes is more than what it breathes away, so the
 *  leaf that is cheap to run pays its way in light where the bigger maker loses. */
export const lightFigure = figure(['shade'], (_ctx, t) => {
  const f = LOOK.frame(W, 326, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  const [X0, X1, Y0, Y20] = [34, 386, 156, 34];
  const X = (light: number) => X0 + (Math.log10(light / 2) / 3) * (X1 - X0);
  const Y = (gain: number) => Y0 - (gain / 20) * (Y0 - Y20);
  let light = 400;
  let found = false;
  const pct = (v: number) => { const p = (v / FULL) * 100; return `${p >= 10 ? Math.round(p) : p >= 1 ? p.toFixed(1) : p.toFixed(2)}%`; };
  const signed = (v: number) => (Math.abs(v) < 0.05 ? '0' : `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}`);
  const paint = () => {
    const both = (['sun', 'shade'] as const).map((k) => ({ k, ...LEAVES[k], gain: net(k, light) }));
    if (both[0].gain < 0 && both[1].gain > 0) found = true;
    const [a, b] = [X(breakEven('shade')), X(breakEven('sun'))];
    const pts = (k: keyof typeof LEAVES) => Array.from({ length: 91 }, (_, i): P => { const v = 2 * 10 ** (i / 30); return [X(v), Y(net(k, v))]; });
    redraw(g,
      soft(8, 18, 'sugar gained'),
      ...[10, 20].flatMap((v) => [line(X0, Y(v), X1, Y(v), 'rgba(34,48,31,0.16)', 1), soft(X0 - 6, Y(v) + 4, `${v}`, { anchor: 'end' })]),
      soft(X0 - 6, Y0 + 4, '0', { anchor: 'end' }),
      // Below the line a leaf costs the tree more than it earns.
      svg('rect', { x: X0, y: Y0, width: X1 - X0, height: Y(-2.6) - Y0, fill: COL.soil, opacity: 0.16 }),
      found ? svg('rect', { x: a, y: Y20 + 8, width: b - a, height: Y(-2.6) - Y20 - 8, fill: COL.leaf, opacity: 0.2 }) : null,
      line(X(light), found && X(light) > a && X(light) < b ? Y20 + 60 : Y20 - 8, X(light), Y(-2.6), INK, 1.2, { 'stroke-dasharray': '3 3' }),
      ...(found ? [ink((a + b) / 2, Y20 + 24, 'only the', { anchor: 'middle', edge: BAND }), ink((a + b) / 2, Y20 + 39, 'shade leaf', { anchor: 'middle', edge: BAND }), ink((a + b) / 2, Y20 + 54, 'gains', { anchor: 'middle', edge: BAND })] : []),
      line(X0, Y0, X1, Y0, INK, 1.3),
      soft(X1, Y0 + 13, 'loses sugar', { anchor: 'end' }),
      ...[[2, '0.1%', 'start'], [20, '1%', 'middle'], [200, '10%', 'middle'], [2000, '100%', 'end']].flatMap(([v, s, anchor]) => [line(X(v as number), Y0 - 3, X(v as number), Y0 + 3, INK, 1.2), soft(X(v as number), 188, s as string, { anchor: anchor as 'start' })]),
      soft((X(20) + X(200)) / 2, 188, 'of full sun', { anchor: 'middle' }),
      ...both.flatMap((l) => curve(pts(l.k), l.color)),
      ink(X(340), Y(net('sun', 440)) - 6, 'sun leaf', { anchor: 'end', edge: GROUND }),
      ink(X(1900), Y(5.6) - 9, 'shade leaf', { anchor: 'end', edge: GROUND }),
      ...both.map((l) => svg('circle', { cx: X(light), cy: Y(l.gain), r: 5, fill: l.color, stroke: INK, 'stroke-width': 1.6 })),
      // Each leaf cut through, and its sum: made, less breathed away.
      ...both.flatMap((l, i) => {
        const y = i ? 281 : 217;
        const made = l.gain + l.breathe;
        const bar = (at: number, v: number, name: string, color: string, alpha: number) => {
          const w = Math.max(1.2, v * 5.5);
          return [wash(`M182,${at} h${f1(w)} v11 h${f1(-w)} Z`, color, alpha, [0, 0]), svg('path', { d: `M182,${at - 2} v15`, stroke: INK, 'stroke-width': 1.2 }), soft(176, at + 10, name, { anchor: 'end' }), ink(188 + w, at + 10, v.toFixed(1))];
        };
        return [
          ...slice(12, i ? y + 2 : y - 8, 72, i ? 1 : 2, light),
          ...bar(y, made, 'makes', COL.sugar, 0.85),
          ...bar(y + 17, l.breathe, 'breathes away', COL.co2, 0.6),
          ink(388, y, i ? 'shade leaf' : 'sun leaf', { anchor: 'end' }),
          words(388, y + 31, signed(l.gain), { as: 'title', anchor: 'end', color: l.gain < -0.05 ? '#8f3226' : INK, edge: 'none' }),
          soft(388, y + 14, l.gain < -0.05 ? 'loses' : 'gains', { anchor: 'end' }),
        ];
      }),
      line(12, 264, 388, 264, 'rgba(34,48,31,0.16)', 1),
    );
    const place = light >= 1500 ? 'In full summer sun' : light >= 300 ? 'Under a cloudy sky' : light >= 60 ? 'In light shade' : light >= 12 ? 'On a forest floor' : 'In the darkest shade';
    const [sun, shade] = both.map((l) => l.gain);
    f.readout.textContent = sun > 0 && shade > 0
      ? `${place} both leaves gain, and ${sun > shade ? `the sun leaf gains ${sun > 2 * shade ? 'far more' : 'more'}` : 'the thin shade leaf gains more'}.`
      : sun <= 0 && shade > 0
        ? `${place} the sun leaf breathes away more sugar than it makes. The shade leaf makes less but costs less to run, so it still gains.`
        : `${place} neither leaf makes as much sugar as it breathes away.`;
    if (sun < 0 && shade > 0) t.done();
  };
  // The slider moves by equal steps of brightness, so the dim end has as much room as the bright one.
  const s = slider('Light', 0, 300, 1, 230, (v) => `${pct(2 * 10 ** (v / 100))} of full sun`, (v) => { light = 2 * 10 ** (v / 100); paint(); }, 'light');
  f.controls.append(s.node);
  paint();
  return f.node;
});
