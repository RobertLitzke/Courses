// Pictures of each figure in a list, before (top row) and after (bottom row),
// at its start and in each of its `states`, at phone width: one PNG a figure.
// npm run redraw:shots -- <list> <out folder> [key …]
// SIDE=after (or before) takes that row alone. Needs Playwright on the path (NODE_PATH=$(npm root -g) in a cloud session).
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { createServer } from 'vite';
import { config } from './page.mjs';
import { readList } from './lists.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const [name, to, ...keys] = process.argv.slice(2);
const out = resolve(to);
mkdirSync(out, { recursive: true });
const width = Number(process.env.WIDTH ?? 390);
const items = readList(name).items.filter((x) => !keys.length || keys.some((k) => x.key === k || x.key.startsWith(`${k}-`) || x.id === k));
const server = await createServer({ ...config(name), server: { port: 6351 + Math.floor(Math.random() * 400), fs: { strict: false }, hmr: false, watch: null } });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch();

async function row(it, side) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: 1.5 });
  page.on('pageerror', (e) => console.log(it.key, side, 'ERROR', e.message));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load/.test(m.text()) && console.log(it.key, side, m.text()));
  await page.goto(`${base}?only=${encodeURIComponent(it.key)}`);
  await page.waitForSelector('.place > *', { timeout: 60000 });
  const shots = [];
  for (const state of ['', ...(it.states ?? [])]) {
    await page.evaluate((i) => document.querySelector('.place').dispatchEvent(new CustomEvent('fresh', { detail: i })), side === 'after' ? 1 : 0);
    await page.waitForTimeout(350);
    if (state) {
      const problem = await page.evaluate(async (s) => {
        const f = document.querySelector('.place');
        const click = (t) => { const b = [...f.querySelectorAll('button, [role=button], [role=radio]')].find((e) => e.offsetParent && (e.textContent.trim() === t || e.getAttribute('aria-label') === t)); if (!b) throw Error(`no button "${t}"`); b.dispatchEvent(new MouseEvent('click', { bubbles: true })); };
        const set = (n, v) => { const i = f.querySelectorAll('input[type=range]')[n]; if (!i) throw Error(`no slider ${n}`); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); };
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        try { await new Function('click', 'set', 'wait', 'f', `return (async () => { ${s} })()`)(click, set, wait, f); } catch (e) { return e.message; }
      }, state);
      if (problem && side === 'after') console.log(it.key, side, state, problem);
      await page.waitForTimeout(700);
    }
    const node = await page.$('.place');
    const info = await page.evaluate(() => {
      const small = [...document.querySelectorAll('.place svg text')].filter((t) => { const m = t.getScreenCTM(); return t.textContent.trim() && m && parseFloat(getComputedStyle(t).fontSize) * Math.hypot(m.a, m.b) < 10.8; });
      return { h: Math.round(document.querySelector('.place').getBoundingClientRect().height), wide: document.documentElement.scrollWidth > innerWidth, small: small.length, eg: small[0]?.textContent };
    });
    if (side === 'after') console.log(`${it.key} ${state || 'start'}: ${info.h} px tall${info.h > 844 ? ' TALL' : ''}${info.wide ? ' WIDE' : ''}${info.small ? ` ${info.small} words under 11 px, such as "${info.eg}"` : ''}`);
    shots.push(await node.screenshot());
  }
  await page.close();
  return shots;
}

async function sheet(it) {
  const rows = await Promise.all((process.env.SIDE ? [process.env.SIDE] : ['before', 'after']).map((side) => row(it, side)));
  const sized = await Promise.all(rows.map((r) => Promise.all(r.map(async (b) => ({ input: b, ...(await sharp(b).metadata()) })))));
  const gap = 12;
  let top = gap;
  const parts = [];
  for (const r of sized) {
    let left = gap;
    for (const s of r) { parts.push({ input: s.input, left, top }); left += s.width + gap; }
    top += Math.max(...r.map((s) => s.height)) + gap;
  }
  const w = Math.max(...sized.map((r) => r.reduce((a, s) => a + s.width + gap, gap)));
  await sharp({ create: { width: w, height: top, channels: 3, background: '#888888' } }).composite(parts).png({ compressionLevel: 3 }).toFile(`${out}/${it.key}.png`);
}

const queue = [...items];
await Promise.all(Array.from({ length: 4 }, async () => { for (let it = queue.shift(); it; it = queue.shift()) await sheet(it).catch((e) => console.log(it.key, 'FAILED', e.message)); }));
await browser.close();
await server.close();
process.exit(0);
