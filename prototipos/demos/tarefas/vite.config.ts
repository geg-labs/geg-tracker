import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
// Construída por ../build.sh, que copia esta pasta para dentro de apps/web (os imports usam ../../src/...).
// LOCAL=1 embute o React (para capturas locais); sem LOCAL, o React vem da CDN pelo import map do index.html.
export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
  base: './',
  build: {
    outDir: process.env.SAIDA!,
    emptyOutDir: true,
    minify: false,
    cssMinify: false,
    rollupOptions: process.env.LOCAL
      ? {}
      : { external: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime'] },
  },
});
