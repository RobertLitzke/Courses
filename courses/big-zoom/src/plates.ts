// The field guide's plates (Didactics field-guide.ts): a card of camera
// frames for each lesson, drawn in code in the bridge's look, so a plate
// costs no image file. Two kinds:
//
// `frames`: up to three frames from the P950 at 2000 mm side by side, each
// the night with an amber edge (what the camera takes in), a body in it and
// the setting or the measure under it, on Photography's gray card. A frame
// is { body: "moon" | "jupiter", label, note, ... }: a Moon takes `lit` (the
// share of its face lit, from the right; 1 is full), `size` (its width
// against the first frame's Moon, to scale), `squash` (height over width)
// and `low` (orange, as near the horizon); `terminator` names the line
// between light and dark. Jupiter takes `belts` (exposed for the disk) or
// `moons` (exposed for the moons: the disk blown white and four points
// beside it, at offsets in disk widths).
//
// `still`: one of the course's stills, by name (`pole`).

import { svg } from 'didactics/dom';
import type { PlateDrawing } from 'didactics/field-guide';
import { sheet } from '../../../models/diagram-art/src/sheet';
import { BODY, GOLD, INK, LOOK, halo, moonFace } from './figures/look';
import { COL } from './figures/kit';
import { poleStill } from './figures/trails';

const W = 360;
let made = 0;

interface Frame {
  body?: string;
  label?: string;
  note?: string;
  lit?: number;
  size?: number;
  squash?: number;
  low?: boolean;
  terminator?: boolean;
  belts?: boolean;
  moons?: number[];
}

/** The lit part of a disk of radius r at (0, 0), `k` of its width lit from the right. */
function litPath(r: number, k: number): string {
  if (k >= 0.999) return `M0,${-r} A${r},${r} 0 1 1 0,${r} A${r},${r} 0 1 1 0,${-r}Z`;
  const rx = Math.abs(2 * k - 1) * r;
  // Past half the terminator bulges to the left, before half to the right.
  return `M0,${-r} A${r},${r} 0 0 1 0,${r} A${rx.toFixed(2)},${r} 0 0 ${k > 0.5 ? 1 : 0} 0,${-r}Z`;
}

/** A Moon in a frame centered at (cx, cy). */
function moon(f: Frame, cx: number, cy: number, r: number): SVGElement[] {
  const k = f.lit ?? 1;
  const id = `zoom-plate-lit-${++made}`;
  const color = f.low ? '#e69a52' : BODY.moon;
  const g = svg('g', { transform: `translate(${cx},${cy}) scale(1 ${f.squash ?? 1})` });
  g.append(
    svg('clipPath', { id }, svg('path', { d: litPath(r, k) })),
    svg('circle', { r, fill: '#1f2742', opacity: k < 1 ? 0.9 : 0 }),
    svg('g', { 'clip-path': `url(#${id})` }, moonFace(0, 0, r, color)),
  );
  const out: SVGElement[] = [halo(cx, cy, r * 1.6, f.low ? '#f1b06d' : '#dfe5f5', 0.5), g];
  if (k < 1) {
    // Crater shadows strung along the terminator, where the Sun is low.
    const rx = Math.abs(2 * k - 1) * r;
    for (const [dy, s] of [[-0.62, 0.08], [-0.34, 0.11], [-0.05, 0.09], [0.26, 0.12], [0.55, 0.08]] as const) {
      const y = dy * r;
      const cr = s * r;
      // Just inside the lit side of the terminator at this height.
      const x = (k > 0.5 ? -1 : 1) * rx * Math.sqrt(1 - dy * dy) + 1;
      // Lit from the right: the near rim shades the right of the floor.
      const c = cx + x + cr + 1;
      out.push(
        svg('circle', { cx: c, cy: cy + y, r: cr, fill: '#f4efe2', opacity: 0.85 }),
        svg('path', { d: `M${c},${cy + y - cr} A${cr},${cr} 0 0 1 ${c},${cy + y + cr} A${cr * 0.4},${cr} 0 0 0 ${c},${cy + y - cr}Z`, fill: '#1f2742' }),
      );
    }
  }
  return out;
}

