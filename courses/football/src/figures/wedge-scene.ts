// The flying wedge as a painted scene, a marquee figure: a November field in
// Springfield, seen from behind Harvard, from behind Yale's line, or from
// above. The players run the same paths as the play's data
// (plays/wedge.ts), and the camera follows the runner. Over the scene, two
// bars compare the momentum of Harvard's ten running men with that of Yale's
// front seven: mass times speed toward the other side, every man taken as
// 170 pounds, the speeds measured from the paths.
//
// Harvard wears crimson and Yale blue, as they did.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { pills, type FigureContext } from 'didactics/figure';
import { positions } from 'playboard/draw';
import { ballAt, firstMoment, type Play } from 'playboard/play';
import type { Scene } from 'playboard/tilt';
import { fade, glow, land, mix, ramp, wander } from '../../../../models/diagram-art/src/paint';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { stage, type Ctx } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { makeRng } from 'didactics/rng';
import { COL } from './kit';

const W = 400;
const H = 300;
const HARVARD = '#a3223a';
const YALE = '#2c5aa8';

type V3 = [number, number, number];
/** Where the eye is and what it looks at, in yards (across, up the field, and up), and the lens: pixels to a yard, one yard from the eye. */
interface Shot { eye: V3; look: V3; lens: number }

/** The three places to stand, given how far up the field the runner is and how far across. */
const SHOTS: ((run: number, x: number) => Shot)[] = [
  // It starts far enough back to take in both groups, and closes up as they fold together.
  (y, x) => { const at = Math.min(y, 7); const back = 21 - 6 * Math.max(0, Math.min(1, (y + 20) / 18)); const over = y > -8 ? x * 0.8 * Math.min(1, (y + 8) / 8) : 0; return { eye: [over, at - back * 0.86, back * 0.86], look: [over, at + 0.8 + (back - 15) * 0.75, 0], lens: 310 }; },
  (y) => ({ eye: [2, 38, 8], look: [-0.5, Math.min(7, y * 0.4 + 3), 1.4], lens: 400 }),
  // Overhead takes in everyone, clear of the bars, and comes down as the two sides close.
  (y) => { const k = Math.max(0, Math.min(1, (y + 21) / 28)); const yard = 5.3 + 3.7 * k; const mid = 0.5 + 11.5 * k - 32 / yard; const up = 400 / yard; return { eye: [0, mid - up * 0.06, up], look: [0, mid, 0], lens: 400 }; },
];

interface Eye {
  see: (x: number, y: number, z: number) => [number, number, number] | undefined;
  horizon: number;
  turn: number;
}

function eyeOf({ eye, look, lens: F }: Shot): Eye {
  const [dx, dy, dz] = [look[0] - eye[0], look[1] - eye[1], look[2] - eye[2]];
  const yaw = Math.atan2(dx, dy);
  const pitch = Math.atan2(dz, Math.hypot(dx, dy));
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  const mid = 148;
  return {
    turn: yaw,
    horizon: mid + F * Math.tan(pitch),
    see: (x, y, z) => {
      const [a, b, c] = [x - eye[0], y - eye[1], z - eye[2]];
      const across = a * cy - b * sy;
      const ahead = a * sy + b * cy;
      const deep = ahead * cp + c * sp;
      const up = -ahead * sp + c * cp;
      return deep < 1.5 ? undefined : [W / 2 + (F * across) / deep, mid - (F * up) / deep, F / deep];
    },
  };
}

const WEDGE = ['P', 'L1', 'R1', 'L2', 'R2', 'L3', 'R3', 'L4', 'R4'];
const RUNNERS = [...WEDGE, 'B'];
const FRONT = ['Y1', 'Y2', 'Y3', 'Y4', 'Y5', 'Y6', 'Y7'];
const MPH = 2.045;

/**
 * Where everyone is, for this scene. The play's own paths let the runner out
 * ahead of his blockers at the end, which reads well on a flat board; here the
 * wedge keeps driving behind him and pushes the front of Yale's line back.
 */
