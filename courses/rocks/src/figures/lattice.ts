// Lesson 1, a marquee figure: diamond and graphite side by side, solid, under
// the same sideways push. The reader turns them, looks down on them and
// pushes. Strong bonds are pale lines and weak ones dashed orange, as in the
// prose ([[weak bonds|weak]]).
//
// Both are drawn from their real structures at one scale, in units of a
// diamond bond (0.154 nm). Diamond stands with a layer of its puckered
// hexagons flat, so that both crystals are stacked the same way up; every
// atom inside it has four neighbors. Graphite's sheets are 0.335 nm apart,
// with atoms 0.142 nm apart in a sheet, each sheet shifted on the one below
// (AB stacking). The push is in units where graphite's weak bonds give way
// at 1; diamond's strong ones would need something like a hundred times that,
// and the scale stops at 10.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import { stage, stir, type Ctx } from '../../../../models/diagram-art/src/stage';
import { CREAM, words } from '../../../../models/diagram-art/src/type';
import { figure, frame, slider } from './kit';

const W = 400;
const H = 290;
/** The two crystals' middles, and pixels to a bond length. */
const CENTERS = [88, 256] as const;
const CY = 164;
const UNIT = 26;
/** Half the height and width of the block cut from each crystal, in bond lengths. */
const HALF = 3.4;
const WIDE = 3.05;
/** The push graphite's weak bonds just hold. */
const HOLD = 1;

interface Atom { x: number; y: number }
interface Bond { a: number; b: number }

/** A honeycomb of atoms with bond length `b`, filling a box. */
export function honeycomb(x0: number, y0: number, w: number, h: number, b: number): { atoms: Atom[]; bonds: Bond[] } {
  const atoms: Atom[] = [];
  const dx = Math.sqrt(3) * b;
  for (let j = -1; j * 1.5 * b < h + b; j++) {
    for (let i = -1; i * dx < w + dx; i++) {
      const x = x0 + i * dx + (j % 2 ? dx / 2 : 0);
      const y = y0 + j * 1.5 * b;
      for (const a of [{ x, y }, { x, y: y + b }]) if (a.x >= x0 - 1 && a.x <= x0 + w + 1 && a.y >= y0 - 1 && a.y <= y0 + h + 1) atoms.push(a);
    }
  }
  const bonds: Bond[] = [];
  for (let i = 0; i < atoms.length; i++) {
    for (let k = i + 1; k < atoms.length; k++) {
      const d = Math.hypot(atoms[i].x - atoms[k].x, atoms[i].y - atoms[k].y);
      if (d < b * 1.05) bonds.push({ a: i, b: k });
    }
  }
  return { atoms, bonds };
}

/** How far each graphite sheet slides under a push, in bond lengths (sheet 0 is the bottom, held). */
export function graphiteSlide(push: number, sheet: number): number {
  return push <= HOLD ? 0 : (push - HOLD) * 0.1 * sheet;
}

export type V3 = [number, number, number];
interface Model {
  atoms: { at: V3; sheet: number }[];
  bonds: { a: number; b: number }[];
  /** Pairs held across the gap between sheets. */
  weak: [number, number][];
  sheets: boolean;
}

/** Join every pair of atoms `len` apart. */
function join(atoms: Model['atoms'], len: number): Model['bonds'] {
  const out: Model['bonds'] = [];
  atoms.forEach((p, a) => {
    for (let b = a + 1; b < atoms.length; b++) {
      const q = atoms[b].at;
      if (Math.abs(Math.hypot(p.at[0] - q[0], p.at[1] - q[1], p.at[2] - q[2]) - len) < 0.06) out.push({ a, b });
    }
  });
  return out;
}

/** Leave out atoms hanging on by one bond or none. */
function trim(m: Model, len: number): Model {
  const n = m.atoms.map(() => 0);
  for (const b of m.bonds) { n[b.a]++; n[b.b]++; }
  const atoms = m.atoms.filter((_, i) => n[i] > 1);
  return { ...m, atoms, bonds: join(atoms, len) };
}

/** A block of diamond, its body diagonal upright. */
export function diamondBlock(): Model {
  const a = 4 / Math.sqrt(3);
  const atoms: Model['atoms'] = [];
  const base = [[0, 0, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.5, 0.5, 0]];
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) for (let k = -4; k <= 4; k++) for (const b of base) for (const d of [0, 0.25]) {
    const [x, y, z] = [(i + b[0] + d) * a, (j + b[1] + d) * a, (k + b[2] + d) * a];
    const at: V3 = [(x - y) / Math.SQRT2, (x + y + z) / Math.sqrt(3) - 0.5, (x + y - 2 * z) / Math.sqrt(6)];
    if (Math.abs(at[1]) <= HALF && Math.hypot(at[0], at[2]) <= WIDE) atoms.push({ at, sheet: 0 });
  }
  const m: Model = { atoms, bonds: join(atoms, 1), weak: [], sheets: false };
  return trim(m, 1);
}

