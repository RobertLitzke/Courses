// The field guide's plates (Didactics field-guide.ts): a page of a ring
// reader's notebook for each lesson, drawn in code on Botany's herbarium
// sheet (figures/look.ts), so a plate costs no image file. Three kinds:
//
// `cores`: increment cores laid side by side, bark to the right, each ring
// pale earlywood and dark latewood in the course's wood colors. A core is
// { label, note, rings: [widths], last?: "early" | "late" | "complete",
// bark?: true, years?: { "<ring index>": "1813" }, marks?: [[from, to,
// "quake" | "drought", words]] }: `last` cuts the outer ring short as a tree
// that died part way through its season leaves it, and a mark underlines
// rings in the color that means the same in every figure (red an
// earthquake, amber a dry year).
//
// `ledger`: the corrections from a core's innermost ring to the year the
// ice left a moraine, each a step back along a line of years, from the
// numbers of the lesson's own model (figures/wrong-clock.ts).
//
// `still`: one of the course's stills, by name (`tilt`, `bounds`).

import { svg } from 'didactics/dom';
import type { PlateDrawing } from 'didactics/field-guide';
import { sheet } from '../../../models/diagram-art/src/sheet';
import { COL } from './figures/kit';
import { INK, LOOK } from './figures/look';
import { tiltStill } from './figures/fault-trees';
import { boundsStill } from './figures/overridden';
import { COUNTED, CORRECTIONS, TRUE_YEAR } from './figures/wrong-clock';

const W = 360;

interface Core {
  label?: string;
  note?: string;
  rings?: number[];
  last?: 'early' | 'late' | 'complete';
  bark?: boolean;
  years?: Record<string, string>;
  marks?: [number, number, string, string][];
}

const MARK: Record<string, string> = { quake: COL.quake, drought: COL.drought };

const cores: PlateDrawing = (o) => {
  const list = (Array.isArray(o.cores) ? o.cores : []) as Core[];
  const [x0, CH] = [14, 20];
  const room = W - 2 * x0 - 14;
  const most = Math.max(1, ...list.map((c) => (c.rings ?? []).reduce((a, b) => a + b, 0)));
  const k = room / most;
  const rowH = (c: Core) => 46 + CH + (c.marks?.length ? 34 : 12);
  const H = 10 + list.reduce((a, c) => a + rowH(c), 0);
  const art = sheet(W, H, ...LOOK.paper, LOOK.grain);
  let top = 10;
  for (const c of list) {
    const rings = c.rings ?? [];
    const y = top + 46;
    art.svg.append(LOOK.ink(x0, top + 14, c.label ?? ''), LOOK.soft(x0, top + 28, c.note ?? ''));
    const at: number[] = [];
    let x = x0;
    rings.forEach((w, i) => {
      at.push(x);
      const outer = i === rings.length - 1;
      const ww = w * k;
      // A ring's last third is latewood; an outer ring cut short keeps only what grew.
      const cut = outer ? (c.last === 'early' ? 0.55 : c.last === 'late' ? 0.82 : 1) : 1;
      const lateW = outer && c.last === 'early' ? 0 : outer && c.last === 'late' ? ww * 0.1 : ww * 0.3;
      const earlyW = ww * cut - lateW;
      art.svg.append(svg('rect', { x, y, width: earlyW, height: CH, fill: COL.early }));
      if (lateW > 0) art.svg.append(svg('rect', { x: x + earlyW, y, width: lateW, height: CH, fill: COL.late }));
      x += ww * cut;
    });
    at.push(x);
    if (c.bark) art.svg.append(svg('rect', { x, y: y - 2, width: 9, height: CH + 4, rx: 2, fill: COL.bark }));
    art.svg.append(svg('rect', { x: x0, y, width: x - x0, height: CH, fill: 'none', stroke: INK, 'stroke-width': 1 }));
    for (const [i, year] of Object.entries(c.years ?? {})) {
      const n = Number(i);
      const cx = (at[n] + at[n + 1]) / 2;
      art.svg.append(LOOK.soft(cx, y - 4, year, { anchor: 'middle', as: 'name', color: INK }));
    }
    for (const [from, to, kind, words] of c.marks ?? []) {
      const color = MARK[kind] ?? INK;
      const [a, b] = [at[from], at[Math.min(to + 1, at.length - 1)]];
      art.svg.append(
        svg('path', { d: `M${a + 1},${y + CH + 5}v5H${b - 1}v-5`, fill: 'none', stroke: color, 'stroke-width': 2.2 }),
        LOOK.ink(Math.min(Math.max(a, x0), W - x0), y + CH + 24, words, { color: LOOK.deep(color), anchor: a > W * 0.6 ? 'end' : 'start' }),
      );
    }
    top += rowH(c);
  }
  art.svg.setAttribute('aria-label', list.map((c) => `${c.label}: ${c.note}`).join('; '));
  return art.node;
};

