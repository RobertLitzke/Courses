// Squeezing a spinning column: what the reader should work out is that width
// times speed stays the same, so a slow, wide spin squeezed thin becomes a
// tornado. A marquee: a storm's base over the plain with everything to one
// scale, 1 km from the ground to the cloud. No guess.

import { svg } from 'didactics/dom';
import { frame } from 'didactics/figure';
import { makeRng } from 'didactics/rng';
import { fade, glow, ramp, sweep, wander } from '../../../../../models/diagram-art/src/paint';
import { stage, stir, type Ctx } from '../../../../../models/diagram-art/src/stage';
import { span, words } from '../../../../../models/diagram-art/src/type';
import { redraw } from './draw';
import { figure, slider } from './kit';
import { along } from './layer-art';
import { NIGHT, wind as stroke, type Pt } from './look';
import { EF, efRating } from './tornado';

/** The spin of a column squeezed from 2 km across, where it turns at 5 m/s, to `m` across: the speed at its edge, m/s. */
export const squeezed = (m: number) => (5 * 2000) / m;

const [W, H, GROUND, BASE] = [400, 344, 292, 142];
/** Units to a meter: the cloud base stands 1 km up. */
const M = (GROUND - BASE) / 1000;
const CX = 168;

export const skaterFigure = figure(['tornado'], (ctx, t) => {
  let width = 2000;
  let run = 0;
  const metric = ctx.save.units === 'metric';
  const art = stage(W, H, draw, 0.55);
  const f = frame({ drawing: art.node, lines: 4 });
  /** How far along from a loose spin (0) to a tornado (1). */
  const tight = () => Math.min(1, Math.log(2000 / width) / Math.log(12));
  /** Half the column's width at height `y`: a little wider where it joins the cloud. */
  const half = (y: number) => {
    const k = (GROUND - y) / (GROUND - BASE);
    return (width * M * 0.5) * (1 + 0.16 * k + (0.1 + tight() * 1.5) * Math.max(0, k - 0.72) ** 1.5 * 4);
  };
  const lean = (y: number) => CX + tight() * 9 * Math.sin((GROUND - y) / 44);

  function sky(c: Ctx): void {
    c.fillStyle = ramp(c, 0, BASE - 30, 0, GROUND, [[0, '#473a74'], [0.45, '#8a5a88'], [0.8, '#d98a80'], [1, '#f3b48c']]);
    c.fillRect(0, 0, W, GROUND);
    ['#6d4b8c', '#b0708f', '#eaa285'].forEach((color, i) => {
      const [y, a, b] = [BASE + 26 + i * 40, wander(20 + i, 150), wander(50 + i, 120)];
      sweep(c, along(-20, W + 20, (x) => y + a(x + 20) * 9, 20));
      sweep(c, along(W + 20, -20, (x) => y + 18 + b(x + 20) * 9, 20), true);
      c.closePath();
      c.fillStyle = fade(color, 0.38);
      c.fill();
    });
    glow(c, 396, GROUND - 14, 150, '#ffd29a', 0.7, 0.5);
    c.fillStyle = ramp(c, 0, GROUND, 0, H, [[0, '#5b3b5c'], [1, '#2b1f3f']]);
    c.fillRect(0, GROUND, W, H - GROUND);
    c.fillStyle = '#6d4668';
    const far = wander(7, 60);
    c.beginPath();
    c.moveTo(0, GROUND + 1);
    for (let x = 0; x <= W; x += 6) c.lineTo(x, GROUND - 2 - far(x) * 1.6);
    c.lineTo(W, GROUND + 1);
    c.fill();
  }
  function roof(c: Ctx): void {
    // The storm's base from below the shoulder: lumps of dark cloud, a shade warmer where the light gets under.
    c.fillStyle = ramp(c, 0, 0, 0, BASE + 10, [[0, '#2a2358'], [0.7, '#463a78'], [1, '#6d5690']]);
    const edge = wander(3, 46);
    sweep(c, [[-10, -10], [-10, BASE - 4], ...along(0, W, (x) => BASE - 5 + edge(x) * 5, 16), [W + 10, BASE], [W + 10, -10]]);
    c.closePath();
    c.fill();
    const rng = makeRng(6);
    for (let i = 0; i < 46; i++) {
      const [x, y, r] = [rng() * W, 20 + rng() * (BASE - 40), 20 + rng() * 26];
      c.fillStyle = ramp(c, x + r * 0.5, y - r * 0.6, x - r * 0.4, y + r * 0.7, [[0, fade('#8470ae', 0.5)], [0.6, fade('#5a4a8a', 0.4)], [1, fade('#33295f', 0)]]);
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    }
  }

  function draw(c: Ctx): void {
    art.still(c, 'sky', sky);
    const k = tight();
    const ys = along(0, 1, (v) => v, 0.05).map(([v]) => BASE - 6 + v * (GROUND - BASE + 6));
    const outline: Pt[] = [...ys.map((y) => [lean(y) - half(y), y] as const), ...[...ys].reverse().map((y) => [lean(y) + half(y), y] as const)];
    const wide = half(BASE);
    // The column: hardly there while it is wide, thick with cloud and dust when it is thin.
    c.fillStyle = ramp(c, CX - wide, 0, CX + wide, 0, [[0, fade('#52437e', 0.1 + k * 0.85)], [0.5, fade('#8f7bb0', 0.06 + k * 0.86)], [0.82, fade('#f3cdbd', 0.12 + k * 0.85)], [1, fade('#c79ab0', 0.1 + k * 0.85)]]);
    sweep(c, outline);
    c.closePath();
    c.fill();
    // Air going round it: behind first, then in front. The edge runs at the speed worked out.
    const v = squeezed(width);
    const fast = 70 + v * 4.2;
    const ring = (y: number, i: number, front: boolean) => {
      const [r, x0] = [half(y) + 4, lean(y)];
      const flat = Math.min(9, 3 + r * 0.05);
      const n = r > 70 ? 3 : r > 24 ? 2 : 1;
      for (let j = 0; j < n; j++) {
        const a0 = (run * fast) / Math.max(12, r) + (j * 2 * Math.PI) / n + i * 1.3;
        const reach = Math.min(1.5, 46 / r);
        const pts = Array.from({ length: 11 }, (_, q) => { const a = a0 + (reach * q) / 10; return [a, x0 + Math.cos(a) * r, y - Math.sin(a) * flat] as const; });
        // Anticlockwise from above: the near side runs left to right.
        const near = Math.sin(pts[8][0]) < 0;
        if (near !== front) continue;
        c.fillStyle = fade(front ? '#fff6ea' : '#d9c4e4', front ? 0.95 : 0.45);
        c.fill(new Path2D(stroke(pts.map((p) => [p[1], p[2]] as const), front ? 4.6 : 3.4, 2.5)));
      }
    };
    const rings = [BASE + 22, BASE + 52, BASE + 82, BASE + 112, BASE + 138];
    rings.forEach((y, i) => ring(y, i, false));
    if (k > 0.5) {
      sweep(c, outline);
      c.closePath();
      c.fillStyle = ramp(c, CX - wide, 0, CX + wide, 0, [[0, fade('#52437e', 0.7 * k)], [0.55, fade('#9a86ba', 0.7 * k)], [1, fade('#f3cdbd', 0.75 * k)]]);
      c.fill();
    }
    rings.forEach((y, i) => ring(y, i, true));
    // Dust and wreckage, once the wind can lift it.
    if (v >= 29) {
      const s = Math.min(1, (v - 20) / 70);
      const rng = makeRng(4);
      for (let i = 0; i < 40; i++) {
        const a = rng() * 7 + run * 5;
        const r = half(GROUND) + 4 + rng() * (14 + 26 * s);
        c.fillStyle = fade(i % 3 ? '#8a6076' : '#4c3354', 0.5);
        c.beginPath();
        c.arc(CX + Math.cos(a) * r, GROUND + 1 - rng() * 16 * s + Math.sin(a) * 3, 2.5 + rng() * 6 * s, 0, 7);
        c.fill();
      }
    }
    art.still(c, 'roof', roof, { box: [0, 0, W, BASE + 12] });
  }

  const bar = metric ? 500 : 500 / 0.6214 * 0.5;
  art.svg.append(
    words(12, H - 26, 'cloud base 1 km up,'), words(12, H - 10, 'all to one scale', { as: 'note' }),
    span(388 - bar * M, H - 28, 388, H - 28), words(388, H - 10, metric ? '500 m' : '¼ mile', { as: 'note', anchor: 'end' }),
  );
  const live = svg('g');
  art.svg.append(live);
  const paint = () => {
    const v = squeezed(width);
    const rating = efRating(v);
    const r = half(GROUND - 40);
    redraw(live,
      words(12, 28, v >= 50 ? 'A tornado' : v >= 29 ? 'A weak tornado' : 'A wide, slow spin', { as: 'title' }),
      words(12, 46, rating ? `${rating}: ${EF.find((e) => e[0] === rating)![2]}` : v < 14 ? 'hardly more than a breeze' : 'a strong wind, not yet a tornado’s', { as: 'note' }),
      words(12, 78, `${width.toLocaleString('en-US')} m across`, { color: NIGHT.env }),
      words(12, 95, `× ${Math.round(v)} m/s at the edge`, { color: NIGHT.sun }),
      words(12, 112, '= 10,000, always'),
      words(388, 78, `${Math.round(v * 3.6)} km/h`, { as: 'title', anchor: 'end', color: NIGHT.sun }),
      ...(width >= 300 ? [span(CX - r, GROUND + 8, CX + r, GROUND + 8, NIGHT.env)] : []),
    );
    f.readout.textContent = width === 2000
      ? 'A spinning column under the storm, 2 km across, turning slowly: 5 m/s at its edge. The updraft stretches it upward, and as it stretches it thins.'
      : `Half as wide, twice as fast: a column squeezed thin keeps its spin, like a skater pulling in her arms. At ${width.toLocaleString('en-US')} m across, the edge moves at ${Math.round(v)} m/s${v >= 50 ? `: a tornado, with ${rating} winds. Near the ground, friction drags some of that back.` : '.'}`;
    art.paint();
    if (t.goal === 'tornado' && v >= 50) t.done();
  };
  const motion = stir(art.node, ctx, (dt) => { run += dt; art.flow(); }, 5);
  // The slider runs from wide to thin, the way the column is squeezed.
  const s = slider('Width of the spinning column', 100, 2000, 50, width, (v) => `${v.toLocaleString('en-US')} m`, (v) => { width = v; paint(); motion.wake(); }, 'env');
  f.controls.append(s.node);
  paint();
  return f.node;
});
