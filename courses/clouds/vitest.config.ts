import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    // Simulations take longer than 5 s on a busy machine.
    testTimeout: 30_000,
    setupFiles: ['test/setup.ts'],
    // Didactics ships TypeScript source, so Vitest compiles it too rather
    // than handing it to Node as a dependency.
    server: { deps: { inline: ['didactics'] } },
  },
});
