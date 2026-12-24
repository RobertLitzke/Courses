// Lesson 1, Two shadows: Eratosthenes measures the Earth from a shadow; a
// flat Earth under a near Sun fits two shadows but not three; Aristarchus's
// half Moon, where a small error in an angle is a large error in a distance.

import { svg } from 'didactics/dom';
import { line, redraw, type P } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { pathOf } from '../../../../models/diagram-art/src/lines';
import { tip, wedge } from './atlas';
import { big, COL, figure, guessFirst, sig, slider } from './kit';
import { BRASS, edge, INKS, LOOK, orb, sunHalo } from './look';

const W = 400;
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** Syene to Alexandria along the ground, km (about 5,000 stadia). */
export const APART = 800;
/** The angle of the shadow at Alexandria at noon on midsummer's day, degrees (a fiftieth of a circle). */
export const ALEX_ANGLE = 7.2;
/** Shadow angle at a city `km` north of Syene on a round Earth `around` km round. */
export const roundAngle = (km: number, around: number) => (360 * km) / around;

// ---- Measuring the Earth --------------------------------------------------------------

// What it is for: working out that one shadow angle fixes the size of the Earth,
// because the angle at the stick is the angle between the cities at the center.
export const shadowFigure = figure(['matched'], (_ctx, t) => {
  const H = 306;
  const f = LOOK.frame(W, H, 6);
  const g = svg('g');
  /** The whole Earth, small, with the cities' share of it. */
  const [ex, ey, er] = [112, 238, 50];
  f.svg.append(
    svg('path', { d: Array.from({ length: 14 }, (_, i) => `M${24 + i * 27},34V${H}`).join(''), stroke: COL.light, 'stroke-width': 1, opacity: 0.55 }),
    ...Array.from({ length: 14 }, (_, i) => tip(24 + i * 27, 46, 90, COL.light, 4.5)),
    LOOK.ink(14, 22, 'Sunlight at noon, in parallel rays', { as: 'title' }), g,
  );
  let around = 20000;
  const paint = () => {
    const a = roundAngle(APART, around);
    const th = rad(a);
    // Syene at the top of the circle; the arc to Alexandria is drawn about 250 units long.
    const R = 125 / Math.sin(th / 2);
    const sy: P = [78, 110];
    const c: P = [sy[0], sy[1] + R];
    const at = (u: number): P => [c[0] + R * Math.sin(u), c[1] - R * Math.cos(u)];
    const al = at(th);
    const arc: P[] = [];
    for (let k = -14; k <= 56; k++) arc.push(at((k / 40) * th));
    const stick = 56;
    const top: P = [al[0] + stick * Math.sin(th), al[1] - stick * Math.cos(th)];
    // The shadow: where the Sun's (vertical) ray past the stick's top meets the ground, along the tangent.
    const long = stick * Math.tan(th);
    const end: P = [al[0] + long * Math.cos(th), al[1] + long * Math.sin(th)];
    redraw(g,
      svg('path', { d: `${pathOf(arc)}L420,${H}L-20,${H}Z`, fill: '#c3d6e6' }),
      svg('path', { d: pathOf(arc), fill: 'none', stroke: COL.earth, 'stroke-width': 3 }),
      line(sy[0], sy[1], sy[0], sy[1] - stick, INKS.ink, 4),
      LOOK.ink(sy[0], sy[1] + 22, 'Syene', { anchor: 'middle' }), LOOK.soft(sy[0], sy[1] + 37, 'no shadow', { anchor: 'middle' }),
      line(al[0], al[1], end[0], end[1], INKS.ink, 6, { opacity: 0.6 }),
      wedge(top[0], top[1], 42, 180, 180 + a, COL.light, 0.75),
      line(al[0], al[1], top[0], top[1], INKS.ink, 4),
      line(top[0], top[1], end[0], end[1], BRASS, 1.8),
      LOOK.ink(Math.min(al[0], 340), al[1] + 24, 'Alexandria', { anchor: 'middle' }),
      LOOK.ink(Math.min(al[0], 340), al[1] + 40, `shadow at ${sig(a, 2)}°`, { anchor: 'middle', color: BRASS }),
      LOOK.soft(Math.min(al[0], 340), al[1] + 55, `measured: ${ALEX_ANGLE}°`, { anchor: 'middle' }),
      LOOK.ink((sy[0] + al[0]) / 2, sy[1] - 16, `${big(APART)} km apart`, { anchor: 'middle', edge: LOOK.paper[0] }),
      // The same angle at the center of the whole Earth.
      svg('circle', { cx: ex, cy: ey, r: er, fill: '#e4edf5', stroke: COL.earth, 'stroke-width': 1.8 }),
      wedge(ex, ey, er, 0, a, COL.light, 0.75),
      svg('circle', { cx: ex, cy: ey, r: 2.6, fill: INKS.ink }),
      LOOK.ink(ex + er + 14, ey - 8, `${sig(a, 2)}° at the center, too:`),
      LOOK.ink(ex + er + 14, ey + 8, `1/${sig(360 / a, 2)} of the way round`),
      LOOK.soft(ex + er + 14, ey + 24, `${big(around)} km in all`),
    );
    const close = Math.abs(a - ALEX_ANGLE) < 0.2;
    f.readout.textContent = close
      ? `An Earth ${big(around)} km round puts Alexandria ${sig(a, 2)}° around the curve from Syene, a fiftieth of a circle, and the stick's shadow leans ${sig(a, 2)}°, as measured. Eratosthenes's answer, 250,000 stadia, is within a few percent of this if a stadion was about 160 m.`
      : `On an Earth ${big(around)} km round, ${big(APART)} km of ground is ${sig(a, 2)}° of the circle, so the Sun's parallel rays meet the Alexandria stick ${sig(a, 2)}° off its length. The measured shadow was ${ALEX_ANGLE}°: ${a > ALEX_ANGLE ? 'make the Earth bigger' : 'make the Earth smaller'}.`;
    if (close && t.goal === 'matched') t.done();
  };
  const s = slider('Distance around the Earth', 10000, 100000, 500, around, (v) => `${big(v)} km`, (v) => { around = v; paint(); }, 'earth');
  f.controls.append(s.node);
  paint();
  return f.node;
});

