// Lesson 9's figures of waves added together: two waves nearly in step, the
// four that make most of Seattle's tide, and Kelvin's machine, whose one wire
// adds them.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { beatDays, CONSTITUENTS, formNumber, longestGap, SEATTLE, tideAt, turns, waveAt, type Amps, type Name } from './inequality-model';
import { button, COL, figure, guessFirst, player, slider, type ColorKey } from './kit';
import { INK, LOOK, type Pt } from './look';
import { box, DASH, key, patch, rule, run } from './pieces';

const W = 400;
const ft = (m: number) => m * 3.28084;
const say = (m: number) => `${m.toFixed(1)} m (${ft(m).toFixed(0)} ft)`;
const TAU = 2 * Math.PI;
const signed = (m: number) => `${m < 0 ? '−' : '+'}${Math.abs(m).toFixed(2)}`;

// ---- Two waves adding (live) -----------------------------------------------------------------

export const beatFigure = figure(['beat'], (_ctx, t) => {
  const f = LOOK.frame(W, 266, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  const [violet, gold, sea] = [LOOK.deep(COL.moon), LOOK.deep(COL.sun), LOOK.deep(COL.salt)];
  let pb = 13;
  const [a, b] = [0.55, 1];
  const top = axes(LOOK, { x: 16, y: 32, w: 362, h: 56, across: { from: 0, to: 72, marks: [[0, '0'], [24, '1 day'], [48, '2'], [72, '3']] }, up: { from: -1.1, to: 1.1, marks: [] } });
  const month = axes(LOOK, { x: 16, y: 152, w: 362, h: 78, across: { from: 0, to: 30, marks: [[0, '0'], [5, '5'], [10, '10'], [15, '15'], [20, '20 days'], [25, '25'], [30, '30']] }, up: { from: -1.6, to: 1.6, marks: [] } });
  const paint = () => {
    const [wa, wb]: [Pt[], Pt[]] = [[], []];
    for (let h = 0; h <= 72; h += 0.5) {
      wa.push([h, a * Math.cos((TAU * h) / 12)]);
      wb.push([h, b * Math.cos((TAU * h) / pb)]);
    }
    const sum: Pt[] = [];
    const [up, down]: [Pt[], Pt[]] = [[], []];
    const same = Math.abs(pb - 12) < 0.005;
    const days = beatDays(12, pb);
    for (let h = 0; h <= 720; h += 0.5) sum.push([h / 24, a * Math.cos((TAU * h) / 12) + b * Math.cos((TAU * h) / pb)]);
    for (let d = 0; d <= 30; d += 0.2) {
      const swing = Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(same ? 0 : (TAU * d) / days));
      up.push([d, swing]);
      down.push([d, -swing]);
    }
    // A mark over each day the two waves are back in step.
    const crests: number[] = [];
    if (!same) for (let d = 0; d <= 30.01; d += days) crests.push(d);
    redraw(g,
      ...key(16, 21, 'wave A, 12 h', gold, { line: true }), ...key(150, 21, `wave B, ${pb.toFixed(2)} h`, violet, { line: true }),
      ...top.ground, top.curve(wb, violet), top.curve(wa, gold),
      ink(16, 129, 'A + B over a month'), ...(same ? [] : [soft(378, 129, 'marks: back in step', { anchor: 'end' })]),
      ...month.ground, month.between(up, down, sea, 0.16),
      month.curve(sum, sea, 1.2),
      ...crests.map((d) => svg('path', { d: `M${month.X(d) - 5},138h10l-5,8z`, fill: INK.ink })),
    );
    const m2 = Math.abs(pb - 12.42) < 0.015;
    f.readout.textContent = same
      ? 'The two waves have the same period: they stay in step for ever, and the sum is one bigger wave.'
      : `They fall back into step every ${days < 10 ? days.toFixed(1) : Math.round(days)} days. ${m2 ? 'At 12.42 hours, wave B is the Moon\'s and A the Sun\'s: this is lesson 8\'s spring and neap cycle.' : 'Big swings where they agree, small where they cancel.'}`;
    if (m2 && t.goal === 'beat') t.done();
  };
  const per = slider('Wave B every', 11.5, 13, 0.01, pb, (v) => `${v.toFixed(2)} h`, (v) => { pb = v; paint(); }, 'moon');
  f.controls.append(per.node);
  paint();
  return f.node;
});

// ---- The tide as a sum (live, guess first) ----------------------------------------------------

/** Where the sum figure's two weeks start: hour of the model (mid May). */
export const SUM_FROM = 135 * 24;
export const SUM_DAYS = 15;

