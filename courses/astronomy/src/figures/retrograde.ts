// Lesson 2, Planets that loop backwards: the Earth overtaking an outer planet.
//
// What it is for: working out that a planet's backward run is the Earth's own
// motion. The Earth passes on the inside, the line of sight swings back, and
// the planet's place among the stars swings with it.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { shuffle } from 'didactics/rng';
import { tip } from './atlas';
import { COL, figure, guessFirst, player, sig, slider, startRng } from './kit';
import { BRASS, GOLD, INKS, LOOK, orb, plate, sunHalo } from './look';

const W = 400;
const TAU = Math.PI * 2;
const deg = (r: number) => (r * 180) / Math.PI;

/** Days shown; the planet is opposite the Sun (Earth passing it) at the middle. */
const DAYS = 800;
const OPP = DAYS / 2;
/** The orbit's tilt, exaggerated from Mars's 1.85° so the loop opens. */
const TILT = (4 * Math.PI) / 180;

interface Seen {
  earth: P;
  planet: P;
  /** Direction from Earth to the planet, radians, east positive. */
  lon: number;
  /** Height above the Earth's orbital plane as seen, radians. */
  lat: number;
}

/** Where things are on `day` for an outer planet `a` times the Earth's distance (circular orbits, Kepler's third law). */
export function seen(day: number, a: number): Seen {
  const yr = (day - OPP) / 365.25;
  const te = TAU * yr;
  const tp = (TAU * yr) / a ** 1.5;
  const earth: P = [Math.cos(te), Math.sin(te)];
  const planet: P = [a * Math.cos(tp), a * Math.sin(tp)];
  const dx = planet[0] - earth[0];
  const dy = planet[1] - earth[1];
  const z = a * Math.sin(TILT) * Math.sin(tp + 0.6);
  return { earth, planet, lon: Math.atan2(dy, dx), lat: Math.atan2(z, Math.hypot(dx, dy)) };
}

/** A step in direction, brought back to the half turn either side of none. */
const wrap = (d: number) => (d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d);

/** The backward run around opposition: how wide (degrees) and how long (days). */
export function backward(a: number): { width: number; days: number } {
  const lons: number[] = [];
  let prev = seen(0, a).lon;
  let acc = prev;
  for (let d = 0; d <= DAYS; d++) {
    const l = seen(d, a).lon;
    acc += wrap(l - prev);
    prev = l;
    lons.push(acc);
  }
  let first = OPP;
  while (first > 0 && lons[first - 1] > lons[first]) first--;
  let last = OPP;
  while (last < DAYS && lons[last + 1] < lons[last]) last++;
  return { width: deg(lons[first] - lons[last]), days: last - first };
}

/** The strip of sky: its box, and how many degrees either side of the middle it shows. */
const SKY = { x: 14, y: 34, w: 372, h: 112, half: 45 };
/** The view from above: the Sun's place, and how far out the planet's orbit is drawn. */
const [SX, SY, OUT] = [138, 254, 92];
/** Earlier places kept on both views, every so many days. */
const [EVERY, KEPT] = [20, 5];