/** Four sheets of graphite, stacked. */
export function graphiteBlock(): Model {
  const len = 0.142 / 0.154;
  const gap = 0.335 / 0.154;
  const s3 = Math.sqrt(3);
  const atoms: Model['atoms'] = [];
  for (let sheet = 0; sheet < 4; sheet++) {
    const shift = sheet % 2 ? len : 0;
    for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) for (const b of [0, 1]) {
      const at: V3 = [s3 * len * (i + j / 2), (sheet - 1.5) * gap, 1.5 * len * j + b * len + shift - len / 2];
      if (Math.hypot(at[0], at[2]) <= WIDE) atoms.push({ at, sheet });
    }
  }
  const m = trim({ atoms, bonds: join(atoms, len), weak: [], sheets: true }, len);
  m.atoms.forEach((p, i) => m.atoms.forEach((q, k) => {
    if (q.sheet === p.sheet + 1 && Math.hypot(p.at[0] - q.at[0], p.at[2] - q.at[2]) < 0.05) m.weak.push([i, k]);
  }));
  return m;
}

const DIAMOND = diamondBlock();
const GRAPHITE = graphiteBlock();
/** One carbon atom near the front of the diamond, picked out in gold so its four bonds can be counted. */
const PICKED = DIAMOND.atoms.reduce((best, p, i, all) => {
  if (DIAMOND.bonds.filter((b) => b.a === i || b.b === i).length < 4) return best;
  const off = (v: V3) => Math.hypot(v[0], v[1] * 0.8, v[2] - WIDE * 0.7);
  return best < 0 || off(p.at) < off(all[best].at) ? i : best;
}, -1);

