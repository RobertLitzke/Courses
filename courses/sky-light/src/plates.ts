// The field guide's plates (Didactics field-guide.ts): a page of a field
// guide for each lesson, drawn in code in the bridge's look (figures/look.ts:
// Clouds' gouache for charts and daytime skies, Astronomy's night for light
// in the dark), so a plate costs no image file. The kinds, each fed by the
// lesson's JSON:
//
// `still`: one of the lesson stills by name, drawn by the lesson's own code:
// the ice plate and its three paths, the rings round the Moon, the patches
// of starlight. Its words are set larger by its width over the plate's 360,
// so they read on a phone.
//
// `spectrum`: a true bar chart over the colors of sunlight from the course's
// own optics (light.ts, sunset.ts): how much more the air scatters each color
// than red (`source: "scatter"`), or the share of each color that crosses
// the air for each Sun height in `heights` (`source: "through"`), with the
// Sun's color beside it.
//
// `bow`: the rainbows facing away from the Sun, at true angles round the
// point opposite it, for a Sun `sun` degrees up (light.ts' bow angles).
//
// `steps`, `rows`, `timeline` and `bars`: a chain of steps, a short table,
// stretches of time and a bar chart, for later plates.
//
// Colors are COL keys (kit.ts), each meaning what it means in the lessons,
// or any CSS color; the colors of light are drawn as the eye sees them.

import { svg } from 'didactics/dom';
import type { PlateDrawing } from 'didactics/field-guide';
import { COL } from './figures/kit';
import { LOOK } from './figures/look';
import { plateStill, ringsStill } from './figures/halos';
import { patchesStill } from './figures/twinkle';
import { eclipseStill, transmitted } from './figures/sunset';
import { bowAngle, colourOf, rayleighRatio, throughAir, waterIndex, waveColour } from './figures/light';

