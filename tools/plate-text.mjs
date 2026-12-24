#!/usr/bin/env node
// Round trip for the Gemini copy edit of the short text every lesson has
// outside its body: the teaser shown at the end of the lesson before, and the
// title and lines on its field guide plate.
//
//   node tools/plate-text.mjs export <folder> [course ...]
//   node tools/plate-text.mjs import <file.json> [...]
//
// export writes files of up to 40 lessons, one course to a file, with the
// courses of under six lessons together in bridges.json. import puts back only
// the "tease", "title" and "keep" strings that changed, leaving every other
// byte of a lesson file as it was, and refuses a line that changed since.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PER_FILE = 40;
const [command, ...args] = process.argv.slice(2);
const fail = (msg) => {
  console.error(msg);
  process.exit(1);
};

const HOW_TO =
  'Copy edit only each lesson\'s "tease", "plateTitle" and "keep". "lesson" and "was" are there for context and checking; leave them as they are, ' +
  'and return the whole file in the same shape. ' +
  '"tease" is shown at the end of the lesson before this one: one to four sentences that open the question without giving the answer away. ' +
  'Keep the answer out, and never write "in the next lesson" or "in this lesson". ' +
  '"plateTitle" is a short label for a drawing in the field guide. "keep" holds the 2 to 4 lines worth remembering years later; ' +
  'each opens with a bold lead ("**Lower layers are older.**"). Keep the number of lines and the bold marks. ' +
  'Plain, direct prose in American spelling: no dashes as punctuation, no dramatic colons, no aphorisms, no showy verbs. ' +
  'Keep hedges, numbers and names as they are, and add no facts. Leave a line alone when it already reads well.';

const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const folderOf = (course) =>
  ['src/lessons', 'src/data/lessons'].map((d) => path.join(root, 'courses', course, d)).find((d) => fs.existsSync(d));

/** The strings of a lesson this tool edits. */
const textOf = (json) => ({
  ...(json.tease ? { tease: json.tease } : {}),
  ...(json.plate ? { plateTitle: json.plate.title, keep: json.plate.keep } : {}),
});

if (command === 'export') {
  const [folder, ...only] = args;
  if (!folder) fail('Name a folder, such as: node tools/plate-text.mjs export /tmp/plates');
  const courses = only.length ? only : fs.readdirSync(path.join(root, 'courses')).filter((c) => folderOf(c));
  const files = new Map();
  for (const course of courses) {
    const dir = folderOf(course) ?? fail(`No lessons folder in courses/${course}.`);
    const lessons = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith('.json'))
      .map((f) => ({ rel: path.relative(root, path.join(dir, f)), json: read(path.join(dir, f)) }))
      .filter(({ json }) => json.plate || json.tease)
      .sort((a, b) => (a.json.n ?? 999) - (b.json.n ?? 999))
      .map(({ rel, json }) => [rel, { lesson: json.title, ...textOf(json), was: textOf(json) }]);
    if (lessons.length < 6) {
      files.set('bridges', [...(files.get('bridges') ?? []), ...lessons]);
      continue;
    }
    const parts = Math.ceil(lessons.length / PER_FILE);
    const size = Math.ceil(lessons.length / parts);
    for (let i = 0; i < parts; i++) files.set(parts > 1 ? `${course}-${i + 1}` : course, lessons.slice(i * size, (i + 1) * size));
  }
  fs.mkdirSync(folder, { recursive: true });
  for (const [name, lessons] of files) {
    const out = { format: 'didactics-plate-text', version: 1, title: name, _howTo: HOW_TO, lessons: Object.fromEntries(lessons) };
    fs.writeFileSync(path.join(folder, `${name}.json`), JSON.stringify(out, null, 2) + '\n');
    console.log(`${name}.json: ${lessons.length} lessons`);
  }
} else if (command === 'import') {
  if (!args.length) fail('Name the revised files, such as: node tools/plate-text.mjs import rivers-revised.json');
  for (const arg of args) {
    const data = read(arg);
    if (data.format !== 'didactics-plate-text') fail(`${arg} is not a plate text file.`);
    let changed = 0;
    for (const [rel, entry] of Object.entries(data.lessons ?? {})) {
      const file = path.resolve(root, rel);
      if (!/^courses\/[\w-]+\/src\/(data\/)?lessons\/[\w-]+\.json$/.test(rel) || !fs.existsSync(file)) fail(`No lesson at ${rel}.`);
      let text = fs.readFileSync(file, 'utf8');
      const now = textOf(JSON.parse(text));
      const { was } = entry;
      if (entry.keep?.length !== now.keep?.length) fail(`${rel}: the number of lines to keep changed.`);
      const pairs = [
        ['tease', entry.tease, was.tease, now.tease],
        ['title', entry.plateTitle, was.plateTitle, now.plateTitle],
        ...(now.keep ?? []).map((line, i) => ['keep', entry.keep[i], was.keep[i], line]),
      ].filter(([, next, before]) => next !== before);
      for (const [key, next, before, live] of pairs) {
        if (typeof next !== 'string' || !next.trim()) fail(`${rel}: "${key}" should be text.`);
        if (live !== before) fail(`${rel}: "${key}" has changed here since the export; edit it by hand.`);
        // A tease comes before the plate; the plate's own strings after its key.
        const from = key === 'tease' ? text.indexOf('"tease"') : text.lastIndexOf('"plate"');
        const at = text.indexOf(JSON.stringify(before), from);
        if (from < 0 || at < 0) fail(`${rel}: could not find "${before}".`);
        text = text.slice(0, at) + JSON.stringify(next) + text.slice(at + JSON.stringify(before).length);
      }
      if (!pairs.length) continue;
      JSON.parse(text);
      fs.writeFileSync(file, text);
      changed++;
    }
    console.log(`${path.basename(arg)}: changed ${changed} of ${Object.keys(data.lessons ?? {}).length} lessons.`);
  }
} else {
  fail('Use: node tools/plate-text.mjs export <folder> [course ...] | import <file> [...]');
}
