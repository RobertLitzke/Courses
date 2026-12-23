// Lesson 2: what makes a formation legal, and what a personnel group calls
// for.
//
// `formation` is the formation builder: four receivers can each be moved on
// or off the line of scrimmage, by tapping the disc or its button. The board
// counts who is on the line, rings the eligible receivers, and says what
// the officials would call: fewer than seven on the line is an illegal
// formation, and an end with a teammate on the line outside him is covered
// and may not catch a forward pass.
//
// `personnel` picks an offensive personnel group (21, 12, 11, 10) and shows
// the defensive package that usually answers it: base 4-3, nickel or dime.

import { el, svg } from 'didactics/dom';
import { figure, frame, pills } from 'didactics/figure';
import { drawBoard } from 'playboard/draw';
import { playScene } from 'playboard/tilt';
import { eligible, onLine } from 'playboard/rules';
import { words } from '../../../../models/diagram-art/src/type';
import { COL } from './kit';
import { LINE, def, lineup, off } from './lineups';
import { fourThree } from '../plays/defense';
import type { PlayerDef } from 'playboard/play';

const VIEW = [-16, 16, -8, 3] as const;

/** The four players the builder moves: where each stands on the line and off it. */
const MOVERS = [
  { id: 'X', name: 'split end', on: [-14, -1], off: [-14, -2.2] },
  { id: 'Y', name: 'tight end', on: [5.4, -1], off: [6.3, -2.2] },
  { id: 'H', name: 'slot', on: [9.5, -1], off: [9.5, -2.2] },
  { id: 'Z', name: 'flanker', on: [14, -1], off: [14, -2.2] },
] as const;

export interface FormationState {
  [id: string]: boolean;
}

export const START: FormationState = { X: true, Y: true, H: false, Z: false };

export function formationPlayers(s: FormationState): PlayerDef[] {
  return [
    ...LINE(),
    ...MOVERS.map((m) => {
      const [x, y] = s[m.id] ? m.on : m.off;
      return off(m.id, m.id, x, y);
    }),
    off('QB', 'QB', 0, -5),
    off('RB', 'RB', 2.2, -5),
  ];
}

/** What the officials see: how many on the line, who may catch a pass, and what is wrong. */
export function judge(s: FormationState): { line: number; backs: number; eligible: string[]; covered: string[]; legal: boolean } {
  const players = formationPlayers(s);
  const play = lineup('formation', players);
  const el2 = eligible(play);
  const line = players.filter(onLine).length;
  const covered = MOVERS.filter((m) => !el2.has(m.id)).map((m) => m.id);
  return { line, backs: 11 - line, eligible: players.filter((p) => el2.has(p.id)).map((p) => p.id), covered, legal: line >= 7 };
}

/** A mover's letter with his position: "Y (tight end)". */
const named = (id: string) => {
  const m = MOVERS.find((x) => x.id === id);
  return m ? `${id} (${m.name})` : id;
};

const names = (ids: string[]) => (ids.length <= 1 ? ids.join('') : `${ids.slice(0, -1).join(', ')} and ${ids[ids.length - 1]}`);

export function sayFormation(s: FormationState): string {
  const j = judge(s);
  const head = `${j.line} on the line, ${j.backs} behind it.`;
  if (!j.legal) return `${head} Illegal formation: the rules need at least seven on the line, so this is a five-yard penalty before the play starts.`;
  const cover = j.covered.length ? ` ${names(j.covered.map(named))} ${j.covered.length > 1 ? 'are' : 'is'} covered: with a teammate on the line outside, ${j.covered.length > 1 ? 'they' : 'he'} may block but not catch a forward pass.` : '';
  return `${head} Legal. Eligible to catch a pass (ringed): ${names(j.eligible.filter((id) => id !== 'QB' && id !== 'RB').map(named))}, the quarterback and the running back.${cover}`;
}

