import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// La compilación genera un único dist/index.html con todo dentro,
// que funciona abriéndolo con doble clic (sin servidor).
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  test: {
    include: ['tests/**/*.test.js'],
    coverage: { include: ['src/core/**/*.js'], reporter: ['text', 'html'] }
  }
});
