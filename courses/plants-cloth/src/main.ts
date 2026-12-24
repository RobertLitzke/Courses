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
import { BRANCHES, LESSONS, TRUNK } from './lessons';
import { PHOTOS } from './photos';
import { PLATES } from './plates';
import { emptySave, store } from './store';
import type { CourseRelease } from 'didactics/release';
import course from '../course.json';

/** A lesson in one of the two courses this bridge joins. */
const there = (folder: string, id: string, title: string) => el('a', { href: `../${folder}/#/lesson/${id}` }, title);

defineCourse({
  release: course.release as CourseRelease,
  id: 'plants-cloth',
  title: 'Plants into cloth',
  subtitle: 'What in a plant becomes a thread or a colour',
  mark: el('img', { src: 'icons/icon.svg', alt: '' }),
  hero: makeBanner,
  site: SITE_URL,
  lessons: LESSONS,
  branches: BRANCHES,
  welcome: el('div', {},
    el('p', {}, 'Take a practical question a spinner, weaver, or dyer would ask and trace the answer straight into plant anatomy. Over four lessons bridging ', el('a', { href: '../botany/' }, 'Botany'), ' and ', el('a', { href: '../textiles/' }, 'Fabric & Form'), ', you see which exact cell becomes the thread, how the plant built it, and why the old ways of freeing those fibers actually work.'),
    el('p', {}, 'Four earlier lessons set the stage: Botany’s ', there('botany', 'cells', 'Boxes full of water'), ' (cell walls, vacuoles, osmosis, and turgor) and ', there('botany', 'phloem', 'The ring around the trunk'), ' (phloem and its sugar), alongside Fabric & Form’s ', there('textiles', 'string', 'Why did Neanderthals make string?'), ' and ', there('textiles', 'fibres', 'Why does wool itch and silk shine?'), '. A few later Fabric & Form lessons on dye and rayon get a mention where they help, though you do not need them first.')),
  figures: FIGURES,
  prose,
  fieldGuide: { plates: PLATES },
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
  encyclopedia: { data: encyclopedia, course: 'plants-cloth' },
  offline: { noun: 'photos' },
  text: {
    files: courseFiles(import.meta.glob('/src/lessons/*.json', { eager: true, import: 'default' })),
    code: () => import('virtual:didactics/code-text').then((m) => m.default),
  },
});
