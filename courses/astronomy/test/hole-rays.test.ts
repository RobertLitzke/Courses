// @vitest-environment happy-dom
// The black hole showpiece's light rays, against the known values for a round,
// still mass (Misner, Thorne and Wheeler, Gravitation, chapter 25; the Sun's
// 1.75″ is Einstein's, measured in 1919).
import { emptyProgress } from 'didactics/progress';
import { describe, expect, it } from 'vitest';
import { CRITICAL, edge, horizonKm, impact, PHOTON_SPHERE, ray, rays, seenAt, source } from '../src/figures/hole-rays';
import { blackHoleFigure } from '../src/figures/black-hole';
import { cellOf, STARS, starCells } from '../src/figures/hole-stars';

const aim = (r: number, b: number) => Math.asin((b * Math.sqrt(1 - 1 / r)) / r);

describe('light near a black hole', () => {
  it('goes round in a circle at the photon sphere, 1.5 horizon radii', () => {
    const r = PHOTON_SPHERE;
    const { out, hit } = ray(r, Math.PI / 2);
    // Unstable: rounding throws it off in the end, but not before a full turn.
    expect(out ?? hit ?? 60).toBeGreaterThan(2 * Math.PI);
    expect(edge(r)).toBeCloseTo(Math.PI / 2, 6);
  });
  it('is caught when aimed within 2.598 horizon radii, and not outside it', () => {
    expect(CRITICAL).toBeCloseTo(2.598, 3);
    for (const r of [4, 18, 1000]) {
      expect(ray(r, aim(r, 2.597)).out).toBeNull();
      expect(ray(r, aim(r, 2.599)).out).toBeGreaterThan(Math.PI * 1.5);
      expect(impact(r, edge(r))).toBeCloseTo(CRITICAL, 6);
    }
  });
  it('bends by 2 rs/b far out: 1.75″ at the Sun’s edge', () => {
    const [r, b] = [1e7, 1000];
    const psi = aim(r, b);
    expect((psi - source(r, psi)!) / (2 / b)).toBeCloseTo(1, 2);
    expect(((2 * horizonKm(1)) / 695700) * 206265).toBeCloseTo(1.75, 2);
  });
  it('follows a straight line when there is almost no mass', () => {
    for (const psi of [0.2, 0.6]) expect(source(1e5, psi)).toBeCloseTo(psi, 3);
  });
  it('puts a star straight behind in a ring at Einstein’s radius when far away', () => {
    const r = 4000;
    const ring = seenAt(rays(r, 0, 0.2), 0)!;
    expect(ring / Math.sqrt(2 / r)).toBeCloseTo(1, 1);
  });
  it('bends the same outside a star of the same mass, and shows more than half of it', () => {
    const [hole, star] = [rays(18, 0, 0.7), rays(18, 2.03, 0.7)];
    for (const beta of [0, 0.2, 0.5]) expect(seenAt(star, beta)).toBeCloseTo(seenAt(hole, beta)!, 3);
    expect(star.skin[star.skin.length - 1]).toBeGreaterThan((130 * Math.PI) / 180);
  });
});

it('every bright star has a cell of its own', () => {
  const { data, w } = starCells();
  let n = 0;
  for (let i = 2; i < data.length; i += 4) if (data[i] > 0) n++;
  expect(n).toBe(STARS.length);
  expect(w).toBe(96);
  expect(cellOf([1, 0.01, 0.01])[0]).toBe(0);
});

it('the arrow keys bring Antares exactly behind the hole', async () => {
  const f = blackHoleFigure({ save: emptyProgress('metric'), closed: new AbortController().signal, score: () => {} }, 'ring');
  const sky = f.node.querySelector('[tabindex="0"]')!;
  const press = (key: string, n: number) => { for (let i = 0; i < n; i++) sky.dispatchEvent(new KeyboardEvent('keydown', { key })); };
  expect(f.node.textContent).toContain('24° from exactly behind');
  press('ArrowLeft', 9);
  expect(f.node.textContent).toContain('Antares again');
  press('ArrowDown', 13);
  await expect(f.done).resolves.toBeUndefined();
  expect(f.node.textContent).toContain('one star as a ring');
});
