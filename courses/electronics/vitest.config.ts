import { defineConfig } from 'vitest/config';
import { encyclopediaModule } from 'didactics/vite';

export default defineConfig({
  // The home page draws the site's bridges, served with the encyclopedia as in the build.
  plugins: [encyclopediaModule(__dirname, '../../encyclopedia', '..', '../../catalog/map.json')],
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts', 'packages/*/test/**/*.test.ts'], server: { deps: { inline: ['didactics'] } },
  },
});
