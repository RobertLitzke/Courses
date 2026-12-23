// Lesson 4, Four moons in the viewfinder: Jupiter's moons night by night
// from 7 January 1610, where Galileo first saw them; and weighing Jupiter by
// fitting Kepler's rule to the four moons' distances and periods.

import { svg, el } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { big, figure, sig, slider } from './kit';
import { BODY, GOLD, INK, LOOK, halo, orb } from './look';

const W = 400;
/** The model's rose, dark enough to read on the card. */
const ROSE = '#a8364a';
const r = Math.PI / 180;
const s = (x: number) => Math.sin(x * r);
const c = (x: number) => Math.cos(x * r);

/** The Julian day of a date and hour (UT) in the Gregorian calendar, which Galileo's Italy used. */
export function julianDay(y: number, m: number, d: number, hour = 0): number {
  if (m <= 2) { y -= 1; m += 12; }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5 + hour / 24;
}

export const MOONS = [
  { name: 'Io', short: 'I', radii: 5.9057, km: 421700, days: 1.769 },
  { name: 'Europa', short: 'E', radii: 9.3966, km: 671000, days: 3.551 },
  { name: 'Ganymede', short: 'G', radii: 14.9883, km: 1070400, days: 7.155 },
  { name: 'Callisto', short: 'C', radii: 26.3627, km: 1882700, days: 16.689 },
] as const;

/**
 * Where each moon is, east or west of Jupiter, in Jupiter's radii (west
 * positive), at Julian day `jd`: Meeus's lower-accuracy method (Astronomical
 * Algorithms, chapter 44), good to a few tenths of a radius, which is plenty
 * to put Galileo's nights back in order.
 */
export function moonOffsets(jd: number): { x: number; front: boolean }[] {
  const d = jd - 2451545.0;
  const V = 172.74 + 0.00111588 * d;
  const M = 357.529 + 0.9856003 * d;
  const N = 20.02 + 0.0830853 * d + 0.329 * s(V);
  const J = 66.115 + 0.9025179 * d - 0.329 * s(V);
  const A = 1.915 * s(M) + 0.02 * s(2 * M);
  const B = 5.555 * s(N) + 0.168 * s(2 * N);
  const K = J + A - B;
  const R = 1.00014 - 0.01671 * c(M) - 0.00014 * c(2 * M);
  const rr = 5.20872 - 0.25208 * c(N) - 0.00611 * c(2 * N);
  const D = Math.sqrt(rr * rr + R * R - 2 * rr * R * c(K));
  const psi = Math.asin((R / D) * s(K)) / r;
  const t = d - D / 173;
  const u = [163.8069 + 203.4058646 * t, 358.414 + 101.2916335 * t, 5.7176 + 50.234518 * t, 224.8092 + 21.48798 * t].map((x) => x + psi - B);
  return u.map((x, i) => ({ x: MOONS[i].radii * s(x), front: c(x) < 0 }));
}

/** A moon closer to Jupiter's centre than this, in Jupiter's radii, is lost in the disc or right against its edge. */
export const HIDE = 1.2;

/** Evening in Padua, about 17:10 UT, `n` days after 7 January 1610. */
export const paduaEvening = (n: number) => julianDay(1610, 1, 7, 17.2) + n;

/** What Galileo wrote down on the nights he saw them clearly, in *Sidereus Nuncius*. */
const GALILEO: Record<number, string> = {
  0: 'Galileo, January 7: three small stars in a line, two to the east of Jupiter and one to the west.',
  1: 'Galileo, January 8: all three to the west, closer together, as if Jupiter had moved east past them.',
  3: 'Galileo, January 10: only two, both to the east. He guessed the third was hidden behind Jupiter.',
  4: 'Galileo, January 11: two to the east, the farther one about twice as large as the nearer.',
  6: 'Galileo, January 13: for the first time, four little stars, one to the east and three to the west.',
};

