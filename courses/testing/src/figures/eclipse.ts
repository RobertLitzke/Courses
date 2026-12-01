// Lesson 2, A prediction that could have failed: what the measurers of 1919
// had to untangle on each plate (a still), and the three sets of plates scored
// against the three answers, kept or left out by the reader.

import { svg } from 'didactics/dom';
import { arrow, line, note, redraw, small } from 'didactics/draw';
import { segmented } from 'didactics/ui';
import { COL, figure, frame, sig, tint } from './kit';

const W = 400;

// ---- Four things that move a star on the plate (a still) ----------------------------------

export const plateStill = () => {
  const H = 300;
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'fig-svg', role: 'img' });
  s.append(svg('rect', { width: W, height: H, fill: COL.paper }));
  const stars: [number, number][] = [[-30, -22], [26, -30], [36, 12], [-12, 30], [-40, 8], [10, -6], [18, 34]];
  const panels: { title: string; sub: string; move: (x: number, y: number) => [number, number]; sun?: boolean }[] = [
    { title: 'The plate sits a little off', sub: 'every star moves the same way', move: () => [10, 5] },
    { title: 'The scale differs', sub: 'all spread out from the centre', move: (x, y) => [x * 0.26, y * 0.26] },
    { title: 'The plate is turned', sub: 'all swing round the centre', move: (x, y) => [-y * 0.26, x * 0.26] },
    { title: 'The Sun bends the light', sub: 'pushed out from the Sun, most near it', sun: true, move: (x, y) => { const sx = x + 14; const sy = y + 6; const d = Math.hypot(sx, sy); return [(sx / d) * (300 / d), (sy / d) * (300 / d)]; } },
  ];
  panels.forEach((p, i) => {
    const cx = 100 + (i % 2) * 200;
    const cy = 78 + Math.floor(i / 2) * 136;
    s.append(svg('rect', { x: cx - 90, y: cy - 52, width: 180, height: 100, rx: 4, fill: tint(COL.sky, 0.92) }));
    if (p.sun) s.append(svg('circle', { cx: cx - 14, cy: cy - 6, r: 9, fill: '#05060c', stroke: '#e9dfc6', 'stroke-width': 1.2 }));
    for (const [x, y] of stars) {
      if (p.sun && Math.hypot(x + 14, y + 6) < 14) continue;
      const [dx, dy] = p.move(x, y);
      s.append(svg('circle', { cx: cx + x, cy: cy + y, r: 2.2, fill: 'none', stroke: '#a9adc2', 'stroke-width': 1 }));
      s.append(arrow(cx + x, cy + y, cx + x + dx, cy + y + dy, p.sun ? COL.einstein : COL.light, 1.3));
    }
    s.append(note(cx, cy - 58, p.title, { bold: true, anchor: 'middle' }), small(cx, cy + 62, p.sub, { anchor: 'middle', soft: true }));
  });
  s.append(small(14, 294, 'Open circles: stars on the night plate. Arrows: each one’s move, enlarged hugely.', { soft: true }));
  const node = document.createElement('div');
  node.className = 'fig-body fig-still';
  node.append(s);
  return { node };
};

// ---- Scoring the plates (live) ---------------------------------------------------------------

/** The three answers, seconds of arc at the Sun's edge. */
export const ANSWERS = [
  { name: 'Unbent', value: 0, colour: COL.zero },
  { name: 'Newtonian bullet', value: 0.87, colour: COL.newton },
  { name: 'Einstein 1915', value: 1.75, colour: COL.einstein },
] as const;

export interface PlateSet { name: string; value: number; error: number }

/**
 * The three sets as reported in 1920 and as remeasured in 1979 (Harvey; the
 * Príncipe plates are lost). The 1920 report gave probable errors (0.12, 0.30),
 * here turned into standard errors (0.18, 0.45). It gave none for the
 * astrographic plates; 0.48 is the spread of their results from plate to
 * plate, as Earman and Glymour used it, which is generous.
 */
export const SETS_1919: PlateSet[] = [
  { name: 'Príncipe', value: 1.61, error: 0.45 },
  { name: 'Sobral, 4-inch lens', value: 1.98, error: 0.18 },
  { name: 'Sobral, astrographic', value: 0.93, error: 0.48 },
];
export const SETS_1979: PlateSet[] = [
  { name: 'Príncipe', value: 1.61, error: 0.45 },
  { name: 'Sobral, 4-inch lens', value: 1.90, error: 0.11 },
  { name: 'Sobral, astrographic', value: 1.55, error: 0.34 },
];

