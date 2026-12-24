// Lesson 23, Unseen mass or a wrong law?: a spiral galaxy's rotation curve
// with a dark halo the reader can add; ripples in the early universe growing
// into galaxies, with and without dark matter; the CfA slice; and the Bullet
// Cluster's gas and mass, pulled apart.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../models/diagram-art/src/axes';
import type { Pt } from '../../../../models/diagram-art/src/lines';
import { galaxy, sky, tip } from './atlas';
import { big, COL, figure, guessFirst, pills, player, sig, slider } from './kit';
import { GOLD, INKS, LOOK, plate } from './look';

const W = 400;

// ---- The rotation curve (live) --------------------------------------------------------------

/** Orbit speed, km/s, from the stars and gas we can see, at `kly` thousand light years from the centre. */
export const seenSpeed = (kly: number) => {
  const a = 9;
  return Math.sqrt((200 ** 2 * 2.6 * kly * kly * a) / (kly * kly + a * a) ** 1.5);
};
/** Orbit speed, km/s, from a dark halo of strength `halo` (1 fits the measurements). */
export const haloSpeed = (kly: number, halo: number) => {
  const c = 12;
  return 200 * Math.sqrt(halo * (1 - (c / Math.max(kly, 1e-6)) * Math.atan(kly / c)));
};
export const totalSpeed = (kly: number, halo: number) => Math.hypot(seenSpeed(kly), haloSpeed(kly, halo));

/** Rubin-style measurements: the total with a halo of 1, scattered a little. */
const MEASURED = (() => {
  const rnd = makeRng(1970);
  return Array.from({ length: 24 }, (_, i) => {
    const r = 4 + i * 4;
    return [r, totalSpeed(r, 1) + (rnd() - 0.5) * 14] as [number, number];
  });
})();

/** A spiral galaxy seen nearly from the side, its light fading outward to `r`. */
function spiralDisk(x: number, y: number, r: number): SVGElement {
  const arm = (from: number) => Array.from({ length: 50 }, (_, i) => { const [a, d] = [from + i * 0.16, r * (0.12 + (0.8 * i) / 49)]; return `${i ? 'L' : 'M'}${(x + d * Math.cos(a)).toFixed(1)},${(y + d * 0.24 * Math.sin(a)).toFixed(1)}`; }).join('');
  return svg('g', {},
    ...[1, 0.82, 0.62, 0.44, 0.28].map((k) => svg('ellipse', { cx: x, cy: y, rx: r * k, ry: r * k * 0.24, fill: '#cfd8ff', opacity: 0.16 })),
    ...[0, 1, 2, 3].map((i) => svg('path', { d: arm((i * Math.PI) / 2), fill: 'none', stroke: '#e6ebff', 'stroke-width': 2, opacity: 0.6 })),
    ...[20, 14, 8].map((k) => svg('ellipse', { cx: x, cy: y, rx: k, ry: k * 0.72, fill: '#fff1cf', opacity: 0.5 })));
}

