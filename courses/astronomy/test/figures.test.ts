// @vitest-environment happy-dom
// Every figure the lessons name builds, and each one with a task can reach it.
import { describe, expect, it } from 'vitest';
import { isDiagram } from 'didactics/blocks';
import { emptyProgress } from 'didactics/progress';
import { circular, escape, loop, shot } from '../src/figures/cannon';
import { marsMiss } from '../src/figures/loops';
import { rainSlant, tilt } from '../src/figures/parallax';
import { asDay, FUELS, lasts } from '../src/figures/sunshine';
import { sunFarther } from '../src/figures/shadows';
import { FIGURES } from '../src/figures';
import { NEPTUNE_AT } from '../src/figures/neptune';
import { WRITTEN } from '../src/lessons';

const context = () => ({ save: emptyProgress('metric'), closed: new AbortController().signal, score: () => {} });

function setSlider(node: HTMLElement, n: number, value: number): void {
  const input = node.querySelectorAll('input[type=range]')[n] as HTMLInputElement;
  input.value = String(value);
  input.dispatchEvent(new Event('input'));
}

/** Set a slider and let go of it, as a figure that counts only where the reader stops needs. */
function stopAt(node: HTMLElement, n: number, value: number): void {
  setSlider(node, n, value);
  node.querySelectorAll('input[type=range]')[n].dispatchEvent(new Event('change'));
}

const click = (node: HTMLElement, text: string) => {
  const b = [...node.querySelectorAll('button')].find((x) => x.textContent?.trim() === text);
  if (!b) throw new Error(`no button "${text}"`);
  b.dispatchEvent(new Event('click'));
};

const guess = (node: HTMLElement, choice: string) => {
  click(node, choice);
  click(node, 'Lock it in');
};

