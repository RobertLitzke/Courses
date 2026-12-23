// Lesson 4: the streak test. A mineral is rubbed on unglazed porcelain and
// the colour of its powder compared with the colour of the lump. Grinding to
// powder removes the surface reflections and the thick-crystal darkening that
// make a lump look black or brassy, so the powder shows the light the mineral
// really absorbs: black shiny hematite leaves red-brown, brassy pyrite leaves
// greenish black. A mineral harder than the porcelain (about 7) leaves no
// streak and scratches the plate instead. Colours and streaks come from the
// specimens package.
// Goal 'rub': after the guess, rub three minerals, one of which leaves none.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { species } from 'specimens/species';
import { expected, streakName } from 'specimens/tests';
import { drawStone } from 'specimens/look';
import { COL, choices, figure, guessFirst } from './kit';
import { frame, ink, soft } from './art';

export const STREAK_MINERALS = ['hematite', 'pyrite', 'gold', 'magnetite', 'limonite', 'malachite', 'quartz', 'ruby'] as const;

const W = 400;
const H = 250;

export const streakFigure = figure(['rub'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let at = 0;
  let open = false;
  const rubbed = new Set<string>();

  const paint = () => {
    const sp = species(STREAK_MINERALS[at]);
    const r = expected(sp, 'streak');
    const parts: SVGElement[] = [
      svg('ellipse', { cx: 82, cy: 146, rx: 58, ry: 9, fill: COL.ink, opacity: 0.18 }),
      drawStone(sp.look, { cx: 82, cy: 92, size: 116, seed: 3 + at }),
      ink(82, 24, sp.name, { as: 'title', anchor: 'middle' }),
      svg('rect', { x: 172, y: 44, width: 212, height: 106, rx: 7, fill: '#cfc4ae' }),
      svg('rect', { x: 170, y: 38, width: 212, height: 106, rx: 7, fill: '#faf8f1' }),
      soft(276, 24, 'unglazed porcelain', { anchor: 'middle' }),
    ];
    const smear = (x: number, y: number, k: number, color: string | null) => color
      ? svg('g', { fill: 'none', 'stroke-linecap': 'round' },
        svg('path', { d: `M${x},${y} q${40 * k},${-18 * k} ${80 * k},${-4 * k} t${90 * k},${-6 * k}`, stroke: color, 'stroke-width': 15 * k, opacity: 0.55 }),
        svg('path', { d: `M${x + 3 * k},${y - 2 * k} q${40 * k},${-17 * k} ${76 * k},${-4 * k} t${84 * k},${-5 * k}`, stroke: color, 'stroke-width': 8 * k, opacity: 0.8 }))
      : svg('path', { d: `M${x},${y} q${40 * k},${-14 * k} ${80 * k},${-2 * k} t${90 * k},${-4 * k}`, fill: 'none', stroke: COL.soft, 'stroke-width': 1.2 });
    const done = open && rubbed.has(sp.id);
    if (done) parts.push(smear(190, 100, 1, sp.streak));
    parts.push(ink(276, 134, done ? (sp.streak ? streakName(sp.streak) : 'no powder: a scratch') : 'not rubbed yet', { anchor: 'middle', color: done ? COL.ink : COL.soft }));
    // Every mineral rubbed so far, the lump over its powder, to compare.
    parts.push(ink(14, 176, 'lump', { as: 'name' }), ink(14, 222, 'powder', { as: 'name' }));
    [...rubbed].forEach((id, i) => {
      const q = species(id);
      const x = 88 + i * 41;
      parts.push(drawStone(q.look, { cx: x, cy: 172, size: 34, seed: 3 + STREAK_MINERALS.indexOf(id as (typeof STREAK_MINERALS)[number]) }), svg('rect', { x: x - 17, y: 205, width: 34, height: 24, rx: 4, fill: '#faf8f1' }), smear(x - 12, 219, 0.14, q.streak));
      if (id === sp.id) parts.push(svg('rect', { x: x - 20, y: 150, width: 40, height: 84, rx: 6, fill: 'none', stroke: COL.you, 'stroke-width': 2 }));
    });
    if (!rubbed.size) parts.push(soft(88, 200, 'each one you rub is kept here'));
    redraw(g, ...parts);
    if (!open) return;
    f.readout.textContent = rubbed.has(sp.id)
      ? sp.streak
        ? `A ${streakName(sp.streak)} streak. ${sp.about}`
        : `${r.text} ${sp.about}`
      : `Rub the ${sp.name} on the plate.`;
    if (rubbed.size >= 3 && [...rubbed].some((id) => !species(id).streak)) t.done();
  };

  const pick = choices(STREAK_MINERALS.map((id) => species(id).name.replace(/ \(.*\)/, '')), (i) => { at = i; paint(); });
  const rub = choices(['Rub it on the plate'], () => { rubbed.add(STREAK_MINERALS[at]); paint(); });
  f.controls.append(pick.node, rub.node);
  pick.pick(0);
  guessFirst(t, f, {
    ask: 'This shiny black mineral is hematite. What colour is its powder on the plate?',
    options: ['Black', 'Red-brown', 'Silvery grey'],
    answer: 1,
    why: ['Black is the lump, not the powder.', 'Hematite\'s powder is always red-brown, whatever the lump looks like.', 'Silvery grey is the shine of the surface, which powder loses.'],
    sliders: [],
    hidden: [pick.node, rub.node],
    after: () => { open = true; rubbed.add('hematite'); paint(); },
  });
  return f.node;
});