// What it is for: working out that the outer stars go too fast for the mass we
// can see, and that a halo of unseen mass, far wider than the starlight, would
// account for it.
export const rotationFigure = figure(['flat'], (_ctx, t) => {
  const H = 318;
  const f = LOOK.frame(W, H, 5);
  const [g, dark] = [svg('g'), svg('g')];
  const c = axes(LOOK, { x: 48, y: 142, w: 336, h: 124, across: { from: 0, to: 100, marks: [0, 25, 50, 75, 100], name: 'thousands of light years from the center' }, up: { from: 0, to: 300, marks: [0, 100, 200, 300] } });
  // The galaxy itself, half of it, over its own distances on the chart below.
  f.svg.append(
    LOOK.ink(14, 24, 'How fast a spiral galaxy turns', { as: 'title' }),
    svg('clipPath', { id: 'spin-sky' }, svg('rect', { x: 48, y: 36, width: 336, height: 74 })),
    plate(48, 36, 336, 74, 84, 14, 23), svg('g', { 'clip-path': 'url(#spin-sky)' }, dark, spiralDisk(48, 73, c.X(40) - 48)),
    LOOK.cream(c.X(40) + 8, 56, 'most of the starlight ends here', { edge: LOOK.dusk[0] }),
    svg('path', { d: `M${c.X(40)},50V266`, stroke: INKS.soft, 'stroke-width': 1.1, 'stroke-dasharray': '4 4' }),
    ...c.ground, LOOK.ink(48, 134, 'Orbit speed, km/s'), g,
  );
  let halo = 0;
  let guessed = false;
  const paint = () => {
    const curve = (fn: (r: number) => number): Pt[] => [[0, 0], ...Array.from({ length: 100 }, (_, i): Pt => [i + 1, fn(i + 1)])];
    const [rose, blue] = [LOOK.deep(COL.model), LOOK.deep(COL.hot)];
    const end = haloSpeed(98, halo);
    redraw(dark, ...(halo > 0 ? [1, 0.82, 0.62, 0.42].map((k) => svg('ellipse', { cx: 48, cy: 73, rx: 330 * k, ry: 118 * k, fill: LOOK.lit(COL.hot), opacity: Math.min(0.2, 0.09 * halo) })) : []),
      ...(halo > 0 ? [LOOK.cream(376, 101, 'dark halo', { anchor: 'end', color: LOOK.lit(COL.hot) })] : []));
    redraw(g, ...(guessed ? [
      c.curve(curve(seenSpeed), INKS.soft, 1.6, '5 4'), LOOK.soft(c.X(98), c.Y(seenSpeed(98)) + (halo > 0 && end < 97 ? -8 : 16), 'from what we see', { anchor: 'end', edge: LOOK.paper[0] }),
      ...(halo > 0 ? [c.curve(curve((r) => haloSpeed(r, halo)), blue, 1.6, '2 4'), LOOK.soft(c.X(98), c.Y(Math.min(300, end)) + (end > 97 && end < 145 ? -8 : 16), 'from the halo', { anchor: 'end', color: blue, edge: LOOK.paper[0] })] : []),
      c.curve(curve((r) => totalSpeed(r, halo)).filter(([, v]) => v <= 300), rose, 2.8),
      ...MEASURED.map(([r, v]) => c.dot(r, v, INKS.ink, 3.6)),
      svg('circle', { cx: 196, cy: 130, r: 3.4, fill: INKS.ink }), LOOK.soft(204, 134, 'measured'), line(276, 130, 294, 130, rose, 2.8), LOOK.soft(300, 134, 'predicted'),
    ] : [LOOK.soft(216, 208, 'The measured speeds go here.', { anchor: 'middle' })]));
    if (!guessed) return;
    const ok = Math.abs(halo - 1) < 0.12;
    f.readout.textContent = ok
      ? `It fits: the halo needed holds about five times the mass of all the stars and gas, spread far beyond them.`
      : halo === 0
        ? 'With only the mass we can see, the outer stars should orbit more and more slowly, like the outer planets. They don’t. Add unseen mass in a halo round the galaxy.'
        : `${halo < 1 ? 'Not enough: the outer stars still outrun the prediction.' : 'Too much: now the prediction outruns the stars.'}`;
    if (ok && t.goal === 'flat') t.done();
  };
  const s = slider('Unseen mass in a halo', 0, 2.5, 0.01, halo, (v) => (v === 0 ? 'none' : `${sig(v * 5, 2)} × the visible mass`), (v) => { halo = v; paint(); }, 'hot');
  f.controls.append(s.node);
  paint();
  guessFirst(t, f, {
    ask: 'Stars far out in a spiral galaxy, beyond most of its light: compared with stars further in, how fast should they orbit? And how fast do they? Guess what is measured.',
    options: ['Slower, like the outer planets', 'About as fast as the inner ones', 'Much faster'],
    answer: 1,
    sliders: [s],
    after: (guess) => {
      guessed = true;
      paint();
      f.readout.textContent = `${guess === 1 ? 'Right: the curve stays flat. ' : 'They stay about as fast. '}With only what we can see, the prediction falls away. Add unseen mass until it fits.`;
    },
  });
  return f.node;
});

// ---- Ripples growing into galaxies (live) -----------------------------------------------------

/** How much denser than average the ripples are today, starting from one part in 100,000 in the afterglow, with `dark` the share of matter that is dark (a simplified model: ordinary ripples grow in step with the universe's size, 1,100 times; dark matter's had a head start). */
export const ripplesToday = (dark: number) => 1e-5 * 1100 * (1 + 199 * (dark / 0.84) ** 2);

