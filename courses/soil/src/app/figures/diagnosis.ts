// Lesson 9, reading your soil: from a symptom, through questions that each
// lean on a test from an earlier lesson, to a likely cause and what to do
// first. The trail of questions is drawn above, one stop per answer.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { START, STEPS, SYMPTOMS, type Ask, type Finding } from '../../core/diagnosis';
import { lesson } from '../../core/lessons';
import { COL, figure } from './kit';
import { LOOK } from './look';

/** Every cause a step can still lead to. */
const causes = (id: string): string[] => {
  const s = STEPS[id];
  return s.kind === 'finding' ? [s.cause] : [...new Set(s.answers.flatMap((a) => causes(a.next)))];
};
const ALL = new Set(START.flatMap(causes)).size;
/** The most stops a symptom can take, the finding included. */
const DEEPEST = Math.max(...START.map(function deep(id: string): number {
  const s = STEPS[id];
  return s.kind === 'finding' ? 1 : 1 + Math.max(...s.answers.map((a) => deep(a.next)));
}));

/** For: following a symptom through field tests to its cause and what to do first. Every answer is a stop on the trail, with the causes it leaves. */

export const detectiveFigure = figure(['solve'], (_ctx, t) => {
  const row = 34;
  const H = 46 + (DEEPEST - 1) * row;
  const f = LOOK.frame(400, H, 4);
  const trail = svg('g');
  f.svg.append(trail);
  const body = el('div.detective');
  f.controls.append(body);
  /** The stops so far, and the words that led to each. */
  const path: string[] = [];
  const clues: string[] = [];

  const drawTrail = (done: boolean) => {
    const shapes: SVGElement[] = [];
    const y = (i: number) => 22 + i * row;
    path.forEach((id, i) => {
      const last = i === path.length - 1;
      const s = STEPS[id];
      const from = i ? STEPS[path[i - 1]] : undefined;
      const n = causes(id).length;
      if (i) shapes.push(svg('path', { d: `M20,${y(i - 1) + 8}V${y(i) - 8}`, stroke: LOOK.color.soft, 'stroke-width': 2 }));
      shapes.push(
        svg('circle', { cx: 20, cy: y(i), r: 7, fill: last ? (done ? COL.good : COL.sand) : '#ffffff', stroke: COL.ink, 'stroke-width': 1.3 }),
        LOOK.ink(36, y(i) + 4, clues[i]),
        LOOK.ink(388, y(i) + 4, n === 1 ? '1 cause' : `${n} causes`, { anchor: 'end', as: 'note', color: last ? COL.ink : LOOK.color.soft }),
      );
      if (from?.kind === 'ask' && from.test) shapes.push(LOOK.soft(36, y(i) + 18, `shown by ${from.test.name.replace(/^(The|A) /, (w) => w.toLowerCase())}`));
      if (last && done && s.kind === 'finding') shapes.push(svg('path', { d: `M16.6,${y(i)}l2.6,2.8l4.6,-5.6`, stroke: '#fff', 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
    });
    if (!path.length) shapes.push(
      LOOK.ink(200, H / 2 - 8, `${START.length} symptoms, ${ALL} possible causes`, { anchor: 'middle', as: 'title' }),
      LOOK.soft(200, H / 2 + 12, 'Each answer you give rules some out.', { anchor: 'middle' }),
    );
    redraw(trail, ...shapes);
  };

  const lessonLink = (id: string) => {
    const l = lesson(id);
    return l ? el('a', { href: `#/lesson/${l.id}` }, `lesson ${l.n}, “${l.title}”`) : '';
  };

  const show = (id: string, clue: string) => {
    path.push(id);
    clues.push(clue);
    const s = STEPS[id];
    if (s.kind === 'finding') return finding(s);
    ask(s);
  };

  const ask = (s: Ask) => {
    drawTrail(false);
    f.readout.textContent = s.question;
    body.replaceChildren(
      s.test ? el('p.fig-hint', {}, `${s.test.name}, from `, lessonLink(s.test.lesson), ', checks this.') : '',
      el('div.chips', {}, s.answers.map((a) => el('button.chip', { type: 'button', onclick: () => show(a.next, a.say) }, a.say))),
    );
  };

  const finding = (s: Finding) => {
    drawTrail(true);
    f.readout.textContent = `Likely cause: ${s.cause[0].toLowerCase()}${s.cause.slice(1)}. ${s.why}`;
    body.replaceChildren(
      el('p.key-title', {}, 'Recommended first steps'),
      el('ol.steps', {}, s.fix.map((x) => el('li', {}, x))),
      el('p.fig-hint', {}, 'Reviewed in ', lessonLink(s.lesson), '.'),
      el('button.btn.btn-small.btn-ghost', { type: 'button', onclick: start }, 'Try another symptom'),
    );
    if (t.goal === 'solve') t.done();
  };

  function start() {
    path.length = clues.length = 0;
    drawTrail(false);
    f.readout.textContent = 'Which symptom matches your bed?';
    body.replaceChildren(el('div.chips', {}, START.map((id) => el('button.chip', { type: 'button', onclick: () => show(id, SYMPTOMS[id]) }, SYMPTOMS[id]))));
  }
  start();
  return f.node;
});
