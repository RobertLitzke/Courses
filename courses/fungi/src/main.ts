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
  id: 'fungi',
  title: 'Fungi',
  subtitle: 'Threads in the dark',
  mark: el('img', { src: 'icons/icon.svg', alt: '' }),
  hero: makeBanner,
  site: SITE_URL,
  lessons: LESSONS,
  branches: BRANCHES,
  welcome: el('div', {},
    el('p', {}, 'The mushroom you spot above ground is just the fruit of something mostly hidden: a net of threads finer than a hair spreading through soil, leaf litter, and wood. From a ring of dark grass in a meadow to a spoiled dish in a London lab and a fossil trunk eight meters tall, these lessons follow the clues to what fungi are actually up to. The main sequence covers fungi everywhere, with detours into lichens, Pacific Northwest species, and how mycologists inspect a specimen.'),
    el('p', {}, 'This course is about how fungi live and gives no advice on eating wild mushrooms. Several lessons cross paths with Botany and Ecology (and say so where they do), though every lesson can be read on its own.')),
  figures: FIGURES,
  prose,
  // "Lesson 3 of 16": the trunk's whole plan.
  lesson: { of: () => 16 },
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
  encyclopedia: { data: encyclopedia, course: 'fungi' },
  fieldGuide: { plates: PLATES },
  offline: { noun: 'photos' },
  text: {
    files: courseFiles(import.meta.glob('/src/lessons/*.json', { eager: true, import: 'default' })),
    code: () => import('virtual:didactics/code-text').then((m) => m.default),
  },
});
