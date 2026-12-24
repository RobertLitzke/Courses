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
import { PLATES } from './plates';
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
    el('p', {}, 'A tree rooted across a fault line, beside a glacier, or along a shifting coast keeps a quiet record of the earthquakes, ice advances, and floods it survived, laid down one ring a year. Across four lessons joining Botany and Geology, you learn to read those wood archives alongside the far slower clock kept by lichens creeping across bare rock, and test how much trust each date actually deserves.'),
    el('p', {},
      'Expect references back to three earlier lessons: Botany’s ', lessonLink('botany', 'rings', 'Rings that tell time'), ' (cambium, early and late wood, and cross-dating) and Geology’s ', lessonLink('geology', 'erratics', 'Boulders where they don’t belong'), ' (glacier advances and moraines) and ', lessonLink('geology', 'faults', 'Why faults snap'), ' (locked faults and the San Andreas).')),
  figures: FIGURES,
  // The field guide's drawn plates (src/plates.ts).
  fieldGuide: { plates: PLATES },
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
