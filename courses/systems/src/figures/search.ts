// Lesson D3, From crawl to suggestion: a crawler's frontier with and without
// a queue per host, the inverted index sharded by document, a trie of
// completions searched at query time or precomputed, and a workbench for
// serving suggestions as people type.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { count } from 'sysdiagram/numbers';
import { bar, board, boardParts, key, panel, type Way } from './board-art';
import { traffic, type Mover } from '../../../../models/diagram-art/src/traffic';
import { animate, COL, figure, guessFirst, named, pick, slider } from './kit';
import { compact } from './chat';
import { deep, LOOK, TONE } from './look';
import { buildTrie, complete, crawl, FRONTIERS, FRONTIER_NAMES, LiveCrawl, QUERY_LOG, scan, SEARCHES, suggestLoad, type SuggestChoices } from './search-model';

export * from './search-model';

const weight = (n: number) => Math.max(0, Math.min(1, (Math.log10(Math.max(n, 1)) - 4) / 2.5));

/** The crawler's crew. */
const FETCHERS = 200;

/** The query log as rows of letters in the order of the alphabet: each row draws only the letters no row above it has. */
const TRIE_ROWS = [...QUERY_LOG].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([q, n], i, all) => {
  const shared = Math.max(0, ...all.slice(0, i).map(([p]) => { let k = 0; while (k < q.length && p[k] === q[k]) k++; return k; }));
  return { q, n, from: shared, parent: shared ? all.findIndex(([p]) => p.startsWith(q.slice(0, shared))) : 0 };
});

