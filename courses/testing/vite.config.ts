import { defineConfig } from 'vite';
import { lessonApp } from 'didactics/vite';
import pkg from './package.json';

// The build is Didactics' (didactics/vite): the page with everything inlined,
// the same page again as dist/testing.html for Settings' download link, and
// a service worker entry. Photos sit in dist/photos/, listed in offline.json;
// the site's service worker caches them as read, and Settings saves them all.
export default defineConfig(
  lessonApp({
    root: __dirname,
    version: pkg.version,
    // Ports follow the local-dev port scheme: one block of ten per web project.
    port: 5650,
    // One of several courses on the site, in its folder: the site's build
    // (tools/build-site.mjs at the repo's root) writes the one service worker.
    inSite: true,
    // The site's encyclopedia, shared by every course (didactics/encyclopedia),
    // and the bridges from the catalog's map, drawn in each course's tree.
    encyclopedia: { dir: '../../encyclopedia', courses: '..', bridges: '../../catalog/map.json' },
    oneFile: 'testing.html',
    precache: ['photos/*.webp'],
    manifest: {
      name: 'Testing a theory',
      short_name: 'Testing',
      description: 'A bridge between Philosophy and Astronomy: Neptune, Vulcan, the 1919 eclipse and dark matter.',
      // Keep in sync with --bg in src/styles/tokens.css.
      theme_color: '#1b1d2e',
      id: '.',
      icons: [{ src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
    },
  }),
);
