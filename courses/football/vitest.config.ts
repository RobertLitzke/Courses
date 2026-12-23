import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    // One test builds every figure twice; on a busy machine that can take longer than 5 s.
    testTimeout: 30_000,
    // Didactics ships TypeScript source, so Vitest compiles it too.
    server: { deps: { inline: ['didactics'] } },
  },
});
