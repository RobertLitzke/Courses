// The catalog's front page, and the installed app's home: the courses as
// books on three shelves, each cover in its own course's colours.
//
// A reader new to this device gets a welcome, a first lesson picked at random
// and a word on installing. A returning reader gets their desk instead: the
// lesson they were last in (from the `seen` time Didactics keeps in each
// lesson's resume), another course under way, and the review cards waiting.
// Each bridge hangs under both its courses' books, and on a phone sits on the
// shelf as a card of its own in its two courses' colours; the map and the full
// listing are at #map (page.ts). Shelves of one course each are put together,
// so no row holds a single book.
//
// Beside the shelves on a wide screen, below the desk on a phone: the reader's
// progress (lessons finished, days in a row, a calendar of the last weeks, and
// each course begun with its lessons as a row of ticks), then every course
// and bridge as icons, each course's icon in a ring that fills as its lessons
// are done.
//
// Each book has a ribbon to keep it among the reader's favourites, and above the
// shelves a filter shows all the books, only the favourites, or only those
// under way (begun and not finished). Both are kept in this browser's storage,
// beside the install hint.

import { el, svg } from 'didactics/dom';
import { effortLine } from 'didactics/effort';
import { finishDays, localDay, streak } from 'didactics/streak';
import type { Bridge, CatalogEntry, CatalogMap, LessonInfo } from '../registry';
import { installSlip } from './install';
import { splitIcon } from './split';
import { BETA_NOTE, dueEverywhere, progress } from './page';

type Read = (key: string) => string | null;

interface Save {
  lessons?: Record<string, { done?: boolean; finishedAt?: string }>;
  resume?: Record<string, { part?: number; seen?: number }>;
}

function readSave(c: CatalogEntry, read: Read): Save | null {
  try {
    const s = JSON.parse(read(c.save) ?? 'null') as unknown;
    return typeof s === 'object' && s !== null ? (s as Save) : null;
  } catch {
    return null;
  }
}

/** Somewhere to pick up: a lesson in a course, with the part to open and when the reader was last there. */
export interface Place {
  course: CatalogEntry;
  lesson: LessonInfo;
  /** The part open, from 0, when the lesson is under way; null when it is the next one to start. */
  part: number | null;
  /** When the reader was last in the course, ms; 0 when the save does not say. */
  seen: number;
  /** When the reader was last in this lesson, ms, if the save says. */
  lessonSeen?: number;
}

/** Where each course the reader has begun stands, the most recent first: its lesson under way, or else the next one to start. */
export function places(courses: readonly CatalogEntry[], read: Read): Place[] {
  const out: Place[] = [];
  for (const course of courses) {
    const save = readSave(course, read);
    if (!save) continue;
    const done = (id: string) => save.lessons?.[id]?.done === true;
    const going = course.lessonList
      .filter((l) => save.resume?.[l.id] && !done(l.id))
      .map((l) => ({ l, r: save.resume![l.id] }))
      .sort((a, b) => (b.r.seen ?? 0) - (a.r.seen ?? 0) || a.l.n - b.l.n)[0];
    const finished = Object.values(save.lessons ?? {}).flatMap((l) => (l?.done && l.finishedAt ? [Date.parse(l.finishedAt) || 0] : []));
    const seen = Math.max(0, going?.r.seen ?? 0, ...finished);
    if (going) {
      out.push({ course, lesson: going.l, part: Math.max(0, Math.min(going.l.parts - 1, going.r.part ?? 0)), seen, lessonSeen: going.r.seen });
      continue;
    }
    if (!course.lessonList.some((l) => done(l.id))) continue;
    // The next lesson: the lowest-numbered one not done, on the trunk if any is left.
    const next = course.lessonList.find((l) => !done(l.id) && l.n < 100) ?? course.lessonList.find((l) => !done(l.id));
    if (next) out.push({ course, lesson: next, part: null, seen });
  }
  return out.sort((a, b) => b.seen - a.seen || (a.part === null ? 1 : 0) - (b.part === null ? 1 : 0));
}

/** Whether the reader has begun anything on this device. */
export function begun(courses: readonly CatalogEntry[], read: Read): boolean {
  return courses.some((c) => {
    const { done, going } = progress(c, read);
    return done > 0 || going;
  });
}

