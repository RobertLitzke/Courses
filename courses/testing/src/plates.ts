// The field guide's plates (Didactics field-guide.ts): a page of a field
// guide for each lesson, drawn in code in the bridge's look (figures/look.ts:
// Philosophy's fired clay for arguments and charts, Astronomy's night for
// the sky), so a plate costs no image file. The kinds, each fed by the
// lesson's JSON:
//
// `still`: one of the lesson stills by name, drawn by the lesson's own code
// (the ledger of four programs). Its words are set larger by its width over
// the plate's 360, so they read on a phone.
//
// `measure`: the 1919 eclipse on one scale, from the eclipse figure's own
// data: the three answers as lines, and each set of plates as a value with
// one standard error either side, as measured in 1919 and remeasured in 1979.
//
// `searches`: a true chart of the saving figure's eclipse searches for
// Vulcan, how faint an object each could catch against how bright a Vulcan
// big enough to matter would be.
//
// `rows`: a short table with a mark for each row (yes, no, part); `steps`,
// `timeline` and `bars` for later plates.
//
// Colors are COL keys (kit.ts), each meaning what it means in the lessons
// (violet is an unseen mass added to save a law), or any CSS color.

import { svg } from 'didactics/dom';
import type { PlateDrawing } from 'didactics/field-guide';
import { COL } from './figures/kit';
import { LOOK } from './figures/look';
import { ledgerStill } from './figures/dark';
import { plateStill, ANSWERS, SETS_1919, SETS_1979 } from './figures/eclipse';
import { NEEDED, SEARCHES } from './figures/saving';

/** The course's stills a plate may show, by the name a plate gives in "still". */
const STILLS: Record<string, () => { node: HTMLElement }> = {
  ledger: ledgerStill,
  plate: plateStill,
};

// ---- Shared kinds (the same in each bridge's plates.ts) -------------------

const W = 360;

type Obj = Record<string, unknown>;
const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);
const objs = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter((x): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x)) : []);
/** A COL key, or any CSS color as it is. */
const hue = (v: unknown, d: string = COL.ink): string => (typeof v === 'string' ? ((COL as Record<string, string>)[v] ?? v) : d);

/** Words cut into lines of at most `most` letters, at spaces. */
function lines(text: string, most: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const w of text.split(' ')) {
    if (line && (line + ' ' + w).length > most) {
      out.push(line);
      line = w;
    } else line = line ? `${line} ${w}` : w;
  }
  if (line) out.push(line);
  return out;
}

