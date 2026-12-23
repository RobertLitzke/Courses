// Reads a list and gives every figure in it a key.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const HERE = dirname(fileURLToPath(import.meta.url));
export const AFTER = resolve(HERE, '../..');
export const BEFORE = resolve(process.env.BEFORE ?? resolve(AFTER, '../before'));

export function readList(name) {
  const list = JSON.parse(readFileSync(resolve(HERE, `lists/${name}.json`), 'utf8'));
  // `include` gathers every list whose name starts with it, one course after another, each with its own intro and style.
  if (list.include) {
    const parts = readdirSync(resolve(HERE, 'lists')).filter((f) => f.startsWith(list.include)).map((f) => JSON.parse(readFileSync(resolve(HERE, 'lists', f), 'utf8')));
    const at = (p) => { const i = (list.order ?? []).indexOf(p.items[0].course); return i < 0 ? 99 : i; };
    parts.sort((a, b) => at(a) - at(b));
    list.items = parts.flatMap((p) => p.items);
    list.looks = Object.fromEntries(parts.map((p) => [p.items[0].course, { intro: p.intro, style: p.style }]));
  }
  list.courses = Object.fromEntries([...new Set(list.items.map((x) => x.course))].map((c) => [c, JSON.parse(readFileSync(`${AFTER}/courses/${c}/course.json`, 'utf8')).title]));
  for (const x of list.items) x.key ??= `${list.include ? `${x.course}-` : ''}${x.lesson}-${x.id}${x.nth ? `-${x.nth + 1}` : ''}`;
  return list;
}