/** The course's stills a plate may show, by the name a plate gives in "still". */
const STILLS: Record<string, () => { node: HTMLElement }> = {
  plate: plateStill,
  rings: ringsStill,
  patches: patchesStill,
  eclipse: eclipseStill,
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

/** The wavelengths a spectrum plate shows as bars, nm (the path figure's). */
const WAVES = [420, 460, 500, 540, 580, 620, 660, 700];

/** One row of colored bars from x0 to x1, its foot at `y`, `tall` units for a value of `max`. */
function spectrumRow(x0: number, x1: number, y: number, tall: number, max: number, value: (nm: number) => number): SVGElement[] {
  const step = (x1 - x0) / WAVES.length;
  return WAVES.flatMap((nm, i) => {
    const h = Math.max(0.5, (Math.min(max, value(nm)) / max) * tall);
    return [svg('rect', { x: x0 + i * step + 3, y: y - h, width: step - 6, height: h, rx: 2, fill: waveColour(nm), stroke: LOOK.color.ink, 'stroke-width': 0.6 })];
  });
}

/** `spectrum`: the air's scattering by color (`source: "scatter"`), or what crosses the air at each Sun height (`"through"`). */
const spectrum: PlateDrawing = (o) => {
  const [x0, x1] = [o.source === 'through' ? 92 : 48, W - 14];
  const step = (x1 - x0) / WAVES.length;
  const names = (y: number) => WAVES.map((nm, i) => LOOK.soft(x0 + (i + 0.5) * step, y, String(nm), { anchor: 'middle' }));
  if (o.source === 'through') {
    const heights = (Array.isArray(o.heights) ? o.heights : [60, 0]).map((v) => num(v));
    const haze = num(o.haze, 0.005);
    const ROW = 82;
    const h = 14 + heights.length * ROW + 40;
    const s = LOOK.still(W, h);
    heights.forEach((deg, r) => {
      const foot = 14 + (r + 1) * ROW - 12;
      const top = foot - 58;
      const sun = colourOf(throughAir(deg, haze), 1.6);
      s.svg.append(
        svg('line', { x1: x0, y1: top, x2: x1, y2: top, stroke: COL.grid, 'stroke-dasharray': '3 3' }),
        svg('line', { x1: x0, y1: foot, x2: x1, y2: foot, stroke: LOOK.color.ink, 'stroke-width': 1.2 }),
        ...spectrumRow(x0, x1, foot, foot - top, 1, (nm) => transmitted(nm, deg, haze)),
        svg('circle', { cx: 30, cy: foot - 34, r: 16, fill: sun, stroke: LOOK.color.ink, 'stroke-width': 0.8 }),
        LOOK.ink(52, foot - 38, deg ? `${deg}°` : '0°'), LOOK.soft(52, foot - 23, deg ? 'up' : 'horizon'),
        LOOK.soft(x1, top - 4, r ? '' : 'all of it', { anchor: 'end' }),
      );
    });
    s.svg.append(...names(h - 24), LOOK.soft((x0 + x1) / 2, h - 8, 'share of each color, nm, that crosses the air', { anchor: 'middle' }));
    s.svg.setAttribute('aria-label', heights.map((deg) => `Sun ${deg}° up: ${WAVES.map((nm) => `${nm} nm ${Math.round(transmitted(nm, deg, haze) * 100)}%`).join(', ')}`).join('; '));
    return s.node;
  }
  // How much more each color is scattered than red at 700 nm.
  const max = Math.ceil(rayleighRatio(WAVES[0], 700));
  const [top, foot] = [22, 186];
  const s = LOOK.still(W, foot + 44);
  for (let v = 0; v <= max; v += 2) {
    const y = foot - (v / max) * (foot - top);
    s.svg.append(svg('line', { x1: x0, y1: y, x2: x1, y2: y, stroke: COL.grid }), LOOK.soft(x0 - 6, y + 4, String(v), { anchor: 'end' }));
  }
  s.svg.append(...spectrumRow(x0, x1, foot, foot - top, max, (nm) => rayleighRatio(nm, 700)),
    svg('line', { x1: x0, y1: foot, x2: x1, y2: foot, stroke: LOOK.color.ink, 'stroke-width': 1.2 }),
    LOOK.soft(x0, 14, "scattered by air, times red's"), ...names(foot + 17),
    LOOK.soft((x0 + x1) / 2, foot + 35, 'wavelength, nm', { anchor: 'middle' }));
  s.svg.setAttribute('aria-label', `Air scatters ${WAVES.map((nm) => `${nm} nm ${rayleighRatio(nm, 700).toFixed(1)} times`).join(', ')} as much as 700 nm red`);
  return s.node;
};

/** `bow`: facing away from the Sun, the two bows at their true angles round the point opposite it. */
const bow: PlateDrawing = (o) => {
  const sun = num(o.sun, 10);
  const S = 3.2;
  const [cx, horizon] = [W / 2, 178];
  const cy = horizon + sun * S;
  const H = cy + 36;
  const s = LOOK.still(W, H);
  const one = [bowAngle(waterIndex(650), 1), bowAngle(waterIndex(410), 1)];
  const two = [bowAngle(waterIndex(650), 2), bowAngle(waterIndex(410), 2)];
  const clipId = `bow-sky-${++drawn}`;
  const arcs = svg('g', { 'clip-path': `url(#${clipId})` });
  const ring = (deg: number, stroke: string, width: number, alpha = 1) => svg('circle', { cx, cy, r: deg * S, fill: 'none', stroke, 'stroke-width': width, opacity: alpha });
  // Brighter sky inside the main bow, darker in Alexander's band.
  arcs.append(svg('circle', { cx, cy, r: one[1] * S, fill: '#ffffff', opacity: 0.35 }));
  // Seven rings from the red edge `a` to the violet edge `b`.
  const spread = (a: number, b: number) => Array.from({ length: 7 }, (_, i) => [a + ((b - a) * i) / 6, 410 + (240 * (6 - i)) / 6] as const);
  for (const [deg, nm] of spread(one[0], one[1])) arcs.append(ring(deg, waveColour(nm), 3, 1));
  arcs.append(svg('path', { d: `M${cx - two[0] * S},${cy} A${two[0] * S},${two[0] * S} 0 0 1 ${cx + two[0] * S},${cy} L${cx + one[0] * S},${cy} A${one[0] * S},${one[0] * S} 0 0 0 ${cx - one[0] * S},${cy} Z`, fill: '#2a2547', opacity: 0.16 }));
  for (const [deg, nm] of spread(two[0], two[1])) arcs.append(ring(deg, waveColour(nm), 2.8, 0.5));
  s.svg.append(
    svg('clipPath', { id: clipId }, svg('rect', { x: 0, y: 0, width: W, height: horizon })),
    arcs,
    svg('rect', { x: 0, y: horizon, width: W, height: H - horizon, fill: COL.land, opacity: 0.85 }),
    svg('circle', { cx, cy, r: 4, fill: COL.shadow, stroke: '#ffffff', 'stroke-width': 1.2 }),
    svg('line', { x1: cx, y1: cy, x2: cx, y2: cy - one[0] * S, stroke: LOOK.color.ink, 'stroke-width': 1, 'stroke-dasharray': '3 3' }),
    LOOK.ink(cx + 4, cy - one[0] * S + 18, `${Math.round(one[0])}°`, {}),
    LOOK.ink(cx + 4, cy - two[1] * S - 6, `${Math.round(two[0])}° to ${Math.round(two[1])}°`, {}),
    LOOK.soft(cx, cy - (one[0] + two[0]) / 2 * S + 4, 'dark band', { anchor: 'middle' }),
    LOOK.cream(cx, cy + 22, 'point opposite the Sun, your head\u2019s shadow', { anchor: 'middle' }),
    LOOK.soft(10, 16, `Sun ${sun}° up, behind you`),
  );
  s.svg.setAttribute('aria-label', `The main bow ${Math.round(one[0])}° and the second bow ${Math.round(two[0])}° from the point opposite the Sun, with the Sun ${sun}° up`);
  return s.node;
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { still, rows, steps, timeline, bars, spectrum, bow };
