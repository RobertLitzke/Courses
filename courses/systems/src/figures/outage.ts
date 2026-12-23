// Lesson 23, One command, four hours: how far one bad request reaches in one
// shared fleet, in cells and in shuffle shards; a data plane that keeps
// working when its control plane is down; and the dependency loop that kept
// Facebook's engineers from their own tools in October 2021.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { liveDiagram, statsLine, type LinkSpec, type PartSpec } from './diagram';
import { COL, figure, named, pick, tint } from './kit';
import { deep, LIT, LOOK, TONE } from './look';
import { trips } from './trips-art';

// ---------------------------------------------------------------------------
// Blast radius: one fleet, cells, shuffle shards. Drawn in outage-shards.ts.

export type Layout = 'fleet' | 'cells' | 'shuffle';

/** Servers in the drawing. */
export const SERVERS = 8;

/** n choose k. */
export function choose(n: number, k: number): number {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
}

/** Every pair of the 8 servers, in order: one customer each, 28 customers. */
export const PAIRS: readonly (readonly [number, number])[] = (() => {
  const out: [number, number][] = [];
  for (let a = 0; a < SERVERS; a++) for (let b = a + 1; b < SERVERS; b++) out.push([a, b]);
  return out;
})();

/** The servers customer `c` (0 to 27) uses under each layout. */
export function serversOf(layout: Layout, c: number): number[] {
  if (layout === 'fleet') return [...Array(SERVERS).keys()];
  if (layout === 'cells') {
    const cell = Math.floor(c / 7);
    return [cell * 2, cell * 2 + 1];
  }
  return [...PAIRS[c]];
}

export interface Blast {
  dead: Set<number>;
  /** Customers with no server left, with some gone, and untouched. */
  down: number;
  degraded: number;
  fine: number;
}

/**
 * Customer `poison` sends a request that crashes any server it reaches, and
 * its client retries on its other servers until every one it can reach is
 * down. Which servers die, and how the other customers fare.
 */
export function blast(layout: Layout, poison: number): Blast {
  const dead = new Set(serversOf(layout, poison));
  let down = 0;
  let degraded = 0;
  let fine = 0;
  for (let c = 0; c < PAIRS.length; c++) {
    const mine = serversOf(layout, c);
    const lost = mine.filter((s) => dead.has(s)).length;
    if (lost === mine.length) down++;
    else if (lost) degraded++;
    else fine++;
  }
  return { dead, down, degraded, fine };
}

// ---------------------------------------------------------------------------
// Static stability: a data plane that asks the control plane on every request,
// or one that keeps working from the last configuration it was given.

const ROW = [72, 188] as const;

const staticParts = (): PartSpec[] => [
  { id: 'users', kind: 'client', label: 'Users', x: 36, y: 130, rps: 60, timeoutMs: 230 },
  { id: 'lb', kind: 'lb', label: 'Balancer', x: 126, y: 130, health: true },
  { id: 'w1', kind: 'server', label: 'Server 1', x: 230, y: ROW[0], serviceMs: 15, servers: 4 },
  { id: 'w2', kind: 'server', label: 'Server 2', x: 230, y: ROW[1], serviceMs: 15, servers: 4 },
  { id: 'cp', kind: 'master', label: 'Control plane', x: 348, y: 130, serviceMs: 5, servers: 4 },
];

const staticLinks = (asks: boolean): LinkSpec[] => [
  { from: 'users', to: 'lb', ms: 30 },
  { from: 'lb', to: 'w1', ms: 20 },
  { from: 'lb', to: 'w2', ms: 20 },
  ...(asks
    ? [{ from: 'w1', to: 'cp', ms: 25, turn: 290 }, { from: 'w2', to: 'cp', ms: 25, turn: 290 }]
    : [{ from: 'cp', to: 'w1', ms: 25, turn: 290 }, { from: 'cp', to: 'w2', ms: 25, turn: 290 }]),
];