/** Years after the start when the afterglow set out, and now. */
const FREED = 380000;
const TODAY = 13.8e9;
/** How much denser than average the dense patches are, `y` years after the start (a simplified picture): ordinary matter by itself, dark matter, and ordinary matter falling into dark matter's clumps. */
export const plainAt = (y: number) => 1e-5 * Math.max(1, (y / FREED) ** (2 / 3));
export const darkAt = (y: number) => {
  // From about 50,000 years on, matter outweighs light, and clumps grow in step with the universe's size; before that, slowly.
  const at = (v: number) => (ripplesToday(0.84) / 1100) * (v / FREED) ** (2 / 3);
  return y > 5e4 ? at(y) : at(5e4) * (y / 5e4) ** 0.3;
};
export const fallenAt = (y: number) => (y <= FREED ? 1e-5 : Math.max(1e-5, darkAt(y) * (1 - (FREED / y) ** (2 / 3))));

/** The web matter gathers into: knots, and the threads between them, on a patch 1 by 0.68. */
const KNOTS: Pt[] = [[0.16, 0.16], [0.5, 0.1], [0.86, 0.2], [0.34, 0.4], [0.7, 0.42], [0.12, 0.56], [0.5, 0.6], [0.88, 0.6]];
const THREADS = [[0, 1], [1, 2], [0, 3], [1, 3], [1, 4], [2, 4], [3, 5], [3, 6], [4, 6], [4, 7], [6, 7], [5, 6]] as const;
/** Grains of matter: where each starts, on an even scatter, and where on the web it would fall to. */
const GRAINS = (() => {
  const rnd = makeRng(23);
  const out: { from: Pt; to: Pt }[] = [];
  for (let r = 0; r < 13; r++) for (let c = 0; c < 19; c++) {
    const from: Pt = [(c + 0.5 + (rnd() - 0.5) * 0.7) / 19, ((r + 0.5 + (rnd() - 0.5) * 0.7) / 13) * 0.68];
    let [best, to]: [number, Pt] = [9, from];
    for (const [i, j] of THREADS) {
      const [a, b] = [KNOTS[i], KNOTS[j]];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const k = Math.max(0, Math.min(1, ((from[0] - a[0]) * dx + (from[1] - a[1]) * dy) / (dx * dx + dy * dy)));
      const d = Math.hypot(from[0] - a[0] - k * dx, from[1] - a[1] - k * dy);
      // Along a thread, matter drains toward its nearer end.
      const run = k < 0.5 ? k ** 1.5 * 1.2 : 1 - (1 - k) ** 1.5 * 1.2;
      if (d < best) [best, to] = [d, [a[0] + run * dx + (rnd() - 0.5) * 0.035, a[1] + run * dy + (rnd() - 0.5) * 0.035]];
    }
    out.push({ from, to });
  }
  return out;
})();

