// Light near a black hole, for the showpiece of Dark stars. Pure numbers.
//
// Lengths are in horizon radii (rs = 2GM/c²). A ray stays in one plane; with
// u = 1/r and φ the angle round the center, a light ray outside any round,
// still mass obeys u'' = -u + 1.5 u² (the Schwarzschild null geodesic). The
// reader hovers at distance `r`, and every ray is followed backward from the
// eye, out to the stars, into the hole, or down to a surface.

/** Light circles at this radius, the photon sphere. */
export const PHOTON_SPHERE = 1.5;
/** Light aimed closer to the center than this (its impact parameter) is caught: 3√3/2, the radius of the dark disc. */
export const CRITICAL = 1.5 * Math.sqrt(3);
/** Horizon radius of a mass in Suns, km: 2GM/c² for the Sun is 2.953 km. */
export const horizonKm = (suns: number) => 2.9532 * suns;

/** How far the ray that leaves the eye at `psi` from the middle would pass from the center if nothing bent it, seen by someone far away. */
export const impact = (r: number, psi: number) => (r * Math.sin(psi)) / Math.sqrt(1 - 1 / r);
/** How closely light must be aimed to be stopped by a body of radius `R` (0 or up to 1.5: the hole itself catches it). */
export const reach = (R: number) => (R > PHOTON_SPHERE ? R / Math.sqrt(1 - 1 / R) : CRITICAL);
/** Half the width of the dark disc, or of a body of radius `R`, as an angle at distance `r`. */
export const edge = (r: number, R = 0) => {
  const half = Math.asin(Math.min(1, (reach(R) * Math.sqrt(1 - 1 / r)) / r));
  return r < PHOTON_SPHERE ? Math.PI - half : half;
};

/**
 * Follow the ray at angle `psi` from the middle, backward from the eye at `r`.
 * `out` is how far round the center it has gone when it reaches the stars, or
 * null if it never does; `hit` is how far round it met a surface of radius `R`.
 */
export function ray(r: number, psi: number, R = 0, h = 0.04): { out: number | null; hit: number | null } {
  const stop = 1 / Math.max(R, 1);
  let u = 1 / r;
  let v = (u * Math.sqrt(1 - u)) / Math.tan(psi);
  const f = (x: number) => -x + 1.5 * x * x;
  for (let k = 0; k * h < 60; k++) {
    const a1 = f(u);
    const u2 = u + (h / 2) * v;
    const v2 = v + (h / 2) * a1;
    const a2 = f(u2);
    const u3 = u + (h / 2) * v2;
    const v3 = v + (h / 2) * a2;
    const a3 = f(u3);
    const u4 = u + h * v3;
    const v4 = v + h * a3;
    const [u1, v1] = [u, v];
    u += (h / 6) * (v + 2 * v2 + 2 * v3 + v4);
    v += (h / 6) * (a1 + 2 * a2 + 2 * a3 + f(u4));
    if (u > 0 && u < stop) continue;
    // Where in this step it crossed, on the cubic through both its ends.
    const goal = u <= 0 ? 0 : stop;
    let [lo, hi] = [0, 1];
    for (let i = 0; i < 30; i++) {
      const t = (lo + hi) / 2;
      const y = u1 * (1 + 2 * t) * (1 - t) ** 2 + h * v1 * t * (1 - t) ** 2 + u * t * t * (3 - 2 * t) + h * v * t * t * (t - 1);
      if (y > goal === v > 0) hi = t;
      else lo = t;
    }
    const at = (k + lo) * h;
    return goal ? { out: null, hit: at } : { out: at, hit: null };
  }
  return { out: null, hit: null };
}

/** Where on the sky the ray at `psi` came from: its angle from the point straight behind the middle. Below zero, it came round the other side. Null: from no star. */
export const source = (r: number, psi: number, R = 0): number | null => {
  const { out } = ray(r, psi, R);
  return out === null ? null : Math.PI - out;
};

/** Every ray out to `wide` from the middle, worked out once for a given place: what the picture is drawn from. */
export interface Rays {
  /** Half the width of the dark disc or the body; 0 with nothing there. */
  edge: number;
  wide: number;
  /** At t = 0 to 1, for the angle edge + (wide - edge) t³: the source angle, and how fast it changes with the angle. */
  psi: Float64Array;
  beta: Float64Array;
  slope: Float64Array;
  /** For the angle edge (1 - (1 - t)²): how far round a body the ray meets its surface. */
  skin: Float64Array;
}

export function rays(r: number, R: number, wide: number, n = 384): Rays {
  const flat = r > 1e4;
  const e = flat ? 0 : edge(r, R);
  const psi = new Float64Array(n);
  const beta = new Float64Array(n);
  const slope = new Float64Array(n);
  const skin = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    psi[i] = e + (wide - e) * Math.max(i / (n - 1), 0.004) ** 3;
    beta[i] = flat ? psi[i] : source(r, psi[i], R) ?? -Math.PI;
    if (!flat && R > 1) skin[i] = ray(r, Math.max(1e-4, e * (1 - (1 - i / (n - 1)) ** 2) * 0.99999), R).hit ?? Math.PI;
  }
  for (let i = 0; i < n; i++) {
    const [a, b] = [Math.max(0, i - 1), Math.min(n - 1, i + 1)];
    slope[i] = psi[b] > psi[a] ? (beta[b] - beta[a]) / (psi[b] - psi[a]) : 1;
  }
  slope[0] = slope[1];
  return { edge: e, wide, psi, beta, slope, skin };
}

/** The angle at which the light of a star `beta` from straight behind arrives, on its own side (or, with -beta, round the other). Null if out of the picture or behind the body. */
export function seenAt(t: Rays, beta: number): number | null {
  const n = t.beta.length;
  if (beta < t.beta[0] || beta > t.beta[n - 1]) return null;
  let [lo, hi] = [0, n - 1];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (t.beta[mid] > beta) hi = mid;
    else lo = mid;
  }
  const k = (beta - t.beta[lo]) / (t.beta[hi] - t.beta[lo] || 1);
  return t.psi[lo] + k * (t.psi[hi] - t.psi[lo]);
}
