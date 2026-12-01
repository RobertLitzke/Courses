// The home page's picture (defineCourse `hero`): star trails turning round
// the pole star over a dark ridge, a half-lit Moon on the right, and Jupiter
// with its four moons in a line, framed by the camera's amber corners. The
// title sits over the upper half; a phone sees the middle third.

const W = 1440;
const H = 520;

const C = {
  night: '#1a1f27',
  deep: '#0f131a',
  trail: '#ebe7de',
  amber: '#f0b04a',
  moon: '#d9d4c7',
  shade: '#3a3f4c',
  ridge: '#0b0e13',
  planet: '#e0a060',
};

/** The sky as an SVG element, to fill the hero. */
export function makeBanner(): SVGSVGElement {
  // Star trails: arcs of 40 degrees round the pole at (360, 120).
  const px = 360;
  const py = 120;
  const trails: string[] = [];
  for (let k = 0; k < 34; k++) {
    const r = 30 + k * 26 + ((k * 37) % 11);
    const a0 = ((k * 53) % 360) * (Math.PI / 180);
    const a1 = a0 + (40 * Math.PI) / 180;
    const x0 = px + r * Math.cos(a0);
    const y0 = py + r * Math.sin(a0);
    const x1 = px + r * Math.cos(a1);
    const y1 = py + r * Math.sin(a1);
    const o = 0.25 + ((k * 29) % 7) / 14;
    trails.push(`<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="${C.trail}" stroke-opacity="${o.toFixed(2)}" stroke-width="${k % 5 === 0 ? 2.4 : 1.4}" stroke-linecap="round"/>`);
  }
  const pole = `<circle cx="${px}" cy="${py}" r="4" fill="${C.trail}"/>`;
  // The Moon at first quarter: lit on the right.
  const mx = 1150;
  const my = 190;
  const mr = 96;
  const moon = `<circle cx="${mx}" cy="${my}" r="${mr}" fill="${C.shade}"/>
    <path d="M${mx} ${my - mr} A${mr} ${mr} 0 0 1 ${mx} ${my + mr} A${mr * 0.12} ${mr} 0 0 1 ${mx} ${my - mr}Z" fill="${C.moon}"/>
    ${[[18, -40, 10], [30, 22, 14], [8, 60, 8], [50, -10, 7]].map(([dx, dy, r]) => `<circle cx="${mx + dx}" cy="${my + dy}" r="${r}" fill="none" stroke="${C.shade}" stroke-opacity="0.5" stroke-width="2"/>`).join('')}`;
  // Jupiter and four moons in a line, inside an amber frame.
  const jx = 760;
  const jy = 392;
  const jup = `<circle cx="${jx}" cy="${jy}" r="11" fill="${C.planet}"/>
    ${[-74, -30, 26, 52].map((d) => `<circle cx="${jx + d}" cy="${jy + d * 0.06}" r="2.6" fill="${C.trail}"/>`).join('')}
    <path d="M${jx - 110} ${jy - 22} v-12 h22 M${jx + 110} ${jy - 22} v-12 h-22 M${jx - 110} ${jy + 22} v12 h22 M${jx + 110} ${jy + 22} v12 h-22" fill="none" stroke="${C.amber}" stroke-width="3"/>`;
  const ridge = `<path d="M0 470 L120 452 L260 462 L420 430 L560 448 L700 440 L860 458 L1000 436 L1160 450 L1300 432 L1440 446 L1440 520 L0 520Z" fill="${C.ridge}"/>`;
  const defs = `<defs><radialGradient id="banner-glow" cx="0.5" cy="1" r="0.8"><stop offset="0" stop-color="#3a3550" stop-opacity="0.5"/><stop offset="1" stop-color="${C.night}" stop-opacity="0"/></radialGradient></defs>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'scene');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `${defs}<rect width="${W}" height="${H}" fill="${C.night}"/><rect width="${W}" height="${H}" fill="url(#banner-glow)"/>${trails.join('')}${pole}${moon}${jup}${ridge}`;
  return svg;
}
