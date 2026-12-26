# Vídeo de propaganda

Vídeo vertical (1080 × 1920, 27 s, sem som) feito com as telas de verdade do app e uma conta fictícia. As cobrinhas
da entrada engrossam e viram a cena seguinte; cada cena usa uma das cores que a pessoa pode escolher.

| Arquivo | O que é |
|---|---|
| `conta.cjs` | Conta fictícia (áreas, tarefas, hábitos e objetivos). Nenhum dado de pessoa real. |
| `capturar.cjs` | Abre o build do site com essa conta, toca de verdade e fotografa em `telas/`. |
| `cobras.mjs` | Traços da cobrinha do design system. |
| `filme.html` | O roteiro: cenas, textos e tempos (`CENAS`). Aberto no navegador, toca em repetição. |
| `gravar.cjs` | Desenha quadro a quadro e junta em MP4 (precisa do `ffmpeg`). |

`telas/` e o MP4 são gerados e ficam fora do git. Para refazer, com o Playwright instalado na máquina:

```bash
pnpm --filter @geg/web build
python3 -m http.server 4613 -d apps/web/dist   # deixe aberto
node prototipos/video/capturar.cjs preferencias.json
node prototipos/video/cobras.mjs
node prototipos/video/gravar.cjs video.mp4
```

`preferencias.json` é um arquivo com `{}` (as preferências padrão). A fonte Plus Jakarta Sans vem de
`node_modules/@geg-labs/fonts/files`: copie o arquivo `latin-wght-normal` para `telas/`.
