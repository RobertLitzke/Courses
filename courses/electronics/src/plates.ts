// The field guide's plates (Didactics field-guide.ts): a page of a bench
// reference card for each lesson, drawn in code in the course's look
// (app/figures/look.ts), so a plate costs no image file. Two kinds:
//
// `circuit`: a small schematic, still, by name (`circuit`): "meters" (where a
//   voltmeter and an ammeter go), "series-parallel" (one loop beside two
//   paths), "divider", "fuse" (where the fuse goes, and how it is sized),
//   "relay" (a low-side NPN switch with its flyback diode) and
//   "common-emitter" (lesson 9's stage). Wires are ribbons colored by their
//   voltage as in every figure (`volt`), and the circuit-kit symbols are the
//   schematic's own. `show` on the common-emitter stage picks "gain" (the
//   formula) or "readings" (the steady voltages to predict, as ringed pads,
//   with the steps of a fault hunt under it).
//
// `chart`: a true chart on the vellum, by name (`chart`): "wave" (a signal
//   on a steady voltage, with amplitude, peak to peak and period), "rc" (a
//   capacitor charging, 63% at one τ) and "diodes" (the current curves of
//   germanium, silicon and a red LED, with the diode's symbol and legs).
//
// Colors keep the lessons' meanings (kit.ts COL): voltage from ground's blue
// to orange, resistance violet, power and heat red, current yellow.

import { svg } from 'didactics/dom';
import type { PlateDrawing } from 'didactics/field-guide';
import { sheet } from '../../../models/diagram-art/src/sheet';
import { body, groundSymbol, symbol, type ThreeTerminal, type TwoTerminal } from './app/circuit/schematic';
import { COL, type ColorKey } from './app/figures/kit';
import { deep, INK, LOOK, pad, trace, volt } from './app/figures/look';

type P = readonly [number, number];
const W = 360;
const PAL = { ink: INK, paper: '#f8fbf1' };

const ground = (h: number) => sheet(W, h, ...LOOK.paper, LOOK.grain);
const say = (x: number, y: number, text: string, o: { anchor?: 'start' | 'middle' | 'end'; color?: string; as?: 'title' | 'name' | 'note' } = {}) => LOOK.ink(x, y, text, o);
const quiet = (x: number, y: number, text: string, anchor: 'start' | 'middle' | 'end' = 'start') => LOOK.soft(x, y, text, { anchor });

/** A wire at `v` volts of `top`: a ribbon in the voltage's color. */
const wire = (pts: readonly P[], v: number, top: number) => trace(pts, volt(v, top), 3);

/** A two-terminal symbol from (x, y), `deg` turned from pointing right (90 points down). */
function part(kind: string, x: number, y: number, deg: number, extra: Record<string, unknown> = {}): SVGElement {
  const p = { id: kind, kind, ...extra } as unknown as TwoTerminal;
  return svg('g', { transform: `translate(${x} ${y}) rotate(${deg})` }, symbol(p, INK, PAL));
}

/** A transistor's body at (x, y). */
const npn = (x: number, y: number) => svg('g', { transform: `translate(${x} ${y})` }, body({ id: 'Q', kind: 'bjt', type: 'npn' } as unknown as ThreeTerminal, PAL));

/** A junction where three wires meet. */
const dot = (x: number, y: number) => svg('circle', { cx: x, cy: y, r: 3.4, fill: INK });

/** A meter: a ring with its letter. */
const meter = (x: number, y: number, letter: string) => svg('g', {},
  svg('circle', { cx: x, cy: y, r: 14, fill: PAL.paper, stroke: INK, 'stroke-width': 1.8 }),
  say(x, y + 5, letter, { anchor: 'middle', as: 'title' }));

/** A dashed lead, as a reading is drawn. */
const lead = (pts: readonly P[]) => svg('polyline', { points: pts.map((p) => p.join(',')).join(' '), fill: 'none', stroke: INK, 'stroke-width': 1.3, 'stroke-dasharray': '4 3' });

const color = (k: ColorKey) => deep(k);

// ---- Circuits ----------------------------------------------------------------