export function field(play: Play, t: number): Map<string, [number, number]> {
  const pos = positions(play, t);
  const k = Math.max(0, Math.min(1, (t - 0.9) / 2.4));
  const on = k * k * (3 - 2 * k);
  for (const id of WEDGE) pos.set(id, [pos.get(id)![0], pos.get(id)![1] + 4.6 * on]);
  for (const id of ['Y2', 'Y3', 'Y4', 'Y5', 'Y6']) pos.set(id, [pos.get(id)![0] * (1 + 0.25 * on), pos.get(id)![1] + 2.4 * on]);
  // Yale's front gets going from a standstill, holds one speed to the contact, and is stopped there.
  if (t > 0) {
    const pace = (u: number) => u - 0.15 * (1 - Math.exp(-u / 0.15));
    const [start, hit] = [positions(play, 0), positions(play, 0.9)];
    const SHORT = 0.85;
    for (const id of FRONT) {
      const [x, y] = pos.get(id)!;
      const y0 = start.get(id)![1];
      pos.set(id, [x, t < 0.9 ? y0 + ((hit.get(id)![1] + SHORT - y0) * pace(t / 0.9)) / pace(1) : y + SHORT * Math.max(0, Math.min(1, (2.8 - t) / 1.6))]);
    }
  }
  return pos;
}

/** Who goes down in the pile, and when. */
const FALLS: Record<string, number> = { Y3: 1.5, L1: 1.8, Y4: 2.0, P: 2.3, Y5: 2.4, R1: 2.6, Y2: 2.7, B: 3.0, Y10: 3.05, L2: 3.1 };

/** The average speed of some players toward the other side at `t`, in miles an hour. */
export function charge(play: Play, ids: readonly string[], t: number, way: 1 | -1): number {
  const a = Math.max(firstMoment(play), t - 0.08);
  const b = Math.min(play.duration, t + 0.08);
  const [p, q] = [field(play, a), field(play, b)];
  return (ids.reduce((s, id) => s + Math.max(0, (way * (q.get(id)![1] - p.get(id)![1])) / (b - a)), 0) / ids.length) * MPH;
}

