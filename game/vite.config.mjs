import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// O jogo sai num único ficheiro HTML, fácil de partilhar e de alojar.
export default defineConfig({
  plugins: [viteSingleFile()],
  build: { minify: false, cssMinify: false, target: 'es2022' },
});
