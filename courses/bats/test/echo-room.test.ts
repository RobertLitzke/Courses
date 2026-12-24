// @vitest-environment happy-dom
// Lesson 1's flight by echo: the laws against known values, and the flight.
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/figures';
import { delay, flyOn, GAP, glowOf, HALF, hang, HIGH, ROWS, setOut, touches, wallLevel, WING, wireLevel, wireReach, wireStrength, wiresOf, type Bat, type Flight } from '../src/figures/echo-room';
import { context } from './helpers';

/** Fly to the end, steering for the gap of the next row a tenth of a second after its first echo (a second as the figure plays: a reader's pace). */
const fly = (rate: number, bat: Bat = 'as it is', seed = 1): Flight => {
  const f = setOut(seed, bat, rate);
  let [row, at] = [-1, 0];
  while (!f.over) {
    const k = f.touched.length;
    if (row < k && [...f.known].some((w) => w.startsWith(`${k}:`))) [row, at] = [k, f.t];
    if (row === k && f.t - at >= 0.1) f.aim = f.gaps[k];
    flyOn(f, 0.005, rate);
  }
  return f;
};

describe('the flight by echo', () => {
  it('an echo from a meter away is back in 5.8 ms', () => {
    expect(delay(1) * 1000).toBeCloseTo(5.83, 2);
  });

  it('spreading and the air take what they should', () => {
    // Twice as far: a wall loses 6 dB and a wire 9 dB to spreading, and both lose 2 x 1.25 dB for each meter to the air (ISO 9613-1, 40 kHz).
    expect(wallLevel(1) - wallLevel(2)).toBeCloseTo(6.02 + 2.5, 1);
    expect(wireLevel(1) - wireLevel(2)).toBeCloseTo(9.03 + 2.5, 1);
    // A thin rigid cylinder's echo falls with the square of its thickness.
    expect(wireStrength(0.0005) - wireStrength(0.00025)).toBeCloseTo(12.04, 1);
  });

  it('a 1 mm wire comes in at a little under 2 m, where Griffin saw little brown bats answer to one', () => {
    expect(wireReach()).toBeGreaterThan(1.6);
    expect(wireReach()).toBeLessThan(2.1);
  });

  it('near things light first, and an echo fades until the next', () => {
    const f = setOut(1, 'as it is', 5, 0);
    flyOn(f, 0.01, 5);
    expect(glowOf(f, 0, HIGH, 2, wallLevel).age).toBeLessThan(0.01);
    expect(glowOf(f, 0, HIGH, 5, wallLevel).age).toBeGreaterThan(0.1); // still lit by the call before
    const lit = glowOf(f, 0, HIGH, 2.2, wallLevel).lit;
    flyOn(f, 0.07, 5);
    expect(glowOf(f, 0, HIGH, 2.2, wallLevel).lit / lit).toBeCloseTo(Math.exp(-1), 1);
  });

  it('every room has a gap to find in every row, and no way straight through', () => {
    for (let s = 1; s <= 40; s++) {
      const gaps = hang(s);
      gaps.forEach((g, i) => {
        expect(Math.abs(g - (i ? gaps[i - 1] : 0))).toBeGreaterThan(GAP / 2);
        expect(Math.abs(g) + GAP / 2).toBeLessThan(HALF);
        expect(Math.min(...wiresOf(g).map((w) => Math.abs(w - g)))).toBeGreaterThan(WING);
      });
    }
  });

  it('calling often gets a bat through; calling seldom, or without ears or voice, does not', () => {
    const sum = (rate: number, bat?: Bat) => Array.from({ length: 40 }, (_, i) => touches(fly(rate, bat, i + 1))).reduce((a, b) => a + b, 0) / 40;
    const [slow, fast] = [sum(5), sum(60)];
    expect(fast).toBeLessThan(0.1);
    expect(slow).toBeGreaterThan(1);
    expect(sum(60, 'mouth shut')).toBeGreaterThan(1.5);
    expect(sum(60, 'ears plugged')).toBeGreaterThan(1.5);
    expect(fly(60, 'mouth shut').calls).toHaveLength(0);
    expect(fly(60, 'ears plugged').known.size).toBe(0);
    expect(fly(60).touched).toHaveLength(ROWS.length);
  });

  it('starts short of its goal, and says what a shut mouth does', () => {
    const f = FIGURES['echo-flight'](context(), 'through');
    const says = () => f.node.querySelector('.fig-readout')!.textContent;
    expect(says()).toMatch(/drag sideways/);
    [...f.node.querySelectorAll('button')].find((b) => b.textContent === 'mouth')!.dispatchEvent(new Event('click'));
    expect(says()).toMatch(/makes no call/);
  });
});
