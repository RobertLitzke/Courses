// The home page's picture (defineCourse `hero`), in the look of the painted
// course icon: a prediction put to the sky. A deep navy night fills the top,
// where the title sits, with faint orbits arcing across it. At the right the
// Sun is eclipsed, a dark disc in a pale corona, with a few stars beside it
// whose light bends round it; at the left a ringed planet rises. Below the
// title, a hill runs across the foot, and on it an observer's telescope on a
// tripod points up toward the eclipse. A phone sees the middle third
// (xMidYMax slice), the telescope; a desktop the planet and eclipse too.

const W = 1440;
const H = 520;

const C = {
  skyTop: '#11121e',
  sky: '#1b1d2e',
  orbit: '#3a3d5a',
  star: '#f0e6d0',
  corona: '#f0c27a',
  moon: '#0c0d16',
  planet: '#e08a5a',
  planetBand: '#c06a3e',
  ring: '#f0c27a',
  hill: '#0e0f18',
  scope: '#c9b48a',
  scopeDark: '#8a7a5a',
  bend: '#f0c27a',
};

/** The night as an SVG element, to fill the hero. */
export function makeBanner(): SVGSVGElement {
  const parts: string[] = [`<rect width="${W}" height="${H}" fill="url(#banner-sky)"/>`];
  // Faint orbits round a point far below the picture.
  for (const r of [520, 640, 780, 940]) parts.push(`<circle cx="720" cy="${H + 260}" r="${r}" fill="none" stroke="${C.orbit}" stroke-width="2" opacity="0.7"/>`);
  for (const [x, y, s] of [[90, 60, 1.8], [330, 130, 1.4], [560, 40, 1.2], [640, 250, 1], [880, 30, 1.6], [960, 220, 1.2], [1380, 80, 1.8], [470, 210, 1]]) parts.push(`<circle cx="${x}" cy="${y}" r="${s}" fill="${C.star}" opacity="0.8"/>`);
  // The eclipse at the right, its corona and two stars whose light bends past it.
  const [ex, ey] = [1290, 170];
  parts.push(`<circle cx="${ex}" cy="${ey}" r="96" fill="url(#banner-corona)"/>`, `<circle cx="${ex}" cy="${ey}" r="44" fill="${C.moon}" stroke="${C.corona}" stroke-width="3"/>`);
  for (const [sx, sy, tx, ty] of [[1400, 80, 1350, 120], [1410, 270, 1360, 230]]) {
    parts.push(`<path d="M${sx} ${sy} Q${(sx + ex) / 2 + 30} ${(sy + ey) / 2} ${tx} ${ty}" stroke="${C.bend}" stroke-width="1.6" fill="none" stroke-dasharray="3 6" opacity="0.7"/>`, `<circle cx="${sx}" cy="${sy}" r="3" fill="${C.star}"/>`);
  }
  // A ringed planet low at the left.
  const [px, py] = [160, 310];
  parts.push(
    `<path d="M${px - 110} ${py + 10} A110 26 -12 0 1 ${px + 110} ${py - 36}" stroke="${C.ring}" stroke-width="10" fill="none" opacity="0.8"/>`,
    `<circle cx="${px}" cy="${py - 12}" r="62" fill="${C.planet}"/>`,
    `<path d="M${px - 60} ${py - 24} Q${px} ${py - 40} ${px + 60} ${py - 30} M${px - 58} ${py + 4} Q${px} ${py - 12} ${px + 60} ${py - 4}" stroke="${C.planetBand}" stroke-width="10" fill="none" opacity="0.8"/>`,
    `<path d="M${px + 110} ${py - 36} A110 26 -12 0 1 ${px - 110} ${py + 10}" stroke="${C.ring}" stroke-width="10" fill="none" opacity="0.8" clip-path="url(#banner-front)"/>`,
  );
  // The hill and the telescope on it, below the title, aimed up at the eclipse.
  parts.push(`<path d="M0 420 C300 380 600 372 760 380 C980 392 1200 420 1440 410 V${H} H0 Z" fill="${C.hill}"/>`);
  const [tx, ty] = [700, 382];
  parts.push(
    `<path d="M${tx} ${ty} L${tx - 30} ${ty + 60} M${tx} ${ty} L${tx + 30} ${ty + 60} M${tx} ${ty} L${tx + 4} ${ty + 64}" stroke="${C.scopeDark}" stroke-width="5" stroke-linecap="round"/>`,
    `<g transform="rotate(-22 ${tx} ${ty})"><rect x="${tx - 40}" y="${ty - 14}" width="120" height="22" rx="4" fill="${C.scope}"/><rect x="${tx + 72}" y="${ty - 18}" width="18" height="30" rx="3" fill="${C.scopeDark}"/><rect x="${tx - 52}" y="${ty - 8}" width="14" height="10" rx="2" fill="${C.scopeDark}"/></g>`,
  );
  const defs = `<defs>
    <linearGradient id="banner-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.skyTop}"/><stop offset="1" stop-color="${C.sky}"/></linearGradient>
    <radialGradient id="banner-corona"><stop offset="0.4" stop-color="${C.corona}" stop-opacity="0.8"/><stop offset="1" stop-color="${C.corona}" stop-opacity="0"/></radialGradient>
    <clipPath id="banner-front"><rect x="0" y="${py - 12}" width="${W}" height="200"/></clipPath>
    <filter id="banner-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="21"/><feColorMatrix type="matrix" values="0 0 0 0 0.06  0 0 0 0 0.06  0 0 0 0 0.12  0 0 0 0.16 0"/></filter>
  </defs>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'scene');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `${defs}${parts.join('')}<rect width="${W}" height="${H}" filter="url(#banner-grain)" style="mix-blend-mode:multiply" opacity="0.9"/>`;
  return svg;
}
