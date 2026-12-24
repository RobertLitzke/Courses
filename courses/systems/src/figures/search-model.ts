// The search lesson's working: a crawl with and without a queue per host, a
// trie of completions, and the load of serving suggestions. search.ts draws
// them.

import { makeRng } from 'didactics/rng';

// ---------------------------------------------------------------------------
// The frontier.

export type Frontier = 'none' | 'fifo' | 'perhost';
export const FRONTIERS: readonly Frontier[] = ['fifo', 'perhost', 'none'];
export const FRONTIER_NAMES = ['One queue, polite', 'A queue per host', 'One queue, impolite'];

/** Seconds one fetch takes, and the least gap between two requests to one host. */
export const FETCH_S = 0.5;
export const POLITE_S = 1;
export const HOSTS = 1000;

export interface CrawlResult {
  /** Pages fetched a second. */
  pages: number;
  /** Requests a second to the biggest host. */
  bigRate: number;
  /** Share of fetcher time spent waiting for a host to allow another request. */
  waiting: number;
  /** URLs for the biggest host found but not yet fetched, piling up a second. */
  backlog: number;
}

/**
 * A crawl of `seconds`: `fetchers` fetchers, a stream of discovered URLs of
 * which `bigShare` belong to one big host and the rest are spread over 999
 * others. `fifo` takes URLs in order and waits when the host isn't ready;
 * `perhost` keeps a queue per host and takes the host that is ready soonest;
 * `none` ignores politeness.
 */
export function crawl(design: Frontier, fetchers: number, bigShare: number, seconds = 60, seed = 3): CrawlResult {
  const rng = makeRng(seed);
  const nextHost = () => (rng() < bigShare ? 0 : 1 + Math.floor(rng() * (HOSTS - 1)));
  const ready = new Float64Array(HOSTS);
  let pages = 0;
  let big = 0;
  let waitTime = 0;
  // Measured over the second half, once the crawl has settled.
  const counted = (end: number) => end > seconds / 2 && end <= seconds;
  const span = (a: number, b: number) => Math.max(0, Math.min(b, seconds) - Math.max(a, seconds / 2));
  if (design === 'perhost') {
    // Every host has URLs waiting, and the frontier hands out the host that is
    // ready soonest. With equal gaps that is a rotation through the hosts: a
    // heap of ready times, in effect, with every host taking its turn.
    const order = Array.from({ length: HOSTS }, (_, i) => i);
    let head = 0;
    const free = new Float64Array(fetchers);
    for (;;) {
      let f = 0;
      for (let i = 1; i < fetchers; i++) if (free[i] < free[f]) f = i;
      const now = free[f];
      if (now >= seconds) break;
      const h = order[head];
      head = (head + 1) % HOSTS;
      const start = Math.max(now, ready[h]);
      waitTime += span(now, start);
      ready[h] = start + POLITE_S;
      free[f] = start + FETCH_S;
      if (counted(start + FETCH_S)) {
        pages++;
        if (h === 0) big++;
      }
    }
    const rate = pages / (seconds / 2);
    return { pages: rate, bigRate: big / (seconds / 2), waiting: waitTime / (fetchers * (seconds / 2)), backlog: Math.max(0, rate * bigShare - big / (seconds / 2)) };
  }
  const free = new Float64Array(fetchers);
  for (;;) {
    let f = 0;
    for (let i = 1; i < fetchers; i++) if (free[i] < free[f]) f = i;
    const now = free[f];
    if (now >= seconds) break;
    const h = nextHost();
    const start = design === 'none' ? now : Math.max(now, ready[h]);
    waitTime += span(now, start);
    ready[h] = Math.max(ready[h], start) + (design === 'none' ? 0 : POLITE_S);
    free[f] = start + FETCH_S;
    if (counted(start + FETCH_S)) {
      pages++;
      if (h === 0) big++;
    }
  }
  const half = seconds / 2;
  return { pages: pages / half, bigRate: big / half, waiting: waitTime / (fetchers * half), backlog: 0 };
}

/** One fetcher, and the page it has now: which host (0 is the big site), and when its turn there starts and ends, s. */
export interface Fetcher { host: number; start: number; end: number }

/** The same crawl a moment at a time, to watch: every fetcher takes its first URL at 0. */
export class LiveCrawl {
  now = 0;
  /** When each page of the last few seconds was finished. */
  finished: number[] = [];
  readonly fetchers: Fetcher[];
  private ready = new Float64Array(HOSTS);
  private head = 0;
  private rng: () => number;
  constructor(private design: Frontier, fetchers: number, public bigShare: number, seed = 3) {
    this.rng = makeRng(seed);
    this.fetchers = Array.from({ length: fetchers }, () => this.take(0));
  }
  private take(at: number): Fetcher {
    const host = this.design === 'perhost' ? this.head++ % HOSTS : this.rng() < this.bigShare ? 0 : 1 + Math.floor(this.rng() * (HOSTS - 1));
    const start = this.design === 'none' ? at : Math.max(at, this.ready[host]);
    this.ready[host] = start + POLITE_S;
    return { host, start, end: start + FETCH_S };
  }
  run(dt: number): void {
    this.now += dt;
    for (;;) {
      let next = 0;
      this.fetchers.forEach((f, i) => { if (f.end < this.fetchers[next].end) next = i; });
      const at = this.fetchers[next].end;
      if (at > this.now) break;
      this.finished.push(at);
      this.fetchers[next] = this.take(at);
    }
    this.finished = this.finished.filter((t) => t > this.now - 4);
  }
  /** Pages finished a second, lately. */
  rate(): number {
    return this.finished.length / Math.max(FETCH_S, Math.min(4, Math.floor(this.now / FETCH_S) * FETCH_S));
  }
}

