// The home page's picture (defineCourse `hero`), in the look of the painted
// course icon: plants turning into thread. A deep blue night fills the top,
// where the title sits. At the left, flax stands in a row with small blue
// flowers; at the right, cotton plants hold open white bolls. Between them,
// below the title, ribbons of spun thread in rose, cream and indigo flow out
// of the plants and across the picture to a wound spool. A phone sees the
// middle third (xMidYMax slice), the ribbons; a desktop the plants at each
// side.

const W = 1440;
const H = 520;
/** The ground line. */
const G = 460;

const C = {
  skyTop: '#152634',
  sky: '#203848',
  ground: '#1a2a20',
  stem: '#6a9a4a',
  flax: '#8fb3e0',
  boll: '#f3ece0',
  bract: '#7a5a3a',
  thread: ['#e07a5f', '#f2d6b0', '#5a6ab8'],
  spool: '#c9a06a',
  spoolDark: '#8a6a3a',
};

/** The plants and thread as an SVG element, to fill the hero. */
export function makeBanner(): SVGSVGElement {
  const parts: string[] = [`<rect width="${W}" height="${H}" fill="url(#banner-sky)"/>`];
  for (const [x, y] of [[160, 60], [380, 110], [610, 40], [870, 90], [1090, 50], [1320, 120], [760, 200]]) parts.push(`<circle cx="${x}" cy="${y}" r="1.8" fill="${C.boll}" opacity="0.6"/>`);
  parts.push(`<rect y="${G}" width="${W}" height="${H - G}" fill="${C.ground}"/>`);
  // Ribbons of thread: from the flax and the cotton, through the middle, wound on a spool below the title.
  const spool: [number, number] = [720, 420];
  C.thread.forEach((col, i) => {
    const o = (i - 1) * 16;
    parts.push(
      `<path d="M300 ${300 + o} C440 ${280 + o} 520 ${380 + o} ${spool[0] - 40} ${spool[1] + o * 0.5}" stroke="${col}" stroke-width="10" fill="none" stroke-linecap="round" opacity="0.9"/>`,
      `<path d="M1140 ${300 - o} C1000 ${280 - o} 920 ${380 - o} ${spool[0] + 40} ${spool[1] - o * 0.5}" stroke="${col}" stroke-width="10" fill="none" stroke-linecap="round" opacity="0.9"/>`,
    );
  });
  // The spool, wound with all three.
  const [sx, sy] = spool;
  parts.push(`<rect x="${sx - 46}" y="${sy - 56}" width="92" height="14" rx="5" fill="${C.spoolDark}"/><rect x="${sx - 46}" y="${sy + 42}" width="92" height="14" rx="5" fill="${C.spoolDark}"/>`);
  C.thread.forEach((col, i) => parts.push(`<rect x="${sx - 36}" y="${sy - 42 + i * 28}" width="72" height="28" fill="${col}"/>`));
  for (let y = sy - 40; y < sy + 42; y += 6) parts.push(`<line x1="${sx - 36}" y1="${y}" x2="${sx + 36}" y2="${y + 3}" stroke="#000" stroke-width="1" opacity="0.15"/>`);
  // Flax at the left: tall thin stems, narrow leaves, small blue flowers.
  for (let i = 0; i < 9; i++) {
    const x = 40 + i * 32;
    const top = 210 + ((i * 37) % 60);
    parts.push(`<path d="M${x} ${G} C${x - 6} ${(G + top) / 2} ${x + 6} ${top + 40} ${x} ${top}" stroke="${C.stem}" stroke-width="3" fill="none"/>`);
    for (let k = 1; k < 5; k++) parts.push(`<path d="M${x} ${top + k * 44} l${k % 2 ? 12 : -12} -14" stroke="${C.stem}" stroke-width="2.4" stroke-linecap="round"/>`);
    for (let p = 0; p < 5; p++) parts.push(`<ellipse cx="${x}" cy="${top - 7}" rx="4.5" ry="8" fill="${C.flax}" transform="rotate(${p * 72} ${x} ${top})"/>`);
  }
  // Cotton at the right: branching shrubs with open bolls.
  for (const [x, h] of [[1200, 210], [1300, 250], [1390, 190]]) {
    const top = G - h;
    parts.push(`<path d="M${x} ${G} V${top} M${x} ${top + 60} l-50 -40 M${x} ${top + 110} l46 -44 M${x} ${top + 150} l-40 -30" stroke="${C.bract}" stroke-width="5" fill="none" stroke-linecap="round"/>`);
    for (const [bx, by] of [[x, top], [x - 50, top + 20], [x + 46, top + 66], [x - 40, top + 120]]) {
      parts.push(`<path d="M${bx - 16} ${by + 8} L${bx} ${by + 22} L${bx + 16} ${by + 8} Z" fill="${C.bract}"/>`);
      for (const [dx, dy, r] of [[-10, 0, 13], [10, 0, 13], [0, -10, 14]]) parts.push(`<circle cx="${bx + dx}" cy="${by + dy}" r="${r}" fill="${C.boll}"/>`);
    }
  }
  const defs = `<defs>
    <linearGradient id="banner-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.skyTop}"/><stop offset="0.7" stop-color="${C.sky}"/></linearGradient>
    <filter id="banner-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="18"/><feColorMatrix type="matrix" values="0 0 0 0 0.05  0 0 0 0 0.08  0 0 0 0 0.12  0 0 0 0.16 0"/></filter>
  </defs>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'scene');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `${defs}${parts.join('')}<rect width="${W}" height="${H}" filter="url(#banner-grain)" style="mix-blend-mode:multiply" opacity="0.9"/>`;
  return svg;
}
