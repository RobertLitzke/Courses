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
    el('p', {}, 'Each lesson opens on a story: a diamond burned to nothing, a ruby that was not a ruby, a porcelain recipe hunted for a century, a trail of gravel that led to diamonds. The story asks a question about stone, and the answer is a way of telling one stone from another.'),
    el('p', {}, 'Lessons 1 to 11 are about minerals, from the ones in every rock to the ones in jewellery cases; 12 to 19 read the rocks themselves; the last two are about stones made by people and stones in a cemetery. Every lesson has a tray of stones to test and name, and the Home tests page has the eleven tests you can do with a pocket kit.')),
  figures: FIGURES,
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
