// The specimen tray: a lesson figure where the reader picks up stones one at
// a time, runs home tests on them, and names each one, or names two or three
// it could be. Beside it the possibility space: every candidate as a dot by
// hardness and heft, its axes fitted to the candidates. A result shows in
// three places: on the test's own button (or under the stone, where there is
// room), as a lit band on the chart for a scratch or a heft, and in the
// candidates it rules out, whose dots empty and whose names are struck
// through. A result that tells nothing (a crust, a powder trail) rules
// nothing out. A wrong name gets the test that would have told the two apart.
//
// The course passes in its colours and where the reader's tray progress is
// kept; a lesson's options say which species it opens and which tests.

import { el, svg } from 'didactics/dom';
import { figure, frame, type FigureFactory, type Options } from 'didactics/figure';
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { drawStone } from './look';
import { DUSK, sheet } from '../../diagram-art/src/sheet';
import { words } from '../../diagram-art/src/type';
import { hasSpecies, species, type Species } from './species';
import { lookOf, resultFor, type Specimen, specimen as specimenById } from './specimens';
import { compatible, expected, scratchBands, heftBands, TESTS, testInfo, type Result, type TestId } from './tests';
import { named, pickSpecimens, type TrayRecord } from './progress';

export interface TrayColors {
  good: string;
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
}

const W = 400;
const SHORT: Record<string, string> = {
  'potassium feldspar': 'K-feldspar', 'plagioclase feldspar': 'plagioclase', 'muscovite mica': 'muscovite', 'biotite mica': 'biotite',
  'native copper': 'copper', 'garnet amphibolite': 'garnet rock', 'mica schist': 'schist', 'banded iron formation': 'banded iron',
};

/** A species' name short enough for the possibility space: no bracketed gloss, and a few long names shortened. */
export const shortName = (name: string): string => SHORT[name] ?? name.replace(/\s*\(.*\)\s*/, '');

/** A test's result in a few words, for the bench. */
export function benchWord(test: TestId, value: string): string {
  const say: Partial<Record<TestId, Record<string, string>>> = {
    lens: { crystals: 'interlocking crystals', grains: 'grains stuck together', layers: 'thin layers', glass: 'smooth, no grains', holes: 'gas holes', one: 'one even material' },
    scratch: { nail: 'a nail marks it', steel: 'steel marks it', glass: 'it marks glass' },
    flash: { flat: 'flat faces flash', shell: 'curved, no flash', specks: 'many tiny flashes', dull: 'no flash', sheets: 'thin shiny sheets' },
  };
  return say[test]?.[value] ?? value;
}

/** A test's name as a result is written on the bench, where its button is too long. */
const SAID: Partial<Record<TestId, string>> = { wet: 'Wet', lens: '10x lens', flash: 'Turned' };

