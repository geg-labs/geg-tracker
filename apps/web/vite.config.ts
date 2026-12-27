import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { soComMouse } from './so-com-mouse.ts';

// Em dev, a API roda no `wrangler dev` (:8787) e o Vite repassa /api para lá: mesma origem, como em produção.
/** O `:hover` gruda no toque: só vale enquanto a pessoa usa o mouse (`tela/toque.ts` diz quando). */
const hoverSoComMouse: Plugin = {
  name: 'hover-so-com-mouse',
  enforce: 'pre',
  transform: (codigo, id) =>
    /\.css($|\?)/.test(id) && codigo.includes(':hover') ? soComMouse(codigo) : undefined,
};

export default defineConfig({
  plugins: [react(), hoverSoComMouse],
  server: { proxy: { '/api': 'http://localhost:8787' } },
});