// What the reader should work out: the stars beside Jupiter come back again and
// again to both its sides, and one goes missing now and then, so they circle
// it. The nights stack up below the view, as Galileo's sketches did.
export const nightsFigure = figure(['hidden'], (_ctx, t) => {
  const [H, cx, cy, k] = [316, 200, 74, 6]; // k: drawing units per Jupiter radius
  const [TOP, STEP, LAST] = [146, 9.4, 16];
  const f = LOOK.frame(W, H, 6, LOOK.dusk);
  const g = svg('g');
  f.svg.append(
    svg('path', { d: `M${cx - 188},${cy} H${cx + 188}`, stroke: '#7f95cf', 'stroke-width': 0.6, opacity: 0.5 }),
    halo(cx, cy, 24, '#ffd9a8', 1.1), g,
    svg('path', { d: `M28,34 H10 V52 M372,34 h18 v18 M28,114 H10 V96 M372,114 h18 V96`, fill: 'none', stroke: '#f2a23a', 'stroke-width': 2.4 }),
    LOOK.cream(12, 24, 'east'), LOOK.cream(W - 12, 24, 'west', { anchor: 'end' }));
  let n = 0;
  let most = 0;
  let named = false;
  const paint = () => {
    const pos = moonOffsets(paduaEvening(n));
    most = Math.max(most, n);
    const hidden = pos.filter((p) => Math.abs(p.x) < HIDE).length;
    const day = Math.floor(n);
    const hour = Math.round((n - day) * 24);
    const names: SVGElement[] = [];
    // Names above, below, or lower still, whichever is first clear of the names already there.
    const taken: [x: number, half: number][][] = [[], [], []];
    pos.map((p, i) => ({ p, i })).sort((a, b) => a.p.x - b.p.x).forEach(({ p, i }) => {
      const gone = Math.abs(p.x) < HIDE;
      const x = cx + (gone ? 0 : p.x * k);
      const text = gone ? `${MOONS[i].name}, ${p.front ? 'in front' : 'behind'}` : MOONS[i].name;
      const half = text.length * 3.4 + 4;
      const row = Math.max(0, taken.findIndex((r) => r.every(([q, w]) => Math.abs(q - x) > half + w + 4)));
      taken[row].push([x, half]);
      names.push(LOOK.cream(Math.max(half + 6, Math.min(W - half - 6, x)), cy + [-17, 25, 40][row], text, { anchor: 'middle', edge: '#0f1739' }));
    });
    const evenings = Array.from({ length: Math.floor(most) + 1 }, (_, d) => d);
    redraw(g,
      orb(cx, cy, k, BODY.jupiter, 90),
      ...pos.filter((p) => Math.abs(p.x) >= HIDE).flatMap((p) => [halo(cx + p.x * k, cy, 11, '#e6edff', 1.1), svg('circle', { cx: cx + p.x * k, cy, r: 2.8, fill: '#fff8e6' })]),
      ...(named ? names : []),
      LOOK.cream(cx, 24, `January ${7 + day}, 1610${hour ? `, ${hour} hours after evening` : ', evening in Padua'}`, { as: 'title', anchor: 'middle', color: GOLD }),
      LOOK.pale(cx, 133, 'the middle fifth of a 2000 mm frame', { anchor: 'middle' }),
      // The evenings so far, one under another.
      svg('rect', { x: 0, y: TOP - 6, width: W, height: H - TOP + 6, fill: '#000000', opacity: 0.2 }),
      svg('path', { d: `M${cx},${TOP} V${TOP + LAST * STEP}`, stroke: BODY.jupiter, 'stroke-width': 1.3, opacity: 0.45 }),
      ...[0, 4, 8, 12, 16].map((d) => LOOK.pale(8, TOP + d * STEP + 5, `Jan ${7 + d}`)),
      ...evenings.flatMap((d) => {
        const y = TOP + d * STEP;
        const now = d === day;
        return [
          ...(now ? [svg('rect', { x: 0, y: y - STEP / 2, width: W, height: STEP, fill: GOLD, opacity: 0.2 })] : []),
          svg('circle', { cx, cy: y, r: 3.4, fill: BODY.jupiter }),
          ...moonOffsets(paduaEvening(d)).filter((p) => Math.abs(p.x) >= HIDE).map((p) => svg('circle', { cx: cx + p.x * k, cy: y, r: 2, fill: '#fff8e6', opacity: now ? 1 : 0.8 })),
        ];
      }),
    );
    const record = hour === 0 ? GALILEO[day] : undefined;
    const shown = pos.filter((p) => Math.abs(p.x) >= HIDE).map((p) => p.x).sort((a, b) => a - b);
    const pair = shown.some((x, i) => i > 0 && x - shown[i - 1] < 1.5);
    const seen = 4 - hidden;
    f.readout.textContent = `${record ? `${record} ` : ''}${hidden ? `${hidden > 1 ? `${hidden} moons are` : 'One moon is'} in front of, behind or right against Jupiter's disk tonight, so ${seen} show${seen === 1 ? 's' : ''}.` : 'All four moons are clear of the disk tonight.'}${pair ? ' Two of them sit so close together that Galileo’s telescope showed them as one.' : ''}`;
    if (hidden && t.goal === 'hidden') t.done();
  };
  const sl = slider('Days after January 7, 1610', 0, LAST, 0.25, n, (v) => `${sig(v, 3)} d`, (v) => { n = v; paint(); }, 'planet');
  const b = el('button.chip', { type: 'button', 'aria-pressed': 'false' }, 'Name the moons') as HTMLButtonElement;
  b.addEventListener('click', () => { named = !named; b.classList.toggle('on', named); b.setAttribute('aria-pressed', String(named)); paint(); });
  f.controls.append(sl.node, el('div.chips', {}, b));
  paint();
  return f.node;
});

