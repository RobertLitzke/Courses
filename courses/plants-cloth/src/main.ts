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
    el('p', {}, 'A short bridge between ', el('a', { href: '../botany/' }, 'Botany'), ' and ', el('a', { href: '../textiles/' }, 'Fabric & Form'), '. Each of its four lessons takes a question a spinner, weaver or dyer would ask and answers it from inside the plant: which cell becomes the thread, how the plant built it, and why the old ways of getting it out work.'),
    el('p', {}, 'It assumes four lessons: Botany\'s ', there('botany', 'cells', 'Boxes full of water'), ' (cell walls, vacuoles, osmosis and turgor) and ', there('botany', 'phloem', 'The ring around the trunk'), ' (the phloem and its sugar), and Fabric & Form\'s ', there('textiles', 'string', 'Why did Neanderthals make string?'), ' and ', there('textiles', 'fibres', 'Why does wool itch and silk shine?'), '. A few later Fabric & Form lessons, on dye and on rayon, are mentioned where they help, but the bridge does not need them.')),
  figures: FIGURES,
  prose,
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
