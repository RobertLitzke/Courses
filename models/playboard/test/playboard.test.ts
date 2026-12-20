// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { at, ballAt, withVariant, type Play } from '../src/play';
import { eligible, playProblems } from '../src/rules';
import { boardFigure } from '../src/board';
import { emptyProgress } from 'didactics/progress';

globalThis.IntersectionObserver ??= class { observe() {} disconnect() {} } as unknown as typeof IntersectionObserver;

const line = (ids: string[], y = -1): Play['players'] => ids.map((id, i) => ({ id, side: 'offense', label: id, path: [[(i - (ids.length - 1) / 2) * 1.8, y, 0]] }));
const defense = (): Play['players'] => Array.from({ length: 11 }, (_, i) => ({ id: `D${i}`, side: 'defense' as const, label: 'X', path: [[(i - 5) * 2.5, 1 + (i % 3) * 3, 0]] as Play['players'][0]['path'] }));

const dive: Play = {
  id: 'dive', title: 'Test dive', duration: 3,
  players: [
    ...line(['LE', 'LT', 'LG', 'C', 'RG', 'RT', 'RE']),
    { id: 'QB', side: 'offense', label: 'QB', path: [[0, -2.4, 0], [0, -3.5, 0.5]] },
    { id: 'HB', side: 'offense', label: 'HB', path: [[0, -6, 0], [0.9, -1, 1], [1, 5, 2]] },
    { id: 'FB', side: 'offense', label: 'FB', path: [[-2, -5, 0]] },
    { id: 'FL', side: 'offense', label: 'Z', path: [[12, -2, 0], [12, 8, 1.5]] },
    ...defense(),
  ],
  ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 0.6, to: 'HB' }],
  beats: [{ t: 0, label: 'Set', text: 'Set.' }, { t: 0.6, label: 'Handoff', text: 'Handoff.' }],
  variants: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B', players: { HB: { path: [[0, -6, 0], [3, -1, 1], [5, 5, 2]] } } }],
  read: { t: 0.9, ask: 'Where?', options: ['Inside', 'Outside'], answer: { a: 0, b: 1 } },
};

describe('a play', () => {
  it('moves along its path and hands the ball on', () => {
    expect(at(dive.players.find((p) => p.id === 'HB')!.path, 0.5)).toEqual([0.45, -3.5]);
    expect(ballAt(dive, 0.05).air).toBeTruthy();
    expect(ballAt(dive, 0.3).holder).toBe('QB');
    expect(ballAt(dive, 1).holder).toBe('HB');
    expect(at(withVariant(dive, 'b').players.find((p) => p.id === 'HB')!.path, 2)).toEqual([5, 5]);
  });

  it('is legal, with the backs and the ends eligible', () => {
    expect(playProblems(dive)).toEqual([]);
    expect([...eligible(dive)].sort()).toEqual(['FB', 'FL', 'HB', 'LE', 'QB', 'RE']);
  });

  it('is caught when only six are on the line', () => {
    const six = { ...dive, players: dive.players.map((p) => (p.id === 'RE' ? { ...p, path: [[5.4, -3, 0]] as typeof p.path } : p)) };
    expect(playProblems(six).join()).toMatch(/only 6 on the line/);
  });

  it('runs as a figure, stops for the read and marks it', () => {
    const make = boardFigure({ plays: { dive }, colors: { offense: '#00f', defense: '#f00', ball: '#ff0', key: '#0ff', turf: '#0a0', turf2: '#0b0', chalk: '#fff', los: '#00f', first: '#ff0', space: '#ff8' } });
    let kept: unknown;
    const h = make({ save: emptyProgress('imperial'), closed: new AbortController().signal, score: () => {}, memo: { restored: false, keep: (s) => (kept = s) } }, 'read', { play: 'dive', variant: 'b' });
    const node = h.node;
    expect(node.querySelectorAll('.pb-player').length).toBe(22);
    const time = node.querySelector('input[type=range]:not(.fig-pills-input)') as HTMLInputElement;
    time.value = '2';
    time.dispatchEvent(new Event('input'));
    expect(node.querySelector('.fig-readout')!.textContent).toBe('Where?');
    expect(time.disabled).toBe(true);
    const chip = [...node.querySelectorAll('.pb-read button.chip')].find((b) => b.textContent === 'Outside') as HTMLButtonElement;
    chip.click();
    ([...node.querySelectorAll('.pb-read button')].find((b) => b.textContent === 'Lock it in') as HTMLButtonElement).click();
    expect(kept).toEqual({ reads: { b: 1 } });
    expect(node.querySelector('.fig-verdict.right')).toBeTruthy();
    expect(time.disabled).toBe(false);
  });

  it('names a play that exists', () => {
    const make = boardFigure({ plays: { dive }, colors: {} as never });
    expect(make.options!({ play: 'nope' })).toEqual(['no play "nope"']);
    expect(make.options!({ play: 'dive', variant: 'c' })).toEqual(['dive has no variant "c"']);
  });

  it('runs motion before the snap, from the scrubber\'s start', () => {
    const motion: Play = { ...dive, motion: 1, players: dive.players.map((p) => (p.id === 'FL' ? { ...p, path: [[16, -2, -1], [12, -2, 0], [12, 8, 1.5]] as typeof p.path } : p)) };
    expect(playProblems(motion)).toEqual([]);
    expect(playProblems({ ...motion, motion: 0.5 }).join()).toMatch(/FL moves before/);
    const make = boardFigure({ plays: { motion }, colors: { offense: '#00f', defense: '#f00', ball: '#ff0', key: '#0ff', turf: '#0a0', turf2: '#0b0', chalk: '#fff', los: '#00f', first: '#ff0', space: '#ff8' } });
    const h = make({ save: emptyProgress('imperial'), closed: new AbortController().signal, score: () => {}, memo: { restored: false, keep: () => {} } }, 'watch', { play: 'motion', noRead: true });
    const time = h.node.querySelector('input[type=range]:not(.fig-pills-input)') as HTMLInputElement;
    expect(time.min).toBe('-1');
    time.value = '-0.5';
    time.dispatchEvent(new Event('input'));
    expect(h.node.textContent).toMatch(/0.5 s before the snap/);
  });

  it('checks an old play by its own era\'s rules', () => {
    const wedge: Play = { ...dive, era: 1892, variants: undefined, read: undefined, players: dive.players.map((p) => (p.id === 'RE' ? { ...p, path: [[5.4, -3, 0]] as typeof p.path } : p)) };
    expect(playProblems(wedge)).toEqual([]);
    const pass = { ...wedge, ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 0.6, to: 'FL', air: 0.8 }] };
    expect(playProblems(pass).join()).toMatch(/before it was legal/);
  });
});
