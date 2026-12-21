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

/** A lesson in one of the two courses this bridge joins. */
const there = (folder: string, id: string, title: string) => el('a', { href: `../${folder}/#/lesson/${id}` }, el('i', {}, title));

defineCourse({
  release: course.release as CourseRelease,
  id: 'rock-soil',
  title: 'From rock to soil',
  subtitle: "Where a garden's grains come from",
  mark: el('img', { src: 'icons/icon.svg', alt: '' }),
  hero: makeBanner,
  site: SITE_URL,
  lessons: LESSONS,
  branches: BRANCHES,
  welcome: el('div', {},
    el('p', {}, 'Every grain of sand, silt and clay in a garden bed was once part of a rock. In four lessons we follow it out of the rock: granite rotting along its cracks, feldspar turning into the clay that holds a soil’s nutrients, silt blown across eastern Washington onto the Palouse, and the hardpan and gravel the last ice sheet left under Puget Sound gardens.'),
    el('p', {}, 'This is a bridge between two courses, ',
      el('a', { href: '../geology/' }, 'Geology'), ' and ', el('a', { href: '../soil/' }, 'Dirt'),
      ', and it takes three of their lessons as read: Geology’s ', there('geology', 'dunes', 'A desert turned to stone'), ' (how wind and water sort grains) and ',
      there('geology', 'families', 'Fossils in the schist'), ' (the rock families, and the order minerals weather in), and Dirt’s ',
      there('soil', 'made-of', 'Inside a handful of soil'), ' (sand, silt and clay). Other lessons in both courses are named where they help.')),
  figures: FIGURES,
  prose,
  lesson: { of: () => 4 },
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
  encyclopedia: { data: encyclopedia, course: 'rock-soil' },
  offline: { noun: 'photos' },
  text: {
    files: courseFiles(import.meta.glob('/src/lessons/*.json', { eager: true, import: 'default' })),
    code: () => import('virtual:didactics/code-text').then((m) => m.default),
  },
});
