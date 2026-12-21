import 'didactics/styles/kit.css';
import './styles/tokens.css';
import { courseFiles } from 'didactics/course';
import { defineCourse } from 'didactics/app';
import encyclopedia from 'virtual:didactics/encyclopedia';
import { el } from 'didactics/dom';
import { SITE_URL } from './asset';
import { makeBanner } from './banner';
import { FIGURES } from './figures';
import { prose } from './figures/kit';
import { BRANCHES, LESSONS } from './lessons';
import { PHOTOS } from './photos';
import type { CourseRelease } from 'didactics/release';
import course from '../course.json';

const lessonLink = (course: string, id: string, title: string) => el('a', { href: `../${course}/#/lesson/${id}` }, title);

defineCourse({
  release: course.release as CourseRelease,
  id: 'clocks',
  title: 'Clocks in living things',
  subtitle: 'Tree rings and lichens that date earthquakes and glaciers',
  mark: el('img', { src: 'icons/icon.svg', alt: '' }),
  hero: makeBanner,
  site: SITE_URL,
  lessons: LESSONS,
  branches: BRANCHES,
  welcome: el('div', {},
    el('p', {}, 'A bridge between Botany and Geology, in four lessons. A tree that grows on a fault, beside a glacier or at the edge of the sea keeps a record of the earthquakes, advances and floods it lived through, one ring a year. These lessons read that record, and the slower one kept by lichens on bare rock, and ask how far each date can be trusted.'),
    el('p', {},
      'They take for granted three lessons from the two courses: Botany’s ', lessonLink('botany', 'rings', 'Rings that tell time'),
      ' (the cambium, early and late wood, and cross-dating), and Geology’s ', lessonLink('geology', 'erratics', 'Boulders where they don’t belong'),
      ' (how a glacier advances and leaves moraines) and ', lessonLink('geology', 'faults', 'Why faults snap'),
      ' (locked faults and the San Andreas).')),
  figures: FIGURES,
  prose,
  lesson: { of: () => LESSONS.length },
  save: { units: 'metric' },
  photos: {
    photos: PHOTOS,
    name: (p) => p.about,
  },
  settings: {
    units: { label: 'Distances in', imperial: 'Feet and miles', metric: 'Metres and kilometres' },
    about: el('p', {}, el('a', { href: '#/credits' }, 'Credits'), ': who took the photographs.'),
  },
  catalog: { href: '../' },
  encyclopedia: { data: encyclopedia, course: 'clocks' },
  offline: { noun: 'photos' },
  text: {
    files: courseFiles(import.meta.glob('/src/lessons/*.json', { eager: true, import: 'default' })),
    code: () => import('virtual:didactics/code-text').then((m) => m.default),
  },
});
