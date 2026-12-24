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

defineCourse({
  release: course.release as CourseRelease,
  id: 'botany',
  title: 'Botany',
  subtitle: 'How plants work',
  mark: el('img', { src: 'icons/icon.svg', alt: '' }),
  hero: makeBanner,
  site: SITE_URL,
  lessons: LESSONS,
  branches: BRANCHES,
  welcome: el('div', {},
    el('p', {}, 'Plant a willow in a weighed tub of soil for five years. Put a lit candle under a glass jar with a sprig of mint. Cut a ring of bark off a trunk and wait. Classic experiments like these drive the course, following simple observations down to what plants are actually doing, which turns out to be far weirder than it looks. The main line covers plant biology anywhere; extra branches get into identifying and keying species, crop breeding, and some of the oddest plants on Earth.'),
    el('p', {}, 'Botany pairs closely with Ecology. To weave them together, try Ecology 1 to 5, Botany 1 to 4, Ecology 6 to 9, Botany 5 to 11, and then Ecology 10 onward. Either course also works cleanly on its own.')),
  figures: FIGURES,
  prose,
  // "Lesson 3 of 21": the trunk's whole plan.
  lesson: { of: () => 21 },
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
  encyclopedia: { data: encyclopedia, course: 'botany' },
  offline: { noun: 'photos' },
  fieldGuide: { plates: PLATES },
  text: {
    files: courseFiles(import.meta.glob('/src/lessons/*.json', { eager: true, import: 'default' })),
    code: () => import('virtual:didactics/code-text').then((m) => m.default),
  },
});
