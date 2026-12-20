// A play as data: who lines up where, the path each player runs (with times
// in seconds after the snap), who has the ball when, the moments worth
// naming, the what-ifs, and the read the reader is asked to make.
//
// The field is measured in yards from the ball at the snap: x across the
// field (positive to the offense's right), y up the field (positive toward
// the defense, negative into the offensive backfield). The line of
// scrimmage is y = 0; offensive linemen stand about a yard behind it, on the
// offense's side of the neutral zone, and defenders a yard beyond it.

/** A point on a path: x and y in yards, t in seconds after the snap. */
export type Key = readonly [x: number, y: number, t: number];

export type Side = 'offense' | 'defense';

/** How a path ends on the diagram: an arrowhead (a route or a run), a T-bar (a block), or nothing. */
export type PathEnd = 'arrow' | 'block' | 'none';

export interface PlayerDef {
  /** Unique within the play: 'QB', 'LG', 'MIKE', 'CB_R'. */
  id: string;
  side: Side;
  /** The one to three letters in the disc: QB, LG, M, C, $. */
  label: string;
  /** Where he goes, from where he lines up (the first key, at t = 0). Pre-snap motion uses negative t. */
  path: Key[];
  /** How the path ends on the diagram. Default: 'block' for a lineman, 'arrow' otherwise; defenders' paths show no end. */
  end?: PathEnd;
  /** The defender the reader is asked to watch (drawn with a white ring). */
  key?: boolean;
  /** What he does on this play, in a sentence, for the text box. */
  job?: string;
}

/** The ball changes hands: at `t` it leaves whoever has it for `to`, taking `air` seconds to arrive (0 for a handoff). */
export interface BallMove {
  t: number;
  to: string;
  air?: number;
}

/** A moment worth naming: the slider's marks and what the text box says from that moment on. */
export interface Beat {
  t: number;
  /** One or two words, for the slider's readout. */
  label: string;
  /** What is happening, a sentence or two, shown from this moment until the next. */
  text: string;
}

/** A what-if: the same play with some players' paths changed (how a defender plays, which way the end crashes). */
export interface Variant {
  id: string;
  /** Its pill's words. */
  label: string;
  /** The players whose paths or jobs change. */
  players?: Record<string, Partial<Pick<PlayerDef, 'path' | 'end' | 'job' | 'key'>>>;
  /** Ball moves in place of the play's own. */
  ball?: BallMove[];
  /** Beats in place of the play's own, by moment label. */
  beats?: Beat[];
  /** What the text box says once the play has run. */
  result?: string;
}

/** The reader's call, asked when the play reaches `t` and the slider locks. */
export interface Read {
  t: number;
  ask: string;
  options: string[];
  /** The right option, one for the whole play or one per variant id. */
  answer: number | Record<string, number>;
  /** One line per option, saying why it is right or wrong; per variant when the answer depends on it. */
  why?: string[] | Record<string, string[]>;
}

export interface Play {
  id: string;
  /** What it is called, for the gallery and the tests. */
  title: string;
  players: PlayerDef[];
  /** The ball after the snap: the centre snaps it at t = 0 to the first `to`. */
  ball: BallMove[];
  /** Seconds from the snap to the whistle. */
  duration: number;
  beats: Beat[];
  /** The what-ifs, shown as pills above the field; the first is where it starts. */
  variants?: Variant[];
  /** The pills' label: "The cornerback". */
  variantLabel?: string;
  read?: Read;
  /** The line to gain, in yards beyond the line of scrimmage: the yellow line. */
  toGain?: number;
  /** The goal line the offense attacks, in yards beyond the line of scrimmage, when it is in view: drawn thick, with the end zone beyond it. */
  goal?: number;
  /** The offense's own goal line, in yards (negative), when it is in view: for a kick return run back the other way. */
  ownGoal?: number;
  /** Where the ball sits across the field: on the left or right hash, or the middle. Default the middle. */
  hash?: 'left' | 'middle' | 'right';
  /** The part of the field to draw, in yards: x from, x to, y from, y to. Default [-16, 16, -8, 14]. */
  view?: readonly [number, number, number, number];
  /** What the text box says once the play has run, when no variant says. */
  result?: string;
  /** Seconds of motion before the snap: paths may start at t = -motion, and the scrubber starts there. */
  motion?: number;
  /** The year whose rules the play is checked against, for plays from before today's rules (a flying wedge, 1892). */
  era?: number;
  /** What starts the play, for the clock and the scrubber: "snap" (the default) or "kick". */
  start?: 'snap' | 'kick';
}

/** How a player's path ends on the diagram, with the defaults filled in. */
export const endOf = (p: PlayerDef): PathEnd => p.end ?? (p.side === 'defense' ? 'none' : /^(LT|LG|C|RG|RT)$/.test(p.id) ? 'block' : 'arrow');

/** When the scrubber starts: before any pre-snap motion. */
export const firstMoment = (play: Play): number => -(play.motion ?? 0);

