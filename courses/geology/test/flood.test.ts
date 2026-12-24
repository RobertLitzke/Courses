// The Bretz showpiece's water: run on the real relief, it has to stay in the
// valley when small, find the three spillways when large, and lose none.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeTerrarium, type Relief, type ReliefMeta } from 'didactics/maps';
import sharp from 'sharp';
import { beforeAll, describe, expect, it } from 'vitest';
import { makeFlood } from '../src/figures/flood-sim';

let relief: Relief;
beforeAll(async () => {
  const at = fileURLToPath(new URL('../public/maps/scablands', import.meta.url));
  const meta = JSON.parse(readFileSync(`${at}.json`, 'utf8')) as ReliefMeta;
  const { data, info } = await sharp(`${at}.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  relief = { meta, width: info.width, height: info.height, z: decodeTerrarium(data, info.width, info.height) };
});

const held = (f: ReturnType<typeof makeFlood>) => f.depth.reduce((a, b) => a + b, 0);

describe('the flood on the real land', () => {
  it('keeps the Mississippi’s record flood in the valley', () => {
    const f = makeFlood(relief, { step: 5 });
    f.run(86400 * 2, 70_000);
    expect(f.through().every((q) => q < 1000)).toBe(true);
  }, 30_000);
  it('sends ten million cubic meters a second through all three spillways, however the time is cut up', () => {
    const whole = makeFlood(relief, { step: 5 });
    whole.run(86400, 1e7);
    const bits = makeFlood(relief, { step: 5 });
    while (bits.time < 86400 - 1) bits.run(Math.min(691, 86400 - bits.time), 1e7);
    whole.through().forEach((q, i) => {
      expect(q).toBeGreaterThan(1e6);
      expect(Math.abs(bits.through()[i] / q - 1)).toBeLessThan(0.03);
    });
  }, 30_000);
  it('makes and loses no water before any reaches Pasco', () => {
    const f = makeFlood(relief, { step: 5 });
    const [before, dx] = [held(f), 412 * 5];
    f.run(6 * 3600, 1e7);
    expect(((held(f) - before) * dx * dx) / (6 * 3600 * 1e7)).toBeCloseTo(1, 1);
  }, 30_000);
  it('runs through all three spillways hours before it reaches Pasco', () => {
    const f = makeFlood(relief, { step: 5 });
    f.run(15 * 3600, 1e7);
    expect(f.through().every((q) => q > 50_000)).toBe(true);
    expect(f.atPasco()).toBeLessThan(5);
    f.run(15 * 3600, 1e7);
    expect(f.atPasco()).toBeGreaterThan(5);
  }, 30_000);
  it('sends most of it down Grand Coulee once that is cut', () => {
    const f = makeFlood(relief, { step: 5, cut: true });
    f.run(86400, 1e7);
    const [coulee, crab, cheney] = f.through();
    expect(coulee).toBeGreaterThan((crab + cheney) * 5);
  }, 30_000);
});
