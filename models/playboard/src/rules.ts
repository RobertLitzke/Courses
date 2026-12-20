// What makes a line-up legal, checked on every play written as data: eleven
// a side, at least seven offensive players on the line and no more than four
// behind it, and every forward pass thrown to an eligible receiver (a back, or
// one of the two men at the ends of the line). Plays from before a rule
// existed say so with `era`, and only the rules of that era are checked.

import { at, firstMoment, spot, withVariant, readAnswer, type Play, type PlayerDef } from './play';

/** How far behind the ball an offensive player may stand and still be "on the line", in yards. */
export const ON_LINE = 1.3;

export const onLine = (p: PlayerDef): boolean => p.side === 'offense' && spot(p)[1] >= -ON_LINE;

/** The eligible receivers at the snap: every back, and the outermost man on the line at each end. */
export function eligible(play: Play): Set<string> {
  const off = play.players.filter((p) => p.side === 'offense');
  const line = off.filter(onLine).sort((a, b) => spot(a)[0] - spot(b)[0]);
  const ids = new Set(off.filter((p) => !onLine(p)).map((p) => p.id));
  if (line.length) {
    ids.add(line[0].id);
    ids.add(line[line.length - 1].id);
  }
  return ids;
}

/** Everything wrong with a play, or an empty list. */
export function playProblems(play: Play, o: { players?: number } = {}): string[] {
  const out: string[] = [];
  const n = o.players ?? 11;
  const ids = new Set<string>();
  for (const p of play.players) {
    if (ids.has(p.id)) out.push(`${play.id}: two players called ${p.id}`);
    ids.add(p.id);
    if (!p.path.length) out.push(`${play.id}: ${p.id} has no path`);
    for (let i = 1; i < p.path.length; i++) if (p.path[i][2] < p.path[i - 1][2]) out.push(`${play.id}: ${p.id}'s path goes back in time`);
  }
  for (const side of ['offense', 'defense'] as const) {
    const k = play.players.filter((p) => p.side === side).length;
    if (k !== n) out.push(`${play.id}: ${k} on ${side}, not ${n}`);
  }
  const off = play.players.filter((p) => p.side === 'offense');
  const line = off.filter(onLine);
  // Seven on the line (and so no more than four backs) has been the rule since 1910.
  if (!play.era || play.era >= 1910) {
    if (line.length < 7) out.push(`${play.id}: only ${line.length} on the line`);
    if (off.length - line.length > 4) out.push(`${play.id}: ${off.length - line.length} in the backfield`);
  }
  const t0 = firstMoment(play);
  for (const p of play.players) if (p.path.length && p.path[0][2] < t0) out.push(`${play.id}: ${p.id} moves before the play's motion starts`);
  for (const p of play.players) {
    const [, y] = spot(p);
    if (p.side === 'offense' && y > 0) out.push(`${play.id}: ${p.id} lines up past the ball`);
    if (p.side === 'defense' && y < 0) out.push(`${play.id}: ${p.id} lines up in the offensive backfield`);
  }
  for (const a of play.players) for (const b of play.players) {
    if (a.id >= b.id) continue;
    const [ax, ay] = spot(a);
    const [bx, by] = spot(b);
    if (Math.hypot(ax - bx, ay - by) < 0.9) out.push(`${play.id}: ${a.id} and ${b.id} line up on top of each other`);
  }
  for (const v of [undefined, ...(play.variants ?? []).map((x) => x.id)]) {
    const p = withVariant(play, v);
    const ok = eligible(p);
    let holder = '';
    for (const m of p.ball) {
      if (!ids.has(m.to)) out.push(`${play.id}: the ball goes to ${m.to}, who is not in the play`);
      const passer = p.players.find((x) => x.id === holder);
      const target = p.players.find((x) => x.id === m.to);
      const forward = passer && target && m.air && at(target.path, m.t + m.air)[1] > at(passer.path, m.t)[1];
      if (forward && play.era && play.era < 1906) out.push(`${play.id}: a forward pass in ${play.era}, before it was legal`);
      else if (forward && m.to && !ok.has(m.to) && target?.side === 'offense') out.push(`${play.id}${v ? ` (${v})` : ''}: a forward pass to ${m.to}, who is not eligible`);
      holder = m.to;
    }
    for (let i = 1; i < p.beats.length; i++) if (p.beats[i].t < p.beats[i - 1].t) out.push(`${play.id}: beats out of order`);
    for (const b of p.beats) if (b.t < t0 || b.t > p.duration) out.push(`${play.id}: beat "${b.label}" outside the play`);
  }
  for (const v of play.variants ?? []) for (const id of Object.keys(v.players ?? {})) if (!ids.has(id)) out.push(`${play.id}: variant ${v.id} changes ${id}, who is not in the play`);
  if (play.read) {
    const r = play.read;
    if (r.t <= t0 || r.t >= play.duration) out.push(`${play.id}: the read is not during the play`);
    for (const v of play.variants?.length ? play.variants.map((x) => x.id) : [undefined]) {
      const a = readAnswer(r, v);
      if (!(a >= 0 && a < r.options.length)) out.push(`${play.id}: the read's answer ${a} is not an option`);
    }
    if (typeof r.answer === 'object') for (const k of Object.keys(r.answer)) if (!play.variants?.some((x) => x.id === k)) out.push(`${play.id}: the read answers for ${k}, which is not a variant`);
  }
  return out;
}