export const FIGS = {
  // What the reader should feel: one slow door stops a whole crew when they all
  // take work from one list, because each fetcher sooner or later draws a link
  // to the big site and joins the line there. The guess is asked with the clock
  // stopped as the first links are handed out: a fifth of the crew already
  // stand at that door, and the rest are about to draw again. Goal 'polite'.
  'search-frontier': figure(['polite'], (ctx, t) => {
    const f = LOOK.frame(400, 322, 4);
    const [g, back] = [svg('g'), svg('g')];
    const crew = traffic();
    f.svg.append(back, crew.node, g);
    let design = 0;
    let share = 0.2;
    let open = false;
    let live = new LiveCrawl(FRONTIERS[design], FETCHERS, share);
    const [ACROSS, STEP, TOP] = [16, 11, 78];
    /** Rows run there and back, so a line shuffles up without anyone crossing it. */
    const seat = (x: number, i: number): [number, number] => {
      const row = Math.floor(i / ACROSS);
      const along = i % ACROSS;
      return [x + 7.5 + (row % 2 ? ACROSS - 1 - along : along) * STEP, TOP + 9 + row * STEP];
    };
    /** Where each one stands at the big site when nobody lines up: the first free place, kept until it leaves. */
    const stood = new Map<number, number>();
    const X = (v: number) => 104 + (Math.min(v, 5) / 5) * 270;
    redraw(back, panel(12, TOP, 181, 148), panel(207, TOP, 181, 148),
      LOOK.ink(12, 72, '999 other sites'), LOOK.ink(207, 72, 'The big site'));
    let settled = crawl('fifo', FETCHERS, share, 600);
    const say = () => {
      const r = settled;
      const rate = r.pages < 10 ? r.pages.toFixed(0) : count(r.pages);
      f.readout.textContent = FRONTIERS[design] === 'fifo'
        ? (share === 0 ? `With no link to the big site nobody lines up, and the crew fetches ${rate} pages a second.` : `One shared list: once settled, about ${rate} pages a second. Each fetcher who leaves the line draws a new link, and sooner or later that link leads back to the big site.`)
        : FRONTIERS[design] === 'perhost'
          ? `A list for each site: a fetcher takes a link only from a site that is ready, so nobody stands in line. ${rate} pages a second, and the big site never gets more than one request a second.`
          : `Nobody waits, and the crawl runs at ${rate} pages a second. The big site is asked ${r.bigRate.toFixed(0)} times a second, which looks like an attack.`;
      if (FRONTIERS[design] === 'perhost' && r.pages > 300) t.done();
    };
    const draw = () => {
      const line0 = live.fetchers.map((x, i) => ({ x, i })).filter(({ x }) => x.host === 0).sort((a, b) => a.x.start - b.x.start || a.i - b.i);
      const rank = new Map(line0.map(({ i }, k) => [i, k]));
      const rude = FRONTIERS[design] === 'none';
      if (rude) {
        for (const i of [...stood.keys()]) if (!rank.has(i)) stood.delete(i);
        const taken = new Set(stood.values());
        for (const i of rank.keys()) {
          if (stood.has(i)) continue;
          let k = 0;
          while (taken.has(k)) k++;
          taken.add(k);
          stood.set(i, k);
        }
      } else stood.clear();
      crew.draw(live.fetchers.map((x, i): Mover => {
        const k = rude ? stood.get(i) : rank.get(i);
        const [px, py] = k === undefined ? seat(12, i) : seat(207, k);
        return { key: i, x: px, y: py, from: [px, py], k: 0.9, color: x.start > live.now ? COL.busy : rude && k !== undefined ? COL.error : COL.request };
      }));
      const waiting = live.fetchers.filter((x) => x.start > live.now).length;
      const there = line0.length;
      const rate = live.rate();
      const parts: SVGElement[] = [
        LOOK.ink(12, 24, `${FETCHERS} fetchers`, { as: 'title' }), ...key(12, 46, `${FETCHERS - waiting} fetching`, COL.request), ...key(124, 46, `${waiting} waiting`, COL.busy),
        LOOK.soft(388, 72, rude ? `${there} at once` : 'one a second', { anchor: 'end' }),
      ];
      if (open) parts.push(LOOK.ink(388, 28, rate < 10 ? rate.toFixed(0) : count(rate), { as: 'figure', anchor: 'end', color: deep(rate > 300 ? 'answer' : 'busy') }), LOOK.soft(388, 46, 'pages a second', { anchor: 'end' }));
      else parts.push(LOOK.soft(388, 28, 'the first links are out', { anchor: 'end' }), LOOK.soft(388, 44, 'and the clock is stopped', { anchor: 'end' }));
      // What the big site feels, against the polite limit.
      const v = open ? settled.bigRate : 1;
      const over = v > 1.05;
      const off = v > 5;
      parts.push(LOOK.ink(12, 250, 'Requests a second to the big site'), svg('rect', { x: 104, y: 258, width: 284, height: 28, fill: '#ffffff', opacity: 0.42 }),
        ...bar(104, 261, off ? 284 : X(v) - 104, 22, over ? 'error' : 'request', v.toFixed(v < 10 ? 1 : 0), 388),
        ...(off ? [svg('path', { d: 'M330,286l8,-28', stroke: '#ffffff', 'stroke-width': 5 })] : []),
        line(X(1), 254, X(1), 290, COL.answer, 2, { 'stroke-dasharray': '5 4' }), LOOK.ink(X(1), 305, 'polite: 1', { anchor: 'middle', color: deep('answer') }));
      redraw(g, ...parts);
    };
    const again = () => {
      const kind = FRONTIERS[design];
      // The shared list is slow, and its rate settles only over a long crawl.
      settled = crawl(kind, FETCHERS, share, kind === 'fifo' && share > 0 ? 600 : 60);
      live = new LiveCrawl(kind, FETCHERS, share);
      draw();
      if (open) say();
    };
    const designs = named(pick(FRONTIER_NAMES, 0, (i) => { design = i; again(); }), 'Frontier:');
    const sh = slider('Links to the big site', 0, 0.6, 0.05, share, (v) => `${Math.round(v * 100)}%`, (v) => { share = v; again(); }, 'busy');
    f.controls.append(designs.node, sh.node);
    guessFirst(t, f, {
      ask: 'Each fetcher takes the next link from one shared list. Those drawn to the big site must wait their turn there; the others finish in half a second and draw again. A minute from now, what are most of the 200 doing?',
      // In the order of the rates once asked for, so a guess kept from then still gets its own verdict.
      options: ['Fetching, all over the web', 'Half fetching, half in line', 'Standing in line at the big site'],
      answer: 2,
      sliders: [sh],
      hidden: [designs.node],
      after: () => { open = true; say(); },
    });
    animate(f.svg, ctx, (dt) => {
      if (open) live.run(dt);
      draw();
    });
    draw();
    return f.node;
  }),

  'search-index': () => {
    const s = LOOK.still(400, 470);
    const parts: SVGElement[] = [LOOK.ink(12, 20, 'Each word leads to the documents that hold it', { as: 'title' }), LOOK.soft(12, 37, 'Document numbers, in order. Under them, what the disk holds:'), LOOK.soft(12, 52, 'the first number, then the gap to each next one.')];
    const words: [string, number[]][] = [['salmon', [3, 17, 18, 102, 4051]], ['seattle', [3, 9, 17, 88, 102]], ['weather', [9, 17, 40, 102, 977]]];
    const both = words[1][1].filter((d) => words[2][1].includes(d));
    words.forEach(([word, ids], i) => {
      const y = 64 + i * 50;
      const asked = i > 0;
      parts.push(LOOK.ink(12, y + 16, word, { as: 'name', color: deep('data') }));
      ids.forEach((d, k) => {
        const x = 78 + k * 57;
        const hit = asked && both.includes(d);
        parts.push(svg('rect', { x, y, width: 55, height: 23, fill: hit ? COL.answer : '#f7fafc', stroke: hit ? COL.answer : COL.data, 'stroke-width': 1.3 }),
          LOOK.ink(x + 27.5, y + 16, String(d), { anchor: 'middle', color: hit ? '#ffffff' : TONE.ink }),
          LOOK.soft(x + 27.5, y + 38, k ? `+${d - ids[k - 1]}` : String(d), { anchor: 'middle', color: deep('write') }));
      });
      parts.push(LOOK.soft(368, y + 16, '…'));
    });
    parts.push(svg('rect', { x: 12, y: 215, width: 11, height: 11, fill: COL.answer }), LOOK.ink(29, 225, `"seattle weather": in both lists, ${both.join(', ')}`), LOOK.soft(29, 241, 'found by walking the two lists side by side'));
    // Sharded by document, asked by scatter and gather.
    parts.push(LOOK.ink(12, 276, 'Split by document, so every shard is asked', { as: 'title' }));
    const xs = [56, 152, 248, 344];
    const ways: Way[] = xs.map((x, i) => ({ from: 'root', to: `s${i}`, color: 'request', weight: 0.08, via: [[200, 356], [x, 356]] }));
    parts.push(...boardParts([
      { id: 'root', kind: 'server', x: 200, y: 312, w: 60, name: 'Query root', sub: 'merges their top tens', words: 'right' },
      ...xs.map((x, i) => ({ id: `s${i}`, kind: 'store' as const, x, y: 396, w: 52, made: 'data' as const, name: `Docs ${i} to ${i + 1}B`, sub: 'its own top 10' })),
    ], ways));
    parts.push(LOOK.soft(12, 462, 'The answer waits for the slowest shard (lesson 9).'));
    redraw(s.svg, ...parts);
    return { node: s.node };
  },

  'search-trie': figure(['typed'], (_ctx, t) => {
    const f = LOOK.frame(400, 400, 3);
    const g = svg('g');
    f.svg.append(g);
    const root = buildTrie(QUERY_LOG, 3);
    const prefixes = ['s', 'se', 'sea', 'seat', 'seattle'];
    let at = 2;
    let pre = false;
    const seen = new Set<number>();
    const [CW, RH, TOP] = [15.6, 18.5, 62];
    const paint = () => {
      const p = prefixes[at];
      const r = pre ? complete(root, p) : scan(root, p);
      const hue = pre ? 'cache' : 'busy';
      const parts: SVGElement[] = [LOOK.ink(12, 28, String(r.visited), { as: 'figure', color: deep(hue) }), LOOK.ink(62, 19, 'nodes read'), LOOK.soft(62, 34, pre ? 'one for each letter typed' : 'the letters typed, then all below')];
      parts.push(...key(12, 52, 'typed', COL.request), ...(pre ? [] : key(76, 52, 'read as well', COL.busy)), LOOK.soft(388, 52, 'times asked a day', { anchor: 'end' }));
      // The trie: one square a letter, each row a query's own letters.
      TRIE_ROWS.forEach((row, i) => {
        const y = TOP + i * RH;
        if (row.from) {
          const x = 12 + (row.from - 0.5) * CW;
          parts.push(svg('path', { d: `M${x},${TOP + row.parent * RH + RH - 2}V${y + RH / 2}H${12 + row.from * CW}`, fill: 'none', stroke: TONE.soft, 'stroke-width': 1.3 }));
        }
        [...row.q].forEach((ch, k) => {
          if (k < row.from) return;
          const typed = p.startsWith(row.q.slice(0, k + 1));
          const read = !typed && !pre && row.q.startsWith(p);
          const x = 12 + k * CW;
          parts.push(svg('rect', { x: x + 0.6, y: y + 0.8, width: CW - 1.2, height: RH - 2.6, fill: typed ? COL.request : read ? COL.busy : '#f7fafc', 'fill-opacity': read ? 0.6 : 1, stroke: TONE.soft, 'stroke-width': 0.7 }));
          if (ch !== ' ') parts.push(LOOK.ink(x + CW / 2, y + 13, ch, { anchor: 'middle', color: typed ? '#ffffff' : TONE.ink }));
        });
        const best = r.top.some(([q]) => q === row.q);
        parts.push(LOOK.ink(388, y + 13, `${row.n}k`, { anchor: 'end', color: best ? deep('answer') : TONE.soft }));
        if (best) parts.push(svg('path', { d: `M352,${y + RH / 2}l-9,-5v10z`, fill: COL.answer }));
      });
      // The answers.
      const y0 = TOP + TRIE_ROWS.length * RH + 24;
      parts.push(svg('rect', { x: 12, y: y0 - 6, width: 376, height: 76, fill: '#f7fafc', 'fill-opacity': 0.8, stroke: COL.answer, 'stroke-width': 1.3 }));
      parts.push(LOOK.ink(22, y0 + 11, `Suggested for "${p}"`), LOOK.soft(378, y0 + 11, pre ? 'stored at its last letter' : 'picked from all that were read', { anchor: 'end' }));
      r.top.forEach(([q], i) => parts.push(LOOK.ink(22, y0 + 29 + i * 16, `${i + 1}. ${q}`, { color: deep('answer') })));
      redraw(g, ...parts);
      f.readout.textContent = `"${p}": ${pre ? `${r.visited} node${r.visited === 1 ? '' : 's'}, one for each letter, however many queries start this way` : `${r.visited} nodes. With a billion real queries, those under "s" alone would number hundreds of millions`}.`;
      if (pre) seen.add(at);
      if (seen.size >= 3) t.done();
    };
    const mode = named(pick(['Search the subtree', 'Top three stored at each node'], 0, (i) => { pre = i === 1; paint(); }), 'Design:');
    const typed = named(pick(prefixes, at, (i) => { at = i; paint(); }), 'Prefix:');
    f.controls.append(mode.node, typed.node);
    paint();
    return f.node;
  }),

  'search-bench': figure(['fast'], (_ctx, t) => {
    const f = LOOK.frame(400, 318, 3);
    const g = svg('g');
    f.svg.append(g);
    const o: SuggestChoices = { pause: false, edge: 'off', shard: 'letter' };
    const paint = () => {
      const L = suggestLoad(o);
      const X = (v: number) => (v / 800_000) * 376;
      const H = (v: number) => (v / 3) * 376;
      const small = L.origin < 400_000;
      const even = L.hot < 1.5;
      board(g, [
        { id: 'browser', kind: 'client', x: 42, y: 74, name: 'Browsers', sub: [compact(SEARCHES), 'searches/s'] },
        { id: 'edge', kind: 'cache', x: 146, y: 74, name: 'Edge cache', sub: o.edge === 'off' ? 'off' : `${Math.round(L.hit * 100)}% hits`, made: 'cache', faded: o.edge === 'off' },
        { id: 'suggest', kind: 'server', x: 250, y: 74, name: 'Suggest', sub: `${count(L.servers)} servers`, stack: true },
        { id: 'table', kind: 'store', x: 350, y: 74, name: 'Prefix table', words: 'above', sub: o.shard === 'letter' ? 'by letter' : 'by hash', made: 'data' },
        { id: 'logs', kind: 'worker', x: 250, y: 152, name: 'Daily build', sub: 'from the query logs', words: 'left' },
      ], [
        { from: 'browser', to: 'edge', color: 'request', weight: weight(L.requests), text: `${compact(L.requests)}/s`, at: [92, 52] },
        { from: 'edge', to: 'suggest', color: 'request', weight: weight(L.origin), text: `${compact(L.origin)}/s`, at: [198, 44] },
        { from: 'suggest', to: 'table', color: 'data', weight: 0.2 },
        { from: 'logs', to: 'table', color: 'write', weight: 0.05, via: [[350, 152]] },
      ],
      LOOK.ink(12, 192, 'Requests that reach the suggest servers'), LOOK.ink(388, 192, `${count(L.origin)} a second`, { anchor: 'end', color: deep(small ? 'answer' : 'busy') }),
      svg('rect', { x: 12, y: 198, width: 376, height: 22, fill: '#ffffff', opacity: 0.42 }),
      svg('rect', { x: 12, y: 198, width: X(L.origin), height: 22, fill: COL[small ? 'answer' : 'busy'] }),
      line(12 + X(400_000), 198, 12 + X(400_000), 224, TONE.ink, 1.6, { 'stroke-dasharray': '5 4' }), LOOK.soft(12 + X(400_000), 237, 'aim: under 400,000', { anchor: 'middle' }),
      LOOK.ink(12, 262, 'Load on the busiest shard'), LOOK.ink(388, 262, `${L.hot.toFixed(1)} times the average`, { anchor: 'end', color: deep(even ? 'answer' : 'busy') }),
      svg('rect', { x: 12, y: 268, width: 376, height: 22, fill: '#ffffff', opacity: 0.42 }),
      svg('rect', { x: 12, y: 268, width: H(L.hot), height: 22, fill: COL[even ? 'answer' : 'busy'] }),
      line(12 + H(1), 268, 12 + H(1), 294, TONE.ink, 1.6, { 'stroke-dasharray': '5 4' }), LOOK.soft(12 + H(1), 307, 'the average shard', { anchor: 'middle' }));
      f.readout.textContent = `Suggestions show in ${L.medianMs} ms at the median. Every shard is sized for the busiest one, so it takes ${count(L.servers)} servers.`;
      if (small && even) t.done();
    };
    const pause = named(pick(['Every keystroke', 'After a 100 ms pause'], 0, (i) => { o.pause = i === 1; paint(); }), 'Ask:');
    const edge = named(pick(['No edge cache', 'Cache prefixes of 1 to 3 letters', 'Cache the top million prefixes'], 0, (i) => { o.edge = (['off', 'short', 'top'] as const)[i]; paint(); }), 'Edge:');
    const shard = named(pick(['By first letter', 'By hash of the prefix'], 0, (i) => { o.shard = i === 0 ? 'letter' : 'hash'; paint(); }), 'Shard:');
    f.controls.append(pause.node, edge.node, shard.node);
    paint();
    return f.node;
  }),
};
