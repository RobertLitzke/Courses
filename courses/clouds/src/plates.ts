// The field guide's plates (Didactics field-guide.ts): a page of a pocket
// field guide for each lesson, drawn in code from the course's own figures,
// so a plate costs no image file. Four kinds:
//
// `still`: one of the course's stills (app/figures), by its figure id in
// `figure`, with `options` passed on as a lesson block would. Its ids are
// renamed for each drawing, since a plate is drawn twice.
//
// `sky`: a column of skies, each one panel of the forecast strips
// (scene/forecast-sky.ts, the same SkyPanel a check question gives) beside
// its name and a line or two of what it means. `rows` is a list of
// { "sky": SkyPanel, "name": "...", "lines": ["...", "..."] }. For a set of
// clouds to tell apart, or a sky that changes in a known order.
//
// `bars`: a bar chart in the course's own look, for a few true values to
// compare: `title`, and `items` of { label, value, color, bold }, color a
// name in COL ("sun", "dew"), a label broken in two at "\n".
//
// `steps`: numbered questions to ask in order, each with a short note:
// `rows` is a list of [question, note].
//
// The look is the course's own (app/figures/look.ts): skies on the dusk
// ground with cream words, charts and lists on the light ground.

import { svg } from 'didactics/dom';
import { testContext } from 'didactics/figure';
import type { PlateDrawing } from 'didactics/field-guide';
import { FIGURES } from './app/figures';
import { COL } from './app/figures/kit';
import { LOOK } from './app/figures/look';
import { forecastSky } from './app/scene/forecast-sky';
import type { FigureId, SkyPanel } from './core/lessons';
import { emptySave } from './core/save';

/** The stills a plate may show: figures drawn from their options alone, with no controls. */
const STILLS: ReadonlySet<FigureId> = new Set<FigureId>([
  'heap', 'burnOff', 'fogStratus', 'layerKinds', 'nameGrid', 'edges', 'freezing', 'lowMap', 'twoFronts', 'crossedWinds',
  'snowToRain', 'freezeSeeds', 'iceShortage', 'seedWindow', 'lowHigh', 'pressureMap', 'pacificHigh', 'atmosphericRiver',
  'convergenceZone', 'stormRecipe', 'supercell', 'efScale', 'hurricaneBelt', 'tradeWinds', 'rime', 'santaAna', 'tropopause', 'sunThrough',
]);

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

/** A figure of the course's, drawn once with no reader behind it, and its drawing alone. */
function figureArt(id: FigureId, options: Record<string, unknown> | undefined): Element {
  const ctx = testContext(emptySave());
  const { node } = FIGURES[id](ctx, undefined, options);
  ctx.close();
  const art = node.querySelector('.fig-drawing') ?? node;
  ownIds(art);
  readable(art);
  return art;
}

/**
 * A still is drawn about 400 wide, and on a phone its smallest words come out
 * a little under 11 px; this raises its type to 11 px at the size shown. It
 * runs after the sheet's own fitting, which it only ever enlarges.
 */
function readable(art: Element): void {
  const drawing = art.querySelector('svg');
  const w = Number(drawing?.getAttribute('viewBox')?.split(' ')[2]);
  if (!drawing || !w || typeof ResizeObserver === 'undefined') return;
  new ResizeObserver(() => {
    const cw = (art as HTMLElement).clientWidth;
    if (!cw) return;
    const now = Number(drawing.style.getPropertyValue('--type')) || 1;
    const need = Math.min(1.2, 11 / (12.5 * (cw / w)));
    if (need > now) drawing.style.setProperty('--type', need.toFixed(3));
  }).observe(art);
}

const still: PlateDrawing = (o) => {
  const id = String(o.figure) as FigureId;
  if (!STILLS.has(id)) throw new Error(`no still called ${id}`);
  return figureArt(id, o.options as Record<string, unknown> | undefined);
};

interface SkyRow {
  sky: SkyPanel;
  name: string;
  lines?: string[];
  /** The part of the 400 by 260 panel shown, as a viewBox; the sky above the hills unless given. */
  view?: string;
}

