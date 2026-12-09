// Episodes for the Android app (tools/audio-script.mjs, tools/audio-tags.mjs):
// every written lesson makes one, every course is in the index with its id,
// and a lesson that has audio tags speaks no paragraph that still points at
// the screen ("drag the slider"), unless a thread marked it "spoken".

import { describe, expect, it } from 'vitest';
import { allEpisodes } from '../../tools/audio-script.mjs';
import { proposeTags, untaggedPointers } from '../../tools/audio-tags.mjs';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(__dirname, '../..');

interface IndexLesson { id: string; minutes: number; hash: string; tagged: boolean }
interface IndexCourse { id: string; folder: string; lessons: IndexLesson[] }

describe('episode scripts', () => {
  const { courses, files } = allEpisodes() as { courses: IndexCourse[]; files: Map<string, string> };

  it('cover every course, each under its own id, with one script per episode', () => {
    const folders = readdirSync(join(root, 'courses')).filter((c) => existsSync(join(root, 'courses', c, 'course.json')));
    expect(courses.map((c) => c.folder).sort()).toEqual(folders.sort());
    expect(new Set(courses.map((c) => c.id)).size).toBe(courses.length);
    for (const c of courses) {
      expect(c.lessons.length, c.folder).toBeGreaterThan(0);
      for (const l of c.lessons) {
        expect(files.has(`${c.folder}/audio/${l.id}.json`), `${c.folder}/${l.id}`).toBe(true);
        expect(l.minutes, `${c.folder}/${l.id}`).toBeGreaterThan(0.5);
      }
    }
  });

  it('leave no markup for the voice to read', () => {
    for (const text of files.values()) {
      const e = JSON.parse(text) as { lesson: string; parts: { segments: { text: string }[] }[] };
      for (const s of e.parts.flatMap((p) => p.segments)) expect(s.text, e.lesson).not.toMatch(/\*\*|\[\[|\[\^|<\/?[a-z]/);
    }
  });
});

describe('a tagged lesson, and every lesson of a tagged course', () => {
  it('speaks no paragraph that points at the screen', () => {
    const problems: string[] = [];
    const status = JSON.parse(readFileSync(join(root, 'tools/lesson-status.json'), 'utf8')) as { courses: Record<string, { audio?: string }> };
    for (const c of readdirSync(join(root, 'courses'))) {
      const meta = join(root, 'courses', c, 'course.json');
      if (!existsSync(meta)) continue;
      const dir = join(root, 'courses', c, JSON.parse(readFileSync(meta, 'utf8')).lessons);
      for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) problems.push(...untaggedPointers(JSON.parse(readFileSync(join(dir, f), 'utf8')), status.courses[c]?.audio === 'tagged').map((p: string) => `${c}: ${p}`));
    }
    expect(problems).toEqual([]);
  });

  it('proposes tags for paragraphs that point at a figure', () => {
    const lesson = { id: 'x', parts: [{ title: 'One', blocks: [
      { type: 'text', text: 'Rivers carry sand to the sea.' },
      { type: 'text', text: 'Drag the slider to raise the flow. Watch how the bed changes.' },
      { type: 'interactive_diagram', id: 'flume', caption: 'A flume' },
      { type: 'text', text: 'The map showed two bands.' },
    ] }] };
    const p = proposeTags(lesson);
    expect(p.sure.map((x: { block: number }) => x.block)).toEqual([1]);
    expect(p.split.map((x: { block: number }) => x.block)).toEqual([3]);
  });
});
