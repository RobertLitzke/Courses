import 'didactics/styles/kit.css';
import './styles/tokens.css';
import { courseFiles } from 'didactics/course';
import { defineCourse } from 'didactics/app';
import encyclopedia from 'virtual:didactics/encyclopedia';
import { el } from 'didactics/dom';
import { SITE_URL } from './asset';
import { FIGURES } from './figures';
import { prose } from './figures/kit';
import { BRANCHES, LESSONS, TRUNK } from './lessons';
import { PHOTOS } from './photos';
import { PLATES } from './plates';
import { makeBanner } from './banner';
import { emptySave, store } from './store';
import { verdictsView } from './verdicts-page';
import type { CourseRelease } from 'didactics/release';
import course from '../course.json';

defineCourse({
  release: course.release as CourseRelease,
  id: 'philosophy',
  title: 'Philosophy',
  subtitle: "What was Plato's Gig?",
  mark: el('img', { src: 'icons/icon.svg', alt: '' }),
  site: SITE_URL,
  lessons: LESSONS,
  branches: BRANCHES,
  hero: makeBanner,
  welcome: el('div', {},
    el('p', {}, 'Athens executed Socrates in 399 BC for refusing to stop asking questions. This course traces the debates he kicked off in roughly the order people wrestled with them, moving from Plato’s cave to whether a chatbot could feel pain. Real historical scenes anchor the lessons, while branches explore traditions outside Europe, political philosophy, and the classic puzzles and tools of the trade.'),
    el('p', {}, 'Before you read an argument, you often render a Verdict: a quick multiple-choice call, like whether you would use a ring of invisibility. Your choices are saved and stacked up against a 2020 survey of professional philosophers. Anytime you want, open the Verdicts page in the menu to review your answers, change your mind, and spot pairs that contradict each other.')),
  figures: FIGURES,
  prose,
  // "Lesson 3 of 25": the trunk's whole plan.
  lesson: { of: () => TRUNK },
  save: { store, empty: emptySave },
  pages: [{ path: '/verdicts', label: 'Verdicts', view: verdictsView }],
  photos: {
    photos: PHOTOS,
    name: (p) => p.about,
  },
  settings: {
    about: el('p', {}, el('a', { href: '#/credits' }, 'Credits'), ': who made the pictures.'),
  },
  catalog: { href: '../' },
  encyclopedia: { data: encyclopedia, course: 'philosophy' },
  // The field guide's drawn plates (src/plates.ts).
  fieldGuide: { plates: PLATES },
  offline: { noun: 'photos' },
  text: {
    files: courseFiles(import.meta.glob('/src/lessons/*.json', { eager: true, import: 'default' })),
    code: () => import('virtual:didactics/code-text').then((m) => m.default),
  },
});
