# DESIGN_FEEDBACK — propostas para o GEG Labs Design System

Este arquivo reúne o que o geg-tracker encontrou ao usar o
[geg-design](https://github.com/geg-labs/geg-design) como vocabulário visual. Para cada item:

- o caso de uso real;
- o que a biblioteca oferece hoje;
- a proposta;
- se ela é reutilizável em outros apps.

**Regras**:

- As escolhas de estilo já aprovadas estão no geg-design, em `docs/fundamentos/estilo-geg.md` (2026-12-24, a pedido).
- Nenhuma proposta de componente daqui foi aplicada ao repositório compartilhado. Cada item vira uma issue no geg-design só depois da
  aprovação do Gabriel.
- Enquanto isso, o geg-tracker resolve com componentes locais em `src/ui/`, feitos só com papéis de cor
  (`var(--geg-*)` / `useTema().cores`).

Versão analisada: geg-design `main` (clone de 13/12/2026), pacotes `@geg-labs/core`, `@geg-labs/react` e
`@geg-labs/native`.

Origem: exploração das 3 direções de interface (A · Diário de bordo, B · Ritmo, C · Mesa de trabalho), no canvas
<https://claude.ai/artifact/RhLdsKJEsmxpX9BXxC8hMn>.

## Legenda

| Campo | Valores |
|---|---|
| Tipo | **novo** componente · **variante** de um existente · **melhoria** de API/comportamento · **doc** |
| Prioridade | **P1** bloqueia uma tela do MVP · **P2** o app contorna com componente local · **P3** desejável |
| Reuso | apps do ecossistema que provavelmente usariam |

---

## 1. Matriz de hábitos (itens × dias)

- **Tipo**: novo · **Prioridade**: P1 (direções A, B e C) · **Reuso**: alto (qualquer app com hábitos,
  presença, checklists recorrentes).
- **Caso de uso**: ver 4–8 hábitos lado a lado ao longo da semana (mobile) ou do mês (desktop). Cada célula
  tem um **estado categórico**, não um valor:
  - cumprido;
  - parcial;
  - sem registro;
  - zero;
  - pulado;
  - futuro;
  - hoje.

  Tocar numa célula registra ou abre o registro. Ver `C-Hoje`, `C-Habitos` e `C-Desktop`.
- **O que há hoje**:
  - `CalendarioMes` e `CalendarioLongo` desenham **uma série** de valores numéricos (intensidade);
  - não existe uma grade com várias linhas rotuladas;
  - não existe uma forma de distinguir estados que não sejam intensidade (o DESIGN.md do tracker exige que
    *sem registro*, *zero* e *pulado* sejam visualmente distintos).
- **Proposta**: `MatrizDias` / `GraficoMatriz`.

  ```ts
  { linhas: { id, rotulo, celulas: EstadoDia[] , resumo?: string }[], inicio: Date, hoje?: number, aoTocar?(linha, dia) }
  ```

  - `EstadoDia = 'cumprido' | 'parcial' | 'vazio' | 'zero' | 'pulado' | 'futuro'`;
  - o padrão hachurado para *pulado* vem do DS;
  - legenda opcional;
  - modo compacto (7 colunas) e estendido (28–31 colunas, com rolagem horizontal e rótulo fixo);
  - acessível como tabela (`role="grid"`).

## 2. Progresso com referência "esperado" e progresso duplo (período × acumulado)

- **Tipo**: variante · **Prioridade**: P1 · **Reuso**: alto (finanças, metas, orçamento).
- **Caso de uso**: todo objetivo mostra **quanto do período** foi feito, **quanto deveria** ter sido feito até
  hoje (ritmo) e, nas cadeias, **o acumulado** do ano. O usuário precisa ver os dois números sem confundi-los.
  Ver `A-Objetivo`, `B-Desktop` e `C-Desktop`.
- **O que há hoje**:
  - `GraficoMeta` aceita `esperado`, o que é ótimo;
  - `Progresso`, `ProgressoOnda` e `Anel` aceitam só `valor`;
  - nenhum deles aceita uma segunda série (acumulado).
- **Proposta**:
  - `marcador?: number` (fração "esperado hoje") em `Progresso`, `ProgressoOnda` e `Anel`, desenhado como um
    traço fino na cor `texto`;
  - em `GraficoMeta`, `acumulado?: { valor, meta, rotulo }`, como uma segunda trilha fina sob a principal;
  - recomendação no doc `dados.md`: *nunca rotular sem dizer se é período ou acumulado*.

## 3. `ProgressoOnda` em tamanhos e superfícies diferentes

- **Tipo**: melhoria · **Prioridade**: P2 · **Reuso**: médio.
- **Caso de uso**:
  - a onda é a assinatura do progresso, e no tracker ela aparece em três contextos:
    - linha fina numa lista (A);
    - barra grossa **dentro do cabeçalho expressivo**, sobre `cabecalho-fim` (B);
    - mini, ao lado de um número (C);
  - nos mockups, a onda sobre o cabeçalho usa `sobre-cabecalho` como traço e um trilho translúcido.
- **O que há hoje**: só `valor`, `rotulo` e `assenta`. Não há espessura, cor de contexto nem largura fixa.
- **Proposta**:
  - `espessura?: 'fina' | 'media' | 'grossa'`;
  - `sobre?: 'superficie' | 'cabecalho'`, que troca para os papéis `sobre-cabecalho` / `cabecalho-chip-tonal`;
  - documentar que, no cabeçalho, ela conta como um dos usos permitidos da cobrinha.

## 4. Check-in de hábito (botão com estado e progresso parcial)

- **Tipo**: novo · **Prioridade**: P1 (B) / P2 (A, C) · **Reuso**: alto.
- **Caso de uso**:
  - registrar um hábito em 1 toque a partir de Hoje;
  - o botão mostra o estado do dia: vazio, parcial com anel (ex.: 1,5 de 2,5 L) ou concluído;
  - toque longo abre o registro detalhado (valor, escala, nota);
  - deve funcionar com os 4 tipos de valor: booleano, quantidade, duração e escala.

  Ver `B-Hoje`, que tem 4 check-ins grandes.
- **O que há hoje**:
  - `Anel` desenha o progresso (inclusive `ondulado`), mas não é interativo;
  - `Chip` e `BotaoIcone` não têm estado de progresso.
- **Proposta**: `CheckIn`.

  ```ts
  { rotulo, estado: 'vazio' | 'parcial' | 'feito' | 'pulado', valor?: number, meta?: number, conteudo?: ReactNode, aoTocar, aoSegurar? }
  ```

  - dois tamanhos: 64 px (mobile, foco) e 36 px (linha de lista);
  - micro-animação de conclusão dentro de `movimento`;
  - `aria-pressed` e rótulo com o valor.

## 5. Captura rápida (FAB) e folha inferior

- **Tipo**: novo · **Prioridade**: P1 (B) · **Reuso**: alto.
- **Caso de uso**:
  - um botão flutuante abre uma **folha inferior** (bottom sheet) para criar uma tarefa, um registro ou uma
    nota em segundos;
  - no desktop, o mesmo vira um campo "Capturar…" no topo da lista.

  Ver `B-Hoje` e `B-Desktop`.
- **O que há hoje**:
  - não há um botão de ação flutuante;
  - `Dialogo` é modal central;
  - `Menu` é ancorado.
- **Proposta**:
  - `BotaoFlutuante`, posicionado acima da `NavegacaoInferior` e respeitando a área segura;
  - `Folha`, um diálogo ancorado embaixo no mobile e centralizado no desktop, com puxador e arrastar para
    fechar no native.

  No `NavegacaoInferior`, uma opção `acao` reserva o espaço do FAB (padrão usado em A, com o "+" integrado à
  barra).

## 6. Tabela agrupada com linhas-filhas

- **Tipo**: melhoria · **Prioridade**: P1 (C) · **Reuso**: alto (qualquer app de planejamento).
- **Caso de uso**:
  - na "Mesa do mês", cada objetivo é uma linha de grupo com métricas, e as tarefas dele são linhas-filhas
    recuadas;
  - grupos recolhíveis;
  - cabeçalho fixo;
  - células com mini-barra.

  Ver `C-Desktop` e `C-Hoje`, onde o mobile usa grupos com uma faixa de cabeçalho.
- **O que há hoje**: `Tabela` tem colunas, ordenação, seleção e divisórias. Não tem agrupamento, linha-filha,
  recolher, rodapé de totais nem célula editável.
- **Proposta**:
  - `grupos?: { chave(l): string; cabecalho(grupo, linhas): ReactNode; recolhivel?: boolean }`;
  - `filhas?(l): T[]`;
  - `edicao?: { coluna, aoSalvar }`, para edição inline de número e data.

  Para o mobile, documentar o padrão "Lista agrupada" com `TituloSecao` compacto + `Item` (hoje só existe
  `Grupo` com espaçamento de seção).

## 7. Calendário com início de semana configurável e estados

- **Tipo**: melhoria · **Prioridade**: P2 · **Reuso**: alto.
- **Caso de uso**:
  - as regras do tracker contam semanas **de segunda a domingo** (`weekly_count`);
  - o calendário do fechamento mostra o **mês passado** inteiro com dias cumpridos, não o "mês atual com
    futuro tracejado".

  Ver `A-Desktop`.
- **O que há hoje**: `cenaCalendarioMes` fixa o domingo como primeiro dia (`getDay()`, cabeçalho
  `D S T Q Q S S`) e trata `hoje` por padrão como o último dia.
- **Proposta**:
  - `inicioSemana?: 0 | 1`, com padrão vindo de um novo campo do perfil (`localidade.inicioSemana`);
  - `hoje: null` para meses encerrados;
  - aceitar os mesmos estados categóricos da proposta 1.

## 8. `Estrutura` contida (não baseada no viewport)

- **Tipo**: melhoria · **Prioridade**: P3 · **Reuso**: médio (playgrounds, previews, apps embutidos).
- **Caso de uso**:
  - mostrar o app em molduras de celular e desktop lado a lado (documentação, onboarding, testes visuais);
  - no desktop do tracker, a direção B usa **duas colunas** (Hoje + detalhe), que não cabem no
    `Conteudo` de largura única.
- **O que há hoje**: `Estrutura` alterna lateral e navegação inferior por media query do viewport e define
  `minHeight: 100dvh`.
- **Proposta**:
  - alternar por **container query**;
  - aceitar `alturaMinima` relativa ao contêiner (o prop já existe; falta a troca de navegação respeitar o
    contêiner);
  - `compor-telas.md` já recomenda "uma ferramenta ganha um painel de detalhe" no desktop, mas não há
    componente nem exemplo de mestre-detalhe (lista + painel). Propor um `Painel`/`Dividido` simples ou um
    exemplo oficial.

## 9. Passos para fluxos longos e variáveis

- **Tipo**: variante · **Prioridade**: P2 · **Reuso**: médio (onboarding, checkout, revisões).
- **Caso de uso**: o fechamento guiado tem **um passo por objetivo**, de 3 a 12 por mês, mais resumo e
  próximo mês. Ver `B-Fechamento`.
- **O que há hoje**: `Passos` recebe `passos: string[]` e desenha rótulos, o que só funciona com 3–5 passos
  curtos.
- **Proposta**: `variante: 'segmentos'` (barra segmentada sem rótulos, com texto "2 de 5" ao lado). Para muitos
  passos, os segmentos viram uma barra contínua.

## 10. Opção grande de escolha única (cartão-radio)

- **Tipo**: variante · **Prioridade**: P2 · **Reuso**: alto.
- **Caso de uso**:
  - escolher o resultado (concluído / parcial / não concluído) e o destino (levar o restante, recomeçar,
    encerrar) com alvos grandes no mobile;
  - um selo "sugerido" mostra o resultado calculado automaticamente.
- **O que há hoje**: `Radio` (pequeno) e `Segmentado` (rótulos curtos, até ~4).
- **Proposta**: `Radio` com `variante: 'cartao'`, mais `descricao?` e `selo?`.

## 11. KPI comparado ao esperado

- **Tipo**: melhoria · **Prioridade**: P3 · **Reuso**: médio.
- **Caso de uso**:
  - "38%, esperado 42%";
  - "R$ 33/dia necessários";
  - no tracker, a comparação é contra o ritmo, não contra o período anterior.
- **O que há hoje**: `Kpi` tem `delta` e `tendencia` (sobe/desce), pensados para variação temporal.
- **Proposta**: `referencia?: { rotulo: string; valor: string; estado?: 'adiantado' | 'no-ritmo' | 'atras' }`.

## 12. Números tabulares com fonte mono ou serifada

- **Tipo**: doc / melhoria · **Prioridade**: P3 · **Reuso**: médio.
- **Caso de uso**: a direção A usa números serifados (Source Serif 4) em destaque; a C usa JetBrains Mono em
  tabelas e matrizes.
- **O que há hoje**: `tipografia.numeros` existe no perfil e as fontes estão em `@geg-labs/fonts`. Falta:
  - deixar claro se `numeros` afeta só `Kpi`/gráficos ou também `Tabela`/`Item`;
  - um utilitário de classe para "número tabular" em texto livre.
- **Proposta**:
  - documentar o alcance de `numeros`;
  - expor a classe `.geg-num` (ou o hook `useNumeros()`) para conteúdo de produto.

## Exploração 2 — híbridos B × C

**Pedido do usuário**: combinar a estética do **B (Ritmo)** com a arquitetura de informação do **C (Mesa)**.
Resultou em três propostas com as mesmas 4 telas (Hoje e Hábitos no celular; Hoje e Mesa do mês no desktop),
na página "Híbridos B×C" do canvas:

- **H1** · Ritmo organizado;
- **H2** · Mesa acolhedora;
- **H3** · Planilha calorosa.

Elas confirmaram várias propostas acima e trouxeram estas:

## 13. Cabeçalho expressivo com altura por tela

- **Tipo**: melhoria · **Prioridade**: P1 · **Reuso**: alto.
- **Caso de uso**: a identidade do B depende do cabeçalho expressivo, mas cada tela pede uma altura:
  - **alto** no Hoje do celular (H1);
  - **compacto**, ≈100 px com a onda do dia (H2);
  - **faixa** de 52 px com onda fina (H3, e o desktop das três).
- **O que há hoje**: `cabecalho.estilo` (`expressivo`/`tonal`/`neutro`) e `cabecalho.desktop`
  (`alto`/`faixa`/`resumo`) valem para o **perfil inteiro**. `Cabecalho` não tem prop para mudar estilo ou
  altura numa tela específica.
- **Proposta**:
  - `Cabecalho` aceita `estilo?` e `altura?: 'alto' | 'compacto' | 'faixa'`, sobrepondo o perfil;
  - a onda (`ProgressoOnda` com `sobre="cabecalho"`, proposta 3) encaixa como `children` em qualquer altura.

## 14. Densidade por tela

- **Tipo**: melhoria / doc · **Prioridade**: P2 · **Reuso**: alto.
- **Caso de uso**: o usuário pediu que **telas diferentes tenham densidades diferentes**. Por exemplo:
  - Hoje confortável;
  - Hábitos e Mesa do mês compactas;
  - identidade igual em todas.
- **O que há hoje**:
  - `forma.densidade` e `tabelas.densidade` vêm do perfil;
  - o `GegProvider` pode ser aninhado (ele aplica as variáveis num `div.geg-app`), mas isso não está
    documentado como forma de variar a densidade numa região;
  - não se sabe se o provider aninhado herda o resto do perfil.
- **Proposta**:
  - prop `densidade?` em `Conteudo`/`Grupo` (aplica só as variáveis de espaço);
  - ou documentar oficialmente o provider aninhado com um perfil parcial.

## 15. Lista agrupada com cabeçalho de grupo e métricas

- **Tipo**: novo · **Prioridade**: P1 · **Reuso**: alto.
- **Caso de uso**: nas três propostas, o Hoje é uma lista agrupada por objetivo.
  - O cabeçalho do grupo traz o nome, um mini progresso (onda com marcador de esperado) e um valor
    (“38% de 42%”, “faltam 17 pág/dia”).
  - As linhas trazem uma caixa de conclusão, o título, metadados e um valor à direita.
  - O mesmo padrão aparece como linha de grupo (`colspan`) nas tabelas de H2/H3.
- **O que há hoje**:
  - `Grupo` e `TituloSecao` separam seções com espaçamento, mas não há cabeçalho de grupo com conteúdo à
    direita nem fundo tonal;
  - `Item` serve para a linha (`inicio`/`fim`).
- **Proposta**: `ListaAgrupada` / `CabecalhoGrupo` com `titulo`, `fim?: ReactNode`, `tom?: 'tonal' | 'plano'`
  e `recolhivel?`. É a contraparte mobile da proposta 6.

## 16. Navegação com contadores e selos

- **Tipo**: melhoria · **Prioridade**: P2 · **Reuso**: alto.
- **Caso de uso**:
  - na `Lateral` (H2/H3): “Hoje 7”, “Hábitos 6”, “Fechamentos [nov]”, para avisar de um fechamento
    pendente;
  - na `NavegacaoInferior`: um ponto em Revisão.
- **O que há hoje**: `DestinoNav` tem só `valor`, `rotulo`, `icone` e `href`.
- **Proposta**: `contador?: number` e `selo?: { texto: string; tom: 'aviso' | 'info' }` em `DestinoNav`.

## 17. Captura rápida fixa (alternativa ao botão flutuante)

- **Tipo**: variante · **Prioridade**: P2 · **Reuso**: médio.
- **Caso de uso**: em H3, a captura é um campo sempre visível acima da navegação (celular) ou no cabeçalho
  (desktop), em vez do botão “+”.
- **Proposta**: complementa a proposta 5.
  - `Campo` com `variante: 'captura'` (ícone +, enviar com enter, posição fixa acima da `NavegacaoInferior`);
  - `BotaoFlutuante` e `Folha` ficam para o modo “+”.

## 18. Onda em espaço pequeno (célula de tabela, cabeçalho de grupo)

- **Tipo**: melhoria · **Prioridade**: P2 · **Reuso**: alto.
- **Caso de uso**: a onda aparece com 56–120 px de largura e 10 px de altura dentro de células e de
  cabeçalhos de grupo, sempre com o marcador de esperado.
- **Proposta**: reforça as propostas 2 e 3. Adicionar `largura` fixa, `marcador` e um modo `mini`, sem rótulo
  visível e com `aria-label` vindo do valor.

## 19. Números tabulares na fonte do texto

- **Tipo**: doc · **Prioridade**: P3.
- **Caso de uso**: a direção escolhida mantém Plus Jakarta Sans também nos números, para não perder o calor.
  Basta `font-variant-numeric: tabular-nums` nas colunas e nas métricas.
- **Proposta**: complementa a proposta 12. Oferecer `tipografia.numeros: 'texto-tabular'` (ou documentar que a
  classe `.geg-num` aplica `tabular-nums` na fonte do texto).

## Protótipo com componentes reais (Hoje no celular)

A tela Hoje foi montada em React com `@geg-labs/react` de verdade (`GegProvider`, `Cabecalho`, `Grupo`,
`Item`, `Caixa`, `Etiqueta`, `Anel`, `ProgressoOnda`, `NavegacaoInferior`, `Segmentado`), em vez de HTML
desenhado com os tokens. O que precisou de componente ou CSS local confirma as propostas 1, 3, 4, 5 e 15.
Surgiram duas propostas novas:

## 20. Título do `Item` em duas linhas

- **Tipo**: melhoria · **Prioridade**: P2 · **Reuso**: alto.
- **Caso de uso**: nomes de tarefa ("Enviar proposta do cliente Rocha") são cortados com reticências numa
  linha de 390 px que ainda tem caixa e etiqueta de prazo. Numa lista de tarefas, o título é a informação
  principal.
- **O que há hoje**: `.geg-item-texto b` tem `white-space: nowrap` + `text-overflow: ellipsis`, sem opção.
- **Proposta**: `linhasTitulo?: 1 | 2` em `Item` (2 = `-webkit-line-clamp: 2`).

## 21. Linha do tempo do dia

- **Tipo**: novo · **Prioridade**: P3 · **Reuso**: médio (agenda, rotina, entregas).
- **Caso de uso**: a variante C da lista de tarefas põe o que tem hora numa linha vertical com o horário à
  esquerda, um marcador "agora" e pontos preenchidos para o que já foi feito. O resto vem em grupos abaixo.
- **Proposta**: `LinhaDoTempo { itens: { hora; conteudo; feito? }[]; agora?: string }`, onde `conteudo` pode
  ser um `Item`. Usa `primaria` no marcador "agora" e `icone-inicio` nos pontos feitos.

## Protótipo 2 (Hoje, Semana, Tarefas e Áreas)

Mesmo artifact, nova versão: <https://claude.ai/artifact/9nW5o63XCwciNy4dq5Cjrd>.

- **Componentes do DS usados**: `Cabecalho`, `Grupo`, `Item`, `Caixa`, `Chip`, `Campo`, `Selecao`, `Menu`,
  `Segmentado`, `Abas`, `Lateral`, `NavegacaoInferior`, `ProgressoOnda`, `Anel`, `Etiqueta`, `Vazio`,
  `IconeApp` e as classes da `Tabela`.
- **Ficaram locais**: folha inferior, cabeçalho de grupo com ícone, tabela agrupada e faixa da semana.
- **Ajuste de CSS**: `.geg-item-texto span` estiliza todo `span` dentro do título do `Item` como linha de meta.
  Um marcador inline no título (prioridade `!!`) precisou de override. Vale restringir o seletor a
  `.geg-item-texto > span`.

## 22. Cores de entidade (áreas, categorias, etiquetas)

- **Tipo**: novo · **Prioridade**: P1 · **Reuso**: alto (qualquer app com categorias, projetos, etiquetas).
- **Caso de uso**: cada área do tracker tem uma cor da paleta do Notion ou livre. A cor aparece no ícone em
  círculo, na tag, no fio do cartão da Semana e nas barras por área, sem competir com a marca nem com os
  estados.
- **O que há hoje**:
  - paletas categóricas só para gráficos;
  - nada que gere tons de UI com contraste garantido a partir de uma cor arbitrária.
- **Proposta**: `tonsDeEntidade(cor, modo, superficie) → { suave, forte, texto }`, com variáveis
  `--geg-entidade-*` aplicáveis por elemento. O protótipo (`areas.ts`) usa:
  - só o matiz OKLCH, croma ≤ 0,13;
  - `forte` ≥ 3:1 e `texto` ≥ 4,5:1 sobre a superfície e sobre o suave, ajustando a luminosidade.

  Opcional: a paleta "Notion" como paleta categórica nomeada. Documentar a regra de convivência dos três
  sistemas (marca, entidade, estado).

## 23. Cabeçalho de grupo com ícone e nível de ênfase

- **Tipo**: melhoria · **Prioridade**: P1 · **Reuso**: alto. Amplia a 15.
- **Caso de uso**: no Hoje, "Atrasadas", "Tem prazo hoje", "Planejei para hoje" e "Se sobrar tempo" precisam
  de hierarquia sem virar cartões. Cada grupo tem um ícone num círculo tingido pelo tom semântico, um título
  com peso decrescente e uma contagem à direita.
- **Proposta**: `CabecalhoGrupo { icone?, titulo, fim?, tom?: 'erro' | 'aviso' | 'primaria' | 'neutro' |
  'contorno', enfase?: 1 | 2 | 3, recolhivel? }`. Duas formas de agrupar foram testadas:
  - fio lateral de 2 px;
  - faixa de fundo de ponta a ponta.

  Ambas podem virar `Grupo.destaque?: 'fio' | 'faixa'`.

## 24. Tabela com linhas de grupo e células editáveis

- **Tipo**: melhoria · **Prioridade**: P1 · **Reuso**: alto. Reforça a 6.
- **Caso de uso**: repositório de tarefas no desktop, estilo database.
  - Grupos por área como linha de grupo (`th colspan` com o cabeçalho da proposta 23).
  - Coluna de título flexível e as demais fixas (`table-layout: fixed`), com reticências.
  - Colunas que somem quando o painel de detalhe abre, e coluna oculta opcional (data alvo).
- **O que há hoje**: `Tabela` com ordenação e seleção, sem grupos e sem largura por coluna.
- **Proposta**:
  - em `Tabela`: `grupos?: { chave; cabecalho: ReactNode; linhas }[]`, `colunas[].largura?`,
    `colunas[].oculta?`, `colunas[].corta?`;
  - um `PainelDetalhe` lateral que encolhe a tabela.

## 25. Folha inferior (bottom sheet) e painel lateral

- **Tipo**: novo · **Prioridade**: P1 · **Reuso**: alto. Reforça a 5.
- **Caso de uso**: detalhe da tarefa, replanejar as que ficaram, escolher do repositório para a semana.
  - No celular, folha que sobe com alça.
  - No desktop, painel lateral.
  - O `Dialogo` atual vai para um portal no `body`, o que impede prender a folha à moldura do protótipo e a
    um contêiner.
- **Proposta**: `Folha { aberta, titulo, aoFechar, lado?: 'baixo' | 'direita', container? }`, com foco
  preso, Esc e a mesma animação de `painel` do perfil de movimento.

## 26. Seletor de data relativa

- **Tipo**: novo · **Prioridade**: P2 · **Reuso**: alto (planejar, adiar, lembrar).
- **Caso de uso**: planejar uma tarefa com "Hoje", "Amanhã", "Esta semana (sem dia)", "Próxima semana",
  "Escolher dia…" e "Tirar do plano". Os prazos exibem "amanhã", "em 2 dias", "qui, 17", "24 dez".
- **Proposta**:
  - `MenuData { opcoes?: ('hoje' | 'amanha' | 'semana' | 'proxima-semana' | 'dia' | 'nenhum')[]; aoEscolher }`;
  - uma função do core `dataRelativa(dia, hoje, { inicioSemana })` com os rótulos em pt-BR.

## 27. Faixa de semana e início de semana configurável

- **Tipo**: novo · **Prioridade**: P2 · **Reuso**: médio. Reforça a 7.
- **Caso de uso**: a Semana do tracker começa no **domingo**.
  - Faixa de 7 dias (letra, número, pontos para planejadas, losango para prazo, hoje com contorno).
  - Tocar filtra.
  - No desktop, 7 colunas.
- **Proposta**:
  - `FaixaSemana { dias: { data; marcas?: number; destaque?: boolean }[]; valor?; aoMudar? }`;
  - `inicioSemana: 0 | 1` no perfil, usado também por `CalendarioMes` e `CalendarioLongo`.

## 28. Menu de escolha com indicador próprio por opção

- **Tipo**: variante de `Menu` · **Prioridade**: P1 · **Reuso**: alto (status, prioridade, qualquer enum
  com glifo).
- **Caso de uso**: o status Compacto e a prioridade abrem um menu em que cada opção mostra o próprio
  indicador (o círculo do status, o número colorido) e marca a atual. O `Menu` só aceita `icone` do conjunto
  e não tem estado selecionado; o tracker reusa as classes `.geg-menu`/`.geg-menu-item` num componente local.
- **Proposta**: `ItemMenu.inicio?: ReactNode` e `MenuEscolha<T> { valor; opcoes: { v; rotulo; inicio? }[];
  aoMudar }` com `role=menuitemradio` e `aria-checked`.

## 29. Indicador de nível numérico com escala de cor

- **Tipo**: novo, genérico · **Prioridade**: P2 · **Reuso**: médio (prioridade, severidade, esforço).
- **Caso de uso**: prioridade 0–4 com uma cor por nível, separada da marca e das cores de categoria, com
  contraste garantido por tema (número ≥ 4,5:1, marca ≥ 3:1).
- **Proposta**: `tonsDeNivel(matiz, croma, modo, superficie)` no core (o mesmo algoritmo de `tonsDaArea`) e
  `Nivel { valor; escala; estilo: 'quadrado' | 'numero' | 'marca' }` no react. O estilo é decidido na tela
  Tarefas do tracker.

## 30. Variante preenchida dos ícones

- **Tipo**: variante de componente existente (`Icone`) · **Prioridade**: P2 · **Reuso**: alto (áreas, avatares,
  estados selecionados).
- **Caso de uso**: o usuário quer escolher ícones de área preenchidos em vez de só contorno, como no Notion.
- **Situação**: o conjunto do DS só tem traço. O tracker desenhou localmente versões cheias de 7 ícones
  (heart, folder, leaf, book, globe, img, gear), com os detalhes recortados na cor do fundo.
- **Proposta**: `Icone { variante?: 'contorno' | 'cheio' }`, com um caminho cheio por ícone no core e a cor de
  recorte configurável (`--geg-icone-recorte`, padrão `--geg-superficie`) para quando o ícone fica sobre um
  círculo tingido.

## 31. Ligaduras da fonte do texto

- **Tipo**: ajuste global (tipografia) · **Prioridade**: P1 · **Reuso**: todo o texto.
- **Problema**: a Plus Jakarta Sans aplica a ligadura "fi"/"fl", que cola o pingo do i no f ("Definir",
  "fixos") e fica estranha em títulos de tarefa.
- **Proposta**: `font-variant-ligatures: no-common-ligatures` no `.geg-app`. O tracker aplica isso só nas suas
  páginas enquanto o DS não decide.

## 32. Dica com conteúdo rico

- **Tipo**: variante de componente existente (`Dica`) · **Prioridade**: P2 · **Reuso**: alto (ícones de
  categoria, avatares, indicadores com contexto).
- **Caso de uso**: no ícone da área, a dica mostra o nome na cor da área e, se a tarefa for de um objetivo, um
  bloco "Objetivo do mês" com o título.
- **Situação**: a `Dica` só aceita texto e usa fundo escuro. O tracker fez localmente uma dica clara no estilo do
  `.geg-menu` (superfície, borda, sombra de menu), com `role=tooltip`, `aria-describedby`, hover/foco e Esc.
- **Proposta**: `Dica { conteudo?: ReactNode; variante?: 'escura' | 'cartao' }`, mantendo o mesmo
  posicionamento e acessibilidade.

## 33. Hover de linha tingido por categoria

- **Tipo**: variante de componente existente (linha de `Tabela`/lista) · **Prioridade**: P3 · **Reuso**: médio.
- **Caso de uso**: o fundo de hover de cada linha usa o tom suave da área dela, bem leve.
- **Proposta**: variável `--geg-linha-hover` na linha, com padrão neutro, que o produto pode sobrescrever por
  linha.

## 34. Animação de menus e painéis que nasce do gatilho

- **Tipo**: ajuste global (movimento) · **Prioridade**: P1 · **Reuso**: todo menu, popover e folha.
- **Problema**: a animação `geg-entra` (sobe com fade) em todos os menus ficou pesada no seletor de
  visualização e nos menus de linha.
- **Proposta**: entrada por escala .94 → 1 a partir do canto do gatilho (`transform-origin` conforme o
  alinhamento), 140 ms; alternativa só opacidade, 110 ms; tokens `--geg-mov-menu` e `--geg-mov-folha`;
  `prefers-reduced-motion` zera tudo. O tracker sobrescreve localmente enquanto o usuário escolhe.

## 35. Folha inferior e busca expansível sobreposta

- **Tipo**: componentes novos (`Folha`, `BuscaExpansivel`) · **Prioridade**: P2 · **Reuso**: alto no celular.
- **Caso de uso**: filtro, ordem e seletor de visualização no celular; busca na barra de ferramentas.
- **Proposta**: `Folha` (sobe de baixo, alça, título, "Pronto", véu, foco preso, Esc); `BuscaExpansivel` que
  abre por cima da barra a partir do ícone, sem deslocar os vizinhos, com "Cancelar" no celular. O tracker fez
  as duas localmente.

## 36. Foco sem rolagem e painel de detalhe

- **Tipo**: correção (`Menu`, `Dica` e afins) + componente novo (`PainelDetalhe`) · **Prioridade**: P1 (foco), P2
  (painel) · **Reuso**: todo menu; detalhe de item em listas e tabelas.
- **Problema**: o `Menu` do DS foca o primeiro item com `focus()` sem `preventScroll`. Dentro de um contêiner que
  rola, ou de uma folha que ainda está entrando, isso faz a tela pular (o tracker viu o pulo nas folhas e corrigiu
  nos componentes locais).
- **Proposta**: usar `focus({ preventScroll: true })` ao abrir e ao devolver o foco. E um `PainelDetalhe` com as
  formas lateral (encolhe o conteúdo), sobreposta (véu leve), janela central e, no celular, folha alta ou tela
  cheia, com foco, Esc e devolução do foco à linha. O tracker faz isso localmente no componente 8a.

## 37. Dica com largura máxima e valor travado

- **Tipo**: ajuste (`Dica`) + padrão novo (valor não editável) · **Prioridade**: P2 · **Reuso**: qualquer campo
  calculado, herdado ou bloqueado.
- **Problema**: a `Dica` é de uma linha só (`white-space: nowrap`) e sempre centrada no gatilho. Uma explicação como
  "Vem das subtarefas: 2 de 5 concluídas…" sai da tela ou do painel. O tracker sobrescreve localmente no detalhe
  (largura máxima de 230 px, alinhada ao ícone).
- **Proposta**: `Dica` com `largura` máxima e `alinhar` (`centro`/`inicio`/`fim`), quebrando linha. E um padrão
  para valor que não se edita ali: o valor sem fundo de botão e um cadeado (ícone `lock` do DS) que mostra o motivo
  na dica ao passar o mouse ou focar; variantes testadas: ícone `branch` ou só a dica, sem ícone. **Escolhido pelo usuário: cadeado.** Para valor herdado, um ícone `branch` pequeno ao lado do valor.

## 38. Posicionamento com colisão e item de menu com recuo

- **Tipo**: ajuste (`Menu`, `Dica`) + utilitário · **Prioridade**: P1 · **Reuso**: todo popover, menu e dica.
- **Problema**: `Menu` e `Dica` abrem sempre no mesmo lado (abaixo à direita, acima ao centro). Perto de uma borda ou
  dentro de um contêiner que rola (painel de detalhe, moldura do celular), ficam cortados. E o `.geg-menu-item` tem
  hover quadrado encostado na borda arredondada do menu (`padding: 6px 0`), que vaza nos cantos.
- **Proposta**: posicionamento com colisão nos componentes flutuantes: medir a área visível (interseção dos
  ancestrais com overflow), **virar** para o lado com mais espaço, **limitar a altura** (o conteúdo rola) e
  **deslizar** na horizontal para dentro. Reavaliar quando o conteúdo muda de tamanho. O tracker faz isso localmente
  em `prototipos/tarefas/src/encaixe.ts`. No `Menu`: recuo interno (`padding: 6px`) e item com raio concêntrico
  (raio do menu − recuo), como as linhas de opção dos painéis.

## 39. Botão flutuante e chip de propriedade

- **Tipo**: componente novo (`BotaoFlutuante`) e extensão (`Chip`) · **Prioridade**: P2 · **Reuso**: criar em qualquer lista
  no celular; propriedades compactas em formulários rápidos.
- **Problema**: o DS não tem botão flutuante (ação principal no canto, perto do polegar) nem chip de valor
  (ícone + texto, vazio tracejado, "preenchido automaticamente" em tom da marca). A criação rápida do tracker
  desenha os dois localmente (`.cr-fab`, `.cr-chip` em `prototipos/tarefas/src`).
- **Proposta**: `BotaoFlutuante` com tamanhos `normal` (54 px, quadrado arredondado, cor da marca) e `discreto`
  (40 px, redondo, superfície), posição que respeita barras inferiores. `Chip` com estados vazio (contorno
  tracejado), definido e pedido (contorno tracejado na cor da marca), abrindo um `Menu`/painel. *Rodada 2*: o
  usuário escolheu o botão flutuante **discreto** (o grande saiu) e dispensou o estado "sugerido" (o valor herdado
  aparece como definido). *Correção (8d)*: o DS já exporta `Chip` e `Interruptor` (`selecao.tsx`); o pedido
  é estender o `Chip` com ícone de valor e estado vazio, e o tracker deve trocar `.cr-varias` pelo `Interruptor`
  ao montar a tela.

## 40. Menu de contexto, segurar para abrir e aviso preso ao contêiner

- **Tipo**: componentes novos ou extensões (`MenuContexto`, submenu no `Menu`, `useSegurar`) · **Prioridade**: P2 ·
  **Reuso**: ações em qualquer linha de lista ou tabela, sem botões visíveis.
- **Problema**: o `Menu` do DS só abre preso a um gatilho (canto do ⋮). Não abre **no ponteiro** (botão direito ou
  tecla de menu), não tem **submenu** (que vira para o outro lado quando não cabe) nem **itens em grade** (atalhos
  com ícone em cima e texto embaixo). Também não há o gesto de **segurar** no celular (com o toque seguinte
  ignorado) nem o destaque da linha segurada sobre um véu. A `Notificacao` do DS é fixa na janela; dentro de um
  painel ou de uma moldura o aviso com "Desfazer" precisa ficar preso ao contêiner. A ação de planejar e as ações
  na linha do tracker desenham tudo localmente (`menu-linha.tsx`, `.cm-*`, `.aviso-acao`).
- **Proposta**: `MenuContexto` posicionado num ponto (com o encaixe da proposta 38), seções com título; `useSegurar` com tempo e
  tolerância de movimento; `Notificacao` com opção de contêiner (absoluta, não fixa). *8e*: o planejar saiu do menu
  do tracker, que deixou de usar submenu; o submenu no `Menu` fica como pedido de menor prioridade.

## 41. Seleção em lote: barra de ações e linha marcada

- **Tipo**: componente novo (`BarraSelecao`) e extensão (`Caixa` com cor) · **Prioridade**: P2 · **Reuso**: qualquer
  lista ou tabela com edição em lote.
- **Problema**: o DS não tem barra flutuante de ações em lote (contagem, "Todas", sair, ações com ícone e painel
  acima) nem estado "selecionada" para linha. A `Caixa` não aceita a cor do item. O tracker desenha tudo
  localmente (`lote.tsx`, `.lt-*`, `.ln-caixa`, `.ln[data-sel]`).
- **Proposta**: `BarraSelecao` centralizada embaixo no computador (ações com texto, painel acima) e de largura
  inteira no celular (ícone + rótulo curto, folha); `Caixa` com `--cor` opcional; token de fundo de linha
  selecionada derivado do tom do item.

## 42. Preferência com prévia (cartões de opção)

- **Tipo**: componente novo (`OpcaoVisual`, ou `Escolha` com prévia) · **Prioridade**: P2 · **Reuso**: qualquer tela de
  configurações em que a diferença entre as opções é visual.
- **Problema**: o `Segmentado` só mostra texto, e o usuário pediu para *ver* a diferença de cada preferência. O tracker
  desenha localmente uma linha de configuração (nome e explicação à esquerda, cartões à direita) com cartões de opção
  em `radiogroup`: prévia, rádio, rótulo e a marca "Padrão" (`configuracoes.tsx`, `.cfg-*`, esquemas `.esq-*`).
- **Proposta**: `LinhaConfig` (rótulo, descrição, conteúdo; empilha no celular) e `OpcoesVisuais` (radiogroup com
  setas, cartões com área de prévia, estado escolhido com contorno da marca, marca "Padrão" opcional). Esquemas de
  posição (painel ao lado, janela central, folha, barra em cima ou embaixo) poderiam virar ilustrações do DS.
  *Rodada 2*: cada linha começa fechada (nome e valor atual, chevron) e abre os cartões; grupos só com título
  (`LinhaConfig` recolhível). Também: o ícone `gear` do DS é quase igual ao `sun` (raios, sem dentes) e não é
  reconhecido como configurações; o tracker desenha uma engrenagem com dentes local. E falta um padrão de **barra
  de rolagem** (fina, `scrollbar-color` no tom neutro, mais visível ao passar o mouse) no DS.

## O que o DS já resolveu bem (validação)

- `tabelas.divisorias: 'zebra'` e `tabelas.cabecalho: 'destacado'` cobrem a planilha do H3 sem
  componente local.
- `cabecalho.desktop: 'faixa'` é exatamente a faixa usada nos desktops.
- `GraficoMeta` com `esperado` cobre o principal número do tracker.
- `Anel` (inclusive `ondulado`) serve como base visual do check-in.
- `Segmentado` serve para Hoje / Semana / Atrasadas.
- A paleta gerada a partir de `#D98242`, com o override do tom escuro, passou em contraste em todos os papéis
  usados.

---

## Observações gerais (sem proposta fechada)

- **Contraste da marca `#D98242` no tema claro**: o tema gerado escurece a primária para `#984E08`. Para usar
  o tom escuro oficial do app (`#A36031`), o tracker sobrescreve:
  - claro: `primaria`, `primaria-texto`, `icone-inicio` e `icone-fim`;
  - escuro: `icone-inicio` e `icone-fim`.

  Isso passou em `verificarContraste`. O gradiente de cabeçalho `#D98242 → #A36031` **com texto branco
  falha** (2,9:1). Seria útil o DS aceitar um "tom escuro da marca" como entrada do perfil
  (`marca.escura`), em vez de sobrescrever papéis um a um.
- **Hachura para "pulado"**: aparece em três lugares (matriz, calendário, legenda). Vale um token/padrão
  oficial (`--geg-padrao-pulado`) em vez de cada app inventar o seu.

## 43. Barra de ações que encolhe para ícones

- **Contexto**: no app web real, com o painel de detalhe aberto, a coluna da lista fica com ~600 px e a barra
  (busca, Filtrar, Ordenar, Selecionar, engrenagem) transbordava sobre o painel.
- **Solução local**: container query na coluna da lista; abaixo de 760 px os `Botao` da barra ficam só com o
  ícone (`font-size: 0` no rótulo; o nome segue acessível e o contador continua visível).
- **Proposta**: um modo `compacto` (ou `soIcone`) no `Botao`, com a dica do rótulo automática, e uma `BarraAcoes`
  que decide sozinha quando encolher pelo espaço do contêiner.

## 44. Janela de configuração, calendário próprio e ícone de repetir

- **Contexto**: o editor Repetir (TAREFAS §8 item 10) precisou de uma janela grande dentro do aparelho da
  demonstração; o `Dialogo` do DS vai para o primeiro `.geg-app` da página. As datas usavam o seletor nativo,
  diferente em cada sistema. O conjunto de ícones não tem "repetir" e `refresh` já é Hábitos.
- **Soluções locais**: `Janela` (caixa central no computador, folha de altura cheia no celular, rodapé fixo);
  `Estepe` (− número +, sem a setinha nativa); `GradeCalendario` e `CampoData` (gatilho com a data longa que abre
  o calendário no lugar); lista de ajustes recolhível (rótulo, valor atual, chevron); seletor em roda de duas
  colunas; ícone `repetir` desenhado no app com o traço do DS (`icones.tsx`).
- **Proposta**: `Dialogo` com destino configurável (contêiner) e variante folha; `CampoNumero` com estepe;
  `Calendario` e `CampoData` no DS; `ListaAjustes` recolhível; ícone `repeat` no conjunto.

## 45. Cobrinha em movimento (painel, entrada e botão)

- **Contexto**: o login (rodadas 2–3) pediu mais identidade: painel da marca com a cobrinha se movendo devagar,
  uma animação de entrar com cobrinhas e uma textura de cobrinha dentro do botão no hover. A `Cobrinha` do DS é
  estática e, num botão (baixo e largo), o recorte "atravessa" mostra só um pedaço de arco.
- **Soluções locais** (`apps/web/src/marca/cobras.tsx`, `login.css`): `Cobras` com os traços de
  `tracosCobrinha` e dois movimentos, `deriva` (cada traço desliza num ritmo de 19 a 31 s) e `desenho` (riscados
  por `stroke-dashoffset`, com `pathLength=1`); no botão, o desenho inteiro na largura dele (só a faixa do meio
  aparece), com pouco contraste. Sem movimento quando o sistema pede menos movimento.
- **Entrada escolhida** (rodada 3, A2 "cobre"): os traços são riscados e engrossam (`stroke-width` até 240)
  até cobrir a tela com a cor da marca; depois o fundo assenta e o app surge. No clique do botão, as cobrinhas de
  dentro dão uma mexidinha.
- **Proposta**: `Cobrinha` com `movimento?: 'deriva' | 'desenho'` ; perfil de movimento decide a velocidade.

## 46. Destaque e transição do destino ativo na navegação

- **Contexto**: o usuário não gostou da pílula `--geg-primaria-suave` atrás do item ativo da `Lateral` e da
  `NavegacaoInferior` e pediu transição suave ao trocar de destino, com opções que usem a cobrinha (análise de
  2026-12-21).
- **Solução local** (`apps/web/src/tela/app-shell.tsx`, `nav.css`): a pílula é anulada por CSS e um indicador
  próprio é medido sobre o item ativo (`[aria-current=page]`), o que permite animar de um item ao outro.
  Destaques: barra fina, fundo neutro, cobrinha ondulada sob o nome, ponto. Transições: deslizar, esmaecer,
  cobrinha que rasteja pelo trilho da lateral, riscar. A engrenagem das Configurações gerais fica fora do DS, num
  invólucro em volta da `Lateral` (que não aceita itens no pé).
- **Escolha do usuário (rodada 2)**: destaque **só pela cor** (texto e ícone na cor principal, sem fundo nem
  marca), trocando de cor com suavidade; a cobrinha que rasteja até o item novo virou **preferência** ("Ao trocar
  de tela"). O fundo neutro leve virou preferência de acessibilidade (não depender só da cor).
- **Proposta**: `Lateral`/`NavegacaoInferior` com `destaque?: 'pilula' | 'cor' | 'neutro'` e
  `transicao?: 'nenhuma' | 'suave' | 'cobrinha'` (o rastro medido dentro do componente) e um
  `rodape?: ReactNode` na `Lateral`.
- **Observação sobre a cor principal**: trocar `marca.primaria` também tinge os neutros (superfície, contornos) com
  o matiz da cor. Fica bonito, mas vale documentar no DS que a cor da marca muda o fundo.

## 47. Cartão de propriedade neutro e mais ícones de uso geral
O fundo suave na cor da marca, repetido em vários cartões lado a lado, pesa: o detalhe da tarefa passou a usar um
cinza neutro, e a marca ficou para o que está selecionado. **Proposta**: um tom de superfície neutro para cartões
agrupados, separado do `primaria-suave`. Para as áreas faltavam ícones do dia a dia (viagem, esporte, música, pets,
comida, planta…): 28 foram desenhados no traço do DS em `apps/web/src/tela/icones.tsx` e podem subir para ele.

## Histórico

| Data | Mudança |
|---|---|
| 2026-12-13 | Primeira versão, a partir da exploração de 3 direções de interface. |
| 2026-12-13 | Exploração 2 (híbridos B×C): propostas 13–19 e lista do que o DS já resolve. |
| 2026-12-13 | Protótipo da tela Hoje com componentes reais: propostas 20–21; confirma 1, 3, 4, 5 e 15. |
| 2026-12-13 | Protótipo 2 (Hoje, Semana, Tarefas, Áreas): propostas 22–27; confirma 5, 6, 7 e 15. |
| 2026-12-14 | Tela Tarefas, componente a componente: propostas 28–29. |
| 2026-12-14 | Tela Tarefas, linha de tarefa: propostas 30 (ícone preenchido) e 31 (ligaduras). |
| 2026-12-14 | Tabela de tarefas aprovada: propostas 32 (dica rica) e 33 (hover tingido). |
| 2026-12-14 | Controles da tela Tarefas: propostas 34 (animação de menus) e 35 (folha e busca expansível). |
| 2026-12-15 | Detalhe da tarefa (8a): proposta 36 (foco sem rolagem e painel de detalhe). |
| 2026-12-15 | Detalhe da tarefa (8a, rodada 2): proposta 37 (dica com largura máxima e valor travado). |
| 2026-12-15 | Detalhe da tarefa (8a, rodada 3): proposta 38 (posicionamento com colisão e item de menu com recuo). |
| 2026-12-15 | Detalhe da tarefa (8a) aprovado: proposta 37 com cadeado (travado) e ramo pequeno (herdado). |
| 2026-12-15 | Criação rápida (8b, rodada 1): proposta 39 (botão flutuante e chip de propriedade). |
| 2026-12-15 | Criação rápida (8b, rodada 2): proposta 39 ganha o interruptor; FAB discreto escolhido. |
| 2026-12-15 | Ações na linha (8c, rodada 1): proposta 40 (menu de contexto, segurar e aviso no contêiner). |
| 2026-12-15 | Ações na linha (8c, rodada 2): proposta 40 sem a seção em grade (submenu escolhido). |
| 2026-12-15 | Seleção em lote (8d, rodada 1): proposta 41; proposta 39 corrigida (`Chip` e `Interruptor` já existem). |
| 2026-12-16 | Tela montada (8e, rodada 1): proposta 42 (preferência com prévia); proposta 40 sem o submenu (planejar saiu do menu). |
| 2026-12-16 | Tela montada (8e, rodada 2): proposta 42 com linha recolhível, ícone `gear` parecido com `sun` e barra de rolagem. |
| 2026-12-16 | App web, primeira entrega: proposta 43 (barra de ações que encolhe para ícones). |
| 2026-12-17 | Recorrência (editor Repetir, rodada 4): proposta 44 (janela, calendário próprio, lista de ajustes, ícone de repetir). |
| 2026-12-17 | Login (rodadas 2–3): proposta 45 (cobrinha em movimento, desenho na entrada, cobrinha no botão). |
| 2026-12-17 | Login decidido: entrada A2 (cobrinhas engrossam até cobrir a tela) registrada na proposta 45. |
| 2026-12-21 | Navegação: proposta 46 (destaque e transição do destino ativo; rodapé na Lateral; cor da marca tinge os neutros). |
| 2026-12-22 | Tarefas (rodada 3 da análise): proposta 47 (cartão neutro e ícones de uso geral). |
| 2026-12-28 | Ícones de uso geral (proposta 47): mais 45 desenhos em `DE_AREA`, com busca por assunto e nome ao apontar. |
| 2026-12-25 | Navegação: faltam o ícone de alvo (Objetivos) no conjunto e um `DestinoNav.icone` que aceite ícone próprio; hoje o app usa máscara no CSS. |
| 2026-12-27 | Toque: o DS deixa o realce padrão do Android (caixa azul) e o `:hover` preso no toque. Vale `-webkit-tap-highlight-color: transparent`, `:hover` só com mouse e uma resposta ao toque próprios do DS (hoje em `tela/toque.*`). |