const staticFigure = figure(['static'], (ctx, t) => {
  let asks = true;
  let cpUp = true;
  let since = 9;
  let downAt = -1e9;
  const config = trips();
  const spec = () => ({ parts: staticParts().map((p) => (p.id === 'cp' ? { ...p, down: !cpUp } : p)), links: staticLinks(asks), seed: 3 });
  let last = performance.now();
  const d = liveDiagram(ctx, spec(), {
    w: 400, h: 236, tap: 'parts', lines: 4, warm: 1500, fixed: ['lb', 'w1', 'w2'],
    sub: (p) => (p.id !== 'cp' ? undefined : !cpUp ? { text: 'down', color: LIT.error } : asks ? 'asked each time' : 'sends its config'),
    onFrame: (sys) => {
      // A configuration goes out to both servers every few seconds, for as long as there is a control plane to send it.
      const dt = Math.min(0.05, (performance.now() - last) / 1000);
      last = performance.now();
      since += dt;
      if (!asks && cpUp && since > 2.4) {
        since = 0;
        for (const y of ROW) config.send([[325, 130], [290, 130], [290, y], [253, y]], LIT.leader);
      }
      config.step(dt);
      const head = cpUp ? 'Tap the control plane to fail it. ' : asks ? 'The control plane is down, so the servers cannot finish a request. Since then: ' : 'The control plane is down, and the servers work from the last config they were sent. ';
      // Counted from the moment it failed, so answers from before do not hide what follows.
      d.f.readout.textContent = head + statsLine(sys.stats(Math.max(60, Math.min(400, sys.now - downAt))));
    },
    onTap: ({ part, up }) => { if (part === 'cp') { cpUp = up; downAt = up ? -1e9 : d.sys.now; if (!up) config.clear(); check(); } },
  });
  d.f.svg.append(config.node);
  const check = () => { if (!asks && !cpUp) t.done(); };
  const design = named(pick(['Asks on every request', 'Uses its last config'], 0, (i) => { asks = i === 0; since = 9; downAt = -1e9; config.clear(); d.rebuild(spec()); check(); }), 'Servers:');
  d.f.controls.append(design.node);
  return d.f.node;
});

// ---------------------------------------------------------------------------
// The dependency loop of 4 October 2021.

interface Dep { id: string; name: string; x: number; y: number; needs: string[]; any?: boolean; note: string }

/** What needs what, as Facebook's account of 4 October 2021 describes it (simplified). */
export const DEPS: readonly Dep[] = [
  { id: 'backbone', name: 'Backbone network', x: 200, y: 38, needs: [], note: 'the links between datacentres' },
  { id: 'dc', name: 'Datacentres', x: 68, y: 122, needs: ['backbone'], note: 'reachable only over the backbone' },
  { id: 'dns', name: 'DNS servers', x: 200, y: 122, needs: ['backbone'], note: 'withdraw their routes when they lose the datacentres' },
  { id: 'remote', name: 'Remote access', x: 332, y: 122, needs: ['backbone'], note: 'engineers\' way in to the network\'s routers' },
  { id: 'apps', name: 'Apps for users', x: 68, y: 226, needs: ['dc', 'dns'], note: 'Facebook, Instagram, WhatsApp' },
  { id: 'tools', name: 'Internal tools', x: 200, y: 226, needs: ['dc', 'dns'], note: 'the tools used to investigate outages' },
  { id: 'fix', name: 'Repair from a desk', x: 332, y: 226, needs: ['remote', 'tools'], note: 'how a network change is normally undone' },
  { id: 'site', name: 'Repair on site', x: 332, y: 296, needs: [], note: 'slow: secure buildings, hardware hard to change' },
];

/** Everything that stops when the parts in `failed` stop: a part fails if any part it needs has failed. */
export function fallout(failed: readonly string[]): Set<string> {
  const down = new Set(failed);
  for (let changed = true; changed;) {
    changed = false;
    for (const d of DEPS) {
      if (down.has(d.id) || !d.needs.length) continue;
      if (d.needs.some((n) => down.has(n))) {
        down.add(d.id);
        changed = true;
      }
    }
  }
  return down;
}

