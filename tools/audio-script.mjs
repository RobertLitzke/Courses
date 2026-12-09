// Episode scripts for the Courses Android app, which reads each lesson aloud
// with a voice on the phone and saves its figures for the lab page after.
// Every script is made from the lesson JSON and its audio tags by Didactics'
// episode(), so nothing here is committed: the site build writes
//
//   dist/<folder>/audio/<lesson>.json    one lesson's episode
//   dist/audio/index.json                every course's lessons in reading order,
//                                        with their lengths and script hashes
//
// The site's service worker leaves audio/ alone, so a reader on the web never
// downloads any of it; only the app fetches it.
//
//   npm run audio-script -- geology            every episode's length, and which lessons are tagged
//   npm run audio-script -- geology rift       one episode, as the voice will read it
//
// A course can keep respellings for the voice in courses/<folder>/audio/lexicon.json:
// { "Lemaître": "Lemetruh" }.

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { episode } from 'didactics/episode';
import { root, readJson } from './lib/course.mjs';

/** Minutes a lab takes, with Didactics' effort weights: 2 a live figure, half a still, 2 the check, and its figure text at 180 words a minute. */
function labMinutes(lesson) {
  let m = 0;
  let words = 0;
  for (const p of lesson.parts) {
    for (const b of p.blocks) {
      if (b.type === 'interactive_diagram' && b.lab !== false) m += 2;
      else if (b.type === 'diagram' && b.lab !== false) m += 0.5;
      else if (b.type === 'quiz') m += 2;
      else if (b.type === 'text' && b.audio === 'figure') words += b.text.split(/\s+/).length;
    }
  }
  return Math.round((m + words / 180) * 10) / 10;
}

/** What defineCourse calls the course, and where its lessons open, read from its main.ts. */
function courseCode(dir) {
  const src = ['src/main.ts', 'src/core/main.ts'].map((f) => join(dir, f)).filter(existsSync).map((f) => readFileSync(f, 'utf8')).join('\n');
  return {
    id: /^\s*id:\s*'([^']+)'/m.exec(src)?.[1],
    lessonPath: /lessonPath:\s*'([^']+)'/.exec(src)?.[1] ?? '/lesson',
  };
}

/** One course's lessons, written ones only, in their order. */
function courseLessons(dir, course) {
  const lessonDir = join(dir, course.lessons);
  return readdirSync(lessonDir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => readJson(join(lessonDir, f)))
    .filter((l) => !l.coming && l.parts?.length)
    .sort((a, b) => a.n - b.n);
}

const isTagged = (l) => l.parts.some((p) => p.blocks.some((b) => b.audio !== undefined || b.say !== undefined));

/** Every course's episodes: what the build writes, as { course rows, files by path }. */
export function allEpisodes() {
  const folders = readdirSync(join(root, 'courses')).filter((f) => existsSync(join(root, 'courses', f, 'course.json'))).sort();
  const courses = [];
  const files = new Map();
  for (const folder of folders) {
    const dir = join(root, 'courses', folder);
    const course = readJson(join(dir, 'course.json'));
    const { id, lessonPath } = courseCode(dir);
    if (!id) continue;
    const lexicon = readJson(join(dir, 'audio', 'lexicon.json'), {});
    const courseTagged = readJson(join(root, 'tools', 'lesson-status.json'), { courses: {} }).courses?.[folder]?.audio === 'tagged';
    const lessons = [];
    for (const l of courseLessons(dir, course)) {
      const e = episode(l, { course: id, courseTitle: course.title, lexicon });
      if (!e) continue;
      const text = `${JSON.stringify(e)}\n`;
      const hash = createHash('sha256').update(text).digest('hex').slice(0, 12);
      files.set(`${folder}/audio/${l.id}.json`, text);
      lessons.push({
        id: l.id,
        n: l.n,
        title: l.title,
        branch: l.branch,
        minutes: e.minutes,
        parts: e.parts.length,
        labMinutes: labMinutes(l),
        labs: e.lab.labs,
        figures: e.lab.figures,
        check: e.lab.check,
        tagged: courseTagged || isTagged(l),
        hash,
      });
    }
    courses.push({ id, folder, title: course.title, lessonPath, lessons });
  }
  return { courses, files };
}

/** Write every episode and the index into a built site. */
export function writeEpisodes(dist) {
  const { courses, files } = allEpisodes();
  for (const [path, text] of files) {
    const file = join(dist, path);
    mkdirSync(join(file, '..'), { recursive: true });
    writeFileSync(file, text);
  }
  mkdirSync(join(dist, 'audio'), { recursive: true });
  writeFileSync(join(dist, 'audio', 'index.json'), `${JSON.stringify({ format: 1, built: new Date().toISOString(), courses })}\n`);
  return { courses: courses.length, episodes: files.size };
}

// From the command line: a course's episodes, or one episode read out.
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [folder, lesson] = process.argv.slice(2);
  const { courses, files } = allEpisodes();
  const c = courses.find((x) => x.folder === folder);
  if (!c) {
    console.error(`usage: npm run audio-script -- <course folder> [lesson id]\ncourses: ${courses.map((x) => x.folder).join(', ')}`);
    process.exit(1);
  }
  if (lesson) {
    const text = files.get(`${folder}/audio/${lesson}.json`);
    if (!text) {
      console.error(`no episode for "${lesson}" in ${folder}`);
      process.exit(1);
    }
    const e = JSON.parse(text);
    console.log(`${e.title}: ${e.words} words, about ${e.minutes} min\n`);
    for (const p of e.parts) for (const s of p.segments) console.log(`[${s.kind}] ${s.text}\n`);
  } else {
    const total = c.lessons.reduce((m, l) => m + l.minutes, 0);
    console.log(`${c.title}: ${c.lessons.length} episodes, ${Math.round(total)} min (${c.lessons.filter((l) => l.tagged).length} tagged)\n`);
    for (const l of c.lessons) console.log(`${String(l.minutes).padStart(5)} min  lab ${String(l.labMinutes).padStart(4)} min  ${l.tagged ? 'tagged  ' : 'untagged'}  ${l.id}`);
  }
}
