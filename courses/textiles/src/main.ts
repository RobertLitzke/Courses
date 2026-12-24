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
  id: 'textiles',
  title: 'Fabric & Form',
  subtitle: 'How cloth is made and how it shaped the world',
  mark: el('img', { src: 'icons/icon.svg', alt: '' }),
  site: SITE_URL,
  lessons: LESSONS,
  branches: BRANCHES,
  hero: makeBanner,
  welcome: el('div', {},
    el('p', {}, 'Before the history comes the material itself. Lessons 1 to 5 cover fiber, yarn, weaving, knitting, and dye; from Lesson 6 on, the course follows cloth chronologically from Roman purple to today’s cotton fields, grounding every chapter in real people, places, and dates.'),
    el('p', {}, 'Many of the figures are working machines you can run yourself: twist a yarn until it holds, weave denim on a loom, dye in an indigo vat, sail a monsoon, or add spinning and weaving machines one by one to a workshop to watch where the work piles up. Further branches cover fashion, the questions your own wardrobe raises, other structures like lace and felt, and cloth traditions from around the world.')),
  figures: FIGURES,
  prose,
  // "Lesson 3 of 27": the trunk's whole plan.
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
  encyclopedia: { data: encyclopedia, course: 'textiles' },
  offline: { noun: 'photos' },
  fieldGuide: { plates: PLATES },
  text: {
    files: courseFiles(import.meta.glob('/src/lessons/*.json', { eager: true, import: 'default' })),
    code: () => import('virtual:didactics/code-text').then((m) => m.default),
  },
});