// What it is for: seeing that ordinary matter alone runs out of time to clump,
// and that dark matter wins by its head start: it was already gathering while
// light still held ordinary matter smooth. Two patches of the same universe run
// forward side by side, unnamed, and the reader says which one has the dark
// matter: the one that clumps while light still shines through everything.
export const ripplesFigure = figure(['galaxies'], (ctx, t) => {
  const H = 346;
  const f = LOOK.frame(W, H, 5, LOOK.dusk);
  const [gold, blue] = [GOLD, LOOK.lit(COL.hot)];
  const g = svg('g');
  const c = axes(LOOK, { x: 88, y: 210, w: 298, h: 92, dusk: true, across: { from: 1e4, to: TODAY, log: true, marks: [[1e4, '10,000'], [FREED, '380,000'], [3e7, '30 million'], [TODAY, '']], name: 'years after the start' }, up: { from: 3e-6, to: 6, log: true, marks: [[1e-5, '1 in 100,000'], [1e-2, '1 in 100'], [1, 'double']] } });
  /** The two patches, `PW` wide, their left edges here. */
  const PW = 180;
  const [left, right, top] = [14, 206, 44];
  const panel = (x: number) => svg('rect', { x, y: top, width: PW, height: PW * 0.68, fill: '#000000', opacity: 0.3 });
  const speck = (x: number, i: number, color: string) => ({ x, i, node: svg('circle', { r: 1.7, fill: color, opacity: 0.85 }) });
  // On the right five grains in six are dark matter, colored once the reader has named the patch.
  const specks = [...GRAINS.map((_, i) => speck(left, i, INKS.cream)), ...GRAINS.map((_, i) => speck(right, i, INKS.cream))];
  const names = svg('g');
  const lit = svg('g', { opacity: 0 }, ...KNOTS.flatMap(([a, b], i) => [galaxy(right + a * PW, top + b * PW, i % 3 ? 8 : 11, gold, 0.5, i * 47)]));
  f.svg.append(
    sky(W, H, 14, 0),
    names,
    panel(left), panel(right), ...specks.map((s) => s.node), lit,
    ...c.ground, LOOK.cream(14, 194, 'How much denser the dense parts are than average'), LOOK.pale(386, 320, 'today', { anchor: 'end' }),
    svg('path', { d: `M88,${c.Y(1)}H386`, stroke: gold, 'stroke-width': 1.6, 'stroke-dasharray': '6 4' }), LOOK.cream(94, c.Y(1) + 15, 'dense enough for galaxies', { color: gold }),
    svg('path', { d: `M${c.X(FREED)},210V302`, stroke: INKS.pale, 'stroke-width': 1, 'stroke-dasharray': '3 4' }), g,
  );
  let year = 1e4;
  /** The reader's answer: 0 can't tell, 1 the left patch, 2 the right. Once right, the patches keep their names. */
  let pick = 0;
  let named = false;
  let seen = false;
  /** Before this, too little has happened to tell the patches apart. */
  const EARLY = 1e5;
  const when = (y: number) => (y >= 13.7e9 ? 'today' : y >= 1e9 ? `${sig(y / 1e9, 2)} billion years` : y >= 1e6 ? `${sig(y / 1e6, 2)} million years` : `${big(Number(y.toPrecision(2)))} years`);
  const paint = () => {
    const [plain, dark, fell] = [plainAt(year), darkAt(year), fallenAt(year)];
    // While the ripples are slight, matter has moved in step with how dense they are.
    const moved = (d: number) => Math.min(1, d / 1.9);
    for (const s of specks) {
      const { from, to } = GRAINS[s.i];
      const k = moved(s.x === left ? plain : s.i % 6 ? dark : fell);
      s.node.setAttribute('cx', (s.x + (from[0] + (to[0] - from[0]) * k) * PW).toFixed(2));
      s.node.setAttribute('cy', (top + (from[1] + (to[1] - from[1]) * k) * PW).toFixed(2));
    }
    lit.setAttribute('opacity', Math.max(0, Math.min(1, (dark - 0.9) / 0.6)).toFixed(2));
    const upTo = (fn: (y: number) => number): Pt[] => Array.from({ length: 70 }, (_, i) => { const y = 1e4 * (year / 1e4) ** (i / 69); return [y, fn(y)]; });
    const other = named ? blue : INKS.cream;
    for (const s of specks) if (s.x === right && s.i % 6) s.node.setAttribute('fill', other);
    redraw(names,
      LOOK.cream(left, 22, named ? 'Ordinary matter alone' : 'The left patch', { as: 'title' }), LOOK.cream(right, 22, named ? 'With dark matter' : 'The right patch', { as: 'title', color: other }),
      LOOK.pale(right, 38, named ? 'five-sixths of it dark' : 'one of them has dark matter'));
    redraw(g,
      ...(named ? [c.curve(upTo(fallenAt), INKS.cream, 1.6, '4 4')] : []), c.curve(upTo(plainAt), INKS.cream, 2.4), c.curve(upTo(darkAt), other, 2.8),
      c.dot(year, plain, INKS.cream), c.dot(year, dark, other, 5.5),
      LOOK.cream(c.X(year) > 330 ? 382 : c.X(year) + 9, c.Y(1e-5) - 7, named ? 'ordinary matter alone' : 'left patch', { anchor: c.X(year) > 330 ? 'end' : 'start', edge: LOOK.dusk[0] }),
      ...(c.X(year) < 250 ? [LOOK.cream(c.X(year) + 9, c.Y(dark) + 4, named ? 'dark matter' : 'right patch', { color: other, edge: LOOK.dusk[0] })] : []),
    );
    f.readout.textContent = pick && !named
      ? year < EARLY
        ? 'It is too early to tell: both patches are still smooth. Let time run, and watch the chart as well.'
        : 'Not that one. The left patch stayed smooth until light let go of it, as ordinary matter does. Which patch was clumping while light still pushed ordinary matter about?'
      : !named
        ? year < 3.4e5
          ? `${when(year)} after the start. Light fills space and pushes ordinary matter about, which keeps it from clumping. It can’t push dark matter. Which patch has some?`
          : year < 4.4e5
            ? 'The afterglow sets out, and light lets go of ordinary matter, so from now on that can clump too. One patch on the chart started long before. Which has the dark matter?'
            : `${year >= 13.7e9 ? 'Today' : `${when(year)} after the start`}. ${dark < 0.25 ? 'The dense parts are growing in both patches, but one began long before the other.' : 'One patch has drawn together, and the other still looks smooth.'} Which has the dark matter?`
        : year < 13.7e9
          ? `Yes, the right one. Light couldn’t push its dark matter, so that began to clump early. ${year < FREED ? 'Ordinary matter must wait for light to let go.' : 'Ordinary matter falls into the clumps (dashed) and catches up.'} ${seen ? '' : 'Run on to today.'}`
          : 'Today. On the right the clumps have become galaxies, strung along a web. On the left ordinary matter alone is only about 1% denser in one place than another. It started too late: no galaxies, no stars, nobody to look.';
    if (named && seen && t.goal === 'galaxies') t.done();
  };
  /** Names the patches if the answer is right and there has been something to judge it by. */
  const judge = () => {
    if (year >= 13.7e9) seen = true;
    if (pick === 2 && year >= EARLY) named = true;
    paint();
  };
  const s = slider('Time', { min: 1e4, max: TODAY, scale: 'log', value: year, show: when, onInput: (v) => { year = v; judge(); }, color: 'light' });
  const which = pills('Dark matter', { options: ['?', 'Left', 'Right'], value: 0, onInput: (i) => { pick = i; judge(); }, color: 'light' });
  f.controls.append(player(s, ctx, { seconds: 9 }).node, s.node, which.node);
  paint();
  return f.node;
});

