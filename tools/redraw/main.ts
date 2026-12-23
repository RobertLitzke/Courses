// The before and after page: every figure in a list, as it was and as it is.

import 'didactics/styles/kit.css';
import 'virtual:tokens.css';
import './page.css';
import { el } from 'didactics/dom';
import { standaloneFigure, type FigureFactory } from 'didactics/figure';
import { emptyProgress } from 'didactics/progress';
import { list, sides, type Block } from 'virtual:redraw';

const only = new URLSearchParams(location.search).get('only');
const app = document.getElementById('app')!;
document.title = list.title;
if (!only) {
  app.append(el('header.top', {}, el('h1', {}, list.title), el('p', {}, list.intro ?? '')),
    el('nav.jump', { 'aria-label': 'Diagrams' }, ...list.items.map((it) => el('a', { href: `#${it.key}` }, it.title))));
}

let course = '';
for (const it of list.items) {
  if (only && it.key !== only) continue;
  if (it.course !== course && !only) {
    course = it.course;
    app.append(el(`section.course.c-${course}`, {}, el('h2', {}, list.courses[course])));
  }
  const place = el('div.place');
  const built: (HTMLElement | undefined)[] = [];
  const blocks = sides[it.course].map((s) => {
    const l = s.lessons[it.lesson];
    const all = l.parts.flatMap((p) => p.blocks);
    return all.filter((b: Block) => b.id === it.id)[it.nth ?? 0] ?? all.filter((b: Block) => b.id === it.was_id)[0];
  });
  const show = (i: number) => {
    if (!built[i]) {
      const b = blocks[i];
      try {
        const make = sides[it.course][i].FIGURES[b.id!] as FigureFactory;
        const f = standaloneFigure(make, { caption: b.caption ?? '', save: emptyProgress('imperial'), goal: b.goal, options: b.options as never });
        if (b.task) f.node.prepend(el('p.fig-task', {}, el('span.tick', { 'aria-hidden': 'true' }), b.task));
        built[i] = f.node;
      } catch (e) {
        console.error(it.key, e);
        built[i] = el('p', {}, String(e));
      }
    }
    place.replaceChildren(built[i]!);
    tabs.forEach((x, k) => x.setAttribute('aria-pressed', String(k === i)));
  };
  const tabs = ['Before', 'After'].map((name, i) => el('button', { type: 'button', onclick: () => show(i) }, name) as HTMLButtonElement);
  app.append(el(`section.band.c-${it.course}`, { id: it.key, 'data-key': it.key }, el('h3', {}, it.title),
    el('p.from', {}, it.marquee ? el('span.kind.marquee', {}, 'Marquee') : '', ` In “${sides[it.course][1].lessons[it.lesson].title}”`),
    it.purpose ? el('p.why', {}, el('b', {}, 'For: '), it.purpose) : '',
    it.was ? el('p.why', {}, el('b', {}, 'Was: '), it.was) : '',
    it.now ? el('p.why', {}, el('b', {}, 'Now: '), it.now) : '',
    el('div.versions', { role: 'group', 'aria-label': 'Version of the diagram' }, ...tabs), place));
  // The picture tool asks for a figure built afresh.
  place.addEventListener('fresh', (e) => { const i = (e as CustomEvent<number>).detail; built[i] = undefined; show(i); });
  // A long page builds each figure as it comes near.
  if (only || typeof IntersectionObserver === 'undefined') show(1);
  else {
    place.style.minHeight = '500px';
    const near = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      near.disconnect();
      show(1);
      place.style.minHeight = '';
    }, { rootMargin: '900px' });
    near.observe(place);
  }
}
