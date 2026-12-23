// Reads a list and gives every figure in it a key.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const HERE = dirname(fileURLToPath(import.meta.url));
export const AFTER = resolve(HERE, '../..');
export const BEFORE = resolve(process.env.BEFORE ?? resolve(AFTER, '../before'));

export function readList(name) {
  const list = JSON.parse(readFileSync(resolve(HERE, `lists/${name}.json`), 'utf8'));
  list.courses = Object.fromEntries([...new Set(list.items.map((x) => x.course))].map((c) => [c, JSON.parse(readFileSync(`${AFTER}/courses/${c}/course.json`, 'utf8')).title]));
  for (const x of list.items) x.key ??= `${x.lesson}-${x.id}${x.nth ? `-${x.nth + 1}` : ''}`;
  return list;
}
