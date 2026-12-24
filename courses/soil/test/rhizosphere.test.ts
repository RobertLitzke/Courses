// The feeding round a root, and the true sizes the dive is drawn at.
import { describe, expect, it } from 'vitest';
import { HAIRS, hairY, inPore, outsideAir, toHair, trackX } from '../src/app/figures/dive-place';
import { barFor, CELLS, CLOSEST, crowd, drawn, givesBack, grow, lengthOf, run, setGrazers, settle, SIZE, SPEED, STEP, total, valueAt, WIDEST } from '../src/core/rhizosphere';

const days = (care: { sugar: boolean; grazers: boolean }, n: number) => {
  const p = settle();
  if (!care.grazers) setGrazers(p, false);
  run(p, care, n * 24);
  return p;
};

describe('the feeding round a root', () => {
  const usual = settle();

  it('gives back three quarters of the nitrogen in each bacterium eaten', () => {
    // Bacteria hold 1 nitrogen to 5 carbon, a grazer 1 to 10, and half the carbon is burned: 1 - 0.5 * 5 / 10.
    expect(givesBack()).toBeCloseTo(0.75, 6);
  });

  it('opens where 90 days of feeding end', () => {
    const p = grow(90);
    for (const k of ['sugar', 'bacteria', 'grazers', 'nitrogen'] as const) p[k].forEach((v, i) => expect(usual[k][i] / v, `${k} ${i}`).toBeCloseTo(1, 1));
    expect(usual.taken / p.taken).toBeCloseTo(1, 2);
  });

  it('holds steady with everyone there', () => {
    const later = days({ sugar: true, grazers: true }, 20);
    expect(total(later.bacteria) / total(usual.bacteria)).toBeCloseTo(1, 1);
    expect(later.taken / usual.taken).toBeCloseTo(1, 1);
  });

  it('keeps sugar, bacteria and grazers thickest by the root, at a crowding soil near roots has', () => {
    for (const v of [usual.sugar, usual.bacteria, usual.grazers]) expect(valueAt(v, 5)).toBeGreaterThan(1.8 * valueAt(v, STEP * CELLS));
    // 10^8 to 10^10 cells in a cubic cm, so 10^-4 to 10^-2 in a cubic µm.
    expect(crowd(usual, 5)).toBeGreaterThan(1e-4);
    expect(crowd(usual, 5)).toBeLessThan(1e-2);
  });

  it('without grazers, bacteria bloom and the root goes short of nitrogen', () => {
    const p = days({ sugar: true, grazers: false }, 7);
    expect(total(p.bacteria)).toBeGreaterThan(4 * total(usual.bacteria));
    expect(p.taken).toBeLessThan(0.45 * usual.taken);
    // Put a few back, and in ten days the root is fed again.
    setGrazers(p, true);
    run(p, { sugar: true, grazers: true }, 240);
    expect(p.taken).toBeGreaterThan(0.85 * usual.taken);
  });

  it('without sugar, the bacteria starve, their grazers after them, and the root loses its nitrogen too', () => {
    const p = days({ sugar: false, grazers: true }, 7);
    expect(total(p.bacteria)).toBeLessThan(0.1 * total(usual.bacteria));
    expect(total(p.grazers)).toBeLessThan(0.05 * total(usual.grazers));
    expect(p.taken).toBeLessThan(0.3 * usual.taken);
  });

  it('makes no nitrogen: over a day, what comes in is what is stored or taken', () => {
    const p = days({ sugar: true, grazers: true }, 0);
    for (const v of [...p.bacteria, ...p.grazers, ...p.nitrogen]) expect(v).toBeGreaterThanOrEqual(0);
    // At a steady state the root cannot take more than soil and bacteria bring in: under 0.25 a cm³ an hour from rot, and what the bacteria mine to grow.
    expect(p.taken / (CELLS * STEP * 1e-4)).toBeLessThan(0.25 + (0.25 * 0.6 * total(p.bacteria)) / CELLS / 5);
  });
});

describe('the dive', () => {
  it('draws everything at its true size', () => {
    expect(SIZE.clay.wide).toBeLessThan(2);
    expect(SIZE.bacterium.wide).toBeLessThanOrEqual(1);
    expect(SIZE.bacterium.long).toBeLessThanOrEqual(2);
    expect(SIZE.thread.wide).toBeGreaterThanOrEqual(3);
    expect(SIZE.thread.wide).toBeLessThanOrEqual(10);
    expect(SIZE.hair.wide).toBeGreaterThanOrEqual(10);
    expect(SIZE.hair.wide).toBeLessThanOrEqual(15);
    expect(SIZE.nematode.long).toBeGreaterThanOrEqual(500);
    expect(SIZE.nematode.long).toBeLessThanOrEqual(1000);
    for (const v of [SIZE.flagellate.long, SIZE.amoeba.wide]) { expect(v).toBeGreaterThanOrEqual(10); expect(v).toBeLessThanOrEqual(100); }
    // Silt 2 to 50 µm, sand 50 to 2000 (USDA).
    expect(SIZE.silt.wide).toBeLessThan(50);
    expect(SIZE.sand.wide).toBeGreaterThan(50);
    expect(SPEED.bacterium / SIZE.bacterium.long).toBe(10);
  });

  it('zooms 20,000 times, and the scale bar keeps up', () => {
    expect(WIDEST / CLOSEST).toBe(20_000);
    expect(drawn(SIZE.worm.long, WIDEST, 400)).toBeCloseTo(166.7, 1);
    expect(drawn(SIZE.bacterium.long, CLOSEST, 400)).toBeCloseTo(66.7, 1);
    expect([WIDEST, 3100, 300, CLOSEST].map((v) => lengthOf(barFor(v)))).toEqual(['50 mm', '500 µm', '50 µm', '2 µm']);
    for (let v = CLOSEST; v < WIDEST; v *= 1.13) { expect(barFor(v)).toBeLessThanOrEqual(v * 0.2801); expect(barFor(v)).toBeGreaterThan(v * 0.11); }
    // The spread teaspoon of the first readout: 240 mm by 223 mm of soil as thin as paper, 0.1 mm, is 5 cm³.
    expect((24 * 24 * (372 / 400)) * 0.01).toBeCloseTo(5.4, 1);
  });

  it('ends in the water beside the wall of a hair, on the nematode\'s way', () => {
    expect(inPore(0, 0)).toBeGreaterThan(0);
    expect(outsideAir(0, 0)).toBeGreaterThan(0);
    expect(toHair(0, 0).d).toBeGreaterThan(0);
    expect(toHair(0, 0).d).toBeLessThan(CLOSEST / 2);
    expect(toHair(50, hairY(HAIRS[0], 50)).d).toBeCloseTo(-SIZE.hair.wide / 2, 6);
    expect(inPore(trackX(0), 0)).toBeGreaterThan(SIZE.nematode.wide);
  });
});
