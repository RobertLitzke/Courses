// The ridges through the aperture at the top, a word on what this is, the lesson board (the
// written lessons open, the rest shown as coming; each can be marked done or not done), and the way to the
// reference page.

import { bridgeForks } from 'didactics/bridges';
import { passed } from 'didactics/progress';
import site from 'virtual:didactics/encyclopedia';
import { el } from 'didactics/dom';
import { keepPlace } from 'didactics/place';
import type { View } from 'didactics/router';
import { doneLine, lessonGo, lessonStatus, markToggle, progressLine } from 'didactics/status';
import { isWritten, LESSONS } from '../../core/lessons';
import { makeBanner } from '../scene/banner';
import { store } from '../../store';
import { releaseSlip, type CourseRelease } from 'didactics/release';
import course from '../../../course.json';

export const homeView: View = (root, nav) => {
  const save = store.get();
  const written = LESSONS.filter(isWritten);
  const nextUp = written.find((l) => !save.lessons[l.id]?.done);
  // A lesson left part way opens where the reader was (Didactics' resume.ts).
  const leftPartWay = (l: (typeof LESSONS)[number]) => lessonStatus(save, l) === 'started';

  // Bridges to other courses fork after the lesson where they become approachable (Didactics bridges).
  const forks = bridgeForks({ site, course: 'photography', trunk: LESSONS, passed: (id) => passed(save, id), remember: 'photography.tree.bridges' });
  const board = el(
    'ol.lesson-board',
    {},
    LESSONS.map((l) => {
      const rec = save.lessons[l.id];
      const open = isWritten(l);
      const standing = open ? lessonStatus(save, l) : 'new';
      return el(
        'li.lesson-card',
        { className: `lesson-card ${rec?.done ? 'done' : open ? 'open' : 'soon'} stand-${standing}`, dataset: { lesson: l.id } },
        el('span.lesson-n', {}, String(l.n)),
        el('div', {}, el('h3', {}, l.title), el('p', {}, l.teaches), rec?.done ? el('p.score', {}, doneLine(rec)) : standing === 'started' ? el('p.score', {}, progressLine(save, l)) : null),
        open ? el('div.lesson-actions', {}, lessonGo(`#/lesson/${l.id}`, standing), markToggle(save, l.id, store.update, () => nav.replace('/home'))) : el('span.tag', {}, 'Coming'),
      );
    }).flatMap((card, i) => [card, ...forks(LESSONS[i].id)]),
  );

  root.append(
    el(
      'div.home',
      {},
      el(
        'section.hero',
        {},
        makeBanner(),
        el('div.hero-text', {}, el('p.eyebrow', {}, 'Photography · a field workbook'), el('h1', {}, 'Out of Auto'), el('p.subtitle', {}, 'Photographing what is out there, on purpose')),
      ),
      el(
        'section.page',
        {},
        el(
          'div.letter',
          {},
          save.name ? el('p', {}, `Welcome back, ${save.name}.`) : null,
          el('p', {}, `Auto mode makes half a dozen quiet bets every time you press the shutter. These ${LESSONS.length} short lessons hand those decisions back to you, covering light and exposure, what stays sharp, motion, grain, reach, focus, and color. Written for nature photography with a long zoom, the figures work directly on real photographs instead of stylized diagrams.`),
        ),
        releaseSlip(course.release as CourseRelease),
        nextUp ? el('a.btn.btn-big', { href: `#/lesson/${nextUp.id}` }, leftPartWay(nextUp) ? `Continue lesson ${nextUp.n}: ${nextUp.title}` : save.lessons[nextUp.id] || nextUp.n > 1 ? `Lesson ${nextUp.n}: ${nextUp.title}` : 'Start the first lesson') : null,
        el('h2', {}, 'Lessons'),
        board,
        el(
          'div.ref-card',
          {},
          el('h2', {}, 'Reference'),
          el('p', {}, 'What the lessons teach, set out to look up in the field: the four decisions, the stop scale, the camera at a glance, and settings to start from.'),
          el('a.btn', { href: '#/reference' }, 'Open the reference'),
        ),
      ),
    ),
  );
  return keepPlace(root, 'photography.home-place');
};
