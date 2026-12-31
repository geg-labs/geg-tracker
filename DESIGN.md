# DESIGN — geg-tracker

> **Status: design system disponível ([geg-design](https://github.com/geg-labs/geg-design)); direção em
> validação.** Na exploração 1 (canvas <https://claude.ai/artifact/RhLdsKJEsmxpX9BXxC8hMn>), o usuário escolheu
> a **estética do B (Ritmo)** com a **arquitetura de informação do C (Mesa de trabalho)**; dos híbridos ficaram
> o cabeçalho do H1 e os hábitos do H2. O protótipo 2, com os componentes reais
> (<https://claude.ai/artifact/9nW5o63XCwciNy4dq5Cjrd>), cobre Hoje, Semana, Tarefas (celular e desktop) e
> Áreas, com a navegação Início (Hoje/Semana) · Tarefas · Mês · Hábitos · Revisão. As regras estão em
> [PROPOSTA_PLANEJAMENTO.md](PROPOSTA_PLANEJAMENTO.md), em validação. A tela de hábitos será refinada depois.
> Três sistemas de cor convivem: marca do app, cor das áreas (só ícone, tag e gráficos) e estados (sempre com
> texto e ícone). Princípios já decididos: superfícies planas, listas agrupadas e divisórias em vez de
> cartões e sombras; densidade pode variar por tela; marca `#D98242` (ícone, cabeçalho, onda) e tom escuro
> `#A36031` (ações e texto). Limitações do DS: [DESIGN_FEEDBACK.md](DESIGN_FEEDBACK.md).

## Identidade

- **Nome**: geg-tracker. **Ecossistema**: geg-labs.
- **Ícone**: [`assets/icon.png`](assets/icon.png). Três barras brancas (um gráfico de barras) com sombra longa
  diagonal, sobre um fundo laranja terracota com textura topográfica (curvas orgânicas em tons próximos).
  - A textura topográfica é candidata a **motivo visual do ecossistema geg-labs** (cada app com sua cor e o
    mesmo padrão). A decisão é do DS.
- **Cor primária**: laranja queimado/terracota, aproximadamente `#D98242`. Transmite iniciativa, realização e
  movimento, de forma acolhedora.

## Direção visual

- Moderna, minimalista, acolhedora, organizada, com personalidade própria.
- Base em **tons neutros**. O laranja fica reservado para ações principais, destaques e identidade.
- **Verde** para conclusão, sucesso e indicadores positivos.
- Boa hierarquia visual, alta legibilidade, densidade de informação adequada (a referência é a densidade do
  Sheets, não a de dashboards "cheios de cards").
- Evitar:
  - aparência corporativa;
  - excesso de cards, bordas e decoração;
  - visual genérico de interface gerada por IA.

## Princípios de interface

- **Desktop/web**: planejamento, tabelas, análises e visualizações amplas. Mais informação por tela.
- **Mobile (Android)**: execução cotidiana. Registrar um hábito ou concluir uma tarefa em 1–2 toques a
  partir de Hoje.
- As mesmas funcionalidades nas duas plataformas; a organização pode diferir.
- **Estados de dados visíveis**:
  - no heatmap, *sem registro*, *zero* e *pulado* devem ser visualmente distintos;
  - previsões sempre rotuladas como estimativa;
  - snapshot divergente sinalizado.
- **Progresso**: sempre deixar claro se um número é **do período** ou **acumulado**.
- **Formulários progressivos**: campos opcionais (três datas, unidade, recorrência, lembrete) ficam recolhidos
  até serem usados. Criar um objetivo simples é um passo só.
- **Fechamento mensal**: fluxo guiado em etapas, com progresso visível, salvamento automático do rascunho
  e tom acolhedor (revisão, não cobrança).

## Integração com o design system

- O app web (`apps/web`) usa `@geg-labs/react` 1.0.0 (componentes e `styles.css`), `@geg-labs/core`
  (tokens, ícones, cor) e `@geg-labs/fonts` (Plus Jakarta Sans servida pelo próprio app). O perfil do app
  é `apps/web/src/tela/perfil.json` (marca `#D98242`), com cabeçalho neutro e sem cobrinha na tela Tarefas.
- O CSS próprio (`src/tela/app.css`, do protótipo, e `src/app.css`, do app) usa só variáveis `--geg-*`.
- O Android (etapa 3b) reaproveita o mesmo build web; não há versão React Native da interface.
- Componentes de visualização próprios (heatmap, barras, ritmo, sparkline) usam apenas tokens, para
  que possam ser promovidos ao DS.

## Variáveis e peças compartilhadas (2026-12-31)

O mesmo elemento tem a mesma forma e reage igual em toda tela. As variáveis ficam em `apps/web/src/tela/base.css`, e um teste
(`test/padrao.test.ts`) recusa valor solto.

| Variável | Uso |
|---|---|
| `--raio-p` (6) · `--raio` (8) · `--raio-g` (12) | etiqueta e marca · botão, campo e linha · cartão, aviso e balão |
| `--raio-painel` · `--raio-op` · `--raio-janela` | menu e painel · opção dentro deles · janela (seguem o cartão do design system) |
| `--raio-folha` (18) · `--raio-pilula` | folha do celular · pílula |
| `--hover` | mouse em cima de botão, campo ou opção |
| `--hover-texto` | mouse em cima de texto solto: aba, link, "+ Tarefa" |
| `--hover-tom` | mouse em cima do que já é colorido: o fundo é a própria cor |
| `--hover-linha` | quanto da cor da área (`--ln-hover`) entra no fundo da linha |

- **Linha de lista**: entra na lista de seletores de `base.css`; ganha hover na cor da área, canto e respiro sem CSS próprio.
- **Mover**: `tela/arrastar.tsx` mais "Mover para cima/baixo" (`acoesMover`) no "…". Lista que a pessoa ordena usa os dois.
- **Mais ações**: `MaisAcoes`. **Texto editável no lugar**: `Campo`. **Data**: `CampoData`. **Criação**: `Criador`.
- **Clicar fora**: `useFora` (`tela/fora.ts`). Vazio, fecha; com nome escrito, cria e fecha; com um menu aberto, fecha só o menu.
- **Tarefa aberta**: `DetalheAoLado` (`tela/ao-lado.tsx`), o mesmo em Tarefas, Início e Objetivos: ao lado no computador, página no
  celular. A tarefa de um objetivo é uma tarefa como as outras: a linha dela (`LinhaDaTarefa`) abre o detalhe, sem edição própria.
  O detalhe mostra em Onde o objetivo ligado (a subtarefa mostra o da mãe); tocar nele abre Objetivos naquele objetivo.
- **Cabeçalho da tela**: `Topo` e `LinhaTopo` (`tela/topo.tsx`). As alturas do título e das abas são fixas (`--topo-titulo`,
  `--topo-abas`), e a lista começa no mesmo ponto em toda tela. Nenhuma tela monta o próprio `header`.
- **Hover**: uma reação por tipo. Linha: tom da área. Ícone, botão, campo e opção: fundo `--hover`. Texto solto: `--hover-texto`, sem
  sublinhado e sem seta que anda (o que já está na cor principal vai para a do texto). Colorido: `--hover-tom`.
- **Remover e Excluir**: Remover tira daqui (`×`, neutro; ao lado de um item, `BotaoRemover`). Excluir apaga (lixeira vermelha, por
  último no "…"). Não se usa "Tirar" nem outro sinônimo.
- **Título de seção**: `--texto-secao`. **Regra geral de botão** nas telas de `mes/` não tem peso (`:where`): a classe da peça vale mais.
- **Marca do item**: `Marca` (círculo de tarefa, anel de progresso, ícone da área no hábito).