const lessonHref = (c: CatalogEntry, l: LessonInfo) => `./${c.folder}/#/lesson/${l.id}`;
const lessonsLine = (n: number) => `${n} ${n === 1 ? 'lesson' : 'lessons'}`;
const lessonNo = (l: LessonInfo) => (l.n > 0 && l.n < 100 ? `lesson ${l.n}` : 'a branch lesson');
const icon = (c: CatalogEntry) => el('img.ico', { src: c.icon, alt: '' });
/** "~14 min · 3 labs" for a lesson to start, "~6 min left" from the part a reader is on. */
const effortTag = (p: Place) =>
  p.lesson.effort ? el('span.effort', { title: 'Estimated time to read and work the figures, and how many live figures (labs) it has' }, effortLine(p.lesson.effort, p.part ?? undefined)) : null;

/** The parts of a lesson as a row of ticks: those before done, the open one marked. */
function partTicks(of: number, at: number): HTMLElement {
  return el('span.ticks', { 'aria-hidden': 'true' }, Array.from({ length: of }, (_, i) => el(`i${i < at ? '.d' : i === at ? '.n' : ''}`)));
}

/** A course's name for under its icon: the title before any colon, or its first word when that is still long. */
export function shortTitle(title: string): string {
  const t = title.split(':')[0].trim();
  return t.length <= 12 ? t : t.split(/\s+/)[0];
}

/** The ring round an icon: a rounded square concentric with the icon's own corners (catalog.css `.ring .ico`), from the top middle clockwise. */
const RING = 'M28 2 H39 A15 15 0 0 1 54 17 V39 A15 15 0 0 1 39 54 H17 A15 15 0 0 1 2 39 V17 A15 15 0 0 1 17 2 Z';

/** A course's icon in a ring that fills as its lessons are done; no ring before it is begun. */
function ringIcon(c: CatalogEntry, done: number, begun: boolean): HTMLElement {
  const f = c.lessonCount ? Math.min(1, done / c.lessonCount) : 0;
  const marks: SVGElement[] = begun ? [svg('path', { class: 'ring-track', d: RING })] : [];
  if (f > 0) marks.push(svg('path', { class: 'ring-done', d: RING, pathLength: 100, 'stroke-dasharray': `${(100 * f).toFixed(1)} 100` }));
  return el('span.ring', {}, svg('svg', { viewBox: '0 0 56 56', 'aria-hidden': 'true' }, ...marks), icon(c));
}

/** A course's trunk lessons as a row of ticks: those done filled, the one open ringed. */
function lessonTicks(c: CatalogEntry, save: Save | null, open?: string): HTMLElement {
  const done = (id: string) => save?.lessons?.[id]?.done === true;
  return el('span.trail', { 'aria-hidden': 'true' }, c.lessonList.filter((l) => l.n < 100).map((l) => el(`i${done(l.id) ? '.d' : l.id === open ? '.n' : ''}`)));
}

/** Lessons finished on each day, from every course's save. */
function finishesByDay(courses: readonly CatalogEntry[], read: Read): Map<string, number> {
  const out = new Map<string, number>();
  for (const c of courses) for (const d of finishDays(readSave(c, read)?.lessons)) out.set(d.slice(0, 10), (out.get(d.slice(0, 10)) ?? 0) + 1);
  return out;
}

const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

