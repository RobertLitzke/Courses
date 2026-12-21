// The home page's picture (defineCourse `hero`), in the look of the painted
// course icon: sound waves as ribbons. A near-black field with a few sparks
// fills the top, where the title sits. Below it, ribbons of colour cross the
// picture as waveforms the course builds: a sine, a triangle, a saw and a
// square, each in its own colour, stacked like the stripes on the icon, and a
// keyboard's keys run along the foot. A phone sees the middle third
// (xMidYMax slice), a desktop the whole width.

const W = 1440;
const H = 520;

const C = {
  bg: '#08090f',
  bgLow: '#1a1430',
  spark: '#ffc999',
  white: '#efe6d6',
  black: '#14121c',
  waves: ['#ff7a1a', '#e04fa0', '#8a5ad0', '#f2c36a'],
};

/** A waveform `shape` across the whole width, centred on y, `a` high, one cycle every `p`. */
function wave(shape: 'sine' | 'triangle' | 'saw' | 'square', y: number, a: number, p: number, phase: number): string {
  const pts: string[] = [];
  for (let x = -20; x <= W + 20; x += 4) {
    const t = (((x + phase) / p) % 1 + 1) % 1;
    const v = shape === 'sine' ? Math.sin(t * 2 * Math.PI)
      : shape === 'triangle' ? 1 - 4 * Math.abs(t - 0.5)
      : shape === 'saw' ? 2 * t - 1
      : t < 0.5 ? 1 : -1;
    pts.push(`${x} ${(y - v * a).toFixed(1)}`);
  }
  return `M${pts.join(' L')}`;
}

/** The ribbons as an SVG element, to fill the hero. */
export function makeBanner(): SVGSVGElement {
  const parts: string[] = [`<rect width="${W}" height="${H}" fill="url(#banner-sky)"/>`];
  // Sparks: four-pointed stars.
  for (const [x, y, r] of [[160, 80, 10], [420, 170, 6], [1010, 60, 8], [1280, 160, 11], [300, 260, 5], [1150, 250, 6]]) {
    parts.push(`<path d="M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z" fill="${C.spark}" opacity="0.8"/>`);
  }
  // The ribbons, one waveform each.
  const rows: ['sine' | 'triangle' | 'saw' | 'square', number, number, number][] = [['sine', 318, 22, 360], ['triangle', 354, 18, 300], ['saw', 390, 16, 220], ['square', 424, 12, 180]];
  rows.forEach(([shape, y, a, p], i) => {
    parts.push(`<path d="${wave(shape, y, a, p, i * 70)}" stroke="${C.waves[i]}" stroke-width="12" fill="none" stroke-linejoin="round" opacity="0.92"/>`);
  });
  // A keyboard along the foot.
  const top = 452;
  const kw = 36;
  parts.push(`<rect y="${top - 4}" width="${W}" height="${H - top + 4}" fill="${C.black}"/>`);
  for (let x = 0, i = 0; x < W; x += kw, i++) parts.push(`<rect x="${x + 1.5}" y="${top}" width="${kw - 3}" height="${H - top}" rx="3" fill="${C.white}"/>`);
  for (let x = 0, i = 0; x < W; x += kw, i++) {
    if ([2, 6].includes(i % 7)) continue;
    parts.push(`<rect x="${x + kw - 11}" y="${top}" width="22" height="${(H - top) * 0.6}" rx="2" fill="${C.black}"/>`);
  }
  const defs = `<defs>
    <linearGradient id="banner-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.bg}"/><stop offset="0.5" stop-color="${C.bg}"/><stop offset="0.85" stop-color="${C.bgLow}"/></linearGradient>
    <filter id="banner-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="13"/><feColorMatrix type="matrix" values="0 0 0 0 0.1  0 0 0 0 0.06  0 0 0 0 0.12  0 0 0 0.16 0"/></filter>
  </defs>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'scene');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `${defs}${parts.join('')}<rect width="${W}" height="${H}" filter="url(#banner-grain)" style="mix-blend-mode:multiply" opacity="0.9"/>`;
  return svg;
}