/** The play as it runs with variant `v` (or as written, with none). */
export function withVariant(play: Play, v?: string): Play {
  const variant = play.variants?.find((x) => x.id === v) ?? play.variants?.[0];
  if (!variant) return play;
  return {
    ...play,
    players: play.players.map((p) => ({ ...p, ...(variant.players?.[p.id] ?? {}) })),
    ball: variant.ball ?? play.ball,
    beats: variant.beats ?? play.beats,
    result: variant.result ?? play.result,
  };
}

/**
 * Where a path is at time t: before its first key it stands there, after its
 * last it stays. Between keys the player moves on a smooth curve through
 * them (a cubic Hermite spline timed by the keys), starting from a standstill
 * at the first key and slowing to a stop at the last, so speed and direction
 * change gradually instead of jumping at each key.
 */
export function at(path: readonly Key[], t: number): [number, number] {
  if (t <= path[0][2]) return [path[0][0], path[0][1]];
  const n = path.length;
  for (let i = 1; i < n; i++) {
    const a = path[i - 1], b = path[i];
    if (t > b[2]) continue;
    const h = b[2] - a[2];
    if (h <= 0) return [b[0], b[1]];
    const [ma, mb] = [velocity(path, i - 1), velocity(path, i)];
    const u = (t - a[2]) / h, u2 = u * u, u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
    return [
      h00 * a[0] + h10 * h * ma[0] + h01 * b[0] + h11 * h * mb[0],
      h00 * a[1] + h10 * h * ma[1] + h01 * b[1] + h11 * h * mb[1],
    ];
  }
  const l = path[n - 1];
  return [l[0], l[1]];
}

/** The velocity (yards a second) a path passes through key i with: zero at the ends and at a standstill, else a blend of the two legs, never faster than the faster leg. */
function velocity(path: readonly Key[], i: number): [number, number] {
  if (i === 0 || i === path.length - 1) return [0, 0];
  const [p, k, q] = [path[i - 1], path[i], path[i + 1]];
  const h1 = k[2] - p[2], h2 = q[2] - k[2];
  if (h1 <= 0 || h2 <= 0) return [0, 0];
  const v1 = [(k[0] - p[0]) / h1, (k[1] - p[1]) / h1], v2 = [(q[0] - k[0]) / h2, (q[1] - k[1]) / h2];
  const s1 = Math.hypot(v1[0], v1[1]), s2 = Math.hypot(v2[0], v2[1]);
  if (s1 < 1e-6 || s2 < 1e-6) return [0, 0];
  // Weighted by the other leg's time, as for a curve timed by its keys.
  let vx = (v1[0] * h2 + v2[0] * h1) / (h1 + h2), vy = (v1[1] * h2 + v2[1] * h1) / (h1 + h2);
  const top = Math.max(s1, s2), s = Math.hypot(vx, vy);
  if (s > top) [vx, vy] = [(vx * top) / s, (vy * top) / s];
  return [vx, vy];
}

/** The path walked up to time t, along the curve, ending where the player is at t. */
export function walked(path: readonly Key[], t: number): [number, number][] {
  const out: [number, number][] = [[path[0][0], path[0][1]]];
  const end = Math.min(t, path[path.length - 1][2]);
  for (let s = path[0][2] + STEP; s < end; s += STEP) out.push(at(path, s));
  if (end > path[0][2]) out.push(at(path, end));
  return out;
}

/** Seconds between the points of a drawn trail. */
const STEP = 0.05;

/** Where the line-up is: each player's spot at the snap. */
export const spot = (p: PlayerDef): [number, number] => at(p.path, 0);

/** Who has the ball at time t, or where it is in the air: a holder's id, or the point between passer and catcher. */
export function ballAt(play: Play, t: number): { holder?: string; air?: [number, number] } {
  const centre = play.players.find((p) => p.side === 'offense' && Math.abs(spot(p)[0]) < 0.3 && spot(p)[1] > -1.6 && spot(p)[1] < -0.4);
  let holder = centre?.id;
  for (const m of play.ball) {
    const arrive = m.t + (m.air ?? 0);
    if (t < m.t) break;
    if (t < arrive && m.air) {
      const from = play.players.find((p) => p.id === holder);
      const to = play.players.find((p) => p.id === m.to);
      if (!from || !to) return { holder: m.to };
      const a = at(from.path, m.t);
      const b = at(to.path, arrive);
      const f = (t - m.t) / m.air;
      return { air: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f] };
    }
    holder = m.to;
  }
  return { holder };
}

/** The read's answer for variant `v`. */
export function readAnswer(read: Read, v: string | undefined): number {
  return typeof read.answer === 'number' ? read.answer : read.answer[v ?? ''] ?? 0;
}

/** The read's reasons for variant `v`. */
export function readWhy(read: Read, v: string | undefined): string[] | undefined {
  if (!read.why) return undefined;
  return Array.isArray(read.why) ? read.why : read.why[v ?? ''];
}
