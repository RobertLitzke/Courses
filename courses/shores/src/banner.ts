// The home page's picture (defineCourse `hero`), in the look of the painted
// course icon: a shore that moves. A deep sea green sky fills the top, where
// the title sits, warming to a low sun at the left. At the right a bluff of
// layered sand stands with firs on top, one leaning over the edge where the
// bluff is wearing back; its sand runs out along the beach as a curving spit.
// Below the title the tide comes in over the beach in rows of foam, and a
// heron stands in the shallows. A phone sees the middle third (xMidYMax
// slice), a desktop the bluff and the sun too.

const W = 1440;
const H = 520;

const C = {
  skyTop: '#0e2a26',
  sky: '#17403a',
  dusk: '#b86a4a',
  sun: '#f0a868',
  sea: '#1e5a5a',
  seaNear: '#2a6a66',
  foam: '#d8d2c0',
  sand: '#d9b88a',
  bluff: ['#c9a06a', '#a8784a', '#d9b88a', '#8a5a3a'],
  fir: '#123026',
  heron: '#9aa8a8',
  heronDark: '#4a5656',
  water: '#5aa8a0',
};

/** The shore as an SVG element, to fill the hero. */
export function makeBanner(): SVGSVGElement {
  const parts: string[] = [`<rect width="${W}" height="${H}" fill="url(#banner-sky)"/>`];
  parts.push(`<circle cx="300" cy="320" r="90" fill="${C.sun}" opacity="0.2"/>`, `<circle cx="300" cy="320" r="44" fill="${C.sun}"/>`);
  // The sea, its horizon a little below the title.
  parts.push(`<rect y="336" width="${W}" height="${H - 336}" fill="${C.sea}"/>`, `<rect x="200" y="340" width="200" height="4" fill="${C.sun}" opacity="0.6"/><rect x="240" y="352" width="120" height="3" fill="${C.sun}" opacity="0.4"/>`);
  // The beach and the spit, curving out from the bluff toward the middle.
  parts.push(`<path d="M1440 380 C1200 380 900 392 700 410 C600 418 560 426 600 432 C800 440 1100 430 1440 436 Z" fill="${C.sand}"/>`, `<path d="M0 470 C300 456 800 452 1440 460 V${H} H0 Z" fill="${C.sand}"/>`);
  // Rows of foam where the tide comes in.
  for (let row = 0; row < 3; row++) {
    const y = 444 + row * 9;
    let d = `M-10 ${y}`;
    for (let x = -10; x < W + 40; x += 48) d += ` q12 -6 24 0 t24 0`;
    parts.push(`<path d="${d}" stroke="${C.foam}" stroke-width="2.6" fill="none" opacity="${0.8 - row * 0.2}"/>`);
  }
  // The bluff at the right, in bands of sand and clay, wearing back at its face.
  const face = 'M1440 160 H1250 C1230 200 1220 230 1200 260 C1190 300 1170 340 1150 384 H1440 Z';
  const bands = C.bluff.map((c, i) => `<rect x="1100" y="${160 + i * 56}" width="400" height="56" fill="${c}"/>`).join('');
  parts.push(`<clipPath id="banner-bluff"><path d="${face}"/></clipPath><g clip-path="url(#banner-bluff)">${bands}</g>`);
  // Firs on top, one leaning out over the edge.
  for (const x of [1300, 1340, 1380, 1420]) parts.push(`<path d="M${x - 16} 164 L${x} ${98 - (x % 3) * 8} L${x + 16} 164 Z" fill="${C.fir}"/>`);
  parts.push(`<path d="M1238 170 L1206 108 L1262 158 Z" fill="${C.fir}"/>`);
  // A heron in the shallows below the title.
  const hx = 760;
  const hy = 440;
  parts.push(`<g transform="translate(${hx} ${hy})">
    <path d="M-4 -6 L-8 22 M4 -6 L6 22" stroke="${C.heronDark}" stroke-width="2.5"/>
    <path d="M-26 -30 C-20 -46 14 -48 18 -32 C16 -20 -6 -10 -22 -14 Z" fill="${C.heron}"/>
    <path d="M10 -36 C18 -56 6 -64 14 -80" stroke="${C.heron}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M14 -80 L36 -76 L14 -74 Z" fill="#d9b04a"/>
    <path d="M-26 -30 L-40 -22 L-22 -20 Z" fill="${C.heronDark}"/>
  </g>`, `<ellipse cx="${hx}" cy="${hy + 22}" rx="30" ry="4" fill="${C.water}" opacity="0.6"/>`);
  const defs = `<defs>
    <linearGradient id="banner-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.skyTop}"/><stop offset="0.38" stop-color="${C.sky}"/><stop offset="0.65" stop-color="${C.dusk}"/></linearGradient>
    <filter id="banner-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="20"/><feColorMatrix type="matrix" values="0 0 0 0 0.05  0 0 0 0 0.1  0 0 0 0 0.08  0 0 0 0.16 0"/></filter>
  </defs>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'scene');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `${defs}${parts.join('')}<rect width="${W}" height="${H}" filter="url(#banner-grain)" style="mix-blend-mode:multiply" opacity="0.9"/>`;
  return svg;
}
