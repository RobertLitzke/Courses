// Writes docs/diagram-styles.md: the app's rules for diagrams and each
// course's own look, on one page. Nothing is written twice: the app's rules
// are a section of models/diagram-art/README.md, and a course's are the
// comment at the top of its figures' look.ts (art.ts in Rocks, kit.ts in
// football). Change them there, then run `npm run styles`.

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

/** The comment a file opens with, as Markdown: its first line, then its rules as a list. */
function rules(source) {
  const lines = [];
  for (const l of source.split('\n')) {
    if (!l.startsWith('//')) break;
    lines.push(l.replace(/^\/\/ ?/, ''));
  }
  const items = [];
  for (const l of lines) {
    if (/^(\d+\.|-) /.test(l)) items.push(l.replace(/^(\d+\.|-) /, ''));
    else if (!l.trim()) items.push('');
    else if (items.length && items.at(-1)) items[items.length - 1] += ` ${l.trim()}`;
    else items.push(l.trim());
  }
  const said = items.filter(Boolean);
  return { lead: said[0], list: said.slice(1) };
}

const courses = readdirSync(join(root, 'courses')).filter((c) => existsSync(join(root, 'courses', c, 'course.json'))).map((folder) => {
  const { title } = JSON.parse(read(`courses/${folder}/course.json`));
  const file = ['src/figures/look.ts', 'src/app/figures/look.ts', 'src/figures/art.ts', 'src/figures/kit.ts']
    .map((f) => `courses/${folder}/${f}`).find((f) => existsSync(join(root, f)) && /\b(look|style)\b/i.test(read(f).split('\n')[0]));
  return { folder, title, file };
});

const app = read('models/diagram-art/README.md').match(/## Rules for the whole app\n([\s\S]*?)(?=\n## |$)/)[1].trim();
const out = ['# Diagram styles', '', 'Made by `npm run styles`; edit the files it names, not this page.', '', '## The whole app', '', app, ''];
for (const c of courses.filter((x) => x.file).sort((a, b) => a.title.localeCompare(b.title))) {
  const source = read(c.file);
  const { lead, list } = rules(source);
  const ground = (key) => source.match(new RegExp(`${key}: \\['(#\\w+)', '(#\\w+)'\\]`))?.slice(1).join(' to ');
  const pair = [['light', ground('paper')], ['dark', ground('dusk')]].filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(', ');
  out.push(`## ${c.title}`, '', lead, '', ...list.map((l) => `- ${l}`), '', `${pair ? `Grounds: ${pair}. ` : ''}Kept in [${c.file}](../${c.file}).`, '');
}
const bare = courses.filter((x) => !x.file).map((x) => x.title);
if (bare.length) out.push('## Bridges', '', `A bridge has no look of its own: each figure takes the look of the course its subject comes from. (${bare.join(', ')}.)`, '');
writeFileSync(join(root, 'docs/diagram-styles.md'), out.join('\n'));
console.log(`Wrote docs/diagram-styles.md: ${courses.length - bare.length} looks, ${bare.length} courses without one.`);