/** Lesson 1: a voltmeter across a part, an ammeter in the loop. */
function meters(): Element {
  const art = ground(250);
  const T = 9;
  const [top, bot, xb, xl] = [80, 196, 56, 296];
  art.svg.append(
    wire([[xb, 120], [xb, top], [140, top]], 9, T),
    wire([[176, top], [xl, top], [xl, 120]], 4, T),
    wire([[xl, 156], [xl, bot], [184, bot]], 0, T),
    wire([[156, bot], [xb, bot], [xb, 156]], 0, T),
    part('source', xb, 120, 90),
    part('resistor', 140, top, 0),
    part('lamp', xl, 120, 90),
    meter(170, bot, 'A'),
    lead([[134, top], [134, 40], [156, 40]]), lead([[184, 40], [206, 40], [206, top]]),
    pad(134, top, volt(9, T)), pad(206, top, volt(4, T)),
    meter(170, 40, 'V'),
    say(xb - 16, 142, '9 V', { anchor: 'end' }),
    say(226, 36, 'voltage: across'), quiet(226, 52, 'a part, in parallel'),
    say(170, 230, 'current: in the loop', { anchor: 'middle' }), quiet(170, 245, 'break the circuit to put it in', 'middle'),
    say(158, 110, 'R', { anchor: 'middle', color: color('resistance') }),
    quiet(xl + 20, 124, 'lamp'),
  );
  art.svg.setAttribute('aria-label', 'A battery, a resistor and a lamp, a voltmeter across the resistor and an ammeter in the loop');
  return art.node;
}

/** Lesson 2: one path, and two paths side by side. */
function seriesParallel(): Element {
  const art = ground(252);
  const T = 9;
  const loop = (x0: number, par: boolean) => {
    const [top, bot, xb, xr] = [46, 166, x0 + 28, x0 + 150];
    const out: SVGElement[] = [part('source', xb, 88, 90)];
    if (par) {
      const xm = x0 + 92;
      out.unshift(
        wire([[xb, 88], [xb, top], [xr, top], [xr, 88]], 9, T), wire([[xm, top], [xm, 88]], 9, T),
        wire([[xb, 124], [xb, bot], [xr, bot], [xr, 124]], 0, T), wire([[xm, bot], [xm, 124]], 0, T));
      out.push(part('resistor', xm, 88, 90), part('resistor', xr, 88, 90), dot(xm, top), dot(xm, bot));
    } else {
      out.unshift(
        wire([[xb, 88], [xb, top], [x0 + 70, top]], 9, T),
        wire([[x0 + 106, top], [xr, top], [xr, 88]], 4.5, T),
        wire([[xr, 124], [xr, bot], [xb, bot], [xb, 124]], 0, T));
      out.push(part('resistor', x0 + 70, top, 0), part('resistor', xr, 88, 90));
    }
    const cx = x0 + 90;
    out.push(
      say(cx, 198, par ? 'Parallel' : 'Series', { anchor: 'middle', as: 'title' }),
      say(cx, 218, par ? 'same voltage' : 'same current', { anchor: 'middle' }),
      quiet(cx, 234, par ? 'current splits' : 'voltage splits', 'middle'));
    return out;
  };
  art.svg.append(...loop(0, false), ...loop(180, true),
    svg('line', { x1: 180, y1: 30, x2: 180, y2: 236, stroke: COL.grid, 'stroke-width': 1 }));
  art.svg.setAttribute('aria-label', 'Two resistors in series, sharing one current, beside two in parallel, sharing one voltage');
  return art.node;
}

/** Lesson 3: two resistors in series, and the point between them. */
function divider(): Element {
  const art = ground(296);
  const T = 9;
  const [xb, xr, top, mid, bot] = [70, 190, 40, 140, 236];
  art.svg.append(
    wire([[xb, 122], [xb, top], [xr, top], [xr, 70]], 9, T),
    wire([[xr, 106], [xr, 174]], 3, T), wire([[xr, mid], [280, mid]], 3, T),
    wire([[xr, 210], [xr, bot], [xb, bot], [xb, 158]], 0, T),
    part('source', xb, 122, 90), part('resistor', xr, 70, 90), part('resistor', xr, 174, 90),
    dot(xr, mid), pad(280, mid, volt(3, T)),
    say(xb - 16, 144, 'in', { anchor: 'end' }),
    say(xr + 18, 93, 'R1', { color: color('resistance') }), say(xr + 18, 197, 'R2', { color: color('resistance') }),
    say(280, mid - 14, 'out', { anchor: 'middle' }),
    say(W / 2, 268, 'out = in × R2 / (R1 + R2)', { anchor: 'middle', as: 'title' }),
    quiet(W / 2, 286, 'with nothing loading it', 'middle'),
  );
  art.svg.setAttribute('aria-label', 'A voltage divider: R1 above R2 across the input, the output taken between them');
  return art.node;
}

