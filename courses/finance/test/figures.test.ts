// @vitest-environment happy-dom
// Every figure the lessons name builds, and the ones with a task can reach it.
import { describe, expect, it } from 'vitest';
import { isDiagram } from 'didactics/blocks';
import { FIGURES } from '../src/figures';
import { WRITTEN } from '../src/lessons';
import { simulate, starts } from '../src/engine/history';
import { amt } from '../src/engine/tax';
import { bridge } from '../src/figures/early-access';
import { safeWithWork, worthOfWork } from '../src/figures/later';
import { layers, ptPensionTaxUsd, usPensionTax } from '../src/figures/portugal';
import { located, pots } from '../src/figures/taxable';
import { click, context, guess, setSlider, stopAt } from './helpers';

/** Whether a figure's task is done yet. */
const met = async (h: { done?: Promise<void> }) => {
  let yes = false;
  void h.done?.then(() => { yes = true; });
  await Promise.resolve();
  await Promise.resolve();
  return yes;
};

describe('figures', () => {
  it('all build', () => {
    for (const l of WRITTEN) for (const p of l.parts) for (const b of p.blocks) {
      if (!isDiagram(b)) continue;
      const handle = FIGURES[b.id](context(), b.goal, b.options);
      expect(handle.node, `${l.id}: ${b.id}`).toBeInstanceOf(HTMLElement);
    }
  });

  it('lesson 1: the income cancels, and the savings rate moves the date', async () => {
    const inc = FIGURES.income(context(), 'income');
    setSlider(inc.node, 0, 200_000);
    await expect(inc.done).resolves.toBeUndefined();
    expect(inc.node.textContent).toContain('only the share saved changes the date');
    const yrs = FIGURES.years(context(), 'sooner');
    setSlider(yrs.node, 0, 0.26);
    expect(yrs.node.textContent).toContain('First reach it by saving more');
    setSlider(yrs.node, 0, 0.27);
    expect(await met(yrs), 'one way is not enough').toBe(false);
    setSlider(yrs.node, 0, 0.2);
    setSlider(yrs.node, 1, 0.065);
    expect(await met(yrs)).toBe(false);
    setSlider(yrs.node, 1, 0.07);
    await expect(yrs.done).resolves.toBeUndefined();
    expect(yrs.node.textContent).toMatch(/seven more points of saving do what two more points of return do.*from 50% to 60% saves 3\.\d/);
  });

  it('lessons 2 to 6: guesses, then the tasks', async () => {
    const cyc = FIGURES.cycling(context(), 'cycle');
    expect(cyc.node.textContent).toContain('5 of 123 starts ran out, all between 1965 and 1969');
    expect(cyc.node.textContent).toContain('Retired in 1966: empty in year 25');
    setSlider(cyc.node, 0, 0.05);
    setSlider(cyc.node, 1, 0.8);
    await expect(cyc.done).resolves.toBeUndefined();

    const ord = FIGURES.order(context(), 'order');
    guess(ord.node, 'Ends with about three times the start');
    click(ord.node, 'Backwards');
    expect(ord.node.textContent).toMatch(/ends with 3\.\d times/);
    click(ord.node, 'Shuffled');
    click(ord.node, 'Shuffled');
    await expect(ord.done).resolves.toBeUndefined();

    const win = FIGURES.window(context(), 'window');
    setSlider(win.node, 0, 10);
    await expect(win.done).resolves.toBeUndefined();
    expect(win.node.textContent).toContain('0.88');

    const hor = FIGURES.horizon(context(), 'horizon');
    guess(hor.node, 'Much less than halfway');
    expect(hor.node.textContent).toContain('Your guess was right');
    setSlider(hor.node, 0, 50);
    await expect(hor.done).resolves.toBeUndefined();
    expect(hor.node.textContent).toContain('1966, could spend 3.29%, 11% less than over 30 years, for 67% more years');

    const cape = FIGURES.cape(context(), 'cape');
    setSlider(cape.node, 0, 36);
    await expect(cape.done).resolves.toBeUndefined();

    const rules = FIGURES.rules(context(), 'rules');
    setSlider(rules.node, 0, 17);
    expect(rules.node.textContent).toContain('$15k to live on, 38% of the first year’s');
    setSlider(rules.node, 0, 30);
    expect(rules.node.textContent).toContain('lowest $15k');
    expect(await met(rules)).toBe(false);
    for (const r of ['Guardrails', 'VPW', 'Floor']) click(rules.node, r);
    await expect(rules.done).resolves.toBeUndefined();

    const gl = FIGURES.glide(context(), 'glide');
    setSlider(gl.node, 0, 0);
    setSlider(gl.node, 1, 0);
    expect(gl.node.textContent).toContain('63 of 123');
    setSlider(gl.node, 0, 0.3);
    setSlider(gl.node, 1, 0.7);
    expect(gl.node.textContent).toContain('3.66%');
    setSlider(gl.node, 0, 0.7);
    setSlider(gl.node, 1, 0.3);
    await expect(gl.done).resolves.toBeUndefined();
  });

  it('lessons 7 to 14: guesses, then the tasks', { timeout: 30_000 }, async () => {
    const st = FIGURES.stack(context(), 'stack');
    expect(st.node.textContent).toContain('no federal tax');
    stopAt(st.node, 1, 100_000);
    expect(await met(st), 'gains lifted before the band was ever full').toBe(false);
    stopAt(st.node, 1, 0);
    stopAt(st.node, 0, 130_000);
    expect(st.node.textContent).toContain('The 0 percent band is full to the line');
    stopAt(st.node, 1, 60_000);
    expect(st.node.textContent).toContain('$2,840 on ordinary income');
    expect(st.node.textContent).toContain('lifted $59k of gains over the line');
    await expect(st.done).resolves.toBeUndefined();

    const mg = FIGURES.marginal(context(), 'marginal');
    setSlider(mg.node, 1, 60_000);
    setSlider(mg.node, 0, 100_000);
    expect(mg.node.textContent).toContain('$270');
    await expect(mg.done).resolves.toBeUndefined();

    const bk = FIGURES.buckets(context(), 'buckets');
    guess(bk.node, 'Pre-tax, by about an eighth');
    setSlider(bk.node, 1, 0.22);
    expect(bk.node.textContent).toContain('Equal rates, equal results');
    setSlider(bk.node, 1, 0);
    await expect(bk.done).resolves.toBeUndefined();

    const br = FIGURES.bridge(context(), 'bridge');
    expect(br.node.textContent).toContain('4 years have to be paid from pre-tax money early');
    stopAt(br.node, 0, 600_000);
    expect(await met(br), 'far too much is not an answer').toBe(false);
    stopAt(br.node, 0, 240_000);
    expect(br.node.textContent).toContain('$240k just fills the gap');
    expect(bridge(50, 60_000, 220_000, 60_000, 1_200_000).gapYears).toBe(1);
    expect(await met(br), 'one age of stopping').toBe(false);
    stopAt(br.node, 1, 45);
    expect(br.node.textContent).toContain('makes no difference');
    await expect(br.done).resolves.toBeUndefined();

    const fl = FIGURES.fill(context(), 'fill');
    stopAt(fl.node, 0, 90_000);
    expect(fl.node.textContent).toContain('The gains just touch the line');
    stopAt(fl.node, 0, 100_000);
    expect(fl.node.textContent).toContain('$8,975');
    expect(fl.node.textContent).toContain('lifted $9k of gains over the line');
    expect(await met(fl)).toBe(false);
    stopAt(fl.node, 1, 80_000);
    stopAt(fl.node, 0, 50_000);
    expect(fl.node.textContent).toContain('More gains leave less room');
    await expect(fl.done).resolves.toBeUndefined();

    const ac = FIGURES.aca(context(), 'aca');
    setSlider(ac.node, 0, 84_000);
    expect(ac.node.textContent).toContain('$8,366');
    setSlider(ac.node, 0, 85_000);
    expect(ac.node.textContent).toContain('pays the full $24,000');
    setSlider(ac.node, 0, 60_000);
    await expect(ac.done).resolves.toBeUndefined();

    const wd = FIGURES.withdraw(context(), 'withdraw');
    guess(wd.node, 'Pre-tax accounts first');
    for (const c of ['Pre-tax first', 'Fill 12%', 'Fill 22%']) click(wd.node, c);
    await expect(wd.done).resolves.toBeUndefined();

    const tp = FIGURES.torpedo(context(), 'torpedo');
    let found = false;
    void tp.done?.then(() => { found = true; });
    await Promise.resolve();
    expect(found, 'the torpedo is not found for the reader').toBe(false);
    setSlider(tp.node, 0, 110_000);
    expect(tp.node.textContent).toContain('up the brackets');
    setSlider(tp.node, 0, 50_000);
    expect(tp.node.textContent).toContain('85 cents of benefits');
    await expect(tp.done).resolves.toBeUndefined();

    const fo = FIGURES.formula(context(), 'formula');
    guess(fo.node, 'The $60,000 earner’s');
    expect(fo.node.textContent).toContain('check is 23% smaller, the $60k earner’s 29%');
    setSlider(fo.node, 1, 35);
    setSlider(fo.node, 1, 12);
    expect(fo.node.textContent).toContain('46% smaller, the $60k earner’s 45%. About even: the higher earner');
    await expect(fo.done).resolves.toBeUndefined();

    const cl = FIGURES.claim(context(), 'claim');
    setSlider(cl.node, 1, 62);
    setSlider(cl.node, 1, 70);
    expect(cl.node.textContent).toContain('past about 80');
    await expect(cl.done).resolves.toBeUndefined();

    const cap = FIGURES.capstone(context(), 'capstone');
    setSlider(cap.node, 1, 70_000);
    await expect(cap.done).resolves.toBeUndefined();
  });
  it('branch P: Portugal against the US', async () => {
    const pt = FIGURES['pt-tax'](context(), 'pt-tax');
    guess(pt.node, 'Portugal, by far');
    expect(pt.node.textContent).toMatch(/Portugal takes 2\.9 times what the US does: \$8,3\d\d against \$2,840/);
    // The piles are engraved with the same rates that make the totals.
    for (const income of [30_000, 60_000, 200_000]) for (const joint of [true, false]) {
      const sum = (c: 'us' | 'pt') => layers(c, income, joint).reduce((s, [lo, hi, r]) => s + (hi - lo) * r, 0);
      expect(sum('us')).toBeCloseTo(usPensionTax(income, joint), 4);
      expect(sum('pt')).toBeCloseTo(ptPensionTaxUsd(income, joint), 4);
    }
    setSlider(pt.node, 0, 150_000);
    await expect(pt.done).resolves.toBeUndefined();

    const two = FIGURES['two-countries'](context(), 'two-countries');
    setSlider(two.node, 1, 100_000);
    await expect(two.done).resolves.toBeUndefined();
  });
  it('branch W: Washington gains and estate', async () => {
    const g = FIGURES['wa-gains'](context(), 'wa-gains');
    click(g.node, 'Shares');
    click(g.node, 'Lock it in');
    expect(g.node.textContent).toContain('You were right');
    expect(g.node.textContent).toContain('$8,540');
    setSlider(g.node, 0, 100_000);
    await expect(g.done).resolves.toBeUndefined();

    const e = FIGURES['wa-estate'](context(), 'wa-estate');
    guess(e.node, 'The first to die’s');
    expect(e.node.textContent).toContain('The first tray stands empty and the survivor’s runs over by $3M');
    click(e.node, 'Trust at first death');
    expect(e.node.textContent).toContain('$390,000 less');
    await expect(e.done).resolves.toBeUndefined();
  });
  it('branch T: location and heirs', async () => {
    const l = FIGURES.location(context(), 'location');
    setSlider(l.node, 0, 0);
    setSlider(l.node, 0, 1);
    expect(l.node.textContent).toContain('$4.62M, 5.7% more');
    click(l.node, '12% bracket');
    expect(l.node.textContent).toContain('the largest pile the 12% bracket allows');
    expect(await met(l), 'a tap on the bracket alone').toBe(false);
    setSlider(l.node, 0, 0);
    expect(l.node.textContent).toContain('10.1% in the 12% bracket, 5.7% in the 22% bracket');
    // The mixtures run between the two placements the lesson quotes.
    for (const [s, bonds] of [[1, true], [0, false]] as const) expect(pots(30, 500_000, 0.22, 0.15, s).total).toBeCloseTo(located(30, 500_000, 0.22, 0.15, bonds), 2);
    await expect(l.done).resolves.toBeUndefined();

    const h = FIGURES.heirs(context(), 'heirs');
    click(h.node, '12%');
    expect(h.node.textContent).toContain('$880k');
    await expect(h.done).resolves.toBeUndefined();
  });
  it('branch E: the withholding gap and the AMT', async () => {
    const r = FIGURES['rsu-gap'](context(), 'rsu-gap');
    expect(r.node.textContent).toContain('$18,830 is still owed');
    setSlider(r.node, 0, 60_000);
    setSlider(r.node, 1, 20_000);
    await expect(r.done).resolves.toBeUndefined();

    const a = FIGURES.amt(context(), 'amt');
    stopAt(a.node, 0, 100_000);
    expect(a.node.textContent).toContain('They sold nothing, and still owe $18,386 more');
    expect(await met(a)).toBe(false);
    stopAt(a.node, 0, 30_000);
    expect(amt(300_000, 35_000, 'joint').amt).toBeGreaterThan(0);
    expect(a.node.textContent).toContain('no AMT up to $30k');
    await expect(a.done).resolves.toBeUndefined();
  });
  it('branches C, H and S: survivor, IRMAA, part-time work', async () => {
    const s = FIGURES.survivor(context(), 'survivor');
    expect(s.node.textContent).toContain('$6,544 more');
    setSlider(s.node, 0, 150_000);
    await expect(s.done).resolves.toBeUndefined();

    const m = FIGURES.irmaa(context(), 'irmaa');
    setSlider(m.node, 0, 218_000);
    expect(m.node.textContent).toContain('no surcharge');
    setSlider(m.node, 0, 219_000);
    expect(m.node.textContent).toContain('The first dollar over $218,000 brought $2,297');
    setSlider(m.node, 0, 300_000);
    expect(await met(m)).toBe(false);
    setSlider(m.node, 0, 500_000);
    await expect(m.done).resolves.toBeUndefined();

    const p = FIGURES['part-time'](context(), 'part-time');
    expect(p.node.textContent).toContain('$39,576 a year for life');
    expect(worthOfWork(20_000, 0)).toBeCloseTo(1.55, 1);
    stopAt(p.node, 0, 30);
    expect(p.node.textContent).toContain('It comes too late to help much');
    expect(await met(p)).toBe(false);
    // Pay a few years in beats pay at once only for starts that sank late, such as 1966, which sets the limit.
    const own = (s: number, from: number) => {
      let [lo, hi] = [0, 0.2];
      for (let i = 0; i < 30; i++) {
        const rate = (lo + hi) / 2;
        if (simulate({ start: s, years: 45, stocks: 0.6, rule: { kind: 'constant', rate }, income: (y) => (y >= from && y < from + 10 ? 20_000 : 0) }).ranOut < 0) lo = rate;
        else hi = rate;
      }
      return lo * 1e6;
    };
    expect(starts(45).filter((s) => own(s, 0) > own(s, 8) + 1)).toHaveLength(94);
    for (const from of [0, 8, 17, 30]) expect(own(1966, from)).toBeCloseTo(safeWithWork(20_000, 10, from), 0);
    stopAt(p.node, 0, 17);
    expect(p.node.textContent).toContain('The bars are level');
    await expect(p.done).resolves.toBeUndefined();
  }, { timeout: 30_000 });

  it('a guess saved at the old questions is left out, and one at the new is kept', async () => {
    const back = async (id: string, kept: number) => {
      let now: unknown;
      const h = FIGURES[id]({ ...context(), memo: { kept, keep: (v: unknown) => { now = v; }, restored: false } } as never, id);
      await Promise.resolve();
      await Promise.resolve();
      return { text: h.node.textContent ?? '', node: h.node, saved: () => now };
    };
    for (const id of Object.keys(FIGURES).filter((x) => ['stack', 'amt', 'fill', 'rules', 'irmaa', 'part-time', 'horizon', 'pt-tax', 'years', 'formula', 'location', 'bridge', 'wa-gains', 'wa-estate'].includes(x))) {
      for (const old of [0, 1, 2]) expect((await back(id, old)).text, `${id} ${old}`).not.toMatch(/guess was|You were right|Only the shares count/);
    }
    const first = await back('pt-tax', 1);
    guess(first.node, 'Portugal, by far');
    expect((await back('pt-tax', first.saved() as number)).text).toContain('Your guess was right');
    const taps = await back('wa-gains', 1);
    click(taps.node, 'The house');
    click(taps.node, 'Lock it in');
    expect((await back('wa-gains', taps.saved() as number)).text).toContain('You chose the house');
  });
});