export const formationFigure = figure(['rules'], (_ctx, t) => {
  const kept = (t.kept ?? {}) as { s?: FormationState; seen?: string[] };
  const s: FormationState = { ...START, ...(kept.s ?? {}) };
  const seen = new Set(kept.seen ?? []);
  const f = frame(32 * 12, 11 * 12, 4);
  const buttons = MOVERS.map((m) => {
    const b = el('button.btn.btn-ghost.btn-small', { type: 'button' }) as HTMLButtonElement;
    b.addEventListener('click', () => toggle(m.id));
    return { id: m.id, b };
  });
  const render = () => {
    const j = judge(s);
    drawBoard(f.svg, lineup('formation', formationPlayers(s), VIEW), 0, COL, { ringed: j.eligible, clock: false });
    f.readout.textContent = sayFormation(s);
    for (const { id, b } of buttons) {
      b.textContent = `${named(id)}: ${s[id] ? 'on' : 'off'} the line`;
      b.setAttribute('aria-pressed', String(s[id]));
    }
    if (!j.legal) seen.add('illegal');
    if (j.covered.length) seen.add('covered');
    if (seen.has('illegal') && seen.has('covered')) t.done();
  };
  const toggle = (id: string) => {
    if (!(id in s)) return;
    s[id] = !s[id];
    t.keep({ s, seen: [...seen] });
    render();
  };
  f.svg.addEventListener('click', (e) => {
    const g = (e.target as Element).closest('.pb-player');
    const id = g?.getAttribute('data-id');
    if (id) toggle(id);
  });
  f.svg.classList.add('pb-board', 'pb-tappable');
  f.controls.append(el('div.fig-row', {}, ...buttons.map((x) => x.b)));
  render();
  return f.node;
});

/** Offensive personnel groups and the defensive package that usually meets each. */
export const PERSONNEL = [
  {
    name: '21',
    offense: () => [off('SE', 'X', -14, -1), ...LINE(), off('TE', 'Y', 5.4, -1), off('FL', 'Z', 12, -2.2), off('QB', 'QB', 0, -2.4), off('FB', 'FB', 0, -4.6), off('TB', 'TB', 0, -7)],
    defense: fourThree,
    say: '21 personnel: two running backs, one tight end, so two wide receivers. The defense stays in its base 4-3: four linemen, three linebackers and four defensive backs, because a fullback in the backfield means a run is likely.',
  },
  {
    name: '12',
    offense: () => [off('SE', 'X', -14, -1), off('TE2', 'U', -5.4, -1), ...LINE(), off('TE', 'Y', 5.4, -1), off('FL', 'Z', 12, -2.2), off('QB', 'QB', 0, -2.4), off('TB', 'RB', 0, -6.5)],
    defense: () => fourThree().map((p) => (p.id === 'LE' ? { ...p, path: [[-6.6, 1, 0]] as PlayerDef['path'] } : p.id === 'W' ? { ...p, path: [[-5, 4.5, 0]] as PlayerDef['path'] } : p)),
    say: '12 personnel: one running back, two tight ends, two wide receivers. Tight ends block like linemen and catch like receivers, so the defense keeps its base 4-3, with the end on the left moved out to line up outside the second tight end.',
  },
  {
    name: '11',
    offense: () => [off('X', 'X', -14, -1), ...LINE(), off('Y', 'Y', 5.4, -1), off('H', 'H', 9.5, -2.2), off('Z', 'Z', 14, -2.2), off('QB', 'QB', 0, -5), off('RB', 'RB', 2.2, -5)],
    defense: () => [def('LE', 'E', -5, 1), def('DT1', 'T', -1.5, 1), def('DT2', 'T', 2.2, 1), def('RE', 'E', 6.6, 1), def('W', 'W', -2.5, 4.5), def('M', 'M', 2, 4.5), def('N', 'N', 9.5, 5), def('CL', 'C', -14, 7), def('CR', 'C', 14, 7), def('SS', '$', 6, 11), def('FS', 'F', -6, 12)],
    say: '11 personnel: one running back, one tight end, three wide receivers, the NFL\'s most common grouping. The defense answers with nickel: a fifth defensive back (N) replaces a linebacker so a defender as quick as the slot receiver can line up over him.',
  },
  {
    name: '10',
    offense: () => [off('X', 'X', -14, -1), ...LINE(), off('Z', 'Z', 14, -1), off('H', 'H', -9.5, -2.2), off('F', 'F', 9.5, -2.2), off('QB', 'QB', 0, -5), off('RB', 'RB', 2.2, -5)],
    defense: () => [def('LE', 'E', -5, 1), def('DT1', 'T', -1.5, 1), def('DT2', 'T', 2.2, 1), def('RE', 'E', 5, 1), def('M', 'M', 0, 4.5), def('D', 'D', -9.5, 5), def('N', 'N', 9.5, 5), def('CL', 'C', -14, 7), def('CR', 'C', 14, 7), def('SS', '$', 6, 12), def('FS', 'F', -6, 12)],
    say: '10 personnel: one running back, no tight end, four wide receivers. The defense goes to dime: a sixth defensive back (D) takes a second linebacker\'s place, leaving one linebacker in the middle.',
  },
] as const;

