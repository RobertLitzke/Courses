// The home page's picture (defineCourse `hero`): a stove and a counter in the
// colours of the course icon. A dark olive wall of tiles fills the top, where
// the title sits, darkest behind it. Along the bottom runs a wooden counter.
// In the middle, below the title, a cutting board holds the things the first
// lessons are about: a halved lemon, a bowl of salt, a head of garlic, a red
// chilli and a sprig of herbs. To the left a saucepan and to the right a
// rust-red pot sit on burners, each with a little steam that fades before it
// reaches the title. A phone sees the middle third (xMidYMax slice), the board
// and the edge of each pan; a desktop the whole width.

const W = 1440;
const H = 520;
/** The top of the counter. */
const TOP = 392;

const C = {
  wall: '#2c3217',
  wallLight: '#3d4521',
  grout: '#232811',
  counter: '#6b4a2c',
  counterDark: '#4a321e',
  board: '#c9a06a',
  boardDark: '#a67f4e',
  pot: '#8c3a24',
  potDark: '#6a2a1a',
  potLight: '#a8502f',
  rim: '#f3ead2',
  pan: '#b8a27a',
  panDark: '#8a7652',
  handle: '#2c2018',
  steam: '#f3ead2',
  hob: '#1e1610',
  flame: '#e0aa3e',
  lemon: '#f0c63e',
  lemonPith: '#fbecb0',
  salt: '#f6f2e8',
  bowl: '#3b6f73',
  garlic: '#efe6d2',
  garlicLine: '#cfc2a4',
  chilli: '#c2362a',
  leaf: '#6f9a3e',
  stem: '#4e7a2a',
};

/** A wisp of steam rising from (x, y), swaying as it climbs; it fades out by the top (banner-steam). */
function steam(x: number, y: number, height: number, sway: number, width: number): string {
  const steps = 4;
  const seg = height / steps;
  let d = `M${x} ${y}`;
  for (let i = 0; i < steps; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const y0 = y - i * seg;
    d += ` C${x + side * sway} ${y0 - seg * 0.3} ${x + side * sway} ${y0 - seg * 0.7} ${x} ${y0 - seg}`;
  }
  return `<path d="${d}" fill="none" stroke="url(#banner-steam)" stroke-width="${width}" stroke-linecap="round"/>`;
}

/** A burner: a dark ring on the counter with small flames, under a pan centred at x. */
function burner(x: number, w: number): string {
  const out = [`<rect x="${x - w / 2 - 20}" y="${TOP - 8}" width="${w + 40}" height="12" rx="4" fill="${C.hob}"/>`];
  for (let i = -4; i <= 4; i++) {
    const fx = x + (i * w) / 10;
    out.push(`<path d="M${fx - 6} ${TOP - 8} Q${fx} ${TOP - 28} ${fx + 6} ${TOP - 8} Z" fill="${C.flame}" opacity="0.9"/>`);
  }
  return out.join('');
}

