// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/figures';
import { commitWait, twoPcOutcome, twoPcScript, type TwoPcOptions } from '../src/figures/spanner';
import { click, context, setSlider } from './helpers';

const cases: TwoPcOptions[] = [
  { crash: false, paxos: false },
  { crash: true, paxos: false },
  { crash: true, paxos: true },
  { crash: false, paxos: true },
];

describe('spanner: two-phase commit', () => {
  it('a dead coordinator blocks plain 2PC far longer than 2PC over Paxos groups', () => {
    expect(twoPcOutcome({ crash: false, paxos: false }).blocked).toBe(0);
    const plain = twoPcOutcome({ crash: true, paxos: false });
    const paxos = twoPcOutcome({ crash: true, paxos: true });
    expect(plain.blocked).toBeGreaterThan(5 * paxos.blocked);
  });

  it('the drawing releases the locks when the outcome says, inside the drawing', () => {
    for (const o of cases) {
      const s = twoPcScript(o);
      const releases = s.marks.filter((m) => m.text === 'unlocks').map((m) => m.at);
      expect(releases).toEqual([twoPcOutcome(o).release, twoPcOutcome(o).release]);
      expect(Math.max(...releases)).toBeLessThan(s.tMax);
      expect(s.lanes.some((l) => l.id === 'C2')).toBe(o.paxos);
    }
  });

  it('the figure is done once the Paxos version has played through', async () => {
    let done = false;
    const h = FIGURES['spanner-2pc'](context(), 'unblocked');
    h.done!.then(() => (done = true));
    click(h.node, 'Coordinator dies after the votes');
    setSlider(h.node, 0, 140);
    await Promise.resolve();
    expect(done).toBe(false);
    click(h.node, 'Each is a Paxos group');
    setSlider(h.node, 0, 70);
    await Promise.resolve();
    expect(done).toBe(true);
  });
});

describe('spanner: TrueTime', () => {
  it('order is certain once the wait is the whole width of the doubt', () => {
    for (const eps of [1, 4, 7, 10]) {
      expect(commitWait(eps, 0).overlap).toBe(2 * eps);
      expect(commitWait(eps, 2 * eps - 0.5).safe).toBe(false);
      expect(commitWait(eps, 2 * eps).safe).toBe(true);
    }
  });

  it('the figure is done when the bar has just cleared the stamp, not before and not long after', async () => {
    let done = false;
    const h = FIGURES['spanner-truetime'](context(), 'ordered');
    h.done!.then(() => (done = true));
    setSlider(h.node, 0, 7.5);
    setSlider(h.node, 0, 20);
    await Promise.resolve();
    expect(done).toBe(false);
    expect(h.node.textContent).toContain('certain since 8 ms');
    setSlider(h.node, 0, 8);
    await Promise.resolve();
    expect(done).toBe(true);
  });
});