/** The last `weeks` weeks as a grid, a column a week from Monday, each day shaded by the lessons finished on it. */
export function finishCalendar(byDay: ReadonlyMap<string, number>, today: string, weeks = 8): HTMLElement {
  const monday = addDays(today, -((new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7) - (weeks - 1) * 7);
  let days = 0;
  const cols = Array.from({ length: weeks }, (_, w) =>
    el('span', {}, Array.from({ length: 7 }, (_, d) => {
      const day = addDays(monday, w * 7 + d);
      if (day > today) return el('i.later');
      const n = byDay.get(day) ?? 0;
      if (n) days++;
      return el(`i${n ? `.n${Math.min(3, n)}` : ''}`, { title: n ? `${day}: ${lessonsLine(n)}` : day });
    })),
  );
  return el('span.calendar', { role: 'img', 'aria-label': `Lessons finished on ${days} of the last ${weeks * 7} days` }, cols);
}

function ago(ms: number, now: number): string {
  if (!ms) return '';
  const days = Math.floor((now - ms) / 864e5);
  if (days < 1) return ' · today';
  if (days < 2) return ' · yesterday';
  if (days < 14) return ` · ${days} days ago`;
  return '';
}

function continueCard(p: Place, now: number): HTMLElement {
  const c = p.course;
  return el(
    'article.desk-card.desk-main',
    {},
    icon(c),
    el(
      'div.desk-text',
      {},
      el('p.caps', {}, `${p.part === null ? 'Next up' : 'Where you left off'}${p.part === null ? '' : ago(p.lessonSeen ?? 0, now)}`),
      el('h3', {}, el('a', { href: lessonHref(c, p.lesson) }, p.lesson.title)),
      el(
        'p.desk-meta',
        {},
        p.part === null ? `${c.title} · ${lessonNo(p.lesson)}` : [partTicks(p.lesson.parts, p.part), el('span', {}, `${c.title} · part ${p.part + 1} of ${p.lesson.parts}`)],
      ),
    ),
    el('div.desk-side', {}, el('a.btn', { href: lessonHref(c, p.lesson) }, p.part === null ? 'Start' : 'Continue'), effortTag(p)),
  );
}

function alsoCard(p: Place): HTMLElement {
  const c = p.course;
  return el(
    'article.desk-card.desk-also',
    {},
    icon(c),
    el('div.desk-text', {}, el('h3', {}, el('a', { href: `./${c.folder}/` }, c.title)), el('p.desk-meta', {}, `${p.part === null ? 'Next' : 'Under way'}: ${p.lesson.title}`)),
    el('div.desk-side', {}, el('a.btn.ghost', { href: lessonHref(c, p.lesson) }, 'Open'), effortTag(p)),
  );
}

function reviewCard(n: number): HTMLElement {
  return el(
    'article.desk-card.desk-review',
    {},
    el('span.cards-stack', { 'aria-hidden': 'true' }, el('i'), el('i'), el('i', {}, n ? String(n) : '✓')),
    el('div.desk-text', {}, el('h3', {}, el('a', { href: '#review' }, 'Review')), el('p.desk-meta', {}, n ? `${n} ${n === 1 ? 'card' : 'cards'} waiting, from every course` : 'Nothing due today')),
    el('a.btn.ghost', { href: '#review' }, 'Go'),
  );
}

function welcome(courses: readonly CatalogEntry[], pick: () => number): HTMLElement {
  const firsts = courses.filter((c) => c.lessonList.length);
  const one = firsts[Math.floor(pick() * firsts.length) % Math.max(1, firsts.length)];
  return el(
    'section.welcome',
    { 'aria-label': 'Welcome' },
    el('img.welcome-mark', { src: './icons/icon.svg', alt: '' }),
    el(
      'div',
      {},
      el('h2', {}, 'Take any book off the shelf.'),
      el('p', {}, `${spell(courses.length)} illustrated workbooks, each lesson ending in a short quiz. Start anywhere: no course needs another first, and your place is kept on this device.`),
      el('p.facts', {}, el('span', {}, '15 to 25 minutes a lesson'), el('span', {}, 'works offline'), el('span', {}, 'no account')),
    ),
    one ? el('a.btn.gold', { href: lessonHref(one, one.lessonList[0]), title: `${one.title}: ${one.lessonList[0].title}` }, 'Show me one') : null,
  );
}

/** One course on the progress overview. */
export interface Standing {
  course: CatalogEntry;
  done: number;
  total: number;
  /** The lesson to open: the one under way, or the next to start; null when every lesson is done. */
  place: Place | null;
}

/** Each course begun on this device, the most recent first and the finished ones last. */
export function standings(courses: readonly CatalogEntry[], read: Read): Standing[] {
  const where = places(courses, read);
  const out: Standing[] = [];
  for (const p of where) out.push({ course: p.course, done: Math.min(p.course.lessonCount, progress(p.course, read).done), total: p.course.lessonCount, place: p });
  for (const c of courses) {
    if (where.some((p) => p.course === c)) continue;
    const { done } = progress(c, read);
    if (done > 0 && done >= c.lessonCount) out.push({ course: c, done: c.lessonCount, total: c.lessonCount, place: null });
  }
  return out;
}

/** Days in a row, up to today, on which a lesson was finished in any course. */
export function daysInARow(courses: readonly CatalogEntry[], read: Read, today: string): number {
  return streak(courses.flatMap((c) => finishDays(readSave(c, read)?.lessons).map((d) => d.slice(0, 10))), today);
}

/** How many rows show before "Show all". */
const OVERVIEW_ROWS = 4;

/** A small play mark: this is the lesson the link opens. */
function playMark(): SVGElement {
  return svg('svg', { class: 'ov-play', viewBox: '0 0 16 16', 'aria-hidden': 'true' }, svg('circle', { cx: 8, cy: 8, r: 7.25 }), svg('path', { d: 'M6.5 5 11 8l-4.5 3z' }));
}

/** A lesson's parts as pips: the ones read filled, the one open ringed. */
function partPips(at: number, parts: number, fresh: boolean): HTMLElement {
  const label = fresh ? `Not started, ${parts} parts` : `Part ${at + 1} of ${parts}`;
  return el('span.ov-part', { role: 'img', 'aria-label': label, title: label }, Array.from({ length: parts }, (_, i) => el(`i${i < at ? '.d' : i === at ? '.n' : ''}`)));
}

function standingRow(s: Standing, read: Read): HTMLElement {
  const c = s.course;
  const p = s.place;
  return el(
    'li.ov',
    {},
    icon(c),
    el(
      'div.ov-text',
      {},
      el('p.ov-title', {}, el('a', { href: `./${c.folder}/` }, c.title), el('span.ov-count', {}, `${s.done} of ${lessonsLine(s.total)}`)),
      el('span.ov-bar', { role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(s.total), 'aria-valuenow': String(s.done), 'aria-label': `${c.title}: ${s.done} of ${lessonsLine(s.total)} done` }, lessonTicks(c, readSave(c, read), p?.part === null ? undefined : p?.lesson.id)),
      el(
        'p.ov-next',
        {},
        // One line: the lesson to open, cut short if long, and where in it the reader is.
        p
          ? [
              el('a', { href: lessonHref(c, p.lesson), title: p.lesson.title }, playMark(), el('span', {}, p.lesson.title)),
              partPips(p.part ?? 0, p.lesson.parts, p.part === null),
            ]
          : '✓ Finished',
      ),
    ),
  );
}

/** The progress overview: every course begun, with its lessons done and the one to open next. Null before anything is begun. */
export function progressOverview(courses: readonly CatalogEntry[], read: Read, now: number, name: (c: CatalogEntry) => string = (c) => shortTitle(c.title)): HTMLElement | null {
  const all = standings(courses, read);
  if (!all.length) return null;
  const finished = all.reduce((n, s) => n + s.done, 0);
  const days = daysInARow(courses, read, localDay(now));
  const rows = all.map((s) => standingRow(s, read));
  const more = all.length - OVERVIEW_ROWS;
  for (const r of rows.slice(OVERVIEW_ROWS)) r.hidden = true;
  const toggle = more > 0
    ? el('button.ov-more', {
        type: 'button',
        'aria-expanded': 'false',
        onclick: () => {
          const open = toggle!.getAttribute('aria-expanded') !== 'true';
          toggle!.setAttribute('aria-expanded', String(open));
          for (const r of rows.slice(OVERVIEW_ROWS)) r.hidden = !open;
          toggle!.textContent = open ? 'Show fewer' : `Show ${more} more`;
        },
      }, `Show ${more} more`)
    : null;
  const facts = [
    `${all.length} ${all.length === 1 ? 'course' : 'courses'} started`,
    `${finished} ${finished === 1 ? 'lesson' : 'lessons'} finished`,
    days >= 2 ? `${days} days in a row` : null,
  ].filter((f): f is string => f !== null);
  return el(
    'section.overview',
    { 'aria-label': 'Your progress' },
    el('div.overview-head', {}, el('h2', {}, 'Your progress'), el('p', {}, facts.flatMap((f, i) => (i ? [' · ', el('span', {}, f)] : [el('span', {}, f)])))),
    // A wide screen: the calendar and a ring for each course. A phone: a row for each course, its lessons as ticks.
    el('div.overview-cal', {}, finishCalendar(finishesByDay(courses, read), localDay(now)), el('p', {}, 'Lessons finished, the last 8 weeks')),
    el('ol.overview-rings', {}, all.map((s) => el('li', {}, el('a', { href: `./${s.course.folder}/`, title: s.course.title }, ringIcon(s.course, s.done, true), el('b', {}, name(s.course)), el('span', {}, s.done >= s.total ? '✓ Finished' : `${s.done} of ${s.total}`))))),
    el('ol.overview-list', {}, rows),
    toggle,
  );
}

/** Every course and bridge as an icon, to see them all at once; each course's icon ringed by how far the reader is in it. */
export function atlas(courses: readonly CatalogEntry[], map: CatalogMap, read: Read): HTMLElement {
  const byFolder = new Map(courses.map((c) => [c.folder, c]));
  const shelved = (map.shelves ?? []).flatMap((s) => s.courses).flatMap((f) => (byFolder.has(f) ? [byFolder.get(f)!] : []));
  const bridgeFolders = new Set(map.bridges.flatMap((b) => (b.folder ? [b.folder] : [])));
  const list = shelved.length ? shelved : courses.filter((c) => !bridgeFolders.has(c.folder));
  const bridges = map.bridges.filter((b) => b.between.every((f) => byFolder.has(f)));
  return el(
    'section.atlas',
    { 'aria-label': 'All courses' },
    el('h2', {}, 'All courses'),
    el('div.atlas-grid', {}, list.map((c) => {
      const { done, going } = progress(c, read);
      return el('a.atlas-i', { href: `./${c.folder}/`, title: c.title }, ringIcon(c, done, done > 0 || going), el('span', {}, shortTitle(c.title)));
    })),
    bridges.length ? el('p.caps', {}, 'Bridges') : null,
    bridges.length
      ? el('div.atlas-grid', {}, bridges.map((b) => {
          const [a, z] = b.between.map((f) => byFolder.get(f)!);
          const own = b.folder ? byFolder.get(b.folder) : undefined;
          return el('a.atlas-i', { href: own ? `./${own.folder}/` : `#bridge-${b.id}`, title: `${b.title}: ${a.title} and ${z.title}${own ? '' : ', being written'}` }, splitIcon(a, z, !own), el('span', {}, b.short ?? shortTitle(b.title)));
        }))
      : null,
  );
}

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
const spell = (n: number) => WORDS[n] ?? String(n);

/** Begun on this device (a lesson finished or one open) and not all finished. */
export function underWay(c: CatalogEntry, read: Read): boolean {
  const { done, going } = progress(c, read);
  return (done > 0 || going) && done < c.lessonCount;
}

/** Where the favourites and the filter are kept. */
export const FAVORITES_KEY = 'catalog.favorites';
export const FILTER_KEY = 'catalog.filter';
export type ShelfFilter = 'all' | 'favorites' | 'under-way';
const FILTERS: readonly { id: ShelfFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'under-way', label: 'Under way' },
];

