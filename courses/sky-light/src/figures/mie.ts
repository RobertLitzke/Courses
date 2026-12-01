// Mie scattering by a sphere that absorbs nothing (Bohren and Huffman's
// BHMIE, for a real refractive index): how strongly a particle of any size
// scatters light of a given wavelength. Rayleigh's 1 / wavelength⁴ is its
// limit for the smallest particles; for droplets many wavelengths across it
// tends to scattering every colour alike.

/** Scattering efficiency (cross-section over the particle's shadow area) for size parameter x = π d / λ and refractive index m. */
export function mieQ(x: number, m: number): number {
  if (x < 1e-3) {
    // Rayleigh limit.
    const k = (m * m - 1) / (m * m + 2);
    return (8 / 3) * x ** 4 * k * k;
  }
  const nstop = Math.ceil(x + 4 * Math.cbrt(x) + 2);
  const mx = m * x;
  const nmx = Math.ceil(Math.max(nstop, Math.abs(mx)) + 15);
  const d = new Float64Array(nmx + 1);
  for (let n = nmx; n >= 1; n--) d[n - 1] = n / mx - 1 / (d[n] + n / mx);
  let psi0 = Math.cos(x);
  let psi1 = Math.sin(x);
  let chi0 = -Math.sin(x);
  let chi1 = Math.cos(x);
  let q = 0;
  for (let n = 1; n <= nstop; n++) {
    const psi = ((2 * n - 1) / x) * psi1 - psi0;
    const chi = ((2 * n - 1) / x) * chi1 - chi0;
    const fa = d[n] / m + n / x;
    const fb = m * d[n] + n / x;
    const aA = fa * psi - psi1;
    const aB = fa * chi - chi1;
    const bA = fb * psi - psi1;
    const bB = fb * chi - chi1;
    q += (2 * n + 1) * ((aA * aA) / (aA * aA + aB * aB) + (bA * bA) / (bA * bA + bB * bB));
    psi0 = psi1;
    psi1 = psi;
    chi0 = chi1;
    chi1 = chi;
  }
  return (2 / (x * x)) * q;
}

/**
 * How strongly particles of diameter `um` micrometres (and index `m`, 1.45
 * for haze and smoke) scatter light of wavelength `nm`, per particle, in
 * arbitrary units. Averaged over a narrow spread of sizes (±15%), so the
 * ripples a single exact size would show are smoothed.
 */
export function scatterStrength(um: number, nm: number, m = 1.45): number {
  let s = 0;
  for (const f of [0.85, 0.9, 0.95, 1, 1.05, 1.1, 1.15]) {
    const dd = um * f;
    s += mieQ((Math.PI * dd * 1000) / nm, m) * dd * dd;
  }
  return s;
}