export const sumFigure = figure(['oneLow'], (_ctx, t) => {
  const f = LOOK.frame(W, 252, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink } = LOOK;
  const sea = LOOK.deep(COL.salt);
  const amps: Amps = { M2: SEATTLE.M2, S2: SEATTLE.S2, K1: 0, O1: 0 };
  // Up to 4 m either way, or 7 once the waves are raised past that.
  const chart = (top: number) => axes(LOOK, { x: 44, y: 46, w: 338, h: 166, across: { from: 0, to: SUM_DAYS, marks: [0, 3, 6, 9, 12, [15, '15']], name: 'days' }, up: { from: -top, to: top, marks: (top > 4 ? [6, 3] : [4, 2]).flatMap((v, i) => [[-v, `−${v}${i ? '' : ' m'}`], [v, `${v}${i ? '' : ' m'}`]] as [number, string][]).concat([[0, '0']]) } });
  const day = (h: number) => (h - SUM_FROM) / 24;
  let reached = false;
  const paint = () => {
    const pts: Pt[] = [];
    for (let h = 0; h <= SUM_DAYS * 24; h += 0.5) pts.push([h / 24, tideAt(SUM_FROM + h, amps)]);
    const plot = chart(Math.max(...pts.map((p) => Math.abs(p[1]))) > 4 ? 7 : 4);
    const { lows } = turns(amps, SUM_FROM, SUM_FROM + SUM_DAYS * 24, 0.2);
    const single = longestGap(lows) > 18;
    const lowest = Math.min(...lows.map((l) => l[1]));
    // The lower low of a day is under the lows on both sides of it; the higher low is over them.
    const higher = (i: number) => {
      const by = [lows[i - 1], lows[i + 1]].filter((l) => l && Math.abs(l[0] - lows[i][0]) < 18);
      return by.length > 0 && by.every((l) => lows[i][1] > l[1] + 0.08);
    };
    const gaps = lows.slice(1).map((l, i) => [lows[i][0], l[0]] as const).filter(([p, q]) => q - p > 18);
    redraw(g,
      ink(12, 20, 'Height above mean sea level'),
      ...key(208, 20, 'low', INK.ink).slice(1), svg('circle', { cx: 222, cy: 16, r: 3.6, fill: INK.ink }),
      ...(open() ? [svg('circle', { cx: 270, cy: 16, r: 3.6, fill: '#ffffff', stroke: INK.ink, 'stroke-width': 1.5 }), LOOK.soft(279, 20, 'the higher low')] : []),
      ...plot.ground,
      ...gaps.map(([p, q]) => patch([[plot.X(day(p)), 46], [plot.X(day(q)), 46], [plot.X(day(q)), 212], [plot.X(day(p)), 212]], COL.moon, 0.2)),
      ...(gaps.length ? [LOOK.ink(plot.X(Math.min(12, Math.max(3, (day(gaps[0][0]) + day(gaps[gaps.length - 1][1])) / 2))), 41, 'one low a day', { anchor: 'middle', color: LOOK.deep(COL.moon) })] : []),
      plot.curve(pts, sea, 1.7),
      ...lows.map((l, i) => svg('circle', { cx: plot.X(day(l[0])).toFixed(1), cy: plot.Y(l[1]).toFixed(1), r: 3, ...(higher(i) ? { fill: '#ffffff', stroke: INK.ink, 'stroke-width': 1.4 } : { fill: INK.ink }) })),
    );
    if (!open()) return;
    const { F, kind } = formNumber(amps);
    f.readout.textContent = `Form number (K1 + O1) ÷ (M2 + S2) = ${F.toFixed(2)}: ${kind}. ${single ? 'On some days the higher low has climbed into the high and vanished: one low that day.' : `Lowest low ${say(-lowest)} below mean sea level.`}`;
    if (single) reached = true;
    if (reached && t.goal === 'oneLow') t.done();
  };
  const make = (n: 'M2' | 'S2' | 'K1' | 'O1', color: ColorKey, max: number) => slider(n, 0, max, 0.01, amps[n] ?? 0, (v) => `${v.toFixed(2)} m`, (v) => { amps[n] = v; paint(); }, color);
  const sl = [make('M2', 'moon', 1.4), make('S2', 'sun', 1.4), make('K1', 'moon', 2), make('O1', 'moon', 2)];
  const seattle = button('Seattle', () => {
    sl[0].set(SEATTLE.M2);
    sl[1].set(SEATTLE.S2);
    sl[2].set(SEATTLE.K1);
    sl[3].set(SEATTLE.O1);
  });
  f.controls.append(...sl.map((s) => s.node), seattle);
  const open = guessFirst(t, f, {
    ask: 'K1 and O1 start at zero: no tilt. As you raise them, what happens to the two lows of each day?',
    options: ['Both sink deeper together', 'One deepens, the other climbs until it vanishes', 'The lows stay equal; only the highs change'],
    answer: 1,
    reveal: 'done',
    sliders: sl,
    buttons: [seattle],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Kelvin's machine (live) -----------------------------------------------------------------

export const machineFigure = figure(['turned'], (ctx, t) => {
  const f = LOOK.frame(W, 322, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  const sea = LOOK.deep(COL.salt);
  let hour = 0;
  const four: Name[] = ['M2', 'S2', 'K1', 'O1'];
  const xs = [52, 126, 200, 274];
  const k = 24; // drawing units per meter, of the cranks and pulleys
  const [crankY, pulleyY, guideY, penX, penBase, left] = [72, 140, 186, 358, 266, 14];
  const bar = '#e3d3dd';
  const ring = (x: number, y: number, r: number, fill: string, stroke: string, width = 1.6) => svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r, fill, stroke, 'stroke-width': width });
  const paint = () => {
    const wheels: SVGElement[] = [];
    const wire: Pt[] = [[left, guideY + 8]];
    let shown = 0;
    four.forEach((n, i) => {
      const c = CONSTITUENTS.find((x) => x.name === n)!;
      const now = waveAt(n, SUM_FROM + hour, c.seattle);
      // The crank's angle from upright, from the wave's height now and which way it is going.
      const falling = waveAt(n, SUM_FROM + hour + 0.02, c.seattle) < now;
      const a = Math.acos(Math.max(-1, Math.min(1, now / c.seattle))) * (falling ? 1 : -1);
      const r = c.seattle * k;
      const [x, pinX, pinY, py] = [xs[i], xs[i] + r * Math.sin(a), crankY - r * Math.cos(a), pulleyY - now * k];
      const hue = LOOK.deep(n === 'S2' ? COL.sun : COL.moon);
      shown += Number(now.toFixed(2));
      wheels.push(
        ring(x, crankY, r + 4, '#ffffff', hue, 2), rule(x, crankY, pinX, pinY, hue, 3.2),
        rule(pinX, pinY, x, py, INK.ink, 1.4), ring(pinX, pinY, 3.4, hue, '#ffffff', 1), ring(x, crankY, 2.4, INK.ink, INK.ink),
        ring(x, py, 8, bar, INK.ink), ring(x, py, 1.6, INK.ink, INK.ink),
        ink(x, 18, n, { anchor: 'middle', color: hue }), soft(x, 33, `${c.period.toFixed(2)} h`, { anchor: 'middle' }),
        soft(x, 208, signed(now), { anchor: 'middle', color: hue }),
      );
      wire.push([x - 8, py], [x - 5.6, py - 5.6], [x, py - 8], [x + 5.6, py - 5.6], [x + 8, py]);
      if (i < 3) { const m = (x + xs[i + 1]) / 2; wire.push([m - 7, guideY], [m - 5, guideY + 5], [m, guideY + 7], [m + 5, guideY + 5], [m + 7, guideY]); }
    });
    const at = (h: number) => tideAt(SUM_FROM + h, SEATTLE);
    const sum = at(hour);
    const penY = penBase - sum * 11;
    wire.push([penX - 8, 44], [penX - 5.6, 38.4], [penX, 36], [penX + 5.6, 38.4], [penX + 8, 44], [penX + 8, penY]);
    // The paper, moving left, with the trace so far and a line for each day that has gone by.
    const span = 72;
    const X = (h: number) => penX + 8 - ((hour - h) / span) * (penX + 8 - left);
    const trace: Pt[] = [];
    for (let h = Math.max(0, hour - span); h < hour; h += 0.25) trace.push([X(h), penBase - at(h) * 11]);
    trace.push([penX + 8, penY]);
    const days = [0, 24, 48, 72, 96].filter((h) => h <= hour && X(h) >= left);
    redraw(g,
      box(left, 226, penX + 8 - left, 76, '#ffffff', { opacity: 0.75 }),
      ...days.flatMap((h) => [rule(X(h), 226, X(h), 302, INK.ink, 0.8, { opacity: 0.35 }), ...(X(h) < 330 ? [soft(X(h) + 4, 298, h ? `hour ${h}` : 'start')] : [])]),
      rule(left, penBase, penX + 8, penBase, INK.ink, 1, DASH),
      run([[left, 226], [penX + 8, 226], [penX + 8, 302], [left, 302]], INK.ink, 1, { opacity: 0.6 }),
      run(trace, sea, 2.4),
      ...[0, 1, 2].map((i) => ring((xs[i] + xs[i + 1]) / 2, guideY, 7, '#f7faf4', INK.soft)),
      ring(penX, 44, 8, '#f7faf4', INK.soft),
      run(wire, INK.ink, 1.8), ...wheels,
      rule(left - 6, guideY + 8, left + 2, guideY + 8, INK.ink, 4),
      svg('path', { d: `M${penX + 8},${penY.toFixed(1)}l12,-6v12z`, fill: INK.ink }),
      ink(302, 208, `= ${signed(shown)} m`, { color: sea }),
      soft(left, 317, 'The paper moves left; the pen draws the sum.'),
    );
    const level = Math.abs(sum) < 0.05 ? 'at mean sea level' : `${say(Math.abs(sum))} ${sum > 0 ? 'above' : 'below'} mean sea level`;
    f.readout.textContent = `Hour ${Math.round(hour)}. One wire runs over every pulley, so the pen moves by the sum of the four waves: ${level}.`;
    if (hour >= 48 && t.goal === 'turned') t.done();
  };
  const clock = slider('Turn the handle', 0, 96, 0.1, hour, (v) => `${Math.round(v)} h`, (v) => { hour = v; paint(); }, 'works');
  const play = player(clock, ctx, { seconds: 16 });
  f.controls.append(play.node, clock.node);
  paint();
  return f.node;
});