// ---- The CfA slice (a still) -----------------------------------------------------------------

/** Units a million light years, and how wide the fan opens either side: the slice ran 9 hours round the sky. */
const [MLY, OPEN] = [216 / 700, 1.02];

// What it is for: seeing that galaxies are not scattered evenly: they lie on
// walls round great voids.
export const cfaStill = () => {
  const H = 306;
  const s = LOOK.still(W, H, LOOK.dusk);
  const [ox, oy, R] = [200, 276, 700 * MLY];
  const at = (r: number, a: number): Pt => [ox + r * Math.sin(a), oy - r * Math.cos(a)];
  const arc = (r: number) => `M${at(r, -OPEN).join(',')}A${r},${r} 0 0 1 ${at(r, OPEN).join(',')}`;
  s.svg.append(
    sky(W, H, 15, 0), LOOK.cream(14, 24, 'A slice of the universe, 1986', { as: 'title' }), LOOK.pale(386, 24, 'redrawn, simplified', { anchor: 'end' }),
    svg('path', { d: `${arc(R)}L${ox},${oy}Z`, fill: '#000000', 'fill-opacity': 0.28, stroke: INKS.pale, 'stroke-width': 1 }),
    svg('path', { d: arc(R / 2), fill: 'none', stroke: INKS.pale, 'stroke-width': 0.8, 'stroke-dasharray': '4 4', opacity: 0.6 }),
  );
  const rnd = makeRng(1986);
  const dot = (x: number, y: number, r: number, fill: string) => {
    const [dx, dy] = [x - ox, oy - y];
    if (Math.hypot(dx, dy) < R - 1 && dy > 0 && Math.abs(Math.atan2(dx, dy)) < OPEN) s.svg.append(svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r, fill }));
  };
  // Bubbles: galaxies sit on their walls, leaving voids inside.
  const coma = 320 * MLY;
  const bubbles: [number, number, number][] = [[-31, 104, 30], [30, 112, 30], [-84, 92, 27], [86, 100, 27], [-56, 152, 26], [0, 162, 25], [54, 160, 24], [104, 148, 24], [-108, 142, 24], [-24, 56, 20], [26, 58, 20], [-28, 198, 18], [28, 202, 18], [150, 116, 22], [-152, 108, 22]];
  for (const [bx, by, br] of bubbles) {
    for (let i = 0; i < Math.round(br * 3); i++) {
      const a = rnd() * Math.PI * 2;
      const r = br * (0.88 + rnd() * 0.24 + 0.1 * Math.sin(3 * a + bx));
      dot(ox + bx + r * Math.cos(a), oy - by + r * Math.sin(a), 1.25, '#cdd8ff');
    }
  }
  // The Coma cluster: stretched along our line of sight by its galaxies' speeds, the stick figure's body.
  for (let i = 0; i < 80; i++) dot(ox + (rnd() - 0.5) * 9, oy - coma + (rnd() + rnd() - 1) * 34, 1.4, GOLD);
  s.svg.append(
    svg('path', { d: `M${ox + 7},${oy - coma + 8}L${ox + 74},${oy - 42}`, stroke: INKS.cream, 'stroke-width': 1.2 }), LOOK.cream(388, oy - 28, 'Coma cluster,', { anchor: 'end', color: GOLD, edge: LOOK.dusk[1] }), LOOK.cream(388, oy - 13, '320 million light years', { anchor: 'end', color: GOLD, edge: LOOK.dusk[1] }),
    svg('circle', { cx: ox, cy: oy, r: 4, fill: COL.earth, stroke: INKS.cream, 'stroke-width': 1.2 }), LOOK.cream(ox, oy + 21, 'us', { anchor: 'middle' }),
    LOOK.pale(14, oy - 45, 'outer edge:'), LOOK.pale(14, oy - 30, '700 million'), LOOK.pale(14, oy - 15, 'light years'),
  );
  return { node: s.node };
};