/** The folders of the reader's favourite courses. */
export function favorites(read: Read): Set<string> {
  try {
    const v = JSON.parse(read(FAVORITES_KEY) ?? '[]') as unknown;
    return new Set(Array.isArray(v) ? v.filter((f): f is string => typeof f === 'string') : []);
  } catch {
    return new Set();
  }
}

/** The ribbon that marks a favourite, as a bookmark hangs from the top of a book. */
const ribbonIcon = () => svg('svg', { viewBox: '0 0 22 40', 'aria-hidden': 'true' }, svg('path', { d: 'M1.5 0V38L11 31L20.5 38V0' }));

function cover(c: CatalogEntry, read: Read, fav: boolean, onMark: (on: boolean) => void, hang: HTMLElement | null = null): HTMLElement {
  const { done } = progress(c, read);
  const t = c.theme;
  const first = c.lessonList[0];
  const all = done >= c.lessonCount;
  const going = underWay(c, read);
  const ribbon = el('button.fav', {
    type: 'button',
    'aria-pressed': String(fav),
    'aria-label': `Favorite: ${c.title}`,
    title: fav ? 'Remove from favorites' : 'Add to favorites',
    onclick: () => {
      const on = ribbon.getAttribute('aria-pressed') !== 'true';
      ribbon.setAttribute('aria-pressed', String(on));
      ribbon.title = on ? 'Remove from favorites' : 'Add to favorites';
      book.classList.toggle('is-fav', on);
      onMark(on);
    },
  }, ribbonIcon());
  const book = el(
    `div.book${fav ? '.is-fav' : ''}`,
    { 'data-folder': c.folder, 'data-going': String(going) },
    el(
      'a.cover',
      {
        href: `./${c.folder}/`,
        // Custom properties need a style string: el() assigns style objects by property name.
        style: t ? `--bg:${t.bg};--a:${t.accent};--t:${t.text};${t.spine ? `--spine:${t.spine};` : ''}${t.display ? `--d:${t.display}` : ''}` : '',
        title: c.release.stage === 'beta' ? `${c.summary}\n\nBeta, version ${c.release.version}: still being written and checked.` : c.summary,
      },
      icon(c),
      el('span.cover-text', {}, el('b', {}, c.title), c.subtitle ? el('i', {}, c.subtitle) : null, c.release.stage === 'beta' ? el('span.beta', {}, 'Beta') : null),
      el(
        'span.cover-foot',
        {},
        all && done
          ? el('span', {}, '✓ Finished')
          : going
            ? [el('span', {}, el('b.going', {}, 'Under way'), ` · ${done} of ${lessonsLine(c.lessonCount)}`), lessonTicks(c, readSave(c, read))]
            : [first ? el('span.begins', {}, `Begins: “${first.title}”`) : null, el('span', {}, lessonsLine(c.lessonCount))],
      ),
    ),
    hang,
    ribbon,
  );
  if (t) book.setAttribute('style', `--bg:${t.bg};--a:${t.accent};--t:${t.text}`);
  return book;
}

