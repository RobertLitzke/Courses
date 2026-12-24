// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { playProblems } from 'playboard/rules';
import { COVERAGES, RECEIVERS, pocketPlay } from '../src/figures/pocket-plays';
import { ACCEL, BALL, DT, N, STRIDE, TIGHT, TO_GAIN, TOP, ballAt, roomLeft, run, who } from '../src/figures/pocket-sim';
import { EYE, matrixOf, viewOf } from '../src/figures/pocket-view';
import { pocketFigure, tell } from '../src/figures/pocket';
import { click, context } from './helpers';

const cover = (id: string) => COVERAGES.find((c) => c.id === id)!;

describe('the play from the pocket', () => {
  it('is a legal play, and every defender has a job in every coverage', () => {
    expect(playProblems(pocketPlay)).toEqual([]);
    const defense = pocketPlay.players.filter((p) => p.side === 'defense').map((p) => p.id).sort();
    for (const c of COVERAGES) expect(Object.keys(c.jobs).sort(), c.id).toEqual(defense);
  });

  it('starts the same way against every coverage', () => {
    for (const c of COVERAGES) expect(run(c).frames[0]).toEqual(run(COVERAGES[0]).frames[0]);
  });

  it('moves everyone as men move: no jump, no overlap, no one still', () => {
    for (const c of COVERAGES) for (const r of [run(c), run(c, { to: 'H', t: 1.5 }), run(c, { to: 'X', t: 2 }), run(c, { to: 'Y', t: 2.4 })]) {
      const far = new Float32Array(N);
      r.frames.forEach((f, n) => {
        for (let i = 0; i < N; i++) {
          if (n) {
            const was = r.frames[n - 1];
            const step = Math.hypot(f[i * STRIDE] - was[i * STRIDE], f[i * STRIDE + 1] - was[i * STRIDE + 1]);
            expect(step / DT, `${c.id} player ${i} at ${(n * DT).toFixed(2)}`).toBeLessThan(12);
            far[i] += step;
          }
          for (let j = i + 1; j < N; j++) expect(Math.hypot(f[i * STRIDE] - f[j * STRIDE], f[i * STRIDE + 1] - f[j * STRIDE + 1]), `${c.id} ${i} ${j}`).toBeGreaterThan(0.6);
        }
      });
      for (let i = 0; i < N; i++) expect(far[i], `${c.id} player ${i}`).toBeGreaterThan(0.5);
    }
  });

  it('shows the coverage in the safeties\' first second', () => {
    const at = (id: string, s: string) => { const f = run(cover(id)).frames[50 + 15]; const k = who(s) * STRIDE; return [f[k], f[k + 1]]; };
    // Cover 2 widens; Cover 3 spins the left one to the middle, Cover 1 the right one; Quarters stays home.
    expect(at('cover3', 'SL')[0]).toBeGreaterThan(-3);
    expect(at('cover3', 'SR')[1]).toBeLessThan(10);
    expect(at('cover1', 'SR')[0]).toBeLessThan(4);
    expect(at('cover1', 'SL')[1]).toBeLessThan(10);
    expect(at('cover2', 'SL')[0]).toBeLessThan(at('quarters', 'SL')[0]);
    expect(at('cover2', 'SR')[0]).toBeGreaterThan(at('quarters', 'SR')[0]);
  });

  it('leaves a different man open in each, as the text says', () => {
    for (const c of COVERAGES) {
      const r = run(c, { to: c.answer.to, t: c.answer.t });
      expect(r.end, c.id).toBe('caught');
      expect(Math.round(r.gap!), c.id).toBe(c.answer.room);
      if (c.id !== 'quarters') expect(r.gain, c.id).toBeGreaterThanOrEqual(TO_GAIN);
    }
    expect(new Set(COVERAGES.map((c) => c.answer.to)).size).toBe(4);
    // No receiver beats everything, so the reader has to read.
    for (const t of [1.4, 1.8, 2.2]) for (const to of RECEIVERS) expect(COVERAGES.filter((c) => { const r = run(c, { to, t }); return r.end === 'caught' && r.gain >= TO_GAIN; }).length, to).toBeLessThan(4);
  });

  it('carries on from the snap without a throw just as if worked out from the start', () => {
    for (const c of COVERAGES) for (const at of [1.5, 1.86, 2.4]) {
      const [whole, rest] = [run(c, { to: 'Y', t: at }), run(c, { to: 'Y', t: at }, run(c))];
      expect([rest.gap, rest.end, rest.gain, rest.duration]).toEqual([whole.gap, whole.end, whole.gain, whole.duration]);
    }
  });

  it('throws at NFL speed and drops the ball as gravity does', () => {
    expect(BALL * 2.045).toBeGreaterThan(45); // miles an hour
    expect(BALL * 2.045).toBeLessThan(56);
    const r = run(cover('cover3'), { to: 'H', t: 1.8 });
    const { t, air, spot, from } = r.thrown!;
    expect(Math.hypot(spot[0] - from[0], spot[1] - from[1]) / air).toBeCloseTo(BALL, 0);
    const [a, b, c] = [0.25, 0.5, 0.75].map((k) => ballAt(r, t + k * air)![2]);
    expect((a - 2 * b + c) / (0.25 * air) ** 2).toBeCloseTo(-10.72, 0); // yards a second a second
  });

  it('gives a defender no more than he can run', () => {
    expect(roomLeft(0, 0, 0, 0, 10, 0, 0.2)).toBe(10); // still reacting
    expect(roomLeft(0, 0, 0, 0, 10, 0, 1)).toBeCloseTo(10 - 0.5 * ACCEL * 0.75 ** 2, 5);
    expect(TOP * 2.045).toBeLessThan(23); // the fastest NFL ball carriers reach about 22 to 23 mph
    expect(run(cover('quarters'), { to: 'X', t: 1.8 }).gap!).toBeLessThan(TIGHT);
  });

  it('sacks a passer who waits, sooner when a linebacker comes', () => {
    const [four, five] = [run(cover('cover3')), run(cover('cover1'))];
    expect([four.end, five.end]).toEqual(['sacked', 'sacked']);
    expect(five.duration).toBeLessThan(four.duration);
    expect(five.duration).toBeGreaterThan(2.5);
  });

  it('sees the field in true perspective', () => {
    const v = viewOf(400, 384, [0, -5], 0, 0);
    const [near, far] = [v.see(0, 5, 0)!, v.see(0, 15, 0)!];
    const [a, b] = [v.see(0, 5, EYE)!, v.see(0, 15, EYE)!];
    expect((near[1] - a[1]) / (far[1] - b[1])).toBeCloseTo(2, 1);
    const m = matrixOf(v);
    const p = [3, 12, 1, 1];
    const q = [0, 1, 2, 3].map((r) => p.reduce((s, x, c) => s + x * m[c * 4 + r], 0));
    const s = v.see(3, 12, 1)!;
    expect(((q[0] / q[3]) * 0.5 + 0.5) * 400).toBeCloseTo(s[0], 2);
    expect((0.5 - (q[1] / q[3]) * 0.5) * 384).toBeCloseTo(s[1], 2);
  });

  it('builds, snaps, and says what happened', () => {
    const node = pocketFigure(context('imperial'), 'chains').node;
    expect(node.textContent).toContain('Two safeties are deep');
    click(node, 'Snap');
    expect(node.textContent).toContain('Watch the two safeties');
    expect(tell(run(cover('cover3'), { to: 'H', t: 1.8 }))).toMatch(/^Cover 3\..*H up the seam.*First down\.$/);
    expect(tell(run(cover('cover2')))).toMatch(/sacked/);
  });
});
