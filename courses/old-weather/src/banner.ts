// The home page's picture (defineCourse `hero`), in the look of the painted
// course icon: a cliff that keeps a record of old weather. A dusky brown sky
// fills the top, where the title sits, with a low sun and cream clouds at the
// sides. Below, a cliff face runs across the picture in layers: sandstone
// with the sloping lines of old dunes, thin dark and pale bands of a lake's
// yearly mud, a red soil, a coal seam and a gravel bed. A phone sees the
// middle third (xMidYMax slice), a desktop the clouds and sun too.

const W = 1440;
const H = 520;
/** The top of the cliff. */
const TOP = 330;

const C = {
  skyTop: '#2a2018',
  sky: '#3a2c20',
  dusk: '#8a5a3a',
  sun: '#f0c27a',
  cloud: '#f1e3c8',
  cloudShade: '#d9c4a0',
  grass: '#5a6a2a',
  sand: '#d9a45b',
  sandLine: '#b8843e',
  varveDark: '#5a4a3a',
  varveLight: '#c9b48a',
  redSoil: '#a8452e',
  coal: '#1e1814',
  gravel: '#8a7a66',
  pebble: '#b8a890',
};

/** A cloud of overlapping puffs, its base centred at (x, y). */
const cloud = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="90" ry="22" fill="${C.cloudShade}"/><circle cx="-40" cy="-16" r="30" fill="${C.cloud}"/><circle cx="6" cy="-30" r="40" fill="${C.cloud}"/><circle cx="50" cy="-12" r="26" fill="${C.cloud}"/><rect x="-80" y="-14" width="160" height="14" fill="${C.cloud}"/></g>`;

/** The cliff as an SVG element, to fill the hero. */
export function makeBanner(): SVGSVGElement {
  const parts: string[] = [`<rect width="${W}" height="${H}" fill="url(#banner-sky)"/>`];
  parts.push(`<circle cx="1210" cy="290" r="80" fill="${C.sun}" opacity="0.18"/>`, `<circle cx="1210" cy="290" r="38" fill="${C.sun}"/>`);
  parts.push(cloud(150, 270, 0.9), cloud(1320, 240, 0.8));
  // The cliff's layers, top to bottom.
  const layers: [number, string][] = [[TOP, C.grass], [TOP + 10, C.sand], [TOP + 70, C.varveDark], [TOP + 100, C.redSoil], [TOP + 130, C.coal], [TOP + 144, C.gravel]];
  layers.forEach(([y, fill], i) => parts.push(`<rect y="${y}" width="${W}" height="${(layers[i + 1]?.[0] ?? H) - y}" fill="${fill}"/>`));
  // Cross-bedding in the sandstone: sets of sloping lines, the dunes' old faces.
  for (let x = -40; x < W; x += 120) for (let k = 0; k < 6; k++) parts.push(`<line x1="${x + k * 16}" y1="${TOP + 14}" x2="${x + k * 16 + 50}" y2="${TOP + 66}" stroke="${C.sandLine}" stroke-width="2"/>`);
  for (let x = -40; x < W; x += 120) parts.push(`<line x1="${x}" y1="${TOP + 40}" x2="${x + 120}" y2="${TOP + 40}" stroke="${C.sandLine}" stroke-width="2"/>`);
  // Varves: thin pairs of pale and dark bands.
  for (let y = TOP + 72; y < TOP + 98; y += 6) parts.push(`<rect y="${y}" width="${W}" height="2.4" fill="${C.varveLight}" opacity="0.8"/>`);
  // Pebbles in the gravel.
  for (let i = 0; i < 90; i++) parts.push(`<ellipse cx="${(i * 97) % W}" cy="${TOP + 152 + ((i * 31) % 34)}" rx="${5 + (i % 3) * 2}" ry="${4 + (i % 2) * 2}" fill="${C.pebble}"/>`);
  // Grass tufts along the top.
  for (let x = 8; x < W; x += 22) parts.push(`<path d="M${x} ${TOP + 2} l-4 -10 M${x} ${TOP + 2} l2 -12 M${x} ${TOP + 2} l7 -8" stroke="${C.grass}" stroke-width="2.4" stroke-linecap="round"/>`);
  const defs = `<defs>
    <linearGradient id="banner-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.skyTop}"/><stop offset="0.35" stop-color="${C.sky}"/><stop offset="0.63" stop-color="${C.dusk}"/></linearGradient>
    <filter id="banner-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="16"/><feColorMatrix type="matrix" values="0 0 0 0 0.14  0 0 0 0 0.1  0 0 0 0 0.05  0 0 0 0.16 0"/></filter>
  </defs>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'scene');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `${defs}${parts.join('')}<rect width="${W}" height="${H}" filter="url(#banner-grain)" style="mix-blend-mode:multiply" opacity="0.9"/>`;
  return svg;
}
