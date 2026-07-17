import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    fileParallelism: false, // SQLite in-memory / file db has locking, better run sequentially for these integration tests
  },
});