/** A bridge in its two courses' colours, cut corner to corner as its icon is: a card of its own on a phone's shelf. */
function bridgeCard(b: Bridge, byFolder: ReadonlyMap<string, CatalogEntry>, read: Read): HTMLElement {
  const [a, z] = b.between.map((f) => byFolder.get(f)!);
  const own = b.folder ? byFolder.get(b.folder) : undefined;
  return el(
    own ? 'a.bridge-card' : 'a.bridge-card.coming',
    {
      href: own ? `./${own.folder}/` : `#bridge-${b.id}`,
      title: b.promise,
      'data-going': String(own ? underWay(own, read) : false),
      style: `--ga:${a.theme?.bg ?? '#3a2a20'};--gz:${z.theme?.bg ?? '#3a2a20'};--ka:${a.theme?.accent ?? '#e0a458'}`,
    },
    splitIcon(a, z, !own),
    el('span.bridge-text', {}, el('span.kicker', {}, own ? 'Bridge' : 'Bridge · being written'), el('b', {}, b.title), el('span.between', {}, `${shortTitle(a.title)} + ${shortTitle(z.title)}${own ? ` · ${lessonsLine(own.lessonCount)}` : ''}`)),
  );
}

/** The bridges from a course, hung under its book on a wide screen: each names the course at its other end. */
function hangers(c: CatalogEntry, bridges: readonly Bridge[], byFolder: ReadonlyMap<string, CatalogEntry>): HTMLElement | null {
  const mine = bridges.filter((b) => b.between.includes(c.folder));
  if (!mine.length) return null;
  return el('ul.hang', { 'aria-label': `Bridges from ${c.title}` }, mine.map((b) => {
    const [a, z] = b.between.map((f) => byFolder.get(f)!);
    const other = a === c ? z : a;
    const own = b.folder ? byFolder.get(b.folder) : undefined;
    return el('li', {}, el('a', { href: own ? `./${own.folder}/` : `#bridge-${b.id}`, title: b.promise }, splitIcon(a, z, !own), el('b', {}, b.title), el('span', {}, `with ${shortTitle(other.title)}${own ? '' : ' · being written'}`)));
  }));
}