/** Jupiter in a frame: its belts, or blown white with its moons beside it. */
function jupiter(f: Frame, cx: number, cy: number, r: number): SVGElement[] {
  if (f.moons) {
    return [
      halo(cx, cy, r * 3, '#ffffff', 0.9),
      svg('circle', { cx, cy, r: r * 1.15, fill: '#fffdf6' }),
      ...f.moons.map((m) => svg('circle', { cx: cx + m * 2 * r, cy, r: 1.8, fill: COL.star })),
    ];
  }
  const id = `zoom-plate-jup-${++made}`;
  return [
    svg('clipPath', { id }, svg('circle', { cx, cy, r })),
    svg('circle', { cx, cy, r, fill: '#e9d7bd' }),
    svg('g', { 'clip-path': `url(#${id})` },
      svg('rect', { x: cx - r, y: cy - r * 0.38, width: 2 * r, height: r * 0.24, fill: BODY.jupiter, opacity: 0.85 }),
      svg('rect', { x: cx - r, y: cy + r * 0.14, width: 2 * r, height: r * 0.24, fill: BODY.jupiter, opacity: 0.85 }),
      svg('circle', { cx: cx + r * 0.35, cy: cy - r * 0.2, r: r, fill: 'none', stroke: '#1a2340', 'stroke-width': r * 0.5, opacity: 0.18 })),
  ];
}

const frames: PlateDrawing = (o) => {
  const list = (Array.isArray(o.frames) ? o.frames : []).slice(0, 3) as Frame[];
  const n = Math.max(1, list.length);
  const gap = 12;
  const fw = (W - 24 - gap * (n - 1)) / n;
  const fh = n === 1 ? 160 : Math.min(150, fw);
  const top = 12;
  const foot = typeof o.foot === 'string' ? o.foot : '';
  const H = top + fh + 46 + (foot ? 22 : 0);
  const art = sheet(W, H, ...LOOK.paper, LOOK.grain);
  // The largest Moon fills about two thirds of its frame; the rest are to scale with the first.
  const base = (Math.min(fw, fh) * 0.62) / 2 / Math.max(1, ...list.map((f) => f.size ?? 1));
  list.forEach((f, i) => {
    const x = 12 + i * (fw + gap);
    const [cx, cy] = [x + fw / 2, top + fh / 2];
    const id = `zoom-plate-frame-${++made}`;
    const inside = svg('g', { 'clip-path': `url(#${id})` },
      svg('rect', { x, y: top, width: fw, height: fh, fill: LOOK.dusk[0] }),
      ...(f.body === 'jupiter' ? jupiter(f, cx, cy, f.moons ? 5 : Math.min(fw, fh) * 0.2) : moon(f, cx, cy, base * (f.size ?? 1))));
    art.svg.append(
      svg('clipPath', { id }, svg('rect', { x, y: top, width: fw, height: fh })),
      inside,
      svg('rect', { x, y: top, width: fw, height: fh, fill: 'none', stroke: '#e0922f', 'stroke-width': 2.4 }),
      LOOK.ink(cx, top + fh + 20, f.label ?? '', { anchor: 'middle' }),
      LOOK.soft(cx, top + fh + 36, f.note ?? '', { anchor: 'middle' }),
    );
    if (f.terminator) {
      art.svg.append(LOOK.cream(x + 8, top + 18, 'terminator', { as: 'note', color: GOLD }));
    }
  });
  if (foot) art.svg.append(LOOK.soft(W / 2, H - 10, foot, { anchor: 'middle', color: INK.soft }));
  art.svg.setAttribute('aria-label', list.map((f) => `${f.label}: ${f.note}`).join('; '));
  return art.node;
};

const STILLS: Readonly<Record<string, () => { node: HTMLElement }>> = { pole: poleStill };

const still: PlateDrawing = (o) => {
  const make = STILLS[String(o.still)];
  if (!make) throw new Error(`No still ${String(o.still)}`);
  const { node } = make();
  return node.querySelector('.fig-drawing') ?? node;
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { frames, still };
