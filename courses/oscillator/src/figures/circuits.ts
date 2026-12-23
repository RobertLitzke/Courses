// The course's circuits as stills, on Circuitry's vellum: inside the 555 and
// the 555 as an oscillator (lesson 1), the amplifier a weak signal needs
// (lesson 2) and the RC filter (lesson 3).

import { svg } from 'didactics/dom';
import type { P } from 'didactics/draw';
import { corner, cycle, filtered, rebuild, spectrum } from '../circuit';
import { amp, capacitor, chip, COL, dot, ground, resistor, speakerIcon, wire } from './kit';
import { INK, LOOK, ribbon } from './look';

const W = 400;
const { ink, soft, deep } = LOOK;
const BOX = { fill: '#f8fbf1', stroke: INK, 'stroke-width': 2 } as const;

/** A path with a head at its end: which way something goes. */
function way(pts: readonly P[], color: string, o: { dash?: boolean; width?: number } = {}): SVGElement {
  const n = pts.length;
  const [[x1, y1], [x2, y2]] = [pts[n - 2], pts[n - 1]];
  const turn = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return svg('g', {},
    svg('polyline', { points: pts.map((p) => p.join(',')).join(' '), fill: 'none', stroke: color, 'stroke-width': o.width ?? 2.2, 'stroke-linejoin': 'round', ...(o.dash ? { 'stroke-dasharray': '5 3.5' } : {}) }),
    svg('path', { d: 'M8,0L-2,-5V5Z', transform: `translate(${x2} ${y2}) rotate(${turn.toFixed(0)})`, fill: color }));
}

/**
 * Inside the 555: the three equal resistors, the two comparators, the
 * flip-flop and the discharge switch. For: following the capacitor's voltage
 * through the chip, compared, remembered and sent out as fill or drain.
 */
export const insideStill = () => {
  const s = LOOK.still(W, 304);
  const X = 38;
  const n6 = 104;
  const n3 = 170;
  const bus = 122;
  const bx = 224;
  /** A comparator whose upper input is at y and lower input at y + 18. */
  const comparator = (y: number) => svg('polygon', { points: `152,${y - 10} 188,${y + 9} 152,${y + 28}`, 'stroke-linejoin': 'round', ...BOX });
  s.svg.append(
    svg('rect', { x: 7, y: 7, width: 386, height: 290, rx: 10, fill: '#ffffff', 'fill-opacity': 0.28, stroke: INK, 'stroke-width': 1.3, 'stroke-dasharray': '6 5' }),
    soft(384, 27, 'inside the 555', { anchor: 'end' }),
    // The divider: three 5 kΩ resistors from the supply to ground.
    ink(X, 30, '+9 V', { anchor: 'middle' }),
    ...resistor([X, 38], [X, n6], '5 kΩ'),
    ...resistor([X, n6], [X, n3], '5 kΩ'),
    ...resistor([X, n3], [X, 236], '5 kΩ'),
    ...ground(X, 236),
    wire([[X, n6], [152, n6]], COL.level, 2.4),
    wire([[X, n3], [152, n3]], COL.level, 2.4),
    dot(X, n6), dot(X, n3),
    ink(X + 9, n6 - 7, '6 V'), ink(X + 9, n3 - 7, '3 V'),
    // The capacitor's voltage comes in on pins 6 and 2, to the comparators' other inputs.
    ribbon([[bus, 284], [bus, n6 + 18], [152, n6 + 18]], COL.cap),
    ribbon([[bus, n3 + 18], [152, n3 + 18]], COL.cap),
    dot(bus, n3 + 18, deep(COL.cap)),
    ink(bus + 9, 270, 'from the capacitor,', { color: deep(COL.cap) }),
    ink(bus + 9, 285, 'pins 6 and 2', { color: deep(COL.cap) }),
    comparator(n6), comparator(n3),
    ink(162, n6 - 17, 'above 6 V?', { anchor: 'middle' }),
    ink(162, n3 + 44, 'below 3 V?', { anchor: 'middle' }),
    way([[188, n6 + 9], [bx - 9, n6 + 9]], INK), way([[188, n3 + 9], [bx - 9, n3 + 9]], INK),
    soft(204, n6 + 2, 'drain', { anchor: 'middle' }), soft(204, n3 + 2, 'fill', { anchor: 'middle' }),
    // The flip-flop, the chip's memory.
    svg('rect', { x: bx, y: n6 - 8, width: 74, height: n3 - n6 + 36, rx: 5, ...BOX }),
    ink(bx + 37, n6 + 16, 'flip-flop', { anchor: 'middle' }),
    soft(bx + 37, n6 + 36, 'remembers', { anchor: 'middle' }),
    soft(bx + 37, n6 + 51, 'filling or', { anchor: 'middle' }),
    soft(bx + 37, n6 + 66, 'draining', { anchor: 'middle' }),
    // Output, pin 3.
    ribbon([[bx + 75, n6 + 9], [392, n6 + 9]], COL.out),
    ink(388, n6 + 1, 'pin 3, output', { anchor: 'end', color: deep(COL.out) }),
    soft(388, n6 + 27, 'high while', { anchor: 'end' }), soft(388, n6 + 42, 'it fills', { anchor: 'end' }),
    // The discharge switch, pin 7.
    wire([[bx + 37, n3 + 28], [bx + 37, 250], [278, 250]]),
    wire([[290, 238], [290, 222], [392, 222]]),
    svg('circle', { cx: 290, cy: 250, r: 13, ...BOX }),
    ink(290, 254.5, 'T', { anchor: 'middle' }),
    ...ground(290, 263),
    ink(388, 215, 'pin 7, discharge', { anchor: 'end' }),
    soft(388, 242, 'to ground', { anchor: 'end' }), soft(388, 257, 'as it drains', { anchor: 'end' }),
  );
  return { node: s.node };
};

