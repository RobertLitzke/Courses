// An oscilloscope, drawn on the drafting sheet like every graph: a screen that draws a voltage against time, left to right,
// over a fixed window. Each trace is a run of samples taken evenly across the
// window, recorded from a simulation (`capture`) or worked out directly. A
// bright dot, the beam, runs along the first trace at whatever pace the
// figure sets, so the screen can keep time with a schematic slowed down
// beside it.

import { svg } from 'didactics/dom';
import type { Part } from 'circuit-kit/parts';
import { simulate } from 'circuit-kit/sim';
import type { Solution } from 'circuit-kit/solve';
import { si } from '../circuit/units';
import { INK, LOOK, trace } from './look';

export interface Trace {
  /** Volts, sampled evenly from the left edge to the right. */
  volts: number[];
  colour: string;
  /** Drawn thin and dashed: a target to match, or an input to compare with. */
  ghost?: boolean;
  /** Its name, in the key under the screen. */
  label?: string;
  /** Write the name on the line's right-hand end instead: for a level line, which nothing crosses there. */
  onLine?: boolean;
  /** How much of the screen's width the samples run across, from the left: less than 1 for a trace still being drawn. */
  span?: number;
}

export interface ScopeOptions {
  x: number;
  y: number;
  w: number;
  h: number;
  /** The volts at the bottom and top of the screen. */
  vmin: number;
  vmax: number;
  /** Seconds across the screen. */
  window: number;
  /** Squares from bottom to top, 8 if left out. */
  rows?: number;
}

export interface Scope {
  node: SVGGElement;
  /** Where a fraction of the way across, and a voltage, are drawn. */
  X(fraction: number): number;
  Y(volts: number): number;
  /** What a figure marks on the screen, such as a limit or a height, under the traces and over them. Covered with them. */
  under: SVGGElement;
  over: SVGGElement;
  draw(traces: Trace[]): void;
  /** Change how many seconds the screen spans, for a figure that keeps the same number of waves on it. */
  across(seconds: number): void;
  /** Change the screen's range, redrawing the grid; traces are redrawn on the next `draw`. */
  range(vmin: number, vmax: number): void;
  /** Put the beam at a fraction of the way across, on the first trace; NaN hides it. */
  beam(fraction: number): void;
  /** Cover the screen with a note, such as "Guess first", or uncover it with null. */
  hide(note: string | null): void;
}

const DIVS_X = 10;
const ROWS = 8;
const GRID = '#2f7a5a';
/** Room inside the box for the volts at the left and the time scale underneath. */
const GUTTER = 38;
const FOOT = 17;

