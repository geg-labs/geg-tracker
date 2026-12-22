import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
// Construída por ../build.sh, que copia esta pasta para dentro de apps/web (os imports usam ../../src/...).
// LOCAL=1 embute o React (para capturas locais); sem LOCAL, o React vem da CDN pelo import map do index.html.
// O app importa ./inicio/inicio; aqui, só na demonstração, esse import vira ./src/inicio.tsx (as propostas).
// O código de apps/web não muda.
const trocarInicio = {
  name: 'trocar-inicio',
  enforce: 'pre' as const,
  resolveId(id: string, de?: string) {
    if (id === './inicio/inicio' && de?.endsWith('/tela/App.tsx')) return resolve(import.meta.dirname, 'src/inicio.tsx');
  },
};
export default defineConfig({
  root: import.meta.dirname,
  plugins: [trocarInicio, react()],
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