/** The shelves to show: a run of shelves with one course each is put together as one, so no row holds a lone book. */
export function shelvesToShow(shelves: readonly { title: string; note?: string; courses: string[] }[]): { title: string; note?: string; courses: string[] }[] {
  const out: { title: string; note?: string; courses: string[] }[] = [];
  let run: typeof out = [];
  const flush = () => {
    if (run.length === 1) out.push(run[0]);
    if (run.length > 1) {
      const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
      const titles = run.map((s, i) => (i ? lower(s.title) : s.title));
      const notes = run.flatMap((s) => (s.note ? [s.note] : []));
      out.push({
        title: `${titles.slice(0, -1).join(', ')} and ${titles[titles.length - 1]}`,
        note: notes.length ? notes.map((n, i) => (i ? lower(n) : n)).join('; ') : undefined,
        courses: run.flatMap((s) => s.courses),
      });
    }
    run = [];
  };
  for (const s of shelves) {
    if (s.courses.length === 1) run.push(s);
    else {
      flush();
      out.push(s);
    }
  }
  flush();
  return out;
}

export interface HomeOptions {
  /** Now, in ms; for "yesterday". */
  now?: number;
  /** A number in [0, 1), to pick the welcome's first lesson. */
  pick?: () => number;
  /** For the install hint: storage and whether the page is already an installed app. */
  write?: (key: string, value: string) => void;
  installed?: boolean;
}

