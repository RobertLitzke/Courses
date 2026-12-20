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

/** Where a path is at time t: before its first key it stands there, after its last it stays. */
export function at(path: readonly Key[], t: number): [number, number] {
  if (t <= path[0][2]) return [path[0][0], path[0][1]];
  for (let i = 1; i < path.length; i++) {
    const [ax, ay, at0] = path[i - 1];
    const [bx, by, bt] = path[i];
    if (t <= bt) {
      const f = bt === at0 ? 1 : (t - at0) / (bt - at0);
      return [ax + (bx - ax) * f, ay + (by - ay) * f];
    }
  }
  const l = path[path.length - 1];
  return [l[0], l[1]];
}

/** The path walked up to time t, ending where the player is at t. */
export function walked(path: readonly Key[], t: number): [number, number][] {
  const out: [number, number][] = [];
  for (const k of path) {
    if (k[2] <= t) out.push([k[0], k[1]]);
    else {
      out.push(at(path, t));
      break;
    }
  }
  return out;
}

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
