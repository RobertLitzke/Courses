// The physics the figures draw, against known numbers.
import { describe, expect, it } from 'vitest';
import { airMass, bowAngle, chaAltitude, colourOf, czaAltitude, horizonLift, iceIndex, prismMin, rayleighRatio, refraction, sundogAzimuth, sundogDistance, sunlight, throughAir, waterIndex } from '../src/figures/light';
import { mieQ } from '../src/figures/mie';
import { particleLight, peaks, skySpectrum } from '../src/figures/blue';
import { shadowHeight } from '../src/figures/afterglow';
import { OFFSETS } from '../src/figures/sunset';
import { bowRay, fromAntisolar } from '../src/figures/rainbow';
import { CRITICAL, halosShown } from '../src/figures/halos';
import { flicker } from '../src/figures/twinkle';

describe('scattering and colour', () => {
  it('scatters blue about six times as strongly as red, violet 1.6 times blue', () => {
    expect(rayleighRatio(450, 700)).toBeCloseTo(5.86, 1);
    expect(rayleighRatio(400, 450)).toBeCloseTo(1.6, 1);
  });
  it('shows sunlight as white, the scattered sky as blue, and the horizon Sun as orange-red', () => {
    expect(colourOf(sunlight)).toBe('#ffffff');
    const [r, , b] = [1, 3, 5].map((i) => parseInt(colourOf(skySpectrum(true, 1)).slice(i, i + 2), 16));
    expect(b).toBeGreaterThan(r);
    const sun = colourOf(throughAir(0));
    expect(parseInt(sun.slice(1, 3), 16)).toBeGreaterThan(parseInt(sun.slice(5, 7), 16) + 150);
  });
  it('puts the sky\'s strongest light in the violet but its brightest to the eye in the blue-green', () => {
    const p = peaks(skySpectrum(true, 1));
    expect(p.light).toBeLessThan(400);
    expect(p.eye).toBeGreaterThan(460);
  });
  it('Mie: Rayleigh for molecules, even for droplets, and a blue beam near a micrometre', () => {
    expect(mieQ(0.05, 1.45) / mieQ(0.025, 1.45)).toBeCloseTo(16, 0);
    expect(mieQ(500, 1.33)).toBeCloseTo(2, 0);
    expect(particleLight(0.001).ratio).toBeGreaterThan(4);
    expect(Math.abs(particleLight(10).ratio - 1)).toBeLessThan(0.1);
    expect(particleLight(1.1).ratio).toBeLessThan(1);
  });
});

describe('sunsets', () => {
  it('air mass about 2 at 30°, 10 at 5°, 38 on the horizon', () => {
    expect(airMass(30)).toBeCloseTo(2, 1);
    expect(airMass(5)).toBeCloseTo(10.3, 0);
    expect(airMass(0)).toBeCloseTo(38, 0);
  });
  it('refraction about 0.57° on the horizon; green 14″ and blue 17″ above the next image', () => {
    expect(refraction(0)).toBeCloseTo(0.57, 2);
    expect(OFFSETS.green).toBeCloseTo(14, 0);
    expect(OFFSETS.blue).toBeCloseTo(17, 0);
    expect(horizonLift(450)).toBeGreaterThan(horizonLift(650));
  });
  it('the shadow overhead is about 3 km up 10 minutes after sunset, and past cirrus by 20', () => {
    expect(shadowHeight(10)).toBeCloseTo(2.8, 0);
    expect(shadowHeight(20)).toBeGreaterThan(10);
  });
});

describe('rainbows', () => {
  it('main bow 42.4° red, 40.6° violet; second 50.4° to 53.6°', () => {
    expect(bowAngle(waterIndex(650))).toBeCloseTo(42.3, 0);
    expect(bowAngle(waterIndex(410))).toBeCloseTo(40.5, 0);
    expect(bowAngle(waterIndex(650), 2)).toBeCloseTo(50.4, 0);
    expect(bowAngle(waterIndex(410), 2)).toBeCloseTo(53.8, 0);
  });
  it('the bow ray enters 86% of the way out, and no ray comes out further', () => {
    const n = waterIndex(650);
    expect(bowRay(n)).toBeCloseTo(0.86, 2);
    for (let b = 0.01; b < 1; b += 0.01) expect(fromAntisolar(b, n, 1)).toBeLessThanOrEqual(bowAngle(n) + 1e-9);
  });
});

describe('halos', () => {
  it('22° and 46° halos', () => {
    expect(prismMin(iceIndex(550))).toBeCloseTo(21.9, 0);
    expect(prismMin(iceIndex(550), 90)).toBeCloseTo(45.9, 0);
  });
  it('sundogs move out as the Sun climbs and vanish above about 61°', () => {
    const n = iceIndex(550);
    expect(sundogDistance(0, n)).toBeCloseTo(21.9, 0);
    expect(sundogDistance(40, n)).toBeCloseTo(27.7, 0);
    expect(Number.isNaN(sundogAzimuth(60, n))).toBe(false);
    expect(Number.isNaN(sundogAzimuth(62, n))).toBe(true);
  });
  it('circumzenithal arc below 32°, circumhorizontal above 58°, never both', () => {
    const n = iceIndex(550);
    expect(Number.isNaN(czaAltitude(32, n))).toBe(false);
    expect(Number.isNaN(czaAltitude(33, n))).toBe(true);
    expect(Number.isNaN(chaAltitude(57, n))).toBe(true);
    expect(Number.isNaN(chaAltitude(59, n))).toBe(false);
    for (let h = 0; h <= 90; h++) {
      const s = halosShown(h, false, true);
      expect(s.includes('circumzenithal arc') && s.includes('circumhorizontal arc')).toBe(false);
    }
    expect(CRITICAL).toBeCloseTo(49.8, 0);
  });
});

describe('twinkling', () => {
  it('a star flickers hard through an eye; a planet or a telescope holds it steady', () => {
    expect(flicker(0, 0.7)).toBeGreaterThan(0.3);
    expect(flicker(30, 0.7)).toBeLessThan(0.12);
    // Mars far away, 4 or 5 arcseconds across, can twinkle.
    expect(flicker(4, 0.7)).toBeGreaterThan(0.12);
    expect(flicker(0, 30)).toBeLessThan(0.12);
  });
});
