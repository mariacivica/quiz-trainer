import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.js'],
    coverage: { include: ['core.js'], reporter: ['text', 'html'] }
  }
});
