// @vitest-environment happy-dom
// The circuits behave as a 555 does, every figure the lessons name builds, and
// the ones with a task can reach it.
import { describe, expect, it } from 'vitest';
import { isDiagram } from 'didactics/blocks';
import { emptyProgress } from 'didactics/progress';
import { FIGURES } from '../src/figures';
import { WRITTEN } from '../src/lessons';
import { cents, cycle, filtered, freqFormula, lowpassGain, pin5, sizes, spectrum, timing, tone } from '../src/circuit';
import { withR1, SUM } from '../src/figures/shapes';
import { pitchAt, OWN, siren, swing } from '../src/figures/voltage';
import { stageCorner } from '../src/figures/filter';

globalThis.IntersectionObserver ??= class { observe() {} disconnect() {} } as unknown as typeof IntersectionObserver;
globalThis.requestAnimationFrame ??= ((cb: FrameRequestCallback) => setTimeout(() => cb(0), 0)) as unknown as typeof requestAnimationFrame;

const context = () => ({ save: emptyProgress('metric'), closed: new AbortController().signal, score: () => {} });

export function setSlider(node: HTMLElement, n: number, value: number): void {
  const input = node.querySelectorAll('input[type=range]')[n] as HTMLInputElement;
  input.value = String(value);
  input.dispatchEvent(new Event('input'));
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

/** The slider position for a value on a log slider of 1000 positions. */
const logPos = (v: number, min: number, max: number) => Math.round((Math.log(v / min) / Math.log(max / min)) * 1000);

describe('the circuit', () => {
  it('runs at the textbook frequency, whatever the battery', () => {
    const a = { r1: 1e3, r2: 15.9e3, c: 100e-9 };
    expect(timing(a).freq).toBeCloseTo(440, -1);
    expect(Math.abs(cents(timing(a).freq, freqFormula(1e3, 15.9e3, 100e-9)))).toBeLessThan(5);
    expect(timing({ ...a, vcc: 4.5 }).freq).toBeCloseTo(timing(a).freq, 6);
    expect(timing({ ...a, c: 200e-9 }).freq).toBeCloseTo(timing(a).freq / 2, 6);
  });

  it('has the pulse width (R1 + R2) / (R1 + 2 R2), and no 3rd harmonic at two thirds', () => {
    const r1 = SUM / 3;
    const a = withR1(r1);
    expect(timing(a).width).toBeCloseTo(2 / 3, 6);
    expect(timing(a).freq).toBeCloseTo(220, 6);
    const h = sizes(spectrum(cycle(a, 'out', 2048), 6));
    expect(h[2] / h[0]).toBeLessThan(0.01);
    expect(h[1] / h[0]).toBeGreaterThan(0.3);
  });

  it('filters one harmonic three times the corner to about a third', () => {
    expect(lowpassGain(660, 220)).toBeCloseTo(0.316, 2);
    for (const n of [1, 2, 4]) expect(lowpassGain(1000, stageCorner(1000, n), n)).toBeCloseTo(Math.SQRT1_2, 3);
    const s = spectrum(cycle(withR1(1e3), 'out', 1024), 5);
    const f = filtered(s, 220, 220, 1);
    expect(Math.hypot(...f[3]) / Math.hypot(...s[3])).toBeCloseTo(0.316, 2);
  });

  it('moves the pitch from pin 5: lower volts, higher note, an octave near 3.8 V', () => {
    expect(pitchAt(3) / pitchAt(OWN)).toBeGreaterThan(2);
    expect(pitchAt(7) / pitchAt(OWN)).toBeLessThan(1);
    expect(Math.abs(cents(pitchAt(3.83), pitchAt(OWN)) - 1200)).toBeLessThan(15);
    expect(pin5(6, 1e9)).toBeCloseTo(6, 3);
    expect(pin5(0, 3.333e3)).toBeCloseTo(3, 1);
  });

  it('jumps between two notes from the slow output and sweeps from its capacitor', () => {
    const two = swing(siren('out', 47e3, 4.7e3));
    expect(two.semitones).toBeGreaterThan(3);
    const shallow = swing(siren('cap', 10e3, 100e3));
    expect(shallow.semitones).toBeLessThan(1.5);
  });

  it('plays a whole number of cycles at the right pitch', () => {
    const a = withR1(1e3);
    const v = tone(spectrum(cycle(a, 'out', 1024), 40), 220, 44100);
    expect(v.length).toBeCloseTo(44100, -2);
    // Zero crossings going up: one a cycle.
    let ups = 0;
    for (let i = 1; i < v.length; i++) if (v[i - 1] < 0 && v[i] >= 0) ups++;
    expect(ups).toBeCloseTo(220, -1);
  });
});

describe('figures', () => {
  it('all build', () => {
    for (const l of WRITTEN) for (const p of l.parts) for (const b of p.blocks) {
      if (!isDiagram(b)) continue;
      const handle = FIGURES[b.id](context(), b.goal, b.options);
      expect(handle.node, `${l.id}: ${b.id}`).toBeInstanceOf(HTMLElement);
    }
  });

  it('lesson 1: smaller capacitors make a note, and the pot tunes A 440', async () => {
    const n = FIGURES.astable(context(), 'note');
    setSlider(n.node, 0, 7);
    await expect(n.done).resolves.toBeUndefined();
    const t = FIGURES.astable(context(), 'tune');
    setSlider(t.node, 0, 6); // 100 nF
    setSlider(t.node, 1, logPos(15.9e3, 1e3, 100e3));
    await expect(t.done).resolves.toBeUndefined();
    const m = FIGURES.astable(context(), 'match', { target: 220 });
    setSlider(m.node, 1, logPos(32.3e3, 1e3, 100e3));
    await expect(m.done).resolves.toBeUndefined();
  });

  it('lesson 1: half the battery, the same note', async () => {
    const b = FIGURES.battery(context(), 'same');
    guess(b.node, 'It stays the same');
    click(b.node, '4.5 V');
    await expect(b.done).resolves.toBeUndefined();
  });

  it('lesson 2: the thirds, the ramp and the reed', async () => {
    const th = FIGURES.tilt(context(), 'thirds');
    setSlider(th.node, 0, logPos(SUM / 3, 1e3, 60e3));
    await expect(th.done).resolves.toBeUndefined();
    const r = FIGURES.tilt(context(), 'ramp');
    click(r.node, 'Listen to the capacitor');
    setSlider(r.node, 0, 1000);
    await expect(r.done).resolves.toBeUndefined();
    const m = FIGURES.tilt(context(), 'match', { target: { tap: 'out', r1: 50e3, name: 'The reed' } });
    setSlider(m.node, 0, logPos(50e3, 1e3, 60e3));
    await expect(m.done).resolves.toBeUndefined();
  });

  it('lesson 3: a higher note gets duller, notes across two octaves, four stages, and the flute', async () => {
    const f = FIGURES.rc(context(), 'track');
    guess(f.node, 'It gets duller');
    setSlider(f.node, 1, 0);
    setSlider(f.node, 1, 1000);
    await expect(f.done).resolves.toBeUndefined();
    const s = FIGURES.rc(context(), 'steep');
    click(s.node, 'Four');
    await expect(s.done).resolves.toBeUndefined();
    const m = FIGURES.rc(context(), 'match', { target: { r: 39.8e3, stages: 4, note: 220, name: 'flute' } });
    click(m.node, 'Four');
    setSlider(m.node, 0, logPos(39.8e3, 1e3, 100e3));
    await expect(m.done).resolves.toBeUndefined();
  });

  it('cv: a guess kept from the old question is not taken for an answer to this one', async () => {
    for (const kept of [0, 3]) {
      const f = FIGURES.cv({ ...context(), memo: { kept, keep: () => {}, restored: false } } as never, 'octave');
      await new Promise((ok) => setTimeout(ok));
      expect(f.node.textContent).toContain('Does the note go up or down?');
      expect(f.node.textContent).not.toContain('Your guess was');
    }
  });

  it('rc: a guess kept from the old question is not taken for an answer to this one', async () => {
    for (const kept of [0, 2]) {
      const f = FIGURES.rc({ ...context(), memo: { kept, keep: () => {}, restored: false } } as never, 'track');
      await new Promise((ok) => setTimeout(ok));
      expect(f.node.textContent).toContain('What happens to its sound?');
      expect(f.node.textContent).not.toContain('Your guess was');
    }
  });

  it('lesson 4: an octave up from pin 5, both slow waves, and the two-tone siren', async () => {
    const c = FIGURES.cv(context(), 'octave');
    guess(c.node, 'Up: each climb is shorter');
    expect(c.node.textContent).toContain('Your guess was right');
    setSlider(c.node, 0, 3.83);
    await expect(c.done).resolves.toBeUndefined();
    const s = FIGURES.siren(context(), 'both');
    click(s.node, "Slow 555's capacitor");
    await expect(s.done).resolves.toBeUndefined();
    const m = FIGURES.siren(context(), 'match', { target: { from: 'out', r2: 68e3, rm: 2.2e3, name: 'siren' } });
    setSlider(m.node, 0, logPos(68e3, 4.7e3, 150e3));
    setSlider(m.node, 1, logPos(2.2e3, 1e3, 100e3));
    await expect(m.done).resolves.toBeUndefined();
  });
});
