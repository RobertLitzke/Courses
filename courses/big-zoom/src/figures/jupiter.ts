// Lesson 4, Four moons in the viewfinder: Jupiter's moons night by night
// from 7 January 1610, where Galileo first saw them; and weighing Jupiter by
// fitting Kepler's rule to the four moons' distances and periods.

import { svg, el } from 'didactics/dom';
import { line, note, polyline, redraw, small, type P } from 'didactics/draw';
import { COL, big, figure, frame, sig, slider } from './kit';

const W = 400;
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
  0: 'Galileo, 7 January: three small stars in a line, two to the east of Jupiter and one to the west.',
  1: 'Galileo, 8 January: all three to the west, closer together, as if Jupiter had moved east past them.',
  3: 'Galileo, 10 January: only two, both to the east. He guessed the third was hidden behind Jupiter.',
  4: 'Galileo, 11 January: two to the east, the farther one about twice as large as the nearer.',
  6: 'Galileo, 13 January: for the first time, four little stars, one to the east and three to the west.',
};

export const nightsFigure = figure(['hidden'], (_ctx, t) => {
  const H = 170;
  const f = frame(W, H, 4);
  const g = svg('g');
  f.svg.append(g);
  let n = 0;
  let named = false;
  const paint = () => {
    const pos = moonOffsets(paduaEvening(n));
    const k = 6; // drawing units per Jupiter radius
    const cx = 200;
    const cy = 78;
    const parts: SVGElement[] = [svg('rect', { width: W, height: H, fill: COL.sky })];
    parts.push(
      svg('rect', { x: 10, y: 30, width: 380, height: 96, fill: 'none', stroke: COL.frame, 'stroke-width': 1.5 }),
      small(14, 22, 'East', { fill: COL.star, bold: true }),
      small(386, 22, 'West', { anchor: 'end', fill: COL.star, bold: true }),
      svg('circle', { cx, cy, r: k, fill: COL.planet }),
    );
    let hidden = 0;
    pos.forEach((p, i) => {
      const x = cx + p.x * k;
      const behind = Math.abs(p.x) < HIDE;
      if (behind) hidden += 1;
      if (!behind) parts.push(svg('circle', { cx: x, cy, r: 1.8, fill: COL.star }));
      if (named) parts.push(small(behind ? cx : x, cy + (i % 2 ? 22 : -14), behind ? `${MOONS[i].short} (${p.front ? 'in front' : 'behind'})` : MOONS[i].short, { anchor: 'middle', fill: COL.star }));
    });
    const day = Math.floor(n);
    const hour = Math.round((n - day) * 24);
    parts.push(
      note(200, 146, `${7 + day} January 1610, ${hour ? `${hour} hours after ` : ''}evening in Padua`, { anchor: 'middle', fill: COL.star, bold: true }),
      small(200, 162, 'The middle fifth of a 2000 mm frame', { anchor: 'middle', fill: COL.star, attrs: { opacity: '0.7' } }),
    );
    redraw(g, ...parts);
    const record = hour === 0 ? GALILEO[day] : undefined;
    const shown = pos.filter((p) => Math.abs(p.x) >= HIDE).map((p) => p.x).sort((a, b) => a - b);
    const pair = shown.some((x, i) => i > 0 && x - shown[i - 1] < 1.5);
    const seen = 4 - hidden;
    f.readout.textContent = `${record ? `${record} ` : ''}${hidden ? `${hidden > 1 ? `${hidden} moons are` : 'One moon is'} in front of, behind or right against Jupiter's disc tonight, so ${seen} show.` : 'All four moons are clear of the disc tonight.'}${pair ? ' Two of them sit so close together that Galileo’s telescope showed them as one.' : ''}`;
    if (hidden && t.goal === 'hidden') t.done();
  };
  const sl = slider('Days after 7 January 1610', 0, 16, 0.25, n, (v) => `${sig(v, 3)} d`, (v) => { n = v; paint(); }, 'planet');
  const b = el('button.chip', { type: 'button' }, 'Name the moons') as HTMLButtonElement;
  b.addEventListener('click', () => { named = !named; b.classList.toggle('on', named); paint(); });
  f.controls.append(sl.node, b);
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

export const weighFigure = figure(['weighed'], (_ctx, t) => {
  const H = 240;
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let logM = 2;
  const paint = () => {
    const mass = 10 ** logM;
    // Log scales: distance 300,000 to 3,000,000 km across, period 0.5 to 50 days up.
    const gx = (km: number) => 50 + (Math.log10(km / 3e5) / 1) * 330;
    const gy = (d: number) => 210 - ((Math.log10(d) + Math.log10(2)) / 2) * 180;
    const parts: SVGElement[] = [svg('rect', { width: W, height: H, fill: COL.paper })];
    parts.push(line(50, 210, 380, 210, COL.ink, 1), line(50, 210, 50, 30, COL.ink, 1));
    for (const km of [3e5, 1e6, 3e6]) parts.push(small(gx(km), 224, `${big(km / 1000)},000 km`, { anchor: 'middle', soft: true }));
    for (const d of [0.5, 1, 5, 10, 50]) parts.push(small(46, gy(d) + 3, `${d} d`, { anchor: 'end', soft: true }), line(50, gy(d), 380, gy(d), COL.grid, 1));
    parts.push(small(215, 238, 'Distance from Jupiter (each step ten times farther)', { anchor: 'middle', soft: true }), small(54, 24, 'Time to go round', { bold: true }));
    const pts: P[] = [];
    for (let km = 3e5; km <= 3e6; km *= 1.05) pts.push([gx(km), gy(period(km, mass))]);
    parts.push(polyline(pts.filter((p) => p[1] > 25 && p[1] < 215), COL.model, 2));
    for (const m of MOONS) {
      parts.push(svg('circle', { cx: gx(m.km), cy: gy(m.days), r: 4, fill: COL.seen }), small(gx(m.km) + 7, gy(m.days) + 12, m.name, { bold: true }));
    }
    parts.push(small(376, 40, `Kepler's rule for ${big(mass)} Earth masses`, { anchor: 'end', fill: COL.model, bold: true }));
    redraw(g, ...parts);
    const misses = MOONS.map((m) => period(m.km, mass) / m.days - 1);
    const worst = Math.max(...misses.map(Math.abs));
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
