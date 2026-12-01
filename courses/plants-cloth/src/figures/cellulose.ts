// Lesson 3, cellulose: two figures.
//
// 'scales' (still): a glucose unit, the straight chain, chains packed into a
// microfibril with crystalline and disordered stretches, microfibrils wound
// in a wall, and the cotton fibre.
//
// 'chains': a strand of cellulose chains pulled until it fails. The fibre's
// chains are drawn long (cotton), medium (lyocell) or short (viscose), with
// its crystalline share as straight packed blocks and the rest as loose,
// wavy stretches. Wet, water gets into the loose stretches and swells them.
// The load is given as a breaking length: how long a fibre could hang under
// its own weight before it breaks, in km, about the same number as its
// strength in cN/tex. Typical values: cotton about 30 km dry, a little more
// wet; viscose about 22 dry, 11 wet; lyocell about 38 dry, 32 wet.
// Goal 'wet': viscose broken dry and wet, and cotton broken wet.

import { svg } from 'didactics/dom';
import { arrow, hexagon, label, line, polyline, redraw, still } from 'didactics/draw';
import { COL, choices, figure, frame, slider, tint } from './kit';

// ---- Scales -------------------------------------------------------------------

export function scalesStill() {
  const W = 480;
  const H = 240;
  const s = still(W, H);
  const parts: SVGElement[] = [];
  const cap = (x: number, t1: string, t2: string) => parts.push(label(x, 196, t1, { size: 'small', anchor: 'middle', bold: true }), label(x, 210, t2, { size: 'small', anchor: 'middle', soft: true }));
  // 1. The chain: glucose rings, every other one turned over (marked by a dot above or below).
  const c1 = 60;
  for (let i = 0; i < 4; i++) {
    const y = 40 + i * 34;
    parts.push(hexagon(c1, y, 13, { fill: tint(COL.sugar, 0.35), stroke: COL.sugar, 'stroke-width': 1.5 }, 0));
    parts.push(svg('circle', { cx: c1 + (i % 2 ? -17 : 17), cy: y, r: 3, fill: COL.cellulose }));
    if (i < 3) parts.push(line(c1, y + 13, c1, y + 21, COL.ink, 1.5));
  }
  cap(c1, 'glucose chain', 'each unit turned over');
  parts.push(arrow(92, 95, 112, 95, COL.soft, 1.5));
  // 2. A microfibril: straight packed chains, with a loose disordered stretch.
  const x2 = 120;
  for (let i = 0; i < 6; i++) {
    const y = 60 + i * 12;
    parts.push(line(x2, y, x2 + 34, y, COL.cellulose, 2));
    const wav: [number, number][] = [];
    for (let k = 0; k <= 10; k++) wav.push([x2 + 34 + k * 2.6, y + Math.sin(k * 1.4 + i) * 3.5]);
    parts.push(polyline(wav, COL.cellulose, 1.6));
    parts.push(line(x2 + 60, y, x2 + 92, y, COL.cellulose, 2));
  }
  parts.push(svg('rect', { x: x2 - 3, y: 54, width: 40, height: 72, rx: 3, fill: tint(COL.cellulose, 0.12), stroke: 'none' }),
    svg('rect', { x: x2 + 57, y: 54, width: 38, height: 72, rx: 3, fill: tint(COL.cellulose, 0.12), stroke: 'none' }),
    label(x2 + 17, 148, 'crystal', { size: 'small', anchor: 'middle', soft: true }),
    label(x2 + 47, 148, 'loose', { size: 'small', anchor: 'middle', soft: true }));
  cap(x2 + 46, 'microfibril', 'about 3 nm wide');
  parts.push(arrow(222, 95, 242, 95, COL.soft, 1.5));
  // 3. The wall: microfibrils wound round a cell.
  const x3 = 255;
  parts.push(svg('rect', { x: x3, y: 40, width: 90, height: 110, rx: 30, fill: tint(COL.fibre, 0.3), stroke: COL.fibre, 'stroke-width': 1.5 }));
  for (let k = -6; k < 10; k++) {
    const xa = x3 + k * 12;
    const a = Math.max(x3 + 6, xa);
    const b = Math.min(x3 + 84, xa + 50);
    if (b <= a) continue;
    parts.push(line(a, 146 - ((a - xa) / 50) * 102, b, 146 - ((b - xa) / 50) * 102, COL.cellulose, 1.2));
  }
  cap(x3 + 45, 'cell wall', 'strands wound at an angle');
  parts.push(arrow(352, 95, 372, 95, COL.soft, 1.5));
  // 4. The fibre: a twisted ribbon.
  const x4 = 382;
  const top: [number, number][] = [];
  const bot: [number, number][] = [];
  for (let k = 0; k <= 40; k++) {
    const y = 30 + k * 3.4;
    const w = 6 + 12 * Math.abs(Math.cos(k * 0.32));
    top.push([x4 + 38 - w, y]);
    bot.push([x4 + 38 + w, y]);
  }
  parts.push(svg('path', { d: `M${top.map((p) => p.join(' ')).join(' L')} L${bot.reverse().map((p) => p.join(' ')).join(' L')} Z`, fill: COL.fibre }));
  cap(x4 + 38, 'cotton fibre', 'about 15 microns wide');
  s.svg.append(...parts);
  return { node: s.node };
}

