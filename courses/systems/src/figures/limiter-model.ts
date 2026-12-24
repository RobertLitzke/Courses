// The limiter lesson's working: four ways of counting requests against a
// limit, a token bucket, and the system that a noisy tenant floods.
// limiter.ts draws them.

import { System as SystemClass, type PartSpec, type LinkSpec, type System } from './diagram';

// ---------------------------------------------------------------------------
// Counting requests against a limit.

export type Algo = 'fixed' | 'log' | 'counter' | 'bucket';
export const ALGOS: readonly Algo[] = ['fixed', 'log', 'counter', 'bucket'];
export const ALGO_NAMES = ['Fixed window', 'Sliding log', 'Sliding counter', 'Token bucket'];

/** The limit in the figure: 100 a minute. */
export const LIMIT = 100;
export const WINDOW = 60;

/**
 * The requests a client sends in the figure, seconds from the start: one
 * every 3 s for three minutes, and two bursts of 90 that straddle the end of
 * the first minute, the pattern that gets twice the limit past fixed windows.
 */
export function burstyClient(): number[] {
  const out: number[] = [];
  for (let s = 0; s < 180; s += 3) out.push(s + 0.5);
  for (let i = 0; i < 90; i++) out.push(52 + (8 * i) / 90);
  for (let i = 0; i < 90; i++) out.push(60 + (8 * i) / 90);
  return out.sort((a, b) => a - b);
}

/**
 * Which requests (times in seconds, sorted) each algorithm lets through, for
 * a limit of `limit` per `window` seconds. The token bucket refills at
 * limit/window a second and holds at most `burst` tokens.
 */
export function admit(algo: Algo, times: readonly number[], limit = LIMIT, window = WINDOW, burst = 20): boolean[] {
  const out: boolean[] = [];
  if (algo === 'fixed') {
    const count = new Map<number, number>();
    for (const t of times) {
      const k = Math.floor(t / window);
      const c = count.get(k) ?? 0;
      out.push(c < limit);
      if (c < limit) count.set(k, c + 1);
    }
  } else if (algo === 'log') {
    const kept: number[] = [];
    for (const t of times) {
      while (kept.length && kept[0] <= t - window) kept.shift();
      const ok = kept.length < limit;
      if (ok) kept.push(t);
      out.push(ok);
    }
  } else if (algo === 'counter') {
    const count = new Map<number, number>();
    for (const t of times) {
      const k = Math.floor(t / window);
      const into = (t - k * window) / window;
      const est = (count.get(k - 1) ?? 0) * (1 - into) + (count.get(k) ?? 0);
      const ok = est < limit;
      if (ok) count.set(k, (count.get(k) ?? 0) + 1);
      out.push(ok);
    }
  } else {
    const rate = limit / window;
    let tokens = burst;
    let last = 0;
    for (const t of times) {
      tokens = Math.min(burst, tokens + (t - last) * rate);
      last = t;
      const ok = tokens >= 1;
      if (ok) tokens -= 1;
      out.push(ok);
    }
  }
  return out;
}

/** The most of `times` (sorted) that fall in any span of `span` seconds, and where that span starts. */
export function busiest(times: readonly number[], span = WINDOW): { count: number; from: number } {
  let best = { count: 0, from: 0 };
  let j = 0;
  for (let i = 0; i < times.length; i++) {
    while (times[i] - times[j] >= span) j++;
    if (i - j + 1 > best.count) best = { count: i - j + 1, from: times[j] };
  }
  return best;
}

/** A token bucket: `rate` tokens a second, at most `burst` held. Time in ms. */
export class Bucket {
  tokens: number;
  last = 0;
  constructor(public rate: number, public burst: number) {
    this.tokens = burst;
  }
  take(nowMs: number): boolean {
    this.tokens = Math.min(this.burst, this.tokens + ((nowMs - this.last) / 1000) * this.rate);
    this.last = nowMs;
    if (this.tokens >= 1) {
      this.tokens -= 1;
      return true;
    }
    return false;
  }
}

