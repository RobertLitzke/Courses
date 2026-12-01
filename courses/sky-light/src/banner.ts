// The home page's picture (defineCourse `hero`): a sky from the top of the
// page to a low horizon. Deep blue overhead with the first stars, paling to
// orange and rose at the horizon, where a low Sun sits inside a faint 22°
// halo with a sundog on each side. The land is a dark strip of wheat
// country. A phone sees the middle third (xMidYMax slice), a desktop the
// whole width.

const W = 1440;
const H = 520;
const HORIZON = 440;

const C = {
  zenith: '#0e2f55',
  high: '#14406e',
  mid: '#3f6f9e',
  low: '#e3a874',
  horizon: '#f4c27e',
  rose: '#d97a8a',
  sun: '#fff1cf',
  halo: '#fde3b8',
  land: '#0b2440',
  ridge: '#163556',
  star: '#fff5e4',
};

/** The sky as an SVG element, to fill the hero. */
export function makeBanner(): SVGSVGElement {
  const sx = 1060;
  const sy = HORIZON - 38;
  // The halo is drawn far smaller than true scale (22° would be wider than the strip is tall), so it fits.
  const r = 300;
  const stars = [[120, 40], [260, 90], [420, 30], [610, 70], [760, 22], [930, 58], [1180, 34], [1330, 80], [70, 130], [520, 120], [1390, 18]]
    .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.6 : 2.4}" fill="${C.star}" opacity="${0.5 + (i % 4) * 0.12}"/>`).join('');
  const dog = (x: number) => `<ellipse cx="${x}" cy="${sy}" rx="10" ry="16" fill="url(#dog)"/>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'scene');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${C.zenith}"/><stop offset="0.35" stop-color="${C.high}"/>
      <stop offset="0.62" stop-color="${C.mid}"/><stop offset="0.8" stop-color="${C.rose}"/>
      <stop offset="0.9" stop-color="${C.low}"/><stop offset="1" stop-color="${C.horizon}"/>
    </linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="${C.sun}" stop-opacity="0.95"/><stop offset="0.25" stop-color="${C.horizon}" stop-opacity="0.5"/><stop offset="1" stop-color="${C.horizon}" stop-opacity="0"/></radialGradient>
    <radialGradient id="dog"><stop offset="0" stop-color="#fff8e6"/><stop offset="0.5" stop-color="#f6c37a" stop-opacity="0.7"/><stop offset="1" stop-color="#e98a6a" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  ${stars}
  <circle cx="${sx}" cy="${sy}" r="${r}" fill="none" stroke="${C.halo}" stroke-width="10" opacity="0.18"/>
  <circle cx="${sx}" cy="${sy}" r="${r - 6}" fill="none" stroke="#e98a6a" stroke-width="3" opacity="0.2"/>
  ${dog(sx - r)}${dog(sx + r)}
  <circle cx="${sx}" cy="${sy}" r="150" fill="url(#glow)"/>
  <circle cx="${sx}" cy="${sy}" r="16" fill="${C.sun}"/>
  <path d="M0 ${HORIZON} L${W} ${HORIZON - 6} L${W} ${H} L0 ${H} Z" fill="${C.ridge}"/>
  <path d="M0 ${HORIZON + 14} Q360 ${HORIZON + 4} 720 ${HORIZON + 16} T${W} ${HORIZON + 10} L${W} ${H} L0 ${H} Z" fill="${C.land}"/>`;
  return svg;
}
