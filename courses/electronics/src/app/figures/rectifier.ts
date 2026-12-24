// Lesson 7's two diode circuits on a scope: a rectifier with its reservoir
// capacitor, and a pair of diodes clipping a signal.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import type { DiodeKind, Part } from 'circuit-kit/parts';
import { simulate } from 'circuit-kit/sim';
import { solve } from 'circuit-kit/solve';
import { wire } from '../circuit/build';
import { schematic } from '../circuit/schematic';
import { si, volts } from '../circuit/units';
import { chipRow } from './chips';
import { NAMES } from './diodes';
import { guess } from './guess';
import { animate, COL, figure } from './kit';
import { deep, INK, LOOK } from './look';
import { capture, height, scope } from './scope';

const IN = '#5b9bd5';

// ---------------------------------------------------------------------------
// A rectifier: AC in, a diode, and a reservoir capacitor.

const WINDOW_RECT = 0.06;
/** How many times slower than life the circuit runs, so each filling of the capacitor can be seen. */
const SLOW_RECT = 50;
const RESERVOIRS = [0, 10e-6, 100e-6, 1000e-6];

export const rectifierFigure = figure(['smooth'], (ctx, t) => {
  const show = (v: number) => (v >= 1e-3 ? '1000 µF' : si(v, 'F'));
  const f = LOOK.frame(400, 304, 4);
  const ac = { id: 'ac', kind: 'source' as const, a: 'in', b: 'gnd', volts: 0, wave: { shape: 'sine' as const, amp: 12, hz: 50 } };
  const lead = wire('lead', 'in', 'top');
  const d = { id: 'd', kind: 'diode' as const, a: 'top', b: 'out', model: 'silicon' as DiodeKind };
  const cap = { id: 'cap', kind: 'capacitor' as const, a: 'out', b: 'cb', farads: 1e-12 };
  const cw = wire('cw', 'cb', 'gnd');
  const rail = wire('rail', 'out', 'far');
  const load = { id: 'load', kind: 'resistor' as const, a: 'far', b: 'lb', ohms: 1000 };
  const lw = wire('lw', 'lb', 'gnd');
  const parts: Part[] = [ac, lead, d, cap, cw, rail, load, lw];
  let picked = 0;
  const holder = svg('g');
  let sch = schematic(ctx, [], { topVolts: 12, typicalAmps: 0.01 });
  /** Without a capacitor, none is drawn. */
  const build = () => {
    sch = schematic(ctx, [
      { part: ac, path: [[40, 78], [40, 128]], tag: '12 V AC', tagSide: 'left' },
      { part: lead, path: [[40, 78], [40, 34]] },
      { part: d, path: [[40, 34], [190, 34]], tag: 'Diode', tagSide: 'left' },
      ...(picked ? [{ part: cap, path: [[190, 34], [190, 128]] as [number, number][], tag: `C ${show(picked)}`, tagSide: 'left' as const }] : []),
      { part: load, path: [[320, 34], [320, 128]], tag: '1 kΩ', tagSide: 'left' },
      { part: rail, path: [[190, 34], [320, 34]] },
    ], { topVolts: 12, typicalAmps: 0.01, grounds: [[40, 128], ...(picked ? [[190, 128]] as [number, number][] : []), [320, 128]] });
    holder.replaceChildren(sch.node);
  };
  const scr = scope({ x: 4, y: 162, w: 388, h: 136, vmin: -14, vmax: 14, window: WINDOW_RECT, rows: 14 });
  f.svg.append(holder, LOOK.soft(346, 102, 'load'), scr.node);
  let done = false;

  let sim = simulate(parts);
  const paint = () => {
    cap.farads = picked || 1e-12;
    const [vin, vout] = capture(parts, [(s) => s.v.in, (s) => s.v.out], { window: WINDOW_RECT, n: 240, settle: 0.1 });
    scr.draw([{ volts: vout, colour: COL.voltage, label: 'out' }, { volts: vin, colour: IN, ghost: true, label: 'in' }]);
    build();
    // The circuit beside it runs slowed down, from once the capacitor has filled.
    sim = simulate(parts);
    sim.step(0.1, 400);
    sch.show(sim.now);
    const tail = vout.slice(80);
    const ripple = Math.max(...tail) - Math.min(...tail);
    const [hi, lo] = [Math.max(...tail), Math.min(...tail)];
    redraw(scr.over, ...(picked ? height(scr.X(0.94), scr.Y(hi), scr.Y(lo), `ripple ${volts(ripple)}`, { side: 'left', at: scr.Y(lo) + 21 }) : []));
    f.readout.textContent = !picked
      ? `The diode passes only the forward half of each wave, minus its 0.7 V drop, leaving bumps of DC that peak at ${volts(Math.max(...vout))} with nothing between them. Add a reservoir capacitor.`
      : `The capacitor fills at each peak and feeds the load between them, so the output only sags by ${volts(ripple)} before the next peak tops it up. ` + (ripple < 0.5 ? 'The ripple is under 0.5 V, smooth enough to run a circuit.' : 'There is still a lot of ripple; a larger capacitor will hold the voltage up longer between peaks.');
    if (picked && ripple < 0.5 && !done) {
      done = true;
      t.done();
    }
  };
  f.controls.append(chipRow(RESERVOIRS, (v) => (v ? show(v) : 'No capacitor'), () => picked, (v) => { picked = v; paint(); }));
  paint();
  animate(f.svg, ctx, (dt) => {
    sch.show(sim.step(dt / SLOW_RECT, 2));
  });
  return f.node;
});