export const latticeFigure = figure(['compare'], (ctx, t) => {
  const art = stage(W, H, draw, 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  let push = 0;
  let turn = -24;
  let above = 14;
  const seen = { slid: false, held: false };

  /** An atom's or bond end's place on the page, and its depth (more is nearer). */
  function view(p: V3, cx: number): [number, number, number] {
    const [a, b] = [(turn * Math.PI) / 180, (above * Math.PI) / 180];
    const x = p[0] * Math.cos(a) + p[2] * Math.sin(a);
    const z = -p[0] * Math.sin(a) + p[2] * Math.cos(a);
    const y = p[1] * Math.cos(b) - z * Math.sin(b);
    return [cx + x * UNIT, CY - y * UNIT, z * Math.cos(b) + p[1] * Math.sin(b)];
  }

  function draw(c: Ctx): void {
    art.still(c, 'ground', (k) => {
      k.fillStyle = ramp(k, 0, 0, 0, H, [[0, '#17162b'], [0.55, '#33294a'], [1, '#1c1528']]);
      k.fillRect(0, 0, W, H);
      for (const cx of CENTERS) {
        glow(k, cx, CY - 8, 128, '#e9a56b', 0.3);
        glow(k, cx, CY + 92, 92, '#0c0914', 0.75, 0.24);
      }
    });
    crystal(c, DIAMOND, CENTERS[0]);
    crystal(c, GRAPHITE, CENTERS[1]);
  }

  function crystal(c: Ctx, m: Model, cx: number): void {
    // The push goes the way the page runs, however the crystal is turned.
    const a = (turn * Math.PI) / 180;
    const moved = m.atoms.map(({ at, sheet }): V3 => {
      const d = m.sheets ? graphiteSlide(push, sheet) : push * 0.012 * (at[1] / HALF + 1);
      return [at[0] + d * Math.cos(a), at[1], at[2] + d * Math.sin(a)];
    });
    const seenAt = moved.map((p) => view(p, cx));
    const near = (z: number) => Math.max(0, Math.min(1, (z + HALF * 1.25) / (HALF * 2.5)));
    const things: { z: number; draw: () => void }[] = [];
    for (const b of m.bonds) {
      const [p, q] = [seenAt[b.a], seenAt[b.b]];
      const z = (p[2] + q[2]) / 2;
      const n = near(z);
      const gold = !m.sheets && (b.a === PICKED || b.b === PICKED);
      things.push({ z: z - 0.05 + (gold ? 0.6 : 0), draw: () => {
        c.lineCap = 'round';
        for (const [w, color] of [[5, mix('#241d38', '#120e1c', n)], [gold ? 4 : 2.8, gold ? '#ffb84d' : mix('#7d73a0', '#ffe9c8', n)]] as const) {
          c.strokeStyle = color;
          c.lineWidth = w * (0.72 + 0.4 * n);
          c.beginPath();
          c.moveTo(p[0], p[1]);
          c.lineTo(q[0], q[1]);
          c.stroke();
        }
      } });
    }
    if (m.sheets && push <= HOLD) {
      for (const [i, j] of m.weak) {
        const [p, q] = [seenAt[i], seenAt[j]];
        const z = (p[2] + q[2]) / 2;
        things.push({ z, draw: () => {
          c.strokeStyle = fade('#ff9a4d', 0.35 + 0.65 * near(z));
          c.lineWidth = 1.7;
          c.setLineDash([2.5, 3.5]);
          c.beginPath();
          c.moveTo(p[0], p[1]);
          c.lineTo(q[0], q[1]);
          c.stroke();
          c.setLineDash([]);
        } });
      }
    }
    seenAt.forEach((p, i) => {
      const gold = !m.sheets && i === PICKED;
      const n = near(p[2]);
      const r = 5 + 2.6 * n;
      things.push({ z: p[2] + (gold ? 0.6 : 0), draw: () => {
        const light = c.createRadialGradient(p[0] - r * 0.35, p[1] - r * 0.45, r * 0.1, p[0], p[1], r);
        light.addColorStop(0, mix('#8f86ad', '#fff3dc', n));
        light.addColorStop(0.35, gold ? '#ffb84d' : mix('#5f567f', '#b8acc0', n));
        light.addColorStop(1, mix('#262039', '#3a3148', n));
        c.fillStyle = light;
        c.beginPath();
        c.arc(p[0], p[1], r, 0, Math.PI * 2);
        c.fill();
      } });
    });
    things.sort((p, q) => p.z - q.z).forEach((x) => x.draw());
  }

  const label = () => {
    const slid = push > HOLD;
    const parts: SVGElement[] = [];
    [['Diamond', push === 0 ? '4 strong bonds an atom' : 'holds'], ['Graphite', push === 0 ? 'weak between sheets' : slid ? 'slides' : 'holds']].forEach(([name, says], i) => {
      const cx = CENTERS[i];
      parts.push(words(cx, 23, name, { as: 'title', anchor: 'middle' }),
        words(cx, 40, says, { as: 'note', anchor: 'middle', color: push === 0 ? CREAM : i === 1 && slid ? '#ffb070' : '#a9dcb8' }));
      if (push > 0) {
        const len = 12 + push * 4.2;
        const x0 = cx - 80;
        parts.push(svg('path', { d: `M${x0},58 h${len} m0,-6 l9,6 l-9,6 z`, stroke: '#ffd27a', fill: '#ffd27a', 'stroke-width': 4, 'stroke-linejoin': 'round' }));
      }
      parts.push(svg('path', { d: `M${cx - 66},${H - 20} h132`, stroke: '#8d7f9c', 'stroke-width': 3, 'stroke-linecap': 'round' }));
    });
    parts.push(words(W / 2, H - 6, 'bottom held still', { as: 'note', anchor: 'middle', color: '#cdbfd6' }));
    redraw(g, ...parts);
  };

  const paint = () => {
    art.paint();
    label();
    f.readout.textContent = push === 0
      ? 'Each atom in diamond, like the gold one, holds four others. In graphite the strong bonds stay inside a sheet. Turn the crystals, then push their tops sideways.'
      : push <= HOLD
        ? 'A gentle push. The weak orange bonds between graphite’s sheets are straining but still hold.'
        : push < 10
          ? 'The weak bonds have let go and graphite’s sheets slide over one another, each one whole. A pencil leaves sheets like these on the paper. The same push hardly bends diamond.'
          : 'Ten times the push that made graphite slide, and diamond has not broken a single bond. No layer in it is free to slide.';
    if (push > HOLD) seen.slid = true;
    if (push >= 10) seen.held = true;
    if (seen.slid && seen.held) t.done();
  };

  const ps = slider('Sideways push', { min: 0, max: 10, step: 0.5, value: 0, show: (v) => (v === 0 ? 'none' : v <= HOLD ? 'gentle' : v < 5 ? 'firm' : v < 10 ? 'hard' : 'as hard as it goes'), onInput: (v) => { push = v; paint(); }, color: 'you' });
  const ts = slider('Turn', { min: -180, max: 180, step: 1, value: turn, show: (v) => `${v}°`, onInput: (v) => { turn = v; paint(); } });
  const vs = slider('Look from', { min: 0, max: 90, step: 1, value: above, show: (v) => (v < 6 ? 'the side' : v < 60 ? 'a little above' : v < 84 ? 'high above' : 'straight above'), onInput: (v) => { above = v; paint(); } });
  f.controls.append(ps.node, ts.node, vs.node);

  // A finger turns them both; an up or down drag still scrolls the page.
  art.node.style.touchAction = 'pan-y';
  art.node.style.cursor = 'grab';
  let from: { x: number; turn: number } | undefined;
  let touched = false;
  art.node.addEventListener('pointerdown', (e) => {
    from = { x: e.clientX, turn };
    touched = true;
    art.node.setPointerCapture?.(e.pointerId);
  });
  art.node.addEventListener('pointermove', (e) => {
    if (!from) return;
    const v = Math.round(from.turn + (e.clientX - from.x) * 0.6);
    ts.set(((((v + 180) % 360) + 360) % 360) - 180);
  });
  for (const end of ['pointerup', 'pointercancel'] as const) art.node.addEventListener(end, () => { from = undefined; });
  f.controls.addEventListener('pointerdown', () => { touched = true; });
  // Both turn a little by themselves when they first come on screen, which shows they are solid and can be turned.
  stir(art.node, ctx, (dt) => {
    if (touched) return;
    turn += dt * 14;
    ts.input.value = String(Math.round(turn));
    art.flow();
  }, 2);
  paint();
  return f.node;
});