export function homePage(courses: readonly CatalogEntry[], read: Read, map: CatalogMap, o: HomeOptions = {}): HTMLElement {
  const now = o.now ?? Date.now();
  const byFolder = new Map(courses.map((c) => [c.folder, c]));
  const bridgeFolders = new Set(map.bridges.flatMap((b) => (b.folder ? [b.folder] : [])));
  const shelves = map.shelves?.length
    ? shelvesToShow(map.shelves).map((s) => ({ ...s, courses: s.courses.flatMap((f) => (byFolder.has(f) ? [byFolder.get(f)!] : [])) }))
    : [{ title: 'Courses', note: undefined, courses: courses.filter((c) => !bridgeFolders.has(c.folder)) }];
  const bridges = map.bridges.filter((b) => b.between.every((f) => byFolder.has(f)));
  // A bridge's card sits on the shelf of its first course, or of its second if the first has none.
  const shelfOf = (b: Bridge) => {
    const i = shelves.findIndex((s) => s.courses.some((c) => c.folder === b.between[0]));
    return i >= 0 ? i : shelves.findIndex((s) => s.courses.some((c) => c.folder === b.between[1]));
  };
  const due = dueEverywhere(courses, read);
  const back = begun(courses, read);
  const where = places(courses, read);
  const write = o.write ?? (() => undefined);
  const favs = favorites(read);
  const saved = read(FILTER_KEY);
  let filter: ShelfFilter = FILTERS.some((f) => f.id === saved) ? (saved as ShelfFilter) : 'all';

  const desk = back
    ? el(
        'section.desk',
        { 'aria-label': 'Your desk' },
        where[0] ? continueCard(where[0], now) : null,
        where[1] ? alsoCard(where[1]) : null,
        reviewCard(due),
      )
    : [welcome(shelves.flatMap((s) => s.courses), o.pick ?? Math.random), installSlip(read, o.write, o.installed)];

  const counts = new Map<ShelfFilter, HTMLElement>(FILTERS.filter((f) => f.id !== 'all').map((f) => [f.id, el('span.n')]));
  const buttons = FILTERS.map((f) =>
    el('button', { type: 'button', 'data-filter': f.id, onclick: () => { filter = f.id; write(FILTER_KEY, f.id); apply(); } }, f.id === 'favorites' ? ribbonIcon() : null, f.label, counts.get(f.id) ?? null),
  );
  const filterBar = el('div.shelf-filter', { role: 'group', 'aria-label': 'Show' }, buttons);
  const empty = el('p.shelf-empty', { hidden: true, role: 'status' });
  const save = () => write(FAVORITES_KEY, JSON.stringify([...favs].sort()));
  const shelfEls = shelves.map((s, i) => {
    const row: HTMLElement[] = s.courses.map((c) => cover(c, read, favs.has(c.folder), (on) => {
      if (on) favs.add(c.folder);
      else favs.delete(c.folder);
      save();
      recount();
    }, hangers(c, bridges, byFolder)));
    row.push(...bridges.filter((b) => shelfOf(b) === i).map((b) => bridgeCard(b, byFolder, read)));
    // On a phone the shelf is two books across, a course under way across both; an odd one out is widened so the rows end level.
    for (const r of row) if (r.dataset.going === 'true' && r.classList.contains('book')) r.classList.add('wide');
    const single = row.filter((r) => !r.classList.contains('wide'));
    if (single.length % 2) single[single.length - 1].classList.add('wide');
    return el(
      'section.shelf',
      { 'aria-label': s.title },
      el('div.shelf-head', {}, el('h2', {}, s.title), s.note ? el('p', {}, s.note) : null),
      el('div.shelf-row', {}, row),
    );
  });
  const books = () => shelfEls.flatMap((s) => [...s.querySelectorAll<HTMLElement>('.book')]);
  const recount = () => {
    counts.get('favorites')!.textContent = String(books().filter((b) => favs.has(b.dataset.folder!)).length);
    counts.get('under-way')!.textContent = String(books().filter((b) => b.dataset.going === 'true').length);
  };
  // A book unstarred under Favorites stays until the filter is picked again, so a slip of the finger can be undone.
  const apply = () => {
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.filter === filter));
    const shows = (b: HTMLElement) => filter === 'all' || (filter === 'favorites' ? favs.has(b.dataset.folder ?? '') : b.dataset.going === 'true');
    let any = false;
    for (const s of shelfEls) {
      let some = false;
      for (const b of s.querySelectorAll<HTMLElement>('.book')) {
        b.hidden = !shows(b);
        some ||= !b.hidden;
      }
      for (const b of s.querySelectorAll<HTMLElement>('.bridge-card')) b.hidden = filter === 'favorites' || !shows(b);
      some ||= [...s.querySelectorAll<HTMLElement>('.bridge-card')].some((b) => !b.hidden);
      s.hidden = !some;
      any ||= some;
    }
    empty.hidden = any;
    empty.textContent = filter === 'favorites' ? 'No favorites yet. Tap the ribbon on a course to keep it here.' : 'No course is under way yet. A course shows here once you start a lesson in it.';
  };
  recount();
  apply();

  return el(
    'div.catalog.home',
    {},
    el(
      'header.home-head',
      {},
      el('h1', {}, 'Courses'),
      el('p.home-tag', {}, 'Self-paced workbooks'),
      el('nav.home-tools', { 'aria-label': 'Other pages' }, el('a.btn.ghost', { href: '#map' }, 'Map'), el('a.btn.ghost', { href: '#review' }, due ? `Review · ${due}` : 'Review'), el('a.btn.ghost', { href: '#settings' }, 'Settings')),
    ),
    desk,
    el(
      'div.home-cols',
      {},
      el('div.home-main', {}, filterBar, empty, shelfEls),
      el('aside.home-rail', { 'aria-label': 'Your progress and every course' }, progressOverview(courses, read, now, (c) => map.bridges.find((b) => b.folder === c.folder)?.short ?? shortTitle(c.title)), atlas(courses, map, read)),
    ),
    el(
      'footer.colophon',
      {},
      courses.some((c) => c.release.stage === 'beta') ? el('p.beta-note', {}, el('span.beta', {}, 'Beta'), ' ', BETA_NOTE) : null,
      el('p', {}, 'Each course keeps its own colours, progress and settings; the text size and look are shared, in Settings. The menu in any course leads back here under All courses.'),
      buildLine(),
    ),
  );
}

