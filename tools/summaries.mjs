#!/usr/bin/env node
// Summary-only round trip for the Gemini copy edit, for lessons whose
// review-queue entry asks for "the summary only".
//
//   node tools/summaries.mjs export <course> [--out file.json] [--all]
//   node tools/summaries.mjs import <file.json>
//
// export writes each queued lesson's title, teaches line and summary, in
// course order (--all takes every written lesson, queued or not). import puts
// back only the "summary" arrays, leaving every other byte of each lesson file
// as it was, and lists the lessons it changed.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [command, arg, ...rest] = process.argv.slice(2);
const flag = (name) => {
  const i = rest.indexOf(name);
  return i < 0 ? undefined : rest[i + 1] ?? true;
};
const fail = (msg) => {
  console.error(msg);
  process.exit(1);
};

const HOW_TO =
  'Reword only each lesson\'s "summary". Title and teaches are there for context; leave them. ' +
  'A summary is the lesson\'s 3 or 4 main takeaways (2 to 5 allowed). Each point opens with a bold lead, ' +
  'a 3 to 8 word claim with a verb ending in a full stop inside the bold ("**Lower layers are older.**"), ' +
  'then one sentence of up to about 25 words. Principle first, a case only inside a sentence; each point ' +
  'stands alone; numbers only as reference values; keep any safety rule. Keep the number of points. ' +
  'Plain, direct prose in American spelling: no dashes as punctuation, no dramatic colons, no "exact same", ' +
  'no aphorisms or showy verbs, keep hedges as they are, and invent no facts.';

const SUMMARY = /^( *)"summary": \[\r?\n[\s\S]*?\r?\n\1\]/m;

if (command === 'export') {
  if (!arg) fail('Name a course folder, such as: node tools/summaries.mjs export geology');
  const dir = path.join(root, 'courses', arg);
  const lessonsDir = ['src/lessons', 'src/data/lessons'].map((d) => path.join(dir, d)).find((d) => fs.existsSync(d));
  if (!lessonsDir) fail(`No lessons folder in courses/${arg}.`);
  const queue = JSON.parse(fs.readFileSync(path.join(dir, 'tools/review-queue.json'), 'utf8'));
  const wanted = flag('--all')
    ? null
    : new Set(queue.filter((e) => e.lesson && /^the summary only/.test(e.what ?? '')).map((e) => e.lesson));
  const lessons = fs
    .readdirSync(lessonsDir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => ({ file: path.join(lessonsDir, f), json: JSON.parse(fs.readFileSync(path.join(lessonsDir, f), 'utf8')) }))
    .filter(({ json }) => Array.isArray(json.summary) && (!wanted || wanted.has(json.id)))
    .sort((a, b) => (a.json.n ?? 999) - (b.json.n ?? 999));
  const course = JSON.parse(fs.readFileSync(path.join(dir, 'course.json'), 'utf8'));
  const out = {
    format: 'didactics-summaries',
    version: 1,
    title: `${course.title ?? arg}, lesson summaries`,
    exported: new Date().toISOString(),
    _howTo: HOW_TO,
    lessons: Object.fromEntries(
      lessons.map(({ file, json }) => [
        path.relative(root, file),
        { title: json.title, teaches: json.teaches, summary: json.summary },
      ]),
    ),
  };
  const target = flag('--out') ?? `${arg}-summaries.json`;
  fs.mkdirSync(path.dirname(path.resolve(target)), { recursive: true });
  fs.writeFileSync(target, JSON.stringify(out, null, 2) + '\n');
  console.log(`Wrote ${lessons.length} summaries into ${target}.`);
} else if (command === 'import') {
  if (!arg) fail('Name the revised file, such as: node tools/summaries.mjs import geology-summaries-revised.json');
  const data = JSON.parse(fs.readFileSync(arg, 'utf8'));
  if (data.format !== 'didactics-summaries') fail('Not a summaries file.');
  let changed = 0;
  for (const [rel, entry] of Object.entries(data.lessons ?? {})) {
    const file = path.join(root, rel);
    if (!fs.existsSync(file)) fail(`No lesson at ${rel}.`);
    if (!Array.isArray(entry.summary) || !entry.summary.every((s) => typeof s === 'string' && s.trim()))
      fail(`${rel}: the summary must be a list of strings.`);
    const text = fs.readFileSync(file, 'utf8');
    const m = text.match(SUMMARY);
    if (!m) fail(`${rel}: no "summary" list found.`);
    const pad = m[1];
    const nl = m[0].includes('\r\n') ? '\r\n' : '\n';
    const body = entry.summary.map((s) => `${pad}  ${JSON.stringify(s)}`).join(',' + nl);
    const next = text.replace(SUMMARY, () => `${pad}"summary": [${nl}${body}${nl}${pad}]`);
    JSON.parse(next);
    if (next !== text) {
      fs.writeFileSync(file, next);
      console.log(`changed ${rel}`);
      changed++;
    }
  }
  console.log(`Changed ${changed} of ${Object.keys(data.lessons ?? {}).length} summaries.`);
} else {
  fail('Use: node tools/summaries.mjs export <course> [--out file] [--all] | import <file>');
}
