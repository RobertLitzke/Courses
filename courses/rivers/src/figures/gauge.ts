// Branch F2, Measuring a creek: the speed of the water down through its depth
// (why an orange's speed is more than the average), a creek's discharge built
// panel by panel from the reader's depths and timing, a gauge's rating curve,
// and a storm going by a small creek and a big river. The numbers are in
// gauge-model.ts.

import { svg } from 'didactics/dom';
import { arrow, redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, guessFirst, pick, player, slider, toggles, type FigureFactory } from './kit';
import { INK, LOOK, type Pt } from './look';
import { box, key, patch, rule, run, soil } from './pieces';
import { BASINS, CFS, HOURS, hydrograph, LOGD, MEASURED, MEASURED_AFTER, PANEL, peakHour, profileMean, profileSpeed, rainAt, rate, RIVER, section, SHIFTED, stageFor, STATIONS, SUMMER_CM, SUMMER_S, WIDTH, type Rating } from './gauge-model';

export * from './gauge-model';

const W = 400;
const { ink, soft, deep } = LOOK;
const [blue, orange, rain] = [COL.water, COL.flow, COL.rain].map(deep);
const EDGE = { edge: LOOK.paper[0] };
const SAND = '#e2d6bb';
const cfs = (m3: number) => {
  const v = m3 * CFS;
  return v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toFixed(v >= 10 ? 0 : 1);
};
/** Straight runs between points, read as heights: x to y. */
const between = (pts: readonly Pt[]) => (x: number) => {
  const i = Math.max(1, pts.findIndex((p) => p[0] >= x));
  const [[x0, y0], [x1, y1]] = [pts[i - 1], pts[i]];
  return y0 + ((y1 - y0) * (Math.min(x, x1) - x0)) / (x1 - x0 || 1);
};

// ---------------------------------------------------------------------------
// 1. What it is for: see why a float reads fast. The arrows shorten toward the
// bed, and the average is the speed six-tenths of the way down.

function profileStill() {
  const s = LOOK.still(W, 246);
  const [top, bed, x0, span] = [52, 200, 78, 250];
  const Y = (z: number) => bed - z * (bed - top);
  const mean = profileMean();
  const xm = x0 + span * mean;
  const zMean = Math.exp(LOGD * (mean - 1));
  const shape = Array.from({ length: 61 }, (_, i): Pt => [x0 + span * profileSpeed(i / 60), Y(i / 60)]);
  const stones = Array.from({ length: 24 }, (_, i) => svg('ellipse', { cx: 8 + i * 17, cy: bed + 3 + ((i * 7) % 3), rx: 9 + ((i * 5) % 4), ry: 5 + ((i * 3) % 3), fill: '#c9bb98', stroke: INK.ink, 'stroke-width': 0.9 }));
  s.svg.append(
    ...[0, 1, 2].map((i) => box(0, top + i * 49, W, bed - top - i * 49 + 6, COL.water, { opacity: 0.18 })),
    box(0, bed, W, 46, SAND), ...stones,
    patch([[x0, top], ...shape.slice().reverse(), [x0, bed]], COL.flow, 0.18), run(shape, orange, 2.4), rule(x0, top, x0, bed, INK.ink, 1.2),
    ...[0.97, 0.78, 0.59, 0.4, 0.21, 0.07].map((z) => arrow(x0, Y(z), x0 + span * profileSpeed(z) - 1, Y(z), orange, z === 0.4 ? 3.4 : 2.2)),
    rule(0, top, W, top, blue, 2.4),
    rule(xm, top, xm, bed, INK.ink, 1.4, { 'stroke-dasharray': '5 3' }), rule(64, Y(zMean), x0, Y(zMean), INK.ink, 1.2),
    ink(10, Y(zMean) - 10, '0.6 of'), ink(10, Y(zMean) + 4, 'the way'), ink(10, Y(zMean) + 18, 'down'),
    ink(xm + 10, 156, 'the average:'), ink(xm + 10, 171, `${mean.toFixed(1)} of the`), ink(xm + 10, 186, 'surface speed'),
    // The orange, riding low: most of it under the surface.
    svg('circle', { cx: 354, cy: top + 5, r: 11, fill: '#f2a35c', stroke: INK.ink, 'stroke-width': 1.3 }), rule(343, top, 365, top, blue, 1.4),
    ink(354, 30, 'orange', { anchor: 'middle', as: 'title' }), ink(x0, 40, 'the surface runs fastest', { color: orange }),
    ink(12, 234, 'bed: friction holds the water back'),
  );
  return { node: s.node };
}

