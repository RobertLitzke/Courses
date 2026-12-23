// A worked estimate, guessed first: the numbers that go in are sliders, and
// each line of the working is a row that shows its sum. Used by the lessons
// that design something for a stated load. A lesson can add a small picture of
// the two quantities the guess turns on, over the rows.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import type { FigureFactory } from 'didactics/figure';
import { COL, figure, guessFirst, slider, type ColorKey } from './kit';
import { deep, LOOK, TONE } from './look';

export interface EstimateInput {
  key: string;
  label: string;
  min: number;
  max: number;
  value: number;
  step?: number;
  log?: boolean;
  show: (v: number) => string;
  color?: ColorKey;
}

export interface EstimateRow {
  label: string;
  /** The answer, in words: "290,000 a second". */
  say: string;
  /** How it was worked: "25 billion ÷ 86,400 s". */
  how: string;
  color?: ColorKey;
}

export interface EstimateSpec {
  inputs: readonly EstimateInput[];
  rows: (v: Record<string, number>) => EstimateRow[];
  ask: string;
  options: readonly string[];
  answer: number;
  /** The readout once the guess is in. */
  after: (v: Record<string, number>) => string;
  lines?: number;
  /** A picture `h` high over the rows, 400 wide. `open` is false until the guess is in: nothing it shows may give the answer away. */
  picture?: { h: number; draw: (v: Record<string, number>, open: boolean) => SVGElement[] };
}

const ROW = 40;

/**
 * An estimate worked line by line. The inputs' sliders stay locked and the
 * answers read "?" until the reader has guessed; then every line shows its
 * working, and moving a slider works it again. Goal `guess`: the guess is in.
 */
export function estimateFigure(spec: EstimateSpec): FigureFactory {
  return figure(['guess'], (_ctx, t) => {
    const v: Record<string, number> = Object.fromEntries(spec.inputs.map((i) => [i.key, i.value]));
    const n = spec.rows(v).length;
    const top = 10 + (spec.picture?.h ?? 0);
    const f = LOOK.frame(400, top + n * ROW + 4, spec.lines ?? 3);
    const g = svg('g');
    f.svg.append(g);
    let open = false;
    const paint = () => {
      const parts: SVGElement[] = spec.picture ? spec.picture.draw(v, open) : [];
      spec.rows(v).forEach((r, i) => {
        const y = top + i * ROW;
        const hue = r.color ?? 'soft';
        parts.push(
          svg('rect', { x: 12, y, width: 376, height: ROW - 5, fill: '#f7fafc', 'fill-opacity': 0.75 }),
          svg('rect', { x: 12, y, width: 4, height: ROW - 5, fill: COL[hue] }),
          LOOK.ink(24, y + 14, r.label),
          LOOK.soft(24, y + 28, open ? r.how : 'worked once you have guessed'),
          LOOK.ink(380, y + 30, open ? r.say : '?', { as: 'title', anchor: 'end', color: deep(hue) }));
        if (i) parts.push(line(12, y - 2.5, 388, y - 2.5, TONE.ink, 0.8, { opacity: 0.12 }));
      });
      redraw(g, ...parts);
      if (open) f.readout.textContent = spec.after(v);
    };
    const sliders = spec.inputs.map((i) =>
      slider(i.label, { min: i.min, max: i.max, ...(i.log ? { scale: 'log' as const, step: i.step } : { step: i.step ?? 1 }), value: i.value, show: i.show, onInput: (x) => { v[i.key] = x; paint(); }, color: i.color }));
    for (const s of sliders) f.controls.append(s.node);
    guessFirst(t, f, {
      ask: spec.ask,
      options: spec.options,
      answer: spec.answer,
      sliders,
      after: () => {
        open = true;
        paint();
        t.done();
      },
    });
    paint();
    return f.node;
  });
}
