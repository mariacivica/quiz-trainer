import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The build outputs a single dist/index.html with everything inlined,
// which works by double-clicking it (no server needed).
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  test: {
    include: ['tests/**/*.test.js'],
    coverage: { include: ['src/core/**/*.js', 'src/i18n/index.js'], reporter: ['text', 'html'] }
  }
});
