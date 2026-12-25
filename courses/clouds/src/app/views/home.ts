// The dusk banner, and the lessons as a tree: the trunk of training, the
// branches that fork off it, and the cloud-seeding lesson hung off the end.

import { BRANCHES, TREE_LESSONS, lessonName } from '../../core/lessons';
import { bridgeForks, bridgesHere } from 'didactics/bridges';
import { courseMapButton, courseMapData } from 'didactics/course-map';
import { passed } from 'didactics/progress';
import site from 'virtual:didactics/encyclopedia';
import { el } from 'didactics/dom';
import { keepPlace } from 'didactics/place';
import type { View } from 'didactics/router';
import { doneLine, lessonGo, lessonStatus, markToggle, progressLine } from 'didactics/status';
import { nextLesson, treeView, type TreeNode } from 'didactics/tree';
import { effortBadge } from 'didactics/effort-badge';
import { makeBanner } from '../scene/banner';
import { getSave, updateSave } from '../store';
import { releaseSlip, type CourseRelease } from 'didactics/release';
import course from '../../../course.json';

export const homeView: View = (root, nav) => {
  const save = getSave();
  // The dusk banner, in the look of the course icon (scene/banner.ts).
  const scene = makeBanner();

  type Item = (typeof TREE_LESSONS)[number];
  const nextUp = nextLesson(TREE_LESSONS, save) as Exclude<Item, { coming: true }> | undefined;
  /** Started, left part way, and still there to pick up. */
  const started = (s: Item) => !('coming' in s) && lessonStatus(save, s) === 'started';
  // "Lesson 2", or "Lessons 2, 3 and 5".
  const names = (ls: readonly Item[]) => {
    if (ls.length === 1) return lessonName(ls[0]);
    const codes = ls.map((l) => String(l.code ?? l.n));
    return `Lessons ${codes.slice(0, -1).join(', ')} and ${codes[codes.length - 1]}`;
  };

  // Bridges to other courses fork after the trunk lesson where they become approachable (Didactics bridges).
  const forks = bridgeForks({ site, course: 'clouds', trunk: TREE_LESSONS.filter((l) => !l.branch), passed: (id) => passed(save, id), remember: 'clouds.tree.bridges' });
  const card = ({ lesson: s, state, missing, wanting }: TreeNode<Item>) => {
    const rec = save.lessons[s.id];
    const standing = 'coming' in s ? 'new' : lessonStatus(save, s);
    const before = [...missing, ...wanting];
    const status = state === 'done' && rec ? doneLine(rec, 'Check')
      : state === 'skipped' ? 'Skipped'
        : state === 'coming' ? 'Coming'
          : started(s) ? progressLine(save, s)
            : before.length ? `Better after ${names(before)}`
              : null;
    return el('div.lesson-card', { className: `lesson-card stand-${standing}${state === 'next' ? ' next' : ''}` },
      el('div', {}, el('h3', {}, s.title), el('p', {}, s.teaches), status ? el('p.score', {}, status) : null),
      state !== 'coming' ? el('div.lesson-actions', {},
        lessonGo(`#/lesson/${s.id}`, standing),
        markToggle(save, s.id, updateSave, () => nav.replace('/home')),
        state === 'done' || 'coming' in s ? null : effortBadge(save, s),
      ) : null,
    );
  };

  const page = el(
    'div.home',
    {},
    el(
      'section.hero',
      {},
      scene,
      el(
        'div.hero-text',
        {},
        el('p.eyebrow', {}, 'A cloud workbook'),
        el('h1.poster-type', {}, 'Clouds'),
        el('p.subtitle.poster-type', {}, 'What are they up to?'),
      ),
    ),
    el(
      'section.page',
      {},
      el(
        'div.letter',
        {},
        save.name ? el('p', {}, `Welcome back, ${save.name}.`) : null,
        el('p', {}, 'Look up and know what you are seeing. These short lessons break down what clouds are made of, how to name every type overhead, and what each one signals about incoming weather. Branches veer off into broader weather patterns further afield, and the final lesson tackles cloud seeding.'),
      ),
      releaseSlip(course.release as CourseRelease),
      nextUp ? el('a.btn.btn-big', { href: `#/lesson/${nextUp.id}` }, started(nextUp) ? `Continue ${lessonName(nextUp).toLowerCase()}: ${nextUp.title}` : nextUp.n === 1 && !save.lessons[nextUp.id] ? 'Start the first lesson' : `${lessonName(nextUp)}: ${nextUp.title}`) : null,
      el('h2', {}, 'Lessons'),
      treeView({ lessons: TREE_LESSONS, branches: BRANCHES, save, card, remember: 'clouds.tree', forks: (l) => forks(l.id) }),
      // Open from the start: the natural skies can be made as soon as their
      // clouds are met; the seeding orders wait on the cloud-seeding lesson.
      el(
        'div.ref-card.seeding',
        {},
        el('h2', {}, 'The forecast desk: make the sky'),
        el('p', {}, 'Set the heat, the moisture and what lifts the air, and make the skies on the list. The orders marked Seed are for after the cloud-seeding lesson.'),
        el('a.btn', { href: '#/seed' }, 'Take the orders'),
      ),
    ),
  );
  root.append(page);
  // The course map in the top bar (Didactics course-map), read afresh each time it opens.
  const unmap = courseMapButton(page, {
    data: () => {
      const now = getSave();
      return courseMapData({ lessons: TREE_LESSONS, branches: BRANCHES, save: now, bridges: bridgesHere(site, 'clouds', (id) => passed(now, id)), site });
    },
  });
  const unplace = keepPlace(page, 'clouds.home-place');
  return () => {
    unmap();
    unplace();
  };
};
