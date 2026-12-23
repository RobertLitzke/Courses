// Lesson 1, Seashells on mountaintops: how sediment settles into layers, and
// the tongue stones that were teeth. The cliff to read is in order.ts.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { BEDS, COL, choices, figure, lock, lockIn, slider } from './kit';
import { bed, INK, LOOK } from './look';
import { FILL, said, shape } from './pieces';

const W = 400;

// ---- Settling into a basin --------------------------------------------------------

/** The basin's floor: a slope with two humps, as a sea floor with old hills on it. */
const N = 120;
const xAt = (i: number) => 20 + (i / (N - 1)) * 360;
const floor = Array.from({ length: N }, (_, i) => {
  const x = i / (N - 1);
  return 210 - 45 * x - 38 * Math.exp(-(((x - 0.3) / 0.08) ** 2)) - 28 * Math.exp(-(((x - 0.72) / 0.07) ** 2));
});
const WATER = 36;

/**
 * The surface after each of `layers` layers settles. Part of each layer drapes
 * an even coat over everything; the rest, carried by currents (0 to 1), rolls
 * and washes into the lowest places first, filling them up to a level. The
 * more the water moves, the more of each layer fills hollows instead of
 * draping, and the flatter its top.
 */
function settle(layers: number, currents: number): number[][] {
  const tops: number[][] = [];
  let s = floor.slice();
  const coat = 13;
  for (let k = 0; k < layers; k++) {
    // Drawing y runs down, so "lower" ground has a larger y.
    const drape = s.map((y) => y - coat * (1 - currents));
    // Fill up to the level that holds the rest of the layer.
    const want = coat * currents * N;
    let lo = Math.min(...drape) - 1;
    let hi = Math.max(...drape) + 1;
    for (let it = 0; it < 40; it++) {
      const level = (lo + hi) / 2;
      const held = drape.reduce((t, y) => t + Math.max(0, y - level), 0);
      if (held > want) lo = level;
      else hi = level;
    }
    s = drape.map((y) => Math.min(y, hi));
    tops.push(s.slice());
  }
  return tops;
}

/** How far a surface is from flat: the spread of its heights, in drawing units. */
const roughness = (s: number[]) => Math.max(...s) - Math.min(...s);

// What it is for: seeing that the hollows fill first, so the layers end up
// level whatever the floor was like: Steno's first rule.
export const settleFigure = figure(['flat'], (_ctx, t) => {
  const f = LOOK.frame(W, 246, 3);
  f.svg.setAttribute('aria-label', 'A basin of water cut through, its floor tilted and with two humps. Layers of mud and sand settle on it one after another.');
  const g = svg('g');
  f.svg.append(g);
  let layers = 0;
  let currents = 0.5;
  const pts = (ys: readonly number[]) => ys.map((y, i): [number, number] => [xAt(i), y]);
  const paint = () => {
    const tops = settle(layers, currents);
    const last = tops[tops.length - 1];
    const water = LOOK.deep(COL.water);
    redraw(g,
      svg('rect', { x: 20, y: WATER, width: 360, height: 232 - WATER, fill: FILL.water }),
      line(20, WATER, 380, WATER, water, 1.6),
      LOOK.ink(20, WATER - 8, 'water surface', { color: water }),
      last ? LOOK.ink(380, WATER - 8, `top is ${Math.round((100 * roughness(last)) / roughness(floor))}% as bumpy as the floor`, { anchor: 'end' }) : null,
      ...tops.map((top, k) => bed(pts(top), pts(k ? tops[k - 1] : floor), BEDS[(k + 1) % BEDS.length], k + 2)),
      bed(pts(floor), [[20, 236], [380, 236]], '#8d7b6b', 11),
      LOOK.ink(30, 229, 'old sea floor', { color: '#fff4dc' }),
    );
    if (!layers) f.readout.textContent = 'Nothing has settled yet. Add layers with the slider.';
    else {
      const r = roughness(last);
      const share = Math.round((100 * r) / roughness(floor));
      f.readout.textContent = currents < 0.1
        ? 'In perfectly still water each layer is an even coat, so the layers keep the shape of the floor. Real water is rarely this still.'
        : r < 12
          ? `Grains washed into the hollows, so each layer filled the low places first. After ${layers} layers the top is almost level.`
          : `Each layer fills the hollows a little. The top's ups and downs are now ${share}% of the floor's. Add more layers, or more current.`;
      if (r < 12 && t.goal === 'flat') t.done();
    }
  };
  const time = slider('Layers', 0, 8, 1, 0, (v) => `${v}`, (v) => { layers = v; paint(); }, 'young');
  const stir = slider('Currents', 0, 100, 5, 50, (v) => (v < 10 ? 'still' : v < 60 ? 'gentle' : 'strong'), (v) => { currents = v / 100; paint(); }, 'water');
  const sliders = [time, stir];
  const pick = choices(['They follow the bumps', 'They tilt like the floor', 'They fill the hollows and level out'], () => (go.disabled = false));
  const go = lockIn('Lock it in', () => {
    const guess = pick.picked();
    if (guess < 0) return;
    t.keep(guess);
    pick.freeze(true);
    if (t.restored) pick.mark(2);
    else void t.promise.then(() => pick.mark(2));
    go.remove();
    lock(sliders, false);
    paint();
    f.readout.textContent = guess === 2
      ? 'Your guess: they level out. Add layers and see.'
      : 'Your guess is down. Add layers and see what happens.';
  });
  go.disabled = true;
  lock(sliders, true);
  f.controls.append(pick.node, go, time.node, stir.node);
  paint();
  f.readout.textContent = 'Mud and sand settle into this basin, whose floor is lumpy and tilted. What shape will the layers take? Guess first.';
  if (typeof t.kept === 'number') {
    pick.pick(t.kept);
    go.click();
  }
  return f.node;
});