/**
 * The whole circuit, as a schematic: the timing parts on the left, the speaker
 * on the right. For: tracing the way C fills and the way it drains.
 */
export const circuitStill = () => {
  const s = LOOK.still(W, 308);
  const rail = 28;
  const [cx, cy, cw, ch] = [178, 84, 92, 122];
  const [p7, p6, p2, p3, p5] = [cy + 24, cy + 58, cy + 94, cy + 34, cy + 94];
  const xa = 112;
  const nb = (p6 + p2) / 2 + 2;
  const now = '#b98a06';
  s.svg.append(
    wire([[xa, rail], [380, rail]], INK, 2.4),
    ink(380, rail - 8, '+9 V', { anchor: 'end' }),
    ...resistor([xa, rail], [xa, p7]), ink(xa + 11, (rail + p7) / 2 + 4, 'R1 1 kΩ'),
    wire([[xa, p7], [cx, p7]]),
    ...resistor([xa, p7], [xa, nb]), ink(xa - 24, (p7 + nb) / 2 + 4, 'R2', { anchor: 'end' }),
    ribbon([[xa, nb], [146, nb], [146, p6], [cx - 1, p6]], COL.cap),
    ribbon([[146, nb], [146, p2], [cx - 1, p2]], COL.cap),
    ...capacitor([xa, nb], [xa, 236], '', COL.cap), ink(xa + 15, (nb + 236) / 2 + 4, 'C', { color: deep(COL.cap) }),
    ...ground(xa, 236),
    dot(xa, p7), dot(xa, nb, deep(COL.cap)), dot(146, nb, deep(COL.cap)),
    ...chip(cx, cy, cw, ch, [
      { n: 7, name: 'DIS', side: 'l', at: p7 - cy },
      { n: 6, name: 'THR', side: 'l', at: p6 - cy },
      { n: 2, name: 'TRIG', side: 'l', at: p2 - cy },
      { n: 8, name: 'VCC', side: 't', at: 24 },
      { n: 4, name: 'RST', side: 't', at: 68 },
      { n: 3, name: 'OUT', side: 'r', at: p3 - cy },
      { n: 5, name: 'CV', side: 'r', at: p5 - cy },
      { n: 1, name: 'GND', side: 'b', at: 46 },
    ]),
    wire([[cx + 24, cy], [cx + 24, rail]]), wire([[cx + 68, cy], [cx + 68, rail]]),
    dot(cx + 24, rail), dot(cx + 68, rail),
    ...ground(cx + 46, cy + ch),
    // Pin 5: a small capacitor to ground keeps it quiet.
    wire([[cx + cw, p5], [300, p5]]),
    ...capacitor([300, p5], [300, 226], ''), ink(313, 219, '10 nF'),
    ...ground(300, 226),
    // Pin 3 to the speaker: a resistor to limit the current, and a big coupling capacitor.
    ribbon([[cx + cw, p3], [282, p3]], COL.out),
    ...resistor([282, p3], [322, p3], '100 Ω'),
    ...capacitor([322, p3], [352, p3], ''), ink(337, p3 + 25, '470 µF', { anchor: 'middle' }),
    ...speakerIcon(353, p3),
    wire([[357, p3 + 8], [357, p3 + 13]]), wire([[357, p3 + 30], [357, 178]]), ...ground(357, 178),
    soft(389, p3 - 22, '8 Ω', { anchor: 'end' }),
    // The two ways the current goes.
    way([[xa - 16, rail + 10], [xa - 16, 216]], now, { width: 3 }),
    way([[xa + 15, nb - 5], [xa + 15, p7 + 9], [cx - 10, p7 + 9]], INK, { dash: true }),
    way([[14, 275], [40, 275]], now, { width: 3 }), ink(56, 279, 'filling C: through R1 and R2'),
    way([[14, 294], [40, 294]], INK, { dash: true }), ink(56, 298, 'draining C: through R2 alone, into pin 7'),
  );
  return { node: s.node };
};