// ---------------------------------------------------------------------------
// Clipping: two diodes back to back across a signal.

const WINDOW_CLIP = 0.01;
const SLOW_CLIP = 200;

export const clipperFigure = figure(['clip'], (ctx, t) => {
  const f = LOOK.frame(400, 304, 5);
  const sig = { id: 'sig', kind: 'source' as const, a: 'in', b: 'gnd', volts: 0, wave: { shape: 'sine' as const, amp: 3, hz: 200 } };
  const lead = wire('lead', 'in', 'top');
  const r = { id: 'r', kind: 'resistor' as const, a: 'top', b: 'out', ohms: 10000 };
  const up: Extract<Part, { kind: 'diode' }> = { id: 'up', kind: 'diode', a: 'out', b: 'gnd', model: 'silicon' };
  const down: Extract<Part, { kind: 'diode' }> = { id: 'down', kind: 'diode', a: 'dn', b: 'out', model: 'silicon' };
  const wd = wire('wd', 'gnd', 'dn');
  const parts: Part[] = [sig, lead, r, up, down, wd];
  const sch = schematic(ctx, [
    { part: sig, path: [[40, 78], [40, 128]], tag: 'Signal', tagSide: 'left' },
    { part: lead, path: [[40, 78], [40, 34]] },
    { part: r, path: [[40, 34], [180, 34]], tag: '10 kΩ', tagSide: 'left' },
    { part: up, path: [[180, 34], [180, 128]] },
    { part: down, path: [[260, 128], [260, 34], [180, 34]] },
    { part: wd, path: [[180, 128], [260, 128]] },
  ], { topVolts: 3, typicalAmps: 0.0003, grounds: [[40, 128], [180, 128]] });
  const scr = scope({ x: 4, y: 162, w: 388, h: 136, vmin: -4, vmax: 4, window: WINDOW_CLIP });
  f.svg.append(sch.node, scr.node, LOOK.soft(284, 78, 'two diodes,'), LOOK.soft(284, 93, 'opposite ways'), LOOK.ink(222, 22, 'out', { anchor: 'middle', color: deep('voltage') }));
  let guessed = false;
  let fresh = false;
  const tried = new Set<DiodeKind>();

  const paint = () => {
    if (!guessed) {
      scr.hide('Guess first');
      f.readout.textContent = 'A signal swinging 3 V each way, through a resistor, with two silicon diodes across the output: one pointing down to ground, one pointing up from it.';
      return;
    }
    scr.hide(null);
    const [vin, vout] = capture(parts, [(s) => s.v.in, (s) => s.v.out], { window: WINDOW_CLIP, n: 240 });
    scr.draw([{ volts: vout, colour: COL.voltage, label: 'out' }, { volts: vin, colour: IN, ghost: true, label: 'in' }]);
    const cut = Math.max(...vout);
    redraw(scr.over, ...[cut, -cut].map((v) => svg('path', { d: `M${scr.X(0)},${scr.Y(v)} H${scr.X(1)}`, stroke: INK, 'stroke-width': 1.3, 'stroke-dasharray': '3 3' })),
      LOOK.ink(scr.X(0.27), scr.Y(cut) - 6, `cut at ${volts(cut)}`, { edge: LOOK.paper[0] }));
    tried.add(up.model as DiodeKind);
    f.readout.textContent =
      (fresh ? `${q.reply()} ` : '') +
      `${NAMES[up.model as DiodeKind]} diodes: the output stops at about ${volts(Math.max(...vout))} each way, wherever the diodes reach their knee, and the rest of the wave drops across the resistor. ` +
      (tried.size < 3 ? 'Try the other kinds.' : 'Lower knees clip harder and sooner; higher knees let more through, louder.');
    fresh = false;
    if (tried.size >= 3) t.done();
  };
  const q = guess({
    question: 'What comes out?',
    options: ['The wave, cut flat at under a volt each way', 'The same wave, smaller', 'Only the top half'],
    answer: 0,
    replies: [
      'Right: once the wave passes a diode’s knee, that diode conducts and holds it there, so both peaks are cut flat at under a volt.',
      'A resistor divider scales the whole wave down, whereas diodes clamp the peaks once the signal reaches their knee.',
      'A single diode clips only one half of the wave; the second diode, facing the opposite way, clips the other half too.',
    ],
    onLock: () => {
      guessed = fresh = true;
      kinds.style.display = '';
      paint();
    },
  });
  const kinds = chipRow<DiodeKind>(['silicon', 'germanium', 'led-red'], (m) => NAMES[m], () => up.model as DiodeKind, (m) => { up.model = down.model = m; paint(); });
  kinds.style.display = 'none';
  f.controls.append(q.node, kinds);
  let now = 0;
  animate(f.svg, ctx, (dt) => {
    if (!guessed) return;
    now += dt / SLOW_CLIP;
    sch.show(solve(parts, { t: now }));
  });
  sch.show(solve(parts));
  paint();
  return f.node;
});
