import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    testTimeout: 12000,
    hookTimeout: 12000,
    fileParallelism: false,
  },
});
