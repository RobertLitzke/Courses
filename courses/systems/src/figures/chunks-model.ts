// Lesson 7: chunks with copies on racks of machines, failures, and the master
// making new copies one at a time. No drawing: chunks-fault.ts draws it.

import { makeRng, type Rng } from 'didactics/rng';

export interface ClusterOptions {
  racks: number;
  perRack: number;
  chunks: number;
  copies: number;
  /** Put each chunk's copies on different racks. */
  rackAware: boolean;
  /** Repair the chunks with the fewest copies first; else in the order they lost a copy. */
  priority: boolean;
  seed: number;
}

export const DEFAULTS: ClusterOptions = { racks: 3, perRack: 4, chunks: 150, copies: 3, rackAware: false, priority: true, seed: 2 };

/** Chunks with copies on machines in racks; machines fail, and the master makes new copies one at a time. */
export class Cluster {
  readonly o: ClusterOptions;
  /** For each chunk, the machines holding a copy. */
  where: number[][];
  up: boolean[];
  /** Chunks that have lost every copy. */
  lost = new Set<number>();
  /** Chunks waiting for a copy, in the order they lost one. */
  queue: number[] = [];
  copiesMade = 0;
  private rng: Rng;

  constructor(o: Partial<ClusterOptions> = {}) {
    this.o = { ...DEFAULTS, ...o };
    this.rng = makeRng(this.o.seed);
    const n = this.o.racks * this.o.perRack;
    this.up = Array.from({ length: n }, () => true);
    this.where = [];
    for (let i = 0; i < this.o.chunks; i++) this.where.push(this.place([]));
  }

  rackOf = (m: number) => Math.floor(m / this.o.perRack);
  get machines() {
    return this.up.length;
  }

  /** Copies each machine holds. */
  load(): number[] {
    const l = this.up.map(() => 0);
    for (const ms of this.where) for (const m of ms) l[m]++;
    return l;
  }

  /** Machines to add to a chunk that already has copies on `have`, to bring it to full strength. */
  private place(have: number[], want = this.o.copies - have.length): number[] {
    const out: number[] = [];
    const load = this.load();
    for (let i = 0; i < want; i++) {
      const taken = [...have, ...out];
      const racks = new Set(taken.map(this.rackOf));
      let pool = this.up.map((u, m) => (u && !taken.includes(m) ? m : -1)).filter((m) => m >= 0);
      if (this.o.rackAware) {
        const fresh = pool.filter((m) => !racks.has(this.rackOf(m)));
        if (fresh.length) pool = fresh;
      }
      if (!pool.length) break;
      // New chunks go anywhere at random; repairs prefer the least loaded machines.
      const m = have.length ? pool.sort((a, b) => load[a] - load[b] || a - b)[Math.floor(this.rng() * Math.min(3, pool.length))] : pool[Math.floor(this.rng() * pool.length)];
      out.push(m);
      load[m]++;
    }
    return out;
  }

  /** Fail or restore machines. A restored machine comes back empty. */
  setUp(ms: number[], up: boolean) {
    for (const m of ms) this.up[m] = up;
    if (up) return;
    this.where.forEach((holders, c) => {
      const left = holders.filter((m) => !ms.includes(m));
      if (left.length === holders.length) return;
      this.where[c] = left;
      if (!left.length) this.lost.add(c);
      else if (!this.queue.includes(c)) this.queue.push(c);
    });
    this.queue = this.queue.filter((c) => !this.lost.has(c));
  }

  failRack(r: number) {
    this.setUp(Array.from({ length: this.o.perRack }, (_, i) => r * this.o.perRack + i), false);
  }

  /** Make one new copy; false when nothing is waiting. */
  repairOne(): boolean {
    if (!this.queue.length) return false;
    let i = 0;
    if (this.o.priority) {
      let fewest = Infinity;
      this.queue.forEach((c, k) => {
        if (this.where[c].length < fewest) [fewest, i] = [this.where[c].length, k];
      });
    }
    const c = this.queue[i];
    const add = this.place(this.where[c], 1);
    if (!add.length) {
      // Nowhere to put it now; try again later.
      this.queue.push(this.queue.splice(i, 1)[0]);
      return false;
    }
    this.where[c] = [...this.where[c], ...add];
    this.copiesMade++;
    if (this.where[c].length >= this.o.copies) this.queue.splice(i, 1);
    return true;
  }

  /** Chunks by how many copies they have now. */
  counts(): { full: number; two: number; one: number; lost: number } {
    let full = 0;
    let two = 0;
    let one = 0;
    for (const w of this.where) {
      if (w.length >= this.o.copies) full++;
      else if (w.length === 2) two++;
      else if (w.length === 1) one++;
    }
    return { full, two, one, lost: this.lost.size };
  }
}