// ---- Weighing Jupiter ---------------------------------------------------------------------

/** The Moon's distance (km) and period (days), and the Earth's mass with the Moon's added, in Earth masses. */
const MOON_KM = 384400;
const MOON_DAYS = 27.32;
const EARTH_MOON = 1.0123;
/** The period, in days, of a moon `km` from a planet of `mass` Earth masses (Kepler's third rule, scaled from our Moon). */
export const period = (km: number, mass: number) => MOON_DAYS * (km / MOON_KM) ** 1.5 * Math.sqrt(EARTH_MOON / mass);
/** The mass, in Earth masses, that a moon `km` out with a period of `days` implies. */
export const massFrom = (km: number, days: number) => EARTH_MOON * (MOON_DAYS / days) ** 2 * (km / MOON_KM) ** 3;

// What the reader should work out: a heavier planet pulls the whole line down
// to shorter trips, and only one mass puts it through all four moons at once.
export const weighFigure = figure(['weighed'], (_ctx, t) => {
  const f = LOOK.frame(W, 306, 4);
  const g = svg('g');
  const plot = axes(LOOK, { x: 62, y: 38, w: 322, h: 212,
    across: { from: 3e5, to: 3e6, log: true, marks: [[3e5, '300,000'], [1e6, '1 million']], name: 'distance from Jupiter' },
    up: { from: 0.5, to: 50, log: true, marks: [[0.5, '½ day'], [1, '1 day'], [5, '5'], [10, '10'], [50, '50 days']], name: 'time to go round once' } });
  f.svg.append(...plot.ground, svg('path', { d: `M${plot.X(3e6)},250 v5`, stroke: INK.ink, 'stroke-width': 1.2 }), LOOK.soft(plot.X(3e6), 268, '3 million km', { anchor: 'end' }), g);
  let logM = 2;
  const paint = () => {
    const mass = 10 ** logM;
    // The rule is a straight line here: from edge to edge of the panel, wherever it crosses.
    const run: P[] = [];
    for (let km = 3e5; km <= 3e6; km *= 1.01) { const d = period(km, mass); if (d >= 0.5 && d <= 50) run.push([km, d]); }
    const misses = MOONS.map((m) => period(m.km, mass) / m.days - 1);
    const worst = Math.max(...misses.map(Math.abs));
    redraw(g,
      // How far off the line each moon is.
      ...MOONS.map((m) => svg('path', { d: `M${plot.X(m.km)},${plot.Y(m.days)} V${plot.Y(Math.max(0.5, Math.min(50, period(m.km, mass))))}`, stroke: ROSE, 'stroke-width': 1.3, 'stroke-dasharray': '3 3' })),
      ...(run.length > 1 ? [plot.curve(run, ROSE)] : []),
      ...MOONS.flatMap((m) => [plot.dot(m.km, m.days, INK.ink, 5.4), LOOK.ink(plot.X(m.km) + 9, plot.Y(m.days) + 15, m.name, { edge: '#e9eaeb' })]),
      LOOK.ink(plot.X(3e6) - 8, 224, 'Kepler’s rule for', { anchor: 'end', color: ROSE }), LOOK.ink(plot.X(3e6) - 8, 241, `${big(mass)} Earth masses`, { as: 'title', anchor: 'end', color: ROSE }),
    );
    f.readout.textContent = worst < 0.04
      ? `A planet of ${big(mass)} Earth masses gives every moon its measured period within ${Math.max(1, Math.round(worst * 100))}%. Jupiter's mass is about 318 Earths, found from four points of light.`
      : `For ${big(mass)} Earth masses Kepler's rule makes Io take ${sig(period(MOONS[0].km, mass), 2)} days to go round; it takes ${MOONS[0].days}. ${misses[0] > 0 ? 'A heavier planet pulls harder and swings its moons round faster.' : 'A lighter planet pulls less and lets its moons go round more slowly.'}`;
    if (worst < 0.04 && t.goal === 'weighed') t.done();
  };
  const sl = slider('Mass of the planet', 1, 3.3, 0.005, logM, (v) => `${big(10 ** v)} Earths`, (v) => { logM = v; paint(); }, 'model');
  f.controls.append(sl.node);
  paint();
  return f.node;
});
