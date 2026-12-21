// The home page's picture (defineCourse `hero`), in the look of the painted
// course icon: a system diagram at night. A navy field with a faint grid
// fills the top, where the title sits. Along the foot, a request's path runs
// through the parts the course builds: a globe of users at the left, a load
// balancer, a rank of servers, a cache and a queue, and database cylinders at
// the right, joined by lines with small packets of light on them. A phone
// sees the middle third (xMidYMax slice), the servers and the lines; a desktop
// the whole path.

const W = 1440;
const H = 520;

const C = {
  bg: '#1c2a40',
  bgTop: '#121c2e',
  grid: '#2a3c58',
  line: '#6fb0e8',
  box: '#e9dcc0',
  boxEdge: '#b8a888',
  slot: '#3a4a64',
  globe: '#e8a64a',
  globeLine: '#b8742a',
  db: '#5fb0a8',
  dbTop: '#8fd0c8',
  packet: '#f2c36a',
  cache: '#e07a5a',
};

/** A server: a cream box with three slots and a status light, centred at (x, y). */
const server = (x: number, y: number) =>
  `<rect x="${x - 34}" y="${y - 20}" width="68" height="40" rx="6" fill="${C.box}" stroke="${C.boxEdge}" stroke-width="2"/>` +
  [-10, 0, 10].map((dy) => `<rect x="${x - 24}" y="${y + dy - 2}" width="34" height="4" rx="2" fill="${C.slot}"/>`).join('') +
  `<circle cx="${x + 20}" cy="${y - 8}" r="4" fill="${C.db}"/>`;

/** A database: a cylinder centred at (x, y). */
const db = (x: number, y: number, w = 70, h = 60) =>
  `<path d="M${x - w / 2} ${y - h / 2} V${y + h / 2} A${w / 2} ${w * 0.16} 0 0 0 ${x + w / 2} ${y + h / 2} V${y - h / 2} Z" fill="${C.db}"/>` +
  `<path d="M${x - w / 2} ${y} A${w / 2} ${w * 0.16} 0 0 0 ${x + w / 2} ${y}" stroke="${C.dbTop}" stroke-width="2" fill="none" opacity="0.7"/>` +
  `<ellipse cx="${x}" cy="${y - h / 2}" rx="${w / 2}" ry="${w * 0.16}" fill="${C.dbTop}"/>`;

/** The diagram as an SVG element, to fill the hero. */
export function makeBanner(): SVGSVGElement {
  const parts: string[] = [`<rect width="${W}" height="${H}" fill="url(#banner-sky)"/>`];
  // A faint grid, like the paper the diagrams are drawn on.
  for (let x = 0; x < W; x += 48) parts.push(`<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="${C.grid}" stroke-width="1" opacity="0.5"/>`);
  for (let y = 0; y < H; y += 48) parts.push(`<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="${C.grid}" stroke-width="1" opacity="0.5"/>`);
  // Where the pieces sit.
  const users: [number, number] = [150, 400];
  const lb: [number, number] = [370, 400];
  const servers: [number, number][] = [[600, 340], [720, 340], [840, 340], [600, 430], [720, 430], [840, 430]];
  const cache: [number, number] = [1060, 330];
  const queue: [number, number] = [1060, 440];
  const dbs: [number, number][] = [[1260, 360], [1340, 430]];
  // The lines, drawn first so the pieces sit on them.
  const links: [[number, number], [number, number]][] = [[users, lb], ...servers.map((s): [[number, number], [number, number]] => [lb, s]), ...servers.slice(0, 3).map((s): [[number, number], [number, number]] => [s, cache]), ...servers.slice(3).map((s): [[number, number], [number, number]] => [s, queue]), [cache, dbs[0]], [queue, dbs[1]], [cache, dbs[1]]];
  for (const [[x1, y1], [x2, y2]] of links) {
    const mx = (x1 + x2) / 2;
    parts.push(`<path d="M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}" stroke="${C.line}" stroke-width="2.5" fill="none" opacity="0.55"/>`);
  }
  // Packets on every other line, each a small glowing dot partway along its curve.
  links.forEach(([[x1, y1], [x2, y2]], i) => {
    if (i % 2) return;
    const t = 0.3 + (i % 5) * 0.12;
    const u = 1 - t;
    // The curve's control points share x with its middle, so x and y each follow a cubic.
    const mx = (x1 + x2) / 2;
    const x = u * u * u * x1 + 3 * u * u * t * mx + 3 * u * t * t * mx + t * t * t * x2;
    const y = u * u * u * y1 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y2;
    parts.push(`<circle cx="${x}" cy="${y}" r="9" fill="${C.packet}" opacity="0.25"/><circle cx="${x}" cy="${y}" r="5" fill="${C.packet}"/>`);
  });
  // The globe of users.
  const [gx, gy] = users;
  parts.push(
    `<circle cx="${gx}" cy="${gy}" r="46" fill="${C.globe}"/>`,
    `<ellipse cx="${gx}" cy="${gy}" rx="20" ry="46" fill="none" stroke="${C.globeLine}" stroke-width="3"/>`,
    `<path d="M${gx - 46} ${gy} H${gx + 46} M${gx - 40} ${gy - 22} H${gx + 40} M${gx - 40} ${gy + 22} H${gx + 40}" stroke="${C.globeLine}" stroke-width="3"/>`,
  );
  // The load balancer: a diamond.
  parts.push(`<path d="M${lb[0]} ${lb[1] - 34} L${lb[0] + 34} ${lb[1]} L${lb[0]} ${lb[1] + 34} L${lb[0] - 34} ${lb[1]} Z" fill="${C.globe}" stroke="${C.globeLine}" stroke-width="3"/>`);
  for (const [x, y] of servers) parts.push(server(x, y));
  // The cache, a red box with a bolt; the queue, a row of slots.
  parts.push(
    `<rect x="${cache[0] - 40}" y="${cache[1] - 26}" width="80" height="52" rx="8" fill="${C.cache}"/>`,
    `<path d="M${cache[0] + 4} ${cache[1] - 18} L${cache[0] - 12} ${cache[1] + 4} H${cache[0]} L${cache[0] - 6} ${cache[1] + 18} L${cache[0] + 12} ${cache[1] - 4} H${cache[0]} Z" fill="${C.box}"/>`,
    `<rect x="${queue[0] - 56}" y="${queue[1] - 18}" width="112" height="36" rx="8" fill="${C.box}" stroke="${C.boxEdge}" stroke-width="2"/>`,
    ...[-36, -12, 12, 36].map((dx, i) => `<rect x="${queue[0] + dx - 9}" y="${queue[1] - 10}" width="18" height="20" rx="3" fill="${i < 3 ? C.packet : C.slot}"/>`),
  );
  for (const [x, y] of dbs) parts.push(db(x, y));
  const defs = `<defs>
    <linearGradient id="banner-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.bgTop}"/><stop offset="0.6" stop-color="${C.bg}"/></linearGradient>
    <filter id="banner-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="2"/><feColorMatrix type="matrix" values="0 0 0 0 0.06  0 0 0 0 0.08  0 0 0 0 0.14  0 0 0 0.16 0"/></filter>
  </defs>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'scene');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `${defs}${parts.join('')}<rect width="${W}" height="${H}" filter="url(#banner-grain)" style="mix-blend-mode:multiply" opacity="0.9"/>`;
  return svg;
}
