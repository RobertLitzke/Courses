// The home page's picture (defineCourse `hero`), in the look of the painted
// course icon: a fallen log going back into the soil. A dark forest green
// fills the top, where the title sits, with the trunks of standing firs
// fading into it at each side. Below, a mossy log lies across the left, soft
// and broken at its end; shelf fungi grow from it and small mushrooms from
// the litter. Under the floor, a cutaway of soil holds pale fungal threads, a
// worm and the brown crumbs of rotted wood. A phone sees the middle third
// (xMidYMax slice), a desktop the whole log.

const W = 1440;
const H = 520;
/** The top of the forest floor. */
const FLOOR = 410;

const C = {
  skyTop: '#16201b',
  sky: '#23302a',
  trunk: '#2f2a20',
  log: '#6a4a2c',
  logDark: '#4a3220',
  wood: '#c9a06a',
  moss: '#6a8a3a',
  shelf: '#e2b56e',
  shelfDark: '#c9824a',
  litter: '#7a4e2a',
  leaf: '#c9824a',
  soil: '#2e1e14',
  crumb: '#5a3a22',
  thread: '#efe2c8',
  worm: '#d98a7a',
  cap: '#e2b56e',
  stem: '#eadcc0',
  fern: '#4a7a3a',
};

/** A small mushroom on the floor at x, `h` tall. */
const shroom = (x: number, h: number) =>
  `<rect x="${x - 3}" y="${FLOOR - h}" width="6" height="${h}" rx="3" fill="${C.stem}"/><path d="M${x - h * 0.5} ${FLOOR - h + 2} Q${x} ${FLOOR - h * 1.6} ${x + h * 0.5} ${FLOOR - h + 2} Z" fill="${C.cap}"/>`;

/** The forest floor as an SVG element, to fill the hero. */
export function makeBanner(): SVGSVGElement {
  const parts: string[] = [`<rect width="${W}" height="${H}" fill="url(#banner-sky)"/>`];
  // Standing trunks at the sides, fading upward.
  for (const [x, w] of [[60, 70], [250, 46], [1180, 56], [1350, 80], [430, 26], [1020, 30]]) parts.push(`<rect x="${x - w / 2}" y="0" width="${w}" height="${FLOOR}" fill="url(#banner-trunk)"/>`);
  // A fern either side of the middle.
  for (const [x, dir] of [[560, -1], [900, 1]] as const) {
    for (let i = 0; i < 5; i++) {
      const a = dir * (20 + i * 14);
      parts.push(`<path d="M${x} ${FLOOR} q${dir * 10} -50 ${dir * (30 + i * 10)} ${-60 + i * 8}" stroke="${C.fern}" stroke-width="4" fill="none" stroke-linecap="round" transform="rotate(${a / 4} ${x} ${FLOOR})"/>`);
    }
  }
  // The soil, its threads, crumbs of rotted wood and a worm.
  parts.push(`<rect y="${FLOOR}" width="${W}" height="${H - FLOOR}" fill="${C.soil}"/>`);
  for (let i = 0; i < 4; i++) {
    let d = `M-10 ${FLOOR + 24 + i * 24}`;
    for (let x = 0; x < W + 60; x += 60) d += ` q30 ${i % 2 ? 10 : -10} 60 0`;
    parts.push(`<path d="${d}" stroke="${C.thread}" stroke-width="1.4" fill="none" opacity="${0.5 - i * 0.08}"/>`);
  }
  for (let i = 0; i < 40; i++) parts.push(`<rect x="${(i * 137) % W}" y="${FLOOR + 20 + ((i * 53) % 90)}" width="${6 + (i % 4) * 2}" height="5" rx="2" fill="${C.crumb}"/>`);
  parts.push(`<path d="M640 470 c20 -14 40 14 60 0 s40 -14 56 2" stroke="${C.worm}" stroke-width="8" fill="none" stroke-linecap="round"/>`);
  // Leaf litter along the floor.
  parts.push(`<path d="M0 ${FLOOR + 6} C300 ${FLOOR - 8} 700 ${FLOOR + 4} 1000 ${FLOOR - 6} C1200 ${FLOOR - 10} 1360 ${FLOOR} 1440 ${FLOOR - 4} V${FLOOR + 12} H0 Z" fill="${C.litter}"/>`);
  for (let x = 10, i = 0; x < W; x += 38, i++) parts.push(`<ellipse cx="${x}" cy="${FLOOR - 1 + (i % 3) * 3}" rx="12" ry="4" fill="${i % 3 ? C.leaf : C.moss}" opacity="0.85" transform="rotate(${(i * 41) % 60 - 30} ${x} ${FLOOR})"/>`);
  // The log, lying from the left edge toward the middle, its end broken and soft.
  const ly = FLOOR - 50;
  parts.push(
    `<path d="M-20 ${ly - 50} H380 C392 ${ly - 40} 400 ${ly - 30} 396 ${ly - 16} C404 ${ly - 4} 398 ${ly + 10} 404 ${ly + 22} C396 ${ly + 36} 386 ${ly + 46} 380 ${ly + 50} H-20 Z" fill="${C.log}"/>`,
    `<path d="M-20 ${ly + 20} H380 V${ly + 50} H-20 Z" fill="${C.logDark}" opacity="0.6"/>`,
    `<ellipse cx="386" cy="${ly}" rx="18" ry="48" fill="${C.wood}"/>`,
    `<path d="M-20 ${ly - 50} H380 C370 ${ly - 62} 300 ${ly - 58} 260 ${ly - 60} C180 ${ly - 64} 100 ${ly - 56} -20 ${ly - 60} Z" fill="${C.moss}"/>`,
  );
  // Shelf fungi on the log's side.
  for (const [x, y, w] of [[120, ly - 4, 46], [170, ly + 14, 36], [300, ly - 10, 40]]) {
    parts.push(`<path d="M${x - w / 2} ${y} Q${x} ${y - w * 0.5} ${x + w / 2} ${y} Q${x} ${y + w * 0.16} ${x - w / 2} ${y} Z" fill="${C.shelf}"/><path d="M${x - w / 2 + 6} ${y - 4} Q${x} ${y - w * 0.36} ${x + w / 2 - 6} ${y - 4}" stroke="${C.shelfDark}" stroke-width="2" fill="none"/>`);
  }
  // Small mushrooms below the title and at the right.
  parts.push(shroom(680, 26), shroom(710, 18), shroom(780, 22), shroom(1100, 34), shroom(1130, 22), shroom(1280, 28));
  const defs = `<defs>
    <linearGradient id="banner-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.skyTop}"/><stop offset="0.7" stop-color="${C.sky}"/></linearGradient>
    <linearGradient id="banner-trunk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.trunk}" stop-opacity="0.2"/><stop offset="1" stop-color="${C.trunk}"/></linearGradient>
    <filter id="banner-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="15"/><feColorMatrix type="matrix" values="0 0 0 0 0.1  0 0 0 0 0.1  0 0 0 0 0.05  0 0 0 0.16 0"/></filter>
  </defs>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'scene');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `${defs}${parts.join('')}<rect width="${W}" height="${H}" filter="url(#banner-grain)" style="mix-blend-mode:multiply" opacity="0.9"/>`;
  return svg;
}
