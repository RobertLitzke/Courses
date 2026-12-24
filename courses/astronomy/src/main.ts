import 'didactics/styles/kit.css';
import './styles/tokens.css';
import { courseFiles } from 'didactics/course';
import { courseStore, defineCourse } from 'didactics/app';
import { lessonView } from 'didactics/lesson';
import { el } from 'didactics/dom';
import encyclopedia from 'virtual:didactics/encyclopedia';
import { SITE_URL } from './asset';
import { FIGURES } from './figures';
import { prose } from './figures/kit';
import { BRANCHES, LESSONS } from './lessons';
import { PHOTOS } from './photos';
import { PLATES } from './plates';
import { makeBanner } from './banner';
import { GLOBE_PREVIEW } from './figures/globe-preview';
import globePreview from './previews/globe.json';
import type { AstroLesson } from './lessons';
import type { CourseRelease } from 'didactics/release';
import course from '../course.json';

// Previews of figures not yet in any lesson, reached only by link
// (#/preview/globe-preview), with a save of their own so nothing done there
// touches the course's progress.
const preview = courseStore('astronomy-preview', { units: 'metric', fixedUnits: true });

defineCourse({
  release: course.release as CourseRelease,
  id: 'astronomy',
  title: 'Astronomy',
  subtitle: 'How we found out',
  mark: el('img', { src: 'icons/icon.svg', alt: '' }),
  hero: makeBanner,
  site: SITE_URL,
  lessons: LESSONS,
  branches: BRANCHES,
  welcome: el('p', {}, 'Nobody has ever left the solar system, yet we know what distant stars are made of and when the universe began. This course retraces how people worked that out from pinpricks of light, taking up the real problems that stumped them along the way. The main path climbs from measuring the Earth to dating the cosmos, with branches into the giant planets, worlds around other stars, black holes, and the night sky over Puget Sound.'),
  figures: FIGURES,
  prose,
  pages: [{
    path: '/preview/:id',
    fullScreen: true,
    view: lessonView({ lessons: [globePreview as unknown as AstroLesson], figures: { ...FIGURES, ...GLOBE_PREVIEW }, store: preview.store, prose, home: '/home' }),
  }],
  // "Lesson 3 of 22": the trunk's whole plan.
  lesson: { of: () => 22 },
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
  encyclopedia: { data: encyclopedia, course: 'astronomy' },
  fieldGuide: { plates: PLATES },
  text: {
    files: courseFiles(import.meta.glob('/src/lessons/*.json', { eager: true, import: 'default' })),
    code: () => import('virtual:didactics/code-text').then((m) => m.default),
  },
});
