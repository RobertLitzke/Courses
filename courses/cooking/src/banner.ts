// The home page's picture (defineCourse `hero`): a pot on a hob, in the
// colours of the course icon. An olive wall fills the width; along the
// bottom runs a dark hob with the bars of a cast-iron grate. A rust-red pot
// with a cream rim sits on the grate right of centre, a small saucepan to the
// left, and steam rises from both in loose curls that fade toward the top,
// where the title sits. A phone sees the middle third (xMidYMax slice), a
// desktop the whole width.

const W = 1440;
const H = 520;
/** The top of the hob. */
const HOB = 430;

const C = {
  wall: '#3d4521',
  wallLight: '#525b33',
  hob: '#241a10',
  grate: '#3a2f25',
  pot: '#8c3a24',
  potDark: '#6a2a1a',
  rim: '#f3ead2',
  pan: '#b8a27a',
  panDark: '#8a7652',
  handle: '#2c2018',
  steam: '#f3ead2',
  flame: '#e0aa3e',
};

/** One curl of steam rising from (x, y), swaying side to side as it climbs. */
function steam(x: number, y: number, height: number, sway: number, width: number): string {
  const steps = 6;
  const seg = height / steps;
  let d = `M${x} ${y}`;
  for (let i = 0; i < steps; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const y0 = y - i * seg;
    d += ` C${x + side * sway} ${y0 - seg * 0.3} ${x + side * sway} ${y0 - seg * 0.7} ${x} ${y0 - seg}`;
  }
  return `<path d="${d}" fill="none" stroke="${C.steam}" stroke-width="${width}" stroke-linecap="round" opacity="0.5"/>`;
}

/** The pot and steam as an SVG element, to fill the hero. */
export function makeBanner(): SVGSVGElement {
  const parts: string[] = [`<rect width="${W}" height="${H}" fill="${C.wall}"/>`];
  // Tiles on the wall: faint lighter squares in a grid.
  for (let x = 0; x < W; x += 80) {
    for (let y = 0; y < HOB; y += 80) parts.push(`<rect x="${x + 3}" y="${y + 3}" width="74" height="74" rx="4" fill="${C.wallLight}" opacity="0.35"/>`);
  }
  // The wall fades toward the top, so the title reads over it.
  parts.push(`<rect width="${W}" height="${HOB - 60}" fill="url(#banner-fade)"/>`);
  // The hob and its grate.
  parts.push(`<rect x="0" y="${HOB}" width="${W}" height="${H - HOB}" fill="${C.hob}"/>`);
  for (let x = 20; x < W; x += 60) parts.push(`<rect x="${x}" y="${HOB - 8}" width="12" height="22" rx="3" fill="${C.grate}"/>`);
  parts.push(`<rect x="0" y="${HOB - 10}" width="${W}" height="8" fill="${C.grate}"/>`);
  // Flames under the big pot, drawn as small petals.
  const px = 880;
  for (let i = -5; i <= 5; i++) {
    const fx = px + i * 22;
    parts.push(`<path d="M${fx - 6} ${HOB - 10} Q${fx} ${HOB - 32} ${fx + 6} ${HOB - 10} Z" fill="${C.flame}" opacity="0.85"/>`);
  }
  // The big pot: a wide body, a cream rim and two side handles.
  const pw = 300;
  const ph = 190;
  const top = HOB - 14 - ph;
  parts.push(
    `<rect x="${px - pw / 2 - 34}" y="${top + 40}" width="40" height="18" rx="9" fill="${C.potDark}"/>`,
    `<rect x="${px + pw / 2 - 6}" y="${top + 40}" width="40" height="18" rx="9" fill="${C.potDark}"/>`,
    `<path d="M${px - pw / 2} ${top} L${px + pw / 2} ${top} L${px + pw / 2 - 10} ${top + ph - 16} Q${px + pw / 2 - 12} ${top + ph} ${px + pw / 2 - 30} ${top + ph} L${px - pw / 2 + 30} ${top + ph} Q${px - pw / 2 + 12} ${top + ph} ${px - pw / 2 + 10} ${top + ph - 16} Z" fill="${C.pot}"/>`,
    `<rect x="${px - pw / 2 + 24}" y="${top + 30}" width="22" height="${ph - 60}" rx="11" fill="#a8502f" opacity="0.6"/>`,
    `<rect x="${px - pw / 2 - 8}" y="${top - 10}" width="${pw + 16}" height="18" rx="9" fill="${C.rim}"/>`,
  );
  // The small saucepan on the left, with a long handle.
  const sx = 430;
  const sw = 170;
  const sh = 96;
  const stop = HOB - 14 - sh;
  parts.push(
    `<rect x="${sx - sw / 2 - 210}" y="${stop + 14}" width="220" height="16" rx="8" fill="${C.handle}"/>`,
    `<rect x="${sx - sw / 2}" y="${stop}" width="${sw}" height="${sh}" rx="10" fill="${C.pan}"/>`,
    `<rect x="${sx - sw / 2 + 14}" y="${stop + 16}" width="14" height="${sh - 32}" rx="7" fill="#d8c8a2" opacity="0.6"/>`,
    `<rect x="${sx - sw / 2 - 6}" y="${stop - 8}" width="${sw + 12}" height="12" rx="6" fill="${C.panDark}"/>`,
  );
  // Steam from both.
  parts.push(
    steam(px - 80, top - 20, 220, 24, 10),
    steam(px + 10, top - 24, 300, 30, 12),
    steam(px + 95, top - 18, 200, 20, 9),
    steam(sx - 20, stop - 14, 160, 18, 8),
    steam(sx + 40, stop - 12, 120, 14, 7),
  );
  const defs = `<defs>
    <linearGradient id="banner-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.wall}" stop-opacity="0.95"/><stop offset="0.6" stop-color="${C.wall}" stop-opacity="0.2"/><stop offset="1" stop-color="${C.wall}" stop-opacity="0"/></linearGradient>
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
