// Serves or builds the before and after page of a list: npm run redraw -- <list> [--build <folder>].
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build, createServer } from 'vite';
import { AFTER, BEFORE, HERE, readList } from './lists.mjs';

/** Where a course keeps its figures, lessons and tokens: the older courses have an app/ and a data/ folder. */
function place(dir, c) {
  const src = `${dir}/courses/${c}/src`;
  const old = existsSync(`${src}/app/figures`);
  return { figures: `${src}/${old ? 'app/' : ''}figures/index.ts`, lessons: `${src}/${old ? 'data/' : ''}lessons`, tokens: `${src}/${old ? 'app/' : ''}styles/tokens.css` };
}

export function config(name, out) {
  const list = readList(name);
  const courses = Object.keys(list.courses);
  const lib = `${AFTER}/node_modules/didactics`;
  if (!existsSync(`${BEFORE}/courses`)) throw new Error(`No checkout of the originals at ${BEFORE}; see tools/redraw/README.md.`);
  return {
    root: HERE, base: './', configFile: false, logLevel: 'warn', cacheDir: `${AFTER}/node_modules/.vite-redraw`,
    // A list for one course has that course's photos and maps beside it.
    publicDir: courses.length === 1 && existsSync(`${AFTER}/courses/${courses[0]}/public`) ? `${AFTER}/courses/${courses[0]}/public` : false,
    // Nothing is bundled ahead: a stale bundle would show yesterday's drawing.
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { port: 6350, fs: { strict: false } },
    resolve: { alias: [
      { find: /^didactics\/(.*\.css)$/, replacement: `${lib}/$1` },
    ] },
    build: { assetsInlineLimit: 1e8, cssCodeSplit: false, outDir: out, emptyOutDir: true, modulePreload: false },
    plugins: [
      // Each side's figures get their own copy of the shared models.
      { name: 'sides', enforce: 'pre', resolveId(id, from) {
        // The library is one copy, but for the charts, which are drawings too: each side has the ones it was pinned to.
        const d = id.match(/^didactics\/([\w-]+)$/);
        if (d) return `${/charts$/.test(d[1]) && from.startsWith(`${BEFORE}/`) && existsSync(`${BEFORE}/node_modules/didactics`) ? `${BEFORE}/node_modules/didactics` : lib}/src/${d[1]}.ts`;
        const m = id.match(/^(playboard|specimens|diagram-art|sandtable|sysdiagram)\/([\w-]+)$/);
        return m && `${from.startsWith(`${BEFORE}/`) ? BEFORE : AFTER}/models/${m[1]}/src/${m[2]}.ts`;
      } },
      { name: 'redraw', resolveId: (id) => (id === 'virtual:redraw' || id === 'virtual:tokens.css' ? `\0${id}` : null),
        load(id) {
          if (id === '\0virtual:tokens.css') return courses.map((c) => `.c-${c}${readFileSync(place(AFTER, c).tokens, 'utf8').match(/:root(\s*\{[^}]*\})/)[1]}`).join('\n');
          if (id !== '\0virtual:redraw') return null;
          const lines = [];
          const side = (dir, c, k) => {
            const lessons = [...new Set(list.items.filter((x) => x.course === c).map((x) => x.lesson))];
            const p = `${c.replace(/\W/g, '')}${k}`;
            lines.push(`import { FIGURES as F${p} } from '${place(dir, c).figures}';`);
            lessons.forEach((l, i) => lines.push(`import L${p}_${i} from '${place(dir, c).lessons}/${l}.json';`));
            return `{ FIGURES: F${p}, lessons: { ${lessons.map((l, i) => `'${l}': L${p}_${i}`).join(', ')} } }`;
          };
          const sides = courses.map((c) => `'${c}': [${side(BEFORE, c, 0)}, ${side(AFTER, c, 1)}]`);
          return `${lines.join('\n')}\nexport const list = ${JSON.stringify(list)};\nexport const sides = { ${sides.join(', ')} };`;
        } },
      { name: 'one-file', enforce: 'post', generateBundle(_, b) {
        const h = b['index.html'];
        let js = '', css = '';
        for (const [k, v] of Object.entries(b)) {
          if (k.endsWith('.js')) { js += v.code; delete b[k]; }
          if (k.endsWith('.css')) { css += v.source; delete b[k]; }
        }
        h.source = h.source.replace(/<script type="module"[^>]*><\/script>/, '').replace(/<link rel="stylesheet"[^>]*>/, '')
          .replace(/<title>[^<]*/, () => `<title>${list.title}`)
          .replace('</head>', () => `<style>${css}</style></head>`)
          .replace('</body>', () => `<script type="module">${js.replaceAll('</script', '<\\/script')}</script></body>`);
      } },
    ],
  };
}

if (process.argv[1] === `${HERE}/page.mjs`) {
  const [name, flag, out] = process.argv.slice(2);
  if (!name) throw new Error('Name a list in tools/redraw/lists.');
  if (flag === '--build') await build(config(name, resolve(out)));
  else {
    const s = await createServer(config(name));
    await s.listen();
    s.printUrls();
  }
}
