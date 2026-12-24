import 'didactics/styles/kit.css';
import './game/styles/app.css';
import './styles/tokens.css';
import { courseFiles } from 'didactics/course';
import { defineCourse } from 'didactics/app';
import { el } from 'didactics/dom';
import type { View } from 'didactics/router';
import encyclopedia from 'virtual:didactics/encyclopedia';
import { SITE_URL } from './asset';
import { makeBanner } from './banner';
import { FIGURES } from './figures';
import { prose } from './figures/kit';
import { arcadeView } from './game/views/arcade';
import { freeplayView } from './game/views/freeplay';
import { homeView } from './game/views/home';
import { learnView } from './game/views/learn';
import { practiceView, roundView } from './game/views/round';
import { settingsView } from './game/views/settings';
import { BRANCHES, LESSONS } from './lessons';
import { PHOTOS } from './photos';
import { PLATES } from './plates';
import type { CourseRelease } from 'didactics/release';
import course from '../course.json';

/** One of PatchMatch's pages, in a .pm box of its own so its styles stay inside it. */
const pm = (view: View): View => (root, ctx) => {
  const box = el('div.pm.pm-page');
  root.replaceChildren(box);
  return view(box, ctx);
};

defineCourse({
  release: course.release as CourseRelease,
  id: 'synthesizers',
  title: 'Synthesizers',
  subtitle: 'How a sound is built',
  mark: el('img', { src: 'icons/icon.svg', alt: '' }),
  hero: makeBanner,
  site: SITE_URL,
  lessons: LESSONS,
  branches: BRANCHES,
  welcome: el('div', {},
    el('p', {}, 'At heart, a synthesizer builds sound from a few simple pieces: something that vibrates, something that carves frequencies away, and something that shapes each note in time. As you read, you test classic mysteries of acoustics on a live built-in synth: why a clarinet and a flute differ on the same note, how a throat forms vowels, and why a bell with its start cut off suddenly sounds like a flute. Headphones help.'),
    el('p', {}, 'Outside the lessons, you also get the ', el('a', { href: '#/lab' }, 'Synth lab'), ', a full synth to play with a keyboard, and ', el('a', { href: '#/ear' }, 'PatchMatch'), ', an ear-training game where you match a target sound in as few turns of the knobs as you can.')),
  figures: FIGURES,
  fieldGuide: { plates: PLATES },
  prose,
  // "Lesson 3 of 17": the trunk's whole plan.
  lesson: { of: () => 17 },
  pages: [
    { path: '/lab', label: 'Synth lab', view: pm(freeplayView) },
    { path: '/ear', label: 'PatchMatch', view: pm(homeView) },
    { path: '/ear/stages', view: pm(learnView) },
    { path: '/ear/practice/:stage', view: pm(practiceView) },
    { path: '/ear/round/:key', view: pm(roundView) },
    { path: '/ear/round/:key/:puzzle', view: pm(roundView) },
    { path: '/ear/arcade', view: pm(arcadeView) },
    { path: '/ear/settings', view: pm(settingsView) },
  ],
  photos: {
    photos: PHOTOS,
    name: (p) => p.about,
  },
  settings: {
    about: el('p', {}, el('a', { href: '#/credits' }, 'Credits'), ': who took the photographs.'),
  },
  offline: { noun: 'photos' },
  menu: ['/home', '/lab', '/ear', '/review', '/encyclopedia', '/settings'],
  catalog: { href: '../' },
  encyclopedia: { data: encyclopedia, course: 'synthesizers' },
  text: {
    files: courseFiles(import.meta.glob('/src/lessons/*.json', { eager: true, import: 'default' })),
    code: () => import('virtual:didactics/code-text').then((m) => m.default),
  },
});