/** Lesson 4: the fuse at the battery, sized between the load and the cable. */
function fuse(): Element {
  const art = ground(272);
  const T = 12;
  const [xb, xl, top, bot] = [44, 292, 60, 160];
  art.svg.append(
    wire([[xb, 92], [xb, top], [72, top]], 12, T),
    wire([[108, top], [xl, top], [xl, 92]], 11.5, T),
    wire([[xl, 128], [xl, bot], [xb, bot], [xb, 128]], 0, T),
    part('source', xb, 92, 90), part('fuse', 72, top, 0), part('load', xl, 92, 90),
    say(90, 40, 'fuse', { anchor: 'middle' }), quiet(90, 84, 'at the battery +', 'start'),
    quiet(212, 52, 'long cable', 'middle'),
    say(xl + 22, 115, 'load', { anchor: 'start' }),
  );
  // The sizing, on a line of current.
  const [y, x0, x1] = [222, 24, 336];
  const at = { load: 96, fuse: 196, cable: 266 };
  art.svg.append(
    svg('rect', { x: at.cable, y: y - 6, width: x1 - at.cable, height: 12, fill: COL.power, opacity: 0.18 }),
    svg('line', { x1: x0, y1: y, x2: x1, y2: y, stroke: INK, 'stroke-width': 1.4 }),
    svg('path', { d: `M${x1 - 7},${y - 4} L${x1},${y} L${x1 - 7},${y + 4}`, fill: 'none', stroke: INK, 'stroke-width': 1.4 }),
    quiet(x0, y - 14, 'current'),
    ...Object.entries(at).flatMap(([k, x]) => [
      svg('line', { x1: x, y1: y - 7, x2: x, y2: y + 7, stroke: k === 'fuse' ? INK : COL.soft, 'stroke-width': k === 'fuse' ? 3 : 1.6 })]),
    say(at.load, y + 24, 'load runs', { anchor: 'middle' }),
    say(at.fuse, y + 24, 'fuse', { anchor: 'middle' }),
    say(at.cable, y + 24, 'cable rating', { anchor: 'middle' }),
    LOOK.soft(x1, y - 14, 'wire overheats', { anchor: 'end', color: color('power') }),
  );
  art.svg.setAttribute('aria-label', 'A battery, a fuse right at its positive terminal, a long cable and a load; the fuse is rated above the load current and at or below the cable rating');
  return art.node;
}

/** Lesson 8: a low-side NPN switch driving a relay coil, with the flyback diode across the coil. */
function relay(): Element {
  const art = ground(268);
  const T = 12;
  const [xc, xd, top, low] = [240, 304, 50, 124];
  art.svg.append(
    wire([[xc, 26], [xc, 64]], 12, T), wire([[xc, top], [xd, top], [xd, 70]], 12, T),
    wire([[xc, 100], [xc, 144]], 0.1, T), wire([[xd, 106], [xd, low], [xc, low]], 0.1, T),
    wire([[xc, 196], [xc, 214]], 0, T),
    wire([[60, 170], [118, 170]], 5, T), wire([[154, 170], [204, 170]], 0.7, T),
    part('inductor', xc, 64, 90), part('diode', xd, 106, -90), part('resistor', 118, 170, 0),
    npn(230, 170), groundSymbol([xc, 214], PAL),
    dot(xc, top), dot(xc, low), pad(xc, 26, volt(12, T)), pad(60, 170, volt(5, T)),
    say(xc - 14, 30, '+12 V', { anchor: 'end' }),
    say(xc - 14, 86, 'relay coil', { anchor: 'end' }),
    say(xd - 8, 150, 'flyback diode', { anchor: 'middle' }), quiet(xd - 8, 165, 'cathode to +', 'middle'),
    say(60, 196, 'control', { anchor: 'middle' }), quiet(136, 196, 'base resistor', 'middle'),
    quiet(xc - 6, 140, 'c', 'end'), quiet(196, 160, 'b', 'end'), quiet(xc + 16, 198, 'e'),
    say(W / 2, 252, 'low-side switch', { anchor: 'middle', as: 'title' }),
  );
  art.svg.setAttribute('aria-label', 'An NPN transistor switching a relay coil from 12 V, its base fed from a control through a resistor, a flyback diode across the coil with its cathode to the supply');
  return art.node;
}

