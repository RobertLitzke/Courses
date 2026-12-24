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
import type { CourseRelease } from 'didactics/release';
import course from '../course.json';

defineCourse({
  release: course.release as CourseRelease,
  id: 'old-weather',
  title: 'Old weather in the rocks',
  subtitle: 'A bridge between Clouds and Geology',
  mark: el('img', { src: 'icons/icon.svg', alt: '' }),
  hero: makeBanner,
  site: SITE_URL,
  lessons: LESSONS,
  branches: BRANCHES,
  welcome: el('div', {},
    el('p', {}, 'A storm leaves no skeleton behind, yet wind and rain move sand, soak soil, lift dust, and fill lakes with mud, and all of those end up locked in stone. Over four lessons, you learn how geologists read ancient wind and rain out of fossil dunes, buried soils, windblown silt, and striped lake beds, following the people who first figured out how to decode them.'),
    el('p', {},
      'Bridging Clouds and Geology, this short sequence assumes just one lesson from each: ', el('a', { href: '../clouds/#/lesson/local-sky' }, 'Local tricks: mountains, winter ice, and rare skies'), ' in Clouds (for rain shadows) and ', el('a', { href: '../geology/#/lesson/dunes' }, 'A desert turned to stone'), ' in Geology (for sorted sand and cross-beds). Everything else is explained as it comes up.')),
  figures: FIGURES,
  // The field guide's drawn plates (src/plates.ts).
  fieldGuide: { plates: PLATES },
  prose,
  // "Lesson 3 of 4".
  lesson: { of: () => TRUNK },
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
  encyclopedia: { data: encyclopedia, course: 'old-weather' },
  offline: { noun: 'photos' },
  text: {
    files: courseFiles(import.meta.glob('/src/lessons/*.json', { eager: true, import: 'default' })),
    code: () => import('virtual:didactics/code-text').then((m) => m.default),
  },
});
