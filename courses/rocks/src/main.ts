import 'didactics/styles/kit.css';
import './styles/tokens.css';
import { courseFiles } from 'didactics/course';
import { defineCourse } from 'didactics/app';
import encyclopedia from 'virtual:didactics/encyclopedia';
import { el } from 'didactics/dom';
import { SITE_URL } from './asset';
import { FIGURES } from './figures';
import { prose } from './figures/kit';
import { BRANCHES, LESSONS, TRUNK } from './lessons';
import { PHOTOS } from './photos';
import { PLATES } from './plates';
import { makeBanner } from './banner';
import { emptySave, store } from './store';
import { homeTestsView } from './home-tests-page';
import type { CourseRelease } from 'didactics/release';
import course from '../course.json';

defineCourse({
  release: course.release as CourseRelease,
  id: 'rocks',
  title: 'Rocks & Minerals',
  subtitle: 'Telling one stone from another',
  mark: el('img', { src: 'icons/icon.svg', alt: '' }),
  site: SITE_URL,
  lessons: LESSONS,
  branches: BRANCHES,
  hero: makeBanner,
  welcome: el('div', {},
    el('p', {}, 'A diamond burned to nothing, a famous ruby that turned out to be an impostor, a century-long hunt for a porcelain recipe, and a trail of gravel that led straight to diamonds. Behind each historical episode is a question about stone, and answering it hands you a way to tell one specimen from another.'),
    el('p', {}, 'Lessons 1 to 11 focus on minerals, from everyday rock-formers to stones behind jewelry-case glass. Lessons 12 to 19 step back to read whole rocks, and the final two look at human-made stones and what you can find in a cemetery. Every lesson includes a tray of stones to test and identify, backed up by the Home tests page with eleven tests you can run using a pocket kit.')),
  figures: FIGURES,
  // The field guide's drawn plates, in pilot: shown only with ?plates in the address until Rob approves the look.
  fieldGuide: { plates: new URLSearchParams(location.search).has('plates') ? PLATES : undefined },
  prose,
  // "Lesson 3 of 21": the trunk's whole plan.
  lesson: { of: () => TRUNK },
  save: { store, empty: emptySave },
  pages: [{ path: '/home-tests', label: 'Home tests', view: homeTestsView }],
  photos: {
    photos: PHOTOS,
    name: (p) => p.about,
  },
  settings: {
    about: el('p', {}, el('a', { href: '#/credits' }, 'Credits'), ': who made the pictures.'),
  },
  catalog: { href: '../' },
  encyclopedia: { data: encyclopedia, course: 'rocks' },
  offline: { noun: 'photos' },
  text: {
    files: courseFiles(import.meta.glob('/src/lessons/*.json', { eager: true, import: 'default' })),
    code: () => import('virtual:didactics/code-text').then((m) => m.default),
  },
});
