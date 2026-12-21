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

defineCourse({
  release: course.release as CourseRelease,
  id: 'oscillator',
  title: 'Building an oscillator',
  subtitle: 'Circuitry meets Synthesizers',
  mark: el('img', { src: 'icons/icon.svg', alt: '' }),
  hero: makeBanner,
  site: SITE_URL,
  lessons: LESSONS,
  branches: BRANCHES,
  welcome: el('div', {},
    el('p', {}, 'A bridge between two courses. A 555 timer chip, a capacitor, a few resistors and a speaker make the first two parts of a synthesizer, the oscillator and the filter, and a voltage on one of the chip\'s pins turns the pitch for you. Every circuit here is simulated: what the scope shows is what you hear.'),
    el('p', {}, 'It assumes two lessons from each side: from ', el('a', { href: '../electronics/' }, 'Circuitry'), ', ', el('em', {}, 'Things that take time'), ' (capacitors, RC time and filters) and ', el('em', {}, 'A small current steering a big one'), ' (transistor switches and the blinker); from ', el('a', { href: '../synthesizers/' }, 'Synthesizers'), ', ', el('em', {}, 'The clarinet and the flute'), ' (harmonics and wave shapes) and ', el('em', {}, 'The buzz in your throat'), ' (the filter). The lessons refer back to them instead of teaching them again.')),
  figures: FIGURES,
  prose,
  lesson: { of: () => 4 },
  save: { units: 'metric' },
  photos: {
    photos: PHOTOS,
    name: (p) => p.about,
  },
  settings: {
    about: el('p', {}, el('a', { href: '#/credits' }, 'Credits'), ': who took the photographs.'),
  },
  catalog: { href: '../' },
  encyclopedia: { data: encyclopedia, course: 'oscillator' },
  offline: { noun: 'photos' },
  text: {
    files: courseFiles(import.meta.glob('/src/lessons/*.json', { eager: true, import: 'default' })),
    code: () => import('virtual:didactics/code-text').then((m) => m.default),
  },
});