// ---------------------------------------------------------------------------
// 2. What it is for: see that a creek's middle carries more than both its sides
// together, though it is only a third of the width: the panels there are the
// tallest and the water in them is the fastest. Both are drawn before the
// guess. Tap a point to change its depth.

const sectionFig = figure(['storm'], (_ctx, t) => {
  const f = LOOK.frame(W, 268, 5);
  const g = svg('g');
  f.svg.append(g);
  const depths = SUMMER_CM.slice();
  let [rise, time, at] = [0, SUMMER_S, 3];
  const summer = section(SUMMER_CM.map((c) => c / 100), 10 / SUMMER_S).total;
  const X = (m: number) => 40 + (m / WIDTH) * 320;
  const wide = X(PANEL) - X(0);
  const [surf, per] = [104, 130]; // the summer surface, and units to a meter of depth
  const paint = () => {
    const d = depths.map((c) => (c + rise) / 100);
    const sec = section(d, 10 / time);
    const level = surf - (rise / 100) * per;
    const bedAt = between([[X(0), surf], ...STATIONS.map((s, i): Pt => [X(s), surf + (depths[i] / 100) * per]), [X(WIDTH), surf]]);
    // Banks steeper than the bed, so a higher creek stays between them.
    const ground = (x: number) => (x < X(0) ? surf - Math.min(62, (X(0) - x) * 5) : x > X(WIDTH) ? surf - Math.min(62, (x - X(WIDTH)) * 5) : bedAt(x));
    const top = Math.max(...sec.q);
    const share = (i: number) => (100 * sec.q[i]) / (sec.total || 1);
    redraw(g,
      ink(12, 21, `${sec.total.toFixed(2)} m³/s`, { as: 'title' }), soft(100, 21, `${cfs(sec.total)} cubic feet a second`),
      soft(388, 21, '3 m across', { anchor: 'end' }),
      box(X(0) - 14, level, X(WIDTH) - X(0) + 28, 268 - level, COL.water, { opacity: 0.16 }),
      ...STATIONS.map((s, i) => box(X(s - PANEL / 2), level, wide, d[i] * per, COL.water, { opacity: open() ? 0.12 + 0.75 * (top ? sec.q[i] / top : 0) : 0.35 })),
      ...soil(ground, 0, W, 268, { fill: SAND, every: 6 }),
      rule(X(0) - (rise / 100) * per / 5, level, X(WIDTH) + (rise / 100) * per / 5, level, blue, 2.4),
      ...STATIONS.flatMap((s, i) => [
        ...(i ? [rule(X(s - PANEL / 2), level, X(s - PANEL / 2), bedAt(X(s - PANEL / 2)), '#ffffff', 1.4)] : []),
        rule(X(s), level, X(s), bedAt(X(s)), INK.ink, i === at ? 3 : 1.1),
        // How far the water in each panel runs in a second, while there is room above the creek for it.
        rise < 6 && sec.v[i] > 0.02 ? arrow(X(s), level - 24, X(s), level - 24 - 36 * (sec.v[i] / Math.max(...sec.v)), orange, 2.6) : null,
        open() ? ink(X(s), level - 8, `${Math.round(share(i))}%`, { anchor: 'middle', color: blue, ...(i === 2 || i === 3 ? { as: 'title' as const } : {}), ...EDGE }) : null,
        svg('circle', { cx: X(s), cy: 234, r: 11, fill: i === at ? INK.ink : '#ffffff', stroke: INK.ink, 'stroke-width': 1.2 }),
        ink(X(s), 238, String(i + 1), { anchor: 'middle', ...(i === at ? { color: '#ffffff' } : {}) }),
      ]),
      run([[X(1), 194], [X(1), 200], [X(2), 200], [X(2), 194]], INK.ink, 1.3), ink(X(1.5), 214, 'middle third', { anchor: 'middle', edge: SAND }),
      ...(rise < 6 ? [ink(50, 60, 'speed', { color: orange })] : []),
      ...(open() ? [soft(200, 261, 'tap a point to set its depth', { anchor: 'middle' })] : [ink(X(0.5), 214, 'side', { anchor: 'middle', edge: SAND }), ink(X(2.5), 214, 'side', { anchor: 'middle', edge: SAND })]),
      ...STATIONS.map((s, i) => {
        const hit = box(X(s - PANEL / 2), 40, wide, 204, '#000000', { 'fill-opacity': 0, role: 'button', tabindex: 0, 'aria-label': `Point ${i + 1}, ${depths[i]} cm`, 'aria-pressed': String(i === at), style: 'cursor:pointer' });
        hit.addEventListener('click', () => choose(i));
        hit.addEventListener('keydown', (e) => { if (e instanceof KeyboardEvent && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); choose(i); } });
        return hit;
      }),
    );
    if (!open()) return;
    const times = summer ? sec.total / summer : 0;
    f.readout.textContent = `Panel by panel: ${sec.area.toFixed(2)} m² of water, ${sec.total.toFixed(2)} m³/s (${Math.round(sec.total * 1000)} liters a second, ${cfs(sec.total)} cfs)${times > 1.05 ? `, ${times.toFixed(1)} times the summer flow` : ''}. `
      + `The middle third carries ${Math.round(sec.middle * 100)}%${sec.middle > 0.505 ? ', more than both sides together' : ''}. `
      + `The quick rule, 0.8 × speed × width × mean depth, gives ${sec.quick.toFixed(2)} m³/s.`;
    if (rise >= 20 && time <= 8) t.done();
  };
  const dep = slider('Depth at the point', 0, 60, 1, depths[at], (v) => `${v} cm`, (v) => { depths[at] = v; paint(); }, 'water');
  const choose = (i: number) => { if (!open()) return; at = i; dep.set(depths[i]); };
  const up = slider('Water higher by', 0, 40, 1, 0, (v) => `${v} cm`, (v) => { rise = v; paint(); }, 'water');
  const tm = slider('Orange over 10 m', 4, 60, 0.5, time, (v) => `${v} s`, (v) => { time = v; paint(); }, 'flow');
  f.controls.append(dep.node, up.node, tm.node);
  const open = guessFirst(t, f, {
    ask: 'Panels 3 and 4 are the middle third of the creek’s width; the sides are the other two thirds. Each arrow is how far that panel’s water runs in a second. Which carries more of the creek?',
    // In the order an earlier save knows them: the middle has a third, half, two thirds.
    options: ['The sides together', 'The two are about even', 'The middle third'],
    answer: 2,
    sliders: [dep, up, tm],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---------------------------------------------------------------------------
// 3. What it is for: feel that each foot a river rises adds more water than the
// foot below it, by comparing two water levels in the channel; then read a
// height as a flow from a curve measured by hand, and see the curve go wrong
// when a flood moves the gravel. Until the guess only the low measurements show.

const ratingFig = figure(['rating'], (_ctx, t) => {
  const f = LOOK.frame(W, 326, 4);
  const g = svg('g');
  f.svg.append(g);
  let [h, shifted, high, sawShift] = [4, false, false, false];
  const a = axes(LOOK, {
    x: 52, y: 146, w: 326, h: 138,
    across: { from: 2, to: 20, marks: [2, 5, 8, 11, 14, 17, 20], name: 'stage, feet' },
    up: { from: 0, to: 30000, marks: [0, 10000, 20000, 30000] },
  });
  const curveOf = (r: Rating) => Array.from({ length: 181 }, (_, i): Pt => [2 + i * 0.1, Math.min(30000, rate(r, 2 + i * 0.1))]);
  // The channel at the gauge: a bed, banks and a floodplain, m across and ft up.
  const chan = between([[-20, 22], [0, 22], [28, 21], [40, 14], [52, 2.6], [60, 2], [86, 2.4], [96, 14], [108, 15], [136, 16], [160, 16]]);
  const M = 2.75;
  const sy = (ft: number) => 104 - ft * 3.6;
  /** The water's surface at a stage, bank to bank. */
  const levelAt = (ft: number): [Pt, Pt] => { let [l, e] = [200, 200]; while (l > 0 && chan(l / M - 4) < ft) l--; while (e < W && chan(e / M - 4) < ft) e++; return [[l, sy(ft)], [e, sy(ft)]]; };
  const paint = () => {
    const r = shifted ? SHIFTED : RIVER;
    const q = rate(r, h);
    const old = rate(RIVER, h);
    redraw(g,
      ...[h, h - 5, h - 10].filter((z) => z > 2).map((z) => box(56, sy(z), W, 112 - sy(z), COL.water, { opacity: 0.28 })),
      ...soil((x) => sy(chan(x / M - 4)), 0, W, 116, { fill: SAND, every: 6 }),
      // Only where the ground is under it.
      run(levelAt(h), blue, 2.4),
      ...(open() ? [] : [run(levelAt(8), blue, 2, { 'stroke-dasharray': '5 3' }), ink(320, sy(8) + 4, 'up to 8 ft?', { color: blue, edge: SAND }), rule(levelAt(8)[1][0] + 4, sy(8), 316, sy(8), blue, 1)]),
      ink(12, 18, 'At the gauge'), ink(388, 18, `stage ${h.toFixed(1)} ft`, { as: 'title', anchor: 'end', color: blue }),
      ink(12, 136, 'Discharge, cubic feet a second'),
      ...a.ground,
      ...(shifted ? [a.curve(curveOf(RIVER), INK.soft, 1.6, '5 3'), a.curve(curveOf(SHIFTED), INK.ink, 2.6)] : open() ? [a.curve(curveOf(RIVER), INK.ink, 2.6)] : []),
      ...MEASURED.filter(([s]) => open() || s < 4).map(([s, v]) => a.dot(s, v, INK.ink, 3.8)), ...(shifted ? MEASURED_AFTER.map(([s, v]) => a.dot(s, v, orange, 4.6)) : []),
      ...(open() ? [rule(a.X(h), a.Y(0), a.X(h), a.Y(Math.min(q, 30000)), blue, 1.4), rule(a.X(2), a.Y(Math.min(q, 30000)), a.X(h), a.Y(Math.min(q, 30000)), blue, 1.4), a.dot(h, Math.min(q, 30000), blue, 5.6)] : []),
      svg('circle', { cx: 66, cy: 160, r: 3.8, fill: INK.ink }), soft(76, 164, 'measured by hand'),
      ...(shifted ? [svg('circle', { cx: 66, cy: 178, r: 4.4, fill: orange }), soft(76, 182, 'measured after the flood'), ...key(58, 200, 'the old curve', INK.soft, { dash: true })] : []),
    );
    if (!open()) return;
    if (h >= 8) high = true;
    if (shifted) sawShift = true;
    f.readout.textContent = `Stage ${h.toFixed(1)} ft: ${Math.round(q).toLocaleString('en-US')} cfs (${Math.round(q / CFS)} m³/s). `
      + (shifted
        ? q > 0
          ? `With the gravel bar built up, the old curve would say ${Math.round(old).toLocaleString('en-US')} cfs, ${Math.round((old / q - 1) * 100)}% too much, until a hydrographer measures again.`
          : `The built-up gravel now holds the water back below ${SHIFTED.e} ft, but the old curve would still say ${Math.round(old)} cfs.`
        : `${h === 4 ? '' : `That is ${(q / rate(RIVER, 4)).toFixed(1)} times the flow at 4 ft${h > 6 ? ': more water in the channel, and all of it moving faster' : ''}. `}Each dot is a day a hydrographer measured the flow by hand.`);
    if (high && sawShift) t.done();
  };
  const s = slider('Stage', 2.5, 20, 0.1, h, (v) => `${v.toFixed(1)} ft`, (v) => { h = v; paint(); }, 'water');
  const sh = toggles(['After a flood: gravel bar built up'], [false], (v) => { shifted = v[0]; paint(); });
  f.controls.append(s.node, sh.node);
  const open = guessFirst(t, f, {
    ask: 'The river rises from 4 ft on the gauge to 8 ft, the dashed line. Compare the water in the channel at the two levels, and how freely it can run. What happens to the discharge?',
    // In the order an earlier save knows them.
    options: ['It about doubles', 'It goes up many times over', 'Each foot adds the same amount'],
    answer: 1,
    sliders: [s],
    buttons: sh.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---------------------------------------------------------------------------
// 4. What it is for: read how long a basin takes to answer the rain. The gap
// between the heaviest rain and the peak is drawn once the peak has passed.

const DAYNAMES = ['Mon', 'Tue', 'Wed', 'Thu'];
const when = (h: number) => `${DAYNAMES[Math.min(3, Math.floor(h / 24))]} ${String(Math.floor(h % 24)).padStart(2, '0')}:${String(Math.round((h % 1) * 60) % 60).padStart(2, '0')}`;
/** The hour of the heaviest rain. */
const WETTEST = 44;

const stormFig = figure(['storm'], (ctx, t) => {
  const f = LOOK.frame(W, 312, 3);
  const g = svg('g');
  f.svg.append(g);
  let which = 1;
  let now = 24;
  const ended = new Set<number>();
  const series = BASINS.map((b) => hydrograph(b));
  const peaks = BASINS.map((b) => peakHour(b));
  const across = { from: 0, to: HOURS };
  const wet = axes(LOOK, { x: 52, y: 30, w: 326, h: 66, across: { ...across, marks: [] }, up: { from: 0, to: 7, marks: [0, 3, 6] } });
  const paint = () => {
    const b = BASINS[which];
    const q = series[which];
    const top = Math.max(...q) * 1.15;
    const unit = top > 5000 ? 10000 : top > 100 ? 100 : 10;
    const nice = Math.ceil(top / unit) * unit;
    const a = axes(LOOK, { x: 52, y: 136, w: 326, h: 146, across: { ...across, marks: DAYNAMES.map((d, i) => [i * 24, d] as const) }, up: { from: 0, to: nice, marks: [0, nice / 2, nice] } });
    const step = HOURS / (q.length - 1);
    const upto = Math.min(q.length - 1, Math.floor(now / step));
    const line = q.slice(0, upto + 1).map((v, i): Pt => [i * step, v]);
    const peak = peaks[which];
    const passed = now >= peak;
    const w = wet.X(1) - wet.X(0) - 0.8;
    redraw(g,
      ink(12, 20, 'Rain, millimeters an hour', { color: rain }),
      ...wet.ground,
      ...Array.from({ length: HOURS }, (_, h) => box(wet.X(h) + 0.4, wet.Y(rainAt(h + 0.5)), w, wet.Y(0) - wet.Y(rainAt(h + 0.5)), rain, { opacity: h < now ? 0.95 : 0.28 })),
      ink(12, 126, `${b.name} (model), cubic feet a second`, { color: blue }),
      ...a.ground, a.between(line, line.map(([h]): Pt => [h, 0]), COL.water, 0.3), a.curve(line, blue, 2.8),
      ...(open() && passed ? [
        rule(a.X(WETTEST), wet.Y(6.4), a.X(WETTEST), a.Y(nice) + 14, INK.ink, 1.2, { 'stroke-dasharray': '3 3' }), rule(a.X(peak), a.Y(nice) + 14, a.X(peak), a.Y(q[Math.round(peak / step)]), INK.ink, 1.2, { 'stroke-dasharray': '3 3' }),
        run([[a.X(WETTEST), a.Y(nice) + 14], [a.X(peak), a.Y(nice) + 14]], INK.ink, 2.4),
        ink(a.X(WETTEST) - 6, a.Y(nice) + 18, `${Math.round(peak - WETTEST)} hours`, { anchor: 'end', as: 'title', ...EDGE }), soft(a.X(WETTEST) - 6, a.Y(nice) + 34, 'heaviest rain to peak', { anchor: 'end', ...EDGE }),
      ] : []),
      rule(a.X(now), wet.Y(7), a.X(now), a.Y(0), INK.ink, 1.1), a.dot(now, q[upto], blue, 5.4),
    );
    if (!open()) return;
    const rising = q[Math.min(upto + 2, q.length - 1)] > q[upto];
    f.readout.textContent = `${when(now)}. Rain ${rainAt(now).toFixed(1)} mm an hour. ${b.name}: ${Math.round(q[upto]).toLocaleString('en-US')} cfs, stage ${stageFor(b.rating, q[upto]).toFixed(1)} ft, ${rising ? 'rising' : 'falling'}. `
      + (passed ? `It peaked at ${when(peak)}, ${Math.round(peak - WETTEST)} hours after the heaviest rain.` : '');
    if (now >= HOURS - 0.5) ended.add(which);
    if (ended.has(1) && ended.has(0)) t.done();
  };
  const s = slider('Time', 0, HOURS, 0.25, now, when, (v) => { now = v; paint(); }, 'water');
  const p = player(s, ctx, { seconds: 15 });
  const chips = pick(BASINS.map((b) => b.name), which, (i) => { which = i; paint(); });
  f.controls.append(chips.node, p.node, s.node);
  const open = guessFirst(t, f, {
    ask: 'The rain is heaviest on Tuesday at 20:00. When does the big river peak at its gauge?',
    options: ['With the rain', 'About half a day later', 'Three days later'],
    answer: 1,
    sliders: [s],
    buttons: chips.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

export const figures: Record<string, FigureFactory> = {
  'gauge-profile': profileStill,
  'gauge-section': sectionFig,
  'gauge-rating': ratingFig,
  'gauge-storm': stormFig,
};
