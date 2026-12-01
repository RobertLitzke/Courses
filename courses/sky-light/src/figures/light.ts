// The physics every figure shares, as plain functions the tests can check
// against known numbers: colour from a spectrum (the CIE 1931 eye, in the
// analytic fit of Wyman, Sloan and Shirley 2013), sunlight, scattering by
// molecules and by larger particles, the path through the air at a given
// Sun height, refraction near the horizon and its spread by colour, and the
// refractive index of water and ice.

/** Visible wavelengths in nanometres, every 5 nm from 380 to 720. */
export const WAVES: readonly number[] = Array.from({ length: 69 }, (_, i) => 380 + i * 5);

const lobe = (x: number, mu: number, s1: number, s2: number) => {
  const t = (x - mu) / (x < mu ? s1 : s2);
  return Math.exp(-0.5 * t * t);
};

/** The CIE 1931 colour-matching functions at wavelength `nm`: how much each of the eye's three responses (X, Y, Z) sees. */
export function eye(nm: number): [number, number, number] {
  return [
    1.056 * lobe(nm, 599.8, 37.9, 31.0) + 0.362 * lobe(nm, 442.0, 16.0, 26.7) - 0.065 * lobe(nm, 501.1, 20.4, 26.2),
    0.821 * lobe(nm, 568.8, 46.9, 40.5) + 0.286 * lobe(nm, 530.9, 16.3, 31.1),
    1.217 * lobe(nm, 437.0, 11.8, 36.0) + 0.681 * lobe(nm, 459.0, 26.0, 13.8),
  ];
}

/** A black body's glow at `nm` and temperature `k` (Planck), in arbitrary units. */
export function planck(nm: number, k: number): number {
  const l = nm * 1e-9;
  return 1 / (l ** 5 * (Math.exp(0.014388 / (l * k)) - 1));
}

/** Sunlight above the air: a black body at the Sun's 5,772 K, as in Astronomy's *Why are there no green stars?* */
export const sunlight = (nm: number) => planck(nm, 5772) / planck(550, 5772);

/** A spectrum's XYZ, summed over WAVES. */
export function xyz(spectrum: (nm: number) => number): [number, number, number] {
  let x = 0;
  let y = 0;
  let z = 0;
  for (const w of WAVES) {
    const s = spectrum(w);
    const [a, b, c] = eye(w);
    x += s * a;
    y += s * b;
    z += s * c;
  }
  return [x, y, z];
}

const linear = ([x, y, z]: [number, number, number]): [number, number, number] => [
  3.2406 * x - 1.5372 * y - 0.4986 * z,
  -0.9689 * x + 1.8758 * y + 0.0415 * z,
  0.0557 * x - 0.204 * y + 1.057 * z,
];

/** Sunlight's own red, green and blue, by which every colour is divided so that sunlight shows as white (the eye adapts to daylight). */
const WHITE = linear(xyz(sunlight));

const gamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const hex2 = (c: number) => Math.round(Math.max(0, Math.min(1, c)) * 255).toString(16).padStart(2, '0');

/**
 * The colour a spectrum looks, as #rrggbb, with sunlight as white. `bright`
 * scales it (1: as bright as the brightest channel allows); colours outside
 * what a screen shows are pulled in toward grey of the same brightness.
 */
export function colourOf(spectrum: (nm: number) => number, bright = 1): string {
  const rgb = linear(xyz(spectrum)).map((c, i) => c / WHITE[i]) as [number, number, number];
  const lum = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  const lo = Math.min(...rgb);
  if (lo < 0) {
    // Out of gamut: mix toward grey until no channel is negative.
    const k = lum / (lum - lo);
    for (let i = 0; i < 3; i++) rgb[i] = lum + (rgb[i] - lum) * k;
  }
  const hi = Math.max(...rgb);
  if (!(hi > 0)) return '#000000';
  return `#${rgb.map((c) => hex2(gamma((c / hi) * bright))).join('')}`;
}

/** How bright a spectrum looks (the eye's Y), relative to sunlight above the air. */
export const brightness = (spectrum: (nm: number) => number) => xyz(spectrum)[1] / xyz(sunlight)[1];

