// The home page's picture (defineCourse `hero`), in the look of the painted
// course icon: a cutaway from bedrock up to a garden. A dark grey-olive sky
// fills the top, where the title sits. Below, a garden's surface with a few
// young plants; under it the soil in its layers, dark topsoil, paler subsoil,
// then broken stones, then cracked bedrock across the foot, each layer coarser
// than the one above. A weathered boulder splits at the left, and roots reach
// down from the plants. A phone sees the middle third (xMidYMax slice), a
// desktop the boulder too.

const W = 1440;
const H = 520;
/** The garden's surface. */
const SURFACE = 360;

const C = {
  skyTop: '#26271f',
  sky: '#3c3d33',
  glow: '#5a5a40',
  top: '#3a2618',
  sub: '#8a5a32',
  stones: '#6a6258',
  stone: '#a89a88',
  rock: '#5a5650',
  crack: '#2e2c28',
  leaf: '#6a9a3a',
  stem: '#4a7a2a',
  root: '#e3c27a',
  boulder: '#8a8478',
  boulderDark: '#6a6458',
  crumb: '#c1693c',
};

/** The cutaway as an SVG element, to fill the hero. */
export function makeBanner(): SVGSVGElement {
  const parts: string[] = [`<rect width="${W}" height="${H}" fill="url(#banner-sky)"/>`];
  // Layers, top to bottom.
  parts.push(
    `<path d="M0 ${SURFACE} C360 ${SURFACE - 8} 1080 ${SURFACE - 8} 1440 ${SURFACE} V${H} H0 Z" fill="${C.top}"/>`,
    `<path d="M0 400 C400 394 1000 406 1440 398 V${H} H0 Z" fill="${C.sub}"/>`,
    `<path d="M0 440 C400 434 1000 446 1440 438 V${H} H0 Z" fill="${C.stones}"/>`,
    `<path d="M0 476 C400 470 1000 480 1440 474 V${H} H0 Z" fill="${C.rock}"/>`,
  );
  // Crumbs in the subsoil, stones in the stone layer, cracks in the bedrock.
  for (let i = 0; i < 80; i++) parts.push(`<circle cx="${(i * 89) % W}" cy="${406 + ((i * 23) % 28)}" r="${1.6 + (i % 3)}" fill="${C.crumb}" opacity="0.7"/>`);
  for (let i = 0; i < 60; i++) parts.push(`<path d="M${(i * 113) % W} ${446 + ((i * 17) % 24)} l${8 + (i % 4) * 3} -6 l${6 + (i % 3) * 3} 6 l-6 ${6 + (i % 2) * 2} Z" fill="${C.stone}"/>`);
  for (let x = 30; x < W; x += 140) parts.push(`<path d="M${x} 480 l10 14 l-6 10 l12 16" stroke="${C.crack}" stroke-width="3" fill="none"/>`);
  // Plants on the surface, with roots down into the soil.
  for (const [x, h] of [[560, 40], [650, 56], [740, 46], [830, 60], [920, 38]]) {
    parts.push(
      `<path d="M${x} ${SURFACE} C${x - 3} ${SURFACE - h / 2} ${x + 3} ${SURFACE - h / 2} ${x} ${SURFACE - h}" stroke="${C.stem}" stroke-width="4" fill="none"/>`,
      `<path d="M${x} ${SURFACE - h + 6} q-12 -18 -34 -14 q8 20 34 14 Z M${x} ${SURFACE - h + 16} q12 -18 32 -12 q-8 18 -32 12 Z" fill="${C.leaf}"/>`,
      `<path d="M${x} ${SURFACE} c-4 16 -14 24 -18 40 M${x} ${SURFACE} c4 20 2 34 8 52 M${x} ${SURFACE + 20} c10 8 16 14 22 26" stroke="${C.root}" stroke-width="2" fill="none" opacity="0.8"/>`,
    );
  }
  // The boulder at the left, split by frost, a wedge of it fallen away.
  const bx = 220;
  parts.push(
    `<path d="M${bx - 150} ${SURFACE + 4} C${bx - 160} ${SURFACE - 90} ${bx - 80} ${SURFACE - 160} ${bx} ${SURFACE - 160} L${bx + 20} ${SURFACE - 70} L${bx - 10} ${SURFACE + 4} Z" fill="${C.boulder}"/>`,
    `<path d="M${bx + 16} ${SURFACE - 160} C${bx + 110} ${SURFACE - 150} ${bx + 160} ${SURFACE - 90} ${bx + 150} ${SURFACE + 4} L${bx + 14} ${SURFACE + 4} L${bx + 44} ${SURFACE - 72} Z" fill="${C.boulderDark}"/>`,
    `<path d="M${bx + 190} ${SURFACE + 2} l24 -30 l30 6 l10 24 Z" fill="${C.boulder}"/>`,
    `<path d="M${bx + 270} ${SURFACE + 2} l10 -14 l16 4 l4 10 Z" fill="${C.boulderDark}"/>`,
  );
  // A boulder at the right, rounder, half buried.
  parts.push(`<path d="M1150 ${SURFACE + 2} C1150 ${SURFACE - 90} 1340 ${SURFACE - 100} 1350 ${SURFACE + 2} Z" fill="${C.boulderDark}"/>`);
  const defs = `<defs>
    <linearGradient id="banner-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.skyTop}"/><stop offset="0.5" stop-color="${C.sky}"/><stop offset="0.7" stop-color="${C.glow}"/></linearGradient>
    <filter id="banner-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="19"/><feColorMatrix type="matrix" values="0 0 0 0 0.1  0 0 0 0 0.1  0 0 0 0 0.06  0 0 0 0.16 0"/></filter>
  </defs>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'scene');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `${defs}${parts.join('')}<rect width="${W}" height="${H}" filter="url(#banner-grain)" style="mix-blend-mode:multiply" opacity="0.9"/>`;
  return svg;
}
