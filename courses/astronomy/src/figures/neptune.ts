// Lesson 4, A planet found with a pen: Uranus pulled ahead and then back by
// an unseen planet, and the reader places that planet as Le Verrier did; and
// Mercury's turning orbit, with the Vulcan that was never there.

import { svg } from 'didactics/dom';
import { line, redraw, type P } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { pathOf } from '../../../../models/diagram-art/src/lines';
import { sky, tip } from './atlas';
import { COL, dial, figure, guessFirst, sig, slider } from './kit';
import { GOLD, INKS, LOOK, orb, sunHalo } from './look';

const W = 400;
const TAU = Math.PI * 2;
const rad = (d: number) => (d * Math.PI) / 180;
/** The Sun's pull in AU³/yr², and an Earth mass in Suns. */
const GM = 4 * Math.PI * Math.PI;
const EARTH = 3.003e-6;

const AU_U = 19.19;
const AU_N = 30.07;
const P_U = AU_U ** 1.5;
const P_N = AU_N ** 1.5;
/** Uranus overtook the unseen planet here: the year and the direction (degrees). */
const MEET = 1822;
const MEET_AT = 272;
/** Where Neptune stood when Galle found it in September 1846. */
export const FOUND_YEAR = 1846.7;
export const NEPTUNE_AT = MEET_AT + (360 * (FOUND_YEAR - MEET)) / P_N;
export const NEPTUNE_MASS = 17.1;
const START = 1781;
const END = 1846;

const uranusAt = (yr: number) => rad(MEET_AT) + (TAU * (yr - MEET)) / P_U;

/** How far Uranus runs ahead (+) of the best orbit without the unseen planet, arcseconds, each year from 1781, pulled by a planet of `mass` Earths that stood at `at1846` degrees in 1846. */
export function residuals(mass: number, at1846: number): number[] {
  const m = mass * EARTH * GM;
  const lam0 = uranusAt(START);
  let x = AU_U * Math.cos(lam0);
  let y = AU_U * Math.sin(lam0);
  const v = Math.sqrt(GM / AU_U);
  let vx = -v * Math.sin(lam0);
  let vy = v * Math.cos(lam0);
  const hidden = (yr: number): P => {
    const a = rad(at1846) + (TAU * (yr - FOUND_YEAR)) / P_N;
    return [AU_N * Math.cos(a), AU_N * Math.sin(a)];
  };
  const acc = (yr: number, px: number, py: number): P => {
    const r3 = Math.hypot(px, py) ** 3;
    const [nx, ny] = hidden(yr);
    const dx = nx - px;
    const dy = ny - py;
    const d3 = Math.hypot(dx, dy) ** 3;
    const n3 = AU_N ** 3;
    // The Sun's pull, the planet's pull, and the planet's pull on the Sun (which moves the frame).
    return [-GM * px / r3 + m * (dx / d3 - nx / n3), -GM * py / r3 + m * (dy / d3 - ny / n3)];
  };
  const out: number[] = [0];
  const dt = 0.05;
  let yr = START;
  const steps = Math.round(1 / dt);
  for (let year = START + 1; year <= END; year++) {
    for (let k = 0; k < steps; k++) {
      const [ax, ay] = acc(yr, x, y);
      vx += (ax * dt) / 2;
      vy += (ay * dt) / 2;
      x += vx * dt;
      y += vy * dt;
      yr += dt;
      const [bx, by] = acc(yr, x, y);
      vx += (bx * dt) / 2;
      vy += (by * dt) / 2;
    }
    let d = Math.atan2(y, x) - uranusAt(year);
    d = ((d + Math.PI) % TAU + TAU) % TAU - Math.PI;
    out.push((d * 180 * 3600) / Math.PI);
  }
  return detrend(out);
}

/** Bouvard's tables of 1821 fitted the observations up to then (years after 1781). */
const FITTED = 40;

