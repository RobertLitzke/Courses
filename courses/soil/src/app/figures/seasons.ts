// Lesson 8, building soil through the year: a wheel of the four seasons, each
// with something covering the bed (or nothing), and what five years of that
// does to its organic matter.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { COVER_IDS, COVERS, cover, project, SEASONS, type Cover, type Plan } from '../../core/seasons';
import { DISTURBANCE, type Disturbance } from '../../core/structure';
import { COL, figure } from './kit';
import { grit, LOOK } from './look';
import { f1, leafPath } from './pieces';

const FILL: Record<Cover, string> = {
  bare: '#a98a62',
  crop: COL.leaf,
  cover: '#3f7a3a',
  mulch: '#dcbd6c',
  compost: COL.organic,
};

/** What each cover is called on the wheel, where there is room for one word or two. */
const SAY: Record<Cover, string> = { bare: 'bare', crop: 'a crop', cover: 'cover crop', mulch: 'mulch', compost: 'compost' };

/** Marks that tell the covers apart without their color: leaves for what grows, straws for mulch. */
function texture(c: Cover, cx: number, cy: number, r0: number, r1: number, a0: number): SVGElement[] {
  let leaves = '';
  let straws = '';
  for (let k = 0; k < 9; k++) {
    const a = a0 + ((k + 0.5) / 9) * (Math.PI / 2);
    const [x, y] = [cx + Math.cos(a) * r0, cy + Math.sin(a) * r0];
    const out = (a * 180) / Math.PI;
    if (c === 'cover' || (c === 'crop' && k % 3 === 1)) for (const side of c === 'cover' ? [-26, 26] : [-48, 0, 48]) leaves += leafPath(x, y, (r1 - r0) * (c === 'cover' ? 0.9 : 1.05), c === 'cover' ? 2.6 : 4, out + side);
    if (c === 'mulch') straws += `M${f1(x)},${f1(y)}l${f1(Math.cos(a + 1.1) * 9)},${f1(Math.sin(a + 1.1) * 9)}M${f1(x + Math.cos(a) * 5)},${f1(y + Math.sin(a) * 5)}l${f1(Math.cos(a - 1) * 9)},${f1(Math.sin(a - 1) * 9)}`;
  }
  return [svg('path', { d: leaves, fill: c === 'cover' ? '#3f7a3a' : COL.leaf }), svg('path', { d: straws, stroke: '#b58f3a', 'stroke-width': 1.6, 'stroke-linecap': 'round' })];
}

