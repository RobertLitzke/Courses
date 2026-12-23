// Lesson 19, One hand, many notes: what an arpeggiator does with a held chord,
// drawn as a piano roll. The chord (C, E, G, played in the order G, C, E) is
// held for a bar; each step lights one note. Mode orders them, octaves repeat
// the pattern higher, rate sets how many steps fit in the bar.
//
// For: working out what each setting does to the same three held keys: which
// key comes next, how high the pattern climbs, and how fast it goes.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { arpPick, arpSequence } from '../core/arp';
import { ARP_MODE } from '../core/params';
import { COL, figure, pills, slider } from './kit';
import { group, LOOK, TONE } from './look';
import { rule } from './parts';

const W = 400;
const H = 268;
const X0 = 52;
const X1 = 382;
const TOP = 30;
const BOT = 232;
/** Semitones above C3, in the order the keys went down. */
const PLAYED = [7, 0, 4];
const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const MODES = [
  { id: ARP_MODE.up, name: 'Up' },
  { id: ARP_MODE.down, name: 'Down' },
  { id: ARP_MODE.order, name: 'Order' },
  { id: ARP_MODE.random, name: 'Random' },
];
const RATES = [
  { steps: 4, name: '1/4' },
  { steps: 8, name: '1/8' },
  { steps: 16, name: '1/16' },
];

export const rollFigure = figure(['roll-done'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let mode = 0;
  let octaves = 1;
  let rate = 1;
  /** The note at a step. Random's draw can miss the list (core/arp); then the next draw is shown. */
  const pickAt = (seq: number[], m: number, i: number): number => {
    for (let seed = 3; seed < 40; seed++) {
      const n: number | undefined = arpPick(seq, m, i, seed);
      if (n !== undefined) return n;
    }
    return seq[0];
  };
  const modesSeen = new Set<number>();

  const paint = () => {
    const m = MODES[mode].id;
    const seq = arpSequence(PLAYED, m, octaves);
    const steps = RATES[rate].steps;
    const span = 12 * octaves + 1;
    const row = (BOT - TOP) / span;
    const y = (semi: number) => BOT - (semi + 1) * row;
    const w = (X1 - X0) / steps;
    const lit = Array.from({ length: steps }, (_, i) => pickAt(seq, m, i));
    const rows: SVGElement[] = [];
    for (let k = 0; k < octaves; k++) {
      for (const p of PLAYED) {
        const semi = p + 12 * k;
        const mid = y(semi) + row / 2;
        const thick = Math.max(row, 9);
        rows.push(svg('rect', { x: X0, y: mid - thick / 2, width: X1 - X0, height: thick, fill: k ? TONE.soft : COL.filter, opacity: k ? 0.09 : 0.17 }));
        rows.push((k ? LOOK.soft : LOOK.ink)(X0 - 7, mid + 4, `${NAMES[semi % 12]}${3 + Math.floor(semi / 12)}`, { anchor: 'end' }));
      }
    }
    const tall = Math.min(14, Math.max(9, row - 1));
    // The order the notes come in, as a faint line through them.
    const way = lit.map((semi, i) => `${i ? 'L' : 'M'}${(X0 + (i + 0.27) * w).toFixed(1)},${(y(semi) + row / 2).toFixed(1)}`).join('');
    redraw(g,
      group(X0, 14, X1 - X0, `One bar, ${steps} steps`),
      svg('rect', { x: X0, y: TOP - 2, width: X1 - X0, height: BOT - TOP + 2, fill: '#ffffff', opacity: 0.4 }),
      ...rows,
      ...Array.from({ length: steps + 1 }, (_, i) => rule(X0 + i * w, TOP - 2, X0 + i * w, BOT, TONE.soft, i % (steps / 4) === 0 ? 1.2 : 0.7, '', i % (steps / 4) === 0 ? 0.55 : 0.28)),
      svg('path', { d: way, fill: 'none', stroke: COL.filter, 'stroke-width': 1.2, opacity: 0.45 }),
      ...lit.map((semi, i) => svg('rect', { x: (X0 + i * w + 1).toFixed(1), y: (y(semi) + row / 2 - tall / 2).toFixed(1), width: Math.max(6, w * 0.54).toFixed(1), height: tall, fill: COL.filter })),
      rule(X0, BOT, X1, BOT),
      LOOK.soft(X0, BOT + 17, 'purple rows: the keys held, pressed G, C, E'),
      ...(octaves > 1 ? [LOOK.soft(X0, BOT + 31, 'gray rows: the same keys, octaves higher')] : []),
    );
    const names = seq.slice(0, 6).map((s) => NAMES[s % 12]).join(' ');
    f.readout.textContent =
      m === ARP_MODE.random
        ? `Random: each step picks any held note${octaves > 1 ? ' in any of the octaves' : ''}, so the pattern never settles.`
        : `${MODES[mode].name}: ${names}${seq.length > 6 ? ' …' : ''}, then round again${octaves > 1 ? `, across ${octaves} octaves` : ''}.`;
    modesSeen.add(mode);
    if (modesSeen.size >= 3 && octaves >= 2) t.done();
  };
  const sm = pills('Mode', { options: MODES.map((m) => m.name), value: mode, onInput: (v) => { mode = v; paint(); }, color: 'filter' });
  const so = slider('Octaves', 1, 3, 1, octaves, (v) => String(v), (v) => { octaves = v; paint(); }, 'filter');
  const sr = slider('Rate', 0, RATES.length - 1, 1, rate, (v) => RATES[v].name, (v) => { rate = v; paint(); }, 'filter');
  f.controls.append(sm.node, so.node, sr.node);
  paint();
  return f.node;
});