// ---------------------------------------------------------------------------
// The bench: two tenants share one API.

/** The noisy tenant's requests all use key 0, so a limiter can tell the tenants apart. */
export const TENANT_LIMIT = 80;
export const API_CAPACITY = 200;
export const MODES = ['No limiter', 'A bucket in each gateway', 'Shared buckets in Redis'] as const;

function benchSpec(mode: number, failOpen: boolean, aRate: number, hot: { g1?: (k: number) => boolean; g2?: (k: number) => boolean; redis?: (k: number) => boolean }): { parts: PartSpec[]; links: LinkSpec[]; seed: number } {
  const parts: PartSpec[] = [
    { id: 'A', kind: 'client', label: 'Tenant A', x: 32, y: 66, rps: aRate, keys: 1, timeoutMs: 2000 },
    { id: 'B', kind: 'client', label: 'Tenant B', x: 32, y: 206, rps: 40, keys: 1000, timeoutMs: 2000 },
    { id: 'lb', kind: 'lb', label: 'Balancer', x: 103, y: 136, serviceMs: 0.2, servers: 8 },
    { id: 'g1', kind: 'server', label: 'Gateway 1', x: 180, y: 66, serviceMs: 0.5, servers: 8, health: true, policy: mode === 1 ? { type: 'cache', hot: hot.g1 } : mode === 2 ? { type: 'failover' } : { type: 'spread' } },
    { id: 'g2', kind: 'server', label: 'Gateway 2', x: 180, y: 206, serviceMs: 0.5, servers: 8, health: true, policy: mode === 1 ? { type: 'cache', hot: hot.g2 } : mode === 2 ? { type: 'failover' } : { type: 'spread' } },
    { id: 'api', kind: 'server', label: 'API', x: 354, y: 136, w: 60, h: 36, serviceMs: 40, servers: 8, queue: 100 },
    { id: 'db', kind: 'db', label: 'Database', x: 354, y: 226, serviceMs: 4, servers: 8 },
  ];
  if (mode === 2) parts.push({ id: 'redis', kind: 'cache', label: 'Redis', x: 250, y: 136, serviceMs: 0.3, servers: 4, policy: { type: 'cache', hot: hot.redis } });
  const links: LinkSpec[] = [
    { from: 'A', to: 'lb', ms: 12, turn: 62 },
    { from: 'B', to: 'lb', ms: 12, turn: 62 },
    { from: 'lb', to: 'g1', ms: 6, turn: 144 },
    { from: 'lb', to: 'g2', ms: 6, turn: 144 },
  ];
  if (mode === 2) {
    links.push({ from: 'g1', to: 'redis', ms: 5 }, { from: 'g2', to: 'redis', ms: 5 }, { from: 'redis', to: 'api', ms: 5 });
    if (failOpen) links.push({ from: 'g1', to: 'api', ms: 9, via: [[302, 66], [302, 124]] }, { from: 'g2', to: 'api', ms: 9, via: [[302, 206], [302, 148]] });
  } else {
    links.push({ from: 'g1', to: 'api', ms: 9, turn: 216 }, { from: 'g2', to: 'api', ms: 9, turn: 216 });
  }
  links.push({ from: 'api', to: 'db', ms: 5 });
  return { parts, links, seed: 7 };
}

interface Tally {
  t: number;
  client: string;
  what: 'ok' | 'limited' | 'failed';
  ms: number;
}

/** "99th percentile 48 ms" from a list of latencies. */
const p99 = (ms: number[]) => {
  if (!ms.length) return NaN;
  const s = [...ms].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.ceil(0.99 * s.length) - 1)];
};

export interface BenchSummary {
  /** Tenant B's 99th percentile of good answers, ms, and the share of its requests that failed or were refused. */
  bP99: number;
  bBad: number;
  /** Tenant A's requests a second: served, refused with 429, failed. */
  aOk: number;
  aLimited: number;
  aFailed: number;
}

/**
 * The bench's system and its bookkeeping: which answers were a limiter's
 * 429s, kept apart from real answers and failures, per tenant.
 */