/**
 * Bouvard's 1821 tables fitted Uranus's orbit to the observations up to then,
 * which soaks up a steady drift and a once-per-orbit swing. Do the same: the
 * least-squares fit of a + b·t + c·sin λ + d·cos λ to 1781 to 1821, taken
 * from every year. After 1821 the tables run on unaided, and the misfit grows.
 */
function detrend(r: number[]): number[] {
  const rows = r.map((_, i) => {
    const l = uranusAt(START + i);
    return [1, i / 65, Math.sin(l), Math.cos(l)];
  });
  const n = 4;
  const fit = rows.slice(0, FITTED + 1);
  const m = Array.from({ length: n }, (_, a) => [...Array.from({ length: n }, (_, b) => fit.reduce((s, x) => s + x[a] * x[b], 0)), fit.reduce((s, x, i) => s + x[a] * r[i], 0)]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let k = col + 1; k < n; k++) if (Math.abs(m[k][col]) > Math.abs(m[piv][col])) piv = k;
    [m[col], m[piv]] = [m[piv], m[col]];
    for (let k = 0; k < n; k++) {
      if (k === col) continue;
      const q = m[k][col] / m[col][col];
      for (let j = col; j <= n; j++) m[k][j] -= q * m[col][j];
    }
  }
  const c = m.map((row, k) => row[n] / row[k]);
  return r.map((v, i) => v - rows[i].reduce((s, x, k) => s + x * c[k], 0));
}

export const SEEN = residuals(NEPTUNE_MASS, NEPTUNE_AT);
const AMP = Math.max(...SEEN.map(Math.abs));

/** How far two curves are apart, as a share of the observed swing. */
export const misfit = (model: number[]) => Math.sqrt(model.reduce((s, v, i) => s + (v - SEEN[i]) ** 2, 0) / model.length) / AMP;