export const retrogradeFigure = figure(['backwards'], (ctx, t) => {
  const H = 358;
  const f = LOOK.frame(W, H, 4);
  const [under, moving] = [svg('g'), svg('g')];
  const inSky = { 'clip-path': 'url(#loop-sky)' };
  f.svg.append(
    svg('clipPath', { id: 'loop-sky' }, svg('rect', { x: SKY.x, y: SKY.y, width: SKY.w, height: SKY.h })),
    svg('clipPath', { id: 'loop-orbits' }, svg('rect', { x: SKY.x, y: SKY.y + SKY.h + 3, width: SKY.w, height: H - SKY.y - SKY.h - 3 })),
    LOOK.ink(14, 24, 'Seen from Earth, against the stars', { as: 'title' }),
    plate(SKY.x, SKY.y, SKY.w, SKY.h, 62, 40, 11),
    LOOK.pale(20, SKY.y + SKY.h - 8, '← east'), LOOK.pale(380, SKY.y + SKY.h - 8, 'west →', { anchor: 'end' }),
    LOOK.ink(386, 178, 'From above', { as: 'title', anchor: 'end' }), LOOK.soft(386, 195, 'that way to the stars ↑', { anchor: 'end' }),
    under, sunHalo(SX, SY, 7), svg('circle', { cx: SX, cy: SY, r: 7, fill: COL.sun, stroke: INKS.ink, 'stroke-width': 0.8 }), moving,
    LOOK.soft(386, 322, 'Fainter: 20, 40, 60, 80', { anchor: 'end' }), LOOK.soft(386, 337, 'and 100 days before', { anchor: 'end' }),
  );
  let a = 1.52;
  let day = 330;
  let sawBack = false;
  // What moves keeps its element; only its place changes.
  const at = (x: number, y: number) => `translate(${x.toFixed(2)},${y.toFixed(2)})`;
  const sight = svg('path', { stroke: BRASS, 'stroke-width': 1.8, 'clip-path': 'url(#loop-orbits)' });
  const [earth, planet] = [svg('g', {}, orb(0, 0, 7, COL.earth, 180)), svg('g', {}, orb(0, 0, 7, COL.planet, 180))];
  const track = svg('path', { fill: 'none', stroke: LOOK.lit(COL.planet), 'stroke-width': 2.2, 'stroke-linejoin': 'round', ...inSky });
  const spot = svg('g', {}, ...[14, 10].map((r) => svg('circle', { r, fill: GOLD, opacity: 0.18 })), svg('circle', { r: 5.5, fill: LOOK.lit(COL.planet), stroke: INKS.cream, 'stroke-width': 1.2 }));
  const [saysEarth, saysPlanet] = [LOOK.ink(0, 0, 'Earth', { edge: LOOK.paper[0] }), LOOK.ink(0, 0, 'planet', { edge: LOOK.paper[0] })];
  const beyond = LOOK.pale(200, SKY.y + SKY.h - 8, 'the planet is outside this stretch', { anchor: 'middle' });
  const older = svg('g');
  moving.append(sight, older, earth, planet, saysEarth, saysPlanet);
  f.svg.append(track, svg('g', inSky, spot), beyond);

  /** From above, turned so that the side away from the Sun when the Earth passes is up, toward the strip of sky. */
  const above = (p: P): P => [SX - (p[1] * OUT) / a, SY - (p[0] * OUT) / a];
  const inStrip = (s: Seen): P => [200 - (deg(wrap(s.lon - seen(OPP, a).lon)) / SKY.half) * (SKY.w / 2), SKY.y + SKY.h / 2 - deg(s.lat) * 6];
  const shown = (x: number) => x > SKY.x && x < SKY.x + SKY.w;
  let painted = '';
  const paint = () => {
    const now = seen(day, a);
    const [e, p] = [above(now.earth), above(now.planet)];
    const [ux, uy] = [-Math.sin(now.lon), -Math.cos(now.lon)];
    sight.setAttribute('d', `M${e[0].toFixed(2)},${e[1].toFixed(2)}l${(ux * 500).toFixed(1)},${(uy * 500).toFixed(1)}`);
    // Each is lit on the side toward the Sun.
    const lit = ([x, y]: P) => `${at(x, y)} rotate(${deg(Math.atan2(x - SX, SY - y)).toFixed(1)})`;
    earth.setAttribute('transform', lit(e));
    planet.setAttribute('transform', lit(p));
    saysEarth.setAttribute('transform', at(e[0] + 11, e[1] + 14));
    saysPlanet.setAttribute('transform', at(p[0] + (p[0] > SX + 2 ? 11 : -54), p[1] + (p[1] < 185 ? 5 : -8)));
    const s = inStrip(now);
    spot.setAttribute('transform', at(...s));
    beyond.setAttribute('opacity', shown(s[0]) ? '0' : '1');
    // The way it has come: one run for each time it crosses the strip.
    let d = '';
    let last = -1e9;
    for (let k = 0; k <= day; k += 2) {
      const [x, y] = inStrip(seen(k, a));
      const on = x > SKY.x - 30 && x < SKY.x + SKY.w + 30;
      if (on) d += `${Math.abs(x - last) < 60 ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
      last = on ? x : -1e9;
    }
    track.setAttribute('d', d || 'M0,0');
    // Orbits when the planet's distance changes; earlier places when a step of days has passed.
    const key = `${a}/${Math.floor(day / 2)}`;
    if (key !== painted) {
      painted = key;
      redraw(under, ...[OUT / a, OUT].map((r) => svg('circle', { cx: SX, cy: SY, r, fill: 'none', stroke: COL.orbit, 'stroke-width': 1 })), tip(SX - 2, SY + OUT / a, 0, COL.orbit), tip(SX - 2, SY + OUT, 0, COL.orbit));
      redraw(older, ...Array.from({ length: KEPT }, (_, i) => day - (i + 1) * EVERY).filter((k) => k >= 0).flatMap((k, i) => {
        const o = seen(k, a);
        const [oe, op] = [above(o.earth), above(o.planet)];
        const os = inStrip(o);
        const fade = 0.62 - i * 0.1;
        return [
          svg('path', { d: `M${oe.join(',')}l${-Math.sin(o.lon) * 500},${-Math.cos(o.lon) * 500}`, stroke: BRASS, 'stroke-width': 1, opacity: fade * 0.7, 'clip-path': 'url(#loop-orbits)' }),
          svg('circle', { cx: oe[0], cy: oe[1], r: 3.4, fill: COL.earth, opacity: fade }), svg('circle', { cx: op[0], cy: op[1], r: 3.4, fill: COL.planet, opacity: fade }),
          ...(shown(os[0]) ? [svg('circle', { cx: os[0], cy: os[1], r: 3.4, fill: INKS.cream, opacity: fade + 0.2 })] : []),
        ];
      }));
    }
    const step = wrap(seen(day + 1, a).lon - seen(day - 1, a).lon);
    const back = step < 0;
    if (back) sawBack = true;
    const run = backward(a);
    const name = Math.abs(a - 1.52) < 0.06 ? 'Mars' : Math.abs(a - 5.2) < 0.15 ? 'Jupiter' : `a planet ${sig(a, 2)} times the Earth’s distance from the Sun`;
    f.readout.textContent = back
      ? `Day ${Math.round(day)}: the Earth, on its smaller, faster orbit, is overtaking ${name}, so ${name.startsWith('a ') ? 'it' : name} slides backward (west) against the stars. This backward run lasts ${run.days} days and spans ${sig(run.width, 2)}°.`
      : Math.abs(step) < 0.002
        ? `Day ${Math.round(day)}: ${name.startsWith('a ') ? 'the planet' : name} seems to stand still against the stars as the Earth begins to catch up or pull away.`
        : `Day ${Math.round(day)}: ${name.startsWith('a ') ? 'the planet' : name} drifts east against the stars, its usual direction. Move on through the days when the Earth passes it.`;
    if (sawBack && t.goal === 'backwards') t.done();
  };
  const sd = slider('Day', 0, DAYS, 2, day, (v) => `${Math.round(v)}`, (v) => { day = v; paint(); }, 'light');
  const sa = slider('Planet’s distance from the Sun', 1.3, 5.2, 0.02, a, (v) => `${v.toFixed(2)} × Earth’s`, (v) => { a = v; paint(); }, 'planet');
  f.controls.append(player(sd, ctx, { seconds: 10 }).node, sd.node, sa.node);
  paint();
  if (t.card) {
    // A flash card: two planets out of the Earth's way, nearer and farther, in an order of its own.
    const rnd = startRng(t);
    const [p, q] = shuffle([1.5, 2.8, 5.2], rnd).slice(0, 2);
    const options = shuffle([`The one ${p} times the Earth’s distance`, `The one ${q} times the Earth’s distance`], rnd);
    const nearer = Math.min(p, q);
    guessFirst(t, f, {
      ask: `Two planets circle the Sun outside the Earth’s orbit, one ${p} and one ${q} times as far out as the Earth. As the Earth overtakes each, which slides backwards across a wider stretch of sky? Guess first.`,
      options: [...options, 'Both the same'],
      answer: options.findIndex((o) => o.includes(` ${nearer} times`)),
      sliders: [sd, sa],
      after: () => paint(),
    });
  } else {
    guessFirst(t, f, {
      ask: 'Jupiter is about five times as far from the Sun as the Earth, Mars about one and a half. Compared with Mars, is Jupiter’s backward run across the sky wider or narrower? Guess first.',
      options: ['Wider', 'Narrower', 'About the same'],
      answer: 1, reveal: 'done',
      sliders: [sd, sa],
      after: () => paint(),
    });
  }
  return f.node;
}, {
  card: {
    front: 'Two outer planets, at different distances from the Sun. As the Earth overtakes each, which slides backwards across the wider stretch of sky? Guess, then watch.',
    back: 'The nearer one: its backward run is the Earth’s own motion seen against the stars, and like any parallax it shrinks with distance.',
  },
});