/** Labels for dots, moved apart so none overlap: each goes right of its dot (left near the right edge), pushed down past any it would cover, or to the nearest free place above or below when `top` says how high a label may go. */
export function placeTags<T extends { x: number; y: number; text: string }>(tags: T[], o: { right?: number; letter?: number; line?: number; top?: number; bottom?: number; left?: number } = {}): (T & { lx: number; ly: number; anchor: 'start' | 'end' })[] {
  const placed: (T & { lx: number; ly: number; anchor: 'start' | 'end' })[] = [];
  const { right = 392, letter = 5.6, line: gap = 10, top } = o;
  const width = (t: string) => t.length * letter;
  // With room above, a label that can sit beside its own dot goes first, so one that has to move never takes its place.
  const crowded = (t: T) => (top === undefined ? 0 : Number(tags.some((d) => d !== t && Math.abs(d.y - t.y) < gap + 2 && (t.x + 6 + width(t.text) > right + 6 ? d.x < t.x && d.x > t.x - 11 - width(t.text) : d.x > t.x && d.x < t.x + 11 + width(t.text)))));
  for (const t of [...tags].sort((a, b) => crowded(a) - crowded(b) || a.y - b.y || a.x - b.x)) {
    const first: 'start' | 'end' = t.x + 6 + width(t.text) > right + 6 ? 'end' : 'start';
    const span = (x: number, a: 'start' | 'end', w: number) => (a === 'start' ? [x, x + w] : [x - w, x]);
    const side = (anchor: 'start' | 'end') => {
      const lx = anchor === 'start' ? t.x + 6 : t.x - 6;
      const [l0, l1] = span(lx, anchor, width(t.text));
      const taken = (at: number) => {
        const hit = placed.find((p) => {
          const [p0, p1] = span(p.lx, p.anchor, width(p.text));
          return p0 < l1 && l0 < p1 && Math.abs(p.ly - at) < gap;
        });
        const dot = tags.find((d) => d.x > l0 - 5 && d.x < l1 + 5 && Math.abs(d.y - (at - 3)) < (top === undefined ? gap - 3 : gap + 2));
        return hit ? hit.ly + gap : dot ? at + gap : null;
      };
      return { lx, taken, fits: l0 >= (o.left ?? -Infinity) && l1 <= right + 6 };
    };
    let anchor = first;
    let { lx, taken } = side(first);
    let ly = t.y + 3;
    if (top === undefined) {
      for (let tries = 0, next = taken(ly); next !== null && tries < 30; tries++, next = taken(ly)) ly = next;
    } else {
      // With room above as well, take the nearest free place either way, on whichever side of the dot has one nearer.
      const spots = Array.from({ length: 160 }, (_, i) => t.y + 3 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 2).filter((at) => at >= top && at <= (o.bottom ?? Infinity));
      const best = (['start', 'end'] as const).map((a) => ({ a, ...side(a) })).filter((s) => s.fits || s.a === first).map((s) => ({ ...s, at: spots.find((at) => s.taken(at) === null) })).filter((s) => s.at !== undefined)
        .sort((p, q) => Math.abs(p.at! - t.y - 3) + (p.a === first ? 0 : 8) - Math.abs(q.at! - t.y - 3) - (q.a === first ? 0 : 8))[0];
      if (best) [anchor, lx, taken, ly] = [best.a, best.lx, best.taken, best.at!];
      else if (o.bottom !== undefined) ly = Infinity; // no room in the box: left unnamed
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

    // Many names or many tests need the room: a smaller stone, a bigger chart, and results on the test buttons.
    const many = names.length > 8 || o.tests.length > 4;
    const H = many ? 286 : 268;
    const art = sheet(W, H, ...DUSK);
    const f = frame({ drawing: art.node, lines: 4 });
    const g = svg('g');
    art.svg.append(g);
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
      if (test === 'scratch' && close(x)) return { ...resultFor(x, test), text: 'Too hard for a nail, and close to steel and glass: each just marks it, or it just marks them. The scratch rules out only what a nail marks.' };
      return resultFor(x, test);
    };
    // Near steel and glass, a scratch may go either way, so it rules out only the names a nail marks.
    const allows = (s: Species, r: { test: TestId; result: Result }) => (r.test === 'scratch' && r.result.value !== null && close(stone()) ? scratchBands(s).some((b) => b !== 'nail') : compatible(s, r.test, r.result.value));
    const ruledOut = (s: Species) => ran.some((r) => !allows(s, r));

    const testRow = el('div.chips', {});
    const nameRow = el('div.chips', {});
    const nameIt = el('button.chip', { type: 'button', onclick: () => answer() }, 'Name it') as HTMLButtonElement;
    const next = el('button.chip', { type: 'button', onclick: () => go(at + 1) }, 'Next stone') as HTMLButtonElement;
    const ask = el('div.fig-row', {}, el('p.fig-note', { style: 'margin:0;flex:1' }, 'What is it? (up to three)'), nameIt, next);
    if (many) for (const r of [testRow, nameRow]) r.style.gap = '6px';
    f.controls.append(testRow, nameRow, ask);

    /** So near steel and glass in hardness that a scratch test can go either way. */
    const close = (x: Specimen) => {
      const [a, b] = species(x.species).hardness;
      return (a + b) / 2 > 4.8 && (a + b) / 2 < 5.8;
    };

    /** What a test showed, in a few words. */
    const says = (r: { test: TestId; result: Result }) => (r.result.value === null ? (r.test === 'wet' ? 'rules nothing out' : 'hidden: wet it first') : r.test === 'scratch' && close(stone()) ? 'near steel and glass' : benchWord(r.test, r.result.value));

    /** The stone in good light, what the tests have shown, and the chart. */
    const drawing = () => {
      const x = stone();
      const [cx, cy, size] = many ? [76, 112, 128] : [96, 112, 164];
      const parts: SVGElement[] = [
        svg('ellipse', { cx: cx + 3, cy: cy + size * 0.37, rx: size * 0.45, ry: 11, fill: '#151022', opacity: 0.5 }),
        drawStone(lookOf(x), { cx, cy, size: lens ? size * 0.89 : size, seed: x.seed, view: { weathered: x.weathered, wet, lens, tilted, lit: true, shine: tilted && !lens ? (ran.find((q) => q.test === 'flash')?.result.value as 'flat' | null) ?? undefined : undefined } }),
        words(12, 22, `Stone ${at + 1} of ${stones.length}, ${right} right`, { as: 'title', edge: 'none' }),
      ];
      if (lens) parts.push(svg('circle', { cx, cy, r: size * 0.445, fill: 'none', stroke: '#c9a45c', 'stroke-width': 5 }));
      const left = names.filter((n) => !ruledOut(n)).length;
      if (many) {
        parts.push(words(12, 208, ran.length ? `${left} of ${names.length} names left` : 'No tests run yet', { edge: 'none', color: ran.length ? '#ffcf8a' : '#b9a9c4' }));
        const last = ran.at(-1);
        if (last) parts.push(words(12, 226, `${SAID[last.test] ?? testInfo(last.test).label}:`, { as: 'note', edge: 'none', color: '#e6dbe8' }), words(12, 242, says(last), { as: 'note', edge: 'none' }));
      } else {
        // What the tests have shown, under the stone.
        ran.forEach((r, i) => {
          const t0 = words(12, 208 + i * 16, `${SAID[r.test] ?? testInfo(r.test).label}: `, { edge: 'none', color: '#ffcf8a' });
          const t1 = svg('tspan', { fill: '#fbeedb', 'font-weight': 500 });
          t1.textContent = says(r);
          t0.append(t1);
          parts.push(t0);
        });
        if (!ran.length) parts.push(words(12, 208, 'No tests run yet', { as: 'note', edge: 'none', color: '#b9a9c4' }));
      }

      // The possibility space, its axes fitted to the candidates. Heft runs by ratios, as a hand feels it.
      const box = { x0: many ? 164 : 212, x1: 392, y0: 32, y1: H - 54 };
      const mids = names.map((s) => ({ s, h: (s.hardness[0] + s.hardness[1]) / 2, g: Math.log((s.sg[0] + s.sg[1]) / 2) }));
      const hMax = Math.max(8, ...mids.map((m) => m.h + 0.6));
      const [g0, g1] = [Math.min(...mids.map((m) => m.g)), Math.max(...mids.map((m) => m.g))];
      const span = Math.max(0.16, g1 - g0);
      const hMin = Math.max(0.6, Math.min(...mids.map((m) => m.h)) - 1.4);
      const px = (h: number) => box.x0 + ((Math.max(h, hMin) - hMin) / (hMax - hMin)) * (box.x1 - box.x0);
      const py = (g: number) => (box.y0 + box.y1) / 2 - 8 - ((g - (g0 + g1) / 2) / span) * (box.y1 - box.y0 - 56);
      const scratched = ran.find((r) => r.test === 'scratch')?.result.value;
      const bands = [{ id: 'nail', from: 0.6, to: 2.5, says: ['a nail', 'marks it'] }, { id: 'steel', from: 2.5, to: 5.5, says: ['steel', 'marks it'] }, { id: 'glass', from: 5.5, to: hMax, says: ['it marks', 'glass'] }];
      const felt = ran.find((r) => r.test === 'heft')?.result.value;
      for (const b of bands.filter((q) => px(q.to) > box.x0)) {
        const roomy = px(b.to) - px(b.from) > 40;
        const lit = scratched && (close(x) ? b.id !== 'nail' : b.id === scratched);
        parts.push(svg('rect', { x: px(b.from), y: box.y0, width: px(b.to) - px(b.from), height: box.y1 - box.y0, fill: lit ? '#ffcf8a' : '#15121f', opacity: lit ? 0.26 : 0.34, stroke: '#cdbfd6', 'stroke-width': 0.8 }),
          ...(roomy ? b.says : [b.id]).map((line, i) => words(Math.max((px(b.from) + px(b.to)) / 2, box.x0 + 10), box.y1 + 15 + i * 14, line, { as: 'note', anchor: 'middle', edge: 'none', color: lit ? '#ffcf8a' : '#e6dbe8' })));
      }
      if (felt) {
        // The heft a hand gives, as a band across the chart.
        const HEFT: Record<string, [number, number]> = { floats: [0.01, 1], light: [1, 2.3], ordinary: [2.3, 3.2], heavy: [3.2, 4.6], 'very heavy': [4.6, 99] };
        const [lo, hi] = HEFT[felt].map((v) => Math.max(box.y0, Math.min(box.y1, py(Math.log(v)))));
        parts.push(svg('rect', { x: box.x0, y: hi, width: box.x1 - box.x0, height: Math.max(0, lo - hi), fill: '#ffcf8a', opacity: 0.2 }));
      }
      parts.push(words(box.x0, 22, 'heavier for its size ↑', { as: 'note', edge: 'none', color: '#e6dbe8' }),
        words((box.x0 + box.x1) / 2, box.y1 + 46, 'harder →', { as: 'note', anchor: 'middle', edge: 'none', color: '#cdbfd6' }));
      const tags: { x: number; y: number; text: string; fill: string }[] = [];
      for (const { s, h, g } of mids) {
        const out = ruledOut(s);
        const chosen = picks.includes(s.id);
        const truth = answered && s.id === x.species;
        const color = truth ? C.good : chosen ? C.you : '#fbeedb';
        parts.push(svg('circle', { cx: px(h), cy: py(g), r: chosen || truth ? 6 : 4.4, fill: out && !chosen && !truth ? 'none' : color, stroke: out ? '#9a8ca8' : '#2b2340', 'stroke-width': 1.2 }));
        if (!out || chosen || truth) tags.push({ x: px(h), y: py(g), text: shortName(s.name), fill: color });
      }
      let unnamed = 0;
      for (const tg of placeTags(tags, { right: box.x1 - 4, letter: 7.6, line: many ? 13.5 : 15, top: box.y0 + 14, bottom: box.y1 - 4, left: box.x0 })) {
        // With a crowd of names, only those that fit by their own dot; the rest come as others are ruled out.
        if (tg.ly === Infinity || (tags.length > 7 && Math.abs(tg.ly - 3 - tg.y) > 14)) { unnamed++; continue; }
        if (Math.abs(tg.ly - 3 - tg.y) > 5) parts.push(line(tg.x, tg.y, tg.anchor === 'end' ? tg.lx + 1 : tg.lx - 1, tg.ly - 3, '#cdbfd6', 1));
        parts.push(words(tg.lx + (tg.anchor === 'end' ? -2 : 2), tg.ly + 1, tg.text, { anchor: tg.anchor, color: tg.fill }));
      }
      if (unnamed) parts.push(words(box.x1 - 4, box.y1 - 6, `${unnamed} more dots, named as others go`, { as: 'note', anchor: 'end', color: '#d3c6da' }));
      return parts;
    };

    const paint = () => {
      redraw(g, ...drawing());
      controls();
    };

    const chip = (on: boolean, words_: string, onclick: () => void) => {
      const b = el(`button.chip${on ? '.on' : ''}`, { type: 'button', onclick }, words_) as HTMLButtonElement;
      if (many) b.style.cssText = 'padding:6px 10px;font-size:.86rem;min-height:34px';
      return b;
    };

    const controls = () => {
      // Test buttons, each marked once run.
      testRow.replaceChildren(...o.tests.map((id) => {
        const done = ran.some((r) => r.test === id) || (id === 'wet' && wet) || (id === 'lens' && lens);
        const r = ran.find((q) => q.test === id);
        const b = chip(done, many && r && r.result.value !== null ? `${SAID[id] ?? testInfo(id).label}: ${says(r)}` : testInfo(id).label, () => run(id));
        b.setAttribute('aria-label', testInfo(id).label);
        return b;
      }));
      nameRow.replaceChildren(...names.map((s) => {
        const b = chip(picks.includes(s.id), many ? shortName(s.name) : s.name, () => toggle(s.id));
        if (ruledOut(s) && !picks.includes(s.id)) {
          b.style.opacity = '0.45';
          b.style.textDecoration = 'line-through';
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
      if (id !== 'lens') lens = false;
      if (id === 'flash') tilted = true;
      const r = resultOf(x, id);
      ran = [...ran.filter((q) => q.test !== id), { test: id, result: r }];
      // Wetting it shows what the crust hid from an earlier test.
      if (id === 'wet') ran = ran.map((q) => (q.test !== 'wet' && q.result.value === null ? { test: q.test, result: resultOf(x, q.test) } : q));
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
      f.readout.textContent = 'Run tests on the stone, then name it. A result fades the candidates it rules out, on the chart and in the list.';
      paint();
    };
    go(0);
    return f.node;
  }, { options: trayProblems });
}