const ledger: PlateDrawing = () => {
  const wait = COUNTED - CORRECTIONS.reduce((s, c) => s + c.years, 0) - TRUE_YEAR;
  const steps = [...CORRECTIONS.map((c) => ({ name: c.why, years: c.years })), { name: `${wait} years' wait for seedlings`, years: wait }];
  const [from, to] = [TRUE_YEAR - 4, COUNTED + 4];
  const [x0, x1] = [24, W - 24];
  const X = (yr: number) => x0 + ((yr - from) / (to - from)) * (x1 - x0);
  const RH = 40;
  const top = 28;
  const H = top + (steps.length + 1) * RH + 30;
  const art = sheet(W, H, ...LOOK.paper, LOOK.grain);
  art.svg.append(LOOK.ink(x1, 18, 'innermost ring counted', { anchor: 'end', as: 'note' }));
  let yr = COUNTED;
  const dot = (x: number, y: number, color: string) => svg('circle', { cx: x, cy: y, r: 4.5, fill: color, stroke: '#fff', 'stroke-width': 1.4 });
  art.svg.append(dot(X(yr), top + 8, COL.wood), LOOK.ink(X(yr) - 8, top + 12, String(yr), { anchor: 'end' }));
  steps.forEach((s, i) => {
    const y = top + 8 + (i + 1) * RH;
    const next = yr - s.years;
    art.svg.append(
      svg('path', { d: `M${X(yr)},${y - RH + 13}V${y}H${X(next) + 6}`, fill: 'none', stroke: INK, 'stroke-width': 1.3, opacity: 0.7 }),
      svg('path', { d: `M${X(next) + 7},${y - 4}l-7,4l7,4`, fill: 'none', stroke: INK, 'stroke-width': 1.3 }),
      dot(X(next), y, i === steps.length - 1 ? COL.truth : COL.wood),
      LOOK.soft(X(yr) - 4, y - 9, s.name, { anchor: 'end' }),
      LOOK.ink(X(next) - 8, y + 5, String(next), { anchor: 'end', color: i === steps.length - 1 ? LOOK.deep(COL.truth) : INK }),
    );
    yr = next;
  });
  const by = top + 8 + (steps.length + 1) * RH - 14;
  art.svg.append(
    LOOK.ink(X(yr) - 8, by, 'the year the ice left', { color: LOOK.deep(COL.truth) }),
    LOOK.soft(W / 2, H - 10, 'every correction makes the moraine older; a model', { anchor: 'middle' }),
  );
  art.svg.setAttribute('aria-label', `From the innermost ring, ${COUNTED}, back to ${TRUE_YEAR}: ${steps.map((s) => s.name).join(', ')}`);
  return art.node;
};

const STILLS: Readonly<Record<string, () => { node: HTMLElement }>> = { tilt: tiltStill, bounds: boundsStill };

const still: PlateDrawing = (o) => {
  const make = STILLS[String(o.still)];
  if (!make) throw new Error(`No still ${String(o.still)}`);
  const { node } = make();
  return node.querySelector('.fig-drawing') ?? node;
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { cores, ledger, still };
