// @vitest-environment happy-dom
// The catalog: every course folder's course.json, and the page listing them.

import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { bridgeProblems, type BridgeSite } from 'didactics/bridges';
import { readEncyclopedia } from 'didactics/vite';
import { infoProblems, mapProblems, readCatalog, readMap, type CatalogEntry, type CatalogMap } from '../registry';
import { atlas, begun, daysInARow, finishCalendar, homePage, places, progressOverview, shelvesToShow, shortTitle, standings, underWay } from '../src/home';
import { mapPage as catalogPage, countLine, doneLine, regionBox, standing } from '../src/page';

const courses = resolve(__dirname, '../../courses');
const BETA = { version: '0.1', stage: 'beta', date: '2026-11-04' } as const;

describe('the courses on the site', () => {
  const all = readCatalog(courses);

  it('reads every course folder with a course.json, with its lessons counted and listed by number, and its icon', () => {
    expect(all.map((c) => c.folder)).toContain('clouds');
    for (const c of all) {
      expect(c.lessonCount).toBeGreaterThan(0);
      expect(c.lessonList.length, c.folder).toBeGreaterThan(0);
      expect(c.lessonList[0].n, c.folder).toBe(1);
      expect(c.lessonList.every((l) => l.id && l.title && l.parts > 0)).toBe(true);
      // Each lesson's estimate, for the desk: a minutes figure for every part.
      expect(c.lessonList.every((l) => l.effort && l.effort.parts.length === l.parts && l.effort.parts.reduce((a, b) => a + b, 0) > 2), c.folder).toBe(true);
      expect(c.icon).toMatch(/^data:image\//);
    }
  });

  it('keeps each course\'s save key, so progress from before the move is still found', () => {
    expect(all.find((c) => c.folder === 'clouds')!.save).toBe('clouds.save');
    expect(new Set(all.map((c) => c.save)).size).toBe(all.length);
  });

  it('refuses a cute folder name or a course.json missing its words', () => {
    expect(infoProblems('Out_of_Auto', { title: 'x', department: 'x', summary: 'x', lessons: 'x', icon: 'x', save: 'x', order: 1 })[0]).toMatch(/lowercase/);
    expect(infoProblems('soil', { title: 'Soil' }).join('\n')).toMatch(/"summary" should be words/);
  });

  it('gives every course a version and a stage, a beta 0.x and a released course 1.0 or more', () => {
    for (const c of all) expect(c.release.stage === 'beta' ? /^0\.\d+$/ : /^[1-9]\d*\.\d+$/, c.folder).toSatisfy((re: RegExp) => re.test(c.release.version));
    const info = { title: 'x', department: 'x', summary: 'x', lessons: 'x', icon: 'x', save: 'x', order: 1 };
    expect(infoProblems('soil', info).join('\n')).toMatch(/"release" should be/);
    expect(infoProblems('soil', { ...info, release: { version: '1.0', stage: 'beta', date: '2026-11-04' } }).join('\n')).toMatch(/a beta is 0.x/);
    expect(infoProblems('soil', { ...info, release: BETA })).toEqual([]);
  });

  it('describes each course in its own words, without the stock phrases they once shared', () => {
    const stock = [/each lesson (opens|starts)/i, /live (figures|diagrams|models)/i, /you can push/i, /follows? the evidence/i, /[—–]/, /\b(delve|tapestry|crucial|vital|fascinating|remarkable|incredible|journey|unlock|harness|robust|seamless|realm|testament)\b/i, /!/];
    for (const c of all) for (const re of stock) expect(c.summary, `${c.folder}: ${re}`).not.toMatch(re);
    // No two open the same way.
    const openings = all.map((c) => c.summary.split(/\s+/).slice(0, 3).join(' ').toLowerCase());
    expect(new Set(openings).size).toBe(openings.length);
  });

  it('lists courses by their order', () => {
    const dir = mkdtempSync(join(tmpdir(), 'catalog-'));
    for (const [folder, order] of [['zebra', 1], ['apple', 2]] as const) {
      mkdirSync(join(dir, folder, 'lessons'), { recursive: true });
      writeFileSync(join(dir, folder, 'lessons', 'one.json'), '{}');
      writeFileSync(join(dir, folder, 'icon.svg'), '<svg/>');
      writeFileSync(join(dir, folder, 'course.json'), JSON.stringify({ title: folder, department: 'D', order, summary: 'S', lessons: 'lessons', icon: 'icon.svg', save: `${folder}.save`, release: BETA }));
    }
    expect(readCatalog(dir).map((c) => c.folder)).toEqual(['zebra', 'apple']);
  });
});

const entry = (over: Partial<CatalogEntry> = {}): CatalogEntry => ({
  folder: 'soil', title: 'Soil', department: 'Earth Sciences', order: 1, summary: 'About soil.', save: 'soil.save', lessonCount: 4, icon: 'data:image/svg+xml,%3Csvg%2F%3E', release: BETA,
  lessonList: [{ id: 'grit', n: 1, title: 'Grit', parts: 3 }, { id: 'water', n: 2, title: 'Water', parts: 5, effort: { parts: [2, 2, 3, 3, 2], labs: 2 } }, { id: 'worms', n: 3, title: 'Worms', parts: 4, effort: { parts: [3, 3, 3, 3.4], labs: 1 } }, { id: 'side', n: 101, title: 'Side trip', parts: 2 }],
  ...over,
});

describe('the map page\'s listing', () => {
  it('lists each course under its department with its icon, summary and a link into its folder', () => {
    const page = catalogPage([entry(), entry({ folder: 'electronics', title: 'Electronics', department: 'Engineering', save: 'e.save' })], () => null);
    expect([...page.querySelectorAll('.department h2')].map((h) => h.textContent)).toEqual(['Earth Sciences', 'Engineering']);
    const soil = page.querySelector('.course')!;
    expect(soil.querySelector('h3 a')!.getAttribute('href')).toBe('./soil/');
    expect(soil.querySelector('.course-summary')!.textContent).toBe('About soil.');
    expect(soil.querySelector('img')!.getAttribute('src')).toMatch(/^data:image\/svg\+xml,/);
    expect(soil.querySelector('.course-open')!.textContent).toBe('Open the course');
  });

  it('says how far the reader got, from the course\'s own save', () => {
    const save = (s: object) => (key: string) => (key === 'soil.save' ? JSON.stringify(s) : null);
    expect(standing(entry(), () => null)).toBeNull();
    expect(standing(entry(), () => 'not json')).toBeNull();
    expect(standing(entry(), save({ lessons: { a: { done: true }, b: { done: false } } }))).toBe('1 completed');
    expect(standing(entry(), save({ lessons: {}, resume: { a: {} } }))).toBe('in progress');
    expect(standing(entry({ lessonCount: 1 }), save({ lessons: { a: { done: true } } }))).toBe('all completed');
    const page = catalogPage([entry()], save({ lessons: { a: { done: true } } }));
    expect(page.querySelector('.course-open')!.textContent).toBe('Continue the course');
  });
});

describe('the map', () => {
  const all = readCatalog(courses);

  it('places every course but a bridge\'s own, and its bridges join courses that are on it', () => {
    const map = readMap(resolve(__dirname, '../map.json'), all);
    const bridgeFolders = new Set(map.bridges.flatMap((b) => (b.folder ? [b.folder] : [])));
    for (const c of all) if (!bridgeFolders.has(c.folder)) expect(map.courses[c.folder], c.folder).toBeDefined();
    expect(map.bridges.length).toBeGreaterThan(0);
  });

  it('draws each shelf as a region round its courses, and refuses two courses too close to label', () => {
    expect(regionBox([[300, 200], [500, 400]])).toEqual({ x: 200, y: 115, w: 400, h: 385 });
    expect(regionBox([[20, 20]]).x).toBe(0);
    expect(mapProblems({ courses: { soil: [100, 100], clouds: [150, 120] }, bridges: [] }, ['soil', 'clouds']).join('\n')).toMatch(/soil and clouds are closer/);
    const real = readMap(resolve(__dirname, '../map.json'), all);
    const page = catalogPage(all, () => null, real);
    expect(page.querySelectorAll('.map-region').length).toBe(real.shelves!.length);
  });

  it('places each bridge in its courses\' trees at lessons they have, with lessons of its own', () => {
    const site = readEncyclopedia(resolve(__dirname, '../../encyclopedia'), courses, resolve(__dirname, '../map.json')) as BridgeSite;
    expect(bridgeProblems(site)).toEqual([]);
    // Every bridge in a course's tree has a place in both its courses.
    for (const b of site.bridges ?? []) if (b.in) expect(Object.keys(b.in).sort(), b.id).toEqual([...b.between].sort());
  });

  it('refuses a bridge to a course not on the map, a place off the map, or a folder with no course', () => {
    const bad: CatalogMap = {
      courses: { soil: [100, 100], clouds: [2000, 100] },
      bridges: [
        { id: 'a', title: 'A', promise: 'P', between: ['soil', 'geology'] },
        { id: 'b', title: 'B', promise: 'P', between: ['soil', 'clouds'], folder: 'nowhere' },
      ],
    };
    const problems = mapProblems(bad, ['soil', 'clouds']).join('\n');
    expect(problems).toMatch(/clouds's place/);
    expect(problems).toMatch(/joins geology, which is not on the map/);
    expect(problems).toMatch(/courses\/nowhere/);
  });

  it('draws each course and bridge, and lists the bridges after the departments', () => {
    const map: CatalogMap = {
      courses: { soil: [100, 100], electronics: [800, 400] },
      bridges: [{ id: 'mud', title: 'Muddy circuits', promise: 'Soil sensors.', between: ['soil', 'electronics'] }],
    };
    const page = catalogPage([entry(), entry({ folder: 'electronics', title: 'Electronics', department: 'Engineering', save: 'e.save' })], () => null, map);
    expect(page.querySelectorAll('.map-course').length).toBe(2);
    const bridge = page.querySelector('.map-bridge')!;
    expect(bridge.tagName).toBe('BUTTON');
    expect(bridge.classList.contains('coming')).toBe(true);
    expect(page.querySelectorAll('line.edge.coming').length).toBe(1);
    expect(page.querySelector('#bridges .course h3')!.textContent).toMatch(/Muddy circuits.*between Soil and Electronics/);
    expect(page.querySelector('#course-soil .course-bridges')!.textContent).toBe('Bridges: Muddy circuits (with Electronics)');
    // A bridge is one icon, cut in two, each course's picture on its side of the cut.
    const split = bridge.querySelector('.split.coming')!;
    expect(split.getAttribute('aria-label')).toBe('Soil and Electronics');
    expect(split.querySelectorAll('img.split-a, img.split-b').length).toBe(2);
    expect(page.querySelector('#bridges .course .split')).not.toBeNull();
    // The panel starts on a course.
    expect(page.querySelector('.map-panel h3')!.textContent).toBe('Soil');
    // Nothing is dimmed until the reader points at something; then its line lights.
    expect(page.querySelectorAll('line.lit, .far').length).toBe(0);
    page.querySelector('.map-course')!.dispatchEvent(new Event('mouseenter'));
    expect(page.querySelectorAll('line.lit').length).toBe(1);
  });

  it('draws a written bridge solid, as a link to its own course', () => {
    const map: CatalogMap = {
      courses: { soil: [100, 100], electronics: [800, 400] },
      bridges: [{ id: 'mud', title: 'Muddy circuits', promise: 'Soil sensors.', between: ['soil', 'electronics'], folder: 'mud' }],
    };
    const page = catalogPage([
      entry(),
      entry({ folder: 'electronics', title: 'Electronics', department: 'Engineering', save: 'e.save' }),
      entry({ folder: 'mud', title: 'Muddy circuits', department: 'Bridges', save: 'm.save' }),
    ], () => null, map);
    const bridge = page.querySelector('.map-bridge')!;
    expect(bridge.tagName).toBe('A');
    expect(bridge.getAttribute('href')).toMatch(/mud/);
    expect(bridge.classList.contains('coming')).toBe(false);
    expect(page.querySelectorAll('.map .split.coming').length).toBe(0);
    bridge.dispatchEvent(new Event('mouseenter'));
    expect(page.querySelector('.map-panel .panel-kind')!.textContent).toBe('Bridge');
  });
});

describe('lesson counts', () => {
  it('counts the main line and the branches apart, as a lesson page numbers them', () => {
    const c = entry();
    expect(countLine(c)).toBe('3 lessons + 1 in branches');
    expect(countLine(entry({ lessonCount: 2, lessonList: [{ id: 'a', n: 1, title: 'A', parts: 1 }, { id: 'b', n: 2, title: 'B', parts: 1 }] }))).toBe('2 lessons');
    const read = (k: string) => (k === 'soil.save' ? JSON.stringify({ lessons: { grit: { done: true }, side: { done: true } } }) : null);
    expect(doneLine(c, read)).toBe('1 of 3 lessons · 1 in branches');
  });
});

describe('the shelves', () => {
  const electronics = entry({ folder: 'electronics', title: 'Electronics', save: 'e.save', lessonList: [{ id: 'volts', n: 1, title: 'Volts', parts: 6, effort: { parts: [3, 3, 3, 3, 3, 3], labs: 4 } }] });
  const map: CatalogMap = {
    courses: { soil: [100, 100], electronics: [800, 400] },
    bridges: [{ id: 'mud', title: 'Muddy circuits', promise: 'Soil sensors.', between: ['soil', 'electronics'] }],
    shelves: [{ title: 'Things', note: 'All of them', courses: ['electronics', 'soil'] }],
  };
  const saves = (s: Record<string, object>) => (key: string) => (s[key] ? JSON.stringify(s[key]) : null);

  it('puts every course on one shelf, and refuses a course on none or on two', () => {
    const real = readMap(resolve(__dirname, '../map.json'), readCatalog(courses));
    expect(real.shelves!.length).toBeGreaterThan(1);
    const shelf = (courses: string[]) => ({ ...map, shelves: [{ title: 'A', courses }, { title: 'B', courses: ['soil'] }] });
    expect(mapProblems(shelf(['soil', 'electronics']), ['soil', 'electronics']).join('\n')).toMatch(/soil is on two shelves/);
    expect(mapProblems(shelf([]), ['soil', 'electronics']).join('\n')).toMatch(/electronics is on no shelf/);
  });

  it('welcomes a new reader with a first lesson to open, and shows each book with where it begins', () => {
    const page = homePage([entry(), electronics], () => null, map, { pick: () => 0, installed: true });
    expect(page.querySelector('.welcome a.btn')!.getAttribute('href')).toBe('./electronics/#/lesson/volts');
    expect(page.querySelector('.desk')).toBeNull();
    expect([...page.querySelectorAll('.shelf .cover b')].map((b) => b.textContent)).toEqual(['Electronics', 'Soil']);
    expect(page.querySelector('.cover .begins')!.textContent).toBe('Begins: “Volts”');
    // No shelf of bridges: each hangs under both its books, and has a card of its own on the shelf of its first course.
    expect(page.querySelector('.bridges')).toBeNull();
    expect([...page.querySelectorAll('.book .hang li')].map((li) => li.textContent)).toEqual(['Muddy circuitswith Soil · being written', 'Muddy circuitswith Electronics · being written']);
    const card = page.querySelector('.shelf-row > .bridge-card.coming')!;
    expect(card.getAttribute('href')).toBe('#bridge-mud');
    expect(card.textContent).toMatch(/Muddy circuits.*Soil \+ Electronics/);
    // The rows end level on a phone: two books and a bridge, so one of them is widened.
    expect(page.querySelectorAll('.shelf-row > .wide').length).toBe(1);
    // Every course and bridge as an icon, beside the shelves.
    expect([...page.querySelectorAll('.home-rail .atlas-i')].map((a) => a.textContent)).toEqual(['Electronics', 'Soil', 'Muddy']);
  });

  it('puts a run of one-course shelves together as one shelf', () => {
    const merged = shelvesToShow([
      { title: 'Sky', courses: ['a', 'b'] },
      { title: 'Money', note: 'Making savings last', courses: ['c'] },
      { title: 'Ideas', note: 'Arguing', courses: ['d'] },
      { title: 'Games', courses: ['e'] },
    ]);
    expect(merged).toEqual([
      { title: 'Sky', courses: ['a', 'b'] },
      { title: 'Money, ideas and games', note: 'Making savings last; arguing', courses: ['c', 'd', 'e'] },
    ]);
    expect(shelvesToShow([{ title: 'Sky', courses: ['a', 'b'] }, { title: 'Money', courses: ['c'] }]).map((s) => s.title)).toEqual(['Sky', 'Money']);
    expect(['Photography: Out of Auto', 'Rivers and the Salish Sea', 'Synthesizers'].map(shortTitle)).toEqual(['Photography', 'Rivers', 'Synthesizers']);
  });

  it('rings each course\'s icon by its lessons done, and shades a calendar by the lessons finished each day', () => {
    const read = saves({ 'soil.save': { lessons: { grit: { done: true, finishedAt: '2026-12-16' } } } });
    const box = atlas([entry(), electronics], map, read);
    const rings = [...box.querySelectorAll('.ring')];
    expect(rings.map((r) => r.querySelectorAll('path').length)).toEqual([0, 2]);
    expect(rings[1].querySelector('.ring-done')!.getAttribute('stroke-dasharray')).toBe('25.0 100');
    // Wednesday 16 December: eight weeks from Monday 26 October, the days after today left blank.
    const cal = finishCalendar(new Map([['2026-12-16', 1], ['2026-12-14', 4]]), '2026-12-16');
    const cols = [...cal.children];
    expect(cols.length).toBe(8);
    expect(cols[0].firstElementChild!.getAttribute('title')).toBe('2026-10-26');
    expect([...cols[7].children].map((i) => i.className)).toEqual(['n3', '', 'n1', 'later', 'later', 'later', 'later']);
    expect(cal.getAttribute('aria-label')).toBe('Lessons finished on 2 of the last 56 days');
  });

  it('offers the install hint until the reader says not now, and not once installed', () => {
    expect(homePage([entry()], () => null, map, { installed: false }).querySelector('.install')).not.toBeNull();
    expect(homePage([entry()], (k) => (k === 'catalog.install' ? 'no' : null), map, { installed: false }).querySelector('.install')).toBeNull();
    expect(homePage([entry()], () => null, map, { installed: true }).querySelector('.install')).toBeNull();
  });

  it('continues the lesson the reader was last in, at its part, across courses', () => {
    const read = saves({
      'soil.save': { lessons: { grit: { done: true, finishedAt: '2026-11-01T10:00:00Z' } }, resume: { grit: { part: 0 }, water: { part: 2, seen: Date.parse('2026-11-01T09:00:00Z') } } },
      'e.save': { lessons: {}, resume: { volts: { part: 4, seen: Date.parse('2026-11-03T10:00:00Z') } } },
    });
    expect(begun([entry(), electronics], read)).toBe(true);
    const [first, second] = places([entry(), electronics], read);
    expect([first.course.folder, first.lesson.id, first.part]).toEqual(['electronics', 'volts', 4]);
    // Soil's finished lesson counts as when the reader was last there.
    expect([second.course.folder, second.lesson.id, second.part]).toEqual(['soil', 'water', 2]);
    const page = homePage([entry(), electronics], read, map, { now: Date.parse('2026-11-04T22:00:00Z') });
    const main = page.querySelector('.desk-main')!;
    expect(main.querySelector('a.btn')!.getAttribute('href')).toBe('./electronics/#/lesson/volts');
    expect(main.textContent).toMatch(/Where you left off · yesterday/);
    expect(main.textContent).toMatch(/part 5 of 6/);
    expect(main.querySelector('.effort')!.textContent).toBe('~6 min left');
    expect(page.querySelector('.desk-also .effort')!.textContent).toBe('~8 min left');
    expect(page.querySelector('.desk-also')!.textContent).toMatch(/Under way: Water/);
    expect(page.querySelector('.welcome')).toBeNull();
    // Both books are under way, and say so in words.
    expect([...page.querySelectorAll('.book .going')].length).toBe(2);
    expect(page.querySelector('.book[data-folder="soil"] .cover-foot')!.textContent).toMatch(/Under way · 1 of 3 lessons/);
  });

  it('keeps favourites, and filters the shelves to favourites or the courses under way', () => {
    const store: Record<string, string> = { 'e.save': JSON.stringify({ lessons: {}, resume: { volts: { part: 1 } } }) };
    const read = (k: string) => store[k] ?? null;
    const write = (k: string, v: string) => { store[k] = v; };
    const page = homePage([entry(), electronics], read, map, { write, installed: true });
    const shown = () => [...page.querySelectorAll<HTMLElement>('.book')].filter((b) => !b.hidden).map((b) => b.dataset.folder);
    const pick = (f: string) => page.querySelector<HTMLButtonElement>(`.shelf-filter [data-filter="${f}"]`)!.click();
    expect(shown()).toEqual(['electronics', 'soil']);

    pick('under-way');
    expect(shown()).toEqual(['electronics']);
    expect(store['catalog.filter']).toBe('under-way');

    pick('favorites');
    expect(shown()).toEqual([]);
    expect(page.querySelector<HTMLElement>('.shelf-empty')!.hidden).toBe(false);
    expect(page.querySelector<HTMLElement>('.bridge-card')!.hidden).toBe(true);

    pick('all');
    const star = page.querySelector<HTMLButtonElement>('.book[data-folder="soil"] .fav')!;
    expect(star.getAttribute('aria-pressed')).toBe('false');
    star.click();
    expect(star.getAttribute('aria-pressed')).toBe('true');
    expect(JSON.parse(store['catalog.favorites'])).toEqual(['soil']);
    expect(page.querySelector('[data-filter="favorites"] .n')!.textContent).toBe('1');
    pick('favorites');
    expect(shown()).toEqual(['soil']);

    // The next visit opens on the same filter, with the star still on.
    const again = homePage([entry(), electronics], read, map, { write, installed: true });
    expect(again.querySelector('[data-filter="favorites"]')!.getAttribute('aria-pressed')).toBe('true');
    expect(again.querySelector('.book[data-folder="soil"] .fav')!.getAttribute('aria-pressed')).toBe('true');
    // A finished course is not under way.
    store['soil.save'] = JSON.stringify({ lessons: { grit: { done: true }, water: { done: true }, worms: { done: true }, side: { done: true } } });
    expect(underWay(entry(), read)).toBe(false);
  });

  it('shows each course begun in the progress overview, with lessons done and the lesson to open', () => {
    const read = saves({
      'soil.save': { lessons: { grit: { done: true, finishedAt: '2026-12-11' }, water: { done: true, finishedAt: '2026-12-12' } } },
      'e.save': { lessons: {}, resume: { volts: { part: 1, seen: Date.parse('2026-12-12T20:00:00Z') } } },
      'f.save': { lessons: { one: { done: true, finishedAt: '2026-12-13' } } },
    });
    const finished = entry({ folder: 'fungi', title: 'Fungi', save: 'f.save', lessonCount: 1, lessonList: [{ id: 'one', n: 1, title: 'One', parts: 2 }] });
    const untouched = entry({ folder: 'bats', title: 'Bats', save: 'b.save' });
    const list = [entry(), electronics, finished, untouched];
    expect(standings(list, read).map((s) => [s.course.folder, s.done, s.place?.lesson.id ?? null])).toEqual([['electronics', 0, 'volts'], ['soil', 2, 'worms'], ['fungi', 1, null]]);
    expect(daysInARow(list, read, '2026-12-13')).toBe(3);
    expect(daysInARow(list, read, '2026-12-15')).toBe(0);

    const page = homePage(list, read, map, { now: new Date(2026, 11, 13, 9).getTime() });
    const box = page.querySelector('.overview')!;
    // Under the desk, beside the shelves, above every course's icon; a course not begun is not in it.
    expect(page.querySelector('.desk + .home-cols > .home-rail > .overview + .atlas')).not.toBeNull();
    expect(page.querySelector('.home-main > .shelf-filter')).not.toBeNull();
    expect(box.querySelectorAll('.overview-rings li').length).toBe(3);
    expect(box.querySelector('.calendar')).not.toBeNull();
    expect(box.querySelector('.overview-head p')!.textContent).toBe('3 courses started · 3 lessons finished · 3 days in a row');
    const rows = [...box.querySelectorAll('.ov')];
    expect(rows.map((r) => r.querySelector('.ov-title a')!.textContent)).toEqual(['Electronics', 'Soil', 'Fungi']);
    expect(rows[0].querySelector('.ov-next a')!.textContent).toBe('Volts');
    expect(rows[0].querySelector('.ov-part')!.getAttribute('aria-label')).toBe('Part 2 of 6');
    expect(rows[0].querySelectorAll('.ov-part i.d').length).toBe(1);
    expect(rows[1].querySelector('.ov-part')!.getAttribute('aria-label')).toMatch(/^Not started/);
    expect(rows[1].querySelector('.ov-count')!.textContent).toBe('2 of 3 lessons');
    expect(rows[1].querySelector('.ov-next a')!.getAttribute('href')).toBe('./soil/#/lesson/worms');
    expect(rows[1].querySelector('.ov-bar')!.getAttribute('aria-valuenow')).toBe('2');
    expect(rows[2].querySelector('.ov-next')!.textContent).toBe('✓ Finished');
    expect(box.querySelector('.ov-more')).toBeNull();
  });

  it('leaves the overview out before anything is begun, and folds a long one', () => {
    expect(progressOverview([entry()], () => null, Date.now())).toBeNull();
    expect(homePage([entry()], () => null, map, { installed: true }).querySelector('.overview')).toBeNull();
    const many = Array.from({ length: 6 }, (_, i) => entry({ folder: `c${i}`, title: `C${i}`, save: `c${i}.save` }));
    const box = progressOverview(many, (k) => JSON.stringify({ lessons: { grit: { done: true, finishedAt: k === 'c0.save' ? '2026-12-13' : '2026-01-01' } } }), new Date(2026, 11, 13, 9).getTime())!;
    const hidden = () => [...box.querySelectorAll<HTMLElement>('.ov')].filter((r) => r.hidden).length;
    // One day is not yet a streak worth a word.
    expect(box.querySelector('.overview-head p')!.textContent).not.toMatch(/in a row/);
    expect(hidden()).toBe(2);
    const more = box.querySelector<HTMLButtonElement>('.ov-more')!;
    expect(more.textContent).toBe('Show 2 more');
    more.click();
    expect(hidden()).toBe(0);
    expect(more.textContent).toBe('Show fewer');
  });

  it('offers the next trunk lesson when nothing is under way', () => {
    const read = saves({ 'soil.save': { lessons: { grit: { done: true }, water: { done: true } } } });
    const [p] = places([entry()], read);
    expect([p.lesson.id, p.part]).toEqual(['worms', null]);
    const page = homePage([entry()], read, map);
    expect(page.querySelector('.desk-main a.btn')!.textContent).toBe('Start');
    expect(page.querySelector('.desk-main .effort')!.textContent).toBe('~12 min · 1 lab');
  });
});
