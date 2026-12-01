// The bridge's icon: Circuitry's icon in the upper left half and Synthesizers' in the
// lower right, cut corner to corner as the catalog draws a bridge (catalog/src/split.ts).
// Run from the repo root: node courses/oscillator/tools/split-icon.mjs courses/electronics/public/icons courses/synthesizers/public/icons courses/oscillator/public/icons
import sharp from 'sharp';
const [a, b, out] = process.argv.slice(2);
const S = 512;
// Each half zoomed a little towards its own corner, cut corner to corner (as catalog/src/split.ts draws a bridge).
const zoom = async (f, corner) => {
  const z = Math.round(S * 1.12);
  const img = await sharp(f).resize(z, z).toBuffer();
  const off = corner === 'tl' ? 0 : z - S;
  return sharp(img).extract({ left: off, top: off, width: S, height: S }).png().toBuffer();
};
const A = await zoom(`${a}/icon-512.png`, 'tl');
const B = await zoom(`${b}/icon-512.png`, 'br');
const maskB = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}"><polygon points="${S},0 ${S},${S} 0,${S}" fill="#fff"/></svg>`);
const Bcut = await sharp(B).composite([{ input: maskB, blend: 'dest-in' }]).png().toBuffer();
const line = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}"><line x1="${S}" y1="0" x2="0" y2="${S}" stroke="#ffffff" stroke-opacity="0.85" stroke-width="6"/></svg>`);
const full = await sharp(A).composite([{ input: Bcut }, { input: line }]).png().toBuffer();
await sharp(full).toFile(`${out}/icon-512.png`);
await sharp(full).resize(192, 192).toFile(`${out}/icon-192.png`);
await sharp(full).resize(180, 180).toFile(`${out}/apple-touch-icon.png`);
await sharp(full).resize(32, 32).toFile(`${out}/favicon-32.png`);
// Maskable: the picture inside the safe zone on the page colour.
const inner = await sharp(full).resize(410, 410).toBuffer();
await sharp({ create: { width: S, height: S, channels: 4, background: '#101418' } }).composite([{ input: inner, left: 51, top: 51 }]).png().toFile(`${out}/icon-512-maskable.png`);
const webp = await sharp(full).resize(256, 256).webp({ quality: 80 }).toBuffer();
const fs = await import('node:fs');
fs.writeFileSync(`${out}/icon.svg`, `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 256 256" width="256" height="256"><image width="256" height="256" href="data:image/webp;base64,${webp.toString('base64')}"/></svg>`);
