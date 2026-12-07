// The Home tests page (menu): the pocket kit, then the eleven home tests in
// order, each with how to do it, what it tells you and its safety note.

import { el } from 'didactics/dom';
import type { View } from 'didactics/router';
import { HOME_TESTS, KIT } from './home-tests';

export const homeTestsView: View = (root) => {
  root.replaceChildren(el('div.home-tests-page', {},
    el('h2', {}, 'Home tests'),
    el('p', {}, 'Eleven tests that need nothing more than a pocket kit. Each lesson says which ones it uses; the tray in every lesson runs the same tests on its stones.'),
    el('h3', {}, 'The kit'),
    el('ul', {}, ...KIT.map((k) => el('li', {}, k))),
    el('p', {}, 'No acid, no tasting and no tooth tests: vinegar does all the fizzing this course needs.'),
    ...HOME_TESTS.map((t) => el('section', {},
      el('h3', {}, `${t.n}. ${t.title}`),
      el('p', {}, el('em', {}, t.time), '. ', t.how),
      el('p', {}, t.tells),
      t.safety ? el('p', {}, el('strong', {}, 'Safety: '), t.safety) : null))));
};