// ---- A flat Earth and a near Sun --------------------------------------------------------

/** Places roughly north of Syene along the Nile and beyond, km (from their latitudes). */
const PLACES: { name: string; km: number }[] = [
  { name: 'Alexandria', km: 800 },
  { name: 'Rhodes', km: 1340 },
  { name: 'Athens', km: 1550 },
  { name: 'Massalia (Marseille)', km: 2100 },
  { name: 'Britain', km: 3050 },
  { name: 'Thule (Iceland)', km: 4600 },
];
/** The noon shadow angle on a flat Earth with the Sun `h` km above Syene. */
export const flatAngle = (km: number, h: number) => deg(Math.atan(km / h));
/** The angle measured at a place: the real Earth is round, about 40,000 km. */
export const measured = (km: number) => roundAngle(km, 40000);

// What it is for: working out that two shadows can't tell a round Earth from a
// flat one with a near Sun, and that a third, farther north, can.
export const flatFigure = figure(['ruled-out'], (_ctx, t) => {
  const H = 292;
  const f = LOOK.frame(W, H, 5);
  const g = svg('g');
  const gy = 246;
  /** The scene: 1 unit is 40 km both ways, so the slants are true. */
  const gx = (km: number) => 28 + km / 40;
  const c = axes(LOOK, { x: 222, y: 58, w: 154, h: 188, across: { from: 0, to: 5000, marks: [0, 2500, [5000, '5,000']], name: 'km north of Syene' }, up: { from: 0, to: 45, marks: [0, [15, '15°'], [30, '30°'], [45, '45°']] } });
  f.svg.append(
    svg('clipPath', { id: 'flat-scene' }, svg('rect', { x: 0, y: 34, width: 182, height: gy - 34 })),
    svg('clipPath', { id: 'flat-chart' }, svg('rect', { x: 222, y: 54, width: 154, height: 192 })),
    LOOK.ink(14, 24, 'Flat Earth, near Sun', { as: 'title' }), LOOK.ink(206, 24, 'Noon shadow angle', { as: 'title' }),
    line(206, 38, 226, 38, INKS.ink, 2.4), LOOK.soft(231, 42, 'measured'), line(296, 38, 316, 38, LOOK.deep(COL.model), 2.4, { 'stroke-dasharray': '5 3' }), LOOK.soft(321, 42, 'flat Earth'),
    svg('rect', { x: 14, y: gy, width: 168, height: 5, fill: COL.earth }),
    LOOK.soft(gx(0), gy + 20, 'Syene', { anchor: 'middle' }),
    ...c.ground, g,
  );
  let h = 2000;
  let third = 800;
  let fitted = false;
  const paint = () => {
    const rose = LOOK.deep(COL.model);
    const sunY = gy - h / 40;
    const seen = sunY > 46;
    const stick = (km: number, color: string) => [
      line(gx(0), sunY, gx(km) + (km / h) * 14, gy, COL.light, 1.8, { 'clip-path': 'url(#flat-scene)' }),
      line(gx(km), gy, gx(km), gy - 14, color, 4),
    ];
    const kms = Array.from({ length: 101 }, (_, i) => i * 50);
    redraw(g,
      ...stick(0, INKS.ink), ...stick(APART, INKS.ink), ...stick(third, rose),
      ...(seen
        ? [sunHalo(gx(0), sunY, 8), svg('circle', { cx: gx(0), cy: sunY, r: 8, fill: COL.sun, stroke: INKS.ink, 'stroke-width': 0.8 }), LOOK.ink(gx(0) + 20, sunY - 4, `Sun, ${big(h)} km up`, { edge: LOOK.paper[0] })]
        : [tip(gx(0), 38, -90, COL.sun, 9), LOOK.ink(gx(0) + 14, 50, `Sun, ${big(h)} km up`, { edge: LOOK.paper[0] }), LOOK.soft(gx(0) + 14, 65, 'off the top', { edge: LOOK.paper[0] })]),
      // Until it is moved, the third stick stands at Alexandria, which the question is about.
      third <= APART + 100 ? LOOK.soft(gx(APART) + 14, gy + 20, 'Alexandria') : LOOK.soft(third > 1500 ? gx(third) : gx(third) + 14, gy + 20, 'third stick', { anchor: third > 1500 ? 'middle' : 'start', color: rose }),
      svg('g', { 'clip-path': 'url(#flat-chart)' }, c.curve(kms.map((km) => [km, measured(km)]), INKS.ink), c.curve(kms.map((km) => [km, flatAngle(km, h)]), rose, 2.4, '6 4')),
      line(c.X(third), c.Y(measured(third)), c.X(third), c.Y(Math.min(45, flatAngle(third, h))), rose, 1.8),
      c.dot(APART, ALEX_ANGLE, INKS.ink), c.dot(third, measured(third), INKS.ink),
      ...(flatAngle(third, h) <= 45 ? [svg('circle', { cx: c.X(third), cy: c.Y(flatAngle(third, h)), r: 5, fill: '#ffffff', stroke: rose, 'stroke-width': 2 })] : []),
      LOOK.soft(c.X(APART) + 8, c.Y(ALEX_ANGLE) + 15, 'Alexandria', { edge: LOOK.paper[0] }),
    );
    const alex = flatAngle(APART, h);
    fitted = Math.abs(alex - ALEX_ANGLE) < 0.3;
    const place = PLACES.reduce((b, p) => (Math.abs(p.km - third) < Math.abs(b.km - third) ? p : b));
    const where = Math.abs(place.km - third) < 150 ? place.name : `a place ${big(third)} km north`;
    const miss = measured(third) - flatAngle(third, h);
    f.readout.textContent = !fitted
      ? `With the Sun ${big(h)} km up, the flat Earth gives Alexandria a ${sig(alex, 2)}° shadow; the measured one is ${ALEX_ANGLE}°. ${alex > ALEX_ANGLE ? 'Raise' : 'Lower'} the Sun until they agree.`
      : third <= APART + 100
        ? `A Sun about ${big(h)} km up gives the same two shadows as a round Earth. Two measurements can't tell the shapes apart. Now move the third stick north.`
        : Math.abs(miss) < 1
          ? `At ${where} the two pictures still nearly agree (${sig(measured(third), 2)}° measured, ${sig(flatAngle(third, h), 2)}° flat). Go farther.`
          : `At ${where} the noon shadow is measured at ${sig(measured(third), 2)}°, but the flat Earth gives ${sig(flatAngle(third, h), 2)}°. No height of the Sun fits every place; a round Earth with a distant Sun does.`;
    if (fitted && Math.abs(miss) >= 3 && t.goal === 'ruled-out') t.done();
  };
  const sh = slider('Height of the Sun', 1000, 15000, 50, h, (v) => `${big(v)} km`, (v) => { h = v; paint(); }, 'sun');
  const s3 = slider('Third stick, north of Syene', 0, 5000, 50, third, (v) => `${big(v)} km`, (v) => { third = v; paint(); }, 'model');
  f.controls.append(sh.node, s3.node);
  paint();
  guessFirst(t, f, {
    ask: 'Suppose the Earth were flat and the Sun near, straight above Syene at noon. Could it cast no shadow at Syene and a 7.2° shadow at Alexandria? Guess first.',
    options: ['Yes, at the right height', 'No, never'],
    answer: 0,
    sliders: [sh, s3],
    after: (guess) => {
      paint();
      f.readout.textContent = `${guess === 0 ? 'Right: it can. ' : 'It can, in fact. '}${f.readout.textContent}`;
    },
  });
  return f.node;
});

