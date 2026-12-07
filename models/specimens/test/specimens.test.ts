// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { SPECIES, species } from '../src/species';
import { SPECIMENS, resultFor, specimen } from '../src/specimens';
import { compatible, expected, heftBand, scratchBand, TESTS } from '../src/tests';
import { cleanTray, named, pickSpecimens, shaky } from '../src/progress';
import { separates, trayFigure, trayProblems } from '../src/tray';
import { drawStone } from '../src/look';
import { makeRng } from 'didactics/rng';

globalThis.IntersectionObserver ??= class { observe() {} disconnect() {} } as unknown as typeof IntersectionObserver;

describe('the species', () => {
  it('have unique ids and sane ranges', () => {
    expect(new Set(SPECIES.map((s) => s.id)).size).toBe(SPECIES.length);
    for (const s of SPECIES) {
      expect(s.hardness[0], s.id).toBeLessThanOrEqual(s.hardness[1]);
      expect(s.hardness[0], s.id).toBeGreaterThanOrEqual(1);
      expect(s.hardness[1], s.id).toBeLessThanOrEqual(10);
      expect(s.sg[0], s.id).toBeLessThanOrEqual(s.sg[1]);
      expect(s.about.length, s.id).toBeGreaterThan(20);
    }
  });
  it('know the reference values', () => {
    expect(species('quartz').hardness).toEqual([7, 7]);
    expect(species('calcite').hardness).toEqual([3, 3]);
    expect(species('diamond').hardness).toEqual([10, 10]);
    expect(species('gold').sg[1]).toBe(19.3);
    expect(species('magnetite').magnet).toBe('strong');
    expect(species('calcite').fizz).toBe('fizzes');
    expect(species('dolomite').fizz).toBe('powder');
    expect(species('pumice').floats).toBe(true);
  });
});

describe('the specimens', () => {
  it('have unique ids and real species', () => {
    expect(new Set(SPECIMENS.map((x) => x.id)).size).toBe(SPECIMENS.length);
    for (const x of SPECIMENS) expect(() => species(x.species), x.id).not.toThrow();
  });
  it('draw', () => {
    for (const x of SPECIMENS) {
      const g = drawStone(species(x.species).look, { cx: 100, cy: 100, size: 150, seed: x.seed, view: { weathered: true, lens: true, tilted: true } });
      expect(g.childNodes.length, x.id).toBeGreaterThan(1);
    }
  });
  it('give each specimen its own odd results', () => {
    expect(resultFor(specimen('basalt-nomag'), 'magnet').value).toBe('no');
    expect(resultFor(specimen('basalt'), 'magnet').value).toBe('weak');
    expect(resultFor(specimen('sandstone-weathered'), 'scratch').value).toBeNull();
  });
});

describe('the tests', () => {
  it('band hardness and heft as a pocket kit does', () => {
    expect(scratchBand(2)).toBe('nail');
    expect(scratchBand(3)).toBe('steel');
    expect(scratchBand(7)).toBe('glass');
    expect(heftBand(0.5)).toBe('floats');
    expect(heftBand(2.65)).toBe('ordinary');
    expect(heftBand(7.5)).toBe('very heavy');
  });
  it('leave no streak on minerals harder than porcelain', () => {
    expect(expected(species('quartz'), 'streak').value).toBe('none');
    expect(expected(species('hematite'), 'streak').value).toBe('red-brown');
    expect(expected(species('pyrite'), 'streak').value).toBe('greenish black');
  });
  it('rule candidates in and out', () => {
    expect(compatible(species('quartz'), 'scratch', 'glass')).toBe(true);
    expect(compatible(species('calcite'), 'scratch', 'glass')).toBe(false);
    expect(compatible(species('basalt'), 'magnet', 'no')).toBe(true);
    expect(compatible(species('magnetite'), 'magnet', 'no')).toBe(false);
    expect(compatible(species('quartz'), 'fizz', null)).toBe(true);
  });
  it('find the test that separates lookalikes', () => {
    const ids = TESTS.map((t) => t.id);
    expect(separates(species('quartz'), species('calcite'), ['scratch', 'fizz'])?.test).toBe('scratch');
    expect(separates(species('marble'), species('quartzite'), ['fizz'])?.test).toBe('fizz');
    expect(separates(species('pyrite'), species('gold'), ids)).toBeTruthy();
  });
});

