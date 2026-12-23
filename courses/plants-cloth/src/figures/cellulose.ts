// Lesson 3, cellulose: two figures.
//
// 'scales' (still): a glucose unit, the straight chain, chains packed into a
// microfibril with crystalline and disordered stretches, microfibrils wound
// in a wall, and the cotton fiber.
//
// 'chains': a strand of cellulose chains pulled until it fails. The fiber's
// chains are drawn long (cotton), medium (lyocell) or short (viscose), with
// its crystalline share as straight packed blocks and the rest as loose,
// wavy stretches. Wet, water gets into the loose stretches and swells them.
// The load is given as a breaking length: how long a fiber could hang under
// its own weight before it breaks, in km, about the same number as its
// strength in cN/tex. Typical values: cotton about 30 km dry, a little more
// wet; viscose about 22 dry, 11 wet; lyocell about 38 dry, 32 wet.
// Goal 'wet': viscose broken dry and wet, and cotton broken wet.

import { svg } from 'didactics/dom';
import { hexagon, redraw, type P } from 'didactics/draw';
import { COL, choices, figure, slider } from './kit';
import { LOOK, NIGHT, strand, tug } from './look';

/** Cellulose as it reads on the indigo ground. */
const CHAIN = '#5cc0cc';
const pathOf = (pts: readonly P[]) => `M${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')}`;

// ---- Scales -------------------------------------------------------------------

