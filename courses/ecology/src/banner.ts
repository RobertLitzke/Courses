// The home page's picture (defineCourse `hero`), in the look of the painted
// course icon: a valley in the Pacific Northwest at dusk. A dark olive sky
// fills the top, where the title sits. Below, blue mountains, a dark fir forest
// in two ranks and a meadow along the foot, where a deer stands below the
// title and a hawk circles at one side. A phone sees the middle third
// (xMidYMax slice), a desktop the whole valley.

const W = 1440;
const H = 520;

const C = {
  sky: '#2c3a12',
  skyTop: '#1c260a',
  glow: '#6a7a3a',
  mountain: '#3f5a5a',
  snow: '#b8c8c0',
  firFar: '#1f3a2a',
  firNear: '#14281c',
  meadow: '#5a7a2a',
  meadowNear: '#46611f',
  deer: '#c98a4a',
  deerDark: '#8a5a2e',
  hawk: '#1a1408',
};

/** A fir: stacked triangles, `h` tall, its base at (x, y). */
const fir = (x: number, y: number, h: number) =>
  `<path d="M${x} ${y - h} L${x + h * 0.22} ${y - h * 0.55} L${x + h * 0.12} ${y - h * 0.55} L${x + h * 0.32} ${y - h * 0.15} L${x + 3} ${y - h * 0.15} V${y} H${x - 3} V${y - h * 0.15} L${x - h * 0.32} ${y - h * 0.15} L${x - h * 0.12} ${y - h * 0.55} L${x - h * 0.22} ${y - h * 0.55} Z"/>`;

/** The valley as an SVG element, to fill the hero. */
export function makeBanner(): SVGSVGElement {
  const parts: string[] = [`<rect width="${W}" height="${H}" fill="url(#banner-sky)"/>`];
  // Mountains with snow on the peaks.
  const peaks: [number, number][] = [[-40, 330], [150, 230], [330, 300], [520, 250], [700, 320], [900, 240], [1100, 290], [1280, 220], [1480, 320]];
  parts.push(`<path d="M${peaks.map(([x, y]) => `${x} ${y}`).join(' L')} V${H} H-40 Z" fill="${C.mountain}"/>`);
  for (const [x, y] of peaks.slice(1, -1)) if (y < 270) parts.push(`<path d="M${x} ${y} L${x + 26} ${y + 20} L${x + 10} ${y + 16} L${x} ${y + 26} L${x - 12} ${y + 16} L${x - 26} ${y + 20} Z" fill="${C.snow}" opacity="0.8"/>`);
  // Two ranks of firs, far and near.
  const far: string[] = [];
  for (let x = -20, i = 0; x < W + 20; x += 34, i++) far.push(fir(x, 380 + (i % 3) * 4, 70 + ((i * 29) % 30)));
  parts.push(`<rect y="360" width="${W}" height="40" fill="${C.firFar}"/><g fill="${C.firFar}">${far.join('')}</g>`);
  const near: string[] = [];
  for (let x = -10, i = 0; x < W + 20; x += 52, i++) if (x < 520 || x > 920) near.push(fir(x, 440, 110 + ((i * 41) % 50)));
  // The meadow and the deer below the title, the near firs either side.
  parts.push(`<path d="M0 410 C300 396 600 404 900 400 C1100 398 1300 404 1440 410 V${H} H0 Z" fill="${C.meadow}"/>`, `<g fill="${C.firNear}">${near.join('')}</g>`, `<path d="M0 450 C400 440 1000 440 1440 450 V${H} H0 Z" fill="${C.meadowNear}"/>`);
  const dx = 720;
  const dy = 404;
  parts.push(`<g transform="translate(${dx} ${dy})">
    <path d="M-34 -6 C-34 -26 18 -30 30 -18 L34 -8 C30 4 -30 6 -34 -6 Z" fill="${C.deer}"/>
    <path d="M24 -18 L34 -50 L46 -48 L40 -16 Z" fill="${C.deer}"/>
    <path d="M30 -56 C38 -64 52 -60 56 -52 L46 -46 L32 -48 Z" fill="${C.deer}"/>
    <path d="M32 -56 l-8 -10 M36 -58 l2 -12" stroke="${C.deerDark}" stroke-width="3" stroke-linecap="round"/>
    <path d="M38 -60 l-8 -16 l-6 4 M44 -60 l6 -16 l6 2" stroke="${C.deerDark}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M-28 0 V30 M-18 2 V30 M18 0 V30 M26 -2 V30" stroke="${C.deer}" stroke-width="5" stroke-linecap="round"/>
    <path d="M-34 -14 l-6 -6" stroke="${C.deerDark}" stroke-width="4" stroke-linecap="round"/>
  </g>`);
  // A hawk circling at the right.
  parts.push(`<path d="M1180 140 q-30 -18 -60 -6 q24 2 36 14 q-4 -10 24 -8 q28 -2 24 8 q12 -12 36 -14 q-30 -12 -60 6 Z" fill="${C.hawk}"/>`);
  const defs = `<defs>
    <linearGradient id="banner-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.skyTop}"/><stop offset="0.4" stop-color="${C.sky}"/><stop offset="0.62" stop-color="${C.glow}"/></linearGradient>
    <filter id="banner-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4"/><feColorMatrix type="matrix" values="0 0 0 0 0.1  0 0 0 0 0.1  0 0 0 0 0.04  0 0 0 0.16 0"/></filter>
  </defs>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'scene');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `${defs}${parts.join('')}<rect width="${W}" height="${H}" filter="url(#banner-grain)" style="mix-blend-mode:multiply" opacity="0.9"/>`;
  return svg;
}