/** Lessons 9 and 10: the common-emitter stage, with its gain or its steady readings. */
function commonEmitter(show: string): Element {
  const readings = show === 'readings';
  const steps = ['Predict each reading first', 'Steady voltages before signals', 'Split the circuit in halves', 'A good joint drops 0 V'];
  const h = readings ? 306 + steps.length * 20 : 324;
  const art = ground(h);
  const T = 9;
  const [x1, xc, rail, base, col, bot] = [96, 244, 30, 150, 116, 262];
  art.svg.append(
    wire([[x1, 60], [x1, rail], [xc, rail], [xc, 48]], 9, T),
    wire([[x1, 96], [x1, 196]], 1.6, T), wire([[x1, base], [208, base]], 1.6, T),
    wire([[xc, 84], [xc, 124]], 4.7, T), wire([[xc, col], [306, col]], 4.7, T),
    wire([[xc, 176], [xc, 196]], 0.9, T),
    wire([[x1, 232], [x1, bot]], 0, T), wire([[xc, 232], [xc, bot]], 0, T), wire([[x1, bot], [xc, bot]], 0, T),
    part('resistor', x1, 60, 90), part('resistor', x1, 196, 90), part('resistor', xc, 48, 90), part('resistor', xc, 196, 90),
    npn(234, base), groundSymbol([170, bot], PAL),
    dot(x1, base), dot(xc, col),
    say(x1 - 14, 83, 'R1', { anchor: 'end', color: color('resistance') }), say(x1 - 14, 219, 'R2', { anchor: 'end', color: color('resistance') }),
    say(xc + 16, 71, 'Rc', { color: color('resistance') }), say(xc + 16, 219, 'Re', { color: color('resistance') }),
    say(W - 26, col - 12, 'out', { anchor: 'middle' }),
    pad(306, col, volt(4.7, T)),
    say(xc - 14, 22, '9 V', { anchor: 'end' }),
  );
  if (readings) {
    art.svg.append(
      pad(x1, base, volt(1.6, T)), pad(xc, 186, volt(0.9, T)),
      say(150, base - 10, 'base 1.6 V', { anchor: 'middle' }),
      say(xc + 16, 190, 'emitter 0.9 V'),
      say(306, col + 26, 'collector', { anchor: 'middle' }), say(306, col + 41, '4.7 V', { anchor: 'middle' }),
    );
    steps.forEach((s, i) => {
      const y = 304 + i * 20;
      art.svg.append(
        svg('circle', { cx: 34, cy: y - 4, r: 8, fill: INK }),
        LOOK.ink(34, y, String(i + 1), { anchor: 'middle', color: PAL.paper, as: 'note' }),
        say(50, y, s));
    });
  } else {
    art.svg.append(
      say(W / 2, 300, 'gain ≈ Rc / Re, inverted', { anchor: 'middle', as: 'title' }),
      quiet(W / 2, 316, 'collector biased about halfway', 'middle'),
    );
  }
  art.svg.setAttribute('aria-label', readings
    ? 'The common-emitter stage with the steady voltages to expect: base 1.6 V, emitter 0.9 V, collector 4.7 V; then the steps of a fault hunt'
    : 'A common-emitter stage: R1 and R2 bias the base, Rc on the collector, Re on the emitter; gain about Rc over Re, inverted');
  return art.node;
}

const CIRCUITS: Record<string, (o: Record<string, unknown>) => Element> = {
  meters, 'series-parallel': seriesParallel, divider, fuse, relay,
  'common-emitter': (o) => commonEmitter(String(o.show ?? 'gain')),
};

