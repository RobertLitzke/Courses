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
import type { CourseRelease } from 'didactics/release';
import course from '../course.json';

const GEOLOGY = '../geology/#/lesson/';
const ECOLOGY = '../ecology/#/lesson/';

defineCourse({
  release: course.release as CourseRelease,
  id: 'shores',
  title: 'Shores that move',
  subtitle: 'A bridge between Geology and Ecology',
  mark: el('img', { src: 'icons/icon.svg', alt: '' }),
  hero: makeBanner,
  site: SITE_URL,
  lessons: LESSONS,
  branches: BRANCHES,
  welcome: el('div', {},
    el('p', {}, 'A short bridge between Geology and Ecology, in four lessons. Geology shows how an earthquake on a subduction zone lifts one stretch of coast and drops another in a few minutes; Ecology shows why the life of a rocky shore lies in bands, each at its own height above the tide. Here the two meet on the same shores: the bands as a ruler for sea level, what lives and dies on a shore that suddenly rises or sinks, how it comes back, and what the outer coast of Washington should expect next time.'),
    el('p', {}, 'The lessons assume three you have already read: Geology’s ',
      el('a', { href: `${GEOLOGY}barnacles` }, 'Barnacles above the tide'), ', and Ecology’s ',
      el('a', { href: `${ECOLOGY}seastar` }, 'The sea star experiment'), ' and ',
      el('a', { href: `${ECOLOGY}stripes` }, 'Stripes on the rocks'), '. They refer back to those lessons rather than teach them again.')),
  figures: FIGURES,
  prose,
  lesson: { of: () => LESSONS.length },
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
  encyclopedia: { data: encyclopedia, course: 'shores' },
  offline: { noun: 'photos' },
  text: {
    files: courseFiles(import.meta.glob('/src/lessons/*.json', { eager: true, import: 'default' })),
    code: () => import('virtual:didactics/code-text').then((m) => m.default),
  },
});
