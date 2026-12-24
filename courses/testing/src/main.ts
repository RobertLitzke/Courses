import 'didactics/styles/kit.css';
import './styles/tokens.css';
import { courseFiles } from 'didactics/course';
import { defineCourse } from 'didactics/app';
import { el } from 'didactics/dom';
import encyclopedia from 'virtual:didactics/encyclopedia';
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
  id: 'testing',
  title: 'Testing a theory',
  subtitle: 'A bridge between Philosophy and Astronomy',
  mark: el('img', { src: 'icons/icon.svg', alt: '' }),
  hero: makeBanner,
  site: SITE_URL,
  lessons: LESSONS,
  branches: BRANCHES,
  welcome: el('div', {},
    el('p', {}, 'Urbain Le Verrier made the same bet twice. When Uranus drifted off course, he kept Newton’s law and predicted an unseen planet; astronomers looked where he pointed and found Neptune. When Mercury drifted too, he made the same prediction, but the planet Vulcan was never there. This short course asks what separated a triumph from a dead end without the benefit of hindsight, tracing answers from Popper’s risky prediction to Lakatos’s research programmes across the 1919 eclipse, Pluto, and the dark matter we still cannot find.'),
    el('p', {}, 'Joining ', el('a', { href: '../philosophy/' }, 'Philosophy'), ' and ', el('a', { href: '../astronomy/' }, 'Astronomy'), ', the course assumes three prior lessons: Philosophy’s ', el('em', {}, 'Why do you expect the sun to rise tomorrow?'), ' (Hume and induction), plus Astronomy’s ', el('em', {}, 'A planet found with a pen'), ' and ', el('em', {}, 'The Sun bends starlight'), '. Read those first, or circle back whenever a lesson calls on them.')),
  figures: FIGURES,
  prose,
  fieldGuide: { plates: PLATES },
  lesson: { of: () => LESSONS.length },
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
  encyclopedia: { data: encyclopedia, course: 'testing' },
  text: {
    files: courseFiles(import.meta.glob('/src/lessons/*.json', { eager: true, import: 'default' })),
    code: () => import('virtual:didactics/code-text').then((m) => m.default),
  },
});