const circuit: PlateDrawing = (o) => {
  const make = CIRCUITS[String(o.circuit)];
  if (!make) throw new Error(`no circuit called ${String(o.circuit)}`);
  return make(o);
};

// ---- Charts ------------------------------------------------------------------

const line = (pts: readonly P[], stroke: string, w = 3, dash = '') => svg('polyline', {
  points: pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '), fill: 'none', stroke, 'stroke-width': w,
  'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...(dash ? { 'stroke-dasharray': dash } : {}),
});

/** A measure between two points: a fine line with a bar at each end. */
function span(a: P, b: P): SVGElement {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [nx, ny] = [(-(b[1] - a[1]) / len) * 4, ((b[0] - a[0]) / len) * 4];
  return svg('path', { d: `M${a[0] + nx},${a[1] + ny} L${a[0] - nx},${a[1] - ny} M${a[0]},${a[1]} L${b[0]},${b[1]} M${b[0] + nx},${b[1] + ny} L${b[0] - nx},${b[1] - ny}`, fill: 'none', stroke: INK, 'stroke-width': 1.4 });
}

/** Lesson 5: a sine riding on a steady voltage between the rails. */
function wave(): Element {
  const art = ground(262);
  const [x0, x1, xr] = [112, 320, 348];
  const y = (v: number) => 214 - 20 * v;
  const per = 104;
  const at = (x: number) => 4.5 + 2.5 * Math.sin((2 * Math.PI * (x - x0)) / per);
  const pts: P[] = [];
  for (let x = x0; x <= x1; x += 2) pts.push([x, y(at(x))]);
  const peak = x0 + per / 4;
  art.svg.append(
    line([[x0, y(9)], [xr, y(9)]], COL.soft, 1.4, '5 4'), line([[x0, y(0)], [xr, y(0)]], COL.soft, 1.4, '5 4'),
    line([[x0, y(4.5)], [xr, y(4.5)]], color('ground'), 1.4),
    line(pts, volt(7, 9), 3),
    span([peak, y(9) + 22], [peak + per, y(9) + 22]), say(peak + per / 2, y(9) + 15, 'period', { anchor: 'middle' }),
    span([x0 - 10, y(4.5)], [x0 - 10, y(7)]), span([x0 - 30, y(7)], [x0 - 30, y(2)]),
    say(x0 - 4, y(7) - 9, 'amplitude', { anchor: 'end' }),
    say(x0 - 30, y(2) + 20, 'peak to peak', { anchor: 'middle' }),
    quiet(xr, y(9) - 6, '9 V', 'end'), quiet(xr, y(0) - 6, '0 V', 'end'),
    LOOK.soft(xr, y(4.5) - 6, 'steady 4.5 V', { anchor: 'end', color: color('ground') }),
    say(W / 2, 248, 'frequency = 1 / period', { anchor: 'middle', as: 'title' }),
  );
  art.svg.setAttribute('aria-label', 'A sine wave riding on a steady 4.5 V between 0 V and 9 V, with its amplitude, peak to peak and period marked');
  return art.node;
}

