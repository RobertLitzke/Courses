// A partitioned log and the groups that read it, with no drawing: lesson 16.

// Partitions are counts of messages appended (the next offset);
// each group keeps, per partition, where it has read to and what it has
// committed. A group's partitions are dealt round robin over its live
// consumers; a consumer that dies is noticed after a session timeout, and its
// partitions restart from their last committed offsets.

export interface Consumer {
  id: string;
  up: boolean;
}

export interface Group {
  name: string;
  consumers: Consumer[];
  /** Messages a second each consumer can handle. */
  speed: number;
  /** Per partition: its consumer, the next offset to read, the last offset committed. */
  owner: (string | null)[];
  pos: number[];
  committed: number[];
  /** Messages read a second time after a rebalance. */
  reread: number;
  /** When a dead consumer will be noticed, ms. */
  noticeAt: number | null;
  rebalances: number;
}

export interface LogOptions {
  partitions?: number;
  /** Messages a second the producers append, over all partitions. */
  produce?: number;
  /** Messages already in each partition at the start. */
  history?: number;
  consumers?: number;
  speed?: number;
  /** How often a consumer commits its offsets, ms. */
  commitMs?: number;
  /** How long before a silent consumer is declared dead, ms. */
  sessionMs?: number;
}

export class LogSim {
  readonly P: number;
  produce: number;
  /** Next offset in each partition: how many messages it holds. */
  end: number[];
  groups: Group[] = [];
  t = 0;
  private acc = 0;
  private key = 0;
  private sinceCommit = 0;
  readonly commitMs: number;
  readonly sessionMs: number;

  constructor(o: LogOptions = {}) {
    this.P = o.partitions ?? 6;
    this.produce = o.produce ?? 60;
    this.end = Array.from({ length: this.P }, () => o.history ?? 300);
    this.commitMs = o.commitMs ?? 1000;
    this.sessionMs = o.sessionMs ?? 2000;
    const n = o.consumers ?? 3;
    this.addGroup('billing', n, o.speed ?? 25, 'end');
  }

  addGroup(name: string, n: number, speed: number, from: 'start' | 'end'): Group {
    const g: Group = {
      name,
      consumers: Array.from({ length: n }, (_, i) => ({ id: `${name}-${i + 1}`, up: true })),
      speed,
      owner: Array(this.P).fill(null),
      pos: from === 'end' ? this.end.slice() : Array(this.P).fill(0),
      committed: from === 'end' ? this.end.slice() : Array(this.P).fill(0),
      reread: 0,
      noticeAt: null,
      rebalances: 0,
    };
    this.groups.push(g);
    this.assign(g, false);
    return g;
  }

  /** Deal the partitions over the live consumers. Moved partitions start again from their committed offsets. */
  private assign(g: Group, rewind: boolean) {
    const live = g.consumers.filter((c) => c.up);
    for (let p = 0; p < this.P; p++) {
      const next = live.length ? live[p % live.length].id : null;
      if (next !== g.owner[p]) {
        if (rewind && g.owner[p] !== null) {
          const was = g.consumers.find((c) => c.id === g.owner[p]);
          if (was && !was.up) {
            g.reread += Math.floor(g.pos[p]) - g.committed[p];
            g.pos[p] = g.committed[p];
          }
        }
        g.owner[p] = next;
      }
    }
  }

  /** Stop or restart a consumer. A clean restart commits first, so nothing is read twice. */
  setUp(g: Group, id: string, up: boolean) {
    const c = g.consumers.find((x) => x.id === id);
    if (!c || c.up === up) return;
    c.up = up;
    if (!up) g.noticeAt = this.t + this.sessionMs;
    else {
      if (g.consumers.every((x) => x.up)) g.noticeAt = null;
      this.commit(g);
      this.assign(g, true);
      g.rebalances++;
    }
  }

  private commit(g: Group) {
    for (let p = 0; p < this.P; p++) {
      const c = g.consumers.find((x) => x.id === g.owner[p]);
      if (c?.up) g.committed[p] = Math.floor(g.pos[p]);
    }
  }

  /** Messages a group still has to read. */
  lag(g: Group = this.groups[0]): number {
    return this.end.reduce((s, e, p) => s + e - Math.floor(g.pos[p]), 0);
  }

  /** Partitions each consumer holds. */
  holds(g: Group, id: string): number[] {
    return g.owner.flatMap((o, p) => (o === id ? [p] : []));
  }

  step(ms: number) {
    // Producers: each message goes to the partition its key hashes to.
    this.acc += (this.produce * ms) / 1000;
    while (this.acc >= 1) {
      this.acc -= 1;
      const k = this.key++;
      this.end[((Math.imul(k + 1, 2654435761) >>> 0) >>> 8) % this.P]++;
    }
    for (const g of this.groups) {
      for (const c of g.consumers) {
        if (!c.up) continue;
        const mine = this.holds(g, c.id).filter((p) => g.pos[p] < this.end[p]);
        if (!mine.length) continue;
        const each = (g.speed * ms) / 1000 / mine.length;
        for (const p of mine) g.pos[p] = Math.min(this.end[p], g.pos[p] + each);
      }
      if (g.noticeAt !== null && this.t + ms >= g.noticeAt) {
        g.noticeAt = null;
        this.assign(g, true);
        g.rebalances++;
      }
    }
    this.t += ms;
    this.sinceCommit += ms;
    if (this.sinceCommit >= this.commitMs) {
      this.sinceCommit = 0;
      for (const g of this.groups) this.commit(g);
    }
  }
}

/** The plain words for a group's state. */
export function groupText(sim: LogSim, g: Group): string {
  const live = g.consumers.filter((c) => c.up).length;
  const lag = sim.lag(g);
  const most = Math.max(0, ...g.consumers.filter((c) => c.up).map((c) => sim.holds(g, c.id).length));
  const need = (sim.produce / sim.P) * most;
  const keep = need <= g.speed ? 'keeps up' : `falls behind: a consumer with ${most} partitions gets ${Math.round(need)} a second`;
  const re = g.reread ? ` ${g.reread} messages read a second time after rebalancing.` : '';
  const wait = g.noticeAt !== null ? ' A consumer has gone silent; the group will notice when its session times out.' : '';
  return `${g.name}: ${live} consumer${live === 1 ? '' : 's'} at ${g.speed} a second ${keep}; lag ${lag} message${lag === 1 ? '' : 's'}.${wait}${re}`;
}

