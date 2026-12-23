// Lesson 2, A prediction that could have failed: what the measurers of 1919
// had to untangle on each plate (a still), and the three sets of plates scored
// against the three answers, kept or left out by the reader.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { segmented } from 'didactics/ui';
import { COL, figure, sig } from './kit';
import { CLAY, GLAZE, GOLD, INK, LOOK, halo } from './look';

const W = 400;

// ---- Four things that move a star on the plate (a still) ----------------------------------

/** One star's move, as an arrow. */
const move = (x: number, y: number, dx: number, dy: number, color: string) => {
  const len = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / len, dy / len];
  const head = Math.min(6.5, len * 0.6); // a short move keeps a small head
  const [ex, ey] = [x + dx, y + dy];
  return svg('g', {}, svg('path', { d: `M${x},${y} L${ex - ux * head * 0.8},${ey - uy * head * 0.8}`, stroke: color, 'stroke-width': 1.8 }),
    svg('path', { d: `M${ex},${ey} L${ex - ux * head - uy * head * 0.5},${ey - uy * head + ux * head * 0.5} L${ex - ux * head + uy * head * 0.5},${ey - uy * head - ux * head * 0.5}Z`, fill: color }));
};

// What the reader should see: each cause moves the stars in a pattern of its
// own, and only the Sun's fades with distance.
export const plateStill = () => {
  const H = 372;
  const st = LOOK.still(W, H);
  const stars: [number, number][] = [[-30, -22], [26, -30], [36, 12], [-12, 30], [-40, 8], [10, -6], [18, 34]];
  const turn = 0.26;
  const panels: { title: string; sub: string; move: (x: number, y: number) => [number, number]; sun?: boolean }[] = [
    { title: 'The plate sits a little off', sub: 'every star moves the same way', move: () => [10, 5] },
    { title: 'The scale differs', sub: 'all spread from the center', move: (x, y) => [x * turn, y * turn] },
    { title: 'The plate is turned', sub: 'all swing round the center', move: (x, y) => [-y * turn, x * turn] },
    { title: 'The Sun bends the light', sub: 'away from it, most when close', sun: true, move: (x, y) => { const sx = x + 14; const sy = y + 6; const d = Math.hypot(sx, sy); return [(sx / d) * (300 / d), (sy / d) * (300 / d)]; } },
  ];
  panels.forEach((p, i) => {
    const cx = 104 + (i % 2) * 192;
    const cy = 90 + Math.floor(i / 2) * 164;
    st.svg.append(svg('rect', { x: cx - 90, y: cy - 58, width: 180, height: 112, fill: '#121c44' }));
    if (p.sun) st.svg.append(halo(cx - 14, cy - 6, 34, '#fff1d6', 1.5), svg('circle', { cx: cx - 14, cy: cy - 6, r: 9, fill: '#05060c', stroke: INK.cream, 'stroke-width': 1.2 }));
    else if (i) st.svg.append(svg('path', { d: `M${cx - 4},${cy} h8 M${cx},${cy - 4} v8`, stroke: INK.pale, 'stroke-width': 1 }));
    for (const [x, y] of stars) {
      if (p.sun && Math.hypot(x + 14, y + 6) < 14) continue;
      const [sx, sy] = [cx + x * 1.25, cy + y * 1.1];
      const [dx, dy] = p.sun ? p.move(x * 1.25, y * 1.1) : p.move(x, y);
      st.svg.append(move(sx, sy, dx * 1.6, dy * 1.6, p.sun ? '#ff9d5c' : GOLD), svg('circle', { cx: sx, cy: sy, r: 2.2, fill: '#121c44', stroke: INK.cream, 'stroke-width': 1.3 }));
    }
    st.svg.append(LOOK.ink(cx, cy - 66, p.title, { anchor: 'middle' }), LOOK.soft(cx, cy + 70, p.sub, { anchor: 'middle' }));
  });
  st.svg.append(LOOK.soft(14, H - 24, 'Ring: the star on the night plate. Arrow: how far it has'), LOOK.soft(14, H - 9, 'moved on the eclipse plate, enlarged hugely.'));
  return { node: st.node };
};

// ---- Scoring the plates (live) ---------------------------------------------------------------

