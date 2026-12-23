// Live figures for why wind turns: a ball rolled across a turntable, seen from
// the ceiling and from on board, and the balance of push, turn and friction
// that sets which way the wind blows.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { pathOf } from '../../../../../models/diagram-art/src/lines';
import { ask } from './ask';
import { redraw } from './draw';
import { COL, choices, figure, slider, tellCard } from './kit';
import { INK, LOOK, TONES, bands, blend, type Pt } from './look';
import { flow, gust } from './storm-art';

const TAU = 2 * Math.PI;

// ---- The turntable ----------------------------------------------------------------
// What the reader should work out: the same straight roll looks bent from on
// board, to the right on a floor turning anticlockwise and to the left on one
// turning clockwise. The door it was aimed at shows that nothing pushed it.

export const turntableFigure = figure(['curve'], (_ctx, t) => {
  const [W, H] = [400, 268];
  const f = LOOK.frame(W, H, 3);
  const C: Pt = [250, 134];
  const [R, RIM] = [98, 104];
  let turn = 0;
  let riding = 0;
  const g = svg('g');
  const plate = blend([0.85, 0.1, 0.15, 0.9], [[0, '#ffffff'], [1, '#e2d5ea']]);
  f.svg.append(bands(W, H), plate.node, g);
  /** A point `r` from the middle, `a` radians anticlockwise from east. */
  const at = (r: number, a: number): Pt => [C[0] + Math.cos(a) * r, C[1] - Math.sin(a) * r];
  const paint = () => {
    // The ball rolls from the west rim straight east through the middle while
    // the disc turns by `turn` of a circle. From on board, its place is turned
    // back by however far the disc has got.
    const ball = (k: number): Pt => at(-R + 2 * R * k, riding ? -turn * TAU * k : 0);
    const path = Array.from({ length: 61 }, (_, i) => ball(i / 60));
    const [disc, room] = riding ? [0, -turn * TAU] : [turn * TAU, 0];
    const violet = LOOK.deep(COL.env);
    const stripe = (a: number, ghost = false) => line(...at(0, 0), ...at(RIM - 3, Math.PI / 2 + a), COL.env, ghost ? 2 : 7, ghost ? { 'stroke-dasharray': '4 4', opacity: 0.8 } : { 'stroke-linecap': 'round', opacity: 0.55 });
    const door = (a: number, ghost = false) => svg('g', { transform: `translate(${at(RIM + 13, a).map((v) => v.toFixed(1)).join(',')}) rotate(${((-a * 360) / TAU).toFixed(1)})`, opacity: ghost ? 0.35 : 1 },
      svg('rect', { x: -5, y: -15, width: 10, height: 30, rx: 2, fill: COL.warm, stroke: INK.ink, 'stroke-width': 1.2 }), svg('circle', { cx: -1.5, cy: 9, r: 1.6, fill: INK.ink }));
    const spin = Array.from({ length: 25 }, (_, i): Pt => at(RIM + 14, Math.PI * (turn > 0 ? 0.8 : 1.2) + ((turn > 0 ? 1 : -1) * i * 0.7) / 24));
    redraw(g,
      svg('circle', { cx: C[0] - 3, cy: C[1] + 5, r: RIM, fill: INK.ink, opacity: 0.16 }),
      svg('circle', { cx: C[0], cy: C[1], r: RIM, fill: plate.fill, stroke: INK.ink, 'stroke-width': 1.3 }),
      turn && !riding ? stripe(0, true) : null, stripe(disc),
      svg('circle', { cx: C[0], cy: C[1], r: 4, fill: violet }),
      turn && riding ? door(0, true) : null, door(room),
      turn ? flow(spin, COL.env, 6) : null,
      riding && turn ? line(...at(-R, 0), ...at(R, 0), INK.soft, 1.3, { 'stroke-dasharray': '5 5' }) : null,
      svg('path', { d: pathOf(path), fill: 'none', stroke: COL.parcel, 'stroke-width': 3, 'stroke-linecap': 'round' }),
      // The ball at equal times on its way.
      ...[0, 0.25, 0.5, 0.75, 1].map((k) => svg('circle', { cx: ball(k)[0], cy: ball(k)[1], r: 8, fill: k === 1 ? COL.parcel : '#f7c3a6', stroke: LOOK.deep(COL.parcel), 'stroke-width': 1.4 })),
      LOOK.ink(12, 24, riding ? 'Riding on board' : 'From the ceiling'),
      ...(riding ? ['the stripe stays', 'put, and the', 'room turns'] : ['the stripe turns', 'with the disc, the', 'door stays put']).map((s, i) => LOOK.soft(12, 41 + i * 15, s)),
      LOOK.ink(12, H - 44, 'the ball', { color: LOOK.deep(COL.parcel) }), LOOK.soft(12, H - 28, 'at equal times,'), LOOK.soft(12, H - 13, 'rolled at the door'),
    );
    const deg = Math.round(Math.abs(turn) * 360);
    const side = turn > 0 ? 'right' : 'left';
    if (turn === 0) f.readout.textContent = 'The turntable is still: from anywhere, the ball rolls straight across.';
    else if (!riding) f.readout.textContent = `From the ceiling the ball rolls dead straight. While it crosses, the disc turns ${deg}° under it.`;
    else f.readout.textContent = `Riding the disc, the ball seems to swerve to the ${side}, by the ${deg}° the disc turned. Nothing pushed it sideways.${turn < 0 ? ' A clockwise spin is the Earth seen from above the South Pole.' : ''}`;
    if (t.goal === 'curve' && riding && Math.abs(turn) >= 0.1) t.done();
  };
  const view = choices(['From the ceiling', 'Riding the turntable'], (i) => { riding = i; paint(); });
  view.pick(0);
  f.controls.append(
    view.node,
    slider('Spin while it crosses', -0.25, 0.25, 0.025, 0, (v) => (v === 0 ? 'still' : `${Math.round(Math.abs(v) * 360)}° ${v > 0 ? 'anticlockwise (north)' : 'clockwise (south)'}`), (v) => { turn = v; paint(); }, 'env').node,
  );
  paint();
  return f.node;
});

