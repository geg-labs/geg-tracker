import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// React vem da CDN (import map no index.html); o bundle leva só o app + o que é usado do @geg-labs.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    minify: false,
    cssMinify: false,
    rollupOptions: { external: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime'] },
  },
});
