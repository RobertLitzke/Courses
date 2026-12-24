// An argument map as a still: numbered premises, the conclusion they lead to,
// and, where the lesson gives one, the objection set against a step.
//
// Purpose: see which claims the conclusion rests on, and which one of them has
// to fall for the objection to work. Premises are written on the clay and
// strung on one line, in the claim color, that runs into the conclusion's
// black slab. An objection, in its own color, points up the margin at its step.
//
// { "type": "diagram", "id": "argument", "caption": "…",
//   "options": { "steps": [ { "text": "A premise" }, { "text": "The conclusion", "kind": "conclusion" },
//                           { "text": "An objection", "kind": "objection", "against": 2 } ] } }

import { el, svg } from 'didactics/dom';
import { COL, tint, type FigureFactory, type Options } from './kit';
import { border, CLAY, GLAZE, LOOK, onClay, onGlaze, wrap } from './look';
import { sheet } from '../../../../models/diagram-art/src/sheet';

export interface ArgumentStep {
  text: string;
  /** premise (the default), conclusion, or objection. */
  kind?: 'premise' | 'conclusion' | 'objection';
  /** For an objection: the number of the step it attacks, from 1. */
  against?: number;
  /** Who makes the objection, shown as its label. */
  who?: string;
}

export interface ArgumentOptions {
  steps: ArgumentStep[];
}

export function argumentProblems(o: Options | undefined): string[] {
  const a = o as Partial<ArgumentOptions> | undefined;
  if (!a || !Array.isArray(a.steps) || a.steps.length < 2) return ['needs two or more "steps"'];
  const out: string[] = [];
  const n = a.steps.length;
  for (const [i, s] of a.steps.entries()) {
    if (!s.text) out.push(`step ${i + 1} needs "text"`);
    if (s.kind && !['premise', 'conclusion', 'objection'].includes(s.kind)) out.push(`step ${i + 1}: unknown kind "${s.kind}"`);
    if (s.kind === 'objection' && (!s.against || s.against < 1 || s.against > n)) out.push(`step ${i + 1}: an objection needs "against", a step number`);
  }
  if (!a.steps.some((s) => s.kind === 'conclusion')) out.push('needs a step with "kind": "conclusion"');
  return out;
}

const STEP = 16;
const LEFT = 48;

/**
 * The map drawn `w` units wide. The type stays one size, so a wide column gets a wider drawing and not longer lines of small print.
 * `still` frames it as a lesson's still; false gives the bare sheet, for a field guide plate.
 */