// What it is for: working out where an unseen planet must be, and how heavy, from
// when its pull turned Uranus's drift round and how big the drift grew.
export const uranusFigure = figure(['found'], (_ctx, t) => {
  const H = 258;
  const f = LOOK.frame(W, H, 6);
  const g = svg('g');
  const rose = LOOK.deep(COL.model);
  // The orbits, from above, in 1846.
  const [cx, cy, k] = [98, 128, 2.08];
  const pos = (au: number, a: number): P => [cx + au * k * Math.cos(rad(a)), cy - au * k * Math.sin(rad(a))];
  const u = pos(AU_U, (uranusAt(FOUND_YEAR) * 180) / Math.PI);
  const top = Math.ceil((AMP * 1.5) / 10) * 10;
  const c = axes(LOOK, { x: 236, y: 62, w: 148, h: 142, across: { from: START, to: END, marks: [[1781, '1781'], [1821, '1821'], [1846, '1846']] }, up: { from: -top, to: top, marks: [[-top, `−${top}″`], [0, '0'], [top, `+${top}″`]] } });
  f.svg.append(
    LOOK.ink(14, 24, '1846, from above', { as: 'title' }), LOOK.ink(206, 24, 'Uranus’s drift', { as: 'title' }), LOOK.soft(206, 41, '+ ahead of the tables, − behind'),
    ...[AU_U, AU_N].map((r) => svg('circle', { cx, cy, r: r * k, fill: 'none', stroke: COL.orbit, 'stroke-width': 1.2, ...(r === AU_N ? { 'stroke-dasharray': '4 4' } : {}) })),
    ...[0, 90, 180, 270].map((a) => { const [x, y] = pos(AU_N + 7.4, a); return LOOK.soft(x, y + 4, `${a}°`, { anchor: 'middle' }); }),
    tip(cx - 3, cy + AU_U * k, 0, COL.orbit), sunHalo(cx, cy, 6), svg('circle', { cx, cy, r: 6, fill: COL.sun, stroke: INKS.ink, 'stroke-width': 0.8 }),
    ...c.ground, svg('path', { d: `M236,${c.Y(0)}h148M${c.X(1821)},62v142`, stroke: INKS.ink, 'stroke-width': 0.9, opacity: 0.6 }),
    LOOK.soft(c.X(1821) - 5, 199, 'tables made', { anchor: 'end' }),
    c.curve(SEEN.map((s, i) => [START + i, s]), INKS.ink, 2.6),
    line(206, 238, 224, 238, INKS.ink, 2.6), LOOK.soft(229, 242, 'observed'), line(292, 238, 310, 238, rose, 2.4, { 'stroke-dasharray': '5 3' }), LOOK.soft(315, 242, 'your planet'),
    LOOK.soft(14, 242, '3,600″ (seconds) = 1°'), g,
  );
  let mass = 17;
  let at = 200;
  let found = false;
  const paint = () => {
    const model = residuals(mass, at);
    const h = pos(AU_N, at);
    const real = pos(AU_N, NEPTUNE_AT);
    const way = Math.atan2(h[1] - u[1], h[0] - u[0]);
    const end: P = [u[0] + Math.cos(way) * 25, u[1] + Math.sin(way) * 25];
    redraw(g,
      ...(mass > 0 ? [line(u[0], u[1], end[0], end[1], rose, 2), tip(end[0], end[1], (way * 180) / Math.PI, rose, 5)] : []),
      orb(u[0], u[1], 7, COL.earth, 0),
      LOOK.ink(cx, u[1] < cy ? cy + 26 : cy - 16, 'Uranus', { anchor: 'middle', color: LOOK.deep(COL.earth), edge: LOOK.paper[0] }),
      orb(h[0], h[1], 4.5 + mass / 9, COL.model, 0),
      ...(t.restored || found ? [svg('circle', { cx: real[0], cy: real[1], r: 13, fill: 'none', stroke: LOOK.deep(COL.good), 'stroke-width': 2 })] : []),
      c.curve(model.map((s, i) => [START + i, Math.max(-top * 1.06, Math.min(top * 1.06, s))]), rose, 2.4, '5 3'),
    );
    const miss = misfit(model);
    let off = Math.abs(at - NEPTUNE_AT) % 360;
    if (off > 180) off = 360 - off;
    const fits = miss < 0.15 && off < 10;
    // Judged by where the drift ends too: most of its years are near nothing, whatever the planet.
    const near = miss < 0.4 && Math.abs(model[model.length - 1] / SEEN[SEEN.length - 1] - 1) < 0.35;
    if (fits && !found) { found = true; paint(); return; }
    f.readout.textContent = fits
      ? `That fits. A planet of about ${Math.round(mass)} Earth masses, in that direction. On 23 September 1846 Johann Galle pointed the Berlin telescope there and found Neptune within a degree of Le Verrier’s spot (circled).`
      : mass < 1
        ? 'With no unseen planet, Uranus follows its path exactly, and the observed wander is left unexplained.'
        : near
          ? `Close: the wander has the right shape. Fine-tune the direction and the mass.`
          : `By 1846 your planet leaves Uranus ${sig(Math.abs(model[model.length - 1]), 2)}″ ${model[model.length - 1] > 0 ? 'ahead of' : 'behind'} the tables; the observations put it ${sig(Math.abs(SEEN[SEEN.length - 1]), 2)}″ behind, and the timing of the drift must match too. Move the planet around its orbit, and change its mass.`;
        if (fits && t.goal === 'found') t.done();
  };
  // The dial turns the way the orbit view does: 0° on the right, angles growing anticlockwise.
  const sa = dial('Unseen planet’s direction in 1846', { value: at, start: 90, clockwise: false, labels: ['0°', '90°', '180°', '270°'], show: (v) => `${Math.round(v)}°`, onInput: (v) => { at = v; paint(); }, color: 'model' });
  const sm = slider('Its mass', 0, 40, 0.5, mass, (v) => `${sig(v, 2)} Earths`, (v) => { mass = v; paint(); }, 'model');
  f.controls.append(sa.node, sm.node);
  paint();
  guessFirst(t, f, {
    ask: 'Tables made in 1821 fitted every sighting of Uranus until then. After 1821 Uranus fell further and further behind them. Where was the unseen planet in the 1830s? Guess first.',
    options: ['Ahead of Uranus, pulling it on', 'Behind Uranus, pulling it back', 'Right beside it'],
    answer: 1,
    sliders: [sa, sm],
    after: (guess) => {
      paint();
      f.readout.textContent = `${guess === 1 ? 'Yes. ' : ''}Uranus, the faster planet, overtook it around 1822; after that it trailed behind and pulled Uranus back. Now move it round its orbit until its pull makes the drift that was seen.`;
    },
  });
  return f.node;
});

