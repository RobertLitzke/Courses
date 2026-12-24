// What lives in the dive's pore, at its true size and moving at its true
// speed: bacteria stuck and swimming, an amoeba and small flagellates that eat
// them, a nematode on its way through, flakes of clay, and specks that stand
// for sugar and ammonium. How many bacteria there are, and how far out they
// sit, comes from the model (core/rhizosphere.ts); see dive.ts.

import { makeRng } from 'didactics/rng';
import { crowd, SIZE, SPEED, total, valueAt, type Pore } from '../../core/rhizosphere';
import type { Ctx } from '../../../../../models/diagram-art/src/stage';
import { clayFlake, drawAmoeba, drawBacterium, drawFlagellate, drawNematode, drawSpeck, drawWorm } from './dive-bodies';
import { HAIRS, hairY, HAIR_HALF, inPore, outsideAir, PORE, rootAt, ROOT, toHair, TRACK } from './dive-place';

/** The water drawn is a slice this thick, in µm: about what a microscope has in focus. */
export const SLICE = 3;
const MOST = 0.075;

interface Stuck { x: number; y: number; turn: number; d: number; need: number; shown: number; gone: number; long: number }
interface Swimmer { x: number; y: number; turn: number; sweet: number; rest: number }
interface Mote { x: number; y: number; kind: 'sugar' | 'nitrogen'; age: number }
interface Hunter { x: number; y: number; turn: number; size: number; eaten: number; beat: number; shown: number }

export interface Camera { view: number; x: number; y: number; w: number; h: number }

const rng = makeRng(5);
const between = (a: number, b: number) => a + (b - a) * rng();
const wet = (x: number, y: number, room: number) => inPore(x, y) > room && outsideAir(x, y) > room && toHair(x, y).d > room && x > rootAt(y) + ROOT.half + room;

