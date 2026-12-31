# Demonstrações da tela do app

Cada pasta monta o código real da tela (`apps/web/src/tela`) com dados de exemplo e um dia fixo, para
rodadas visuais: o usuário abre a página, compara alternativas e escolhe. Fora do workspace pnpm, do lint e
do CI.

Escolha visual que surgir durante o trabalho vira versões lado a lado, num seletor no topo da demo, em vez
de uma pergunta; o usuário compara depois. Regra de negócio ambígua também ganha interruptor quando possível,
marcada como "em aberto".

| Pasta | Conteúdo | Página |
|---|---|---|
| `recorrencia/` | Tela Tarefas com séries que repetem e o editor Repetir (aprovado na rodada 4) | <https://claude.ai/artifact/9axmRP6tkQMPhmajGRRF72> |
| `inicio/` | Início (Hoje e Semana), rodada 3: o dia (lista única, uma de cada vez, dois níveis) e a navegação (abas ou dias da semana); dia cheio e dia sem nada | <https://claude.ai/artifact/HLrFF6YXSXTub45cqifQF8> |
| `inicio-calmo/` | Exploração do Início (2026-12-22): cinco estruturas (A enxuta, B palco, C em palavras, D linha dos dias, E combinado do dia) mais a tela atual, com hábitos e agenda; dia cheio, leve e sem nada. O Vite troca `inicio/inicio` por `src/inicio.tsx` só na demonstração. Rodada 2: F e G (frase), H e I (combinado), J (dias), K e L (juntas), com sete momentos do dia. Rodada 3, a partir da L: M a Q, com a linha real de Tarefas (`No`, exportada só neste build pelo Vite), hábitos de quatro tipos e densidade; `passeio3.cjs` confere os fluxos. Rodada 6: Z, a escolhida, com a lista de Tarefas sem estilo por cima (`src/linhas6.tsx`); `passeio6.cjs`. `passeio.cjs` e `passeio2.cjs` usam as propostas e conferem o resultado (o segundo conta os toques); `olhar.cjs` captura por momento | <https://claude.ai/artifact/Aob3vBFrgo8E8saqFUKAGx> Rodada 4: R e S (uma coluna e lateral fixa), em `rodada4.tsx`; fluxos em `passeio4.cjs`. Rodada 5: T a Y (abre por cima) e sete lugares dos hábitos, em `rodada5.tsx`; fluxos em `passeio5.cjs`. |
| `plano-ano/` | Plano do ano, na aba Anual (2026-12-30), rodada 7: por objetivo no celular; no computador, linha de bolas que abre em trimestres, com todos os passos ao apontar e um ícone que mostra os nomes de todos, com as seções, linhas, marcas e rodapé do app; três momentos (montar, acompanhar em maio, decidir junho) e um **ano cheio** para ver textos longos. A rodada 1 (A, B e C) está no commit `673d41e`. Tela e estilo próprios da demonstração (`src/plano.tsx`), com as peças do app. `passeio.cjs` confere os fluxos | <https://claude.ai/artifact/R9xyBgqdWYJscwVwVWJTKg> |
| `tempo-livre/` | **Decidido: B, com o nome Pra mim (no app).** Aba Tempo livre (2026-12-31), rodada 3: o que se quer fazer por gosto e as tarefas que cabem, **A** uma embaixo da outra, **B** lado a lado, **C** troca no título; cinco nomes; em uso e na primeira vez. Tela própria da demonstração (`src/tempo.tsx`), com as peças do Início. `passeio.cjs` confere os fluxos | <https://claude.ai/artifact/PFvoKajvp3cL1sdJP5HP1e> |
| `escolher-dia/` | Escolher o que fazer hoje, dentro da aba Hoje do app (2026-12-29): A marcar na lista (recomendada), B uma de cada vez, C plano pronto; dia sem plano e já planejado. Decidido: A, no app. Histórico: para construir de novo, use o commit `d9232ad` | <https://claude.ai/artifact/FuKSLwBiPW2hTmb9aN7vPE> |
| `mes/` | Objetivos (Mensais e Anuais), Hábitos e Revisão, com as telas do app (`apps/web/src/tela/mes`) e dados de exemplo (`src/amostra.ts`); passeios em `passeio-habitos.cjs`, `passeio-revisao.cjs` e `passeio-ano.cjs`. `passeio.cjs` percorre a tela e captura. | <https://claude.ai/artifact/AzhVfnFmGo8uWFU9LFRYGW> |
| `abertura/` | Abertura (splash) do app Android e do site instalado: rodada 4, a cobra da 1 (cobrinhas claras com o nome) com três finais: 1 some de uma vez, 2 as cobrinhas vão embora, 3 o app chega. Decidido: 2 | <https://claude.ai/artifact/5ioCUYSH75c77ykJfDgUWu> |
| `widgets/` | Widgets da tela inicial do Android, rodada 1: Hoje, Hábitos, Objetivos e Nova tarefa, com três versões de cada, três fundos (neutro, cobrinha leve, cor cheia) e as cores do app; um celular monta a combinação. Só o que um widget do Android permite (toque e lista, sem arrastar nem animar). `olhar.cjs` captura e acusa texto que não cabe | <https://claude.ai/artifact/ADS3dBcmPD87PuWjJqBKLt> |
| `navegacao/` | Navegação (rodada 2): destaque só pela cor × fundo neutro leve, troca suave × cobrinha (preferência), cor principal e logo tingida; Configurações gerais | <https://claude.ai/artifact/FAuuG85wN7QLZLb69vUrhu> |
| `login/` | Login decidido (rodada 5): logo em bloco, olho, frase, cobrinha do botão, entrada de 0,8 s | <https://claude.ai/artifact/XfmKxVyKDLxE7MmcNcbfjp> |
| `tarefas/` | Tarefas (rodada 3 da análise): cartões do detalhe em cinza (K1, decidido), subtarefas em vários níveis, áreas editadas no lugar | <https://claude.ai/artifact/R2Rky2ju4bDBG8CfRQjcXe> |

## Como construir

`inicio/` e `inicio-calmo/` são histórico: o Início escolhido está no app e o código antigo saiu de `tela/inicio`. Para
construir as duas de novo, use o commit `4623aa2` (`git worktree add ../inicio-antigo 4623aa2`).

```bash
prototipos/demos/build.sh recorrencia            # dist/: React pela CDN (import map do index.html)
LOCAL=1 prototipos/demos/build.sh recorrencia    # local/: React embutido, para abrir sem internet e capturar
```

O script copia a pasta para `apps/web/.demo-<nome>` durante o build (os imports usam `../../src/...`) e
apaga a cópia no fim.

## Como capturar

```bash
python3 -m http.server 4610 -d prototipos/demos/recorrencia/local &
cd prototipos/demos/recorrencia && node capturas.cjs   # usa o Playwright instalado na máquina
```

Capture sempre celular e computador, nos temas claro e escuro, e olhe as imagens antes de mostrar.
