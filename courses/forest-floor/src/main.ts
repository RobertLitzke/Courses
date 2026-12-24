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
import { LESSONS } from './lessons';
import { PHOTOS } from './photos';
import { PLATES } from './plates';
import type { CourseRelease } from 'didactics/release';
import course from '../course.json';

/** A link to a lesson in a sibling course on the site. */
const elsewhere = (folder: string, id: string, title: string) => el('a', { href: `../${folder}/#/lesson/${id}` }, title);

defineCourse({
  release: course.release as CourseRelease,
  id: 'forest-floor',
  title: 'The rot under the forest',
  subtitle: 'A bridge between Dirt and Fungi',
  mark: el('img', { src: 'icons/icon.svg', alt: '' }),
  hero: makeBanner,
  site: SITE_URL,
  lessons: LESSONS,
  welcome: el('div', {},
    el('p', {}, 'Dirt tells you to feed a garden bed with compost and mulch; Fungi explains how a fungus digests wood. These four lessons connect the two courses right in the garden, following what white rot and brown rot leave in the soil, who actually works inside a compost heap, why fresh wood chips appear to tie up nitrogen before giving it back, and where the dark, lasting part of good soil comes from.'),
    el('p', {}, 'It builds directly on four earlier lessons: ', elsewhere('soil', 'food-web', 'The living soil'), ' and ', elsewhere('soil', 'organic-matter', 'Organic matter and compost'), ' from Dirt, plus ', elsewhere('fungi', 'tips', 'Eating from the outside'), ' and ', elsewhere('fungi', 'rot', 'The gap in the coal'), ' from Fungi. Nothing here is advice on foraging or eating wild fungi.')),
  figures: FIGURES,
  // The field guide's drawn plates (src/plates.ts).
  fieldGuide: { plates: PLATES },
  prose,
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
  encyclopedia: { data: encyclopedia, course: 'forest-floor' },
  offline: { noun: 'photos' },
  text: {
    files: courseFiles(import.meta.glob('/src/lessons/*.json', { eager: true, import: 'default' })),
    code: () => import('virtual:didactics/code-text').then((m) => m.default),
  },
});