// ---------------------------------------------------------------------------
// The trie of completions.

export interface TrieNode {
  children: Map<string, TrieNode>;
  /** Times this exact query was asked, if it is one. */
  count: number;
  /** The best completions under this node, precomputed: query and count. */
  top: [string, number][];
}

/** A small query log: a day's counts, in thousands, for queries starting with "s". */
export const QUERY_LOG: readonly [string, number][] = [
  ['seattle weather', 900],
  ['seahawks', 850],
  ['seattle times', 700],
  ['seafood near me', 500],
  ['search engine', 400],
  ['sea level', 300],
  ['sears', 200],
  ['season tickets', 150],
  ['seattle zoo', 120],
  ['sean penn', 100],
  ['sentence', 90],
  ['seattle to portland', 80],
];

/** A trie of `log`, each node holding its `k` most asked completions. */
export function buildTrie(log: readonly (readonly [string, number])[], k = 3): TrieNode {
  const root: TrieNode = { children: new Map(), count: 0, top: [] };
  for (const [q, n] of log) {
    let node = root;
    for (const ch of q) {
      let next = node.children.get(ch);
      if (!next) node.children.set(ch, (next = { children: new Map(), count: 0, top: [] }));
      node = next;
    }
    node.count += n;
  }
  const fill = (node: TrieNode, prefix: string): [string, number][] => {
    const all: [string, number][] = node.count ? [[prefix, node.count]] : [];
    for (const [ch, child] of node.children) all.push(...fill(child, prefix + ch));
    all.sort((a, b) => b[1] - a[1]);
    node.top = all.slice(0, k);
    return all.slice(0, k);
  };
  fill(root, '');
  return root;
}

/** The node at the end of `prefix`, and how many nodes the walk touched. */
function walk(root: TrieNode, prefix: string): { node?: TrieNode; steps: number } {
  let node: TrieNode | undefined = root;
  let steps = 0;
  for (const ch of prefix) {
    node = node?.children.get(ch);
    steps++;
    if (!node) break;
  }
  return { node, steps };
}

/** Completions read from the node's stored list: touches one node per letter typed. */
export function complete(root: TrieNode, prefix: string): { top: [string, number][]; visited: number } {
  const { node, steps } = walk(root, prefix);
  return { top: node ? node.top : [], visited: steps };
}

/** Completions found by visiting every node under the prefix, as a design that stores nothing extra must. */
export function scan(root: TrieNode, prefix: string, k = 3): { top: [string, number][]; visited: number } {
  const { node, steps } = walk(root, prefix);
  if (!node) return { top: [], visited: steps };
  const found: [string, number][] = [];
  let visited = steps;
  const go = (n: TrieNode, p: string) => {
    if (n.count) found.push([p, n.count]);
    for (const [ch, c] of n.children) {
      visited++;
      go(c, p + ch);
    }
  };
  go(node, prefix);
  found.sort((a, b) => b[1] - a[1]);
  return { top: found.slice(0, k), visited };
}

// ---------------------------------------------------------------------------
// Serving suggestions.

export interface SuggestChoices {
  /** Send a request on every keystroke, or only after a pause in typing. */
  pause: boolean;
  edge: 'off' | 'short' | 'top';
  shard: 'letter' | 'hash';
}

export const SEARCHES = 100_000;
export const KEYS_PER_SEARCH = 8;
/** Lookups a second one suggestion server answers from its table in memory. */
export const LOOKUPS_PER_SERVER = 20_000;

export interface SuggestLoad {
  requests: number;
  hit: number;
  origin: number;
  /** Load on the busiest shard over the average. */
  hot: number;
  servers: number;
  /** Median time to show suggestions, ms. */
  medianMs: number;
}

/** Load for 100,000 searches a second, about 8 keystrokes each. */
export function suggestLoad(o: SuggestChoices): SuggestLoad {
  const requests = SEARCHES * (o.pause ? KEYS_PER_SEARCH / 2 : KEYS_PER_SEARCH);
  const hit = o.edge === 'off' ? 0 : o.edge === 'short' ? 3 / KEYS_PER_SEARCH : 0.7;
  const origin = requests * (1 - hit);
  // Queries starting with "s" are about 11% of English queries; with 26 shards by first letter that shard has ~2.9x the average.
  const hot = o.shard === 'letter' ? 2.9 : 1.1;
  const servers = Math.ceil((origin * hot) / LOOKUPS_PER_SERVER);
  return { requests, hit, origin, hot, servers, medianMs: Math.round(hit * 15 + (1 - hit) * 60) };
}
