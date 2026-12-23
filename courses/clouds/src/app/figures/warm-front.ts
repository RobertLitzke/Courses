// A warm front from the side: air gliding up over cold (a still), and the same
// front coming in over the reader hour by hour, with the sky overhead.

import { el, svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { shuffle } from 'didactics/rng';
import { genus } from '../../core/clouds';
import { FRONT_KMH, FRONT_SLOPE, frontHeightM, frontSky } from '../../core/sky';
import { redraw } from './draw';
import { COL, figure, height, lock, lockIn, slider, startRng, verdict, type FigureFactory } from './kit';
import { along, coldAir, eased, slopeCloud } from './layer-art';
import { INK, LOOK, TONES, bands, blend } from './look';
import { earth, flow, house, rainfall } from './storm-art';

/** Wisps of ice from `x0` to `x1`, lying along the line `y`. */
const wisps = (x0: number, x1: number, y: (x: number) => number, n = 5): SVGElement => svg('g', { fill: 'none', stroke: '#ffffff', 'stroke-linecap': 'round' },
  ...Array.from({ length: n }, (_, i) => {
    const a = x0 + ((x1 - x0) * i) / n;
    const b = a + ((x1 - x0) / n) * 1.5;
    const o = (i % 3) * 4 - 4;
    return svg('path', { d: `M${a.toFixed(1)},${(y(a) + o).toFixed(1)}Q${((a + b) / 2).toFixed(1)},${(y((a + b) / 2) + o - 5).toFixed(1)} ${b.toFixed(1)},${(y(b) + o - 2).toFixed(1)}`, 'stroke-width': 2.2 + (i % 2) * 1.6, opacity: 0.95 });
  }));

/** A front's cloud from its thin far end to the rain at its nose. */
const DECK = [[0, '#f3e9f2', 0.75], [0.35, '#ddc9de'], [0.62, TONES.shade], [0.8, '#8672ad'], [1, '#5c4a88']] as const;

// ---- Warm air gliding up over cold ------------------------------------------
// What the reader should work out: the cloud farthest ahead of the front is
// the highest and thinnest, so it is the first you see.

export const glideDiagram: FigureFactory = () => {
  const [W, H, GROUND, NOSE] = [400, 256, 214, 336];
  const d = LOOK.still(W, H);
  const surf = (x: number) => GROUND - Math.max(0, NOSE - x) * 0.4;
  const deep = (x: number) => 8 + 44 * ((x - 60) / (NOSE - 60)) ** 1.6;
  const lift = (x: number) => surf(x) - 5 - deep(x);
  const air = eased(along(396, 66, (x) => Math.min(GROUND - 13, x > 322 ? lift(322) - 15 + (x - 322) * 0.95 : lift(x) - 15), 8), 14);
  d.svg.append(
    bands(W, GROUND, ['#ffffff']),
    slopeCloud(along(108, NOSE + 4, (x) => surf(x) - 3), (x) => deep(Math.min(x, NOSE)) * Math.sqrt(Math.min(1, (NOSE + 4 - x) / 22, 0.3 + (x - 108) / 30)), DECK),
    wisps(28, 116, (x) => surf(x) - 10),
    coldAir(along(-4, NOSE, surf), GROUND),
    ...along(240, NOSE - 14, surf, 9).map(([x, y], i) => line(x, y + 3, x - (GROUND - y) * 0.08, GROUND - 1, COL.blue, 1.5, { 'stroke-dasharray': '7 5', 'stroke-dashoffset': (i * 5) % 12, 'stroke-linecap': 'round' })),
    line(-4, surf(-4), NOSE, GROUND, COL.red, 2.4),
    flow(air, COL.parcel, 7),
    earth(W, GROUND, H), house(34, GROUND, 17),
    LOOK.ink(388, 24, 'Far ahead of the front,', { as: 'title', anchor: 'end' }), LOOK.ink(388, 43, 'the high cloud comes first', { as: 'title', anchor: 'end' }),
    LOOK.ink(388, 124, 'warm,', { anchor: 'end', color: LOOK.deep(COL.parcel) }), LOOK.ink(388, 139, 'moist air', { anchor: 'end', color: LOOK.deep(COL.parcel) }),
    LOOK.ink(12, 38, 'high, thin'), LOOK.ink(108, 70, 'middle sheets', { anchor: 'start' }), LOOK.ink(208, 100, 'thick, low'),
    LOOK.ink(70, GROUND - 12, 'cold, heavy air', { color: LOOK.deep(COL.blue) }),
    LOOK.cream(NOSE, GROUND + 18, 'the front', { anchor: 'middle', color: LOOK.lit(COL.red) }), LOOK.pale(NOSE, GROUND + 33, 'on the ground', { anchor: 'middle' }),
    LOOK.cream(12, GROUND + 18, 'you'), LOOK.pale(12, GROUND + 33, 'hundreds of km ahead'),
  );
  return { node: d.node };
};

// ---- A warm front sliding in --------------------------------------------------
// What the reader should work out: the front's surface slopes up ahead of it,
// so what is overhead now is the height of that surface here, coming down.

type Genus = 'cirrus' | 'cirrostratus' | 'altostratus' | 'nimbostratus';
/** The order a warm front's clouds pass overhead, highest first. */
const ARRIVAL: readonly Genus[] = ['cirrus', 'cirrostratus', 'altostratus', 'nimbostratus'];
/** The same four as the reader is offered them. */
const OFFERED: readonly Genus[] = ['altostratus', 'cirrus', 'nimbostratus', 'cirrostratus'];
/** Each cloud's stretch of the front's surface, by its height there, m. */
const SPANS: Record<Genus, readonly [number, number]> = { nimbostratus: [0, 2500], altostratus: [2500, 5500], cirrostratus: [5500, 8000], cirrus: [8000, 11000] };

/** What someone looking straight up sees, in a round window. */
function overhead(sky: ReturnType<typeof frontSky>, cx: number, cy: number, r: number): SVGElement[] {
  const id = 'front-overhead';
  const [top, low] = sky === 'nimbostratus' ? ['#6d6489', '#4f4770'] : sky === 'altostratus' ? ['#a9a6c4', '#8f8bb0'] : sky === 'cirrostratus' ? ['#8db2dd', '#b9cfe9'] : ['#5f93cf', '#8fb8e2'];
  const b = blend([0, 0, 0, 1], [[0, top], [1, low]]);
  const sun = (s: number, opacity = 1) => svg('circle', { cx, cy, r: s, fill: '#fff6d8', opacity });
  return [
    b.node, svg('clipPath', { id }, svg('circle', { cx, cy, r })),
    svg('circle', { cx, cy, r, fill: b.fill }),
    svg('g', { 'clip-path': `url(#${id})` },
      ...(sky === 'nimbostratus' ? [rainfall(cx - r, cx + r + 6, cy - r, cy + r, { step: 9, color: '#c9dcf8' })]
        : sky === 'altostratus' ? [sun(17, 0.25), sun(11, 0.45), sun(7, 0.5)]
          : sky === 'cirrostratus' ? [svg('circle', { cx, cy, r: 27, fill: 'none', stroke: '#ffffff', 'stroke-width': 3, opacity: 0.85 }), sun(7)]
            : sky === 'cirrus' ? [sun(7), wisps(cx - r + 4, cx + r - 14, (x) => cy + 20 - (x - cx) * 0.25, 4), wisps(cx - r + 10, cx + 10, (x) => cy - 18 - (x - cx) * 0.2, 2)]
              : [sun(7)])),
    svg('circle', { cx, cy, r, fill: 'none', stroke: INK.cream, 'stroke-width': 3 }),
    svg('circle', { cx, cy, r: r + 2, fill: 'none', stroke: INK.ink, 'stroke-width': 1.1 }),
  ];
}

export const frontFigure = figure(['arrive'], (ctx, t) => {
  // A flash card offers them in an order of its own.
  const SHUFFLED = t.card ? shuffle(ARRIVAL, startRng(t)) : OFFERED;
  const [W, H, GROUND, YOU] = [400, 268, 230, 40];
  const f = LOOK.frame(W, H, 5);
  const KM = 0.34; // 1,000 km across the drawing
  const yOf = (m: number) => GROUND - (m / 12000) * 196;
  const g = svg('g');
  f.svg.append(bands(W, GROUND, ['#ffffff']), g);
  const name = (sky: Genus) => genus(sky).name.toLowerCase();

  const paint = (hours: number) => {
    const frontX = YOU + hours * FRONT_KMH * KM;
    const mAt = (x: number) => ((frontX - x) / KM) * 1000 / FRONT_SLOPE;
    const surf = (x: number) => yOf(Math.max(0, mAt(x)));
    const xAt = (m: number) => frontX - (m / 1000) * FRONT_SLOPE * KM;
    /** How deep the cloud is where the surface stands `m` up. */
    const deep = (m: number) => (m < 2500 ? 3600 - m * 0.5 : m < 5500 ? 2300 - (m - 2500) * 0.38 : Math.max(200, 1000 - (m - 5500) * 0.28)) * (196 / 12000);
    // One sheet from 8 km down to the ground, darker the lower it lies.
    const [far, nose] = [xAt(8000), frontX + 4];
    const wedge = along(-4, Math.min(W + 4, frontX), surf);
    const sky = frontSky(hours);
    const h = frontHeightM(hours);
    const parts: (SVGElement | null)[] = [
      nose > 6 ? slopeCloud(along(far, nose, (x) => surf(x) - 2, 7), (x) => deep(Math.max(0, mAt(x))) * Math.sqrt(Math.min(1, Math.max(0, (nose - x) / 16))), DECK) : null,
      ...[2500, 5500].map((m) => { const x = xAt(m); return line(x, surf(x) - 3, x, surf(x) - deep(m) - 1, '#ffffff', 1.4, { opacity: 0.8 }); }),
      xAt(8000) > 0 ? wisps(Math.max(-10, xAt(11000)), Math.min(W, xAt(8000)), (x) => surf(x) - 9, 6) : null,
      wedge.length > 1 ? coldAir(wedge, GROUND) : null,
      ...along(Math.max(2, xAt(2500)), Math.min(W, frontX - 3), surf, 9).map(([x, y], i) => (GROUND - y > 6 ? line(x, y + 3, x - (GROUND - y) * 0.08, GROUND - 1, COL.blue, 1.4, { 'stroke-dasharray': '7 5', 'stroke-dashoffset': (i * 5) % 12, opacity: 0.8 }) : null)),
      svg('path', { d: `M${wedge.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')}`, fill: 'none', stroke: COL.red, 'stroke-width': 2.4 }),
      earth(W, GROUND, H), house(YOU, GROUND, 17),
      LOOK.cream(YOU, GROUND + 18, 'you', { anchor: 'middle' }),
      LOOK.pale(12, H - 6, 'heights stretched'),
    ];
    if (frontX < W - 6) {
      const x = Math.min(W - 78, Math.max(frontX, 92));
      parts.push(svg('path', { d: `M${frontX},${GROUND + 1}l-6,9h12Z`, fill: LOOK.lit(COL.red) }), LOOK.cream(x + 10, GROUND + 18, 'the warm front', { color: LOOK.lit(COL.red), anchor: x > 250 ? 'end' : 'start' }));
    }
    if (frontX > 150) parts.push(LOOK.ink(YOU + 18, GROUND - 8, 'cold air', { color: LOOK.deep(COL.blue) }));
    parts.push(LOOK.ink(frontX < 250 ? 388 : 286, frontX < 250 ? 200 : 30, 'warm air', { anchor: 'end', color: LOOK.deep(COL.parcel) }));
    // How high the surface is over you, and what that puts in your sky.
    if (h > 1200 && h < 11500) parts.push(svg('circle', { cx: YOU, cy: yOf(h), r: 4.5, fill: COL.red, stroke: TONES.lit, 'stroke-width': 1.6 }), line(YOU, GROUND - 22, YOU, yOf(h) + 6, INK.ink, 1.1, { 'stroke-dasharray': '3 4' }));
    // The names would give the guess away.
    if (!asking) for (const k of ARRIVAL) {
      const [low, high] = SPANS[k];
      const x = xAt((low + high) / 2);
      const y = surf(x) - deep(Math.max(0, mAt(x))) - 11;
      if (x > 30 && x < (y < 118 ? 268 : 356) && y > 14) parts.push(LOOK.ink(Math.max(12 + name(k).length * 3.5, x), y, name(k), { anchor: 'middle', edge: LOOK.paper[0] }));
    }
    parts.push(...overhead(sky, 342, 58, 42), LOOK.ink(342, 119, 'straight up', { anchor: 'middle' }));
    redraw(g, ...parts);
    if (asking) {
      f.readout.textContent = order.length < ARRIVAL.length
        ? 'The front is two days off. Which cloud will you see overhead first, and which next? Tap the four in the order you expect them.'
        : `Your order: ${order.map(name).join(', ')}. Mark it, or tap a cloud to change it.`;
      return;
    }
    if (order.length && hours <= 3) {
      const right = order.filter((k, i) => k === ARRIVAL[i]).length;
      revealOrder(right);
      f.readout.textContent = `${hours} hours before the front: nimbostratus and steady rain. ` + (right === ARRIVAL.length
        ? 'Your order was right: the highest cloud came first.'
        : `You had ${right} of 4 in the right place. They came highest first: ${ARRIVAL.map(name).join(', ')}.`);
    } else f.readout.textContent = sky === 'clear'
      ? `${hours} hours out. The front is ${Math.round(hours * FRONT_KMH)} km away and its cloud is still beyond the horizon.`
      : `${hours} hours before the front. Overhead, its surface is ${height(h, ctx.save.units)} up: ${name(sky as Genus)}.` +
        (sky === 'cirrostratus' ? ' Watch for the halo: rain is likely within a day.' : sky === 'nimbostratus' ? ' Steady rain.' : '');
    if (t.goal === 'arrive' && !asking && hours <= 3) t.done();
  };
  // First the reader puts the front's clouds in the order they expect them overhead.
  const order: Genus[] = [];
  let asking = t.goal === 'arrive';
  const time = slider('Hours before it arrives', 0, 48, 1, 48, (v) => `${v} h`, paint, 'warm');
  const chips = SHUFFLED.map((g) => el('button.chip', { type: 'button', onclick: () => {
    const at = order.indexOf(g);
    if (at >= 0) order.splice(at);
    else order.push(g);
    showOrder();
  } }, genus(g).name) as HTMLButtonElement);
  // Once the front arrives: each place in the order green or red, and the verdict.
  let revealed = false;
  const revealOrder = (right: number) => {
    if (revealed || asking) return;
    revealed = true;
    const all = right === ARRIVAL.length;
    guess.replaceChildren(
      el('div.chips.fig-choices', {}, order.map((g, i) => el(`span.chip.${g === ARRIVAL[i] ? 'right' : 'wrong'}`, {}, `${i + 1} ${genus(g).name}`))),
      verdict(all, all ? 'Your order was right.' : `Your order had ${right} of 4 in the right place.`),
    );
    t.card?.verdict(all);
  };
  const markIt = lockIn('Mark the order', () => {
    asking = false;
    t.keep([...order]);
    guess.replaceChildren(el('p.fig-order', {}, order.map((g, i) => `${i + 1} ${genus(g).name}`).join(' · ')));
    lock([time], false);
    paint(time.value());
  });
  const showOrder = () => {
    chips.forEach((c, i) => {
      const k = order.indexOf(SHUFFLED[i]);
      c.classList.toggle('on', k >= 0);
      c.textContent = k >= 0 ? `${k + 1} · ${genus(SHUFFLED[i]).name}` : genus(SHUFFLED[i]).name;
    });
    markIt.disabled = order.length < ARRIVAL.length;
    paint(time.value());
  };
  const guess = el('div.fig-guess', {}, el('div.chips', {}, chips), markIt);
  if (asking) f.controls.append(guess);
  f.controls.append(time.node);
  // The slider runs forward in time from left to right.
  time.input.style.direction = 'rtl';
  lock([time], asking);
  markIt.disabled = true;
  // Coming back to it: the order as it was marked.
  if (asking && Array.isArray(t.kept)) {
    for (const g of t.kept) if (SHUFFLED.includes(g) && !order.includes(g)) order.push(g);
    if (order.length === ARRIVAL.length) {
      markIt.disabled = false;
      markIt.click();
    } else order.length = 0;
  }
  paint(time.value());
  return f.node;
}, {
  card: {
    front: 'A warm front is two days away. Put its four clouds in the order they pass overhead, then let the front come in.',
    back: 'Highest first: cirrus, cirrostratus, altostratus, then nimbostratus with steady rain, because the front’s surface slopes down toward the ground ahead of it.',
  },
});