export function argumentMap(steps: readonly ArgumentStep[], w: number, still = true): HTMLElement {
  const claim = onClay(COL.claim);
  const against = onClay(COL.objection);
  const attacked = new Set(steps.filter((s) => s.kind === 'objection').map((s) => s.against! - 1));
  // Lay the steps out from the top.
  let y = 16;
  const rows = steps.map((s, i) => {
    const kind = s.kind ?? 'premise';
    const x = kind === 'objection' ? LEFT + 14 : LEFT;
    // The slab is already marked "So".
    const text = kind === 'conclusion' ? s.text.replace(/^So,? (.)/, (_, a: string) => a.toUpperCase()) : s.text;
    const lines = wrap(text, w - x - 30, kind === 'conclusion' ? 'name' : 'note');
    const head = kind === 'objection' ? wrap(`Against ${s.against}${s.who ? `: ${s.who}` : ''}`, w - x - 30, 'name') : [];
    const pad = kind === 'conclusion' ? 12 : kind === 'objection' ? 9 : 6;
    if (kind !== 'premise') y += 8;
    const h = (lines.length + head.length) * STEP + 2 * pad;
    const row = { i, kind, x, y, h, pad, lines, head };
    y += h + (kind === 'premise' ? 6 : 8);
    return row;
  });
  const art = still ? LOOK.still(w, y + 8) : sheet(w, y + 8, ...LOOK.paper, LOOK.grain);
  const out: SVGElement[] = [];
  const end = rows.find((r) => r.kind === 'conclusion')!;
  const mid = (r: (typeof rows)[number]) => r.y + r.pad + STEP / 2;
  // The line of the argument: down through every premise and into the conclusion.
  out.push(svg('path', { d: `M24,${mid(rows[0])} V${end.y}`, stroke: claim, 'stroke-width': 2.4 }), svg('path', { d: `M17,${end.y - 8} L24,${end.y} L31,${end.y - 8}`, fill: 'none', stroke: claim, 'stroke-width': 2.4 }));
  for (const r of rows) {
    const base = r.y + r.pad + 12.4;
    if (r.kind === 'premise') {
      const hit = attacked.has(r.i);
      if (hit) out.push(svg('rect', { x: LEFT - 7, y: r.y, width: w - LEFT - 13, height: r.h, fill: tint(COL.objection, 0.13), stroke: against, 'stroke-width': 1.2, 'stroke-dasharray': '4 3' }));
      out.push(svg('circle', { cx: 24, cy: mid(r), r: 11.5, fill: GLAZE }), LOOK.cream(24, mid(r) + 4.4, `${r.i + 1}`, { anchor: 'middle' }));
    } else if (r.kind === 'conclusion') {
      out.push(svg('rect', { x: 8, y: r.y, width: w - 28, height: r.h, fill: GLAZE }), svg('rect', { x: 8, y: r.y, width: 4, height: r.h, fill: onGlaze(COL.claim) }),
        border(LEFT, w - 34, r.y + r.h - 7, 4, CLAY.dim), LOOK.cream(18, base - 2, 'So', { color: onGlaze(COL.claim) }));
    } else {
      out.push(svg('rect', { x: r.x - 9, y: r.y, width: w - r.x - 11, height: r.h, fill: tint(COL.objection, 0.2) }), svg('rect', { x: r.x - 9, y: r.y, width: 4, height: r.h, fill: against }));
      const to = rows[steps[r.i].against! - 1];
      // Up the margin from the objection to the step it is against.
      if (to) out.push(svg('path', { d: `M${w - 20},${r.y + r.h / 2} H${w - 9} V${to.y + to.h / 2} H${w - 19}`, fill: 'none', stroke: against, 'stroke-width': 1.8 }), svg('path', { d: `M${w - 13},${to.y + to.h / 2 - 5} L${w - 20},${to.y + to.h / 2} L${w - 13},${to.y + to.h / 2 + 5}`, fill: 'none', stroke: against, 'stroke-width': 1.8 }));
    }
    const say = r.kind === 'conclusion' ? LOOK.cream : LOOK.ink;
    const up = r.kind === 'conclusion' ? 2 : 0;
    r.head.forEach((t, k) => out.push(LOOK.ink(r.x, base + k * STEP, t, { color: against })));
    r.lines.forEach((t, k) => out.push(say(r.x, base - up + (k + r.head.length) * STEP, t, { as: r.kind === 'conclusion' ? 'name' : 'note' })));
  }
  art.svg.append(...out);
  art.svg.setAttribute('aria-label', rows.map((r) => `${r.kind === 'premise' ? `${r.i + 1}.` : r.kind === 'conclusion' ? 'Conclusion:' : `Objection to ${steps[r.i].against}${steps[r.i].who ? `, ${steps[r.i].who}` : ''}:`} ${steps[r.i].text}`).join(' '));
  return art.node;
}

export const argumentFigure: FigureFactory = Object.assign(
  (_ctx: unknown, _goal?: string, options?: Options) => {
    const { steps } = options as unknown as ArgumentOptions;
    let w = 400;
    const node = el('div', {}, argumentMap(steps, w));
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => {
        const next = node.clientWidth > 560 ? 610 : 400;
        if (!node.clientWidth || next === w) return;
        w = next;
        node.replaceChildren(argumentMap(steps, w));
      }).observe(node);
    }
    return { node };
  },
  { options: argumentProblems, each: true as const },
) as FigureFactory;