// ---- The Bullet Cluster (a still) -------------------------------------------------------------

// What it is for: seeing that the mass and most of the ordinary matter are in
// different places, which a changed law of gravity can't easily give.
export const bulletStill = () => {
  const H = 276;
  const s = LOOK.still(W, H, LOOK.dusk);
  const [blue, pink] = [LOOK.lit(COL.hot), '#f08bb4'];
  const rnd = makeRng(2006);
  const y = 142;
  s.svg.append(sky(W, H, 16, 18), LOOK.cream(14, 24, 'Two clusters, after they collided', { as: 'title' }));
  // The gas, stopped in the middle, the smaller cloud with a bow shock ahead of it.
  for (const k of [1, 0.78, 0.55, 0.32]) s.svg.append(svg('ellipse', { cx: 178, cy: y, rx: 46 * k, ry: 40 * k, fill: pink, opacity: 0.24 }));
  for (const k of [1, 0.7, 0.4]) s.svg.append(svg('path', { d: `M${250},${y}C${250 - 6 * k},${y - 26 * k} ${232 - 10 * k},${y - 30 * k} ${250 - 40 * k},${y - 26 * k}L${250 - 26 * k},${y}L${250 - 40 * k},${y + 26 * k}C${232 - 10 * k},${y + 30 * k} ${250 - 6 * k},${y + 26 * k} ${250},${y}Z`, fill: pink, opacity: 0.34 }));
  s.svg.append(svg('path', { d: `M250,${y - 36}Q270,${y} 250,${y + 36}`, fill: 'none', stroke: pink, 'stroke-width': 1.6, opacity: 0.9 }));
  // Galaxies and mass on the outside, having passed straight through.
  for (const [cx, n, big] of [[84, 34, 1], [320, 22, 0.86]] as const) {
    for (let k = 3; k >= 1; k--) s.svg.append(svg('ellipse', { cx, cy: y, rx: 21 * k * big, ry: 18 * k * big, fill: blue, 'fill-opacity': 0.1, stroke: blue, 'stroke-width': 1.6, opacity: 0.55 + 0.15 * (3 - k) }));
    for (let i = 0; i < n; i++) s.svg.append(svg('ellipse', { cx: cx + (rnd() + rnd() - 1) * 50, cy: y + (rnd() + rnd() - 1) * 44, rx: 1.6 + rnd() * 1.4, ry: 1.3 + rnd(), fill: '#ffe6b0' }));
  }
  s.svg.append(
    LOOK.cream(14, 60, 'mass, mapped by lensing', { color: blue }), LOOK.cream(14, 75, 'and the galaxies', { color: '#ffe6b0' }),
    LOOK.cream(386, 60, 'mass', { anchor: 'end', color: blue }), LOOK.cream(386, 75, 'and galaxies', { anchor: 'end', color: '#ffe6b0' }),
    line(128, 214, 66, 214, INKS.cream, 1.6), tip(58, 214, 180, INKS.cream), line(278, 214, 336, 214, INKS.cream, 1.6), tip(344, 214, 0, INKS.cream),
    LOOK.cream(203, 218, 'they passed through', { anchor: 'middle' }),
    LOOK.cream(200, 245, 'hot gas, seen in X-rays: it hit, slowed and stayed', { anchor: 'middle', color: pink }), LOOK.pale(200, 261, 'most of the ordinary matter is here', { anchor: 'middle' }),
  );
  return { node: s.node };
};
