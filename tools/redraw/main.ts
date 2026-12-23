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
    el('nav.jump', { 'aria-label': 'Diagrams' }, ...(list.looks ? Object.entries(list.courses).map(([c, name]) => el('a', { href: `#c-${c}` }, name)) : list.items.map((it) => el('a', { href: `#${it.key}` }, it.title)))));
}

const RULES: Record<string, string> = { light: 'Light ground', dark: 'Dark ground', material: 'Material', lines: 'Lines', colors: 'Colors', avoid: 'Avoid' };

// Notes left on the page stay in this browser until they are copied out.
const KEY = `redraw-notes:${list.title}`;
let notes: Record<string, string> = {};
try { notes = JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { /* no storage: notes last while the page is open */ }
const note = (it: { key: string; title: string }) => {
  const box = el('textarea', { id: `note-${it.key}`, rows: 2, placeholder: 'What works, what to change' }) as HTMLTextAreaElement;
  box.value = notes[it.key] ?? '';
  box.addEventListener('input', () => {
    notes[it.key] = box.value;
    try { localStorage.setItem(KEY, JSON.stringify(notes)); } catch { /* as above */ }
  });
  return el('label.note', {}, `Notes on “${it.title}”`, box);
};

let course = '';
for (const it of list.items) {
  if (only && it.key !== only) continue;
  if (it.course !== course && !only) {
    course = it.course;
    const l = list.looks?.[course];
    app.append(el(`section.course.c-${course}`, { id: `c-${course}` }, el('h2', {}, list.courses[course]),
      l?.intro ? el('p.look', {}, l.intro) : '',
      l?.style ? el('details.look', {}, el('summary', {}, 'The style rules'), el('dl', {}, ...Object.entries(l.style).flatMap(([k, v]) => [el('dt', {}, RULES[k] ?? k), el('dd', {}, v)]))) : ''));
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
        const f = standaloneFigure(make, { caption: (b.caption ?? '').replaceAll('*', ''), save: emptyProgress('imperial'), goal: b.goal, options: b.options as never });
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
  const changes = [
    it.was ? el('p.why', {}, el('b', {}, 'Was: '), it.was) : '',
    it.now ? el('p.why', {}, el('b', {}, 'Now: '), it.now) : '',
  ];
  app.append(el(`section.band.c-${it.course}`, { id: it.key, 'data-key': it.key }, el('h3', {}, it.title),
    el('p.from', {}, it.marquee ? el('span.kind.marquee', {}, 'Marquee') : '', ` In “${sides[it.course][1].lessons[it.lesson].title}”`),
    it.purpose ? el('p.why', {}, el('b', {}, 'For: '), it.purpose) : '',
    ...(list.feedback ? [] : changes),
    it.same ? '' : el('div.versions', { role: 'group', 'aria-label': 'Version of the diagram' }, ...tabs), place,
    ...(list.feedback ? [el('details.look', {}, el('summary', {}, 'What changed and why'), ...changes), note(it)] : [])));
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

if (list.feedback && !only) {
  const said = el('p', { role: 'status' });
  const all = el('textarea', { rows: 6, readonly: true, hidden: true, 'aria-label': 'All your notes' }) as HTMLTextAreaElement;
  const copy = el('button', { type: 'button', onclick: async () => {
    const text = list.items.filter((it) => notes[it.key]?.trim()).map((it) => `${list.courses[it.course]}, ${it.marquee ? 'marquee' : 'everyday'}, ${it.title}: ${notes[it.key].trim()}`).join('\n');
    if (!text) { said.textContent = 'No notes yet.'; return; }
    try { await navigator.clipboard.writeText(text); said.textContent = 'Copied. Paste it into our thread.'; }
    catch { all.hidden = false; all.value = text; all.select(); said.textContent = 'Copy the notes from the box, then paste them into our thread.'; }
  } }, 'Copy all my notes');
  app.append(el('footer.end', {}, el('h2', {}, 'Your notes'), copy, said, all));
}