// ---- The balance: push, turn and friction ---------------------------------------------
// What the reader should work out: with the Earth turning, the wind ends up
// along the lines, not across them, and friction lets it lean in a little.
// The air starts at rest and is stepped forward under a push of 1 northward, a
// turn to its right of `spin` times its speed, and a drag of `rub` times it.

const WIND_GUESSES = ['Straight into the low', 'Along the lines, with the low on its left', 'Round and round on the spot'] as const;
const WIND_RIGHT = 1;

export const windBalanceFigure = figure(['balance'], (_ctx, t) => {
  const [W, H, TOP, BOTTOM] = [400, 272, 40, 240];
  const [LEFT, PX] = [26, 26]; // PX: drawing units per unit of distance in the model
  const f = LOOK.frame(W, H, 3);
  let spin = 0;
  let rub = 0;
  const g = svg('g');
  const violet = LOOK.deep(COL.env);
  const slope = blend([0, 0, 0, 1], [[0, '#f0b9a8', 0.75], [0.5, '#f0e2ea', 0.2], [1, '#a9c5ee', 0.8]]);
  f.svg.append(
    slope.node, svg('rect', { x: 0, y: 0, width: W, height: H, fill: slope.fill }),
    ...[0, 1, 2, 3, 4].flatMap((i) => { const y = TOP + (i * (BOTTOM - TOP)) / 4; return [line(0, y, W, y, violet, 1.2, { opacity: 0.6 }), LOOK.soft(W - 8, y - 5, `${996 + i * 4} hPa`, { anchor: 'end', color: violet })]; }),
    LOOK.ink(12, 24, 'LOW pressure, to the north', { color: LOOK.deep(COL.red) }),
    LOOK.ink(12, H - 11, 'HIGH pressure, to the south', { color: LOOK.deep(COL.blue) }),
    g,
  );
  const run = () => {
    let [x, y, u, v] = [0, 0, 0, 0];
    const dt = 0.02;
    const out: Pt[] = [[LEFT, BOTTOM - 14]];
    let into = false;
    for (let s = 0; s < 16 / dt; s++) {
      const [au, av] = [spin * v - rub * u, 1 - spin * u - rub * v];
      u += au * dt; v += av * dt; x += u * dt; y += v * dt;
      const p: Pt = [LEFT + x * PX, BOTTOM - 14 - y * PX];
      into = p[1] <= TOP + 4;
      if (s % 5 === 0 || into || p[0] >= W - 76) out.push(p);
      if (into || p[0] >= W - 76) break;
    }
    return { path: out, into };
  };
  /** The forces on the settled wind, from the point `at` on its path. */
  const forces = (at: Pt) => {
    const k = spin * spin + rub * rub;
    const [u, v] = [spin / k, rub / k];
    const to = (fx: number, fy: number): Pt => [at[0] + fx * 56, at[1] - fy * 56];
    return [
      ...([[to(0, 1), COL.blue], [to(spin * v, -spin * u), COL.env], [to(-rub * u, -rub * v), INK.soft]] as const).map(([p, color]) => gust(...at, ...p, color, 5.4)),
      LOOK.ink(at[0] + 8, at[1] - 34, 'push', { color: LOOK.deep(COL.blue) }),
      LOOK.ink(to(spin * v, -spin * u)[0] + 9, to(0, -spin * u)[1] + 2, 'turn', { color: violet }),
      LOOK.ink(to(-rub * u, 0)[0] - 2, to(0, -rub * v)[1] - 10, 'friction', { anchor: 'end', color: INK.soft }),
    ];
  };
  const paint = () => {
    const { path, into } = run();
    const angle = Math.round((Math.atan2(rub, spin) * 180) / Math.PI);
    const share = Math.round((spin / (Math.hypot(spin, rub) || 1)) * 100);
    const settled = spin > 0 && rub > 0;
    const midY = BOTTOM - 14 - PX / (spin || 1);
    redraw(g,
      spin > 0 && rub === 0 && !into ? line(LEFT, midY, W - 62, midY, LOOK.deep(COL.parcel), 1.8, { 'stroke-dasharray': '7 5' }) : null,
      spin > 0 && rub === 0 && !into ? LOOK.ink(180, midY - PX / spin - 10, 'on average, along the lines', { anchor: 'middle', color: LOOK.deep(COL.parcel) }) : null,
      svg('path', { d: pathOf(path.slice(0, -3)), fill: 'none', stroke: COL.parcel, 'stroke-width': 3.6, 'stroke-linejoin': 'round' }),
      flow(path.slice(-14), COL.parcel, 7, 'none'),
      svg('circle', { cx: path[0][0], cy: path[0][1], r: 7, fill: TONES.lit, stroke: LOOK.deep(COL.parcel), 'stroke-width': 2 }),
      ...(settled && spin >= 0.75 ? forces(path[Math.round(path.length * 0.62)]) : []),
    );
    if (q.asking()) f.readout.textContent = 'With the Earth still, the air runs straight downhill into the low. Now let the Earth turn under it. Where does the air end up going?';
    else if (spin === 0) f.readout.textContent = 'No spin: the air runs straight across the lines into the low, faster and faster, and fills it in within hours.';
    else if (rub === 0 && into) f.readout.textContent = `A turn this weak bends the air to its right, but it reaches the low before it comes round.`;
    else if (rub === 0) f.readout.textContent = `The turn bends the air to its right. It overshoots and swings back, but on average it goes along the lines, low on its left, and the low is not filled in.`;
    else f.readout.textContent = `Friction near the ground slows the wind, so the turn weakens and the push wins a little: the wind crosses the lines by ${angle}° into the low, at ${share}% of the speed aloft.`;
    if (t.goal === 'balance' && !q.asking() && spin >= 1 && rub >= 0.4) t.done();
    if (!q.asking() && q.picked() >= 0 && spin > 0 && rub === 0) tellCard(t, q.mark());
  };
  const spinS = slider('Earth’s spin', 0, 1, 0.25, 0, (v) => `${Math.round(v * 100)}%`, (v) => { spin = v; paint(); }, 'env');
  const rubS = slider('Friction with the ground', 0, 1, 0.2, 0, (v) => (v === 0 ? 'none (high up)' : v <= 0.4 ? 'sea' : 'land'), (v) => { rub = v; paint(); }, 'soft');
  const q = ask(t, f.controls, {
    goal: 'balance', options: WIND_GUESSES, right: WIND_RIGHT, button: 'Let the Earth turn', sliders: [spinS, rubS],
    go: () => { spin = 1; spinS.set(1); paint(); },
  });
  q.begin();
  paint();
  return f.node;
}, {
  card: {
    front: 'With the Earth still, air runs straight downhill into a low. Let the Earth turn under it: where does the air end up going? Guess, then turn it.',
    back: 'Along the lines, with the low on its left (in the northern hemisphere): the turn bends the air to its right until push and turn balance. Friction near the ground lets it cross the lines a little, into the low.',
  },
});