// ---- Mercury's turning orbit: a still ---------------------------------------------------------

// What it is for: seeing what "the orbit turns" means: its nearest point to the
// Sun creeps round, and a planet inside was the obvious thing to blame.
export const mercuryStill = () => {
  const H = 282;
  const s = LOOK.still(W, H, LOOK.dusk);
  const [cx, cy, e, a] = [196, 138, 0.45, 84];
  const TURN = 14;
  const at = (u: number, turn: number): P => {
    const r = (a * (1 - e * e)) / (1 + e * Math.cos(u));
    return [cx + r * Math.cos(u + turn), cy - r * Math.sin(u + turn)];
  };
  const brick = LOOK.lit(COL.planet);
  s.svg.append(sky(W, H, 12, 20), LOOK.cream(14, 24, 'Mercury’s orbit, lap after lap', { as: 'title' }));
  for (let k = 0; k < 5; k++) {
    const pts = Array.from({ length: 97 }, (_, i) => at((i / 96) * TAU, rad(k * TURN)));
    const near = at(0, rad(k * TURN));
    s.svg.append(
      svg('path', { d: pathOf(pts, true), fill: 'none', stroke: brick, 'stroke-width': k === 4 ? 2 : 1.3, opacity: 0.35 + k * 0.16 }),
      line(cx, cy, near[0], near[1], GOLD, 0.9, { 'stroke-dasharray': '3 3', opacity: 0.4 + k * 0.15 }),
      svg('circle', { cx: near[0], cy: near[1], r: 3.6, fill: GOLD, stroke: LOOK.dusk[0], 'stroke-width': 1 }),
    );
  }
  const far = at(0.5, rad(4 * TURN));
  const round = (r: number, d: number): P => [cx + r * Math.cos(rad(d)), cy - r * Math.sin(rad(d))];
  s.svg.append(
    svg('path', { d: pathOf(Array.from({ length: 31 }, (_, i) => round(60, i * 2))), fill: 'none', stroke: GOLD, 'stroke-width': 2 }), tip(...round(60, 63), -153, GOLD, 6),
    LOOK.cream(272, 118, 'its nearest point', { color: GOLD }), LOOK.cream(272, 133, 'to the Sun creeps', { color: GOLD }), LOOK.cream(272, 148, 'round', { color: GOLD }),
    svg('circle', { cx, cy, r: 24, fill: 'none', stroke: INKS.pale, 'stroke-width': 1.3, 'stroke-dasharray': '3 4' }),
    svg('circle', { cx: cx - 17, cy: cy + 17, r: 4, fill: LOOK.dusk[0], stroke: INKS.pale, 'stroke-width': 1.3, 'stroke-dasharray': '2 2' }),
    svg('path', { d: `M${cx - 13},${cy + 22}L252,214`, stroke: INKS.cream, 'stroke-width': 1.1, opacity: 0.7 }), LOOK.cream(258, 218, 'Vulcan?', { edge: LOOK.dusk[0] }),
    sunHalo(cx, cy, 8), svg('circle', { cx, cy, r: 8, fill: COL.sun }),
    orb(far[0], far[1], 7, COL.planet, 200), LOOK.cream(far[0] + 4, far[1] - 13, 'Mercury', { anchor: 'middle' }),
    LOOK.pale(14, H - 12, 'The turning and the stretch are both hugely exaggerated.'),
  );
  return { node: s.node };
};