/** The pure colour of a single wavelength, as #rrggbb, for spectrum bars (Dan Bruton's approximation, dimmed at the ends where the eye is weak). */
export function waveColour(nm: number): string {
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm < 440) [r, g, b] = [(440 - nm) / 60, 0, 1];
  else if (nm < 490) [r, g, b] = [0, (nm - 440) / 50, 1];
  else if (nm < 510) [r, g, b] = [0, 1, (510 - nm) / 20];
  else if (nm < 580) [r, g, b] = [(nm - 510) / 70, 1, 0];
  else if (nm < 645) [r, g, b] = [1, (645 - nm) / 65, 0];
  else [r, g, b] = [1, 0, 0];
  const f = nm < 420 ? 0.3 + (0.7 * (nm - 380)) / 40 : nm > 700 ? 0.3 + (0.7 * (780 - nm)) / 80 : 1;
  return `#${[r, g, b].map((c) => hex2((c * f) ** 0.8)).join('')}`;
}

/**
 * How strongly a particle of diameter `um` micrometres scatters light, as an
 * exponent: scattering goes as 1 / wavelength^exponent. Molecules and the
 * finest particles (well under a tenth of a wavelength) give 4 (Rayleigh);
 * fine smoke and haze around 1 to 2; cloud droplets, many wavelengths across,
 * about 0. A smooth stand-in for Mie scattering, which also has wiggles this
 * leaves out.
 */
export function scatterExponent(um: number): number {
  const lo = Math.log10(0.03);
  const hi = Math.log10(3);
  const t = Math.max(0, Math.min(1, (Math.log10(um) - lo) / (hi - lo)));
  // Smooth step from 4 down to 0.
  return 4 * (1 - t * t * (3 - 2 * t));
}

/** How much more a molecule scatters wavelength `a` than `b` (both in nm): (b / a)^4. */
export const rayleighRatio = (a: number, b: number) => (b / a) ** 4;

/** The air's scattering depth straight up at wavelength `nm`, for a clean sky at sea level (Rayleigh, after Bucholtz 1995). */
export function rayleighDepth(nm: number): number {
  const um = nm / 1000;
  return 0.008569 * um ** -4 * (1 + 0.0113 * um ** -2 + 0.00013 * um ** -4);
}

/**
 * The air mass: how many times longer the Sun's light travels through the
 * air at altitude `deg` than when the Sun is straight overhead (Kasten and
 * Young 1989). About 2 at 30°, 10 at 5°, 38 on the horizon.
 */
export function airMass(deg: number): number {
  const z = 90 - Math.max(deg, -0.5);
  return 1 / (Math.cos((z * Math.PI) / 180) + 0.50572 * (96.07995 - z) ** -1.6364);
}

/**
 * Sunlight after its path through the air at Sun altitude `deg`, with
 * `haze` the depth of fine particles (smoke, dust, sulphate) straight up at
 * 550 nm: about 0.05 on a clean day, 0.2 hazy, 1 or more in thick smoke.
 */
export function throughAir(deg: number, haze = 0.05): (nm: number) => number {
  const m = airMass(deg);
  return (nm) => sunlight(nm) * Math.exp(-m * (rayleighDepth(nm) + haze * (nm / 550) ** -1.3));
}

/**
 * Refraction near the horizon in degrees: how far the air lifts something
 * seen at apparent altitude `deg` (Bennett 1982, for 10 °C and 1010 hPa).
 * About 0.57° on the horizon, 0.1° at 5°.
 */
export function refraction(deg: number): number {
  return 1 / Math.tan(((deg + 7.31 / (deg + 4.4)) * Math.PI) / 180) / 60;
}

/** The air's refractive index less one at wavelength `nm` (Edlén 1966, dry air at 15 °C, sea level). */
export function airIndex(nm: number): number {
  const s2 = (1000 / nm) ** 2;
  return (8342.13 + 2406030 / (130 - s2) + 15997 / (38.9 - s2)) * 1e-8;
}

/** Refraction at the horizon for wavelength `nm`, in arcseconds: the 550 nm value scaled by the air's index at that colour. */
export const horizonLift = (nm: number) => refraction(0) * 3600 * (airIndex(nm) / airIndex(550));

/** Water's refractive index at `nm` (a fit to Hale and Querry 1973): 1.331 red, 1.343 violet. */
export const waterIndex = (nm: number) => 1.3199 + 6878 / nm ** 2 - 1.132e9 / nm ** 4 + 1.11e14 / nm ** 6;

