// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { System } from '../src/model';
import { panes } from '../src/block';
import { along, lane, road } from '../src/route';
import { systemView } from '../src/view';
import { progress, sequenceView } from '../src/sequence';
import { lineChart } from '../src/chart';

const colors = { ink: '#111111', soft: '#666666', paper: '#ffffff', request: '#2255aa', answer: '#22aa55', error: '#cc2222', busy: '#aa8822' };

describe('the system view', () => {
  it('draws each part and a mark for each message on a wire, and a tap fails a part', () => {
    const sys = new System({
      parts: [
        { id: 'c', kind: 'client', x: 40, y: 50, rps: 200 },
        { id: 'lb', kind: 'lb', x: 160, y: 50 },
        { id: 'a', kind: 'server', x: 280, y: 20 },
        { id: 'b', kind: 'db', x: 280, y: 80 },
      ],
      links: [
        { from: 'c', to: 'lb', ms: 20 },
        { from: 'lb', to: 'a', ms: 20 },
        { from: 'lb', to: 'b', ms: 20, bend: 10 },
      ],
      seed: 1,
    });
    const host = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    let tapped = '';
    const v = systemView(sys, host, { colors, tap: 'parts', onTap: (w) => (tapped = `${w.part}:${w.up}`) });
    sys.run(100);
    v.draw();
    expect(host.querySelectorAll('.mark').length).toBeGreaterThan(0);
    const parts = host.querySelectorAll('g[role=button]');
    expect(parts.length).toBe(3); // the client can't be tapped
    (parts[0] as SVGElement).dispatchEvent(new Event('click'));
    expect(tapped).toBe('lb:false');
    expect(sys.part('lb').up).toBe(false);
  });

  it('counts a queue: a square for each request waiting, and the number when there is no room', () => {
    const sys = new System({
      parts: [{ id: 'c', kind: 'client', x: 40, y: 50, rps: 0 }, { id: 's', kind: 'server', x: 200, y: 50, queue: 40 }],
      links: [{ from: 'c', to: 's', ms: 1 }],
    });
    const host = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const v = systemView(sys, host, { colors: { ...colors, dark: true } });
    const wait = sys.part('s').waiting;
    const line = (n: number) => { wait.length = 0; for (let i = 0; i < n; i++) wait.push({ key: i } as unknown as (typeof wait)[number]); };
    line(5);
    v.draw();
    expect(host.querySelectorAll('.traffic .mark').length).toBe(5);
    line(39);
    v.draw();
    expect(host.textContent).toContain('39 of 40');
    line(40);
    v.draw();
    expect(host.textContent).toContain('full, 40');
  });
});

describe('roads', () => {
  const box = (x: number, y: number) => ({ x, y, w: 40, h: 20 });
  it('turn once, square, or not at all', () => {
    expect(road(box(0, 0), box(100, 0))).toEqual([[20, 0], [80, 0]]);
    expect(road(box(0, 0), box(100, 50), 30)).toEqual([[20, 0], [30, 0], [30, 50], [80, 50]]);
    expect(road(box(0, 0), box(0, 100))).toEqual([[0, 10], [0, 90]]);
  });

  it('keep a lane on each side, square at the corners', () => {
    expect(lane([[0, 0], [10, 0], [10, 20]], 2)).toEqual([[0, -2], [12, -2], [12, 20]]);
    expect(along([[0, 0], [10, 0], [10, 10]], 0.75)).toEqual({ x: 10, y: 5, angle: 90, run: 0 });
    // Halfway round the corner a mark is halfway through its turn, inside the corner.
    const turn = along([[0, 0], [40, 0], [40, 40]], 0.5);
    expect(turn.angle).toBeCloseTo(45);
    expect(turn.x).toBeLessThan(40);
    expect(turn.y).toBeGreaterThan(0);
  });

  it('run at the pace the eye reads as motion, and a mark keeps its element from frame to frame', () => {
    const sys = new System({
      parts: [{ id: 'c', kind: 'client', x: 40, y: 50, rps: 100 }, { id: 's', kind: 'server', x: 226, y: 50 }],
      links: [{ from: 'c', to: 's', ms: 50 }], seed: 1,
    });
    const v = systemView(sys, document.createElementNS('http://www.w3.org/2000/svg', 'svg'), { colors });
    expect(v.pace).toBeCloseTo((280 * 50) / 140); // 140 units of road between their sides
    sys.run(40);
    v.draw();
    const mark = v.node.querySelector('.mark')!;
    const was = mark.getAttribute('transform');
    sys.run(1);
    v.draw();
    expect(v.node.contains(mark)).toBe(true);
    expect(mark.getAttribute('transform')).not.toBe(was);
  });

  it('every window fits on its machine', () => {
    for (const n of [1, 2, 4, 8, 16]) for (const [x, y, w, h] of panes(n, 46, 30)) {
      expect(x).toBeGreaterThan(-23);
      expect(x + w).toBeLessThan(23);
      expect(y + h).toBeLessThan(15);
      expect(Math.min(w, h)).toBeGreaterThan(3);
    }
  });
});

describe('the message timeline', () => {
  it('draws messages up to now, and a lost one stops half way', () => {
    expect(progress({ from: 'a', to: 'b', send: 10, arrive: 20 }, 15)).toBeCloseTo(0.5);
    expect(progress({ from: 'a', to: 'b', send: 10, arrive: 20, lost: true }, 30)).toBe(0.5);
    const host = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const v = sequenceView(host, { x: 0, y: 0, w: 300, h: 200, tMax: 100, lanes: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }], colors });
    v.draw([{ from: 'a', to: 'b', send: 10, arrive: 30, label: 'prepare' }], [{ lane: 'b', at: 30, text: 'ok' }], 50);
    expect(host.textContent).toContain('prepare');
    expect(v.laneX('b')).toBeGreaterThan(v.laneX('a'));
  });
});

describe('the line chart', () => {
  it('maps data to the drawing and clips at the top', () => {
    const host = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const c = lineChart(host, { x: 10, y: 10, w: 100, h: 50, xMax: 10, yMax: 5, colors: { ink: '#000', soft: '#666', grid: '#eee' } });
    expect(c.px(5)).toBe(60);
    expect(c.py(100)).toBe(10);
    c.draw([{ label: 'p99', color: '#f00', points: [[0, 1], [5, 2], [10, 9]] }]);
    expect(host.querySelectorAll('path').length).toBeGreaterThan(1);
  });
});
