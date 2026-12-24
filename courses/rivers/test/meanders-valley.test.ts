// @vitest-environment happy-dom
// Lesson 5's showpiece: the river that paints its valley. The spacing of the
// loops is not put in, so it is checked against the rule of thumb the lesson
// gives (Leopold and Wolman 1960: 10.9 widths for real rivers, most 10 to 14).
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/figures';
import { grown, makeGround, GW, FILL, FINE } from '../src/figures/meanders-valley-ground';
import { bends, course, cutNecks, flow, measure, METERS, northWall, pull, southWall, W, WIDTH, type Line } from '../src/figures/meanders-valley-river';
import { click, context } from './helpers';

const straight = (y = 188) => course([[0, y], [W, y]]);

/** The first loops of a river that began straight: the year they are plain to see, and their spacing. */
const firstLoops = (y: number, from: number) => {
  let line = straight(y);
  for (let yr = 0; yr < 900; yr += 2) {
    line = flow(line, from + yr).line;
    const m = measure(line);
    if (m.winding > 1.15) return { year: yr, spacing: m.spacing };
  }
  return { year: Infinity, spacing: 0 };
};

describe('the river', () => {
  it('measures a bend as width over radius', () => {
    const r = 21;
    const arc: Line = { x: [], y: [] };
    for (let a = 0; a < 3; a += 0.15) { arc.x.push(100 + r * Math.sin(a)); arc.y.push(100 - r * Math.cos(a)); }
    expect(Math.abs(bends(arc)[10])).toBeCloseTo(WIDTH / r, 2);
  });

  it('leaves a straight river straight for a while, then bends it into loops 11 to 14 widths apart', () => {
    const runs = [130, 165, 188, 210, 240].map((y, i) => firstLoops(y, 1000 * i));
    const mean = runs.reduce((s, r) => s + r.spacing, 0) / runs.length;
    expect(mean).toBeGreaterThan(11);
    expect(mean).toBeLessThan(14);
    for (const r of runs) { expect(r.year).toBeGreaterThan(150); expect(r.year).toBeLessThan(700); }
  });

  it('winds more and more, cuts loops off, and then stops getting longer', () => {
    let line = straight();
    let loops = 0;
    const winding: number[] = [];
    for (let yr = 0; yr < 2400; yr += 2) {
      const next = flow(line, yr);
      line = next.line;
      loops += next.loops.length;
      if (yr % 200 === 0) winding.push(measure(line).winding);
    }
    expect(winding[0]).toBeLessThan(1.01);
    expect(Math.max(...winding)).toBeGreaterThan(2);
    expect(Math.max(...winding)).toBeLessThan(6);
    expect(loops).toBeGreaterThan(10);
    for (let i = 0; i < line.x.length; i++) if (line.x[i] > 0 && line.x[i] < W) {
      expect(line.y[i]).toBeGreaterThan(northWall(line.x[i]) - WIDTH * 2);
      expect(line.y[i]).toBeLessThan(southWall(line.x[i]) + WIDTH * 2);
    }
  });

  it('wears the bank hardest downstream of the middle of a bend, at about a meter a year', () => {
    const line: Line = { x: [], y: [] };
    for (let x = 0; x < W; x += 3) { line.x.push(x); line.y.push(188 + 14 * Math.sin((2 * Math.PI * x) / 90)); }
    const [c, p] = [bends(line), pull(line)];
    const peak = (v: number[], a: number, b: number) => v.slice(a, b).reduce((m, q, i) => (Math.abs(q) > Math.abs(v[m]) ? i + a : m), a);
    const mid = peak(c, 61, 75);
    expect(peak(p, 61, 80)).toBeGreaterThan(mid);
    const next = flow(line, 0).line;
    const moved = Math.max(...next.x.slice(60, 90).map((x, i) => Math.min(...line.x.map((a, k) => Math.hypot(a - x, line.y[k] - next.y[i + 60]))))) * METERS / 2;
    expect(moved).toBeGreaterThan(0.2);
    expect(moved).toBeLessThan(6);
  });

  it('takes the short way where a drawn loop crosses itself', () => {
    const l = course([[0, 190], [260, 190], [260, 100], [150, 100], [150, 260], [W, 260]]);
    expect(cutNecks(l).loops).toHaveLength(0);
    expect(measure(l).winding).toBeLessThan(2);
  });
});

describe('the ground', () => {
  it('keeps the year the river left, and an old channel as a lake that fills', () => {
    const g = makeGround(straight(), 0);
    const cell = 188 * FINE * GW + 200 * FINE;
    expect(g.left[cell]).toBe(0);
    g.move(course([[0, 280], [W, 280]]));
    expect(g.lake[cell]).toBeGreaterThan(0.3);
    expect(g.look().water[cell * 4 + 3]).toBeGreaterThan(60);
    g.year += FILL * 1.4;
    expect(g.look().water[cell * 4 + 3]).toBe(0);
    expect(grown(500)).toBeGreaterThan(grown(100));
  });
});

it('meanders-valley: straighten the river and run it until a loop is cut off', async () => {
  let done = false;
  const h = FIGURES['meanders-valley'](context('metric'), 'loops');
  void h.done?.then(() => (done = true));
  const ready = () => ![...h.node.querySelectorAll('button')].some((b) => b.disabled);
  for (let i = 0; i < 1500 && !ready(); i++) await new Promise((r) => setTimeout(r, 10));
  expect(ready()).toBe(true);
  click(h.node, 'Straighten it');
  expect(h.node.textContent).toContain('runs straight');
  await Promise.resolve();
  expect(done).toBe(false);
  // Frames as fast as they come, each worth its full step.
  let clock = performance.now();
  const real = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = ((f: FrameRequestCallback) => { clock += 60; return setTimeout(() => f(clock), 0) as unknown as number; }) as typeof requestAnimationFrame;
  const box = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = () => ({ top: 10, bottom: 300, left: 0, right: 400, width: 400, height: 372 }) as DOMRect;
  try {
    click(h.node, 'Run the years');
    for (let i = 0; i < 1500 && !done; i++) await new Promise((r) => setTimeout(r, 10));
  } finally {
    globalThis.requestAnimationFrame = real;
    Element.prototype.getBoundingClientRect = box;
  }
  expect(done).toBe(true);
}, 40000);