const loopFigure = figure(['loop'], (_ctx, t) => {
  const f = LOOK.frame(400, 326, 4);
  const g = svg('g');
  f.svg.append(g);
  const failed = new Set<string>();
  const at = (id: string) => DEPS.find((d) => d.id === id)!;
  const [BW, BH] = [122, 34];
  const paint = () => {
    const down = fallout([...failed]);
    const lines: { d: string; bad: boolean }[] = [];
    const heads: { x: number; y: number; turn: number; bad: boolean }[] = [];
    const up = (x: number, y0: number, y1: number, bad: boolean, head = true) => {
      lines.push({ d: `M${x},${y0}V${head ? y1 + 7 : y1}`, bad });
      if (head) heads.push({ x, y: y1, turn: 0, bad });
    };
    const [top, mid, low] = [at('backbone').y, at('dc').y, at('apps').y];
    // The three that need the backbone meet on one line under it.
    const cut = down.has('backbone');
    const bus = (top + mid) / 2 + 3;
    for (const id of ['dc', 'remote'] as const) lines.push({ d: `M${at(id).x},${mid - BH / 2}V${bus}H200`, bad: cut });
    up(200, mid - BH / 2, top + BH / 2 + 3, cut);
    // Apps and tools each need both the datacenters and DNS, so they share a line too.
    const both = (mid + low) / 2 + 3;
    const [dc, dns] = [down.has('dc'), down.has('dns')];
    lines.push({ d: `M68,${both}H200`, bad: dc || dns });
    for (const id of ['apps', 'tools'] as const) up(at(id).x, low - BH / 2, both, down.has(id), false);
    up(68, both, mid + BH / 2 + 3, dc);
    up(200, both, mid + BH / 2 + 3, dns);
    up(332, low - BH / 2, mid + BH / 2 + 3, down.has('remote'));
    // Repair needs the tools beside it: under both, where there is room for an arrow.
    const tools = down.has('tools');
    lines.push({ d: `M${332 - 40},${low + BH / 2}v16H200v-8`, bad: tools });
    heads.push({ x: 200, y: low + BH / 2 + 3, turn: 0, bad: tools });
    const color = (bad: boolean) => (bad ? COL.error : TONE.soft);
    const parts: SVGElement[] = [
      ...[...lines].sort((a, b) => Number(a.bad) - Number(b.bad)).map((l) => svg('path', { d: l.d, fill: 'none', stroke: color(l.bad), 'stroke-width': l.bad ? 2.6 : 1.3 })),
      ...heads.map((h) => svg('path', { d: 'M0,0L-5.5,10H5.5Z', transform: `translate(${h.x} ${h.y})`, fill: color(h.bad) })),
    ];
    for (const d of DEPS) {
      const bad = down.has(d.id);
      const [x, y] = [d.x - BW / 2, d.y - BH / 2];
      const only = d.id === 'site' && down.has('fix') && !bad;
      const box = svg('g', { style: 'cursor:pointer', role: 'button', 'aria-label': `${d.name}: tap to fail or restore` },
        svg('path', { d: `M${x + 3},${y + BH}h${BW}v${-BH + 3}h-3v${BH - 6}h${-BW + 3}Z`, fill: TONE.ink, opacity: 0.14 }),
        svg('rect', { x, y, width: BW, height: BH, fill: '#f7fafc' }),
        svg('rect', { x, y, width: BW, height: BH, fill: bad ? tint(COL.error, 0.14) : only ? tint(COL.answer, 0.16) : 'none', stroke: bad ? COL.error : only ? COL.answer : TONE.ink, 'stroke-width': failed.has(d.id) || only ? 2.8 : 1.3 }),
        LOOK.ink(d.x, d.y + 4.5, d.name, { anchor: 'middle', color: bad ? deep('error') : TONE.ink }));
      if (bad) box.append(svg('circle', { cx: x + BW - 4, cy: y + 1, r: 7.5, fill: COL.error }), svg('path', { d: `M${x + BW - 7},${y - 2}l6,6m0,-6l-6,6`, stroke: '#ffffff', 'stroke-width': 1.8 }));
      box.addEventListener('click', () => {
        if (failed.has(d.id)) failed.delete(d.id);
        else failed.add(d.id);
        paint();
        if (failed.has('backbone')) t.done();
      });
      parts.push(box);
    }
    parts.push(LOOK.soft(8, 292, 'An arrow points from a part to what it'), LOOK.soft(8, 307, 'needs. Tap a part to fail it.'));
    redraw(g, ...parts);
    if (!failed.size) f.readout.textContent = 'Everything is running. Tap the backbone network to cut it, as the command of 4 October 2021 did.';
    else {
      const names = DEPS.filter((d) => down.has(d.id)).map((d) => (d.id === 'dns' ? d.name : d.name.toLowerCase()));
      const stuck = down.has('fix') && !down.has('site') ? ' The only way left to undo the change is to go to the buildings.' : '';
      f.readout.textContent = `Down: ${names.join(', ')}.${stuck}`;
    }
  };
  paint();
  return f.node;
});

export const FIGS = {
  'outage-static': staticFigure,
  'outage-loop': loopFigure,
};
