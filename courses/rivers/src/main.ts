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
  id: 'rivers',
  title: 'Rivers and the Salish Sea',
  subtitle: 'Why the water does what it does',
  mark: el('img', { src: 'icons/icon.svg', alt: '' }),
  hero: makeBanner,
  site: SITE_URL,
  lessons: LESSONS,
  branches: BRANCHES,
  welcome: el('div', {},
    el('p', {}, 'Rain lands on the Cascades and the Olympics, gathers into creeks and rivers, sinks into gravel, fills lakes, and empties into a saltwater fjord that rises and falls twice a day. Every lesson starts with something you can actually spot from a bank, bridge, or ferry in western Washington: a river running brown in November, a lake that dropped three meters in 1916, or a narrow pass where the current outruns any swimmer. From there, you work out the physics behind it.'),
    el('p', {}, 'Follow the water from mountain rain down to the beach on the main path, then branch out to the Columbia, Seattle’s waterworks, or heading into the field with a tide table. The focus stays on the water itself rather than what lives in it, with pointers to Clouds, Geology, and Astronomy whenever they already cover the backstory.')),
  figures: FIGURES,
  // The field guide's drawn plates (src/plates.ts).
  fieldGuide: { plates: PLATES },
  prose,
  // "Lesson 3 of 12": the trunk's whole plan.
  lesson: { of: () => TRUNK },
  save: { units: 'metric' },
  photos: {
    photos: PHOTOS,
    name: (p) => p.about,
  },
  settings: {
    units: { label: 'Distances in', imperial: 'Feet and miles', metric: 'Metres and kilometres' },
    about: el('p', {}, el('a', { href: '#/credits' }, 'Credits'), ': who took the photographs, and where the map reliefs come from.'),
  },
  catalog: { href: '../' },
  encyclopedia: { data: encyclopedia, course: 'rivers' },
  offline: { noun: 'photos and maps' },
  text: {
    files: courseFiles(import.meta.glob('/src/lessons/*.json', { eager: true, import: 'default' })),
    code: () => import('virtual:didactics/code-text').then((m) => m.default),
  },
});
