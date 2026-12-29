import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
// Construída por ../build.sh. O Início é o do app; só neste build a aba Hoje ganha a escolha do dia (src/escolher.tsx).
const trocas: [string, string][] = [
  [`{parte === 'hoje' && <Hoje p={p} />}`, `{parte === 'hoje' && <HojeComEscolha p={p} Hoje={Hoje} pecas={{ Linhas, Secao, BotaoDia }} />}`],
  [`titulo="Plano de hoje"\n        lado={`, `titulo="Plano de hoje"\n        junto={(p as any).rever}\n        lado={`],
  [`  lado,\n  children,\n}: {`, `  lado,\n  junto,\n  children,\n}: {\n  junto?: ReactNode;`],
  [`        </h3>\n        {lado}`, `        </h3>\n        {junto}\n        {lado}`],
];
const comEscolha = {
  name: 'com-escolha',
  enforce: 'pre' as const,
  transform(codigo: string, id: string) {
    if (!id.endsWith('/tela/inicio/inicio.tsx')) return;
    for (const [de, para] of trocas) {
      if (codigo.split(de).length !== 2) throw new Error(`O Início mudou; ajuste a troca: ${de}`);
      codigo = codigo.replace(de, () => para);
    }
    const daqui = resolve(import.meta.dirname, 'src/escolher');
    return { code: `import { HojeComEscolha } from '${daqui}';\n${codigo}`, map: null };
  },
};
export default defineConfig({
  root: import.meta.dirname,
  plugins: [comEscolha, react()],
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
