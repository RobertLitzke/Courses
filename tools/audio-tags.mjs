// Proposes audio tags for a course's lessons, the first step in making them
// episodes for the Android app (Didactics README, "Inside the Android app").
// A paragraph about a figure ("drag the slider", "the orange arrows") is
// tagged "figure": left out of the episode and shown beside its figure on
// the lab page. The report sorts every untagged paragraph in a part with a
// figure into
//
//   sure     most of its sentences point at the screen: tag it
//   split    one or two sentences point at the screen in a paragraph that
//            is otherwise general: split it by hand, or give it a `say`
//   gap      a spoken paragraph that leans on the one just tagged ("This is
//            why..."): read it, and add a bridge ("audio": "only") if needed
//
//   npm run audio-tags -- geology            the report for a course
//   npm run audio-tags -- geology rift       one lesson
//   npm run audio-tags -- geology --write    tag the sure ones, keeping each file's layout
//
// It only proposes: a thread reads the report and the episode scripts
// (npm run audio-script) before the tags are committed.

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { formatJson } from 'didactics/course';
import { courseArg } from './lib/course.mjs';

/** Phrases that point at the screen: what a listener without it cannot follow. */
export const POINTER = /\b(drag (it|the|a)|dragging (it|the|a)|tap|tapping|click|clicking|sliders?|the dial|readout|the (diagram|figure|game|simulation|sim|animation|buttons?|explorer|lab)|try (setting|moving|dragging|it|this)|you can see|watch (how|as|what)|switch(ing)? (on|off)|press (the|a|play|start)|toggle|(see|shown|pictured|drawn|plotted) (here|below|above)|(diagram|figure|chart|map|graph|photo|picture|drawing|globe|plot) (below|above)|in the (diagram|figure|chart|graph|drawing|picture|photo)|(move|moving) the (dot|slider|sun|marker|handle|pin|cursor|point|plates?)|pick (one|a|the)|play the)\b/i;

/** Weaker pointers, often about a real map or photo in the story: they send a paragraph to "split", never "sure". */
export const MAYBE = /\b(the (chart|graph|map|photo|photograph|picture|drawing|plot|table)|on the (left|right))\b/i;

/** A colour or line style naming a drawn thing: "the orange arrows", "the dashed line". */
export const DRAWN = /\b(orange|blue|red|green|violet|purple|yellow|grey|gray|teal|pink|brown|black|white|gold|dashed|dotted|shaded|faint|bold|thick|thin)\s+(arrows?|lines?|dots?|bands?|curves?|bars?|circles?|shading|areas?|regions?|boxes|box|marks?|ticks?|outlines?|labels?|wedges?|triangles?|squares?)\b/i;

/** The start of a paragraph that leans on the one before it. */
const LEANS = /^(This|That|These|Those|It|So|Thus|Hence|Here|As (the|you|it)|Such)\b/;

const isFigure = (b) => ['interactive_diagram', 'diagram', 'quiz'].includes(b.type);
const sentences = (t) => t.replace(/\[\^[\w-]+\]/g, '').split(/(?<=[.!?])\s+(?=[A-Z"“(*\[])/).filter((s) => s.trim());
const pointsAt = (s) => POINTER.test(s) || DRAWN.test(s);
const mightPoint = (s) => pointsAt(s) || MAYBE.test(s);

/** The proposals for one lesson: { sure, split, gap }, each a list of { part, block, text, why }. */
export function proposeTags(lesson) {
  const out = { sure: [], split: [], gap: [] };
  lesson.parts.forEach((part, i) => {
    if (!part.blocks.some(isFigure)) return;
    let lastTagged = -2;
    part.blocks.forEach((b, j) => {
      if (b.type !== 'text') return;
      if (b.audio === 'figure') {
        lastTagged = j;
        return;
      }
      if (b.audio) return;
      const ss = sentences(b.text);
      const hits = ss.filter(pointsAt);
      const near = isFigure(part.blocks[j - 1] ?? {}) || isFigure(part.blocks[j + 1] ?? {});
      const share = ss.length ? hits.length / ss.length : 0;
      const where = { part: i, block: j, text: b.text };
      if (hits.length && (share >= 0.5 || (near && share >= 0.34))) {
        out.sure.push({ ...where, why: `${hits.length} of ${ss.length} sentences point at the screen${near ? ', next to a figure' : ''}` });
        lastTagged = j;
      } else if (ss.some(mightPoint)) {
        out.split.push({ ...where, why: ss.filter(mightPoint).map((s) => `"${s.trim()}"`).join(' ') });
      } else if (lastTagged === j - 1 && LEANS.test(b.text.trim())) {
        out.gap.push({ ...where, why: 'follows a paragraph tagged figure' });
      }
    });
  });
  return out;
}

/**
 * Spoken paragraphs that still point at the screen, in a lesson that has tags
 * or in a course marked tagged (`courseTagged`, from tools/lesson-status.json
 * `audio: "tagged"`): the test's list.
 */
export function untaggedPointers(lesson, courseTagged = false) {
  const tagged = courseTagged || lesson.parts.some((p) => p.blocks.some((b) => b.audio !== undefined || b.say !== undefined));
  if (!tagged || lesson.audio === false || lesson.coming || !lesson.parts?.length) return [];
  const out = [];
  lesson.parts.forEach((p, i) => p.blocks.forEach((b, j) => {
    if (b.type !== 'text' || b.audio === 'figure' || b.audio === 'spoken') return;
    const spoken = b.say ?? b.text;
    const hit = sentences(spoken).find(pointsAt);
    if (hit) out.push(`${lesson.id}, part ${i + 1}, block ${j + 1}: "${hit.trim()}"`);
  }));
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { name, lessons: dir } = courseArg('usage: npm run audio-tags -- <course> [lesson] [--write]');
  const only = process.argv.slice(3).find((a) => !a.startsWith('--'));
  const write = process.argv.includes('--write');
  const files = readdirSync(dir).filter((f) => f.endsWith('.json'));
  const total = { sure: 0, split: 0, gap: 0 };
  for (const f of files) {
    const file = join(dir, f);
    const text = readFileSync(file, 'utf8');
    const lesson = JSON.parse(text);
    if (only && lesson.id !== only) continue;
    if (lesson.coming || !lesson.parts?.length) continue;
    const p = proposeTags(lesson);
    if (!p.sure.length && !p.split.length && !p.gap.length) continue;
    console.log(`\n## ${lesson.id}: ${lesson.title}`);
    for (const k of ['sure', 'split', 'gap']) {
      total[k] += p[k].length;
      for (const x of p[k]) console.log(`- ${k.padEnd(5)} part ${x.part + 1}, block ${x.block + 1}: ${x.why}\n    ${x.text.slice(0, 160)}${x.text.length > 160 ? '...' : ''}`);
    }
    if (write && p.sure.length) {
      for (const x of p.sure) lesson.parts[x.part].blocks[x.block].audio = 'figure';
      writeFileSync(file, formatJson(lesson, text));
    }
  }
  console.log(`\n${name}: ${total.sure} sure${write ? ' (tagged)' : ''}, ${total.split} to split, ${total.gap} gaps to read.`);
}
