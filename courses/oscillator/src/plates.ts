// The field guide's plates (Didactics field-guide.ts): one drawing for each
// lesson, in the bridge's two borrowed looks (figures/look.ts), so a plate
// costs no image file. Three kinds:
//
// `scope`: a 555's two waves on Synthesizers' dark screen, the capacitor in
// amber climbing from a third to two thirds of the supply and falling back,
// pin 3's pulse in cyan above it, as the colors mean everywhere in the
// course. `r1` and `r2` (kΩ) set the share of each leg; `legs` brackets
// the two legs, `width` the share of the cycle pin 3 is high, and `notes`
// adds lines of words under the screen.
//
// `response`: how much of each frequency an RC low-pass lets through, in
// decibels against octaves from the corner, on Circuitry's vellum, one line
// for each count of stages in `stages`.
//
// `still`: one of the course's stills, by name: `circuit`, `inside`,
// `rc-circuit`, `amp` and `octaves`.

import { svg } from 'didactics/dom';
import type { PlateDrawing } from 'didactics/field-guide';
import { sheet } from '../../../models/diagram-art/src/sheet';
import { COL } from './figures/kit';
import { LIT, LOOK } from './figures/look';
import { ampStill, circuitStill, insideStill, rcStill } from './figures/circuits';
import { octavesStill } from './figures/voltage';

const W = 360;

const scope: PlateDrawing = (o) => {
  const [r1, r2] = [Number(o.r1) || 10, Number(o.r2) || 10];
  const [up, down] = [(r1 + r2) * Math.LN2, r2 * Math.LN2];
  const period = up + down;
  const notes = (Array.isArray(o.notes) ? o.notes : []).map(String);
  const H = 214 + notes.length * 18;
  const art = sheet(W, H, ...LOOK.dusk, LOOK.grain);
  const [x0, x1] = [70, W - 14];
  const cycles = 2.4;
  const X = (t: number) => x0 + (t / (period * cycles)) * (x1 - x0);
  // The capacitor's trace: volts as a share of the supply, from 0 at the bottom to 1.
  // The capacitor's trace, between a third of the supply (cBot) and two thirds (cTop).
  const [cTop, cBot] = [100, 170];
  const V = (v: number) => cBot - (v - 1 / 3) * 3 * (cBot - cTop);
  const capAt = (t: number) => {
    const u = t % period;
    return u < up ? 1 - (2 / 3) * Math.exp(-u / (r1 + r2)) : (2 / 3) * Math.exp(-(u - up) / r2);
  };
  const N = 240;
  const cap = Array.from({ length: N + 1 }, (_, i) => { const t = (i / N) * period * cycles; return `${X(t).toFixed(1)},${V(capAt(t)).toFixed(1)}`; });
  // Pin 3: high while the capacitor climbs.
  const [hi, lo] = [30, 70];
  let d = `M${X(0)},${hi}`;
  for (let k = 0; k < cycles; k++) {
    const [a, b] = [k * period + up, (k + 1) * period];
    d += `H${X(Math.min(a, period * cycles))}`;
    if (a < period * cycles) d += `V${lo}H${X(Math.min(b, period * cycles))}`;
    if (b < period * cycles) d += `V${hi}`;
  }
  const level = (v: number) => svg('path', { d: `M${x0},${V(v)}H${x1}`, stroke: LOOK.color.pale, 'stroke-width': 1, 'stroke-dasharray': '4 4', opacity: 0.7 });
  art.svg.append(
    level(2 / 3), level(1 / 3),
    LOOK.pale(x0 - 8, V(2 / 3) + 4, '⅔ supply', { anchor: 'end' }), LOOK.pale(x0 - 8, V(1 / 3) + 4, '⅓ supply', { anchor: 'end' }),
    svg('path', { d, fill: 'none', stroke: LIT.out, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }),
    svg('polyline', { points: cap.join(' '), fill: 'none', stroke: LIT.cap, 'stroke-width': 2.4 }),
    LOOK.cream(x0 - 8, (hi + lo) / 2 + 4, 'pin 3', { anchor: 'end', color: LIT.out }),
    LOOK.cream(x0 - 8, V(0.5) + 4, 'capacitor', { anchor: 'end', color: LIT.cap, as: 'note' }),
  );
  if (o.legs) {
    const k = 1;
    const [a, b, c] = [X(k * period), X(k * period + up), X((k + 1) * period)];
    const y = cBot + 16;
    art.svg.append(
      svg('path', { d: `M${a},${y - 4}v4H${b - 1}v-4M${b + 1},${y - 4}v4H${c}v-4`, fill: 'none', stroke: LOOK.color.cream, 'stroke-width': 1.2 }),
      LOOK.cream((a + b) / 2, y + 14, String(o.upWords ?? 'fills'), { anchor: 'middle', as: 'note' }),
      LOOK.cream(c + 2, y + 14, String(o.downWords ?? 'drains'), { anchor: 'start', as: 'note' }),
    );
  }
  if (o.width) {
    const [a, b, c] = [X(period), X(period + up), X(2 * period)];
    art.svg.append(
      svg('path', { d: `M${a},${hi - 8}H${b}M${a},${hi - 12}v8M${b},${hi - 12}v8`, stroke: LIT.out, 'stroke-width': 1.3 }),
      svg('path', { d: `M${a},${lo + 10}H${c}M${a},${lo + 6}v8M${c},${lo + 6}v8`, stroke: LOOK.color.pale, 'stroke-width': 1.3 }),
      LOOK.cream((a + b) / 2, hi - 16, 'high', { anchor: 'middle', as: 'note', color: LIT.out }),
      LOOK.pale((a + c) / 2, lo + 24, 'one cycle', { anchor: 'middle' }),
    );
  }
  notes.forEach((t, i) => art.svg.append(LOOK.cream(W / 2, (o.legs ? 226 : 206) + i * 18, t, { anchor: 'middle', as: 'note' })));
  art.svg.setAttribute('aria-label', `A 555's capacitor between a third and two thirds of the supply, and pin 3 high while it fills, with R1 ${r1} kΩ and R2 ${r2} kΩ`);
  return art.node;
};

