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
    el('p', {}, 'Wire up a 555 timer chip, a capacitor, a few resistors, and a speaker, and you have the first two stages of a synthesizer: an oscillator and a filter, with pitch steered by the voltage on one of the chip’s pins. Every circuit in this bridge course runs live in simulation, so the waveform on the scope matches the sound you hear.'),
    el('p', {}, 'You will get the most out of it after two lessons from ', el('a', { href: '../electronics/' }, 'Circuitry'), ' (', el('em', {}, 'Things that take time'), ' for capacitors, RC timing, and filters, plus ', el('em', {}, 'A small current steering a big one'), ' for transistor switches and the blinker) and two from ', el('a', { href: '../synthesizers/' }, 'Synthesizers'), ' (', el('em', {}, 'The clarinet and the flute'), ' for harmonics and wave shapes, plus ', el('em', {}, 'The buzz in your throat'), ' for the filter). Rather than re-teaching those ideas, the lessons pick up right where they leave off.')),
  figures: FIGURES,
  // The field guide's drawn plates (src/plates.ts).
  fieldGuide: { plates: PLATES },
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
