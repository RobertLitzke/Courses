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
import { label, redraw } from 'didactics/draw';
import { species } from 'specimens/species';
import { expected, streakName } from 'specimens/tests';
import { drawStone } from 'specimens/look';
import { COL, choices, figure, frame, guessFirst } from './kit';

export const STREAK_MINERALS = ['hematite', 'pyrite', 'gold', 'magnetite', 'limonite', 'malachite', 'quartz', 'ruby'] as const;

const W = 400;
const H = 180;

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
      drawStone(sp.look, { cx: 80, cy: 100, size: 110, seed: 3 + at }),
      label(80, 172, sp.name, { anchor: 'middle', bold: true }),
      svg('rect', { x: 170, y: 50, width: 210, height: 100, rx: 6, fill: '#f7f5ef', stroke: COL.soft, 'stroke-width': 1 }),
      label(275, 40, 'unglazed porcelain', { anchor: 'middle', size: 'small', soft: true }),
    ];
    if (open && rubbed.has(sp.id)) {
      if (sp.streak) parts.push(svg('path', { d: 'M190,110 q40,-18 80,-4 t90,-6', fill: 'none', stroke: sp.streak, 'stroke-width': 12, 'stroke-linecap': 'round', opacity: 0.85 }));
      else parts.push(svg('path', { d: 'M190,108 q40,-14 80,-2 t90,-4', fill: 'none', stroke: COL.soft, 'stroke-width': 1, opacity: 0.8 }));
    }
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
