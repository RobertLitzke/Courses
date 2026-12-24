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
import type { CourseRelease } from 'didactics/release';
import course from '../course.json';

defineCourse({
  release: course.release as CourseRelease,
  id: 'cooking',
  title: 'Kitchen Theory',
  subtitle: 'Why recipes work',
  mark: el('img', { src: 'icons/icon.svg', alt: '' }),
  site: SITE_URL,
  lessons: LESSONS,
  branches: BRANCHES,
  hero: makeBanner,
  welcome: el('div', {},
    el('p', {}, 'Start with flavor in Lessons 1 to 7: what salt, acid, fat, umami, chili, and aroma each pull off, and how to taste a dish and tell what is missing. Lessons 8 to 16 take on heat, 17 to 24 dig into texture, and 25 to 29 bring everything together into weeknight cooking and working without a recipe.'),
    el('p', {}, 'Rather than handing you one-off tricks, each lesson teaches one or two principles that carry over to dishes never mentioned here. You make a prediction before getting the explanation, try the occasional quick kitchen test, and wrap up with a recipe measured in both grams and cups.')),
  figures: FIGURES,
  prose,
  // "Lesson 3 of 29": the trunk's whole plan.
  lesson: { of: () => TRUNK },
  save: { store, empty: emptySave },
  photos: {
    photos: PHOTOS,
    name: (p) => p.about,
  },
  settings: {
    about: el('p', {}, el('a', { href: '#/credits' }, 'Credits'), ': who made the pictures.'),
  },
  catalog: { href: '../' },
  encyclopedia: { data: encyclopedia, course: 'cooking' },
  // The field guide's drawn plates (src/plates.ts).
  fieldGuide: { plates: PLATES },
  offline: { noun: 'photos' },
  text: {
    files: courseFiles(import.meta.glob('/src/lessons/*.json', { eager: true, import: 'default' })),
    code: () => import('virtual:didactics/code-text').then((m) => m.default),
  },
});
