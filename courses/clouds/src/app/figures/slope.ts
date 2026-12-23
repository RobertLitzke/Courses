// How steep a front is: what the reader should be able to work out is why one
// front brings hours of soaking rain and another a short downpour. The same
// warm air climbs either ramp; a steeper ramp lifts it faster, so it goes up
// in towers instead of sheets and drops the same water on a narrower belt.
// An everyday figure: a cross-section with its scale on it.

import { frontLift } from '../../core/storm';
import { svg } from 'didactics/dom';
import { line, points, redraw } from 'didactics/draw';
import { COL, animate, figure, slider } from './kit';
import { INK, LOOK, TONES, bands, blend, heap, wind, type Pt } from './look';

/** The slider runs over the logarithm of the slope, gentle to steep: 1 in 200 to 1 in 25. */
const slopeAt = (v: number) => 200 * Math.pow(25 / 200, v);

export const slopeFigure = figure(['towers'], (ctx, t) => {
  const [W, H, GROUND] = [400, 268, 216];
  // One unit across is a kilometre; heights are stretched 18 times.
  const KM = 18;
  const NOSE = 316;
  const f = LOOK.frame(W, H, 3);
  const metric = ctx.save.units === 'metric';
  let slope = slopeAt(0.33);
  const surf = (x: number) => GROUND - Math.max(0, ((NOSE - x) / slope) * KM);

  const g = svg('g');
  const moving = svg('g');
  const over = svg('g');
  f.svg.append(bands(W, GROUND), g, over, moving);

  /** The way the warm air goes: in along the ground, then up the ramp, `up` units above it. */
  const path = (up: number, from: number, to: number): Pt[] => {
    const out: Pt[] = [];
    for (let x = from; x >= to; x -= 5) {
      // The turn onto the ramp is a bend, not a corner.
      const y = (surf(x - 9) + 2 * surf(x) + surf(x + 9)) / 4 - up;
      if (y < 14) break;
      out.push([x, y]);
    }
    return out;
  };

  const paint = () => {
    const lift = frontLift(slope);
    const warm = slope >= 70;
    const cold = slope <= 55;
    const belt = NOSE - 3 * slope;
    const reach = Math.max(-6, NOSE - (GROUND / KM) * slope);
    const ramp: Pt[] = [[NOSE, GROUND], [reach, surf(reach)]];
    const wedge: Pt[] = [...ramp, ...(reach > -6 ? [[-6, surf(reach)] as const] : []), [-6, GROUND]];
    const parts: SVGElement[] = [];

    if (lift.kind === 'towers') {
      // The line of storms over the nose, tallest first.
      for (const [dx, km, half] of [[-76, 4.8, 17], [-46, 6.5, 20], [-10, 8.4, 24]] as const) {
        const x = NOSE + dx;
        const base = Math.min(GROUND - KM, surf(x - 8) - 3);
        parts.push(heap(x, base, base - (GROUND - km * KM), half, 3 + dx));
        if (km > 8) {
          const y = GROUND - km * KM;
          const ice = blend([0, 0, 0, 1], [[0, '#fffdfa'], [0.4, '#dfe6f8'], [1, '#b9b4dc', 0]]);
          parts.push(ice.node, svg('path', { d: `M${x - 92},${y + 6} C${x - 54},${y - 4} ${x - 20},${y - 6} ${x + 40},${y - 1} C${x + 30},${y + 10} ${x + 24},${y + 18} ${x + 21},${y + 34} L${x - 21},${y + 34} C${x - 24},${y + 18} ${x - 46},${y + 13} ${x - 92},${y + 6} Z`, fill: ice.fill }));
        }
      }
    } else {
      // A sheet lying along the ramp, deepest near the nose: shade below, light on top.
      const deep = (x: number) => Math.max(15, (lift.kind === 'thick' ? 78 : 54) - (NOSE - x) * 0.11);
      const thick = lift.kind === 'thick';
      const edge = (k: number, wave: number, from: number, to = -8): Pt[] => {
        const out: Pt[] = [];
        for (let x = from; x >= to; x -= 4) {
          const end = Math.sqrt(Math.min(1, (NOSE + 6 - x) / 26));
          out.push([x, surf(Math.min(x, NOSE)) - 9 - deep(x) * k * end - Math.abs(Math.sin(x / 13 + k * 5)) * wave * end]);
        }
        return out;
      };
      // One light falls across the whole sheet, square to the ramp.
      const mid = NOSE - 110;
      const across = Math.hypot(slope, KM);
      const rise = deep(mid) + 9;
      const light = blend([mid, surf(mid) - 6, mid + (KM / across) * rise, surf(mid) - 6 - (slope / across) * rise],
        thick ? [[0, '#8672ad'], [0.35, '#a893c6'], [0.68, '#e3cbdb'], [0.95, TONES.lit]] : [[0, '#c0b0d9'], [0.4, '#e6d8e6'], [0.8, TONES.lit]], true);
      parts.push(light.node, svg('polygon', { points: points([...edge(1, thick ? 7 : 1.5, NOSE + 6), ...edge(0, 0, NOSE + 6).reverse()] as [number, number][]), fill: light.fill }));
      // Broad strokes along it show the layers.
      if (!thick) for (const [k, from, to] of [[0.66, NOSE - 40, 130], [0.4, NOSE - 90, 20]] as const) {
        parts.push(svg('path', { d: `M${edge(k, 0.8, from, to).map((q) => q.map((v) => v.toFixed(1)).join(',')).join('L')}`, fill: 'none', stroke: '#ffffff', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.6 }));
      }
    }
    // Cold air, in two flat tones, the lower one the colder.
    parts.push(
      svg('polygon', { points: points(wedge as [number, number][]), fill: '#a9c5e6' }),
      svg('polygon', { points: points(wedge.map(([x, y]) => [x, GROUND - (GROUND - y) * 0.45])), fill: '#8fb0da' }),
      line(NOSE, GROUND, ramp[1][0], ramp[1][1], warm ? COL.red : cold ? COL.blue : INK.ink, 2.5),
    );
    // Rain through it, closer together the harder it falls.
    const step = Math.max(4, 16 - lift.mmPerHour * 3);
    for (let x = Math.max(6, belt), i = 0; x < NOSE + 3; x += step, i++) {
      const top = Math.min(surf(Math.min(x, NOSE)), lift.kind === 'towers' ? GROUND - KM : GROUND);
      const [y0, y1] = [top + 3, GROUND - 2];
      if (y1 - y0 > 3) parts.push(line(x, y0, x - (y1 - y0) * 0.1, y1, COL.blue, 1.1 + lift.mmPerHour * 0.12, { opacity: 0.6, 'stroke-dasharray': '7 5', 'stroke-dashoffset': (i * 5) % 12 }));
    }
    // The ground, with the rain belt marked along it.
    const from = Math.max(0, belt);
    parts.push(
      svg('rect', { x: 0, y: GROUND, width: W, height: H - GROUND, fill: COL.ground }),
      svg('path', { d: `M${from},${GROUND + 7} H${NOSE}`, stroke: '#9cc0f2', 'stroke-width': 5 }),
      ...(belt > 0 ? [line(from, GROUND + 2, from, GROUND + 12, '#9cc0f2', 2)] : []),
      line(NOSE, GROUND + 2, NOSE, GROUND + 12, '#9cc0f2', 2),
    );
    redraw(g, ...parts);

    const wide = Math.round(3 * slope);
    const width = metric ? `${wide} km` : `${Math.round(wide / 1.609)} miles`;
    const speed = metric ? `${lift.cmPerS.toFixed(0)} cm` : `${(lift.cmPerS / 2.54).toFixed(0)} inches`;
    const flow = path(5, W - 6, lift.kind === 'towers' ? NOSE - 60 : 120);
    redraw(over,
      svg('path', { d: wind(flow, 6, 2.6), fill: COL.parcel, stroke: LOOK.paper[1], 'stroke-width': 1 }),
      LOOK.ink(W - 8, GROUND - 30, 'warm,', { anchor: 'end', color: COL.warmInk }),
      LOOK.ink(W - 8, GROUND - 16, 'moist air', { anchor: 'end', color: COL.warmInk }),
      LOOK.ink(12, GROUND - 7, `cold air${warm ? ', giving way' : cold ? ', pushing in' : ''}`),
      warm || cold ? svg('path', { d: wind([0, 1, 2].map((i) => [warm ? 172 - i * 13 : 138 + i * 13, GROUND - 11] as const), 4, 2.6), fill: COL.blue }) : null,
      LOOK.ink(W - 10, 24, warm ? 'Like a warm front' : cold ? 'Like a cold front' : 'Between the two', { as: 'title', anchor: 'end', color: warm ? COL.redInk : cold ? COL.blue : undefined }),
      LOOK.ink(W - 10, 41, `the air climbs ${speed} a second`, { as: 'note', anchor: 'end', color: COL.warmInk }),
      LOOK.cream(belt < 0 ? 12 : Math.min(from, NOSE - 90), GROUND + 26, belt < 0 ? `rain belt ${width} wide, off the left edge` : `rain belt ${width} wide`),
      LOOK.pale(12, GROUND + 45, `heights stretched ${KM} times`),
    );
    const kind = lift.kind === 'layers'
      ? 'Gentle lifting: the air spreads into wide, smooth layers.'
      : lift.kind === 'thick'
        ? 'Brisker lifting: a thick, dark deck, with a few lumps.'
        : 'Abrupt lifting: the air is shoved up into towers.';
    f.readout.textContent = `${kind} Rain on any one spot lasts about ${lift.rainHours < 3 ? lift.rainHours.toFixed(1) : lift.rainHours.toFixed(0)} hours at ${lift.mmPerHour.toFixed(1)} mm an hour, ${(lift.rainHours * lift.mmPerHour).toFixed(0)} mm in all.`;
    if (t.goal === 'towers' && lift.kind === 'towers') t.done();
  };

  // The scales: heights on the right, distance along the ground.
  for (const [km, name] of metric ? [[2, ''], [4, '4 km'], [6, ''], [8, '8 km']] as const : [[3.048, '10k ft'], [6.096, '20k ft']] as const) {
    const y = GROUND - km * KM;
    f.svg.append(line(W - (name ? 7 : 4), y, W, y, INK.soft, 1.2), LOOK.soft(W - 10, y + 4, name, { anchor: 'end' }));
  }
  const far = metric ? 100 : 80.45;
  f.svg.append(
    svg('path', { d: `M${W - 12 - far},${GROUND + 38} v6 h${far} v-6`, fill: 'none', stroke: INK.pale, 'stroke-width': 1.3 }),
    LOOK.pale(W - 18 - far, GROUND + 45, metric ? '100 km' : '50 miles', { anchor: 'end' }),
  );

  // Bits of the warm air, carried in at the front's speed: the steeper the ramp, the faster they climb.
  let k = 0.1;
  animate(f.node, ctx, (dt) => {
    k = (k + dt * 0.12) % 1;
    const way = path(5, W, 0);
    redraw(moving, ...[0, 0.25, 0.5, 0.75].map((o) => {
      const at = way[Math.floor(((k + o) % 1) * 80)];
      return at ? svg('circle', { cx: at[0], cy: at[1], r: 4.5, fill: COL.parcel, stroke: TONES.lit, 'stroke-width': 1.6 }) : null;
    }));
  });

  f.controls.append(slider('Steepness', 0, 1, 0.01, 0.33, (v) => `1 in ${Math.round(slopeAt(v))}`, (v) => { slope = slopeAt(v); paint(); }, 'parcel').node);
  paint();
  return f.node;
});