/** Lesson 6: a capacitor charging through a resistor, in time constants. */
function rc(): Element {
  const art = ground(256);
  const [x0, x1, y0, y1] = [56, 336, 200, 44];
  const tau = (x1 - x0) / 5;
  const X = (t: number) => x0 + t * tau;
  const Y = (f: number) => y0 - f * (y0 - y1);
  const pts: P[] = [];
  for (let t = 0; t <= 5.001; t += 0.05) pts.push([X(t), Y(1 - Math.exp(-t))]);
  art.svg.append(
    line([[x0, y1 - 10], [x0, y0], [x1 + 6, y0]], INK, 1.4),
    line([[x0, Y(1)], [x1, Y(1)]], COL.soft, 1.4, '5 4'),
    ...[1, 2, 3, 4, 5].flatMap((t) => [line([[X(t), y0], [X(t), y0 + 5]], INK, 1.4), quiet(X(t), y0 + 20, t === 1 ? 'τ' : `${t}τ`, 'middle')]),
    line(pts, volt(7, 9), 3),
    line([[X(1), y0], [X(1), Y(0.632)], [x0, Y(0.632)]], INK, 1.3, '4 3'),
    pad(X(1), Y(0.632), volt(5.7, 9)), pad(X(5), Y(0.993), volt(9, 9)),
    quiet(x0 - 6, Y(0.632) + 4, '63%', 'end'), quiet(x0 - 6, Y(1) + 4, '100%', 'end'), quiet(x0 - 6, y0 + 4, '0', 'end'),
    say(X(1) + 12, Y(0.632) + 22, '63% after one τ'),
    say(X(5), Y(1) - 12, 'over 99% after 5τ', { anchor: 'end' }),
    quiet(x0, y1 - 16, 'capacitor voltage'),
    say(X(3.2), Y(0.36), 'τ = R × C', { anchor: 'middle', as: 'title' }),
    quiet(X(3.2), Y(0.36) + 18, 'seconds, from ohms × farads', 'middle'),
    quiet(x1, y0 + 38, 'time', 'end'),
  );
  art.svg.setAttribute('aria-label', 'A capacitor charging through a resistor: 63% of the supply after one time constant R times C, over 99% after five');
  return art.node;
}

/** Lesson 7: the current curves of three diodes, and the symbol with its legs named. */
function diodes(): Element {
  const art = ground(314);
  const [x0, x1, y0, y1] = [40, 340, 196, 40];
  const vmax = 3.5;
  const X = (v: number) => x0 + (v / vmax) * (x1 - x0);
  const curve = (knee: number) => {
    const pts: P[] = [];
    for (let v = 0; v <= vmax; v += 0.005) {
      const i = Math.exp((v - knee) / 0.07);
      pts.push([X(v), y0 - Math.min(1, i) * (y0 - y1)]);
      if (i >= 1) break;
    }
    return pts;
  };
  const red = '#c8302a';
  art.svg.append(
    svg('rect', { x: X(1.8), y: y0 - 10, width: X(3.3) - X(1.8), height: 10, fill: red, opacity: 0.16 }),
    line([[x0, y1 - 8], [x0, y0], [x1 + 6, y0]], INK, 1.4),
    ...[1, 2, 3].flatMap((v) => [line([[X(v), y0], [X(v), y0 + 5]], INK, 1.4), quiet(X(v), y0 + 20, `${v} V`, 'middle')]),
    line(curve(0.25), COL.soft, 3), line(curve(0.65), INK, 3), line(curve(2.0), red, 3),
    say(X(0.25), y1 - 8, 'Ge', { anchor: 'end' }), say(X(0.65) - 2, y1 - 8, 'Si', { anchor: 'start' }),
    say(X(2.0) + 4, y1 - 8, 'red LED', { anchor: 'middle', color: deep('power') }),
    LOOK.soft(X(2.55), y0 - 16, 'LEDs 1.8 to 3.3 V', { anchor: 'middle', color: deep('power') }),
    quiet(x1, y0 + 38, 'volts across', 'end'),
  );
  const cur = quiet(x0 - 10, y1 + 40, 'current', 'middle');
  cur.setAttribute('transform', `rotate(-90 ${x0 - 10} ${y1 + 40})`);
  art.svg.append(cur);
  // The symbol, big, with its legs named: current flows with the arrow, into the bar.
  const g = svg('g', { transform: `translate(${W / 2 - 43} 270) scale(2.4)` }, part('diode', 0, 0, 0));
  art.svg.append(
    line([[60, 270], [W / 2 - 43, 270]], volt(9, 9), 3), line([[W / 2 + 43, 270], [300, 270]], volt(6.5, 9), 3), g,
    say(60, 256, 'anode'), say(300, 256, 'cathode', { anchor: 'end' }), quiet(300, 292, 'the band end', 'end'),
  );
  art.svg.setAttribute('aria-label', 'Current against voltage for germanium, silicon and a red LED, each nearly flat until its knee; below, the diode symbol with anode and cathode');
  return art.node;
}

const CHARTS: Record<string, () => Element> = { wave, rc, diodes };

const chart: PlateDrawing = (o) => {
  const make = CHARTS[String(o.chart)];
  if (!make) throw new Error(`no chart called ${String(o.chart)}`);
  return make();
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { circuit, chart };
