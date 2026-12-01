import 'didactics/styles/kit.css';
import './styles/tokens.css';
import { courseFiles } from 'didactics/course';
import { defineCourse } from 'didactics/app';
import { el } from 'didactics/dom';
import encyclopedia from 'virtual:didactics/encyclopedia';
import { SITE_URL } from './asset';
import { FIGURES } from './figures';
import { prose } from './figures/kit';
import { BRANCHES, LESSONS } from './lessons';
import { PHOTOS } from './photos';
import { makeBanner } from './banner';
import type { CourseRelease } from 'didactics/release';
import course from '../course.json';

const photo = (lesson: string, title: string) => el('a', { href: `../photography/#/lesson/${lesson}` }, title);
const astro = (lesson: string, title: string) => el('a', { href: `../astronomy/#/lesson/${lesson}` }, title);

defineCourse({
  release: course.release as CourseRelease,
  id: 'big-zoom',
  title: 'The sky at 2000 mm',
  subtitle: 'A bridge between Photography and Astronomy',
  mark: el('img', { src: 'icons/icon.svg', alt: '' }),
  hero: makeBanner,
  site: SITE_URL,
  lessons: LESSONS,
  branches: BRANCHES,
  welcome: el('div', {},
    el('p', {}, 'At 2000 mm the P950 sees about one degree of sky, enough for a cratered Moon, a rising Moon or Jupiter and its four moons. In these four lessons we take the camera out at night and take again the pictures that changed astronomy: Galileo’s mountains on the Moon and his moons of Jupiter, the Moon illusion that has been argued over since Ptolemy, and star trails that record the Earth turning.'),
    el('p', {}, 'This is a bridge between two courses, and it assumes you have read four lessons in them: ',
      photo('shutter', 'Shutter speed, and everything that moves'), ' and ', photo('lens', 'The lens: 24 mm to 2000 mm'), ' in Out of Auto, and ',
      astro('shadows', 'Two shadows'), ' and ', astro('falling', 'The falling Moon'), ' in Astronomy. You need a tripod for most of it.')),
  figures: FIGURES,
  prose,
  lesson: { of: () => 4 },
  save: { units: 'metric', fixedUnits: true },
  photos: {
    photos: PHOTOS,
    name: (p) => p.about,
  },
  settings: {
    about: el('p', {}, el('a', { href: '#/credits' }, 'Credits'), ': who took the photographs.'),
  },
  catalog: { href: '../' },
  offline: { noun: 'photos' },
  encyclopedia: { data: encyclopedia, course: 'big-zoom' },
  text: {
    files: courseFiles(import.meta.glob('/src/lessons/*.json', { eager: true, import: 'default' })),
    code: () => import('virtual:didactics/code-text').then((m) => m.default),
  },
});
