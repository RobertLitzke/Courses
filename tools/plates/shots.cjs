// Pictures of a course's field guide plates, for checking them: every
// lesson with a plate is marked done, the guide is opened at phone width and
// each plate is saved as <out>/<lesson id>.png, with the whole page as
// <out>/page.png. Build the course first (cd courses/<course> && npx vite build).
// If playwright does not resolve, run with NODE_PATH=/opt/node-tools/node_modules.
//
//   node tools/plates/shots.cjs <course> <out folder> [port] [width]

const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const [,, course, out, port = '6460', width = '390'] = process.argv;
if (!course || !out) { console.error('usage: node tools/plates/shots.cjs <course> <out folder> [port] [width]'); process.exit(1); }
const repo = path.resolve(__dirname, '../..');
const dir = path.join(repo, 'courses', course);
const root = path.join(dir, 'dist');
const lessonsDir = ['src/lessons', 'src/data/lessons'].map((d) => path.join(dir, d)).find((d) => fs.existsSync(d));
const all = fs.readdirSync(lessonsDir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(lessonsDir, f), 'utf8')));
const ids = all.filter((l) => l.plate).map((l) => l.id);
const storeFile = ['src/store.ts', 'src/main.ts'].map((f) => path.join(dir, f)).find((f) => fs.existsSync(f) && /key: '[^']+\.save'/.test(fs.readFileSync(f, 'utf8')));
const storeKey = (storeFile && fs.readFileSync(storeFile, 'utf8').match(/key: '([^']+\.save)'/)?.[1]) ?? `${course}.save`;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(b); } }); }).listen(+port);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: +width, height: 844 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => console.error('page error:', e.message));
  await pg.goto(`http://localhost:${port}/index.html`);
  await pg.evaluate(([key, list]) => {
    const s = JSON.parse(localStorage.getItem(key) || 'null') || { v: 1, name: '', lessons: {}, units: 'imperial', quiz: {}, resume: {} };
    for (const id of list) s.lessons[id] = { done: true, best: 0, of: 0, finishedAt: '2026-12-20' };
    localStorage.setItem(key, JSON.stringify(s));
  }, [storeKey, ids]);
  await pg.goto(`http://localhost:${port}/index.html#/field-guide`);
  await pg.reload();
  await pg.waitForTimeout(1200);
  // The sticky top bar would cover the top of each plate.
  await pg.addStyleTag({ content: '.topbar, .navtabs { position: static !important; }' });
  for (const id of ids) {
    const el = pg.locator(`#fg-${id}`);
    if (await el.count()) await el.screenshot({ path: path.join(out, `${id}.png`) });
    else console.error(`no plate on the page for ${id}`);
  }
  await pg.screenshot({ path: path.join(out, 'page.png'), fullPage: true });
  console.log(`${ids.length} plates in ${out}`);
  await b.close(); srv.close();
})();
