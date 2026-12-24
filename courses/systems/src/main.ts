import 'didactics/styles/kit.css';
import './styles/tokens.css';
import './styles/drills.css';
import { courseFiles } from 'didactics/course';
import { defineCourse } from 'didactics/app';
import encyclopedia from 'virtual:didactics/encyclopedia';
import { el } from 'didactics/dom';
import { SITE_URL } from './asset';
import { makeBanner } from './banner';
import { FIGURES } from './figures';
import { prose } from './figures/kit';
import { drillsView } from './drills/view';
import { BRANCHES, LESSONS, TRUNK } from './lessons';
import { PHOTOS } from './photos';
import { PLATES } from './plates';
import type { CourseRelease } from 'didactics/release';
import course from '../course.json';

defineCourse({
  release: course.release as CourseRelease,
  id: 'systems',
  title: 'Systems at Scale',
  subtitle: 'How the big ones were built',
  mark: el('img', { src: 'icons/icon.svg', alt: '' }),
  hero: makeBanner,
  site: SITE_URL,
  lessons: LESSONS,
  branches: BRANCHES,
  welcome: el('div', {},
    el('p', {}, 'Every massive computer system began as a small one that hit a wall. A single-server website went down when a link on a popular page brought a flood of traffic; a database fell behind on writes; a cluster of a thousand cheap disks started losing a drive every day. Each lesson goes back to the engineers who met one of these limits, and the year, and works through the design they published: what the system had to do, the numbers that shaped it, the core data structure, the trade-offs, and how it behaves when parts fail.'),
    el('p', {}, 'The main timeline runs roughly from the late 1990s into the 2020s, with live figures where you can send requests, crank up the load, fail a server, or cut a link and watch what happens. Three branches spin off from there: one takes the same ideas to maps and places; the design studio starts from a blank page each time before comparing your solution against what a real team built; and the third follows the data behind machine-learning systems, from judging whether a new model is better to trusting labels, publishing a shared dataset, and stopping bad data before anyone reads it.'),
    el('p', {}, 'After the lessons come the ', el('a', { href: '#/drills' }, 'design drills'), ': eight open problems to work through on a blank page, each with the questions worth asking first, a live estimate of its numbers, what a complete design covers, and follow-up twists that test it.')),
  pages: [
    { path: '/drills', label: 'Drills', view: drillsView },
    { path: '/drills/:id', view: drillsView },
  ],
  figures: FIGURES,
  prose,
  // "Lesson 3 of 24": the trunk's whole plan.
  lesson: { of: () => TRUNK },
  save: { units: 'metric' },
  photos: {
    photos: PHOTOS,
    name: (p) => p.about,
  },
  settings: {
    about: el('p', {}, el('a', { href: '#/credits' }, 'Credits'), ': who took the photographs.'),
  },
  catalog: { href: '../' },
  encyclopedia: { data: encyclopedia, course: 'systems' },
  fieldGuide: { plates: PLATES },
  offline: { noun: 'photos' },
  text: {
    files: courseFiles(import.meta.glob('/src/lessons/*.json', { eager: true, import: 'default' })),
    code: () => import('virtual:didactics/code-text').then((m) => m.default),
  },
});
