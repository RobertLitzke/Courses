// The specimen tray: a lesson figure where the reader picks up stones one at
// a time, runs home tests on them, and names each one, or names two or three
// it could be. Beside the stone, the possibility space: every candidate as a
// dot by hardness and heft, and each test result dims the candidates it rules
// out. A result that tells nothing (a crust, a powder trail) dims nothing.
// A lesson can ask for the bench instead of the plot: a bigger stone in good
// light with the results written beside it, and names that are struck out as
// tests rule them out, for a phone.
// A wrong name gets the test that would have told the two apart.
//
// The course passes in its colours and where the reader's tray progress is
// kept; a lesson's options say which species it opens and which tests.

import { el, svg } from 'didactics/dom';
import { figure, frame, type FigureFactory, type Options } from 'didactics/figure';
import { label, line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { drawStone } from './look';
import { DUSK, sheet } from '../../diagram-art/src/sheet';
import { words } from '../../diagram-art/src/type';
import { hasSpecies, species, type Species } from './species';
import { lookOf, resultFor, type Specimen, specimen as specimenById } from './specimens';
import { compatible, expected, scratchBands, heftBands, TESTS, testInfo, type Result, type TestId } from './tests';
import { named, pickSpecimens, type TrayRecord } from './progress';

export interface TrayColors {
  ink: string;
  soft: string;
  paper: string;
  grid: string;
  good: string;
  bad: string;
  /** The reader's own pick. */
  you: string;
}

export interface TrayConfig {
  colors: TrayColors;
  /** The reader's tray records. */
  read: () => Record<string, TrayRecord>;
  /** Save a specimen's record. */
  write: (id: string, rec: TrayRecord) => void;
  /** Species taught before lesson `lesson`, for review. */
  earlier: (lesson: string) => string[];
}

/** A lesson's tray, as its JSON options. */
export interface TrayOptions extends Options {
  /** The lesson id, for review of earlier species. */
  lesson?: string;
  /** The species this lesson opens. */
  species: string[];
  /** Exactly these specimens, in this order, instead of a random pick. */
  specimens?: string[];
  /** More names to choose from (lookalikes not on the tray). */
  candidates?: string[];
  /** The tests on offer. */
  tests: TestId[];
  /** How many stones. */
  count?: number;
  /** How many of them from earlier lessons. */
  review?: number;
  /** Named right to finish the task. */
  right?: number;
  /** 'bench' for the big stone with its results beside it; the plot of hardness and heft otherwise. */
  look?: 'bench';
}

const W = 400;
const H = 220;
const PLOT = { x0: 224, x1: 392, y0: 20, y1: 196 };
const hx = (h: number) => PLOT.x0 + ((h - 1) / 9) * (PLOT.x1 - PLOT.x0);
const hy = (sg: number) => PLOT.y1 - (Math.log(Math.max(0.3, sg) / 0.3) / Math.log(20 / 0.3)) * (PLOT.y1 - PLOT.y0);

const SHORT: Record<string, string> = {
  'potassium feldspar': 'K-feldspar', 'plagioclase feldspar': 'plagioclase', 'muscovite mica': 'muscovite', 'biotite mica': 'biotite',
  'native copper': 'copper', 'garnet amphibolite': 'garnet rock', 'mica schist': 'schist',
};

/** A species' name short enough for the possibility space: no bracketed gloss, and a few long names shortened. */
export const shortName = (name: string): string => SHORT[name] ?? name.replace(/\s*\(.*\)\s*/, '');

/** A test's result in a few words, for the bench. */
export function benchWord(test: TestId, value: string): string {
  const say: Partial<Record<TestId, Record<string, string>>> = {
    lens: { crystals: 'interlocking crystals', grains: 'grains stuck together', layers: 'thin layers', glass: 'smooth glass, no grains', holes: 'gas holes', one: 'one even material' },
    scratch: { nail: 'soft: a fingernail scratches it', steel: 'medium: steel scratches it', glass: 'hard: it scratches glass' },
    flash: { flat: 'flat faces flash', shell: 'curved, no flash', specks: 'many tiny flashes', dull: 'no flash', sheets: 'thin shiny sheets' },
  };
  return say[test]?.[value] ?? value;
}

/** Break words into lines of about `n` letters. */
function wrap(text: string, n: number): string[] {
  const out = [''];
  for (const w of text.split(' ')) {
    if (out[out.length - 1] && (out[out.length - 1] + ' ' + w).length > n) out.push(w);
    else out[out.length - 1] = (out[out.length - 1] + ' ' + w).trim();
  }
  return out;
}

/** Labels for dots, moved apart so none overlap: each goes right of its dot (left near the right edge), pushed down past any it would cover. */
export function placeTags<T extends { x: number; y: number; text: string }>(tags: T[]): (T & { lx: number; ly: number; anchor: 'start' | 'end' })[] {
  const placed: (T & { lx: number; ly: number; anchor: 'start' | 'end' })[] = [];
  const width = (t: string) => t.length * 5.6;
  for (const t of [...tags].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const anchor: 'start' | 'end' = t.x + 6 + width(t.text) > PLOT.x1 + 6 ? 'end' : 'start';
    const lx = anchor === 'start' ? t.x + 6 : t.x - 6;
    const span = (x: number, a: 'start' | 'end', w: number) => (a === 'start' ? [x, x + w] : [x - w, x]);
    let ly = t.y + 3;
    const [l0, l1] = span(lx, anchor, width(t.text));
    for (let tries = 0; tries < 30; tries++) {
      const hit = placed.find((p) => {
        const [p0, p1] = span(p.lx, p.anchor, width(p.text));
        return p0 < l1 && l0 < p1 && Math.abs(p.ly - ly) < 10;
      });
      const dot = tags.find((d) => d.x > l0 - 5 && d.x < l1 + 5 && Math.abs(d.y - (ly - 3)) < 7);
      if (!hit && !dot) break;
      ly = hit ? hit.ly + 10 : ly + 10;
    }
    placed.push({ ...t, lx, ly, anchor });
  }
  return placed;
}

/** Two species' first difference on the tests given: the test, and what each would show. */
export function separates(a: Species, b: Species, tests: readonly TestId[]): { test: TestId; a: Result; b: Result } | undefined {
  for (const t of tests) {
    if (t === 'wet') continue;
    const ra = expected(a, t);
    const rb = expected(b, t);
    if (ra.value === null || rb.value === null) continue;
    const differ = t === 'scratch'
      ? !scratchBands(a).some((x) => scratchBands(b).includes(x))
      : t === 'heft'
        ? !heftBands(a).some((x) => heftBands(b).includes(x))
        : !compatible(b, t, ra.value);
    if (differ) return { test: t, a: ra, b: rb };
  }
  return undefined;
}

/** Problems with a tray's options: unknown species, specimens or tests. */
export function trayProblems(o: Options | undefined): string[] {
  const t = o as TrayOptions | undefined;
  if (!t) return ['has no options'];
  const out: string[] = [];
  if (!Array.isArray(t.species) || !t.species.length) out.push('names no species');
  for (const s of [...(t.species ?? []), ...(t.candidates ?? [])]) if (!hasSpecies(s)) out.push(`unknown species "${s}"`);
  for (const s of t.specimens ?? []) {
    try { specimenById(s); } catch { out.push(`unknown specimen "${s}"`); }
  }
  if (!Array.isArray(t.tests) || !t.tests.length) out.push('offers no tests');
  for (const x of t.tests ?? []) if (!TESTS.some((y) => y.id === x)) out.push(`unknown test "${x}"`);
  return out;
}

/** The tray as a lesson figure. Goal 'name': name `right` stones right (default 3, or every stone if fewer). */
export function trayFigure(cfg: TrayConfig): FigureFactory {
  const C = cfg.colors;
  return figure<TrayOptions>(['name'], (_ctx, t, options) => {
    const o = options ?? { species: ['quartz'], tests: ['scratch'] };
    const rng = makeRng((Math.random() * 2 ** 32) >>> 0);
    const earlier = o.lesson ? cfg.earlier(o.lesson).filter((s) => !o.species.includes(s)) : [];
    const stones: Specimen[] = o.specimens
      ? o.specimens.map(specimenById)
      : pickSpecimens({ own: o.species, earlier, count: o.count ?? 4, review: o.review ?? (earlier.length ? 1 : 0), tray: cfg.read(), rng });
    const need = Math.min(o.right ?? 3, stones.length);
    // The names on offer: the lesson's species, the stones' species, and any extra lookalikes.
    const names = [...new Set([...o.species, ...stones.map((x) => x.species), ...(o.candidates ?? [])])].map(species);
    names.sort((a, b) => a.name.localeCompare(b.name));

    const bench = o.look === 'bench';
    const art = bench ? sheet(W, H, ...DUSK) : undefined;
    const plain = art ? undefined : frame(W, H, 4);
    const f = art ? frame({ drawing: art.node, lines: 4 }) : plain!;
    const g = svg('g');
    (art ? art.svg : plain!.svg).append(g);
    let at = 0;
    let right = 0;
    let wet = false;
    let lens = false;
    let tilted = false;
    let ran: { test: TestId; result: Result }[] = [];
    let picks: string[] = [];
    let answered = false;

    const stone = () => stones[at];
    const resultOf = (x: Specimen, test: TestId): Result => {
      // A weathered crust hides grains and cleavage until the stone is wet.
      if (x.weathered && !wet && (test === 'lens' || test === 'flash')) return { value: null, text: 'A dull crust hides it. Wet the stone first.' };
      return resultFor(x, test);
    };
    const ruledOut = (s: Species) => ran.some((r) => !compatible(s, r.test, r.result.value));

    const header = el('p.fig-note', {});
    const testRow = el('div.chips', {});
    const nameRow = el('div.chips', {});
    const nameIt = el('button.chip', { type: 'button', onclick: () => answer() }, 'Name it') as HTMLButtonElement;
    const next = el('button.chip', { type: 'button', onclick: () => go(at + 1) }, 'Next stone') as HTMLButtonElement;
    const log = el('p.fig-note', {});
    if (bench) f.controls.append(testRow, el('p.fig-note', {}, 'What is it? Pick one, or up to three it could be.'), nameRow, el('div.chips', {}, nameIt, next));
    else f.controls.append(header, el('p.fig-note', {}, 'Tests'), testRow, el('p.fig-note', {}, 'What is it? Pick one, or up to three it could be.'), nameRow, el('div.chips', {}, nameIt, next), log);

    /** So near steel and glass in hardness that a scratch test can go either way. */
    const close = (x: Specimen) => {
      const [a, b] = species(x.species).hardness;
      return (a + b) / 2 > 4.8 && (a + b) / 2 < 5.8;
    };

    /** The bench's drawing: the stone, and what each test has shown. */
    const drawBench = () => {
      const x = stone();
      const parts: SVGElement[] = [
        svg('ellipse', { cx: 122, cy: 186, rx: 92, ry: 13, fill: '#151022', opacity: 0.5 }),
        drawStone(lookOf(x), { cx: 118, cy: 114, size: lens ? 176 : 200, seed: x.seed, view: { weathered: x.weathered, wet, lens, tilted, lit: true, shine: tilted && !lens ? (ran.find((q) => q.test === 'flash')?.result.value as 'flat' | null) ?? undefined : undefined } }),
        words(14, 24, `Stone ${at + 1} of ${stones.length}`, { as: 'title', edge: 'none' }),
        words(W - 14, 24, `${right} named`, { as: 'note', anchor: 'end', edge: 'none' }),
      ];
      if (lens) parts.push(svg('circle', { cx: 118, cy: 114, r: 88, fill: 'none', stroke: '#c9a45c', 'stroke-width': 5 }), words(118, 214, '10x lens', { as: 'note', anchor: 'middle', edge: 'none' }));
      let y = 58;
      for (const id of o.tests) {
        const r = ran.find((q) => q.test === id);
        const lines = r ? wrap(r.result.value === null ? (id === 'wet' ? 'done' : 'hidden by the crust: wet it') : id === 'scratch' && close(x) ? 'a close call with steel and glass' : benchWord(id, r.result.value), 19) : ['not tried'];
        parts.push(words(246, y, testInfo(id).label, { edge: 'none', color: r ? '#ffcf8a' : '#a899b8' }),
          ...lines.map((text, i) => words(246, y + 16 + i * 15, text, { as: 'note', edge: 'none', color: r ? '#fbeedb' : '#a899b8' })));
        y += 27 + lines.length * 15;
      }
      return parts;
    };

    const paint = () => {
      const x = stone();
      if (bench) {
        redraw(g, ...drawBench());
        controls();
        return;
      }
      const parts: SVGElement[] = [drawStone(lookOf(x), { cx: 104, cy: 108, size: 180, seed: x.seed, view: { weathered: x.weathered, wet, lens, tilted } })];
      if (lens) parts.push(label(104, 210, '10x lens', { size: 'small', anchor: 'middle', soft: true }));
      // The possibility space.
      parts.push(svg('rect', { x: PLOT.x0, y: PLOT.y0, width: PLOT.x1 - PLOT.x0, height: PLOT.y1 - PLOT.y0, fill: 'none', stroke: C.grid }));
      for (const h of [2.5, 5.5]) parts.push(line(hx(h), PLOT.y0, hx(h), PLOT.y1, C.grid, 1, { 'stroke-dasharray': '3 3' }));
      parts.push(label((PLOT.x0 + PLOT.x1) / 2, PLOT.y1 + 16, 'harder →', { size: 'small', anchor: 'middle', soft: true }),
        label(PLOT.x0 - 4, PLOT.y0 + 8, 'heavier', { size: 'small', anchor: 'end', soft: true }),
        label(PLOT.x0 - 4, PLOT.y0 + 20, '↑', { size: 'small', anchor: 'end', soft: true }));
      parts.push(label(hx(1.75), PLOT.y1 - 4, 'nail', { size: 'small', anchor: 'middle', soft: true }),
        label(hx(4), PLOT.y1 - 4, 'steel', { size: 'small', anchor: 'middle', soft: true }),
        label(hx(7.75), PLOT.y1 - 4, 'glass', { size: 'small', anchor: 'middle', soft: true }));
      const dots: SVGElement[] = [];
      const tags: { x: number; y: number; text: string; fill: string }[] = [];
      for (const s of names) {
        const out = ruledOut(s);
        const chosen = picks.includes(s.id);
        const cx = hx((s.hardness[0] + s.hardness[1]) / 2);
        const cy = hy((s.sg[0] + s.sg[1]) / 2);
        const isTruth = answered && s.id === x.species;
        dots.push(svg('circle', { cx, cy, r: chosen || isTruth ? 5 : 3.5, fill: isTruth ? C.good : chosen ? C.you : out ? C.paper : C.ink, stroke: out ? C.grid : C.ink, 'stroke-width': 1, opacity: out && !chosen ? 0.5 : 1 }));
        if (!out || chosen || isTruth) tags.push({ x: cx, y: cy, text: shortName(s.name), fill: isTruth ? C.good : chosen ? C.you : C.ink });
      }
      parts.push(...dots, ...placeTags(tags).map((tg) => {
        const g2: SVGElement[] = [label(tg.lx, tg.ly, tg.text, { size: 'small', fill: tg.fill, anchor: tg.anchor === 'end' ? 'end' : undefined })];
        if (Math.abs(tg.ly - 3 - tg.y) > 4) g2.unshift(line(tg.x, tg.y, tg.anchor === 'end' ? tg.lx + 2 : tg.lx - 2, tg.ly - 3, C.grid, 1));
        return g2;
      }).flat());
      redraw(g, ...parts);
      controls();
      header.textContent = `Stone ${at + 1} of ${stones.length}. Named right: ${right}.`;
      log.textContent = ran.length ? ran.map((r) => `${testInfo(r.test).label}: ${r.result.value ?? 'tells nothing'}`).join(' · ') : '';
    };

    const controls = () => {
      // Test buttons, each marked once run.
      testRow.replaceChildren(...o.tests.map((id) => {
        const done = ran.some((r) => r.test === id) || (id === 'wet' && wet) || (id === 'lens' && lens);
        return el(`button.chip${done ? '.on' : ''}`, { type: 'button', onclick: () => run(id) }, testInfo(id).label);
      }));
      nameRow.replaceChildren(...names.map((s) => {
        const b = el(`button.chip${picks.includes(s.id) ? '.on' : ''}`, { type: 'button', onclick: () => toggle(s.id) }, s.name) as HTMLButtonElement;
        if (ruledOut(s) && !picks.includes(s.id)) {
          b.style.opacity = '0.45';
          if (bench) b.style.textDecoration = 'line-through';
        }
        b.disabled = answered;
        return b;
      }));
      nameIt.disabled = answered || !picks.length;
      next.style.display = answered && at < stones.length - 1 ? '' : 'none';
    };

    const run = (id: TestId) => {
      const x = stone();
      if (id === 'wet') wet = true;
      if (id === 'lens') lens = !lens;
      if (bench && id !== 'lens') lens = false;
      if (id === 'flash') tilted = true;
      const r = resultOf(x, id);
      ran = [...ran.filter((q) => q.test !== id), { test: id, result: r }];
      f.readout.textContent = r.text;
      paint();
    };

    const toggle = (id: string) => {
      if (answered) return;
      picks = picks.includes(id) ? picks.filter((p) => p !== id) : [...picks, id].slice(-3);
      paint();
    };

    const answer = () => {
      if (answered || !picks.length) return;
      const x = stone();
      const truth = species(x.species);
      const ok = picks.includes(truth.id);
      answered = true;
      cfg.write(x.id, named(cfg.read()[x.id], ok, Date.now()));
      const note = x.note ? ` ${x.note}` : '';
      const tests = o.tests;
      if (ok && picks.length === 1) {
        right++;
        f.readout.textContent = `Right: ${truth.name}. ${truth.about}${note}`;
      } else if (ok) {
        right++;
        const other = picks.filter((p) => p !== truth.id).map(species)[0];
        const sep = separates(truth, other, tests);
        f.readout.textContent = `Right: it was ${truth.name}, one of your ${picks.length}.${sep ? ` ${testInfo(sep.test).label} would have settled it: ${sep.a.text.toLowerCase()}` : ` ${truth.about}`}${note}`;
      } else {
        const wrong = species(picks[0]);
        const sep = separates(truth, wrong, tests);
        f.readout.textContent = `It was ${truth.name}, not ${wrong.name}.${sep ? ` ${testInfo(sep.test).label}: on this one, ${sep.a.text.charAt(0).toLowerCase()}${sep.a.text.slice(1)} On ${wrong.name}, ${sep.b.text.charAt(0).toLowerCase()}${sep.b.text.slice(1)}` : ` ${truth.about} The tests here cannot tell those two apart, so picking both would have counted.`}${note}`;
      }
      paint();
      if (right >= need) t.done();
    };

    const go = (k: number) => {
      at = Math.min(k, stones.length - 1);
      wet = false;
      lens = false;
      tilted = false;
      ran = [];
      picks = [];
      answered = false;
      f.readout.textContent = bench ? 'Run tests on the stone, then name it. A result strikes out the names it rules out.' : 'Run tests on the stone, then name it. Dots on the right are the candidates by hardness and heft; each result fades the ones it rules out.';
      paint();
    };
    go(0);
    return f.node;
  }, { options: trayProblems });
}
