# Protótipo de referência — tabela da tela Tarefas

**Aprovado pelo usuário "exatamente assim" para o app** (componentes 1–8e do [TAREFAS.md](../../TAREFAS.md) §8).
Ao implementar a tela no app, reproduza a aparência e o comportamento daqui com os dados reais.

> **No app**: este código foi levado para `apps/web/src/tela` (primeira entrega do app web). O protótipo fica
> como referência visual e não recebe mais mudanças; ajustes de comportamento vão direto no app.

- Página publicada: <https://claude.ai/artifact/9axmRP6tkQMPhmajGRRF72>
- Especificação e decisões: [TAREFAS.md](../../TAREFAS.md) (§6 preferências, §8 decisões, §9 modelo)
- Propostas ao design system nascidas daqui: [DESIGN_FEEDBACK.md](../../DESIGN_FEEDBACK.md) 28–33

## O que está aqui

| Arquivo | Conteúdo |
|---|---|
| `src/App.tsx` | Linha (`No`), lista, dica da área (`DicaArea`), status derivado, preferências e seus padrões (estado inicial de `prefs` em `App`) |
| `src/app.css` | Colunas, alinhamento, hover no tom da área, fundos de Fazendo/Concluída, dica |
| `src/status.tsx` | Pílula e glifo compacto dos 5 status, com o menu de escolha |
| `src/prioridade.tsx` | Escala de cor 0–4 e seletor |
| `src/progresso.tsx` | Barra fina, tingida, segmentada e onda suave |
| `src/areas.ts` | `tonsDaArea` (suave, forte ≥ 3:1, texto ≥ 4,5:1) |
| `src/icones.tsx` | Ícones de área preenchidos (proposta 30) |
| `src/controles.tsx`, `src/visoes.ts` | Componente 7 (controles), **aprovado**: abas e ferramentas no desktop, folhas no celular, filtro em etapas, ordenar em menu (em avaliação: controles embaixo no celular e opções junto do botão ou em folha); regras das visualizações, filtros, ordem e modos |
| `src/detalhe.tsx` | Componente 8a (detalhe da tarefa), **aprovado**: painel ao lado ou janela central no computador, tela cheia no celular, propriedades em blocos, cadeado para valor travado, ramo pequeno para valor herdado, "Ideal até" separado do prazo, notas com modelo, Tempo com unidade; `useProps` monta as propriedades (usado também na criação) |
| `src/criar.tsx` | Componente 8b (criação rápida), **aprovado**: linha no fim (computador) ou botão discreto (celular) por padrão, "+" na barra como preferência (painel preso ao botão ou folha, conforme as opções), "Criar várias", botões de propriedade já preenchidos pela herança dos filtros |
| `src/menu-linha.tsx` | Componente 8c (ações na linha), **aprovado**: menu de contexto (botão direito no computador; segurar no celular, junto da tarefa destacada) com selecionar, adicionar subtarefa, duplicar, abrir e excluir com desfazer (planejar saiu do menu); linha "+ Adicionar subtarefa" (preferência). Colunas opcionais da tabela ficam em `controles.tsx` (`COLUNAS`) |
| `src/lote.tsx` | Componente 8d (seleção em lote), **aprovado**: barra de ações (planejar, status, prioridade, área, mover, excluir) com painel no computador e folha no celular; `mover` puro (dois níveis, subtarefa assume a área da mãe) |
| `src/app-shell.tsx` | Componente 8e (tela montada), **aprovado**: aparelho com a navegação do app (`Lateral` no computador, `NavegacaoInferior` no celular) e os outros destinos vazios |
| `src/configuracoes.tsx` | Componente 8e, **aprovado**: Configurações pela engrenagem, preferências agrupadas por títulos, cada uma fechada com o valor atual e, aberta, cartões de opção com prévia (linha real da tabela ou esquema de posição) |
| `src/encaixe.ts` | Nada cortado: painéis, menus e dicas viram, limitam a altura e deslizam para dentro da área visível (proposta 38) |
| `src/dados.ts` | Dados de exemplo e as regras `progDe` e `statusDe` (status da mãe derivado das subtarefas) |
| `src/perfil.json` | Perfil do geg-design do tracker |

## Como rodar

Fora do workspace pnpm, do lint e do CI. Precisa do repositório `geg-labs/geg-design` ao lado:

```bash
ln -s /caminho/para/geg-design/examples/web/node_modules node_modules
npx vite build   # gera dist/; React vem da CDN pelo import map do index.html
```
