// The catalog's front page, and the installed app's home: the courses as
// books on three shelves, each cover in its own course's colours.
//
// A reader new to this device gets a welcome, a first lesson picked at random
// and a word on installing. A returning reader gets their desk instead: the
// lesson they were last in (from the `seen` time Didactics keeps in each
// lesson's resume), another course under way, and the review cards waiting.
// The bridges sit on a last shelf; the map and the full listing are at #map
// (page.ts).
//
// Under the desk, the reader's progress: each course begun, how many of its
// lessons are done, and the lesson to open next in it, with the days in a row
// a lesson was finished. Courses not begun are left out.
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

function standingRow(s: Standing): HTMLElement {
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
      el('span.ov-bar', { role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(s.total), 'aria-valuenow': String(s.done), 'aria-label': `${c.title}: ${s.done} of ${lessonsLine(s.total)} done` }, el('i', { style: { width: `${s.total ? (s.done / s.total) * 100 : 0}%` } })),
      el(
        'p.ov-next',
        {},
        p
          ? [p.part === null ? 'Next: ' : 'Continue: ', el('a', { href: lessonHref(c, p.lesson) }, p.lesson.title), p.part === null ? '' : `, part ${p.part + 1} of ${p.lesson.parts}`]
          : '✓ Finished',
      ),
    ),
  );
}

/** The progress overview: every course begun, with its lessons done and the one to open next. Null before anything is begun. */
export function progressOverview(courses: readonly CatalogEntry[], read: Read, now: number): HTMLElement | null {
  const all = standings(courses, read);
  if (!all.length) return null;
  const finished = all.reduce((n, s) => n + s.done, 0);
  const days = daysInARow(courses, read, localDay(now));
  const rows = all.map(standingRow);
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
    el('ol.overview-list', {}, rows),
    toggle,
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

function cover(c: CatalogEntry, read: Read, fav: boolean, onMark: (on: boolean) => void): HTMLElement {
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
            ? [el('span', {}, el('b.going', {}, 'Under way'), ` · ${done} of ${lessonsLine(c.lessonCount)}`), el('span.bar', {}, el('i', { style: { width: `${Math.min(1, done / c.lessonCount) * 100}%` } }))]
            : [first ? el('span.begins', {}, `Begins: “${first.title}”`) : null, el('span', {}, lessonsLine(c.lessonCount))],
      ),
    ),
    ribbon,
  );
  if (t) book.setAttribute('style', `--a:${t.accent};--t:${t.text}`);
  return book;
}

function bridgeCover(b: Bridge, byFolder: ReadonlyMap<string, CatalogEntry>, read: Read): HTMLElement {
  const [a, z] = b.between.map((f) => byFolder.get(f)!);
  const own = b.folder ? byFolder.get(b.folder) : undefined;
  return el(
    own ? 'a.cover.bridge' : 'a.cover.bridge.coming',
    { href: own ? `./${own.folder}/` : `#bridge-${b.id}`, title: b.promise, 'data-going': String(own ? underWay(own, read) : false) },
    splitIcon(a, z, !own),
    el('span.bridge-text', {}, el('b', {}, b.title), el('span.cover-foot', {}, own ? `${a.title} + ${z.title}` : `${a.title} + ${z.title} · being written`)),
  );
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
    ? map.shelves.map((s) => ({ ...s, courses: s.courses.flatMap((f) => (byFolder.has(f) ? [byFolder.get(f)!] : [])) }))
    : [{ title: 'Courses', note: undefined, courses: courses.filter((c) => !bridgeFolders.has(c.folder)) }];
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
  const shelfEls = shelves.map((s) =>
    el(
      'section.shelf',
      { 'aria-label': s.title },
      el('div.shelf-head', {}, el('h2', {}, s.title), s.note ? el('p', {}, s.note) : null),
      el('div.shelf-row', {}, s.courses.map((c) => cover(c, read, favs.has(c.folder), (on) => {
        if (on) favs.add(c.folder);
        else favs.delete(c.folder);
        save();
        recount();
      }))),
    ),
  );
  const bridgeShelf = map.bridges.length
    ? el(
        'section.shelf.bridges',
        { 'aria-label': 'Bridges' },
        el('div.shelf-head', {}, el('h2', {}, 'Bridges'), el('p', {}, 'Short courses where two shelves meet')),
        el('div.shelf-row', {}, map.bridges.filter((b) => b.between.every((f) => byFolder.has(f))).map((b) => bridgeCover(b, byFolder, read))),
        el('p.shelf-more', {}, el('a', { href: '#map' }, 'See them all on the map →')),
      )
    : null;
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
      s.hidden = !some;
      any ||= some;
    }
    if (bridgeShelf) {
      const bs = [...bridgeShelf.querySelectorAll<HTMLElement>('.cover')];
      for (const b of bs) b.hidden = filter === 'favorites' || !shows(b);
      bridgeShelf.hidden = filter !== 'all' && bs.every((b) => b.hidden);
      bridgeShelf.querySelector<HTMLElement>('.shelf-more')!.hidden = filter !== 'all';
      any ||= !bridgeShelf.hidden;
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
    progressOverview(courses, read, now),
    filterBar,
    empty,
    shelfEls,
    bridgeShelf,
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
