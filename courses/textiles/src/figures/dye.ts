// Lesson 5: why colour washes out, and how indigo dyes. Two figures.
//
// 'wash': wool or cotton dyed with madder, with no mordant, with alum or with
// iron, washed again and again. Without a mordant most of the dye washes
// out; alum gives a fast red and iron a fast purple-brown. Goal 'fast': the
// reader has washed an unmordanted and a mordanted sample at least five times.
//
// 'vat': indigo does not dissolve in water. In a vat made alkaline and
// stripped of oxygen it turns into a soluble yellow-green form, which soaks
// into the fibre; in the air it turns back into blue indigo, locked inside.
// The reader dips cloth, watches it turn from yellow-green to blue over a few
// seconds, and dips again for a deeper blue. In an unreduced vat the indigo
// stays as blue specks that rinse off. Goal 'deep': four dips in a reduced vat.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, animate, figure, pills, slider } from './kit';
import { linen, LOOK, strand } from './look';
import { lit, weaveOver } from './pieces';

type Mordant = 'none' | 'alum' | 'iron';
const MORDANTS: Mordant[] = ['none', 'alum', 'iron'];
const MORDANT_NAMES: Record<Mordant, string> = { none: 'No mordant', alum: 'Alum', iron: 'Iron' };
/** The colour each gives with madder, at full strength. */
const SHADE: Record<Mordant, string> = { none: '#d9805f', alum: '#b8342e', iron: '#5a3d4a' };

/** How much colour is left after `washes` washes, as a share of the first. */
export function colourLeft(m: Mordant, washes: number): number {
  return m === 'none' ? 0.12 + 0.88 * Math.pow(0.55, washes) : Math.pow(0.985, washes);
}

