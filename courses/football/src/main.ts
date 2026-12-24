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
  id: 'football',
  title: 'Xs and Os',
  subtitle: 'How football plays evolved',
  mark: el('img', { src: 'icons/icon.svg', alt: '' }),
  site: SITE_URL,
  lessons: LESSONS,
  branches: BRANCHES,
  hero: makeBanner,
  welcome: el('div', {},
    el('p', {}, 'Spend Lessons 1 to 6 learning how to read a play: downs, formations, gaps, routes, fronts, and coverages. Then Lessons 7 to 35 trace football’s arms race from the college games of 1869 to today, pairing each offensive idea with the defense built to stop it, highlighting the great players of each era, and stopping for three lessons on special teams and one on fourth downs. Lesson 36 brings both sides together.'),
    el('p', {}, 'Every play runs on an interactive field you can step through snap by snap, and in many of them you make the read yourself as the quarterback or the linebacker.')),
  figures: FIGURES,
  // The field guide's drawn plates, in pilot: shown only with ?plates in the address until Rob approves the look.
  fieldGuide: { plates: new URLSearchParams(location.search).has('plates') ? PLATES : undefined },
  prose,
  // "Lesson 3 of 36": the trunk's whole plan.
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
  encyclopedia: { data: encyclopedia, course: 'football' },
  offline: { noun: 'photos' },
  text: {
    files: courseFiles(import.meta.glob('/src/lessons/*.json', { eager: true, import: 'default' })),
    code: () => import('virtual:didactics/code-text').then((m) => m.default),
  },
});
