// A lesson's home test box: one or two of the numbered home tests, collapsed
// by default so a reader in bed can skip it without losing the story.
// { "type": "diagram", "id": "home-test", "caption": "…", "options": { "tests": [2] } }

import { el } from 'didactics/dom';
import type { Options } from 'didactics/figure';
import { homeTest } from '../home-tests';

const testsOf = (o: Options | undefined) => ((o?.tests ?? []) as number[]);

export function homeTestStill(_ctx: unknown, _goal?: string, options?: Options): { node: HTMLElement } {
  const tests = testsOf(options).map(homeTest).filter((t) => !!t);
  const node = el('details.home-test', {},
    el('summary', {}, `At home: ${tests.map((t) => `test ${t.n}, ${t.title.toLowerCase()}`).join(', and ')}`),
    ...tests.map((t) => el('div', {},
      el('p', {}, el('strong', {}, `${t.n}. ${t.title}`), ` (${t.time}). ${t.how}`),
      el('p', {}, t.tells),
      t.safety ? el('p.home-safety', {}, t.safety) : null)),
    el('p.fig-note', {}, el('a', { href: '#/home-tests' }, 'All the home tests and the kit')));
  return { node };
}

/** Problems with the options: tests that do not exist. */
export const homeTestProblems = (o: Options | undefined): string[] => {
  const ns = testsOf(o);
  if (!ns.length) return ['names no home tests'];
  return ns.filter((n) => !homeTest(n)).map((n) => `no home test ${n}`);
};

Object.assign(homeTestStill, { options: homeTestProblems });