const response: PlateDrawing = (o) => {
  const stages = (Array.isArray(o.stages) ? o.stages : [1, 4]).map(Number);
  const H = 250;
  const art = sheet(W, H, ...LOOK.paper, LOOK.grain);
  const [x0, x1, y0, y1] = [52, W - 16, 30, 206];
  const [oFrom, oTo, dbLow] = [-2, 4, -60];
  const X = (oct: number) => x0 + ((oct - oFrom) / (oTo - oFrom)) * (x1 - x0);
  const Y = (db: number) => y0 + (db / dbLow) * (y1 - y0);
  const gain = (oct: number, n: number) => n * -10 * Math.log10(1 + 4 ** oct);
  for (let db = 0; db >= dbLow; db -= 12) {
    art.svg.append(svg('path', { d: `M${x0},${Y(db)}H${x1}`, stroke: COL.grid, 'stroke-width': 1 }), LOOK.soft(x0 - 6, Y(db) + 4, `${db} dB`, { anchor: 'end' }));
  }
  for (let oct = oFrom; oct <= oTo; oct++) art.svg.append(svg('path', { d: `M${X(oct)},${y0}V${y1}`, stroke: COL.grid, 'stroke-width': 1 }));
  art.svg.append(
    svg('path', { d: `M${X(0)},${y0 - 6}V${y1}`, stroke: LOOK.deep(COL.filt), 'stroke-width': 1.4, 'stroke-dasharray': '4 3' }),
    LOOK.ink(X(0) + 6, y0 - 12, 'corner: f = 1 / (2π × R × C)', { color: LOOK.deep(COL.filt) }),
    LOOK.soft(X(oFrom), y1 + 18, '¼ corner'), LOOK.soft(X(0), y1 + 18, 'corner', { anchor: 'middle' }), LOOK.soft(X(oTo), y1 + 18, '16 × corner', { anchor: 'end' }),
    LOOK.soft(W / 2, H - 8, 'one gridline across = one octave, a doubling', { anchor: 'middle' }),
  );
  stages.forEach((n, i) => {
    const pts = Array.from({ length: 121 }, (_, k) => { const oct = oFrom + (k / 120) * (oTo - oFrom); return [X(oct), Y(gain(oct, n))] as const; }).filter(([, y]) => y <= y1);
    const shade = i === 0 ? COL.filt : LOOK.deep(COL.filt);
    art.svg.append(svg('polyline', { points: pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' '), fill: 'none', stroke: shade, 'stroke-width': i === 0 ? 2.4 : 3, 'stroke-dasharray': i === 0 ? '' : '' }));
    // The gentle line named under it at the right, the steep ones in the open ground left of them.
    const color = LOOK.deep(COL.filt);
    art.svg.append(...(n === 1
      ? [LOOK.ink(X(oTo), Y(gain(oTo, 1)) + 18, '1 stage:', { color, anchor: 'end' }), LOOK.ink(X(oTo), Y(gain(oTo, 1)) + 33, '6 dB per octave', { color, anchor: 'end' })]
      : [LOOK.ink(X(oFrom) + 8, Y(-38 - 2 * n), `${n} stages:`, { color }), LOOK.ink(X(oFrom) + 8, Y(-38 - 2 * n) + 15, `${6 * n} dB per octave`, { color })]));
  });
  art.svg.setAttribute('aria-label', `An RC low-pass: ${stages.map((n) => `${n} stage${n === 1 ? '' : 's'} cut ${6 * n} dB per octave above the corner`).join('; ')}`);
  return art.node;
};

const STILLS: Readonly<Record<string, () => { node: HTMLElement }>> = {
  circuit: circuitStill,
  inside: insideStill,
  'rc-circuit': rcStill,
  amp: ampStill,
  octaves: octavesStill,
};

const still: PlateDrawing = (o) => {
  const make = STILLS[String(o.still)];
  if (!make) throw new Error(`No still ${String(o.still)}`);
  const { node } = make();
  return node.querySelector('.fig-drawing') ?? node;
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { scope, response, still };
