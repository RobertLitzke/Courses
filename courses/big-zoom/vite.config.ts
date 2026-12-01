import { defineConfig } from 'vite';
import { lessonApp } from 'didactics/vite';
import pkg from './package.json';

// The build is Didactics' (didactics/vite), as for Astronomy: the page with
// everything inlined, the same page as dist/big-zoom.html for Settings'
// download link, and photos listed in offline.json.
export default defineConfig(
  lessonApp({
    root: __dirname,
    version: pkg.version,
    port: 5760,
    inSite: true,
    encyclopedia: { dir: '../../encyclopedia', courses: '..', bridges: '../../catalog/map.json' },
    oneFile: 'big-zoom.html',
    precache: ['photos/*.webp'],
    manifest: {
      name: 'The sky at 2000 mm',
      short_name: 'Sky at 2000 mm',
      description: 'The Moon, star trails and Jupiter’s moons with a long zoom, and how each picture was first understood.',
      // Keep in sync with --bg in src/styles/tokens.css.
      theme_color: '#1a1f27',
      id: '.',
      icons: [{ src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
    },
  }),
);