// ---- Pulling chains ------------------------------------------------------------------

export const FIBRES = [
  { name: 'Cotton', chain: 1, crystal: 0.65, dry: 30, wet: 33 },
  { name: 'Viscose', chain: 0.22, crystal: 0.35, dry: 22, wet: 11 },
  { name: 'Lyocell', chain: 0.4, crystal: 0.55, dry: 38, wet: 32 },
] as const;

/** A fibre's breaking length in km, about its strength in cN/tex. */
export const breakingKm = (i: number, wet: boolean) => (wet ? FIBRES[i].wet : FIBRES[i].dry);

export const chainsFigure = figure(['wet'], (_ctx, t) => {
  const W = 480;
  const H = 210;
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let fib = 0;
  let wet = false;
  let pull = 0;
  const broken = new Set<string>();

  const paint = () => {
    const F = FIBRES[fib];
    const strength = breakingKm(fib, wet);
    const isBroken = pull >= strength;
    const taut = Math.min(1, pull / strength);
    const parts: SVGElement[] = [];
    const x0 = 30;
    const x1 = 428;
    const span = x1 - x0;
    // Crystalline blocks and loose stretches alternate along the strand.
    const blocks = 4;
    const unit = span / blocks;
    const cw = unit * F.crystal;
    const swell = wet ? 1.35 : 1;
    const rows = 7;
    const gap = isBroken ? 18 : 0;
    // Where it fails: the middle loose stretch.
    const failAt = x0 + 2 * unit - (unit - cw) / 2;
    for (let b = 0; b < blocks; b++) {
      const bx = x0 + b * unit;
      const shift = isBroken && bx > failAt ? gap : 0;
      parts.push(svg('rect', { x: bx + shift, y: 34, width: cw, height: rows * 14 + 4, rx: 3, fill: tint(COL.cellulose, 0.12) }));
    }
    for (let r = 0; r < rows; r++) {
      const y0 = 40 + r * 14;
      // Chain ends: short chains end often, staggered from row to row.
      const len = F.chain * span;
      const offset = ((r * 0.37) % 1) * len;
      for (let start = x0 - offset; start < x1; start += len) {
        const a = Math.max(x0, start + 2);
        const z = Math.min(x1, start + len - 2);
        if (z <= a) continue;
        const pts: [number, number][] = [];
        for (let x = a; x <= z; x += 3) {
          const inBlock = ((x - x0) % unit) < cw;
          const amp = inBlock ? 0 : 3.2 * swell * (1 - taut * 0.85);
          const dy = (inBlock ? 0 : (swell - 1) * 10 * (r - 3) / 3) + Math.sin(x * 0.45 + r) * amp;
          const xs = isBroken && x > failAt ? x + gap : x;
          pts.push([xs, y0 + dy]);
        }
        // A broken strand: long chains snap at the failure, short ones have slipped apart there already.
        if (isBroken && a < failAt && z > failAt) {
          const left = pts.filter((p) => p[0] < failAt);
          const right = pts.filter((p) => p[0] > failAt + gap);
          if (left.length > 1) parts.push(polyline(left, COL.cellulose, 1.8));
          if (right.length > 1) parts.push(polyline(right, COL.cellulose, 1.8));
        } else if (pts.length > 1) parts.push(polyline(pts, COL.cellulose, 1.8));
        if (F.chain < 0.9) parts.push(svg('circle', { cx: pts[pts.length - 1][0], cy: pts[pts.length - 1][1], r: 1.8, fill: COL.ink }));
      }
    }
    // Water in the loose stretches.
    if (wet) {
      for (let b = 0; b < blocks; b++) {
        const bx = x0 + b * unit + cw;
        for (let k = 0; k < 10; k++) {
          const x = bx + 4 + ((k * 37) % Math.max(6, unit - cw - 8));
          const y = 38 + ((k * 23) % (rows * 14));
          parts.push(svg('circle', { cx: isBroken && x > failAt ? x + gap : x, cy: y, r: 2.2, fill: tint(COL.water, 0.75) }));
        }
      }
    }
    parts.push(arrow(x0 - 4, 84, x0 - 24, 84, COL.ink, 2), arrow(x1 + 4 + gap, 84, x1 + 22 + gap, 84, COL.ink, 2));
    parts.push(label(20, 160, `${F.name}, ${wet ? 'wet' : 'dry'}: pulled with ${pull} km of its own weight`, { bold: true }),
      label(20, 178, `Breaks at about ${strength} km`, { size: 'small', soft: true }),
      label(20, 196, isBroken ? 'Broken' : 'Holding', { size: 'small', bold: true, fill: isBroken ? COL.bad : COL.good }));
    redraw(g, ...parts);
    f.readout.textContent = isBroken
      ? F.chain < 0.9
        ? `The strand has failed in a loose stretch. ${F.name}'s chains are short, so many of them end there, and they slid past each other${wet ? ', with water pushing them apart and breaking the hydrogen bonds between them' : ''}.`
        : `The strand has failed. Cotton's chains are long and most of the fibre is crystal, so the chains had to break, not slip.${wet ? ' Water swelled its loose stretches but the crystals carried the load, so wet cotton is as strong as dry.' : ''}`
      : pull === 0
        ? `${F.name}: about ${Math.round(F.crystal * 100)}% of it crystalline, its chains ${F.chain >= 0.9 ? 'thousands of glucose units long' : 'a few hundred units long'}.${wet ? ' Water has soaked into the loose stretches and swollen them.' : ''}`
        : 'As the pull grows, the loose stretches straighten and take up the slack, then the load passes to the crystals and the chains that run through them.';
    if (isBroken) broken.add(`${F.name}/${wet ? 'wet' : 'dry'}`);
    if (broken.has('Viscose/dry') && broken.has('Viscose/wet') && broken.has('Cotton/wet')) t.done();
  };

  const pick = choices(FIBRES.map((x) => x.name), (i) => { fib = i; paint(); });
  pick.pick(0);
  const water = choices(['Dry', 'Wet'], (i) => { wet = i === 1; paint(); });
  water.pick(0);
  const s = slider('Pull', { min: 0, max: 45, step: 1, value: 0, show: (v) => `${v} km`, onInput: (v) => { pull = v; paint(); }, color: 'ink' });
  f.controls.append(pick.node, water.node, s.node);
  paint();
  return f.node;
});