/** The three answers, seconds of arc at the Sun's edge. */
export const ANSWERS = [
  { name: 'Unbent', value: 0, color: COL.zero },
  { name: 'Newtonian bullet', value: 0.87, color: COL.newton },
  { name: 'Einstein 1915', value: 1.75, color: COL.einstein },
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

// What the reader should work out: which answers survive depends mostly on the
// most precise set, so leaving the poor plates out hardly changes the verdict.
export const scorePlatesFigure = figure(['both-ways'], (_ctx, t) => {
  const H = 290;
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  const keep = [true, true, true];
  let when: '1919' | '1979' = '1919';
  let withAstro = false;
  let without = false;
  const xs = (v: number) => 34 + (v / 2.5) * 336;
  const [top, slab, floor] = [80, 194, 246];
  const title = LOOK.ink(14, 24, '');
  f.svg.append(title,
    svg('rect', { x: xs(0), y: top, width: xs(2.5) - xs(0), height: slab - top, fill: '#ffffff', opacity: 0.4 }),
    ...[0, 0.5, 1, 1.5, 2, 2.5].flatMap((v) => [svg('path', { d: `M${xs(v)},${floor} v5`, stroke: INK.ink, 'stroke-width': 1.2 }), LOOK.soft(xs(v), floor + 19, `${v}″`, { anchor: 'middle' })]),
    LOOK.soft(14, H - 8, 'line: one standard error each way, band: two'), g);
  const paint = () => {
    const sets = when === '1919' ? SETS_1919 : SETS_1979;
    const kept = sets.filter((_, i) => keep[i]);
    const c = combine(kept);
    const gone = c ? ruledOut(c) : [];
    title.textContent = `Bending at the Sun’s edge, ${when === '1919' ? 'as measured in 1919' : 'remeasured in 1979'}`;
    redraw(g,
      svg('rect', { x: 0, y: slab, width: W, height: floor - slab, fill: GLAZE }),
      ...(c ? [
        svg('rect', { x: xs(Math.max(-0.1, c.value - 2 * c.error)), y: slab + 26, width: xs(Math.min(2.58, c.value + 2 * c.error)) - xs(Math.max(-0.1, c.value - 2 * c.error)), height: 18, fill: '#8fd0a4' }),
        LOOK.ink(xs(c.value) < 200 ? W - 12 : 12, slab + 17, `Together ${sig(c.value, 3)}″, give or take ${sig(c.error, 1)}″`, { color: CLAY, anchor: xs(c.value) < 200 ? 'end' : 'start' }),
      ] : [LOOK.ink(200, slab + 30, 'no plates kept, no result', { color: CLAY, anchor: 'middle' })]),
      // Each answer is a line down through the plates into the slab.
      ...ANSWERS.flatMap((a, i) => {
        const [out, x, tone] = [gone.includes(a.name), xs(a.value), LOOK.deep(a.color)];
        const at = i ? x : 14;
        return [
          svg('path', { d: `M${x},${top - 14} V${slab}`, stroke: tone, 'stroke-width': out ? 1.6 : 2.6, 'stroke-dasharray': out ? '4 4' : 'none', opacity: out ? 0.75 : 1 }),
          svg('path', { d: `M${x},${slab + 22} V${floor}`, stroke: out ? '#b7a79c' : '#ffffff', 'stroke-width': out ? 1.6 : 2.6, 'stroke-dasharray': out ? '4 4' : 'none' }),
          LOOK.ink(at, top - 36, a.name, { anchor: i ? 'middle' : 'start', color: tone }),
          ...(c ? [LOOK.soft(at, top - 21, out ? '✗ ruled out' : '✓ still stands', { anchor: i ? 'middle' : 'start', color: out ? LOOK.deep(COL.bad) : LOOK.deep(COL.good) })] : []),
        ];
      }),
      ...sets.flatMap((s, i) => {
        const y = top + 26 + i * 36;
        const on = keep[i];
        const [l, r] = [xs(s.value - s.error), xs(s.value + s.error)];
        return [
          svg('path', { d: `M${l},${y} H${r} M${l},${y - 4} v8 M${r},${y - 4} v8`, stroke: INK.ink, 'stroke-width': 1.8, opacity: on ? 1 : 0.35 }),
          svg('circle', { cx: xs(s.value), cy: y, r: 5, fill: on ? INK.ink : LOOK.paper[0], stroke: INK.ink, 'stroke-width': 1.5, opacity: on ? 1 : 0.5 }),
          LOOK.ink(Math.min(xs(s.value), 308), y - 10, `${s.name}${on ? '' : ', left out'}`, { anchor: 'middle', edge: '#f8ebe0', color: on ? INK.ink : INK.soft }),
        ];
      }));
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
