// How tall the clouds grow: what the reader should be able to work out is why
// the same sky gives a flat puff, a tower or an anvil, from where a rising
// bubble stops being warmer than the air around it. The chart and the sky
// share one height scale, so the level where the two curves cross is the top
// of the cloud beside it. A marquee: no guess, the reader sets the day.

import { cloudBase, column, dawnTemp, envTemp, mixedTop, parcelAt, type Environment } from '../../core/air';
import { svg } from 'didactics/dom';
import { line, points, polyline, redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { stage, stir, type Ctx } from '../../../../../models/diagram-art/src/stage';
import { fade } from '../../../../../models/diagram-art/src/paint';
import { words } from '../../../../../models/diagram-art/src/type';
import { deg, figure, height, slider, temp } from './kit';
import { INK, LOOK, NIGHT, type Pt } from './look';
import { backdrop, bubble, cloud, field, lid, rain, sunlight, updraft, type Heap, type Sky } from './sounding-art';

const NAMES = {
  none: ['No cloud', 'The bubble never gets as high as its dew point.'],
  humilis: ['Cumulus humilis', 'Small, flat, fair-weather heaps.'],
  mediocris: ['Cumulus mediocris', 'Heaps about as tall as they are wide.'],
  congestus: ['Cumulus congestus', 'A tower with cauliflower tops.'],
  cumulonimbus: ['Cumulonimbus', 'The top has frozen and spread into an anvil of ice.'],
} as const;

const LID_M = 2400;

export const soundingFigure = figure(['cumulonimbus', 'humilis', 'mediocris', 'congestus'], (ctx, t) => {
  const [W, H, GROUND] = [400, 356, 320];
  const TOP_M = 12200;
  const yOf = (m: number) => GROUND - (m / 12000) * 266;
  const [X0, X1] = [40, 214];
  const xOf = (c: number) => X0 + ((c + 72) / (34 + 72)) * (X1 - X0);
  const sky: Sky = { w: W, h: H, ground: GROUND, cx: 300 };
  const metric = ctx.save.units === 'metric';
  const env: Environment = { dawnC: 12, lapsePerKm: 6, groundC: 20, inversion: { atM: LID_M, deltaC: 3 } };
  let dewC = 9;
  let col = column(env, dewC);
  /** How far up its climb the bubble is, 0 to 1, and how far the strokes of air have run. */
  let climb = 1;
  let run = 0.1;

  const heat = () => (env.groundC - 14) / 18;
  const bubbleAt = (m: number) => parcelAt(m, env.groundC + 0.5, dewC);

  const art = stage(W, H, draw, 0.5);
  const f = frame({ drawing: art.node, lines: 3 });

  function draw(c: Ctx): void {
    art.still(c, 'sky', (p) => backdrop(p, sky));
    sunlight(c, sky, heat());
    art.still(c, 'field', (p) => field(p, sky, heat()), { key: env.groundC, box: [0, GROUND - 24, W, H - GROUND + 24] });
    const strong = env.inversion?.deltaC ?? 0;
    lid(c, yOf(LID_M), strong, X0, W);
    const top = yOf(col.topM);
    const base = col.baseM === null ? null : yOf(col.baseM);
    const stormy = col.kind === 'cumulonimbus';
    if (stormy) rain(c, sky, base!, 1, run);
    updraft(c, sky, top, base, heat(), run);
    if (base !== null) {
      const heap: Heap = { base, top, ice: stormy ? Math.min(1, 0.25 + (col.topM - 8000) / 4000) : 0, frost: stormy ? yOf(6200) : 0 };
      art.still(c, 'cloud', (p) => cloud(p, sky, heap), { key: `${base.toFixed(1)} ${top.toFixed(1)}`, box: [205, 30, W - 205, GROUND - 28] });
      // The way up inside the cloud, seen faintly through it.
      c.save();
      c.globalAlpha = 0.5;
      updraft(c, sky, top + 12, base, heat(), run, true);
      c.restore();
    }
    const at = climb * col.topM;
    bubble(c, sky.cx, yOf(at) - 5, !bubbleAt(at).cloud ? 'air' : stormy && at > 6200 ? 'ice' : 'cloud', 5 + 4 * (at / 12000));
  }

  // ---- The chart: painted in the same air --------------------------------
  /** A level across the chart and the sky, with a gap where it would strike through the names of the curves. */
  const level = (from: number, to: number, y: number, color: string, style: Record<string, string | number>) => {
    const named = y > 64 && y < 128;
    return svg('g', {}, line(from, y, named ? Math.max(from, 124) : to, y, color, 1, style), ...(named && to > 218 ? [line(218, y, to, y, color, 1, style)] : []));
  };
  const fixed = svg('g');
  for (const [m, name] of metric ? [2, 4, 6, 8, 10, 12].map((km) => [km * 1000, `${km} km`] as const) : [10, 20, 30, 40].map((k) => [k * 304.8, `${k}k ft`] as const)) {
    fixed.append(level(X0, X1, yOf(m), INK.cream, { opacity: 0.16 }), LOOK.pale(X0 - 4, yOf(m) + 4, name, { anchor: 'end' }));
  }
  for (const c of [-60, -30, 0, 30]) {
    fixed.append(line(xOf(c), GROUND, xOf(c), yOf(TOP_M), INK.cream, 1, { opacity: 0.16 }), LOOK.pale(xOf(c), GROUND + 16, `${c}°`.replace('-', '−'), { anchor: 'middle' }));
  }
  fixed.append(LOOK.pale(X0 - 34, GROUND + 31, 'temperature, °C'));
  [['the bubble', NIGHT.parcel, ''], ['air around it', NIGHT.env, ''], ['at dawn', NIGHT.env, '3 3'], ['dew point', NIGHT.dew, '']].forEach(([name, color, dash], i) => {
    const y = 74 + i * 16;
    fixed.append(line(130, y - 4, 144, y - 4, color, dash ? 1.6 : 2.8, dash ? { 'stroke-dasharray': dash } : {}), words(149, y, name, { as: 'note', color, edge: 'none' }));
  });
  const live = svg('g');
  const mover = svg('g');
  art.svg.append(fixed, live, mover);

  const curve = (fn: (m: number) => number, to: number): Pt[] => {
    const pts: Pt[] = [];
    for (let m = 0; m < to; m += 100) pts.push([xOf(fn(m)), yOf(m)]);
    return [...pts, [xOf(fn(to)), yOf(to)]];
  };
  /** A curve on a thin dark edge, so it reads over any part of the sky. */
  const stroke = (pts: Pt[], color: string) => [polyline(pts as [number, number][], '#241c4c', 4.6, { opacity: 0.55 }), polyline(pts as [number, number][], color, 2.6)];

  const move = () => {
    const m = climb * col.topM;
    const [mine, theirs] = [bubbleAt(m).tempC, envTemp(m, env)];
    const y = yOf(m);
    const gap = mine - theirs;
    redraw(mover,
      level(xOf(mine), sky.cx - 12, y, NIGHT.parcel, { 'stroke-dasharray': '2 4', opacity: 0.8 }),
      svg('circle', { cx: xOf(mine), cy: y, r: 5, fill: NIGHT.parcel, stroke: '#241c4c', 'stroke-width': 1.5 }),
      words(12, 40, climb < 1 ? `bubble ${temp(mine).replace('-', '−')}, ${Math.max(0.1, gap).toFixed(1)}° warmer than the air around it: it rises` : `bubble ${temp(mine).replace('-', '−')}, no warmer than the air around it: it stops`, { as: 'note', color: '#ffc7a0' }),
    );
  };

  const paint = () => {
    col = column(env, dewC);
    const start = env.groundC + 0.5;
    const top = col.topM;
    const yTop = yOf(top);
    const mine = curve((m) => bubbleAt(m).tempC, top);
    const around = curve((m) => envTemp(m, env), TOP_M);
    const stirred = mixedTop(env);
    const strong = env.inversion?.deltaC ?? 0;
    const thin = col.baseM !== null && yOf(col.baseM) - yTop < 22;
    const [topWords, baseWords] = [Math.max(54, yTop - (thin ? 7 : 6)), col.baseM === null ? 999 : Math.min(GROUND - 4, yOf(col.baseM) + 14)];
    // The lid's name goes where the other two leave room.
    const lidWords = [-7, 14, -22, -36].map((d) => yOf(LID_M) + d).find((y) => Math.abs(y - topWords) > 13 && Math.abs(y - baseWords) > 13) ?? yOf(LID_M) - 50;
    redraw(live,
      // The gap between the curves is the push.
      svg('polygon', { points: points([...mine, ...curve((m) => envTemp(m, env), top).reverse()] as [number, number][]), fill: fade(NIGHT.parcel, 0.4) }),
      polyline(curve((m) => dawnTemp(m, env), TOP_M) as [number, number][], NIGHT.env, 1.5, { 'stroke-dasharray': '3 4', opacity: 0.85 }),
      ...stroke(around, NIGHT.env),
      ...stroke(curve((m) => bubbleAt(m).dewC, Math.min(cloudBase(start, dewC), top)), NIGHT.dew),
      ...stroke(mine, NIGHT.parcel),
      line(X0, yOf(stirred), xOf(envTemp(stirred, env)) - 5, yOf(stirred), NIGHT.env, 1, { 'stroke-dasharray': '1 3' }),
      LOOK.pale(X0 + 4, yOf(stirred) - 4, 'stirred layer'),
      strong ? words(W - 6, lidWords, 'warm lid', { as: 'note', anchor: 'end', color: '#f6d5ea' }) : null,
      col.baseM === null ? null : line(X0, yOf(col.baseM), W, yOf(col.baseM), INK.cream, 1, { 'stroke-dasharray': '6 4', opacity: 0.7 }),
      col.baseM === null ? null : words(W - 6, baseWords, `base ${height(col.baseM, ctx.save.units)}`, { anchor: 'end' }),
      level(X0, W, yTop, INK.cream, { 'stroke-dasharray': '2 3', opacity: 0.7 }),
      words(W - 6, topWords, `${col.baseM === null ? 'stops at' : 'top'} ${height(top, ctx.save.units)}`, { anchor: 'end' }),
      words(12, 23, NAMES[col.kind][0], { as: 'title' }),
    );
    const held = strong > 0 && top > LID_M - 200 && top < LID_M + 350;
    const end = held ? 'The warm lid stops it' : 'It stops';
    f.readout.textContent = `${NAMES[col.kind][1]} ${end} at ${height(top, ctx.save.units)}, where the bubble and the air around it are both ${deg(Math.round(bubbleAt(top).tempC))}.${col.baseM === null ? '' : ` Base ${height(col.baseM, ctx.save.units)}.`}`;
    move();
    art.paint();
    if (t.goal && col.kind === t.goal) t.done();
  };

  let begun = false;
  const motion = stir(art.node, ctx, (dt) => {
    if (!begun) climb = 0;
    begun = true;
    run += dt;
    if (climb < 1) {
      climb = Math.min(1, climb + dt / 1.5);
      move();
    }
    art.flow();
  }, 3.6);
  const set = (change: () => void) => () => {
    change();
    climb = 1;
    paint();
    motion.wake();
  };
  const by = (change: (v: number) => void) => (v: number) => set(() => change(v))();
  const moisture = slider('Moisture', 2, 16, 0.5, dewC, (v) => `dew point ${v} °C`, by((v) => { dewC = v; }), 'dew');
  f.controls.append(
    slider('Sun', 14, 32, 0.5, env.groundC, (v) => `${v} °C at the ground`, by((v) => { env.groundC = v; }), 'sun').node,
    moisture.node,
    slider('Lid', 0, 5, 0.5, 3, (v) => (v === 0 ? 'none' : `${v} °C warmer above`), by((v) => { env.inversion = v ? { atM: LID_M, deltaC: v } : undefined; }), 'env').node,
  );
  if (t.goal === 'cumulonimbus') {
    // Three controls at most: here the air aloft is the question, so the
    // moisture stays as it is. Its slider keeps its place among the inputs,
    // unseen, because a lesson puts saved sliders back by their order.
    moisture.node.hidden = true;
    moisture.node.style.display = 'none';
    f.controls.append(slider('Instability', 5, 7.5, 0.1, env.lapsePerKm, (v) => `air cools ${v.toFixed(1)} °C/km`, by((v) => { env.lapsePerKm = v; }), 'env').node);
  }
  // Let go of a slider and a new bubble leaves the field.
  f.controls.addEventListener('change', () => { if (motion.wake()) { climb = 0; move(); } });
  paint();
  return f.node;
});
