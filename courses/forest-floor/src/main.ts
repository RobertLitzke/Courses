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
    el('p', {}, 'A bridge between two courses on this site, Dirt, a soil workbook, and Fungi, threads in the dark. Dirt says to feed a garden bed with compost and mulch; Fungi says how a fungus eats wood. These four lessons follow the fungi into the garden: what white rot and brown rot leave in the soil, who works in a compost heap, why fresh wood chips seem to take nitrogen and how they give it back, and where the dark, lasting part of the soil comes from.'),
    el('p', {}, 'The lessons take four others as read: in Dirt, ',
      elsewhere('soil', 'food-web', 'The living soil'), ' and ', elsewhere('soil', 'organic-matter', 'Organic matter and compost'),
      '; in Fungi, ', elsewhere('fungi', 'tips', 'Eating from the outside'), ' and ', elsewhere('fungi', 'rot', 'The gap in the coal'),
      '. Each gives no advice on eating any wild fungus.')),
  figures: FIGURES,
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