/** A round mark: a tick, a cross, or a dash for "partly". */
function mark(m: string, cx: number, cy: number): SVGElement {
  const color = m === 'yes' ? COL.good : m === 'no' ? COL.bad : COL.soft;
  const pen = { fill: 'none', stroke: '#fffaf0', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  const g = svg('g', {}, svg('circle', { cx, cy, r: 10, fill: color }));
  if (m === 'yes') g.append(svg('path', { d: `M${cx - 4.5},${cy + 0.5} l3.3,3.4 l6,-7`, ...pen }));
  else if (m === 'no') g.append(svg('path', { d: `M${cx - 4},${cy - 4} l8,8 M${cx + 4},${cy - 4} l-8,8`, ...pen }));
  else g.append(svg('path', { d: `M${cx - 4.5},${cy} h9`, ...pen }));
  return g;
}

let drawn = 0;

/** Gives every id in `node` a suffix of its own and mends the references to it, so two copies can share a page. */
function ownIds(node: Element): void {
  const tag = `-p${++drawn}`;
  const named = [...node.querySelectorAll('[id]')];
  if (!named.length) return;
  const ids = new Set(named.map((e) => e.id));
  for (const e of named) e.id += tag;
  for (const e of node.querySelectorAll('*')) {
    for (const a of [...e.attributes]) {
      const v = a.value.replace(/url\(#([^)]+)\)/g, (m, id) => (ids.has(id) ? `url(#${id}${tag})` : m));
      const w = (a.name === 'href' || a.name === 'xlink:href') && v.startsWith('#') && ids.has(v.slice(1)) ? v + tag : v;
      if (w !== a.value) e.setAttribute(a.name, w);
    }
  }
}

/** `still`: one of the course's own stills, by name, drawn by the lesson's code. */
const still: PlateDrawing = (o) => {
  const make = STILLS[str(o.still)];
  if (!make) throw new Error(`no still called ${str(o.still)}`);
  const { node } = make();
  const art = node.querySelector('.fig-drawing') ?? node;
  ownIds(art);
  // A still wider than a plate has its words set larger by about the same
  // ratio, so its notes come out as large on a phone as a plate's own.
  const wide = Number(art.querySelector('svg')?.getAttribute('viewBox')?.split(' ')[2]) || W;
  // 368: a 400 wide still on a 390 px phone then has notes of 11 px.
  const grow = Math.max(1, num(o.grow, wide / 368));
  if (grow > 1) {
    for (const t of art.querySelectorAll<SVGElement>('text')) {
      const css = t.getAttribute('style') ?? '';
      const more = css.replace(/calc\(([\d.]+)px/, (_, px: string) => `calc(${(Number(px) * grow).toFixed(2)}px`);
      if (more !== css) t.setAttribute('style', more);
    }
  }
  return art;
};

/**
 * `rows`: a short table, one row a thing: a swatch of its color (`color`) or
 * a mark (`mark`: yes, no, part), its `name` and a `note` of a line or two.
 * `head` names what the notes say, over the rows.
 */
const rows: PlateDrawing = (o) => {
  const list = objs(o.rows);
  const head = str(o.head);
  const notes = list.map((r) => lines(str(r.note), 46));
  const tall = notes.map((n) => 30 + n.length * 15);
  const top = head ? 26 : 8;
  const h = top + tall.reduce((a, b) => a + b, 0) + 6;
  const s = LOOK.still(W, h);
  if (head) s.svg.append(LOOK.soft(14, 17, head));
  let y = top;
  list.forEach((r, i) => {
    if (i > 0 || head) s.svg.append(svg('line', { x1: 10, y1: y, x2: W - 10, y2: y, stroke: COL.grid, 'stroke-width': 1 }));
    if (r.mark) s.svg.append(mark(str(r.mark), 24, y + 19));
    else s.svg.append(svg('rect', { x: 14, y: y + 9, width: 20, height: 20, rx: 3, fill: hue(r.color), stroke: LOOK.color.ink, 'stroke-width': 0.8 }));
    s.svg.append(LOOK.ink(46, y + 23, str(r.name)), ...notes[i].map((t, k) => LOOK.soft(46, y + 39 + k * 15, t)));
    y += tall[i];
  });
  s.svg.setAttribute('aria-label', list.map((r) => `${str(r.name)}: ${str(r.note)}`).join('; '));
  return s.node;
};

/**
 * `steps`: a chain, top to bottom: each step a `name`, a `note` and the
 * `color` of the thing it is, with what moves it on (`via`) beside the arrow
 * to the next. `dusk: true` puts it on the dark ground.
 */
const steps: PlateDrawing = (o) => {
  const list = objs(o.steps);
  const dark = o.dusk === true;
  const [big, small, line] = dark ? [LOOK.cream, LOOK.pale, LOOK.color.cream] : [LOOK.ink, LOOK.soft, LOOK.color.ink];
  const notes = list.map((r) => lines(str(r.note), 40));
  const box = notes.map((n) => 30 + n.length * 15);
  const GAP = 34;
  const h = 10 + box.reduce((a, b) => a + b, 0) + GAP * (list.length - 1) + 10;
  const s = LOOK.still(W, h, dark ? LOOK.dusk : LOOK.paper);
  let y = 10;
  list.forEach((r, i) => {
    const c = hue(r.color);
    s.svg.append(
      svg('rect', { x: 12, y, width: W - 24, height: box[i], rx: 6, fill: dark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.45)', stroke: line, 'stroke-width': 1, 'stroke-opacity': 0.5 }),
      svg('rect', { x: 12, y, width: 9, height: box[i], rx: 3, fill: c }),
      big(32, y + 20, str(r.name)),
      ...notes[i].map((t, k) => small(32, y + 36 + k * 15, t)),
    );
    y += box[i];
    if (i < list.length - 1) {
      const x = 46;
      s.svg.append(svg('path', { d: `M${x},${y + 4} V${y + GAP - 6} m-5,-6 l5,6 l5,-6`, fill: 'none', stroke: line, 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      if (r.via) s.svg.append(small(x + 14, y + GAP / 2 + 4, str(r.via)));
      y += GAP;
    }
  });
  s.svg.setAttribute('aria-label', list.map((r) => str(r.name)).join(', then '));
  return s.node;
};

/** An axis along x from `x0` to `x1` for values `from` to `to`, its ticks and their words under it at `y`. */
function scaleX(x0: number, x1: number, from: number, to: number) {
  return (v: number) => x0 + ((v - from) / (to - from)) * (x1 - x0);
}

/**
 * `timeline`: stretches of time at true scale, `from` to `to` in `unit`,
 * with `ticks`. Each band is a row: its `name` over a bar `from` `to` in
 * its `color`. `marks` are single moments, a dashed line through all rows.
 */
const timeline: PlateDrawing = (o) => {
  const [from, to] = [num(o.from), num(o.to, 1)];
  const bands = objs(o.bands);
  const marks = objs(o.marks);
  const ROW = 40;
  const [x0, x1] = [16, W - 16];
  const at = scaleX(x0, x1, from, to);
  const top = marks.length ? 30 : 14;
  const axis = top + bands.length * ROW + 10;
  const h = axis + 44;
  const s = LOOK.still(W, h);
  for (const m of marks) {
    const x = at(num(m.at));
    s.svg.append(svg('line', { x1: x, y1: top - 10, x2: x, y2: axis, stroke: LOOK.color.soft, 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }));
  }
  bands.forEach((b, i) => {
    const y = top + i * ROW;
    const [a, z] = [at(num(b.from)), at(num(b.to))];
    const name = str(b.name);
    const wide = name.length * 6.9;
    // The name starts over its bar, unless it would run off the sheet.
    const [nx, anchor] = a + wide > x1 ? [z, 'end' as const] : [a + 4, 'start' as const];
    const c = hue(b.color);
    s.svg.append(
      LOOK.ink(nx, y + 13, name, { anchor }),
      svg('rect', { x: a, y: y + 19, width: Math.max(3, z - a), height: 13, rx: 3, fill: c, 'fill-opacity': 0.85, stroke: LOOK.color.ink, 'stroke-width': 0.8 }),
    );
  });
  s.svg.append(svg('line', { x1: x0, y1: axis, x2: x1, y2: axis, stroke: LOOK.color.ink, 'stroke-width': 1.2 }));
  for (const t of Array.isArray(o.ticks) ? o.ticks.map((v) => num(v)) : []) {
    const x = at(t);
    s.svg.append(svg('line', { x1: x, y1: axis, x2: x, y2: axis + 5, stroke: LOOK.color.ink, 'stroke-width': 1.2 }), LOOK.soft(x, axis + 18, String(t), { anchor: 'middle' }));
  }
  s.svg.append(LOOK.soft((x0 + x1) / 2, axis + 36, str(o.unit), { anchor: 'middle' }));
  marks.forEach((m) => {
    const x = at(num(m.at));
    const anchor = x < W / 3 ? 'start' : x > (2 * W) / 3 ? 'end' : 'middle';
    s.svg.append(LOOK.soft(x + (anchor === 'start' ? 5 : anchor === 'end' ? -5 : 0), 17, str(m.name), { anchor }));
  });
  s.svg.setAttribute('aria-label', bands.map((b) => `${str(b.name)}: ${num(b.from)} to ${num(b.to)} ${str(o.unit)}`).join('; '));
  return s.node;
};

/**
 * `bars`: a true bar chart, across. Each group a `name` and its `bars`
 * (`label`, `value`, `color`; with `from`, a range), measured on one scale
 * `0` to `max` in `unit`, the value written at the end of its bar.
 */
const bars: PlateDrawing = (o) => {
  const groups = objs(o.groups);
  const max = num(o.max, 1);
  const [x0, x1] = [96, W - 44];
  const at = scaleX(x0, x1, 0, max);
  const BAR = 16;
  const tall = groups.map((g) => 10 + objs(g.bars).length * (BAR + 5));
  const top = 12;
  const axis = top + tall.reduce((a, b) => a + b, 0);
  const h = axis + 44;
  const s = LOOK.still(W, h);
  for (const t of Array.isArray(o.ticks) ? o.ticks.map((v) => num(v)) : []) {
    const x = at(t);
    s.svg.append(svg('line', { x1: x, y1: top, x2: x, y2: axis, stroke: COL.grid, 'stroke-width': 1 }), LOOK.soft(x, axis + 17, String(t), { anchor: 'middle' }));
  }
  let y = top;
  groups.forEach((g, i) => {
    const list = objs(g.bars);
    s.svg.append(LOOK.ink(14, y + 5 + (list.length * (BAR + 5)) / 2 + 5, str(g.name)));
    list.forEach((b, k) => {
      const by = y + 5 + k * (BAR + 5);
      const v = num(b.value);
      // A bar with a `from` is a range, `from` to `value`.
      const lo = typeof b.from === 'number' ? b.from : null;
      const words = `${lo === null ? v : `${lo} to ${v}`}${b.label ? ` ${str(b.label)}` : ''}`;
      s.svg.append(
        svg('rect', { x: at(lo ?? 0), y: by, width: Math.max(1, at(v) - at(lo ?? 0)), height: BAR, rx: 2, fill: hue(b.color), stroke: LOOK.color.ink, 'stroke-width': 0.7 }),
        // Its words after the bar, or before it where they would run off the sheet.
        at(v) + 5 + words.length * 6.6 > W - 4 ? LOOK.soft(at(lo ?? 0) - 5, by + 12.5, words, { anchor: 'end' }) : LOOK.soft(at(v) + 5, by + 12.5, words),
      );
    });
    y += tall[i];
    if (i < groups.length - 1) s.svg.append(svg('line', { x1: 10, y1: y, x2: W - 10, y2: y, stroke: COL.grid, 'stroke-width': 1 }));
  });
  s.svg.append(svg('line', { x1: x0, y1: top, x2: x0, y2: axis, stroke: LOOK.color.ink, 'stroke-width': 1.2 }));
  s.svg.append(LOOK.soft((x0 + x1) / 2, axis + 35, str(o.unit), { anchor: 'middle' }));
  s.svg.setAttribute('aria-label', groups.map((g) => `${str(g.name)}: ${objs(g.bars).map((b) => `${typeof b.from === 'number' ? `${b.from} to ` : ''}${num(b.value)} ${str(b.label)}`).join(', ')}`).join('; ') + ` ${str(o.unit)}`);
  return s.node;
};

// ---- Course kinds ----------------------------------------------------------

/** `measure`: the three answers and the plate sets, seconds of arc at the Sun's edge, one standard error either side. */
const measure: PlateDrawing = () => {
  const sets = [
    ...SETS_1919.map((s) => ({ ...s, when: '1919' })),
    ...SETS_1979.filter((s) => s.name.startsWith('Sobral')).map((s) => ({ ...s, when: '1979' })),
  ];
  const [x0, x1] = [16, W - 16];
  const X = (v: number) => x0 + (v / 2.5) * (x1 - x0);
  const ROW = 40;
  const top = 46;
  const foot = top + sets.length * ROW;
  const h = foot + 46;
  const s = LOOK.still(W, h);
  ANSWERS.forEach((a, i) => {
    const x = X(a.value);
    s.svg.append(svg('line', { x1: x, y1: top - 8, x2: x, y2: foot, stroke: a.color, 'stroke-width': 2, 'stroke-dasharray': a.value ? '' : '4 3' }),
      LOOK.ink(x + (i === 0 ? 3 : i === 2 ? -3 : 0), 16 + (i % 2) * 15, `${a.name} ${a.value}`, { anchor: i === 0 ? 'start' : i === 2 ? 'end' : 'middle', color: LOOK.deep(a.color) }));
  });
  sets.forEach((p, i) => {
    const y = top + i * ROW + 26;
    const [a, b] = [X(p.value - p.error), X(p.value + p.error)];
    s.svg.append(
      svg('path', { d: `M${a},${y} H${b} M${a},${y - 5} v10 M${b},${y - 5} v10`, fill: 'none', stroke: LOOK.color.ink, 'stroke-width': 1.6 }),
      svg('circle', { cx: X(p.value), cy: y, r: 4.5, fill: LOOK.color.ink }),
      LOOK.soft(x0, y - 9, `${p.name}, ${p.when === '1919' ? '1919' : 'remeasured 1979'}: ${p.value}`, { edge: LOOK.paper[0] }),
    );
  });
  s.svg.append(svg('line', { x1: x0, y1: foot, x2: x1, y2: foot, stroke: LOOK.color.ink, 'stroke-width': 1.2 }));
  for (const v of [0, 0.5, 1, 1.5, 2, 2.5]) s.svg.append(svg('line', { x1: X(v), y1: foot, x2: X(v), y2: foot + 5, stroke: LOOK.color.ink, 'stroke-width': 1.2 }), LOOK.soft(X(v), foot + 18, String(v), { anchor: 'middle' }));
  s.svg.append(LOOK.soft(W / 2, foot + 36, 'bending at the Sun\u2019s edge, seconds of arc', { anchor: 'middle' }));
  s.svg.setAttribute('aria-label', `Answers ${ANSWERS.map((a) => `${a.name} ${a.value}`).join(', ')}; plates ${sets.map((p) => `${p.name} ${p.when} ${p.value} plus or minus ${p.error}`).join(', ')}`);
  return s.node;
};

/** `searches`: how faint an object each eclipse search could catch, against the brightness a Vulcan big enough to matter would have. */
const searches: PlateDrawing = () => {
  const [x0, x1, top, foot] = [44, W - 14, 30, 210];
  const [y0, y1] = [1855, 1910];
  const [bright, faint] = [-4, 10];
  const X = (y: number) => x0 + ((y - y0) / (y1 - y0)) * (x1 - x0);
  const Y = (m: number) => top + ((m - bright) / (faint - bright)) * (foot - top);
  const s = LOOK.still(W, foot + 46);
  for (let m = bright; m <= faint; m += 2) s.svg.append(svg('line', { x1: x0, y1: Y(m), x2: x1, y2: Y(m), stroke: COL.grid }), LOOK.soft(x0 - 6, Y(m) + 4, String(m).replace('-', '\u2212'), { anchor: 'end' }));
  for (const y of [1860, 1880, 1900]) s.svg.append(LOOK.soft(X(y), foot + 18, String(y), { anchor: 'middle' }));
  // Each search could see everything brighter than its mark: a bar up from it.
  for (const r of SEARCHES) {
    s.svg.append(svg('rect', { x: X(r.year) - 2.5, y: top, width: 5, height: Y(r.faintest) - top, fill: COL.seen, 'fill-opacity': 0.12 }),
      svg('circle', { cx: X(r.year), cy: Y(r.faintest), r: 4.5, fill: COL.seen }));
  }
  s.svg.append(
    svg('line', { x1: x0, y1: Y(NEEDED), x2: x1, y2: Y(NEEDED), stroke: COL.unseen, 'stroke-width': 2.4, 'stroke-dasharray': '7 4' }),
    LOOK.ink(x1, Y(NEEDED) - 7, 'a Vulcan heavy enough to matter', { anchor: 'end', color: LOOK.deep(COL.unseen) }),
    LOOK.soft(X(1857), Y(8.8), 'dots: the faintest each could catch', {}),
    svg('path', { d: `M${x0},${top} V${foot} H${x1}`, fill: 'none', stroke: LOOK.color.ink, 'stroke-width': 1.2 }),
    LOOK.soft(x0, 18, 'magnitude, brighter up; rough figures'),
    LOOK.soft((x0 + x1) / 2, foot + 36, 'total eclipses searched for Vulcan', { anchor: 'middle' }),
  );
  s.svg.setAttribute('aria-label', `Searches ${SEARCHES.map((r) => `${r.year} to magnitude ${r.faintest}`).join(', ')}; a Vulcan big enough would shine at magnitude ${NEEDED}`);
  return s.node;
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { still, rows, steps, timeline, bars, measure, searches };
