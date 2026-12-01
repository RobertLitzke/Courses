import 'didactics/styles/kit.css';
import './styles/tokens.css';
import { courseFiles } from 'didactics/course';
import { defineCourse } from 'didactics/app';
import encyclopedia from 'virtual:didactics/encyclopedia';
import { el } from 'didactics/dom';
import { SITE_URL } from './asset';
import { FIGURES } from './figures';
import { prose } from './figures/kit';
import { LESSONS, TRUNK } from './lessons';
import { PHOTOS } from './photos';
import { makeBanner } from './banner';
import { emptySave, store } from './store';
import type { CourseRelease } from 'didactics/release';
import course from '../course.json';

/** A lesson in one of the two courses this bridge joins. */
const there = (folder: string, id: string, title: string) => el('a', { href: `../${folder}/#/lesson/${id}` }, title);

defineCourse({
  release: course.release as CourseRelease,
  id: 'sky-light',
  title: 'Light in the sky',
  subtitle: 'A bridge between Clouds and Astronomy',
  mark: el('img', { src: 'icons/icon.svg', alt: '' }),
  site: SITE_URL,
  lessons: LESSONS,
  hero: makeBanner,
  welcome: el('div', {},
    el('p', {}, 'This is a bridge: a short course that joins two others, Clouds and Astronomy. In it we explain the colours and shapes of light you can see by looking up: the blue sky, red sunsets and the green flash, halos and arcs around the Sun, rainbows, and stars that twinkle while planets do not.'),
    el('p', {}, 'It assumes four lessons. From Clouds: ', there('clouds', 'middle-sky', 'Sorting the sky in 30 seconds'), ' (the floors of the sky and measuring angles with your hand) and ', there('clouds', 'ice-realm', 'Tomorrow’s weather written high up'), ' (ice crystals and the 22° halo). From Astronomy: ', there('astronomy', 'spectra', 'What the stars are made of'), ' (the prism and the spectrum) and ', there('astronomy', 'colour', 'Why are there no green stars?'), ' (wavelength, colour and the white Sun). Nothing is locked; if you have not done them, the lessons say where to look back.')),
  figures: FIGURES,
  prose,
  lesson: { of: () => TRUNK },
  save: { store, empty: emptySave },
  photos: {
    photos: PHOTOS,
    name: (p) => p.about,
  },
  settings: {
    about: el('p', {}, el('a', { href: '#/credits' }, 'Credits'), ': who made the pictures.'),
  },
  catalog: { href: '../' },
  encyclopedia: { data: encyclopedia, course: 'sky-light' },
  offline: { noun: 'photos' },
  text: {
    files: courseFiles(import.meta.glob('/src/lessons/*.json', { eager: true, import: 'default' })),
    code: () => import('virtual:didactics/code-text').then((m) => m.default),
  },
});
