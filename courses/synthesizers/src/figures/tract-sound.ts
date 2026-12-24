// The acoustics of a tube of changing width, for the mouth figure: a chain of
// short cylinders from the vocal folds to the lips, each passing pressure and
// flow on to the next as a plane wave (the chain matrices of Sondhi and
// Schroeter, 1987, with their losses at the walls). The folds are a closed
// end that pushes flow in; the lips open into the room as a piston in a wall.
//
// Left out: the nose (shut off in a vowel), the side spaces by the tongue and
// under it, and the bend, which matters little below about 4 kHz.

/** The speed of sound in warm, damp breath, cm/s, and the density of air there, g/cm³. */
export const SPEED = 35_000;
const RHO = 0.00114;

/** A tube from the closed end to the open one: each piece's length (cm) and area (cm²). */
export interface Tube { length: readonly number[]; area: readonly number[] }
/** One resonance of the tube: where it is, and how wide, in Hz. */
export interface Peak { f: number; width: number }

// ---- Complex numbers, as pairs ----
type Z = readonly [number, number];
const add = (a: Z, b: Z): Z => [a[0] + b[0], a[1] + b[1]];
const mul = (a: Z, b: Z): Z => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const by = (a: Z, k: number): Z => [a[0] * k, a[1] * k];
const div = (a: Z, b: Z): Z => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
const root = (a: Z): Z => { const r = Math.hypot(a[0], a[1]); const x = Math.sqrt((r + a[0]) / 2); return [x, (a[1] < 0 ? -1 : 1) * Math.sqrt(Math.max(0, (r - a[0]) / 2))]; };
const size = (a: Z) => Math.hypot(a[0], a[1]);

/** What flow and pressure at the lips ask of the folds, per unit of flow out, at the complex frequency s; `seen` gets the pressure at each join on the way back. `ideal` has hard, smooth walls and no air to push outside. */
function back(t: Tube, s: Z, ideal: boolean, seen?: Z[]): Z {
  // Walls: they drag on the air, and give a little (which keeps the lowest peak from falling to nothing).
  const drag: Z = ideal ? [0, 0] : root(by(s, 4));
  const wall: Z = ideal ? [0, 0] : add(div(by(s, (406 * Math.PI) ** 2), add(mul(add(s, [130 * Math.PI, 0]), s), [(30 * Math.PI) ** 2, 0])), drag);
  const gamma = root(div(add(drag, s), add(wall, s)));
  const sigma = mul(gamma, add(wall, s));
  const last = t.area.length - 1;
  const ka = by(s, Math.sqrt(t.area[last] / Math.PI) / SPEED);
  let u: Z = [1, 0];
  let p: Z = ideal ? [0, 0] : by(add(by(mul(ka, ka), -0.5), by(ka, 8 / (3 * Math.PI))), (RHO * SPEED) / t.area[last]);
  seen?.push(p);
  for (let i = last; i >= 0; i--) {
    const x = by(sigma, t.length[i] / SPEED);
    const [grow, fall] = [Math.exp(x[0]) / 2, Math.exp(-x[0]) / 2];
    const cosh: Z = [(grow + fall) * Math.cos(x[1]), (grow - fall) * Math.sin(x[1])];
    const sinh: Z = [(grow - fall) * Math.cos(x[1]), (grow + fall) * Math.sin(x[1])];
    const zc = by(gamma, (RHO * SPEED) / t.area[i]);
    [p, u] = [add(mul(cosh, p), mul(mul(zc, sinh), u)), add(mul(div(sinh, zc), p), mul(cosh, u))];
    seen?.push(p);
  }
  return u;
}

/** How much flow leaves the lips for each unit the folds push in, at `f` Hz. */
export const passes = (t: Tube, f: number, ideal = false): number => 1 / size(back(t, [0, 2 * Math.PI * f], ideal));

/** The tube's first `n` resonances, lowest first. */
export function peaks(t: Tube, n = 5, ideal = false): Peak[] {
  // With no losses the sum is a real number that crosses zero at each resonance, so none can hide behind another.
  const plain = (f: number) => {
    let [p, u] = [0, 1];
    for (let i = t.area.length - 1; i >= 0; i--) {
      const x = (2 * Math.PI * f * t.length[i]) / SPEED;
      const [cos, sin] = [Math.cos(x), Math.sin(x)];
      [p, u] = [cos * p + (sin * u) / t.area[i], cos * u - sin * t.area[i] * p];
    }
    return u;
  };
  const at: Z[] = [];
  let was = plain(40);
  for (let f = 80; f < 12_000 && at.length < n + 2; f += 40) {
    const now = plain(f);
    if (was * now <= 0) at.push([-150, 2 * Math.PI * (f - 40 * (now / (now - was)))]);
    was = now;
  }
  // From there, all at once to the resonances with the losses in, each kept off the others (Aberth's method).
  for (let k = 0; k < 12; k++) {
    let most = 0;
    at.forEach((s, i) => {
      const v = back(t, s, ideal);
      const pull = at.reduce<Z>((a, q, j) => (j === i ? a : add(a, div(by(v, -1), add(s, by(q, -1))))), by(add(back(t, add(s, [6, 0]), ideal), by(v, -1)), 1 / 6));
      const step = div(v, pull);
      const far = size(step);
      at[i] = add(s, by(step, -Math.min(1, 900 / (far + 1e-9))));
      most = Math.max(most, far);
    });
    if (most < 2) break;
  }
  return at.map((s): Peak => ({ f: s[1] / (2 * Math.PI), width: Math.max(1, -s[0] / Math.PI) })).sort((a, b) => a.f - b.f).slice(0, n);
}

/** The pressure of one harmonic at `f` Hz along the tube, folds to lips, one more than there are pieces, for a unit of flow in. */
export function along(t: Tube, f: number): Z[] {
  const seen: Z[] = [];
  const u = back(t, [0, 2 * Math.PI * f], false, seen);
  return seen.reverse().map((p) => div(p, u));
}
