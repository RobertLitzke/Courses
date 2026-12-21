// The home page's picture (defineCourse `hero`), in the look of the painted
// course icon: dusk over low hills. The sky runs from the course's violet at
// the top, where the title sits, to a band of orange along the horizon; a
// cream moon hangs to the right. Dark hills and a line of trees close the
// foot. Bats hunt low over the trees, and one, below the title, sends out
// faint arcs of sound toward a moth. A phone sees the middle third (xMidYMax
// slice), a desktop the moon and more bats.

const W = 1440;
const H = 520;

const C = {
  night: '#2b1840',
  dusk: '#6a3558',
  glow: '#e8904a',
  gold: '#f2c36a',
  moon: '#f5e3bd',
  hill: '#1e1030',
  hillNear: '#140a22',
  tree: '#120819',
  bat: '#140a1e',
  echo: '#f2d9a8',
  moth: '#e8d6b0',
};

/** A bat in flight at (x, y), wings spread, `s` its scale and `tilt` its roll in degrees. */
function bat(x: number, y: number, s: number, tilt = 0): string {
  const wing = 'M0 0 C-8 -10 -22 -14 -38 -8 C-32 -4 -30 2 -32 6 C-26 2 -20 4 -16 8 C-12 4 -6 4 0 6 C6 4 12 4 16 8 C20 4 26 2 32 6 C30 2 32 -4 38 -8 C22 -14 8 -10 0 0 Z';
  const head = '<path d="M-4 -2 L-5 -8 L-2 -4 L2 -4 L5 -8 L4 -2 Q0 4 -4 -2 Z"/>';
  return `<g transform="translate(${x} ${y}) rotate(${tilt}) scale(${s})" fill="${C.bat}"><path d="${wing}"/>${head}</g>`;
}

/** The dusk scene as an SVG element, to fill the hero. */
export function makeBanner(): SVGSVGElement {
  const parts: string[] = [`<rect width="${W}" height="${H}" fill="url(#banner-sky)"/>`];
  // Stars in the dark top of the sky.
  for (const [x, y, r] of [[120, 50, 2], [330, 90, 1.6], [560, 40, 1.4], [640, 120, 1.2], [860, 60, 1.6], [1010, 30, 1.2], [1260, 140, 1.6], [1380, 60, 2], [240, 170, 1.2], [770, 190, 1]]) parts.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${C.moon}" opacity="0.7"/>`);
  // The moon, right of the title.
  parts.push(`<circle cx="1150" cy="130" r="70" fill="${C.moon}" opacity="0.12"/>`, `<circle cx="1150" cy="130" r="46" fill="${C.moon}"/>`);
  // Far hills, near hills and a ragged line of trees.
  parts.push(
    `<path d="M0 400 C200 360 360 380 520 372 C700 362 820 388 980 370 C1140 352 1300 380 1440 366 V${H} H0 Z" fill="${C.hill}"/>`,
    `<path d="M0 452 C240 420 420 440 640 432 C860 424 1060 446 1260 430 C1340 424 1400 430 1440 432 V${H} H0 Z" fill="${C.hillNear}"/>`,
  );
  const trees: string[] = [];
  for (let x = -10, i = 0; x < W + 20; x += 26, i++) {
    const h = 26 + ((i * 37) % 23);
    const base = 444 + Math.sin(x / 130) * 8;
    trees.push(`<path d="M${x - 12} ${base} L${x} ${base - h} L${x + 12} ${base} Z"/>`);
  }
  parts.push(`<g fill="${C.tree}">${trees.join('')}</g>`);
  // Bats over the trees: bigger at the sides, small ones low in the middle.
  parts.push(bat(220, 240, 1.6, -8), bat(380, 330, 0.9, 10), bat(150, 360, 0.7, 4), bat(1290, 260, 1.3, 12), bat(1060, 300, 0.8, -6), bat(1350, 380, 0.6, 0), bat(900, 350, 0.55, 6));
  // The hunter below the title and its calls: arcs spreading toward a moth.
  const hx = 640;
  const hy = 360;
  parts.push(bat(hx, hy, 1.1, -4));
  for (let i = 1; i <= 4; i++) parts.push(`<path d="M${hx + 30 + i * 18} ${hy - 22 - i * 6} Q${hx + 46 + i * 24} ${hy - 4} ${hx + 30 + i * 18} ${hy + 14 + i * 6}" fill="none" stroke="${C.echo}" stroke-width="2.5" stroke-linecap="round" opacity="${(0.75 - i * 0.14).toFixed(2)}"/>`);
  parts.push(`<g transform="translate(${hx + 160} ${hy - 6})" fill="${C.moth}"><ellipse rx="3" ry="7"/><path d="M0 -2 L-12 -9 L-10 4 Z M0 -2 L12 -9 L10 4 Z" opacity="0.85"/></g>`);
  const defs = `<defs>
    <linearGradient id="banner-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.night}"/><stop offset="0.45" stop-color="${C.night}"/><stop offset="0.68" stop-color="${C.dusk}"/><stop offset="0.82" stop-color="${C.glow}"/><stop offset="0.9" stop-color="${C.gold}"/></linearGradient>
    <filter id="banner-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="3"/><feColorMatrix type="matrix" values="0 0 0 0 0.15  0 0 0 0 0.08  0 0 0 0 0.12  0 0 0 0.16 0"/></filter>
  </defs>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'scene');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `${defs}${parts.join('')}<rect width="${W}" height="${H}" filter="url(#banner-grain)" style="mix-blend-mode:multiply" opacity="0.9"/>`;
  return svg;
}
