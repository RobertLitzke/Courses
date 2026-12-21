// The home page's picture (defineCourse `hero`), in the look of the painted
// course icon: flowers over rolling hills at the end of the day. A deep green
// sky fills the top, where the title sits, warming toward a low sun. Below,
// hills in mustard, orange and rust roll across the foot. A tall pink flower
// stands at each side, a seedling with its first two leaves pushes up below
// the title, and its roots show in a cutaway of soil. A phone sees the middle
// third (xMidYMax slice), a desktop both flowers.

const W = 1440;
const H = 520;

const C = {
  sky: '#1d4224',
  skyLow: '#3d6a3a',
  sun: '#f2cf5b',
  mustard: '#e0a83e',
  orange: '#d9773a',
  rust: '#a8452e',
  soil: '#4a2c1c',
  root: '#e8d2a8',
  stem: '#3f7a3a',
  leaf: '#5a9a48',
  petal: '#f0907a',
  petalDark: '#d86a5c',
  heart: '#f2cf5b',
};

/** A flower with `n` petals, its head at (x, y), its stem down to the ground at `ground`. */
function flower(x: number, y: number, r: number, ground: number, n = 8): string {
  const out = [`<path d="M${x} ${ground} C${x - 8} ${(ground + y) / 2} ${x + 8} ${(ground + y) / 2} ${x} ${y}" stroke="${C.stem}" stroke-width="${r * 0.16}" fill="none"/>`];
  const ly = (ground + y) / 2 + 20;
  out.push(
    `<path d="M${x} ${ly} q${-r * 0.9} ${-r * 0.2} ${-r * 1.3} ${-r * 0.9} q${r * 0.9} 0 ${r * 1.3} ${r * 0.9} Z" fill="${C.leaf}"/>`,
    `<path d="M${x} ${ly + r * 0.4} q${r * 0.9} ${-r * 0.2} ${r * 1.3} ${-r * 0.9} q${-r * 0.9} 0 ${-r * 1.3} ${r * 0.9} Z" fill="${C.leaf}"/>`,
  );
  for (let i = 0; i < n; i++) {
    const a = (i * 360) / n;
    out.push(`<ellipse cx="${x}" cy="${y - r * 0.55}" rx="${r * 0.3}" ry="${r * 0.55}" fill="${i % 2 ? C.petal : C.petalDark}" transform="rotate(${a} ${x} ${y})"/>`);
  }
  out.push(`<circle cx="${x}" cy="${y}" r="${r * 0.3}" fill="${C.heart}"/>`);
  return out.join('');
}

/** The hills and flowers as an SVG element, to fill the hero. */
export function makeBanner(): SVGSVGElement {
  const parts: string[] = [`<rect width="${W}" height="${H}" fill="url(#banner-sky)"/>`];
  parts.push(`<circle cx="720" cy="330" r="150" fill="${C.sun}" opacity="0.12"/>`, `<circle cx="1000" cy="318" r="56" fill="${C.sun}" opacity="0.9"/>`);
  // Hills, far to near.
  parts.push(
    `<path d="M0 330 C220 290 420 300 640 326 C860 352 1100 300 1440 312 V${H} H0 Z" fill="${C.mustard}"/>`,
    `<path d="M0 372 C260 340 500 360 760 366 C1000 372 1220 338 1440 350 V${H} H0 Z" fill="${C.orange}"/>`,
    `<path d="M0 410 C300 392 560 404 800 400 C1040 396 1240 386 1440 396 V${H} H0 Z" fill="${C.rust}"/>`,
  );
  // A cutaway of soil along the foot, with the seedling's roots.
  parts.push(`<path d="M0 440 C360 430 1080 430 1440 440 V${H} H0 Z" fill="${C.soil}"/>`);
  const sx = 720;
  const g = 436;
  parts.push(
    `<path d="M${sx} ${g} C${sx - 4} ${g + 20} ${sx - 22} ${g + 34} ${sx - 40} ${g + 60} M${sx} ${g} C${sx + 4} ${g + 26} ${sx + 2} ${g + 48} ${sx + 8} ${g + 80} M${sx - 2} ${g + 24} C${sx + 18} ${g + 34} ${sx + 30} ${g + 44} ${sx + 44} ${g + 64} M${sx - 10} ${g + 36} q-22 6 -34 2" stroke="${C.root}" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.85"/>`,
    `<path d="M${sx} ${g + 2} C${sx - 2} ${g - 20} ${sx + 2} ${g - 36} ${sx} ${g - 50}" stroke="${C.stem}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    `<path d="M${sx} ${g - 48} q-14 -22 -42 -20 q10 24 42 20 Z" fill="${C.leaf}"/>`,
    `<path d="M${sx} ${g - 48} q14 -22 42 -20 q-10 24 -42 20 Z" fill="${C.leaf}"/>`,
  );
  // Tall flowers at each side, smaller ones between.
  parts.push(flower(240, 230, 70, 440), flower(1230, 250, 60, 440, 10), flower(450, 330, 28, 420), flower(1010, 360, 24, 430), flower(110, 340, 26, 440), flower(1370, 350, 28, 440));
  const defs = `<defs>
    <linearGradient id="banner-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14301a"/><stop offset="0.45" stop-color="${C.sky}"/><stop offset="0.65" stop-color="${C.skyLow}"/></linearGradient>
    <filter id="banner-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="9"/><feColorMatrix type="matrix" values="0 0 0 0 0.12  0 0 0 0 0.12  0 0 0 0 0.05  0 0 0 0.16 0"/></filter>
  </defs>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'scene');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `${defs}${parts.join('')}<rect width="${W}" height="${H}" filter="url(#banner-grain)" style="mix-blend-mode:multiply" opacity="0.9"/>`;
  return svg;
}