/** Ice's refractive index at `nm` (Warren 1984, rounded): 1.307 red, 1.317 blue. */
export const iceIndex = (nm: number) => 1.2985 + 3700 / nm ** 2;

const rad = Math.PI / 180;
const deg = 180 / Math.PI;

/**
 * A ray through a sphere of index `n`, entering at height `b` (0 at the
 * centre, 1 at the edge) and leaving after `k` reflections inside: how far
 * it turns from its starting direction, in degrees (Descartes' rainbow
 * geometry).
 */
export function dropTurn(b: number, n: number, k = 1): number {
  const i = Math.asin(b);
  const r = Math.asin(b / n);
  return (2 * (i - r) + k * (Math.PI - 2 * r)) * deg;
}

/**
 * The rainbow angle: how far the bow sits from the point opposite the Sun,
 * for one reflection (about 42°) or two (about 51°), at index `n`. It is
 * where the turn is least (one reflection) or greatest (two), so rays pile up.
 */
export function bowAngle(n: number, k = 1): number {
  // Where d(turn)/db = 0: cos²i = (n² − 1) / (k(k + 2)).
  const c = Math.sqrt((n * n - 1) / (k * (k + 2)));
  const b = Math.sqrt(1 - c * c);
  const t = dropTurn(b, n, k);
  return k === 1 ? 180 - t : t - 180;
}

/** The least turn through a prism of apex `apex` degrees and index `n` (the 22° halo for 60°, the 46° halo for 90°). */
export function prismMin(n: number, apex = 60): number {
  return 2 * Math.asin(n * Math.sin((apex * rad) / 2)) * deg - apex;
}

/**
 * Sundogs: the angle round the horizon from the Sun to each sundog, when the
 * Sun is `h` degrees up and flat plates bend its light through their upright
 * 60° faces (Bravais's index for slanting rays). Undefined (NaN) when the
 * light cannot get out: the Sun higher than about 61°.
 */
export function sundogAzimuth(h: number, n: number): number {
  const c = Math.cos(h * rad);
  const nb = Math.sqrt(n * n - Math.sin(h * rad) ** 2) / c;
  const s = nb * Math.sin(30 * rad);
  return s > 1 ? NaN : 2 * Math.asin(s) * deg - 60;
}

/** The angle across the sky from the Sun to its sundog (both at height `h`, `az` apart round the horizon). */
export function sundogDistance(h: number, n: number): number {
  const az = sundogAzimuth(h, n) * rad;
  const c = Math.cos(h * rad);
  return Math.acos(Math.sin(h * rad) ** 2 + c * c * Math.cos(az)) * deg;
}

/** The circumzenithal arc's height above the horizon when the Sun is `h` up (light in at a plate's top, out at a side); NaN when the Sun is above about 32°. */
export function czaAltitude(h: number, n: number): number {
  const s = Math.sqrt(n * n - Math.cos(h * rad) ** 2);
  return s > 1 ? NaN : Math.asin(s) * deg;
}

/** The circumhorizontal arc's height above the horizon when the Sun is `h` up (light in at a side, out at the bottom); NaN when the Sun is below about 58°. */
export function chaAltitude(h: number, n: number): number {
  const c = Math.sqrt(n * n - Math.sin(h * rad) ** 2);
  return c > 1 ? NaN : Math.acos(c) * deg;
}

const chroma = (v: [number, number, number]): [number, number] => [v[0] / (v[0] + v[1] + v[2]), v[1] / (v[0] + v[1] + v[2])];

/**
 * A mixture's hue as a wavelength: the pure spectral colour that lies in the
 * same direction from white (sunlight) on the CIE chromaticity diagram, its
 * dominant wavelength. NaN for a purple, which no single wavelength matches.
 */
export function dominantWave(spectrum: (nm: number) => number): number {
  const [wx, wy] = chroma(xyz(sunlight));
  const [mx, my] = chroma(xyz(spectrum));
  const want = Math.atan2(my - wy, mx - wx);
  let best = NaN;
  let err = Infinity;
  for (let nm = 400; nm <= 700; nm++) {
    const [sx, sy] = chroma(eye(nm));
    const d = Math.abs(Math.atan2(Math.sin(Math.atan2(sy - wy, sx - wx) - want), Math.cos(Math.atan2(sy - wy, sx - wx) - want)));
    if (d < err) {
      err = d;
      best = nm;
    }
  }
  return err < 0.05 ? best : NaN;
}