describe('figures', () => {
  it('all build', () => {
    for (const l of WRITTEN) for (const p of l.parts) for (const b of p.blocks) {
      if (!isDiagram(b)) continue;
      const handle = FIGURES[b.id](context(), b.goal, b.options);
      expect(handle.node, `${l.id}: ${b.id}`).toBeInstanceOf(HTMLElement);
    }
  });

  it('lesson 1: the Earth’s size, the flat Earth, the half Moon', async () => {
    const sh = FIGURES.shadow(context(), 'matched');
    setSlider(sh.node, 0, 40000);
    await expect(sh.done).resolves.toBeUndefined();
    const flat = FIGURES.flat(context(), 'ruled-out');
    guess(flat.node, 'Yes, at the right height');
    setSlider(flat.node, 0, 6350);
    setSlider(flat.node, 1, 4600);
    await expect(flat.done).resolves.toBeUndefined();
    const moon = FIGURES['half-moon'](context(), 'true-angle');
    // Each degree nearer a right angle moves the Sun farther than the last.
    expect(sunFarther(89) - sunFarther(88)).toBeGreaterThan(2 * (sunFarther(88) - sunFarther(87)));
    stopAt(moon.node, 0, 89.9);
    expect(moon.node.textContent).toContain('Too far');
    stopAt(moon.node, 0, 89.85);
    expect(moon.node.textContent).toContain('390 Moon distances');
    expect(moon.node.textContent).toContain('about 20 times as far');
    await expect(moon.done).resolves.toBeUndefined();
  });

  it('lesson 2: Mars runs backwards, and an ellipse is fast near the Sun', async () => {
    const r = FIGURES.retrograde(context(), 'backwards');
    guess(r.node, 'Narrower');
    for (let d = 0; d <= 720; d += 10) setSlider(r.node, 0, d);
    await expect(r.done).resolves.toBeUndefined();
    const e = FIGURES.ellipse(context(), 'fast-near');
    guess(e.node, 'Nearest the Sun');
    setSlider(e.node, 0, 0.6);
    await expect(e.done).resolves.toBeUndefined();
    const sq = FIGURES.squeeze(context(), 'ellipse');
    expect(Math.max(...marsMiss(0).map(Math.abs))).toBeGreaterThan(7);
    stopAt(sq.node, 0, 0.8);
    expect(sq.node.textContent).toContain('Too far');
    stopAt(sq.node, 0, 0.43);
    expect(sq.node.textContent).toContain('meets every point');
    await expect(sq.done).resolves.toBeUndefined();
  });

  it('lesson 3: Newton’s cannon orbits, and only the inverse square closes', async () => {
    const c = FIGURES.cannon(context(), 'circle');
    // Fired too slowly, it lands; the goal waits for a shot that circles.
    click(c.node, 'Fire');
    expect(c.node.textContent).toContain('lands');
    setSlider(c.node, 0, 7.65);
    click(c.node, 'Fire');
    await expect(c.done).resolves.toBeUndefined();
    const law = FIGURES.law(context(), 'closed');
    setSlider(law.node, 0, 2.5);
    setSlider(law.node, 0, 2);
    expect(circular).toBeCloseTo(7.67, 2);
    expect(escape).toBeCloseTo(10.85, 2);
    expect(shot(5).landed).toBe(true);
    expect(shot(7.7).landed).toBe(false);
    // The path drawn agrees with Kepler: 9 km/s climbs to its worked-out height.
    expect(Math.max(...shot(9).path.map(([x, y]) => Math.hypot(x, y))) - 6371).toBeCloseTo(loop(9).high, -2);
    await expect(law.done).resolves.toBeUndefined();
  });

  it('lesson 4: Neptune is found', async () => {
    const u = FIGURES.uranus(context(), 'found');
    guess(u.node, 'Behind Uranus, pulling it back');
    setSlider(u.node, 0, Math.round(((NEPTUNE_AT % 360) + 360) % 360));
    for (let m = 5; m <= 40 && !u.node.textContent?.includes('That fits'); m += 0.5) setSlider(u.node, 1, m);
    await expect(u.done).resolves.toBeUndefined();
  });

  it('lesson 5: 61 Cygni’s parallax', async () => {
    const p = FIGURES.parallax(context(), 'bessel');
    guess(p.node, 'It halves');
    // The slider runs on a log scale from 2 to 100 light-years, in thousandths.
    setSlider(p.node, 0, Math.round((Math.log(11.4 / 2) / Math.log(50)) * 1000));
    await expect(p.done).resolves.toBeUndefined();
    const ab = FIGURES.aberration(context(), 'speed');
    // Rain first: running half as fast as it falls, it comes down the tipped umbrella. Then starlight.
    expect(rainSlant(4)).toBeCloseTo(26.6, 1);
    stopAt(ab.node, 1, 4);
    expect(ab.node.textContent).toContain('you stay dry');
    click(ab.node, 'Starlight');
    stopAt(ab.node, 2, Math.log10(10060));
    expect(ab.node.textContent).toContain('matches Bradley');
    await expect(ab.done).resolves.toBeUndefined();
    expect(tilt(300000 / 29.8)).toBeCloseTo(20.5, 0);
  });

  it('lesson 6: cool gas makes dark lines, and five elements explain the Sun', async () => {
    const b = FIGURES.bench(context(), 'dark-lines');
    guess(b.node, 'A dark gap');
    await expect(b.done).resolves.toBeUndefined();
    const s = FIGURES['sun-lines'](context(), 'all-matched');
    for (const e of ['Hydrogen', 'Sodium', 'Magnesium', 'Iron', 'Calcium']) click(s.node, e);
    await expect(s.done).resolves.toBeUndefined();
  });

  it('lesson 7: glow goes red and blue, never green', async () => {
    const g = FIGURES.glow(context(), 'no-green');
    setSlider(g.node, 0, Math.log10(3000));
    setSlider(g.node, 0, Math.log10(15000));
    await expect(g.done).resolves.toBeUndefined();
  });

  it('lesson 8: hydrogen peaks near 10,000 K', async () => {
    const l = FIGURES.lines(context(), 'peak');
    guess(l.node, 'The Sun is too cool to show its hydrogen');
    setSlider(l.node, 0, Math.log10(9800));
    await expect(l.done).resolves.toBeUndefined();
  });

  it('lesson 9: Betelgeuse is a supergiant', async () => {
    const h = FIGURES.hr(context(), 'betelgeuse');
    guess(h.node, 'Hundreds of times wider than the Sun');
    setSlider(h.node, 0, Math.log10(3600));
    setSlider(h.node, 1, 2.9);
    await expect(h.done).resolves.toBeUndefined();
  });

  it('lesson 10: fusion lasts long enough, and the Sun keeps itself steady', async () => {
    const f = FIGURES.fuel(context(), 'fusion');
    expect(FUELS.map((x) => lasts(x.f) > 4.55e9)).toEqual([false, false, true]);
    expect(asDay(lasts(FUELS[1].f))).toBe('10 minutes');
    click(f.node, 'Shrinking');
    click(f.node, 'Fusing');
    expect(f.node.textContent).toContain('outlasts the Earth');
    await expect(f.done).resolves.toBeUndefined();
    const th = FIGURES.thermostat(context(), 'steady');
    setSlider(th.node, 0, 0.1);
    click(th.node, 'The star can swell');
    await expect(th.done).resolves.toBeUndefined();
  });

  it('a guess kept from before the rework does no harm', async () => {
    for (const [id, goal] of [['half-moon', 'true-angle'], ['squeeze', 'ellipse'], ['aberration', 'speed'], ['fuel', 'fusion'], ['light-clock', 'clock'], ['gps', 'gps'], ['s2', 'mass'], ['ripples', 'galaxies']] as const) {
      const keep = () => {};
      const f = FIGURES[id]({ ...context(), memo: { kept: 2, keep } } as unknown as ReturnType<typeof context>, goal);
      let met = false;
      void f.done!.then(() => (met = true));
      await new Promise((r) => setTimeout(r, 0));
      expect(met, id).toBe(false);
      expect(f.node.textContent, id).not.toContain('Your guess');
      expect(f.node.querySelector('input[type=range]:disabled'), id).toBeNull();
    }
  });
});