/** For: working out which covers and which digging build organic matter, and how slowly it moves. The year as a wheel to tap, and five years of what it does. */
export const yearFigure = figure(['build'], (_ctx, t) => {
  const f = LOOK.frame(400, 246, 3);
  const wheel = svg('g');
  const chart = svg('g');
  const a = axes(LOOK, { x: 246, y: 40, w: 142, h: 146,
    across: { from: 0, to: 5, marks: [[0, 'now'], 1, 2, 3, 4, 5], name: 'years' },
    up: { from: 1, to: 5.5, marks: ([1, 2, 3, 4, 5] as const).map((v) => [v, `${v}%`] as const), name: 'organic matter' } });
  const [cx, cy, R, rim] = [106, 124, 82, 100];
  // The bed's soil under every season, showing where nothing covers it.
  f.svg.append(...a.ground, svg('defs', {}, svg('clipPath', { id: 'year-ring' }, svg('path', { d: `M${cx - R},${cy}a${R},${R} 0 1 0 ${2 * R},0a${R},${R} 0 1 0 ${-2 * R},0` }))), wheel, chart);
  const speckle = svg('g', { 'clip-path': 'url(#year-ring)', opacity: 0.8, style: 'pointer-events: none' }, grit(cx - R, cy - R, 2 * R, 2 * R, { sand: 40, silt: 40, clay: 20 }, 6));
  const plan: Plan = { autumn: 'bare', winter: 'bare', spring: 'bare', summer: 'crop' };
  let dig: Disturbance = 'dig';

  const paint = () => {
    // Four quarters, autumn at the top right, going round with the year.
    const wedges: SVGElement[] = [];
    const words: SVGElement[] = [];
    SEASONS.forEach((s, i) => {
      const a0 = -Math.PI / 2 + (i * Math.PI) / 2;
      const p = (w: number, r: number) => `${f1(cx + Math.cos(w) * r)},${f1(cy + Math.sin(w) * r)}`;
      const c = plan[s];
      const g = svg('g', { role: 'button', tabindex: 0, 'aria-label': `${s}: ${COVERS[c].name}. Tap to change.`, style: 'cursor: pointer' },
        svg('path', { d: `M${cx},${cy}L${p(a0, rim)}A${rim},${rim} 0 0 1 ${p(a0 + Math.PI / 2, rim)}Z`, fill: '#fff', opacity: 0.02 }),
        svg('path', { d: `M${cx},${cy}L${p(a0, R)}A${R},${R} 0 0 1 ${p(a0 + Math.PI / 2, R)}Z`, fill: FILL[c] }),
        ...texture(c, cx, cy, R - 1, rim, a0),
      );
      const next = () => {
        plan[s] = COVER_IDS[(COVER_IDS.indexOf(plan[s]) + 1) % COVER_IDS.length];
        paint();
      };
      g.addEventListener('click', next);
      g.addEventListener('keydown', (e) => (e as KeyboardEvent).key === 'Enter' && next());
      wedges.push(g);
      const am = a0 + Math.PI / 4;
      const [lx, ly] = [cx + Math.cos(am) * R * 0.61, cy + Math.sin(am) * R * 0.52];
      const dark = c === 'mulch' || c === 'bare';
      words.push(svg('g', { style: 'pointer-events: none' },
        ...(c === 'bare' ? [svg('rect', { x: lx - 29, y: ly - 15, width: 58, height: 34, rx: 6, fill: FILL.bare })] : []),
        LOOK.ink(lx, ly - 1, s, { anchor: 'middle', color: dark ? COL.ink : '#ffffff' }), LOOK.ink(lx, ly + 14, SAY[c], { anchor: 'middle', as: 'note', color: dark ? COL.ink : '#ffffff' })));
    });
    // Grains show only where a quarter is bare.
    const bare = SEASONS.map((s, i) => (plan[s] === 'bare' ? i : -1)).filter((i) => i >= 0);
    const mask = bare.map((i) => { const a0 = -Math.PI / 2 + (i * Math.PI) / 2; const q = (w: number) => `${f1(cx + Math.cos(w) * R)},${f1(cy + Math.sin(w) * R)}`; return `M${cx},${cy}L${q(a0)}A${R},${R} 0 0 1 ${q(a0 + Math.PI / 2)}Z`; }).join('');
    f.svg.querySelector('#year-ring path')!.setAttribute('d', mask || 'M0,0');
    redraw(wheel, ...wedges, speckle, svg('path', { d: `M${cx - R},${cy}H${cx + R}M${cx},${cy - R}V${cy + R}`, stroke: '#f4f6e8', 'stroke-width': 3, style: 'pointer-events: none' }), ...words);
    const om = project(plan, dig);
    const up = om[5] >= om[0];
    const color = up ? COL.organic : LOOK.deep(COL.clay);
    redraw(chart,
      a.curve([[0, om[0]], [5, om[0]]], LOOK.color.soft, 1.3, '4 3'),
      a.curve(om.map((v, i) => [i, v] as const), color),
      ...om.map((v, i) => a.dot(i, v, color, i === 5 ? 5 : 3.4)),
      LOOK.ink(a.X(5), a.Y(om[5]) + (up || om[5] < 1.7 ? -11 : 21), `${om[5].toFixed(1)}%`, { as: 'title', anchor: 'end', color }),
    );
    const c = cover(plan);
    const delta = om[5] - om[0];
    f.readout.textContent = `Living roots in ${c.roots} of the 4 seasons, surface covered in ${c.covered}. Over five years, organic matter ${Math.abs(delta) < 0.05 ? 'holds steady' : delta > 0 ? `rises from ${om[0].toFixed(1)}% to ${om[5].toFixed(1)}%` : `falls from ${om[0].toFixed(1)}% to ${om[5].toFixed(1)}%`}.`;
    if (t.goal === 'build' && delta >= 0.5) t.done();
  };
  const digs = Object.keys(DISTURBANCE) as Disturbance[];
  const chips = digs.map((d) => el('button.chip', { type: 'button', className: d === dig ? 'chip on' : 'chip', onclick: () => {
    dig = d;
    chips.forEach((c, i) => c.classList.toggle('on', digs[i] === d));
    paint();
  } }, DISTURBANCE[d].name));
  f.controls.append(el('p.fig-hint', {}, 'Tap any season on the wheel to change how the bed is covered.'), el('div.chips', {}, chips));
  paint();
  return f.node;
});