export class LimiterBench {
  mode = 0;
  failOpen = true;
  aRate = 60;
  tally: Tally[] = [];
  private flagged = false;
  private limited = new Set<string>();
  /** Where and when a refusal set off, so that it can be told from an answer all the way back. */
  private refused = new Set<string>();
  private buckets = {
    shared: [new Bucket(TENANT_LIMIT, 40), new Bucket(TENANT_LIMIT, 40)],
    g1: [new Bucket(TENANT_LIMIT / 2, 20), new Bucket(TENANT_LIMIT / 2, 20)],
    g2: [new Bucket(TENANT_LIMIT / 2, 20), new Bucket(TENANT_LIMIT / 2, 20)],
  };
  private sys?: System;
  private check = (set: Bucket[]) => (key: number) => {
    this.flagged = !set[key === 0 ? 0 : 1].take(this.sys?.now ?? 0);
    return this.flagged;
  };
  private hot = { g1: this.check(this.buckets.g1), g2: this.check(this.buckets.g2), redis: this.check(this.buckets.shared) };

  spec() {
    return benchSpec(this.mode, this.failOpen, this.aRate, this.hot);
  }

  /** Take charge of a newly built system. */
  wire(sys: System): void {
    this.sys = sys;
    for (const b of [...this.buckets.shared, ...this.buckets.g1, ...this.buckets.g2]) {
      b.tokens = b.burst;
      b.last = 0;
    }
    this.tally = [];
    this.limited.clear();
    this.refused.clear();
    sys.hooks.serve = (p, call, now) => {
      if ((p.id === 'redis' || ((p.id === 'g1' || p.id === 'g2') && this.mode === 1)) && this.flagged) {
        this.limited.add(`${call.root.at}|${call.root.born}`);
        this.refused.add(`${p.id}|${now}`);
      }
      this.flagged = false;
    };
    sys.hooks.done = (o) => {
      const k = `${o.client}|${o.start}`;
      const what = !o.ok ? 'failed' : this.limited.has(k) ? 'limited' : 'ok';
      this.limited.delete(k);
      this.tally.push({ t: o.end, client: o.client, what, ms: o.end - o.start });
    };
  }

  /** Whether an answer on its way back is a limiter's refusal. */
  isRefusal(m: { from: string; to: string; what: string }): boolean {
    // The view passes the model's own message, with its times.
    const w = m as System['wires'][number];
    if (w.what !== 'answer' || !this.refused.has(`${w.from}|${w.sent}`)) return false;
    // The part it reaches passes it on at once.
    this.refused.add(`${w.to}|${w.arrive}`);
    return true;
  }

  /** How the last `windowMs` went. */
  summary(windowMs = 3000): BenchSummary {
    const now = this.sys?.now ?? 0;
    this.tally = this.tally.filter((x) => x.t > now - windowMs);
    const secs = Math.min(windowMs, Math.max(500, now)) / 1000;
    const of = (c: string, w: Tally['what']) => this.tally.filter((x) => x.client === c && x.what === w);
    const bAll = this.tally.filter((x) => x.client === 'B');
    return {
      bP99: p99(of('B', 'ok').map((x) => x.ms)),
      bBad: bAll.length ? bAll.filter((x) => x.what !== 'ok').length / bAll.length : 0,
      aOk: of('A', 'ok').length / secs,
      aLimited: of('A', 'limited').length / secs,
      aFailed: of('A', 'failed').length / secs,
    };
  }
}

/** Run the bench for `ms` with no drawing, for tests: optionally fail Redis first. */
export function runBench(mode: number, aRate: number, ms: number, o: { failOpen?: boolean; redisDown?: boolean } = {}): BenchSummary {
  const b = new LimiterBench();
  b.mode = mode;
  b.aRate = aRate;
  b.failOpen = o.failOpen ?? true;
  const sys = new SystemClass(b.spec());
  b.wire(sys);
  if (o.redisDown && mode === 2) sys.setUp('redis', false);
  sys.run(ms);
  return b.summary();
}
