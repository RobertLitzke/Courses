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
    el('p', {}, 'A subduction earthquake can shove one stretch of coastline upward and drop another underwater in a few minutes, right where rocky-shore life arranges itself into strict bands by tidal height. Across four lessons joining Geology and Ecology, those worlds meet on the same beaches: using biological bands as a ruler for sea level, seeing what survives and what dies when the shore abruptly shifts, tracking how it recovers, and asking what Washington’s outer coast can expect next time.'),
    el('p', {}, 'These lessons pick up directly from three earlier ones: Geology’s ', el('a', { href: `${GEOLOGY}barnacles` }, 'Barnacles above the tide'), ', plus Ecology’s ', el('a', { href: `${ECOLOGY}seastar` }, 'The sea star experiment'), ' and ', el('a', { href: `${ECOLOGY}stripes` }, 'Stripes on the rocks'), '. They point back to those concepts rather than teaching them from scratch.')),
  figures: FIGURES,
  prose,
  fieldGuide: { plates: PLATES },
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