export const personnelFigure = figure(['pick'], (_ctx, t) => {
  const seen = new Set<number>((t.kept as number[] | undefined) ?? []);
  let i = 2;
  const board = () => lineup(PERSONNEL[i].name, [...PERSONNEL[i].offense(), ...PERSONNEL[i].defense()], [-16, 16, -8.5, 14.5]);
  // Ringed: the men who were not on the field in the group picked before.
  let changed: string[] = [];
  const scene = playScene(board(), COL, {
    h: 306, top: 34,
    marks: () => ({ ringed: changed }),
    notes: ({ view: v }) => {
      const [backs, ends] = [...PERSONNEL[i].name].map(Number);
      const count = (n: number, one: string) => `${n || 'no'} ${one}${n === 1 ? '' : 's'}`;
      const extra = board().players.filter((p) => p.id === 'N' || p.id === 'D').length;
      return [
        svg('rect', { x: 0, y: 0, width: v.w, height: 30, fill: '#1a2a30' }),
        words(10, 20, `${4 + extra} defensive backs`, { as: 'title', color: '#ffd9d2' }),
        words(390, 20, ['base defense', 'nickel: N came on', 'dime: N and D came on'][extra], { as: 'note', anchor: 'end' }),
        words(10, v.h - 27, `${count(backs, 'back')}, ${count(ends, 'tight end')}`, { as: 'title', color: '#cfe0ff' }),
        words(10, v.h - 10, `and ${5 - backs - ends} wide receivers`, { as: 'note' }),
      ];
    },
  });
  const f = frame({ drawing: scene.node, lines: 5 });
  const render = (n: number) => {
    if (n !== i) {
      // Told apart by the job, not the letters: a tight end is one whether he is TE or Y.
      const role = (id: string) => (({ TE: 'Y', SE: 'X', FL: 'Z', TB: 'RB' }) as Record<string, string>)[id] ?? id;
      const was = [...PERSONNEL[i].offense(), ...PERSONNEL[i].defense()].map((p) => p.side + role(p.id));
      i = n;
      changed = board().players.filter((p) => !was.includes(p.side + role(p.id))).map((p) => p.id);
    }
    const g = PERSONNEL[i];
    scene.draw(board(), 0);
    f.readout.textContent = g.say;
    seen.add(i);
    t.keep([...seen]);
    if (seen.size >= 3) t.done();
  };
  const p = pills('Personnel', { options: PERSONNEL.map((g) => g.name), value: 2, onInput: render, color: COL.offense });
  f.controls.append(p.node);
  render(2);
  return f.node;
});
