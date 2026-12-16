import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Em dev, a API roda no `wrangler dev` (:8787) e o Vite repassa /api para lá: mesma origem, como em produção.
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:8787' } },
});