describe('the tray progress', () => {
  it('keeps only sane records of real specimens', () => {
    expect(cleanTray({ quartz: { right: 2, wrong: 1, at: 5 }, nope: { right: 1 }, calcite: 'x' })).toEqual({ quartz: { right: 2, wrong: 1, at: 5 } });
    expect(cleanTray(null)).toEqual({});
  });
  it('brings back missed specimens first', () => {
    const tray = { 'basalt-weathered': named(undefined, false, 1) };
    expect(shaky(tray['basalt-weathered'])).toBe(true);
    const picked = pickSpecimens({ own: ['granite'], earlier: ['basalt', 'quartz', 'calcite'], count: 3, review: 1, tray, rng: makeRng(1) });
    expect(picked.map((x) => x.id)).toContain('basalt-weathered');
    expect(picked.length).toBe(3);
  });
});

describe('the tray figure', () => {
  const store: Record<string, { right: number; wrong: number; at: number }> = {};
  const fig = trayFigure({
    colors: { ink: '#000000', soft: '#555555', paper: '#ffffff', grid: '#cccccc', good: '#00aa00', bad: '#aa0000', you: '#ff8800' },
    read: () => store,
    write: (id, r) => { store[id] = r; },
    earlier: () => [],
  });
  const ctx = () => ({ save: {} as never, closed: new AbortController().signal, score: () => {} });
  it('checks its options', () => {
    expect(trayProblems({ species: ['quartz'], tests: ['scratch'] })).toEqual([]);
    expect(trayProblems({ species: ['unobtainium'], tests: ['taste'] })).toHaveLength(2);
  });
  it('is done once the stones are named right', async () => {
    const h = fig(ctx(), 'name', { species: ['quartz', 'calcite'], specimens: ['quartz', 'calcite'], tests: ['scratch', 'fizz'], right: 2 });
    const click = (text: string) => [...h.node.querySelectorAll('button')].find((b) => b.textContent === text)!.dispatchEvent(new Event('click'));
    click('Scratch');
    expect(h.node.textContent).toContain('scratches glass');
    click('quartz');
    click('Name it');
    expect(h.node.textContent).toContain('Right: quartz');
    click('Next stone');
    click('quartz');
    click('Name it');
    expect(h.node.textContent).toContain('It was calcite, not quartz');
    expect(store.calcite.wrong).toBe(1);
  });
});

describe('the possibility space labels', () => {
  it('never lets two labels overlap, nor a label cover a dot', async () => {
    const { placeTags, shortName } = await import('../src/tray');
    const tags = ['quartz', 'granite', 'potassium feldspar', 'obsidian', 'garnet amphibolite'].map((n, i) => ({ x: 330 + i * 3, y: 100, text: shortName(n) }));
    const out = placeTags(tags);
    for (let i = 0; i < out.length; i++) {
      for (let k = i + 1; k < out.length; k++) {
        const near = Math.abs(out[i].ly - out[k].ly) < 10;
        const w = (t: string) => t.length * 5.6;
        const a = out[i].anchor === 'start' ? [out[i].lx, out[i].lx + w(out[i].text)] : [out[i].lx - w(out[i].text), out[i].lx];
        const b = out[k].anchor === 'start' ? [out[k].lx, out[k].lx + w(out[k].text)] : [out[k].lx - w(out[k].text), out[k].lx];
        expect(near && a[0] < b[1] && b[0] < a[1]).toBe(false);
      }
    }
    expect(shortName('jade (nephrite)')).toBe('jade');
    expect(shortName('potassium feldspar')).toBe('K-feldspar');
  });
});