const sky: PlateDrawing = (o) => {
  const rows = (Array.isArray(o.rows) ? o.rows : []) as SkyRow[];
  // A panel is 400 by 260 in its own units; here 172 wide, its words beside it.
  const [W, PW, PH, GAP, TOP] = [360, 172, 112, 10, 10];
  const H = TOP + rows.length * (PH + GAP);
  const d = LOOK.still(W, H, LOOK.dusk);
  rows.forEach((r, i) => {
    const y = TOP + i * (PH + GAP);
    const panel = forecastSky(r.sky, i);
    for (const [k, v] of Object.entries({ x: 10, y, width: PW, height: PH })) panel.setAttribute(k, String(v));
    // The sky closer up: a panel is mostly fields, and the clouds are the point.
    panel.setAttribute('viewBox', String(r.view ?? '40 0 320 208'));
    panel.removeAttribute('aria-hidden');
    ownIds(panel);
    const tx = 10 + PW + 12;
    d.svg.append(
      panel,
      svg('rect', { x: 10, y, width: PW, height: PH, rx: 3, fill: 'none', stroke: LOOK.color.pale, 'stroke-opacity': 0.5, 'stroke-width': 1 }),
      LOOK.cream(tx, y + 22, r.name, { as: 'title' }),
      ...(r.lines ?? []).map((t, k) => LOOK.pale(tx, y + 42 + k * 16, t)),
    );
  });
  d.svg.setAttribute('aria-label', rows.map((r) => `${r.name}: ${(r.lines ?? []).join(' ')}`).join('; '));
  return d.node.querySelector('.fig-drawing') ?? d.node;
};

const bars: PlateDrawing = (o) => {
  const items = (Array.isArray(o.items) ? o.items : []) as { label: string; value: number; color?: keyof typeof COL; bold?: boolean }[];
  const [W, TOP, RH, LEFT, RIGHT] = [360, 44, 34, 150, 40];
  const H = TOP + items.length * RH + 6;
  const max = Math.max(...items.map((i) => i.value));
  const d = LOOK.still(W, H);
  d.svg.append(LOOK.ink(12, 26, String(o.title ?? ''), { as: 'title' }), svg('line', { x1: LEFT, y1: TOP - 6, x2: LEFT, y2: H - 6, stroke: COL.soft, 'stroke-width': 1 }));
  items.forEach((it, i) => {
    const y = TOP + i * RH;
    const color = COL[it.color ?? 'sun'];
    const ink = it.bold ? LOOK.deep(color) : LOOK.color.ink;
    const len = Math.max(2, ((W - LEFT - RIGHT) * it.value) / max);
    const words = String(it.label).split('\n');
    d.svg.append(
      ...words.map((t, k) => LOOK.ink(LEFT - 8, y + 16 + (k - (words.length - 1) / 2) * 14, t, { anchor: 'end', color: ink, as: it.bold ? 'name' : 'note' })),
      svg('rect', { x: LEFT, y: y + 4, width: len, height: RH - 12, rx: 2, fill: color }),
      LOOK.ink(LEFT + len + 6, y + 20, String(it.value), { color: ink }),
    );
  });
  d.svg.setAttribute('aria-label', `${String(o.title ?? '')}: ${items.map((i) => `${i.label.replace('\n', ' ')} ${i.value}`).join(', ')}`);
  return d.node.querySelector('.fig-drawing') ?? d.node;
};

const steps: PlateDrawing = (o) => {
  const rows = (Array.isArray(o.rows) ? o.rows : []).map((r) => (Array.isArray(r) ? r.map(String) : [])) as string[][];
  const [W, RH, TOP] = [360, 50, 10];
  const H = TOP * 2 + rows.length * RH;
  const d = LOOK.still(W, H);
  rows.forEach(([ask, note], i) => {
    const y = TOP + i * RH;
    if (i > 0) d.svg.append(svg('line', { x1: 12, y1: y, x2: W - 12, y2: y, stroke: COL.grid, 'stroke-width': 1 }));
    const n = svg('text', { x: 28, y: y + RH / 2 + 5, 'text-anchor': 'middle', fill: COL.paper });
    n.style.cssText = 'font:700 15px var(--head)';
    n.textContent = String(i + 1);
    d.svg.append(
      svg('circle', { cx: 28, cy: y + RH / 2, r: 13, fill: COL.env }),
      n,
      LOOK.ink(52, y + 21, ask),
      LOOK.soft(52, y + 38, note ?? ''),
    );
  });
  d.svg.setAttribute('aria-label', rows.map(([a, n], i) => `${i + 1}. ${a} ${n ?? ''}`).join('; '));
  return d.node.querySelector('.fig-drawing') ?? d.node;
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { still, sky, bars, steps };