/** What the reader should work out: a fiber is chains inside strands inside walls, and how far apart those sizes are. Each row is a piece of the one below it, magnified. */
export function scalesStill() {
  const [W, H] = [400, 404];
  const s = LOOK.still(W, H, LOOK.dusk);
  const { cream, pale } = LOOK;
  const [L, R] = [14, 216];
  const rows = [48, 144, 244, 346];
  const says = (i: number, name: string, ...more: string[]) => [cream(236, rows[i] - 14, name, { as: 'title' }), ...more.map((m, k) => pale(236, rows[i] + 4 + k * 15, m))];
  // A wedge from the small piece picked out in a row up to the whole of the row above.
  const zoom = (i: number, x: number, y: number, r: number, top: number) => [
    svg('path', { d: `M${x - r},${y} L${L},${top} H${R} L${x + r},${y} Z`, fill: LOOK.color.cream, opacity: 0.07 }),
    svg('path', { d: `M${x - r},${y} L${L},${top} M${x + r},${y} L${R},${top}`, stroke: LOOK.color.cream, 'stroke-width': 1, opacity: 0.5, 'stroke-dasharray': '3 3' }),
    svg('circle', { cx: x, cy: rows[i], r, fill: 'none', stroke: LOOK.color.cream, 'stroke-width': 1.6 }),
  ];
  // 1. The chain: glucose rings, every other one turned over (its side arm up, then down).
  const chain = Array.from({ length: 6 }, (_, i) => {
    const [x, y] = [L + 18 + i * 33, rows[0]];
    const side = i % 2 ? 1 : -1;
    return svg('g', {},
      svg('path', { d: `M${x - 26},${y} h10`, stroke: LOOK.color.cream, 'stroke-width': 2 }),
      svg('path', { d: `M${x + 6},${y + side * 11} l5,${side * 11}`, stroke: CHAIN, 'stroke-width': 2.2 }), svg('circle', { cx: x + 12, cy: y + side * 24, r: 4, fill: CHAIN }),
      hexagon(x, y, 15, { fill: COL.sugar, stroke: NIGHT, 'stroke-width': 1.6 }, 0),
      svg('path', { d: `M${x - 8},${y - side * 5} l4,${-side * 5} h7`, fill: 'none', stroke: '#ffe3ac', 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
  });
  // 2. A microfibril: straight packed chains, with a loose stretch between two crystals.
  const fibril = Array.from({ length: 6 }, (_, i) => {
    const y = rows[1] - 25 + i * 10;
    const pts: P[] = Array.from({ length: 102 }, (_, k): P => {
      const x = L + k * 2;
      const loose = Math.max(0, Math.min(1, (x - 84) / 10, (146 - x) / 10));
      return [x, y + Math.sin(k * 0.62 + i * 1.7) * 3.6 * loose];
    });
    return strand(pathOf(pts), 3.2, CHAIN);
  });
  // 3. The wall: microfibrils wound round the cell, some 25 degrees off its length.
  const wall = [L, rows[2] - 30, R - L, 60] as const;
  const wound = Array.from({ length: 22 }, (_, k) => strand(`M${L - 120 + k * 16},${rows[2] + 32} l128,-64`, 4.4, CHAIN));
  // 4. The whole fiber: a flat ribbon that twists.
  const edge = (sign: number): P[] => Array.from({ length: 68 }, (_, k): P => [L + k * 3, rows[3] + sign * (4 + 13 * Math.abs(Math.cos(k * 0.19)))]);
  s.svg.append(
    ...zoom(1, 40, rows[1] - 9, 9, 82), ...zoom(2, 118, rows[2] - 9, 9, rows[1] + 34), ...zoom(3, 92, rows[3] - 10, 10, rows[2] + 32),
    ...chain,
    ...[[L - 4, 68], [146, 74]].map(([x, w]) => svg('rect', { x, y: rows[1] - 32, width: w, height: 64, rx: 5, fill: CHAIN, opacity: 0.16 })),
    ...fibril,
    svg('clipPath', { id: 'pc-wall' }, svg('rect', { x: wall[0], y: wall[1], width: wall[2], height: wall[3], rx: 14 })),
    svg('rect', { x: wall[0], y: wall[1], width: wall[2], height: wall[3], rx: 14, fill: '#9c7a30' }),
    svg('g', { 'clip-path': 'url(#pc-wall)' }, ...wound),
    svg('rect', { x: wall[0], y: wall[1], width: wall[2], height: wall[3], rx: 14, fill: 'none', stroke: NIGHT, 'stroke-width': 1.6 }),
    svg('path', { d: `${pathOf(edge(-1))}${pathOf(edge(1).reverse()).replace('M', 'L')}Z`, fill: '#e3c274', stroke: NIGHT, 'stroke-width': 1.4 }),
    ...[0, 1, 2, 3].map((k) => svg('path', { d: `M${L + 14 + k * 50},${rows[3] + 9} q12,-4 20,-17`, fill: 'none', stroke: '#8d6d28', 'stroke-width': 1.6 })),
    // The rings again, over the art.
    ...[[40, 1, 9], [118, 2, 9], [92, 3, 10]].map(([x, i, r]) => svg('circle', { cx: x, cy: rows[i], r, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.8 })),
    ...says(0, 'Cellulose chain', 'glucose units, each', 'turned over'),
    ...says(1, 'Microfibril', 'chains side by side,', 'about 3 nm wide'),
    pale(47, rows[1] + 46, 'crystal', { anchor: 'middle' }), pale(114, rows[1] + 46, 'loose', { anchor: 'middle' }), pale(183, rows[1] + 46, 'crystal', { anchor: 'middle' }),
    ...says(2, 'Cell wall', 'strands wound at', 'an angle'),
    ...says(3, 'Cotton fiber', 'one dried cell,', 'about 15 microns wide'),
  );
  return { node: s.node };
}

// ---- Pulling chains ------------------------------------------------------------------

export const FIBRES = [
  { name: 'Cotton', chain: 1, crystal: 0.65, dry: 30, wet: 33 },
  { name: 'Viscose', chain: 0.22, crystal: 0.35, dry: 22, wet: 11 },
  { name: 'Lyocell', chain: 0.4, crystal: 0.55, dry: 38, wet: 32 },
] as const;

/** A fiber's breaking length in km, about its strength in cN/tex. */
export const breakingKm = (i: number, wet: boolean) => (wet ? FIBRES[i].wet : FIBRES[i].dry);

/** What the reader should work out: water loosens the tangled stretches, so a fiber that is mostly tangle and short chains loses half its strength, and cotton does not. Each break is kept on the scale below, to compare. */
export const chainsFigure = figure(['wet'], (_ctx, t) => {
  const W = 400;
  const H = 262;
  const f = LOOK.frame(W, H, 5, LOOK.dusk);
  const { cream, pale, lit } = LOOK;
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
    const x0 = 32;
    const x1 = 356;
    const span = x1 - x0;
    // Crystalline blocks and loose stretches alternate along the strand.
    const blocks = 4;
    const unit = span / blocks;
    const cw = unit * F.crystal;
    const swell = wet ? 1.35 : 1;
    const rows = 7;
    const gap = isBroken ? 13 : 0;
    // Where it fails: the middle loose stretch.
    const failAt = x0 + 2 * unit - (unit - cw) / 2;
    for (let b = 0; b < blocks; b++) {
      const bx = x0 + b * unit;
      const shift = isBroken && bx > failAt ? gap : 0;
      parts.push(svg('rect', { x: bx + shift, y: 34, width: cw, height: rows * 14 + 2, rx: 5, fill: CHAIN, opacity: 0.17 }));
    }
    for (let r = 0; r < rows; r++) {
      const y0 = 42 + r * 14;
      // Chain ends: short chains end often, staggered from row to row.
      const len = F.chain * span;
      const offset = ((r * 0.37) % 1) * len;
      for (let start = x0 - offset; start < x1; start += len) {
        const a = Math.max(x0, start + 2);
        const z = Math.min(x1, start + len - 2);
        if (z <= a) continue;
        const pts: [number, number][] = [];
        for (let x = a; x <= z; x += 2.5) {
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
          if (left.length > 1) parts.push(strand(pathOf(left), 2.8, CHAIN));
          if (right.length > 1) parts.push(strand(pathOf(right), 2.8, CHAIN));
        } else if (pts.length > 1) parts.push(strand(pathOf(pts), 2.8, CHAIN));
        if (F.chain < 0.9) parts.push(svg('circle', { cx: pts[pts.length - 1][0], cy: pts[pts.length - 1][1], r: 3.2, fill: LOOK.color.cream, stroke: NIGHT, 'stroke-width': 1 }));
      }
    }
    // Water in the loose stretches.
    if (wet) {
      for (let b = 0; b < blocks; b++) {
        const bx = x0 + b * unit + cw;
        for (let k = 0; k < 10; k++) {
          const x = bx + 4 + ((k * 37) % Math.max(6, unit - cw - 8));
          const y = 38 + ((k * 23) % (rows * 14));
          parts.push(svg('circle', { cx: isBroken && x > failAt ? x + gap : x, cy: y, r: 3.4, fill: '#8fcbee', stroke: NIGHT, 'stroke-width': 0.9 }));
        }
      }
    }
    if (isBroken) broken.add(`${F.name}/${wet ? 'wet' : 'dry'}`);
    // The scale: the pull so far, and every break made, dry above wet for each fiber.
    const X = (km: number) => 76 + (km / 45) * 300;
    parts.push(
      tug(x0 - 6, 84, -1, COL.you, 10), tug(x1 + 6 + gap, 84, 1, COL.you, 10),
      cream(12, 22, `${F.name}, ${wet ? 'wet' : 'dry'}`, { as: 'title' }),
      cream(388, 22, isBroken ? `Broken at ${strength} km` : `Holding ${pull} km of its own weight`, { anchor: 'end', color: isBroken ? lit(COL.bad) : lit(COL.good) }),
      pale(12, 152, 'shaded: crystal'), pale(388, 152, F.chain < 0.9 ? 'dot: the end of a chain' : 'chains longer than this strand', { anchor: 'end' }),
      svg('rect', { x: X(0), y: 162, width: 300, height: 66, fill: '#000000', opacity: 0.18 }),
      ...[0, 10, 20, 30, 40].flatMap((v) => [svg('path', { d: `M${X(v)},162 v70`, stroke: LOOK.color.cream, 'stroke-width': 0.8, opacity: 0.2 }), pale(X(v), 245, String(v), { anchor: 'middle' })]),
      ...FIBRES.flatMap((b, i) => {
        const y = 165 + i * 21;
        return [(i === fib ? cream : pale)(70, y + 13, b.name.toLowerCase(), { anchor: 'end' }), ...(['dry', 'wet'] as const).filter((k) => broken.has(`${b.name}/${k}`)).map((k) => svg('rect', { x: X(0), y: k === 'dry' ? y : y + 9.5, width: X(b[k]) - X(0), height: 8, fill: k === 'dry' ? COL.fibre : '#5a9fd0', stroke: NIGHT, 'stroke-width': 0.8 }))];
      }),
      svg('path', { d: `M${X(pull)},230 V158`, stroke: COL.you, 'stroke-width': 2.4 }), svg('path', { d: `M${X(pull)},162 l-5.5,-8 h11z`, fill: COL.you }),
      svg('rect', { x: 12, y: 249, width: 11, height: 8, fill: COL.fibre }), pale(27, 258, 'dry'), svg('rect', { x: 54, y: 249, width: 11, height: 8, fill: '#5a9fd0' }), pale(69, 258, 'wet, where it broke'),
      pale(388, 258, 'km of its own weight', { anchor: 'end' }),
    );
    redraw(g, ...parts);
    f.readout.textContent = isBroken
      ? F.chain < 0.9
        ? `The strand has failed in a loose stretch. ${F.name}'s chains are short, so many of them end there, and they slid past each other${wet ? ', with water pushing them apart and breaking the hydrogen bonds between them' : ''}.`
        : `The strand has failed. Cotton's chains are long and most of the fiber is crystal, so the chains had to break, not slip.${wet ? ' Water swelled its loose stretches but the crystals carried the load, so wet cotton is as strong as dry.' : ''}`
      : pull === 0
        ? `${F.name}: about ${Math.round(F.crystal * 100)}% of it crystalline, its chains ${F.chain >= 0.9 ? 'thousands of glucose units long' : 'a few hundred units long'}.${wet ? ' Water has soaked into the loose stretches and swollen them.' : ''}`
        : 'As the pull grows, the loose stretches straighten and take up the slack, then the load passes to the crystals and the chains that run through them.';
    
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