// ---- Aristarchus and the half Moon --------------------------------------------------------

/** How many times farther the Sun is than the Moon, if the angle between them at half Moon is `a` degrees. */
export const sunFarther = (a: number) => 1 / Math.cos(rad(a));

// What it is for: working out why this angle is so hard to use: near 90° the
// two lines of sight are almost parallel, and a hair's difference sends the
// Sun twenty times farther.
export const halfMoonFigure = figure(['true-angle'], (_ctx, t) => {
  const H = 274;
  const f = LOOK.frame(W, H, 6);
  const g = svg('g');
  const [x, my, ey] = [48, 72, 130];
  /** The scale: Moon distances along the foot. */
  const at = (n: number) => 14 + (n / 600) * 372;
  f.svg.append(
    LOOK.ink(14, 24, 'At half Moon, the angles as they are', { as: 'title' }),
    line(x, my, x, ey, INKS.ink, 1.8),
    svg('path', { d: `M${x},${my + 14}h14v-14`, fill: 'none', stroke: INKS.soft, 'stroke-width': 1.2 }),
    LOOK.ink(14, 178, 'So the Sun is this far off'),
    edge(14, 386, 208, 31), ...[0, 100, 200, 300, 400, 500, 600].map((n) => LOOK.soft(at(n), 231, String(n), { anchor: n === 0 ? 'start' : n === 600 ? 'end' : 'middle' })),
    LOOK.soft(386, 248, 'times as far as the Moon', { anchor: 'end' }),
    line(at(19), 204, at(19), 216, LOOK.deep(COL.planet), 2.4), LOOK.soft(at(19) - 4, 248, 'Aristarchus: 19', { color: LOOK.deep(COL.planet) }), svg('path', { d: `M${at(19)},217V237`, stroke: LOOK.deep(COL.planet), 'stroke-width': 1 }),
    g, LOOK.soft(14, 266, 'The Earth, the Moon and the Sun are drawn too large.'),
  );
  let a = 87;
  const paint = () => {
    const n = sunFarther(a);
    // True angles: where the Earth's line of sight meets the Moon's, if that is on the page.
    const sx = x + (ey - my) * Math.tan(rad(a));
    const near = sx < 372;
    const right = near ? sx : 392;
    const ry = ey - (right - x) / Math.tan(rad(a));
    const m = at(Math.min(600, n));
    redraw(g,
      wedge(x, ey, 34, 0, a, COL.light, 0.4),
      line(x, my, right, my, BRASS, 1.8),
      line(x, ey, right, ry, BRASS, 1.8, { 'stroke-dasharray': '7 4' }),
      ...(near ? [sunHalo(sx, my, 10), svg('circle', { cx: sx, cy: my, r: 10, fill: COL.sun, stroke: INKS.ink, 'stroke-width': 0.8 }), LOOK.ink(sx, my - 18, 'Sun', { anchor: 'middle' })]
        : [tip(396, my, 0, BRASS), tip(396, ry, -(90 - a), BRASS), LOOK.ink(388, my - 10, 'to the Sun, off the page', { anchor: 'end' })]),
      orb(x, my, 9, '#d9d6cd', 90), LOOK.ink(x + 16, my - 10, 'half Moon'),
      orb(x, ey, 10, COL.earth, 60), LOOK.ink(x, ey + 26, 'Earth', { anchor: 'middle' }),
      LOOK.ink(x + 50, ey + 24, `${a.toFixed(2)}°`, { as: 'title', edge: LOOK.paper[0] }),
      svg('rect', { x: 14, y: 199, width: m - 14, height: 6, fill: COL.sun }),
      tip(m, 199, 90, INKS.ink, 7),
      LOOK.ink(386, 178, `${n < 100 ? sig(n, 2) : big(n)} times`, { as: 'title', anchor: 'end', color: BRASS }),
    );
    f.readout.textContent = `If the angle at Earth between the half Moon and the Sun is ${a.toFixed(2)}°, the Sun is ${n < 100 ? sig(n, 2) : big(n)} times as far away as the Moon, and since the two look the same size in the sky, ${n < 100 ? sig(n, 2) : big(n)} times as wide.${a >= 89.8 ? ' This is the true angle.' : a <= 87.05 && a >= 86.95 ? ' This is what Aristarchus measured.' : ''}`;
    if (a >= 89.8 && t.goal === 'true-angle') t.done();
  };
  const s = slider('Angle between the half Moon and the Sun', 80, 89.9, 0.05, a, (v) => `${v.toFixed(2)}°`, (v) => { a = v; paint(); }, 'sun');
  f.controls.append(s.node);
  paint();
  guessFirst(t, f, {
    ask: 'Aristarchus measured 87°, which puts the Sun 19 times as far as the Moon. The true angle is 89.85°, less than three degrees more. With the true angle, how far is the Sun? Guess first.',
    options: ['A little farther, about 20 Moon distances', 'Twice as far, about 40', 'About twenty times farther, near 400'],
    answer: 2, reveal: 'done',
    sliders: [s],
    after: () => {
      paint();
      f.readout.textContent = `${f.readout.textContent} Push the angle toward 90°.`;
    },
  });
  return f.node;
});
