// The home page's picture (defineCourse `hero`), in the look of the painted
// course icon: mushrooms on a forest floor at night, and the threads under
// them. A plum night sky fills the top, where the title sits. Below, a bank
// of leaf litter crosses the picture; under it, a cutaway of dark soil shows
// pale threads of mycelium running between the mushrooms. Red-capped
// mushrooms with cream spots stand at each side, small ones below the title,
// and a few points of foxfire glow in the litter. A phone sees the middle
// third (xMidYMax slice), a desktop the big mushrooms too.

const W = 1440;
const H = 520;
/** The top of the forest floor. */
const FLOOR = 396;

const C = {
  sky: '#3e2033',
  skyTop: '#26121f',
  glow: '#6a3442',
  litter: '#6a3a24',
  litterLight: '#8a4f2c',
  soil: '#2a1610',
  thread: '#efe2c8',
  cap: '#c8402e',
  capDark: '#9a2e22',
  spot: '#f3e6cc',
  stem: '#eadcc0',
  stemShade: '#c9b897',
  gill: '#b89a78',
  foxfire: '#9fe0b0',
  leaf: '#e8913a',
};

/** A mushroom standing on the floor at x: a stem `h` tall under a cap `r` wide. */
function mushroom(x: number, h: number, r: number, tilt = 0): string {
  const y = FLOOR + 4;
  const top = y - h;
  const sw = r * 0.32;
  const spots = [[-0.5, -0.45, 0.12], [0.1, -0.7, 0.14], [0.55, -0.35, 0.1], [-0.15, -0.3, 0.08]]
    .map(([dx, dy, s]) => `<circle cx="${x + dx * r}" cy="${top + dy * r * 0.8}" r="${s * r}" fill="${C.spot}"/>`).join('');
  return `<g transform="rotate(${tilt} ${x} ${y})">
    <path d="M${x - sw / 2} ${y} C${x - sw / 2 - 4} ${(y + top) / 2} ${x - sw / 2 + 2} ${top + 6} ${x - sw * 0.4} ${top} H${x + sw * 0.4} C${x + sw / 2 - 2} ${top + 6} ${x + sw / 2 + 4} ${(y + top) / 2} ${x + sw / 2} ${y} Z" fill="${C.stem}"/>
    <rect x="${x + sw * 0.1}" y="${top + 8}" width="${sw * 0.25}" height="${h - 14}" rx="${sw * 0.12}" fill="${C.stemShade}" opacity="0.7"/>
    <path d="M${x - r} ${top + 2} Q${x} ${top + r * 0.22} ${x + r} ${top + 2} Z" fill="${C.gill}"/>
    <path d="M${x - r} ${top + 2} C${x - r} ${top - r * 0.9} ${x + r} ${top - r * 0.9} ${x + r} ${top + 2} Z" fill="${C.cap}"/>
    <path d="M${x - r * 0.1} ${top - r * 0.66} C${x + r * 0.6} ${top - r * 0.62} ${x + r * 0.95} ${top - r * 0.2} ${x + r} ${top + 2} L${x + r * 0.8} ${top + 2} C${x + r * 0.7} ${top - r * 0.3} ${x + r * 0.4} ${top - r * 0.55} ${x - r * 0.1} ${top - r * 0.66} Z" fill="${C.capDark}" opacity="0.6"/>
    ${spots}
  </g>`;
}

/** The forest floor as an SVG element, to fill the hero. */
export function makeBanner(): SVGSVGElement {
  const parts: string[] = [`<rect width="${W}" height="${H}" fill="url(#banner-sky)"/>`];
  for (const [x, y] of [[90, 60], [300, 140], [520, 50], [610, 230], [880, 40], [990, 170], [1180, 80], [1360, 150], [760, 120]]) parts.push(`<circle cx="${x}" cy="${y}" r="1.6" fill="${C.spot}" opacity="0.6"/>`);
  // The soil and the leaf litter on top of it.
  parts.push(`<rect y="${FLOOR}" width="${W}" height="${H - FLOOR}" fill="${C.soil}"/>`);
  // Mycelium: pale threads wandering through the soil and joining the mushrooms.
  const threads: string[] = [];
  const ys = [430, 452, 476, 500];
  for (const [i, y] of ys.entries()) {
    let d = `M-10 ${y}`;
    for (let x = 0; x <= W + 40; x += 80) d += ` Q${x + 40} ${y + (((i + x / 80) % 2) ? 14 : -14)} ${x + 80} ${y + ((x / 80 + i) % 3 - 1) * 6}`;
    threads.push(`<path d="${d}" stroke="${C.thread}" stroke-width="${1.6 - i * 0.2}" fill="none" opacity="${0.55 - i * 0.08}"/>`);
  }
  for (const x of [190, 360, 640, 720, 800, 1100, 1270]) threads.push(`<path d="M${x} ${FLOOR + 6} C${x - 20} ${FLOOR + 40} ${x + 30} ${FLOOR + 70} ${x - 10} ${H}" stroke="${C.thread}" stroke-width="1.3" fill="none" opacity="0.45"/>`);
  parts.push(...threads);
  parts.push(`<path d="M0 ${FLOOR + 6} C200 ${FLOOR - 10} 400 ${FLOOR + 2} 620 ${FLOOR - 6} C860 ${FLOOR - 14} 1100 ${FLOOR + 4} 1440 ${FLOOR - 8} V${FLOOR + 14} H0 Z" fill="${C.litter}"/>`);
  for (let x = 10, i = 0; x < W; x += 46, i++) parts.push(`<ellipse cx="${x}" cy="${FLOOR - 2 + (i % 3) * 3}" rx="14" ry="5" fill="${i % 4 ? C.litterLight : C.leaf}" opacity="0.8" transform="rotate(${(i * 37) % 60 - 30} ${x} ${FLOOR})"/>`);
  // Foxfire: a few points of green glow in the litter.
  for (const x of [470, 930, 1040, 320]) parts.push(`<circle cx="${x}" cy="${FLOOR + 2}" r="12" fill="${C.foxfire}" opacity="0.12"/><circle cx="${x}" cy="${FLOOR + 2}" r="3" fill="${C.foxfire}" opacity="0.8"/>`);
  // Mushrooms: two big ones at each side, a small cluster below the title.
  parts.push(mushroom(230, 190, 120, -4), mushroom(380, 90, 52, 6), mushroom(1220, 210, 130, 3), mushroom(1070, 80, 44, -8), mushroom(690, 54, 32, -6), mushroom(744, 70, 40, 4), mushroom(790, 34, 20, 10));
  const defs = `<defs>
    <linearGradient id="banner-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.skyTop}"/><stop offset="0.5" stop-color="${C.sky}"/><stop offset="0.76" stop-color="${C.glow}"/></linearGradient>
    <filter id="banner-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="8"/><feColorMatrix type="matrix" values="0 0 0 0 0.15  0 0 0 0 0.06  0 0 0 0 0.1  0 0 0 0.16 0"/></filter>
  </defs>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'scene');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `${defs}${parts.join('')}<rect width="${W}" height="${H}" filter="url(#banner-grain)" style="mix-blend-mode:multiply" opacity="0.9"/>`;
  return svg;
}
