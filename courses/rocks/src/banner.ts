// The home page's picture (defineCourse `hero`): a cluster of red crystals
// rising from dark rubble, in the colours of the course icon, with smaller
// crystals and pebbles spread across the width. A phone sees the middle third
// (xMidYMax slice), a desktop the whole width.

const W = 1440;
const H = 520;

const C = {
  ground: '#3a1512',
  glow: '#5a221c',
  rubble: ['#241a18', '#2e2220', '#3a2c28'],
  face: ['#c8352b', '#e0553a', '#a82a24', '#f07a4a'],
  light: '#f6b48a',
};

/** One six-sided crystal standing at x, base y, height h, width w, leaning by `lean` degrees. */
function crystal(x: number, y: number, w: number, h: number, lean: number, k: number): string {
  const tip = h * 0.22;
  const left = `M${x - w / 2} ${y} L${x - w / 2} ${y - h + tip} L${x} ${y - h} L${x} ${y} Z`;
  const right = `M${x} ${y} L${x} ${y - h} L${x + w / 2} ${y - h + tip} L${x + w / 2} ${y} Z`;
  const stripe = `M${x + w * 0.08} ${y - h * 0.35} L${x + w * 0.4} ${y - h * 0.45} L${x + w * 0.4} ${y - h * 0.4} L${x + w * 0.08} ${y - h * 0.3} Z`;
  return `<g transform="rotate(${lean} ${x} ${y})">`
    + `<path d="${left}" fill="${C.face[k % 4]}"/>`
    + `<path d="${right}" fill="${C.face[(k + 1) % 4]}"/>`
    + `<path d="M${x - w / 2} ${y - h + tip} L${x} ${y - h} L${x} ${y - h + tip * 1.3} Z" fill="${C.light}" opacity="0.7"/>`
    + `<path d="${stripe}" fill="${C.light}" opacity="0.55"/>`
    + '</g>';
}

/** The banner as an SVG element, to fill the hero. */
export function makeBanner(): SVGSVGElement {
  const parts: string[] = [
    `<rect width="${W}" height="${H}" fill="${C.ground}"/>`,
    `<ellipse cx="${W / 2}" cy="${H * 0.62}" rx="${W * 0.32}" ry="${H * 0.45}" fill="${C.glow}"/>`,
  ];
  // Small crystal clusters and pebbles across the width.
  const clusters: [number, number][] = [[140, 0.5], [330, 0.7], [1110, 0.75], [1300, 0.55]];
  clusters.forEach(([x, s], i) => {
    parts.push(crystal(x - 30 * s, 470, 40 * s, 130 * s, -16, i), crystal(x + 26 * s, 470, 44 * s, 160 * s, 12, i + 1), crystal(x, 470, 54 * s, 210 * s, 0, i + 2));
  });
  // The big cluster in the middle, which a phone sees.
  parts.push(crystal(620, 480, 90, 300, -20, 0), crystal(830, 480, 90, 290, 18, 2), crystal(720, 480, 120, 400, 0, 1));
  // Rubble along the bottom.
  for (let x = -20; x < W + 40; x += 46) {
    const y = 470 + ((x * 37) % 23);
    parts.push(`<path d="M${x} ${H} L${x + 8} ${y} L${x + 30} ${y - 10} L${x + 52} ${y + 4} L${x + 60} ${H} Z" fill="${C.rubble[(x / 46) % 3 | 0]}"/>`);
  }
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('class', 'scene');
  el.setAttribute('viewBox', `0 0 ${W} ${H}`);
  el.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = parts.join('');
  return el;
}