export function life(usual: Pore) {
  const herd = total(usual.grazers);
  // Every place a bacterium could sit, each with the crowding at which it is taken.
  const stuck: Stuck[] = [];
  const put = (x: number, y: number, turn: number) => {
    const d = Math.max(0, toHair(x, y).d);
    // Fewer places are kept farther out, where it never gets so crowded.
    const top = MOST * Math.exp(-d / 38) + 0.012;
    if (rng() * MOST < top) stuck.push({ x, y, turn, d, need: rng() * top, shown: 0, gone: 0, long: between(1.5, 2.5) });
  };
  const area = 4 * PORE.w * PORE.h;
  for (let i = 0; i < area * MOST; i++) {
    const [x, y] = [PORE.x + between(-1.25, 1.25) * PORE.w * 0.8, PORE.y + between(-1.25, 1.25) * PORE.h * 0.8];
    if (wet(x, y, 1.2)) put(x, y, rng() * 6.3);
  }
  // The dive's end, set by hand so that something is there to see.
  for (const [x, y, turn, need] of [[1.5, -1.45, 0.22, 0.001], [-0.9, 2.3, 1.1, 0.002], [4.6, 0.7, -0.6, 0.003], [-0.9, -2.15, 0.16, 0.0035]] as const) {
    for (let i = stuck.length - 1; i >= 0; i--) if (Math.hypot(stuck[i].x - x, stuck[i].y - y) < 2.4) stuck[i].need += 0.012;
    stuck.push({ x, y, turn, d: 2, need, shown: 0, gone: 0, long: 2 });
  }
  const first = stuck[stuck.length - 4];
  const flakes = [
    // A loose heap of them against the hair where the dive ends.
    ...([[-5.2, -1.2, 1.5, 0.5], [-4.7, 0.5, 1.2, 1.5], [-3.5, 1.35, 1.6, -0.2], [-2.7, -0.9, 1.1, 1.1], [-4.4, -0.5, 1.9, -0.5], [-3.7, -1.9, 1.7, 0.25], [-3.1, 0.35, 1.8, 0.45], [-2.2, 0.35, 0.8, -0.7]] as const).map(([x, y, size, turn], i) => ({ x, y, size, turn, seed: i * 5 + 3 })),
    ...Array.from({ length: 260 }, (_, i) => ({ x: PORE.x + between(-1, 1) * PORE.w, y: PORE.y + between(-1, 1) * PORE.h, size: between(0.6, 1.9), turn: rng() * 6, seed: i })).filter((f) => wet(f.x, f.y, 1)),
  ];
  const start = (): [number, number] => { for (;;) { const [x, y] = [between(-160, 260), between(-150, 90)]; if (wet(x, y, 6)) return [x, y]; } };
  const swimmers: Swimmer[] = Array.from({ length: 260 }, () => { const [x, y] = start(); return { x, y, turn: rng() * 6.3, sweet: 0, rest: 0 }; });
  Object.assign(swimmers[0], { x: 1.4, y: 1.1, turn: 2.8 });
  const amoebas: Hunter[] = [[24, 32, 0.9], [-66, -62, 0.76]].map(([x, y, k]) => ({ x, y, turn: rng() * 6, size: SIZE.amoeba.wide * k, eaten: 9, beat: rng() * 9, shown: 1 }));
  const flagellates: Hunter[] = [[-30, 30], [92, -40], [20, -52], [200, 40]].map(([x, y]) => ({ x, y, turn: rng() * 6, size: SIZE.flagellate.long, eaten: 2, beat: rng() * 9, shown: 1 }));
  const motes: Mote[] = [];
  let worm = 30_000;
  let nematode = 260;
  let clock = 0;
  let leak = 0;
  let last = 1;

  const emit = (x: number, y: number, kind: Mote['kind']) => { if (motes.length < 260) motes.push({ x, y, kind, age: 0 }); };

  /** Move everything on by `dt` seconds. `quick` is set while days go by, when bacteria come and go. */
  const move = (dt: number, p: Pore, sugar: boolean, grazers: boolean) => {
    clock += dt;
    // As many grazers in sight as the model says are left: the rest have starved or been taken.
    const left = total(p.grazers) / herd;
    last = Math.max(0, Math.min(1, last + (grazers && left > 0.12 ? dt : -dt) * 1.6));
    worm += SPEED.worm * dt;
    if (worm > 250_000) worm = -140_000;
    nematode -= SPEED.nematode * dt;
    if (nematode < TRACK.from) nematode = TRACK.to;
    // Run and tumble: a swimmer keeps its line for longer while the sugar rises.
    for (const s of swimmers) {
      const step = SPEED.bacterium * dt;
      const [nx, ny] = [s.x + Math.cos(s.turn) * step, s.y + Math.sin(s.turn) * step];
      if (!wet(nx, ny, 1)) { s.turn += between(1.5, 4.5); continue; }
      [s.x, s.y] = [nx, ny];
      const sweet = Math.log(valueAt(p.sugar, toHair(nx, ny).d) + 0.05);
      const rising = sweet - s.sweet;
      s.sweet = sweet;
      if (rng() < dt * (rising > 0.0004 ? 0.35 : 1.5)) s.turn += between(-1.9, 1.9);
      s.turn += between(-1, 1) * dt * 1.4;
    }
    for (const h of [...amoebas, ...flagellates]) {
      const small = h.size < 15;
      h.shown = last;
      h.beat += dt;
      if (!grazers || last < 0.05) continue;
      if (small || clock - Math.floor(clock) < dt) {
        // Toward the most crowded water it can feel.
        let best = -1;
        let want = h.turn;
        for (let i = 0; i < 5; i++) {
          const a = h.turn + between(-0.9, 0.9);
          const [x, y] = [h.x + Math.cos(a) * h.size, h.y + Math.sin(a) * h.size];
          const v = wet(x, y, h.size * 0.42) ? crowd(p, toHair(x, y).d) * between(0.6, 1.4) : -0.5;
          if (v > best) { best = v; want = a; }
        }
        h.turn += best < 0 ? (small ? 2.4 : 0.8) * between(0.6, 1) : (want - h.turn) * (small ? 0.2 : 0.6);
      }
      const step = (small ? SPEED.flagellate : SPEED.amoeba) * dt;
      const [x, y] = [h.x + Math.cos(h.turn) * step, h.y + Math.sin(h.turn) * step];
      if (wet(x, y, h.size * 0.36)) [h.x, h.y] = [x, y];
      else h.turn += 0.5;
    }
    // Eaten where a grazer passes; the place fills again as others divide.
    for (const s of stuck) {
      if (s.gone > 0) s.gone -= dt;
      if (last > 0.5) for (const h of [...amoebas, ...flagellates]) {
        const r = h.size * (h.size < 15 ? 0.45 : 0.52);
        if (Math.abs(s.x - h.x) < r && Math.abs(s.y - h.y) < r && s.shown > 0.4 && s.gone <= 0) { s.gone = between(5, 14); h.eaten = Math.min(16, h.eaten + 1); if (rng() < 0.7) emit(h.x + between(-6, 6), h.y + between(-6, 6), 'nitrogen'); }
      }
      const to = s.gone <= 0 && crowd(p, s.d) * SLICE > s.need ? 1 : 0;
      s.shown += Math.max(-dt * 2.5, Math.min(dt * 1.8, to - s.shown));
    }
    // Sugar out through the hairs' walls, ammonium back in.
    leak += dt * (sugar ? 46 : 0);
    while (leak > 1) {
      leak--;
      const h = HAIRS[rng() < 0.6 ? 0 : 1];
      const x = between(-230, 300);
      const s = rng() < 0.5 ? 1 : -1;
      const y = hairY(h, x) + s * (HAIR_HALF + 1);
      if (wet(x, y + s * 2, 0.5)) emit(x, y, 'sugar');
    }
    if (grazers && rng() < dt * 5 * Math.min(1, left) * last) { const h = amoebas[Math.floor(rng() * 2)]; emit(h.x + between(-9, 9), h.y + between(-9, 9), 'nitrogen'); }
    for (let i = motes.length - 1; i >= 0; i--) {
      const m = motes[i];
      m.age += dt;
      const near = toHair(m.x, m.y);
      const pull = m.kind === 'sugar' ? 7 * Math.exp(-m.age) : -13;
      m.x += between(-1, 1) * 42 * Math.sqrt(dt) * 0.36;
      m.y += near.up * pull * dt + between(-1, 1) * 42 * Math.sqrt(dt) * 0.36;
      if (m.age > (m.kind === 'sugar' ? 2.6 : 12) || (m.kind === 'nitrogen' && near.d < 0.6) || inPore(m.x, m.y) < 0) motes.splice(i, 1);
    }
  };

  // As it has been for months.
  for (const s of stuck) s.shown = crowd(usual, s.d) * SLICE > s.need ? 1 : 0;

  const paint = (c: Ctx, cam: Camera, p: Pore) => {
    const k = cam.w / cam.view;
    const X = (x: number) => cam.w / 2 + (x - cam.x) * k;
    const Y = (y: number) => cam.h / 2 - (y - cam.y) * k;
    const sees = (x: number, y: number, r: number) => { const [a, b, m] = [X(x), Y(y), r * k + 8]; return a > -m && a < cam.w + m && b > -m && b < cam.h + m; };
    if (cam.view > 9000) drawWorm(c, worm, X, Y, k);
    if (cam.view > 1600) return void drawNematode(c, nematode, X, Y, k, last);
    const fade = Math.min(1, (1600 - cam.view) / 700);
    if (k > 0.8) for (const f of flakes) if (sees(f.x, f.y, 2)) clayFlake(c, X(f.x), Y(f.y), f.size * k, f.turn, f.seed);
    if (k > 0.32) for (const m of motes) if (sees(m.x, m.y, 1)) drawSpeck(c, X(m.x), Y(m.y), m.kind, m.kind === 'sugar' ? Math.min(1, m.age * 4) * (1 - m.age / 2.6) : Math.min(1, m.age * 3), k);
    c.globalAlpha = fade;
    const lit = Math.min(1, valueAt(p.sugar, 0) / 0.6);
    for (const s of stuck) if (s.shown > 0.02 && sees(s.x, s.y, 2)) drawBacterium(c, X(s.x), Y(s.y), -s.turn, s.long * k * (0.4 + 0.6 * s.shown), k, { lit, near: Math.exp(-s.d / 30), wag: null, seed: s.need * 1e4 });
    const active = Math.round(swimmers.length * Math.min(1, crowd(p, 5) / 0.012 + 0.12) * Math.min(1, crowd(p, 5) / 0.0008));
    for (let i = 0; i < active; i++) { const s = swimmers[i]; if (sees(s.x, s.y, 6)) drawBacterium(c, X(s.x), Y(s.y), -s.turn, 2.1 * k, k, { lit, near: 0.5, wag: clock, seed: i }); }
    if (last > 0.01) {
      for (const h of flagellates) if (sees(h.x, h.y, 20)) drawFlagellate(c, X(h.x), Y(h.y), -h.turn, h.size * k, h.beat, h.eaten, last * fade);
      for (const h of amoebas) if (sees(h.x, h.y, 30)) drawAmoeba(c, X(h.x), Y(h.y), h.turn, h.size * k, h.beat, h.eaten, last * fade);
    }
    c.globalAlpha = 1;
    drawNematode(c, nematode, X, Y, k, last);
  };

  /** What is in the pore now, for the words. */
  const seen = () => ({ bacteria: stuck.reduce((n, s) => n + (s.shown > 0.5 ? 1 : 0), 0), amoeba: amoebas[0], nematode, worm, grazers: last > 0.5, first: first.shown > 0.5 });
  return { move, paint, seen };
}
