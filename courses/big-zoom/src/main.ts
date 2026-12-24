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
import { PLATES } from './plates';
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
    el('p', {}, 'Zoom the P950 out to 2000 mm and your frame narrows to about one degree of sky: tight enough for a cratered Moon, a rising Moon, or Jupiter flanked by its four bright moons. Over four night-sky lessons, you take that camera outside and remake the observations that changed astronomy, including Galileo’s mountains on the Moon and moons of Jupiter, the Moon illusion argued over since Ptolemy, and star trails capturing Earth’s spin.'),
    el('p', {}, 'These lessons link Out of Auto with Astronomy, building on ', photo('shutter', 'Shutter speed, and everything that moves'), ' and ', photo('lens', 'The lens: 24 mm to 2000 mm'), ' from the camera side, plus ', astro('shadows', 'Two shadows'), ' and ', astro('falling', 'The falling Moon'), ' from Astronomy. You will need a tripod for most of the shooting.')),
  figures: FIGURES,
  // The field guide's drawn plates (src/plates.ts).
  fieldGuide: { plates: PLATES },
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