/** Mix two hex colours: t = 0 gives a, t = 1 gives b. */
export function mix(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

const UNDYED = '#f4ecdc';

export const washFigure = figure(['fast'], (_ctx, t) => {
  const [W, H, STEP, SIDE] = [400, 274, 33.8, 30];
  const f = LOOK.frame(W, H, 5);
  const over = weaveOver();
  const g = svg('g');
  f.svg.append(linen(W, H), over.defs, g);
  let m: Mordant = 'none';
  let washes = 0;
  /** How far each has been washed: a row of samples is filled in only as the reader washes it. */
  const far: Record<Mordant, number> = { none: 0, alum: -1, iron: -1 };
  const tried = new Set<string>();

  const paint = () => {
    far[m] = Math.max(far[m], washes);
    const parts: SVGElement[] = [LOOK.ink(16, 25, 'Madder on wool', { as: 'title' }), LOOK.soft(384, 25, 'one sample kept from each wash', { anchor: 'end' })];
    MORDANTS.forEach((k, row) => {
      const y = 38 + row * 66;
      const on = k === m;
      if (on) parts.push(svg('rect', { x: 8, y: y - 1, width: 384, height: 63, rx: 5, fill: '#ffffff', opacity: 0.6 }));
      parts.push((on ? LOOK.ink : LOOK.soft)(16, y + 14, MORDANT_NAMES[k]),
        ...(on ? [LOOK.ink(384, y + 14, `${Math.round(colourLeft(k, washes) * 100)}% of the color left`, { anchor: 'end' })] : far[k] < 0 ? [LOOK.soft(384, y + 14, 'not washed yet', { anchor: 'end' })] : []));
      for (let n = 0; n <= 10; n++) {
        const x = 16 + n * STEP;
        if (n > far[k]) { parts.push(svg('rect', { x: x + 1, y: y + 23, width: SIDE - 2, height: 32, rx: 2, fill: 'none', stroke: LOOK.color.soft, 'stroke-width': 1, 'stroke-dasharray': '4 4', opacity: 0.5 })); continue; }
        for (const fill of [mix(UNDYED, SHADE[k], colourLeft(k, n)), over.url]) parts.push(svg('rect', { x, y: y + 22, width: SIDE, height: 34, rx: 2, fill }));
        if (on && n === washes) parts.push(svg('rect', { x: x - 1.5, y: y + 20.5, width: SIDE + 3, height: 37, rx: 3, fill: 'none', stroke: LOOK.color.ink, 'stroke-width': 2.4 }));
      }
    });
    for (let n = 0; n <= 10; n++) parts.push((n === washes ? LOOK.ink : LOOK.soft)(31 + n * STEP, 250, `${n}`, { anchor: 'middle' }));
    parts.push(LOOK.soft(384, 266, 'washes', { anchor: 'end' }));
    redraw(g, ...parts);
    f.readout.textContent = m === 'none'
      ? washes === 0 ? 'Straight from the dye bath the wool is a soft orange-red. The dye is only lying in and on the fiber, held weakly.' : 'Each wash carries more of the dye away, because nothing binds it to the fiber. After a few washes only a pale stain is left.'
      : m === 'alum'
        ? 'The wool was first simmered in alum. Its aluminum binds to the fiber and to the dye molecule both, forming a bridge, so the red stays through wash after wash. Alum also shifts madder toward a clear red.'
        : 'An iron mordant binds the dye just as firmly but shifts it to a dark purple-brown. The same dye bath gives a different color depending on the mordant.';
    if (washes >= 5) tried.add(m === 'none' ? 'none' : 'mordant');
    if (tried.size === 2) t.done();
  };

  const s = slider('Washes', { min: 0, max: 10, step: 1, value: 0, show: (v) => `${v}`, onInput: (v) => { washes = v; paint(); }, color: 'madder' });
  const pick = pills('Mordant', { options: MORDANTS.map((x) => MORDANT_NAMES[x]), value: 0, color: COL.madder, onInput: (i) => { m = MORDANTS[i]; paint(); } });
  pick.node.style.order = '-1';
  f.controls.append(s.node, pick.node);
  paint();
  return f.node;
});

/** The cloth's colour after `dips` dips, `ox` (0 to 1) of the way from yellow-green to blue. */
export function vatColour(dips: number, ox: number): string {
  if (dips === 0) return UNDYED;
  const depth = 1 - Math.pow(0.62, dips);
  const reduced = mix(UNDYED, COL.leuco, Math.min(1, depth + 0.35));
  const blue = mix(UNDYED, COL.indigo, depth);
  return mix(reduced, blue, ox);
}

/** Dips the record has room for. */
const MOST = 8;
export const vatFigure = figure(['deep'], (ctx, t) => {
  const [W, H] = [400, 300];
  const f = LOOK.frame(W, H, 5, LOOK.dusk);
  const over = weaveOver();
  const [staves, liquor, water] = [lit('#7d5c42', { up: true }), lit('#a3ae45', { up: true }), lit('#8fb0c4', { up: true })];
  const g = svg('g');
  f.svg.append(over.defs, staves.defs, liquor.defs, water.defs, g);
  let reduced = true;
  let dips = 0;
  let ox = 1;
  let wasted = false;

  const calm = typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** How far through a dip the cloth is, 0 to 1: down, and up again. */
  let dip01 = 1;

  // The cloth on its cords is one thing that moves; the rest is drawn again only when something is said or kept.
  const [cx, REST] = [124, 40];
  const shape = `M${cx - 42},${REST} h84 v98 q-10,5 -21,0 t-21,0 t-21,0 t-21,0 Z`;
  const cloth = svg('path', { d: shape });
  const hung = svg('g', {}, cloth, svg('path', { d: shape, fill: over.url }), svg('path', { d: `M${cx - 50},${REST - 2} h100`, stroke: '#a98560', 'stroke-width': 6, 'stroke-linecap': 'round' }));
  const cords = strand('M0,0', 2.6, '#d9cdb0');
  const bath = svg('path', { d: `M${cx - 92},196 h184 l-12,84 h-160 Z` });
  const said = svg('g');
  g.append(cords, svg('path', { d: `M${cx - 56},14 h112`, stroke: '#a98560', 'stroke-width': 6, 'stroke-linecap': 'round' }),
    svg('path', { d: `M${cx - 98},186 h196 l-14,100 h-168 Z`, fill: '#1a1428' }), hung, bath, said);

  const move = () => {
    const under = dip01 < 1 ? Math.sin(dip01 * Math.PI) : 0;
    const down = under * 112;
    cloth.setAttribute('fill', wasted ? (dips ? vatColour(dips, 1) : mix(UNDYED, COL.indigo, 0.08)) : dip01 < 0.5 ? vatColour(dips - 1, 1) : vatColour(dips, ox));
    hung.setAttribute('transform', `translate(0 ${down.toFixed(2)})`);
    const end = (REST - 5 + down).toFixed(2);
    for (const p of cords.children) p.setAttribute('d', `M${cx - 34},14 V${end} M${cx + 34},14 V${end}`);
    bath.setAttribute('opacity', under > 0.3 ? '0.66' : '0.95');
  };

  const paint = () => {
    bath.setAttribute('fill', (reduced ? liquor : water).url);
    const parts: SVGElement[] = [
      // Specks of solid indigo, kept clear of the words.
      ...(reduced ? [] : Array.from({ length: 34 }, (_, i) => [cx - 78 + ((i * 47) % 156), 204 + ((i * 29) % 70), 2.6 + (i % 3) * 0.6]).filter(([, y]) => y < 220 || y > 260).map(([x, y, r]) => svg('circle', { cx: x, cy: y, r, fill: COL.indigo }))),
      svg('path', { d: `M${cx - 98},186 l14,100 h168 l14,-100 h-7 l-12,93 h-158 l-12,-93 Z`, fill: staves.url }),
      LOOK.cream(cx, 236, reduced ? 'yellow-green: dissolved' : 'blue specks: not dissolved', { anchor: 'middle', edge: reduced ? '#3a4015' : '#1d2f49' }),
      LOOK.cream(cx, 252, reduced ? 'alkaline, no oxygen' : 'ordinary water', { anchor: 'middle', as: 'note', edge: reduced ? '#3a4015' : '#1d2f49' }),
      LOOK.cream(cx + 60, 62, dip01 < 1 ? 'in the vat' : 'in the air', {}), LOOK.pale(cx + 60, 77, dip01 < 1 ? 'dye soaks in' : wasted ? 'rinses clean' : !dips ? 'undyed cotton' : ox < 0.98 ? 'turning blue' : 'solid blue'),
      // A square kept from every dip, once it has turned.
      LOOK.cream(284, 25, 'After each dip', { as: 'title' }),
    ];
    for (let n = 0; n <= MOST; n++) {
      const [x, y] = [284 + (n % 2) * 52, 38 + Math.floor(n / 2) * 50];
      const got = !n || n < dips || (n === dips && ox > 0.98 && dip01 >= 1);
      if (got) for (const fill of [vatColour(n, 1), over.url]) parts.push(svg('rect', { x, y, width: 46, height: 30, rx: 2, fill }));
      else parts.push(svg('rect', { x: x + 1, y: y + 1, width: 44, height: 28, rx: 2, fill: 'none', stroke: LOOK.color.pale, 'stroke-width': 1, 'stroke-dasharray': '4 4', opacity: 0.55 }));
      parts.push(LOOK.pale(x + 23, y + 44, n ? `${n}` : 'none', { anchor: 'middle' }));
    }
    redraw(said, ...parts);
    move();
    f.readout.textContent = wasted
      ? 'In an ordinary vat the indigo stays as tiny blue particles. They sit on the surface of the fiber and rinse straight off: indigo does not dissolve in water.'
      : dips === 0
        ? 'Indigo will not dissolve in water. In a reduced vat, kept alkaline and starved of oxygen, it changes to a soluble yellow-green form that soaks into the fiber.'
        : ox < 0.98
          ? 'Out of the vat the cloth is yellow-green. As oxygen in the air reaches it, the dye turns back into insoluble blue indigo, now trapped in the fiber.'
          : dips < 4
            ? `Blue after ${dips} ${dips === 1 ? 'dip' : 'dips'}. Each dip and airing adds another layer of indigo, so the blue deepens. Dip again.`
            : 'A deep blue after several dips. Indigo needs no mordant, because the color is locked in as solid indigo rather than bound to the fiber, which is why denim fades by wearing away rather than washing out.';
  };

  animate(f.node, ctx, (dt) => {
    if (dip01 < 1) {
      dip01 = Math.min(1, dip01 + dt / 1.2);
      if (dip01 < 1) move(); else paint();
    } else if (ox < 1) {
      const was = ox;
      ox = Math.min(1, ox + dt / 3);
      if (was <= 0.98 && ox > 0.98) paint(); else move();
    }
  });

  const vatChoice = pills('Vat', { options: ['Reduced vat', 'Plain water and indigo'], value: 0, color: COL.indigo, onInput: (i) => { reduced = i === 0; paint(); } });
  const dip = document.createElement('button');
  dip.type = 'button';
  dip.className = 'btn btn-small';
  dip.textContent = 'Dip and lift out';
  dip.addEventListener('click', () => {
    // The cloth goes down where motion is wanted; else it is already out.
    dip01 = calm ? 1 : 0;
    if (!reduced) {
      wasted = true;
      paint();
      return;
    }
    wasted = false;
    dips = Math.min(dips + 1, MOST);
    ox = 0;
    paint();
    if (dips >= 4) t.done();
  });
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.className = 'btn btn-small';
  reset.textContent = 'New cloth';
  reset.addEventListener('click', () => { dips = 0; ox = dip01 = 1; wasted = false; paint(); });
  // The two buttons share a .row, since .fig-controls stacks its children.
  f.controls.append(vatChoice.node, el('div.row', {}, dip, reset));
  paint();
  return f.node;
});