export function wedgeScene(play: Play, _ctx: FigureContext): Scene {
  let t = firstMoment(play);
  const HIT = [charge(play, RUNNERS, 0.9, 1), charge(play, FRONT, 0.9, -1)];
  let from = 0;
  let to = 0;
  let k = 1;
  const g = svg('g');
  const art = stage(W, H, draw, 0.55);
  art.svg.append(g);

  function shot(): Shot {
    const [x, run] = field(play, t).get('B')!;
    const [a, b] = [SHOTS[from](run, x), SHOTS[to](run, x)];
    const e = k * k * (3 - 2 * k);
    // From one end to the other the eye swings round over the top.
    const swing = Math.sin(Math.PI * k) * (from !== to ? 16 : 0);
    const lerp = (p: V3, q: V3): V3 => [0, 1, 2].map((i) => p[i] + (q[i] - p[i]) * e) as V3;
    const eye = lerp(a.eye, b.eye);
    return { eye: [eye[0] + swing * 0.4, eye[1], eye[2] + swing], look: lerp(a.look, b.look), lens: a.lens + (b.lens - a.lens) * e };
  }

  function draw(c: Ctx): void {
    const eye = eyeOf(shot());
    ground(c, eye);
    design(c, eye);
    players(c, eye);
  }

  function ground(c: Ctx, eye: Eye): void {
    const hz = eye.horizon;
    c.fillStyle = ramp(c, 0, Math.min(hz, 0), 0, Math.max(hz, 1), [[0, '#3a3958'], [0.55, '#8b6f86'], [1, '#e9b98d']]);
    c.fillRect(0, 0, W, Math.max(0, hz + 1));
    if (hz > -40) {
      // Low sun behind a line of elms, and the crowd standing along the ropes.
      glow(c, W * 0.72 - Math.cos(eye.turn) * 60, hz - 4, 130, '#ffd9a0', 0.55, 0.5);
      const rng = makeRng(eye.turn > 1.5 ? 31 : 12);
      c.fillStyle = '#5b4a63';
      for (let x = -10; x < W + 12; x += 7 + rng() * 9) {
        const r = 7 + rng() * 8;
        c.beginPath();
        c.ellipse(x, hz - 4 - r * 0.55, r * 1.05, r, 0, 0, Math.PI * 2);
        c.fill();
      }
      const roofs = wander(eye.turn > 1.5 ? 5 : 12, 9, 0.9);
      land(c, 0, W, (x) => hz - 7 - roofs(x) * 1.8, hz + 3, '#33283f', 2);
      for (let i = 0; i < 260; i++) {
        c.fillStyle = mix(['#d9a88a', '#7c3a45', '#3d4d78', '#cfc0b4'][i % 4], '#33283f', 0.35 + rng() * 0.3);
        c.fillRect(rng() * W, hz - 8 + rng() * 6, 2, 2.2);
      }
    }
    const top = Math.max(0, hz);
    c.fillStyle = ramp(c, 0, top, 0, H, [[0, '#7d7f56'], [0.25, '#5d7450'], [1, '#33513f']]);
    c.fillRect(0, top, W, H - top);
    // Worn strips and chalk, every five yards.
    const strip = (pts: V3[], fill: string) => {
      const at = pts.map((p) => eye.see(...p));
      if (at.some((p) => !p)) return;
      c.fillStyle = fill;
      c.beginPath();
      at.forEach((p, i) => (i ? c.lineTo(p![0], p![1]) : c.moveTo(p![0], p![1])));
      c.fill();
    };
    for (let y = -70; y < 90; y += 10) strip([[-27, y, 0], [27, y, 0], [27, y + 5, 0], [-27, y + 5, 0]], 'rgba(255, 236, 180, 0.07)');
    const chalk = (p: V3, q: V3, wide = 0.11) => {
      const long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const [nx, ny] = [(-(q[1] - p[1]) / long) * wide, ((q[0] - p[0]) / long) * wide];
      strip([[p[0] + nx, p[1] + ny, 0], [q[0] + nx, q[1] + ny, 0], [q[0] - nx, q[1] - ny, 0], [p[0] - nx, p[1] - ny, 0]], 'rgba(255, 250, 235, 0.5)');
    };
    for (let y = -70; y <= 90; y += 5) for (let x = -26.7; x < 26; x += 13.35) chalk([x, y, 0], [x + 13.35, y, 0]);
    for (const x of [-26.7, 26.7]) for (let y = -70; y < 90; y += 10) chalk([x, y, 0], [x, y + 10, 0], 0.16);
    const shade = c.createRadialGradient(W / 2, H * 0.62, 90, W / 2, H * 0.62, 290);
    shade.addColorStop(0, 'rgba(18, 14, 30, 0)');
    shade.addColorStop(1, 'rgba(18, 14, 30, 0.6)');
    c.fillStyle = shade;
    c.fillRect(0, 0, W, H);
  }

  // Every Harvard man's run, chalked on the grass: faint where he has still to go, bright where he has been.
  const runs = play.players.filter((p) => p.side === 'offense').map((p) => ({ id: p.id, at: Array.from({ length: 61 }, (_, i): [number, number, number] => {
    const when = firstMoment(play) + ((play.duration - firstMoment(play)) * i) / 60;
    return [...field(play, when).get(p.id)!, when];
  }) }));
  function design(c: Ctx, eye: Eye): void {
    // The V itself, laid on the ground while it holds.
    const now = field(play, t);
    const shown = Math.max(0, Math.min(1, (t + 0.9) / 0.6)) * Math.max(0, Math.min(1, (2.4 - t) / 0.5));
    if (shown > 0) {
      const v = ['L4', 'L3', 'L2', 'L1', 'P', 'R1', 'R2', 'R3', 'R4'].map((id) => eye.see(...now.get(id)!, 0));
      if (v.every(Boolean)) {
        c.fillStyle = `rgba(255, 196, 120, ${0.3 * shown})`;
        c.beginPath();
        v.forEach((p, i) => (i ? c.lineTo(p![0], p![1]) : c.moveTo(p![0], p![1])));
        c.closePath();
        c.fill();
      }
    }
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (const r of runs) {
      const color = r.id === 'B' ? '#ffd27a' : '#fff6e2';
      const line = (pts: typeof r.at, alpha: number, wide: number) => {
        c.strokeStyle = fade(color, alpha);
        c.lineWidth = wide;
        c.beginPath();
        let pen = false;
        for (const [x, y] of pts) {
          const p = eye.see(x, y, 0);
          if (p) { if (pen) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }
          pen = Boolean(p);
        }
        c.stroke();
      };
      line(r.at, r.id === 'B' ? 0.75 : 0.42, r.id === 'B' ? 2.2 : 1.4);
      line(r.at.filter((p) => p[2] <= t + 0.01), r.id === 'B' ? 1 : 0.75, r.id === 'B' ? 2.8 : 1.8);
      const [q, p] = [r.at[52], r.at[60]].map(([x, y]) => eye.see(x, y, 0));
      if (p && q) {
        const len = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
        const [ux, uy] = [(p[0] - q[0]) / len, (p[1] - q[1]) / len];
        c.fillStyle = fade(color, 0.85);
        c.beginPath();
        c.moveTo(p[0] + ux * 5, p[1] + uy * 5);
        c.lineTo(p[0] - uy * 3.4, p[1] + ux * 3.4);
        c.lineTo(p[0] + uy * 3.4, p[1] - ux * 3.4);
        c.fill();
      }
    }
  }

  function players(c: Ctx, eye: Eye): void {
    const now = field(play, t);
    const next = field(play, Math.min(play.duration, t + 0.06));
    const { holder } = ballAt(play, t);
    const men = play.players.map((p) => {
      const [x, y] = now.get(p.id)!;
      const [nx, ny] = next.get(p.id)!;
      return { p, x, y, vx: (nx - x) / 0.06, vy: (ny - y) / 0.06, at: eye.see(x, y, 0) };
    }).filter((m) => m.at).sort((a, b) => a.at![2] - b.at![2]);
    // From straight above a man is a speck, so each is a lettered disc there, as on a play diagram.
    if ((to === 2 ? k : from === 2 ? 1 - k : 0) > 0.6) {
      for (const m of men) {
        const [x, y, u] = m.at!;
        const has = holder === m.p.id && t > 0;
        const r = Math.min(8.6, 3.2 + u * 0.62);
        const jersey = m.p.side === 'offense' ? HARVARD : YALE;
        c.fillStyle = 'rgba(16, 14, 26, 0.45)';
        c.beginPath();
        c.arc(x + 1.5, y + 2.5, r + 1, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = jersey;
        c.strokeStyle = has ? COL.ball : '#fff6e2';
        c.lineWidth = has ? 2.6 : 1;
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = '#ffffff';
        c.font = `700 ${(r * 1.3).toFixed(1)}px Helvetica, Arial, sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(m.p.id === 'B' || m.p.id === 'K' ? m.p.id : m.p.side === 'offense' ? 'H' : 'Y', x, y + 0.5);
      }
      return;
    }
    for (const m of men) {
      // Close to an opponent once the lines have met, a man bends low and grapples.
      const met = t < 0.6 ? 0 : Math.min(1, (t - 0.6) / 0.6) * (men.some((o) => o.p.side !== m.p.side && Math.hypot(o.x - m.x, o.y - m.y) < 2.4) ? 1 : 0);
      man(c, eye, m, m.p.side === 'offense' ? HARVARD : YALE, met, holder === m.p.id && t > 0);
    }
  }

  function man(c: Ctx, eye: Eye, m: { p: { id: string }; x: number; y: number; vx: number; vy: number; at?: [number, number, number] }, jersey: string, low: number, ball: boolean): void {
    const [, , u] = m.at!;
    const speed = Math.hypot(m.vx, m.vy);
    const run = Math.min(1, speed / 6);
    const [dx, dy] = speed > 0.3 ? [m.vx / speed, m.vy / speed] : [0, m.p.id.startsWith('Y') ? -1 : 1];
    // Points of the body, in yards along the run, to its side, and up.
    const fall = Math.max(0, Math.min(1, (t - (FALLS[m.p.id] ?? 99)) / 0.35));
    const lean = 0.12 + run * 0.32 + low * 0.55 + fall * 0.9;
    const tall = (1 - low * 0.24) * (1 - fall * 0.72);
    const at = (fore: number, side: number, up: number) => eye.see(m.x + dx * fore - dy * side, m.y + dy * fore + dx * side, up * tall);
    const phase = (m.y * 1.0 + m.x * 0.5 + m.p.id.charCodeAt(m.p.id.length - 1)) * 1.9;
    const foot = eye.see(m.x, m.y, 0)!;
    c.save();
    c.fillStyle = 'rgba(16, 14, 26, 0.45)';
    c.beginPath();
    c.ellipse(foot[0] - u * 0.25, foot[1] + u * 0.05, u * 0.8, Math.max(1, u * 0.24), 0, 0, Math.PI * 2);
    c.fill();
    if (ball) {
      c.strokeStyle = COL.ball;
      c.lineWidth = Math.max(1.8, u * 0.12);
      c.beginPath();
      c.ellipse(foot[0], foot[1], u * 0.95, u * 0.42, 0, 0, Math.PI * 2);
      c.stroke();
    }
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const limb = (color: string, wide: number, ...pts: ([number, number, number] | undefined)[]) => {
      if (pts.some((p) => !p)) return;
      c.strokeStyle = color;
      c.lineWidth = u * wide;
      c.beginPath();
      pts.forEach((p, i) => (i ? c.lineTo(p![0], p![1]) : c.moveTo(p![0], p![1])));
      c.stroke();
    };
    const swing = Math.sin(phase) * (0.12 + 0.5 * run);
    const [canvas, sock] = ['#cdbb93', mix(jersey, '#1a1626', 0.35)];
    const hip = (s: number) => at(0, s * 0.17, 1.02);
    for (const s of [1, -1]) {
      const w = swing * s;
      limb(canvas, 0.32, hip(s), at(0.1 + w * 0.7, s * 0.19, 0.56));
      limb(sock, 0.21, at(0.1 + w * 0.7, s * 0.19, 0.56), at(w * 1.1 - 0.1 * run, s * 0.19, 0.08 + Math.max(0, -w) * 0.5));
    }
    const chest = at(lean, 0, 1.62);
    const arm = (s: number, dark: number) => {
      const w = -swing * s;
      const color = mix(jersey, '#1a1626', dark);
      const hand = low > 0.3 ? at(lean + 0.75, s * 0.32, 1.3) : at(lean + 0.25 + w * 0.8, s * 0.36, 1.12);
      limb(color, 0.2, at(lean, s * 0.3, 1.6), low > 0.3 ? at(lean + 0.35, s * 0.44, 1.3) : at(lean * 0.6 + w * 0.3, s * 0.44, 1.24), hand);
      if (hand) {
        c.fillStyle = '#d9a583';
        c.beginPath();
        c.arc(hand[0], hand[1], u * 0.1, 0, Math.PI * 2);
        c.fill();
      }
    };
    arm(1, 0.3);
    limb(mix(jersey, '#1a1626', 0.24), 0.62, at(0, 0, 1.08), chest);
    limb(jersey, 0.5, at(0.02, 0.05, 1.12), at(lean, 0.05, 1.64));
    limb(mix(jersey, '#ffd9b0', 0.4), 0.12, at(lean - 0.02, 0.22, 1.66), at(0.02, 0.2, 1.2));
    arm(-1, 0.12);
    const head = at(lean * 1.35 + 0.05, 0, 2.0);
    if (head) {
      const r = u * 0.2;
      c.fillStyle = '#e0ad8a';
      c.beginPath();
      c.arc(head[0], head[1], r, 0, Math.PI * 2);
      c.fill();
      // Long hair was a football player's only padding; the back of it shows from behind.
      const away = (eye.see(m.x + dx, m.y + dy, 0)?.[2] ?? u) < u;
      c.fillStyle = m.p.id.charCodeAt(m.p.id.length - 1) % 3 ? '#3a2620' : '#6d4a2a';
      c.beginPath();
      c.arc(head[0], head[1] - r * 0.12, r * 1.08, away ? 0.1 : Math.PI * 1.02, away ? Math.PI * 2 + 0.1 : Math.PI * 1.98);
      c.fill();
    }
    if (ball) {
      const b = at(lean + 0.3, 0.35, 1.35);
      if (b) {
        c.fillStyle = '#7a3f1f';
        c.strokeStyle = fade('#ffffff', 0.8);
        c.lineWidth = Math.max(0.6, u * 0.03);
        c.beginPath();
        c.ellipse(b[0], b[1], u * 0.22, u * 0.15, -0.5, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
    }
    c.restore();
  }

  const notes = () => {
    const eye = eyeOf(shot());
    const now = field(play, t);
    const [h, y] = [charge(play, RUNNERS, t, 1), charge(play, FRONT, t, -1)];
    const most = 10 * 15;
    // Once the lines have met, an outline keeps what each side brought to it.
    const met = t > 1.0;
    const bar = (row: number, name: string, color: string, men: number, mph: number, was: number) => {
      const w = mph < 0.5 ? 0 : (men * mph / most) * 200;
      return [
        words(16, row, name, { edge: 'none' }),
        ...(w ? [svg('rect', { x: 78, y: row - 11, width: w, height: 13, rx: 3, fill: color, stroke: '#ffe9d2', 'stroke-width': 0.8 })] : []),
        ...(met ? [svg('rect', { x: 78, y: row - 11, width: (men * was / most) * 200, height: 13, rx: 3, fill: 'none', stroke: '#ffe9d2', 'stroke-width': 1, 'stroke-dasharray': '3 2.5' })] : []),
        words(78 + Math.max(w, met ? (men * was / most) * 200 : 0) + 7, row, mph < 0.5 ? `${men} men, ${met ? 'stopped' : 'standing'}` : `${men} men × ${mph.toFixed(0)} mph`, { as: 'note', edge: 'none' }),
      ];
    };
    const tag = (id: string, name: string) => {
      const [x, yy] = now.get(id)!;
      const p = eye.see(x, yy, 2.5);
      // Beside him from overhead, over his head otherwise.
      if (to === 2 && p) return [words(p[0] + (id === 'B' && t < -1 ? 14 : 60), Math.min(p[1] + 4, 224), name, { anchor: 'start' })];
      return p ? [words(Math.max(50, p[0]), p[1] - 2, name, { anchor: 'middle' })] : [];
    };
    redraw(g,
      svg('rect', { x: 6, y: 232, width: W - 12, height: 62, rx: 8, fill: '#15121f', opacity: 0.84 }),
      words(16, 248, t > 1.0 ? 'Momentum now (dashed: when they met)' : 'Momentum toward the other side', { as: 'note', edge: 'none', color: '#e9cfae' }),
      ...bar(267, 'Harvard', HARVARD, RUNNERS.length, h, HIT[0]),
      ...bar(286, 'Yale', YALE, FRONT.length, y, HIT[1]),
      ...(t < 0.1 ? [...tag('K', 'Trafford, kicker'), ...(t < -2 || t > -0.6 ? tag('B', 'Brewer, runner') : [])] : tag('B', 'Brewer')),
    );
  };

  const move = glide((n) => { k = n; art.paint(); notes(); }, 1.1);
  const stand = pills('Stand', { options: ['Behind Harvard', 'Behind Yale', 'Overhead'], value: 0, onInput: (i) => { from = to; to = i; move(); }, color: COL.ball });
  return {
    node: art.node,
    draw: (_play, time) => { t = time; art.paint(); notes(); },
    controls: [stand.node],
  };
}