/** The kept sets combined, each weighted by how precise it is: the mean and its standard error. */
export function combine(sets: readonly PlateSet[]): { value: number; error: number } | null {
  if (!sets.length) return null;
  const w = sets.map((s) => 1 / (s.error * s.error));
  const total = w.reduce((a, b) => a + b, 0);
  return { value: sets.reduce((a, s, i) => a + s.value * w[i], 0) / total, error: Math.sqrt(1 / total) };
}

/** Which answers a combined result rules out: those more than two standard errors away. */
export const ruledOut = (c: { value: number; error: number }) => ANSWERS.filter((a) => Math.abs(a.value - c.value) > 2 * c.error).map((a) => a.name);

export const scorePlatesFigure = figure(['both-ways'], (_ctx, t) => {
  const H = 230;
  const f = frame(W, H, 4);
  const g = svg('g');
  f.svg.append(g);
  const keep = [true, true, true];
  let when: '1919' | '1979' = '1919';
  let withAstro = false;
  let without = false;
  const xs = (v: number) => 30 + (v / 2.5) * 340;
  const paint = () => {
    const sets = when === '1919' ? SETS_1919 : SETS_1979;
    const kept = sets.filter((_, i) => keep[i]);
    const c = combine(kept);
    const parts: SVGElement[] = [svg('rect', { width: W, height: H, fill: COL.paper })];
    parts.push(note(14, 18, `Bending at the Sun’s edge, from the ${when === '1919' ? '1919 measurements' : '1979 remeasurement'}`, { bold: true }));
    for (let v = 0; v <= 2.5; v += 0.5) parts.push(line(xs(v), 30, xs(v), 186, COL.grid, 1), small(xs(v), 200, `${v}″`, { anchor: 'middle', soft: true }));
    for (const a of ANSWERS) parts.push(line(xs(a.value), 30, xs(a.value), 186, a.colour, 2, { 'stroke-dasharray': '4 3' }), small(xs(a.value) + 3, 40, a.name, { fill: a.colour, bold: true }));
    sets.forEach((s, i) => {
      const y = 70 + i * 30;
      const on = keep[i];
      const ink = on ? COL.seen : COL.soft;
      parts.push(line(xs(s.value - s.error), y, xs(s.value + s.error), y, ink, 2, on ? {} : { opacity: 0.4 }));
      parts.push(svg('circle', { cx: xs(s.value), cy: y, r: 4, fill: on ? ink : '#fff', stroke: ink, 'stroke-width': 1.5, opacity: on ? 1 : 0.5 }));
      parts.push(small(xs(s.value), y - 8, `${s.name}${on ? '' : ' (left out)'}`, { fill: ink, anchor: 'middle', halo: COL.paper }));
    });
    if (c) {
      const y = 166;
      parts.push(svg('rect', { x: xs(c.value - 2 * c.error), y: y - 7, width: xs(c.value + 2 * c.error) - xs(c.value - 2 * c.error), height: 14, fill: tint(COL.good, 0.25) }));
      parts.push(svg('circle', { cx: xs(c.value), cy: y, r: 5, fill: COL.good }), small(xs(c.value), y + 20, `combined ${sig(c.value, 3)}″`, { anchor: 'middle', fill: COL.good, bold: true }));
    }
    parts.push(small(14, 222, 'Bars: one standard error each way. Green band: two either side of the combined value.', { soft: true }));
    redraw(g, ...parts);
    if (!c) {
      f.readout.textContent = 'Keep at least one set of plates to get a result.';
      return;
    }
    const out = ruledOut(c);
    const standing = ANSWERS.filter((a) => !out.includes(a.name)).map((a) => a.name);
    f.readout.textContent = `Combined: ${sig(c.value, 3)} ± ${sig(c.error, 1)}″. ${out.length ? `Ruled out: ${out.join(' and ')}. ` : ''}${standing.length === 1 ? `Only ${standing[0]} survives.` : `Still standing: ${standing.join(' and ')}. These plates can’t decide.`}`;
    if (when === '1919' && keep[0] && keep[1]) {
      if (keep[2]) withAstro = true;
      else without = true;
    }
    if (withAstro && without && t.goal === 'both-ways') t.done();
  };
  const chips = document.createElement('div');
  chips.className = 'chips';
  ['Príncipe', 'Sobral 4-inch', 'Sobral astrographic'].forEach((name, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip on';
    b.textContent = name;
    b.setAttribute('aria-pressed', 'true');
    b.addEventListener('click', () => {
      keep[i] = !keep[i];
      b.classList.toggle('on', keep[i]);
      b.setAttribute('aria-pressed', String(keep[i]));
      paint();
    });
    chips.append(b);
  });
  f.controls.append(segmented([{ value: '1919', label: 'As measured in 1919' }, { value: '1979', label: 'Remeasured 1979' }], when, (v) => { when = v as '1919' | '1979'; paint(); }), chips);
  paint();
  return f.node;
});
