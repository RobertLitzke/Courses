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
  id: 'ecology',
  title: 'Ecology',
  subtitle: 'Who lives where, and why',
  mark: el('img', { src: 'icons/icon.svg', alt: '' }),
  hero: makeBanner,
  site: SITE_URL,
  lessons: LESSONS,
  branches: BRANCHES,
  welcome: el('div', {},
    el('p', {}, 'Field counts that refuse to add up, an island of starving reindeer, a single predator removed to see what collapses next: each lesson starts from a result that broke a neat prediction. The core lessons unpack the rules governing ecosystems anywhere, while side tracks explore ants, human ecosystems, and the tide pools, volcano, dry country, and rivers of the Pacific Northwest.'),
    el('p', {}, 'Ecology and Botany reinforce each other closely. For a combined pass, read Ecology 1 to 5, Botany 1 to 4, Ecology 6 to 9, Botany 5 to 11, then Ecology 10 onward, or simply take either course solo.')),
  figures: FIGURES,
  prose,
  // "Lesson 3 of 19": the trunk's whole plan.
  lesson: { of: () => 19 },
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
  encyclopedia: { data: encyclopedia, course: 'ecology' },
  fieldGuide: { plates: PLATES },
  offline: { noun: 'photos' },
  text: {
    files: courseFiles(import.meta.glob('/src/lessons/*.json', { eager: true, import: 'default' })),
    code: () => import('virtual:didactics/code-text').then((m) => m.default),
  },
});