// ---- Tongue stones, to scale --------------------------------------------------------

// What it is for: seeing the likeness Steno saw. The names between the two
// point at the same three parts on each.
export const toothStill = () => {
  const { node, svg: s } = LOOK.still(W, 236);
  s.setAttribute('aria-label', 'A fossil tongue stone beside the tooth of a living shark, at the same scale: the same pointed triangle, the same fine saw edge and the same two-lobed root.');
  const [TIP, NECK, HALF] = [24, 136, 46];
  /** Half the crown's width, `u` of the way from the root up to the tip. */
  const half = (u: number) => HALF * (1 - u) ** 0.86 * (1 - 0.16 * Math.sin(Math.PI * u));
  const side = (x: number, dir: 1 | -1): [number, number][] => Array.from({ length: 57 }, (_, k) => {
    const u = k / 56;
    return [x + dir * (half(u) + (k % 2 && u < 0.96 ? 1.7 : 0)), NECK - u * (NECK - TIP) + 7 * (1 - u) * (half(u) / HALF)];
  });
  const tooth = (x: number, crown: string, shade: string, root: string) => {
    const edge = [...side(x, -1), ...side(x, 1).reverse()];
    return [
      svg('path', { d: `M${x - HALF - 1},142C${x - HALF - 9},150 ${x - HALF - 8},168 ${x - HALF + 4},170C${x - 22},171 ${x - 14},156 ${x},156C${x + 14},156 ${x + 22},171 ${x + HALF - 4},170C${x + HALF + 8},168 ${x + HALF + 9},150 ${x + HALF + 1},142C${x + 20},148 ${x + 12},132 ${x},132C${x - 12},132 ${x - 20},148 ${x - HALF - 1},142Z`, fill: root }),
      shape(edge, crown),
      // The side away from the light, and the dip of the crown into the root.
      shape([...side(x, 1), [x + 3, TIP + 6], [x + 13, NECK - 8]], shade),
      svg('path', { d: `M${x - HALF},143C${x - 20},148 ${x - 12},131 ${x},131C${x + 12},131 ${x + 20},148 ${x + HALF},143`, fill: 'none', stroke: INK, 'stroke-width': 1.3, opacity: 0.55 }),
      svg('path', { d: `M${x - 9},${NECK - 14}Q${x - 6},80 ${x - 1.5},${TIP + 18}`, fill: 'none', stroke: '#ffffff', 'stroke-width': 2, opacity: 0.35, 'stroke-linecap': 'round' }),
    ];
  };
  const [A, B] = [92, 308];
  const rng = makeRng(7);
  s.append(
    ...tooth(A, '#8c6a4c', '#6f5239', '#57402d'),
    ...Array.from({ length: 30 }, () => { const u = rng(); return svg('circle', { cx: (A + (rng() - 0.5) * 1.5 * half(u)).toFixed(1), cy: (NECK - u * 100).toFixed(1), r: 1.1, fill: '#d9bd97', opacity: 0.55 }); }),
    ...tooth(B, '#ffffff', '#dfe4e4', '#d3bf9f'),
    svg('polyline', { points: said([...side(B, -1), ...side(B, 1).reverse()]), fill: 'none', stroke: LOOK.color.soft, 'stroke-width': 0.9 }),
    ...([[50, 'sharp point', 0.78], [92, 'fine saw edge', 0.42], [166, 'two-lobed root', -1]] as const).flatMap(([y, text, u]) => {
      const reach = u < 0 ? HALF + 3 : half(u) + 2;
      const at = u < 0 ? 160 : NECK - u * (NECK - TIP);
      const w = text.length * 3.5 + 6;
      return [
        svg('path', { d: `M${200 - w},${y - 4}L${A + reach},${at}M${200 + w},${y - 4}L${B - reach},${at}`, stroke: INK, 'stroke-width': 1.3 }),
        LOOK.ink(200, y, text, { anchor: 'middle' }),
      ];
    }),
    LOOK.ink(A, 196, 'Tongue stone', { anchor: 'middle', as: 'title' }), LOOK.soft(A, 212, 'dug out of rock', { anchor: 'middle' }),
    LOOK.ink(B, 196, 'Shark’s tooth', { anchor: 'middle', as: 'title' }), LOOK.soft(B, 212, 'from a living shark', { anchor: 'middle' }),
    svg('path', { d: 'M189,209h22M189,205v8M211,205v8', stroke: INK, 'stroke-width': 1.6 }), LOOK.soft(200, 226, '1 cm', { anchor: 'middle' }),
  );
  return { node };
};
