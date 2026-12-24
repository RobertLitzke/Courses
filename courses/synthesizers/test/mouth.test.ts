// @vitest-environment happy-dom
// The mouth figure: the acoustics of its tube against known values, and that
// its goal is met by dragging the tongue and lips through three vowels.

import { describe, expect, it } from 'vitest';
import { emptyProgress } from 'didactics/progress';
import { FIGURES } from '../src/figures';
import { heard, reach, REST, SAID, tract, type Pose } from '../src/figures/tract';
import { passes, peaks, type Tube } from '../src/figures/tract-sound';

globalThis.IntersectionObserver ??= class { observe() {} disconnect() {} } as unknown as typeof IntersectionObserver;

const even: Tube = { length: Array(35).fill(0.5), area: Array(35).fill(5) };
const formants = (p: Pose) => peaks(tract(reach(p)).tube, 3).map((x) => x.f);

describe('the tube', () => {
  it('of one width, 17.5 cm long and closed at one end, resonates at 500, 1,500 and 2,500 Hz (c/4L and its odd multiples)', () => {
    peaks(even, 3, true).forEach((p, i) => expect(p.f).toBeCloseTo([500, 1500, 2500][i], 0));
  });

  it('keeps nearly the same peaks, but soft ones, once its walls and the air outside are counted', () => {
    const [a, b] = peaks(even, 2);
    // The soft walls lift the lowest peak a little; the air at the open end lowers them all.
    expect(Math.abs(a.f - 500)).toBeLessThan(25);
    expect(b.f).toBeGreaterThan(1400);
    expect(b.f).toBeLessThan(1500);
    expect(a.width).toBeGreaterThan(20);
    expect(b.width).toBeLessThan(200);
    expect(passes(even, a.f)).toBeGreaterThan(passes(even, a.f * 1.5) * 5);
  });

  it('agrees with two tubes joined: a narrow one behind a wide one raises the first peak, the other way lowers it', () => {
    // Fant's two-tube vowels: "ah" is narrow behind, "ee" wide behind.
    const two = (back: number, front: number): Tube => ({ length: Array(34).fill(0.5), area: [...Array(17).fill(back), ...Array(17).fill(front)] });
    expect(peaks(two(1, 8), 1)[0].f).toBeGreaterThan(700);
    expect(peaks(two(8, 1), 1)[0].f).toBeLessThan(350);
  });
});

describe('the mouth', () => {
  it('is about as long as a man’s, and says “uh” at rest', () => {
    const long = tract(REST).tube.length.reduce((a, b) => a + b);
    expect(long).toBeGreaterThan(15.5);
    expect(long).toBeLessThan(18);
    const [f1, f2] = formants(REST);
    expect(heard(f1, f2).name).toBe('uh');
  });

  // Peterson and Barney's 1952 averages for men, within an eighth.
  it.each([
    ['ee', { x: 5.09, y: 2.34, open: 1.3, round: 0 }],
    ['ah', { x: 2.54, y: 4.55, open: 1.7, round: 0 }],
    ['oo', { x: 3.74, y: 2.54, open: 0.35, round: 1 }],
  ] as const)('can say %s', (name, pose) => {
    const [f1, f2] = formants(pose);
    const v = SAID.find((s) => s.name === name)!;
    expect(Math.abs(Math.log(f1 / v.f1))).toBeLessThan(0.12);
    expect(Math.abs(Math.log(f2 / v.f2))).toBeLessThan(0.12);
  });

  it('never closes, wherever the tongue is pushed, and always has five peaks in order', () => {
    for (const x of [0, 2.5, 4, 5.5, 9]) for (const y of [-2, 2, 3.5, 5, 9]) for (const [open, round] of [[0, 1], [3, 0]]) {
      const t = tract(reach({ x, y, open, round }));
      expect(Math.min(...t.tube.area)).toBeGreaterThan(0.1);
      const f = peaks(t.tube).map((p) => p.f);
      expect(f).toHaveLength(5);
      f.slice(1).forEach((v, i) => expect(v).toBeGreaterThan(f[i]));
    }
  });
});

describe('the figure', () => {
  it('is met by saying ee, ah and oo with the arrow keys, and not before', async () => {
    const h = FIGURES['mouth-tube']({ save: emptyProgress('metric'), closed: new AbortController().signal, score: () => {} }, 'three-vowels');
    let done = false;
    void h.done!.then(() => (done = true));
    const [tongue, lips] = [...h.node.querySelectorAll<SVGElement>('[role=application]')];
    const press = (n: SVGElement, key: string, times: number) => { for (let i = 0; i < times; i++) n.dispatchEvent(new KeyboardEvent('keydown', { key })); };
    press(tongue, 'ArrowRight', 5); press(tongue, 'ArrowUp', 12);
    press(lips, 'ArrowDown', 3);
    press(tongue, 'ArrowDown', 13); press(tongue, 'ArrowLeft', 18);
    await Promise.resolve();
    expect(done).toBe(false);
    press(tongue, 'ArrowRight', 8); press(tongue, 'ArrowUp', 16);
    press(lips, 'ArrowRight', 9); press(lips, 'ArrowUp', 12);
    await h.done;
  });
});