/** The same circuit's amplifier, for the capacitor's own voltage or a filter's output (lessons 2 and 3). For: seeing which side has current to give. */
export const ampStill = () => {
  const s = LOOK.still(W, 158);
  const y = 66;
  s.svg.append(
    ink(16, 34, 'a weak signal', { color: deep(COL.cap) }),
    ribbon([[16, y], [150, y]], COL.cap),
    way([[34, y + 15], [66, y + 15]], '#b98a06', { width: 1.4 }), soft(16, y + 38, 'almost no current'),
    ...amp(150, y, 46, 'amplifier'),
    wire([[196, y], [250, y]], INK, 2.4),
    ...capacitor([250, y], [300, y], '470 µF'),
    ...speakerIcon(300, y),
    ink(332, y + 4, 'speaker'),
    way([[206, y + 15], [268, y + 15]], '#b98a06', { width: 6 }), soft(228, y + 38, 'plenty, for the speaker'),
    soft(16, 140, 'An LM386 board does this, or powered computer speakers.'),
  );
  return { node: s.node };
};

/** The low-pass on a breadboard: the 555's output, R in series, C to ground, then the amplifier. For: seeing that the voltage across C is what goes on, softened. */
export const rcStill = () => {
  const s = LOOK.still(W, 186);
  const y = 88;
  // The waves drawn over the wires are the real ones: a 220 Hz square, and what a 440 Hz corner leaves.
  const a = { r1: 1e3, r2: 32.3e3, c: 100e-9 };
  const raw = cycle(a, 'out', 400);
  const out = rebuild(filtered(spectrum(raw, 60), 220, corner(36e3, 10e-9), 1), 400);
  const wave = (v: ArrayLike<number>, x: number, w: number, color: string) => ribbon(Array.from({ length: 200 }, (_, i): P => [x + (w * i) / 199, 50 - (v[Math.floor((i / 199) * 2 * 399) % 400] / 9) * 32]), color, 1.8);
  s.svg.append(
    ink(14, y + 21, 'pin 3', { color: deep(COL.out) }),
    wave(raw, 14, 84, COL.out),
    ribbon([[14, y], [118, y]], COL.out),
    ...resistor([118, y], [178, y], 'R (the pot)'),
    ribbon([[178, y], [296, y]], COL.filt),
    wave(out, 200, 84, COL.filt),
    ...capacitor([214, y], [214, 150], 'C 10 nF'),
    ...ground(214, 150),
    dot(214, y, deep(COL.filt)),
    ...amp(296, y, 36, 'amplifier'),
    wire([[332, y], [386, y]]),
    soft(388, y - 26, 'to the', { anchor: 'end' }), soft(388, y - 11, 'speaker', { anchor: 'end' }),
  );
  return { node: s.node };
};