export function scope(o: ScopeOptions): Scope {
  const [x, y, w, h] = [o.x + GUTTER, o.y, o.w - GUTTER, o.h - FOOT];
  let { vmin, vmax, window } = o;
  const rows = o.rows ?? ROWS;
  const grid = svg('g');
  const traces = svg('g');
  const under = svg('g') as SVGGElement;
  const over = svg('g') as SVGGElement;
  const dot = svg('circle', { r: 4.4, fill: '#fff6d8', stroke: INK, 'stroke-width': 1.6, display: 'none' });
  const cover = svg('g', { display: 'none' });
  const node = svg('g', { class: 'scope' },
    svg('rect', { x, y, width: w, height: h, fill: '#ffffff', opacity: 0.45 }),
    grid, under, traces, over, dot, cover,
  ) as SVGGElement;
  let first: number[] = [];
  let drawn = '';
  let lines: SVGElement[][] = [];

  const py = (v: number) => y + h - ((Math.min(vmax, Math.max(vmin, v)) - vmin) / (vmax - vmin)) * h;

  const drawGrid = () => {
    const perDiv = (vmax - vmin) / rows;
    const zero = vmin < 0 && vmax > 0;
    // The volts at the left: the top, the bottom, and zero where it has room between them.
    const names = [[vmax, y + 9], ...(zero && py(0) - y > 24 && y + h - py(0) > 18 ? [[0, py(0) + 4]] : []), [vmin, y + h + 1]];
    grid.replaceChildren(
      svg('g', { stroke: GRID, 'stroke-width': 0.8, 'stroke-opacity': 0.24, fill: 'none' },
        ...Array.from({ length: DIVS_X }, (_, k) => svg('path', { d: `M${x + (w * (k + 1)) / DIVS_X},${y} v${h}` })),
        ...Array.from({ length: rows }, (_, k) => svg('path', { d: `M${x},${y + (h * k) / rows} h${w}` }))),
      // Zero volts, if it is on the screen, gets a firmer line.
      ...(zero ? [svg('path', { d: `M${x},${py(0)} h${w}`, stroke: INK, 'stroke-width': 1, 'stroke-opacity': 0.55 })] : []),
      svg('path', { d: `M${x},${y} V${y + h} H${x + w}`, fill: 'none', stroke: INK, 'stroke-width': 1.4 }),
      ...names.map(([v, at]) => LOOK.soft(x - 5, at, si(v, 'V').replace('-', '\u2212'), { anchor: 'end' })),
      LOOK.soft(x + w, y + h + 15, `1 square: ${si(perDiv, 'V')}, ${si(window / DIVS_X, 's')}`, { anchor: 'end' }),
    );
  };
  drawGrid();

  return {
    node,
    X: (k) => x + w * k,
    Y: py,
    under,
    over,
    draw(list) {
      first = list[0]?.volts ?? [];
      const at = (tr: Trace): [number, number][] => tr.volts.map((v, k) => [x + (w * (tr.span ?? 1) * k) / Math.max(1, tr.volts.length - 1), py(v)]);
      const pointsOf = (tr: Trace) => at(tr).map((p) => p.map((c) => c.toFixed(2)).join(',')).join(' ');
      // The same traces as last time, a moment later: only their points move.
      const now = list.map((tr) => [tr.colour, tr.ghost, tr.label, tr.onLine && tr.volts[tr.volts.length - 1], tr.volts.length > 0]).join('|');
      if (now === drawn) {
        list.forEach((tr, k) => lines[k].forEach((l) => l.setAttribute('points', pointsOf(tr))));
        return;
      }
      drawn = now;
      const names: SVGElement[] = [];
      let along = x;
      const made = list.map((tr) => {
        const n = tr.volts.length;
        const across = w * (tr.span ?? 1);
        if (tr.label && n && tr.onLine) names.push(LOOK.ink(Math.max(x + 6, x + across - 5), Math.max(y + 12, Math.min(y + h - 5, py(tr.volts[n - 1]) - 7)), tr.label, { anchor: across > 100 ? 'end' : 'start', color: LOOK.deep(tr.colour), edge: LOOK.paper[0] }));
        if (tr.label && !tr.onLine) {
          names.push(
            svg('path', { d: `M${along},${y + h + 11} h15`, stroke: tr.ghost ? LOOK.deep(tr.colour) : tr.colour, 'stroke-width': tr.ghost ? 1.5 : 3, ...(tr.ghost ? { 'stroke-dasharray': '4 2.5' } : {}) }),
            LOOK.ink(along + 19, y + h + 15, tr.label, { color: LOOK.deep(tr.colour) }));
          along += 27 + tr.label.length * 6.9;
        }
        return tr.ghost
          ? svg('g', {}, svg('polyline', { points: pointsOf(tr), fill: 'none', stroke: LOOK.deep(tr.colour), 'stroke-width': 1.5, 'stroke-dasharray': '5 3.5', 'stroke-linejoin': 'round' }))
          : trace(at(tr), tr.colour, 2.2);
      });
      lines = made.map((g) => [...g.querySelectorAll('polyline')]);
      // The first trace is the one to read, so it lies on top, and the names over all of them.
      traces.replaceChildren(...made.reverse(), ...names);
    },
    across(seconds) {
      window = seconds;
      drawGrid();
    },
    range(lo, hi) {
      vmin = lo;
      vmax = hi;
      drawGrid();
    },
    beam(fraction) {
      if (!Number.isFinite(fraction) || !first.length) {
        dot.setAttribute('display', 'none');
        return;
      }
      const k = Math.max(0, Math.min(first.length - 1, Math.round(fraction * (first.length - 1))));
      dot.removeAttribute('display');
      dot.setAttribute('cx', (x + w * fraction).toFixed(2));
      dot.setAttribute('cy', py(first[k]).toFixed(2));
    },
    hide(note) {
      if (note === null) {
        cover.setAttribute('display', 'none');
        for (const g of [under, traces, over]) g.removeAttribute('display');
        return;
      }
      for (const g of [under, traces, over]) g.setAttribute('display', 'none');
      cover.removeAttribute('display');
      cover.replaceChildren(LOOK.ink(x + w / 2, y + h / 2 + (vmin < 0 && vmax > 0 ? -8 : 4), note, { anchor: 'middle', edge: LOOK.paper[0] }));
    },
  };
}

/** Sample `read` at `n` evenly spaced times across `window` seconds, starting at `from`. */
export function sample(read: (t: number) => number, window: number, n = 300, from = 0): number[] {
  return Array.from({ length: n }, (_, k) => read(from + (window * k) / (n - 1)));
}

/**
 * Run `parts` through time and record what each of `reads` gives, `n` times
 * across `window` seconds, after first letting it run for `settle` seconds so
 * the capacitors have charged to where they will stay. Starting `settled`, from
 * the circuit's steady state, needs a much shorter settle than from rest.
 */
export function capture(parts: readonly Part[], reads: ((s: Solution) => number)[], o: { window: number; settle?: number; n?: number; celsius?: number; settled?: boolean }): number[][] {
  const n = o.n ?? 300;
  const dt = o.window / (n - 1);
  const sim = simulate(parts, { celsius: o.celsius, settled: o.settled });
  if (o.settle) sim.step(o.settle, Math.min(4000, Math.max(1, Math.ceil(o.settle / dt))));
  const out = reads.map(() => [] as number[]);
  let s = sim.now;
  for (let k = 0; k < n; k++) {
    if (k) s = sim.step(dt);
    reads.forEach((r, j) => out[j].push(r(s)));
  }
  return out;
}

/** A height marked on a scope: a dimension line at `x` between two levels, with short ticks, and its words. */
export function height(x: number, y0: number, y1: number, words: string, o: { side?: 'left' | 'right'; at?: number } = {}): SVGElement[] {
  const m = o.side === 'left' ? -1 : 1;
  return [
    svg('path', { d: `M${x - 4},${y0.toFixed(1)} h8 M${x - 4},${y1.toFixed(1)} h8 M${x},${y0.toFixed(1)} V${y1.toFixed(1)}`, fill: 'none', stroke: INK, 'stroke-width': 1.5 }),
    LOOK.ink(x + 8 * m, o.at ?? (y0 + y1) / 2 + 4, words, { anchor: m < 0 ? 'end' : 'start', edge: LOOK.paper[0] }),
  ];
}
