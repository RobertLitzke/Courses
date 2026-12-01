// The numbers the lessons quote, checked against the figures' own sums.
import { describe, expect, it } from 'vitest';
import { GALILEO_GAP, litBeyond, sunHeight, CRATER_LON } from '../src/figures/moon';
import { moonDistance, moonPixels, ANOMALISTIC, squashAt, refraction } from '../src/figures/horizon';
import { arcsecPerPixel, drift, arcDegrees } from '../src/figures/trails';
import { moonOffsets, paduaEvening, massFrom, MOONS, HIDE } from '../src/figures/jupiter';

describe('the lessons’ numbers', () => {
  it('Moon: a peak a twentieth of the diameter out is about 9 km high; the crater sees sunrise after first quarter', () => {
    let h = 0;
    while (litBeyond(h) < GALILEO_GAP) h += 0.01;
    expect(h).toBeGreaterThan(8.5);
    expect(h).toBeLessThan(9);
    expect(sunHeight(CRATER_LON, 7.4)).toBeLessThan(0);
    expect(sunHeight(CRATER_LON, 9.5)).toBeGreaterThan(0);
  });

  it('Horizon: 2,400 px for the mean Moon, about 12% from apogee to perigee, a fifth squashed at the horizon', () => {
    expect(moonPixels(384400)).toBeGreaterThan(2380);
    expect(moonPixels(384400)).toBeLessThan(2430);
    const ratio = moonPixels(moonDistance(0)) / moonPixels(moonDistance(ANOMALISTIC / 2));
    expect(ratio).toBeGreaterThan(1.1);
    expect(ratio).toBeLessThan(1.13);
    expect(refraction(0)).toBeGreaterThan(33);
    expect(1 - squashAt(0.26)).toBeGreaterThan(0.15);
    expect(1 - squashAt(0.26)).toBeLessThan(0.22);
  });

  it('Trails: 64″ and 0.77″ a pixel; about 8 s to 2 px at 24 mm; 20 px a second at 2000 mm', () => {
    expect(arcsecPerPixel(24)).toBeCloseTo(64.5, 0);
    expect(arcsecPerPixel(2000)).toBeCloseTo(0.774, 2);
    expect(drift(24, 8)).toBeLessThan(2.1);
    expect(drift(2000, 1)).toBeGreaterThan(19);
    expect(drift(2000, 0.1)).toBeCloseTo(1.9, 0);
    expect(drift(24, 21)).toBeGreaterThan(4.5);
    expect(arcDegrees(2)).toBeCloseTo(30, 0);
  });

  it('Jupiter: Galileo’s nights come out as he drew them, and each moon weighs Jupiter at about 318 Earths', () => {
    const side = (n: number) => moonOffsets(paduaEvening(n)).filter((m) => Math.abs(m.x) >= HIDE);
    // 13 January: one east (negative), three west.
    expect(side(6).filter((m) => m.x < 0).length).toBe(1);
    expect(side(6).filter((m) => m.x > 0).length).toBe(3);
    // 10 January: one moon hidden.
    expect(moonOffsets(paduaEvening(3)).some((m) => Math.abs(m.x) < HIDE)).toBe(true);
    for (const m of MOONS) {
      expect(massFrom(m.km, m.days)).toBeGreaterThan(305);
      expect(massFrom(m.km, m.days)).toBeLessThan(330);
    }
  });
});