/**
 * "Site build 45f2532, 2026-11-09 06:20 UTC · app id courses-2026-11": which
 * deploy this page is, and the id in the manifest the browser is given (read
 * back through the service worker, so a phone still on an old worker shows the
 * old id), for checking a phone against the latest deploy.
 */
export function buildLine(): HTMLElement {
  const build = typeof __SITE_BUILD__ === 'string' ? __SITE_BUILD__ : 'dev';
  const id = el('span.app-id', {}, typeof __APP_ID__ === 'string' ? __APP_ID__ : '?');
  if (typeof fetch === 'function' && typeof location !== 'undefined' && location.protocol.startsWith('http')) {
    void fetch('./manifest.webmanifest')
      .then((r) => (r.ok ? (r.json() as Promise<{ id?: string }>) : null))
      .then((m) => {
        if (m?.id) id.textContent = m.id;
      })
      .catch(() => undefined);
  }
  return el('p.build', {}, `Site build ${build} · app id `, id, ' ', updateCheck());
}

/**
 * "Check for updates": asks the site's service worker to look for a new deploy
 * now. main.ts takes a new version as soon as it is found, so one that is
 * there reloads the page onto it.
 */
function updateCheck(): HTMLElement | null {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return null;
  const said = el('span.update-said', { role: 'status' });
  const button = el('button.update-check', {
    type: 'button',
    onclick: async () => {
      button.disabled = true;
      said.textContent = ' Checking…';
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (!reg) {
          said.textContent = ' Not installed here';
        } else {
          await reg.update();
          said.textContent = reg.installing || reg.waiting ? ' New version found, reloading…' : ' Up to date';
        }
      } catch {
        said.textContent = ' Offline, try again later';
      }
      button.disabled = false;
    },
  }, 'Check for updates') as HTMLButtonElement;
  return el('span', {}, '· ', button, said);
}
