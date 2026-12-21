// The home page's picture (defineCourse `hero`), in the look of the painted
// course icon: savings growing. A deep maroon field fills the top, where the
// title sits. Along the foot, stacks of gold coins rise from left to right,
// each a little taller than the last by a share of its own height, as money
// left to compound does; a faint curve traces their tops, and a green sprout
// grows from the tallest stack at the right. A phone sees the middle third
// (xMidYMax slice), the short stacks in the middle; a desktop the whole climb.

const W = 1440;
const H = 520;
/** The shelf the stacks stand on. */
const BASE = 460;

const C = {
  bg: '#3d1526',
  bgTop: '#2a0e1a',
  glow: '#5a2236',
  shelf: '#2a0e1a',
  coin: '#e2b45c',
  coinEdge: '#b8863a',
  coinFace: '#f0cf84',
  curve: '#f1dfa2',
  stem: '#5a9a5a',
  leaf: '#7fbf9a',
};

/** A stack of `n` coins standing on the shelf at x. */
function stack(x: number, n: number): string {
  const out: string[] = [];
  const t = 9; // each coin's thickness
  for (let i = 0; i < n; i++) {
    const y = BASE - i * t;
    out.push(`<path d="M${x - 30} ${y - 4} V${y - t + 1} A30 7 0 0 1 ${x + 30} ${y - t + 1} V${y - 4} A30 7 0 0 1 ${x - 30} ${y - 4} Z" fill="${i % 2 ? C.coin : C.coinEdge}"/>`);
  }
  const top = BASE - n * t;
  out.push(`<ellipse cx="${x}" cy="${top + 1}" rx="30" ry="7" fill="${C.coinFace}"/>`, `<ellipse cx="${x}" cy="${top + 1}" rx="20" ry="4" fill="none" stroke="${C.coinEdge}" stroke-width="1.5"/>`);
  return out.join('');
}

/** The coins as an SVG element, to fill the hero. */
export function makeBanner(): SVGSVGElement {
  const parts: string[] = [`<rect width="${W}" height="${H}" fill="url(#banner-sky)"/>`];
  // Stacks growing by 7% a step, as a sum left to compound does, from 2 coins to 32.
  const xs: number[] = [];
  for (let x = 60; x < W - 40; x += 74) xs.push(x);
  const counts = xs.map((_, i) => Math.round(2 * Math.pow(1.07, i * 2.1)));
  // The faint curve through their tops, drawn behind them.
  const pts = xs.map((x, i) => `${x} ${BASE - counts[i] * 9 - 14}`);
  parts.push(`<path d="M${pts.join(' L')}" stroke="${C.curve}" stroke-width="3" fill="none" stroke-dasharray="2 10" stroke-linecap="round" opacity="0.5"/>`);
  parts.push(`<rect y="${BASE}" width="${W}" height="${H - BASE}" fill="${C.shelf}"/>`, `<rect y="${BASE}" width="${W}" height="4" fill="${C.glow}"/>`);
  xs.forEach((x, i) => parts.push(stack(x, counts[i])));
  // A sprout from the last, tallest stack.
  const sx = xs[xs.length - 1];
  const sy = BASE - counts[counts.length - 1] * 9 - 2;
  parts.push(
    `<path d="M${sx} ${sy} C${sx - 2} ${sy - 20} ${sx + 4} ${sy - 34} ${sx} ${sy - 46}" stroke="${C.stem}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    `<path d="M${sx} ${sy - 44} q-16 -24 -46 -20 q12 26 46 20 Z" fill="${C.leaf}"/>`,
    `<path d="M${sx} ${sy - 30} q16 -22 44 -18 q-12 24 -44 18 Z" fill="${C.leaf}"/>`,
  );
  const defs = `<defs>
    <linearGradient id="banner-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.bgTop}"/><stop offset="0.6" stop-color="${C.bg}"/><stop offset="1" stop-color="${C.glow}"/></linearGradient>
    <filter id="banner-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="12"/><feColorMatrix type="matrix" values="0 0 0 0 0.14  0 0 0 0 0.06  0 0 0 0 0.08  0 0 0 0.16 0"/></filter>
  </defs>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'scene');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `${defs}${parts.join('')}<rect width="${W}" height="${H}" filter="url(#banner-grain)" style="mix-blend-mode:multiply" opacity="0.9"/>`;
  return svg;
}
