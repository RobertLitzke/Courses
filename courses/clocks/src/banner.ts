// The home page's picture (defineCourse `hero`), in the look of the painted
// course icon: the two clocks the bridge reads. A dark brown sky fills the
// top, where the title sits. At the left a cut stump shows its rings, wide
// and narrow, with one dark scar where a quake shook it; at the right a
// glacier-polished boulder wears round lichens. Between them, below the
// title, a hillside of tilted rock bands runs into the ground, and a young
// tree grows on the slope. A phone sees the middle third (xMidYMax slice), a
// desktop the stump and the boulder too.

const W = 1440;
const H = 520;

const C = {
  skyTop: '#241c16',
  sky: '#3b3128',
  glow: '#5a4a36',
  ground: '#2c241c',
  bands: ['#b85a3c', '#d9a441', '#6a7a4a', '#8a5a3a', '#c9b48a'],
  bark: '#5a3a24',
  wood: '#e6c99a',
  ring: '#b8875a',
  scar: '#5a2e1e',
  stone: '#8a8a7e',
  stoneDark: '#6a6a60',
  lichen: ['#d9c45a', '#9ab85a', '#e08a4a'],
  fir: '#2f4a2a',
  moss: '#5a6a2a',
};

/** The bridge's scene as an SVG element, to fill the hero. */
export function makeBanner(): SVGSVGElement {
  const parts: string[] = [`<rect width="${W}" height="${H}" fill="url(#banner-sky)"/>`];
  // A hill of tilted bands, from left to right across the middle, clipped by the hill's line.
  const hill = `M0 400 C220 360 420 330 720 340 C1000 350 1220 330 1440 360 V${H} H0 Z`;
  const stripes = Array.from({ length: 40 }, (_, i) => `<rect x="${-300 + i * 40}" y="-400" width="40" height="1800" fill="${C.bands[i % C.bands.length]}"/>`).join('');
  parts.push(`<clipPath id="banner-hill"><path d="${hill}"/></clipPath><g clip-path="url(#banner-hill)"><g transform="rotate(84 720 420)">${stripes}</g></g>`);
  parts.push(`<path d="M0 470 C300 458 1100 456 1440 468 V${H} H0 Z" fill="${C.ground}"/>`);
  // The stump at the left: bark, a cut face of rings, one scar.
  const sx = 230;
  const sy = 360;
  parts.push(
    `<path d="M${sx - 150} ${sy} V${sy + 110} H${sx + 150} V${sy} Z" fill="${C.bark}"/>`,
    `<path d="M${sx - 150} ${sy + 110} q-20 10 -40 8 M${sx + 150} ${sy + 110} q24 8 44 4" stroke="${C.bark}" stroke-width="16" stroke-linecap="round"/>`,
    `<ellipse cx="${sx}" cy="${sy}" rx="150" ry="44" fill="${C.wood}"/>`,
  );
  let rx = 140;
  for (let i = 0; rx > 8; i++) {
    parts.push(`<ellipse cx="${sx}" cy="${sy}" rx="${rx}" ry="${rx * 0.29}" fill="none" stroke="${i === 4 ? C.scar : C.ring}" stroke-width="${i === 4 ? 4 : 1.6}"/>`);
    rx -= [6, 12, 9, 4, 5, 14, 10, 7, 11, 9][i % 10];
  }
  // The boulder at the right, with lichens growing out from their middles in rings.
  const bx = 1220;
  const by = 400;
  parts.push(`<path d="M${bx - 170} ${by + 70} C${bx - 180} ${by - 10} ${bx - 120} ${by - 90} ${bx - 10} ${by - 96} C${bx + 110} ${by - 100} ${bx + 180} ${by - 20} ${bx + 170} ${by + 70} Z" fill="${C.stone}"/>`, `<path d="M${bx + 40} ${by - 90} C${bx + 140} ${by - 70} ${bx + 180} ${by} ${bx + 170} ${by + 70} H${bx + 60} C${bx + 110} ${by + 10} ${bx + 90} ${by - 50} ${bx + 40} ${by - 90} Z" fill="${C.stoneDark}" opacity="0.6"/>`);
  for (const [dx, dy, r, k] of [[-80, -20, 30, 0], [-10, -60, 20, 1], [60, 10, 26, 2], [-120, 40, 16, 1], [10, 30, 12, 0], [110, -30, 14, 0]] as const) {
    parts.push(`<circle cx="${bx + dx}" cy="${by + dy}" r="${r}" fill="${C.lichen[k]}" opacity="0.85"/><circle cx="${bx + dx}" cy="${by + dy}" r="${r * 0.55}" fill="none" stroke="${C.stone}" stroke-width="2" opacity="0.5"/>`);
  }
  const defs = `<defs>
    <linearGradient id="banner-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.skyTop}"/><stop offset="0.5" stop-color="${C.sky}"/><stop offset="0.72" stop-color="${C.glow}"/></linearGradient>
    <filter id="banner-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="14"/><feColorMatrix type="matrix" values="0 0 0 0 0.14  0 0 0 0 0.1  0 0 0 0 0.05  0 0 0 0.16 0"/></filter>
  </defs>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'scene');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `${defs}${parts.join('')}<rect width="${W}" height="${H}" filter="url(#banner-grain)" style="mix-blend-mode:multiply" opacity="0.9"/>`;
  return svg;
}