/** The kitchen as an SVG element, to fill the hero. */
export function makeBanner(): SVGSVGElement {
  const parts: string[] = [`<rect width="${W}" height="${H}" fill="${C.wall}"/>`];
  // Tiles on the wall, a little lighter than the grout, under a shade that darkens toward the top.
  for (let x = -20; x < W; x += 90) for (let y = -20; y < TOP; y += 90) parts.push(`<rect x="${x + 3}" y="${y + 3}" width="84" height="84" rx="6" fill="${C.wallLight}" opacity="0.55"/>`);
  parts.push(`<rect width="${W}" height="${TOP}" fill="url(#banner-shade)"/>`);
  // The counter: a wooden top edge and a darker front.
  parts.push(`<rect y="${TOP}" width="${W}" height="${H - TOP}" fill="${C.counterDark}"/>`, `<rect y="${TOP}" width="${W}" height="22" fill="${C.counter}"/>`);
  for (let x = 40; x < W; x += 170) parts.push(`<rect x="${x}" y="${TOP + 34}" width="120" height="3" rx="1.5" fill="${C.counter}" opacity="0.5"/>`);

  // The pot on the right: a wide body, a cream rim, side handles, steam.
  const px = 1250;
  const pw = 250;
  const ph = 130;
  const top = TOP - 18 - ph;
  parts.push(
    burner(px, pw),
    `<rect x="${px - pw / 2 - 32}" y="${top + 30}" width="40" height="18" rx="9" fill="${C.potDark}"/>`,
    `<rect x="${px + pw / 2 - 8}" y="${top + 30}" width="40" height="18" rx="9" fill="${C.potDark}"/>`,
    `<path d="M${px - pw / 2} ${top} H${px + pw / 2} L${px + pw / 2 - 10} ${top + ph - 16} Q${px + pw / 2 - 12} ${top + ph} ${px + pw / 2 - 30} ${top + ph} H${px - pw / 2 + 30} Q${px - pw / 2 + 12} ${top + ph} ${px - pw / 2 + 10} ${top + ph - 16} Z" fill="${C.pot}"/>`,
    `<rect x="${px - pw / 2 + 24}" y="${top + 24}" width="20" height="${ph - 50}" rx="10" fill="${C.potLight}" opacity="0.6"/>`,
    `<rect x="${px - pw / 2 - 8}" y="${top - 10}" width="${pw + 16}" height="16" rx="8" fill="${C.rim}"/>`,
    steam(px - 50, top - 18, 120, 16, 9),
    steam(px + 40, top - 20, 150, 20, 10),
  );
  // The saucepan on the left, its long handle pointing out of the picture.
  const sx = 250;
  const sw = 200;
  const sh = 110;
  const stop = TOP - 18 - sh;
  parts.push(
    burner(sx, sw),
    `<rect x="${sx - sw / 2 - 230}" y="${stop + 14}" width="240" height="16" rx="8" fill="${C.handle}"/>`,
    `<rect x="${sx - sw / 2}" y="${stop}" width="${sw}" height="${sh}" rx="10" fill="${C.pan}"/>`,
    `<rect x="${sx - sw / 2 + 14}" y="${stop + 16}" width="14" height="${sh - 32}" rx="7" fill="#d8c8a2" opacity="0.6"/>`,
    `<rect x="${sx - sw / 2 - 6}" y="${stop - 8}" width="${sw + 12}" height="12" rx="6" fill="${C.panDark}"/>`,
    steam(sx + 10, stop - 14, 130, 14, 8),
  );

  // The cutting board in the middle, with the board's grain.
  const bx = 720;
  const bw = 440;
  parts.push(
    `<rect x="${bx - bw / 2}" y="${TOP - 26}" width="${bw}" height="30" rx="8" fill="${C.boardDark}"/>`,
    `<rect x="${bx - bw / 2}" y="${TOP - 30}" width="${bw}" height="20" rx="8" fill="${C.board}"/>`,
    `<circle cx="${bx + bw / 2 - 26}" cy="${TOP - 20}" r="6" fill="${C.boardDark}"/>`,
  );
  const on = TOP - 30; // the board's top surface
  // A bowl of salt.
  parts.push(
    `<path d="M${bx - 175} ${on - 52} H${bx - 85} Q${bx - 88} ${on} ${bx - 130} ${on} Q${bx - 172} ${on} ${bx - 175} ${on - 52} Z" fill="${C.bowl}"/>`,
    `<ellipse cx="${bx - 130}" cy="${on - 52}" rx="45" ry="9" fill="${C.salt}"/>`,
    `<path d="M${bx - 160} ${on - 54} Q${bx - 130} ${on - 70} ${bx - 100} ${on - 54} Z" fill="${C.salt}"/>`,
  );
  // A halved lemon, cut face toward us, and the other half lying beside it.
  const lx = bx - 20;
  const ly = on - 34;
  parts.push(`<ellipse cx="${lx + 60}" cy="${on - 22}" rx="38" ry="22" fill="${C.lemon}"/>`, `<circle cx="${lx}" cy="${ly}" r="34" fill="${C.lemon}"/>`, `<circle cx="${lx}" cy="${ly}" r="27" fill="${C.lemonPith}"/>`);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const a2 = a + Math.PI / 4 - 0.12;
    parts.push(`<path d="M${lx} ${ly} L${lx + 23 * Math.cos(a + 0.06)} ${ly + 23 * Math.sin(a + 0.06)} A23 23 0 0 1 ${lx + 23 * Math.cos(a2)} ${ly + 23 * Math.sin(a2)} Z" fill="${C.lemon}" opacity="0.85"/>`);
  }
  // A head of garlic.
  const gx = bx + 115;
  parts.push(
    `<path d="M${gx - 34} ${on - 4} Q${gx - 40} ${on - 46} ${gx} ${on - 52} Q${gx + 40} ${on - 46} ${gx + 34} ${on - 4} Z" fill="${C.garlic}"/>`,
    `<path d="M${gx} ${on - 52} Q${gx - 2} ${on - 64} ${gx + 4} ${on - 70}" stroke="${C.garlicLine}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    `<path d="M${gx - 14} ${on - 6} Q${gx - 18} ${on - 30} ${gx - 4} ${on - 48} M${gx + 14} ${on - 6} Q${gx + 18} ${on - 30} ${gx + 4} ${on - 48}" stroke="${C.garlicLine}" stroke-width="3" fill="none"/>`,
  );
  // A red chilli and a sprig of herbs lying on the board.
  parts.push(
    `<path d="M${bx + 160} ${on - 6} Q${bx + 200} ${on - 4} ${bx + 210} ${on - 24} Q${bx + 196} ${on - 16} ${bx + 160} ${on - 18} Z" fill="${C.chilli}"/>`,
    `<path d="M${bx + 158} ${on - 12} q-10 -2 -14 -10" stroke="${C.stem}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    `<path d="M${bx - 210} ${on - 4} L${bx - 180} ${on - 30}" stroke="${C.stem}" stroke-width="3" stroke-linecap="round"/>`,
  );
  for (const [dx, dy, rot] of [[-205, -10, -30], [-196, -18, 20], [-190, -24, -40], [-184, -30, 10]] as const) {
    parts.push(`<ellipse cx="${bx + dx}" cy="${on + dy}" rx="9" ry="4.5" fill="${C.leaf}" transform="rotate(${rot} ${bx + dx} ${on + dy})"/>`);
  }

  const defs = `<defs>
    <linearGradient id="banner-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#151a08" stop-opacity="0.75"/><stop offset="0.65" stop-color="#151a08" stop-opacity="0.35"/><stop offset="1" stop-color="#151a08" stop-opacity="0"/></linearGradient>
    <linearGradient id="banner-steam" gradientUnits="userSpaceOnUse" x1="0" y1="${TOP - 170}" x2="0" y2="${TOP - 270}"><stop offset="0" stop-color="${C.steam}" stop-opacity="0.55"/><stop offset="1" stop-color="${C.steam}" stop-opacity="0"/></linearGradient>
    <filter id="banner-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="11"/><feColorMatrix type="matrix" values="0 0 0 0 0.15  0 0 0 0 0.12  0 0 0 0 0.06  0 0 0 0.18 0"/></filter>
  </defs>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'scene');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `${defs}${parts.join('')}<rect width="${W}" height="${H}" filter="url(#banner-grain)" style="mix-blend-mode:multiply" opacity="0.9"/>`;
  return svg;
}
