// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { at, ballAt, withVariant, type Play } from '../src/play';
import { track } from '../src/motion';
import { eligible, playProblems } from '../src/rules';
import { boardFigure } from '../src/board';
import { drawBoard } from '../src/draw';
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
    const hb = dive.players.find((p) => p.id === 'HB')!.path;
    expect(at(hb, 1)).toEqual([0.9, -1]);
    const mid = at(hb, 0.5);
    expect(mid[1]).toBeGreaterThan(-6);
    expect(mid[1]).toBeLessThan(-1);
    expect(ballAt(dive, 0.05).air).toBeTruthy();
    expect(ballAt(dive, 0.3).holder).toBe('QB');
    expect(ballAt(dive, 1).holder).toBe('HB');
    expect(at(withVariant(dive, 'b').players.find((p) => p.id === 'HB')!.path, 2)).toEqual([5, 5]);
  });

  it('moves smoothly: no jump in speed at a key, a standstill at each end', () => {
    const hb = dive.players.find((p) => p.id === 'HB')!.path;
    const speed = (t: number) => { const a = at(hb, t - 0.005), b = at(hb, t + 0.005); return Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.01; };
    expect(Math.abs(speed(0.99) - speed(1.01))).toBeLessThan(0.3);
    expect(speed(0.006)).toBeLessThan(0.3);
    expect(speed(1.994)).toBeLessThan(0.3);
  });

  it('keeps players moving after their paths end, chasing the runner', () => {
    const run: Play = {
      ...dive,
      players: dive.players.map((p) => (p.id === 'D5' ? { ...p, path: [...p.path, [0, 2, 0.6]] as typeof p.path } : p)),
    };
    const moves = track(run);
    // A free defender, done with his path at 0.6 s, chases the runner once he has the ball.
    const d = (t: number) => moves.at('D5', t);
    const hb = (t: number) => moves.at('HB', t);
    const gap = (t: number) => Math.hypot(d(t)[0] - hb(t)[0], d(t)[1] - hb(t)[1]);
    expect(d(2.5)).not.toEqual(d(0.6));
    expect(gap(2.9)).toBeLessThan(1.6);
    // Before the handoff there is no runner to chase, so a defender with no path holds his spot.
    expect(moves.at('D0', 0.5)).toEqual(moves.at('D0', 0));
    expect(moves.at('D0', 2.9)).not.toEqual(moves.at('D0', 0));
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

  it('draws the goal line and end zone when the goal is in view', () => {
    const colors = { offense: '#00f', defense: '#f00', ball: '#ff0', key: '#0ff', turf: '#0a0', turf2: '#0b0', chalk: '#fff', los: '#00f', first: '#ff0', space: '#ff8' };
    const plain = document.createElementNS('http://www.w3.org/2000/svg', 'svg') as SVGSVGElement;
    drawBoard(plain, dive, 0, colors);
    expect(plain.querySelector('.pb-goal')).toBeNull();
    const near = document.createElementNS('http://www.w3.org/2000/svg', 'svg') as SVGSVGElement;
    drawBoard(near, { ...dive, goal: 6 }, 0, colors);
    expect(near.querySelector('.pb-goal')).toBeTruthy();
    expect(near.querySelector('.pb-endzone')).toBeTruthy();
    const back = document.createElementNS('http://www.w3.org/2000/svg', 'svg') as SVGSVGElement;
    drawBoard(back, { ...dive, ownGoal: -5 }, 0, colors);
    expect(back.querySelector('.pb-goal')).toBeTruthy();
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
