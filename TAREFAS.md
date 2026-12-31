# TAREFAS — especificação da tela Tarefas

> **Status: tela validada (componentes 1–8e aprovados, 2026-12-16).** Cada componente foi refinado com o
> usuário até ser aprovado e depois montado na tela final, dentro da navegação do app. Página de trabalho:
> <https://claude.ai/artifact/9axmRP6tkQMPhmajGRRF72>. Com a tela validada, as mudanças de modelo (§9) e a API
> estão implementadas, e a tela está no app web (`apps/web`, primeira entrega: dados reais, preferências salvas
> na conta, objetivos ocultos até a etapa 5).
>
> **A tabela de tarefas (componentes 1–6) está aprovada "exatamente assim" para o app.** O código-fonte da
> referência fica em [`prototipos/tarefas/`](prototipos/tarefas/README.md): ao implementar, reproduza a aparência
> e o comportamento de lá (padrões, preferências, dica, hover, alinhamento), com os dados reais.

## 1. Propósito

A tela Tarefas é a **central de consulta, gerenciamento e execução de pendências**. Ela substitui a database
de tarefas do Notion.

O uso típico: com tempo livre (no ônibus, por exemplo), percorrer a lista, comparar prioridades, ver a área e
o objetivo de cada item e **escolher algo para avançar**. Executar uma tarefa não exige planejá-la antes. A
tela serve à organização estruturada e também à execução espontânea.

**Não é**:

| Tela | Responsabilidade |
|---|---|
| Início | hábitos e trackers, lembretes, pendências importantes |
| Semana | revisão de prioridades e planejamento semanal |
| Mês | progresso e ritmo dos objetivos mensais |
| Ano | direção estratégica e objetivos anuais |
| Hábitos | gerenciamento e histórico de hábitos |
| Revisão | avaliação e fechamento de ciclos |

## 2. Direção visual

A organização e a densidade vêm do Notion; a identidade vem do geg-design.

**O que buscar**:

- linhas compactas;
- propriedades em colunas previsíveis;
- ícone colorido como identificação da área;
- hierarquia expansível;
- prioridades comparáveis de relance;
- edição direta;
- pouca repetição.

**O que evitar**:

- cartões e cara de dashboard;
- texto auxiliar em cada linha;
- menu ⋮ sempre visível;
- espaçamento exagerado e excesso de badges;
- cores competindo.

A tela pode ser mais densa que o Início, com a mesma identidade.

### Referência atual (Notion)

O print da database atual mostra:

- **Abas**: "Principais · Todas · Rápidas · Prazo · Concluídas · Mais 1" e um ícone de ajustes.
- **Linhas de ~32 px**: triângulo só quando há filhos, ícone colorido da área sem fundo, nome.
- **Colunas fixas à direita**: progresso (ícone + barra fina), prioridade num quadrado colorido com o número
  (0 roxo, 1 vermelho, 2 laranja, 3 ocre) e pílula de status.
- **Destaque de "Fazendo"**: fundo âmbar na linha inteira.
- **Objetivos e tarefas** misturados no mesmo nível, ordenados por prioridade.

Pontos a melhorar observados:

- a barra de progresso vazia aparece mesmo sem avanço;
- o fundo âmbar compete com prioridade e área;
- o objetivo é pouco distinto de uma tarefa com subtarefas.

## 3. Modelo usado pela tela

Áreas da vida, objetivos anuais, objetivos mensais, tarefas e subtarefas (níveis ilimitados), conforme o DOMAIN.

- **Objetivo mensal**: o que escolhi focar no mês para avançar nos objetivos anuais. É formado por um conjunto
  de tarefas. **Não aparece como linha na tela Tarefas** (decisão do usuário): objetivos ficam na tela Mês. Na
  tabela, a tarefa que pertence a um objetivo é marcada pelo ícone da área num círculo, com o nome do objetivo
  na dica, e há filtro por objetivo.
- **Tarefas**: podem ser independentes, sem objetivo.
- **Tarefa que repete (série)**: guarda a regra (DOMAIN §3 "Recorrência") e os registros das vezes feitas ou
  puladas; não tem datas próprias, mãe nem subtarefas. Na tabela, **cada vez pendente vira uma linha** (a atual e
  as passadas que ficaram, decisão do usuário), com o título da vez e o ícone de repetir; mudar título, área ou
  prioridade numa vez muda a série; o status da vez é Não iniciada, Concluída ou Pulada. Na API (ADR 24) só os
  registros são gravados, e a sincronização manda as vezes que mudaram num lote.
- **Um objetivo mensal por tarefa** em cada período, para a hierarquia nunca duplicar uma tarefa. *(Decisão
  do usuário; muda a regra atual do GoalItem.)*
- **Prioridade** (tarefas e objetivos, independentes entre si): `0` Máxima · `1` Muito alta · `2` Alta · `3`
  Moderada · `4` Baixa, ou vazia ("–", ordenada depois do 4).
  - A prioridade do objetivo **não** sobrescreve a das tarefas dele.
- **Status** (persistido):

  | Status | Código |
  |---|---|
  | Não iniciada | `todo` |
  | Fazendo | `doing` |
  | Parada | `paused` |
  | Concluída | `done` |
  | Cancelada | `cancelled` |

  Pendente = `todo`, `doing`, `paused`. Concluir é mudar o status para Concluída, sem caixa de seleção
  separada.
- **Status da tarefa com subtarefas: derivado delas** (decisão do usuário; regra e exemplos no DOMAIN §8). Na
  linha ele aparece igual, mas não se edita direto: muda pelas subtarefas.
- **Independentes entre si**: prioridade, prazo real (`deadline`), data planejada (`planned_date`), semana
  planejada (`planned_week`) e "ideal até" (`target_date`: quando se gostaria de terminar; separado do prazo, nunca fica atrasada).
- **Rápida**: marcada manualmente (`is_quick`) ou com estimativa em minutos ou horas até um limite. A
  estimativa (opcional) é número + unidade (min, h, dias, semanas, meses), guardada como foi escrita; dias,
  semanas e meses nunca são rápidos (DOMAIN §8).
- **Tempo de pendência**: dias desde a criação, sempre derivado.

## 4. Visualizações

Todas mostram os mesmos dados, e cada item aparece uma vez.

| Visualização | Regra de inclusão |
|---|---|
| **Principais** (padrão) | pendente **e** (prioridade ∈ níveis escolhidos **ou** atrasada **ou** prazo em ≤ N dias). Inicial: níveis {0, 1}, N = 7. Configurável |
| **Todas** | todas as tarefas pendentes |
| **Prioritárias** | só por prioridade (níveis escolhidos), sem a regra de prazo. Candidata a filtro rápido em vez de visualização própria (decidir na etapa de controles) |
| **Rápidas** | `is_quick` **ou** estimativa em min/h ≤ limite (inicial 15 min) |
| **Prazos** | só com prazo, cronológica, em blocos: atrasadas · hoje · próximos 7 dias · depois |
| **Concluídas** | concluídas, pela data de conclusão; as canceladas ficam atrás de "Mostrar canceladas" |

- **Navegação**: as visualizações não precisam estar todas visíveis ao mesmo tempo; no mobile, um seletor
  compacto.
- **Por enquanto**: visualizações predefinidas, com filtros ajustáveis.
- **Futuro**: visualizações salvas e personalizadas (§10).

O cabeçalho traz o título "Tarefas", como nas outras telas (2026-12-24).

## 5. Hierarquia e lista plana

A tabela lista **só tarefas**; objetivos mensais não são linhas (ficam na tela Mês).

- **Modo hierárquico**:
  - tarefas no nível principal;
  - subtarefas expansíveis (chevron à esquerda, só quando há subtarefas), **fechadas ao abrir a tela**;
  - recuo de 22 px por nível no desktop e 16 px no celular; para de crescer no 4º nível e, do 5º em diante, a
    linha mostra a marca do nível ("↳5"), para o título não ficar sem espaço.
- **Ordenação global** (prioridade, prazo, pendência): age só no nível principal. As subtarefas vão sempre por prioridade e, na mesma
  prioridade, na ordem em que foram arrastadas (DOMAIN E36).
- **Filtro que encontra uma subtarefa**: a tarefa-mãe (e as de cima, em vários níveis) aparece **como contexto** (atenuada e marcada como tal),
  mesmo que ela própria não passe no filtro.
- **Modo lista plana**: só as tarefas sem subtarefas, de qualquer nível, numa lista, ordenáveis por prioridade, prazo ou tempo de
  pendência; a tarefa-mãe aparece como referência discreta; sem duplicação.
- **Tarefa de objetivo**: em qualquer modo, ícone da área em círculo e o objetivo na dica; filtro por objetivo
  nos controles.

## 6. Propriedades

- **Sempre identificáveis na linha**: ícone da área (em círculo se a tarefa é de um objetivo), nome, prioridade,
  status, progresso (quando há subtarefas).
- **Consultáveis** (colunas opcionais no desktop, divulgação progressiva no mobile): prazo, data planejada,
  semana planejada, tempo de pendência, duração estimada, objetivo, marca de rápida.
- **Nome da área**: aparece em filtros, detalhes e tooltips, não em cada linha.

### Preferências de exibição

O usuário escolhe, nas configurações do app, como a lista mostra:

- **Prioridade**: número no quadrado tingido (padrão) ou pílula com número e nome do nível.
- **Status**: círculo compacto, sem texto (padrão desde 2026-12-22, a pedido do usuário) ou pílula com texto à direita. No compacto,
  Parada usa um cinza mais claro no tema claro.
  Desenho do compacto (2026-12-25): a cobrinha **dá a volta** no círculo. Vazio = pendente; quase fechado, com a cabeça = em andamento;
  meia volta com o sinal de pausa = pausada; cheio com check = concluída; cheio neutro com X = cancelada.
  Em andamento e concluída usam a **cor da área** (a subtarefa sem área usa a da mãe); sem área, a cor de antes. Pausada e cancelada são
  sempre neutras.
- **Dois cliques no status** (2026-12-24): concluem sem passar pelo menu; numa tarefa concluída, reabrem. A mãe com subtarefas
  continua derivada delas.
- **Atalhos da linha** (computador, 2026-12-22): ao apontar ou focar aparecem **Começar** (ou **Parar**, se já está em
  Fazendo) e **Concluir**, só ícones sobre o fundo do hover, no lugar da coluna vizinha. Não aparecem em tarefa com
  subtarefas (o estado vem delas) nem durante a seleção; vez de série só tem Concluir. No celular, use o status.
- **Posição do status compacto**: no início da linha (padrão) ou depois da prioridade.
- **Destaque de "Fazendo"**: nenhum (padrão) ou fundo na linha.
- **Cor de "Fazendo"**: marca (padrão), âmbar ou neutro.
- **Nome da área**: só na dica ao passar o mouse (padrão) ou numa coluna "Área" no desktop.
- **Barra de progresso** (no celular, numa linha abaixo do título com 12 px de altura mínima, um pouco menos que a de texto): fina (padrão), tingida (trilho no tom suave), segmentada ou onda suave (parada, metade da
  amplitude, reta em 100%).
- **Número do progresso**: nenhum (padrão), porcentagem ou fração (`2/5`).
- **Cor do progresso**: da área (padrão) ou neutra clara.
- **Ícone da área**: contorno (padrão) ou preenchido.
- **Fundo de "Concluída"**: nenhum (padrão), neutro (bem leve, com um respiro entre linhas vizinhas) ou verde.
- **Animações**: ligadas (padrão) ou desligadas.
- **Títulos das colunas** (desktop): ocultos (padrão) ou visíveis.
- **Controles no celular** (uso com uma mão, *em avaliação*): em cima (padrão, barra fixa no topo que não muda de
  altura entre visualizações) ou embaixo, numa barra fixa perto do polegar; com a barra embaixo, os filtros ativos
  ficam logo acima dela.
- **Opções no celular** (*em avaliação*): junto do botão (padrão), como no computador: painel ancorado que abre para
  baixo com a barra em cima e para cima com ela embaixo; ou numa folha embaixo. O detalhe da tarefa não muda.

As duas opções editam pelo mesmo menu e têm o mesmo nome acessível; só muda a aparência. No status compacto,
a coluna de status sai da direita e o círculo vai para o início da linha ou fica depois da prioridade, conforme a
preferência.

### Pra mim (opcional)

Com "Pra mim" ligado nas Configurações gerais, o menu da linha ganha **Pra mim** (coração) e o detalhe, o mesmo item em "Onde", que liga e
desliga num toque. A tarefa marcada continua na lista e aparece também em Tempo livre, no Início (DOMAIN §5.14). Desligado, nada disso aparece.

### Dica da área e hover da linha

- **Dica da área** (passar o mouse ou focar o ícone; Esc fecha): cartão claro no estilo do menu do DS, com o ícone
  e o nome da área **na cor de texto da área**. Se a tarefa é de um objetivo, abaixo de um divisor vem o rótulo
  "OBJETIVO DO MÊS" (pequeno, caixa alta, cinza, sem marcador) e o título do objetivo em negrito. O leitor de tela lê "Área · objetivo do mês: título".
- **Hover da linha**: fundo arredondado no tom suave da área da linha, bem leve (38% no claro, 30% no escuro),
  só em dispositivos com mouse. Linha sem área usa o neutro tonal.
- **Alinhamento**: o chevron das subtarefas e o espaço reservado nas linhas sem subtarefas têm a mesma largura,
  então ícones e títulos ficam na mesma coluna em todas as linhas.

### Sistemas de cor (separados e distinguíveis lado a lado)

1. identidade do app;
2. áreas;
3. prioridade;
4. estados de status e prazo.

- **Marca** (laranja): só no "Concluída" e em controles do app.
- **Status em andamento**: cor da marca (padrão; âmbar ou neutro por preferência). Com Fazendo na marca, o check de
  Concluída fica neutro, para que a marca signifique "em andamento".
- **Prioridade**: escala própria em OKLCH: 0 roxo · 1 vermelho · 2 laranja · 3 ocre · 4 cinza-azulado; vazia
  = "–" neutro. Cada nível tem um tom de número (≥ 4,5:1 sobre a superfície e sobre o fundo suave) e um tom
  de marca (≥ 3:1), calculados por tema. Medido: número 5,5–5,9:1 no claro e 7,2–7,3:1 no escuro; marca
  3,2–3,4:1 no claro e 4,6–4,8:1 no escuro.

## 7. Interações

- **Detalhe e hierarquia**:
  - abrir o detalhe da tarefa (o objetivo abre na tela Mês);
  - expandir e recolher subtarefas.
- **Propriedades direto na lista**:
  - prioridade e status (concluir = status Concluída);
  - as mesmas propriedades editáveis também no detalhe.
- **Organização**:
  - sem reordenação manual das tarefas de primeiro nível (8d). **Subtarefas** se arrastam entre as de mesma prioridade (pedido do
    usuário, 2026-12-29), na lista e no detalhe: no computador, puxar a linha (seis pontos aparecem ao apontar); no celular, segurar e
    mover, e soltar sem mover abre o menu;
  - a subtarefa mostra a prioridade da mãe até ter a sua, e a mãe, a soma do tempo das subtarefas até ter o seu (DOMAIN E34 e E35);
  - a ordem das tarefas dentro do objetivo fica na tela Mês;
  - criar tarefa rapidamente;
  - planejar para hoje, outro dia ou uma semana;
  - associar ou mover para um objetivo;
  - buscar, filtrar, ordenar.
- **Desktop e celular**: seleção múltipla e edição em lote (8d).
- **Menus**: ações secundárias ficam em menus e no detalhe, não na superfície de cada linha.

### Teclado (computador, 2026-12-28)

Pedido do usuário: atalhos conhecidos. A lista completa está no app (tecla **?** e Ajuda, `tela/atalhos.tsx`).

- **Em qualquer tela**: N nova tarefa, / ou Ctrl+K buscar, 1 a 5 trocam de tela, Ctrl+, Configurações, Esc fecha ou volta, ? mostra os atalhos.
- **Listas de Início e Tarefas**: ↑ ↓ andam, Enter abre, Espaço conclui ou reabre, → ← mostram e escondem subtarefas, Ctrl+D duplica,
  Alt+↑ ↓ muda a subtarefa de lugar, Delete exclui, Ctrl+Z desfaz e Ctrl+Shift+Z (ou Ctrl+Y) refaz. Em Tarefas, X seleciona, Shift+↑ ↓ seleciona várias e Ctrl+A, todas.
- No Mac, ⌘ no lugar de Ctrl. Tecla solta não vale enquanto se escreve nem com menu ou janela aberta.
- **Desfazer** (`dados/historico.ts`) guarda só os campos que cada ação mudou, até 50 ações, e vale para o que se faz em Início e Tarefas
  desde que o app abriu. Não mexe em hábitos nem em objetivos: a tarefa de um objetivo muda junto com ele.

## 8. Componentes e decisões

Ordem de trabalho; cada um é aprovado antes do próximo:

| # | Componente | Decisão |
|---|---|---|
| 1 | Status | **Padrão desde 2026-12-22: círculo compacto** (pedido do usuário); a pílula é preferência. Antes: **A · Pílula** (aprovado; o usuário preferiu a pílula ao Compacto, escolhido antes): ponto + texto numa coluna à direita, depois da prioridade; toque abre o menu com os 5 estados. Não iniciada = cinza ("A fazer" no celular); Fazendo = cor da marca; Parada = neutra com anel; Concluída = check neutro, sem fundo; Cancelada = texto riscado, sem fundo. Concluir = escolher "Concluída" no menu |
| 2 | Prioridade 0–4 | **Número no quadrado tingido** (aprovado, padrão): número na cor do nível sobre fundo suave da mesma cor, 20 px, coluna fixa antes do status; toque abre o menu com os 5 níveis e "Sem prioridade". Alternativa por preferência: **pílula** com número + nome do nível ("1 Muito alta") |
| 3 | Destaque de "Fazendo" | **Nenhum** (aprovado, padrão): só a pílula. "Fundo na linha" é preferência do usuário e usa o tom suave da cor de Fazendo |
| 3b | Cor de "Fazendo" | **Marca** (aprovado, padrão). Âmbar (`aviso`) e neutro forte ficam como preferência do usuário. O azul (`info`) foi descartado por ficar fora da paleta quente do app |
| 4 | Área | **Só o ícone** (aprovado, padrão), na cor da área e sem fundo. O nome aparece numa dica ao passar o mouse ou focar, e o leitor de tela sempre o lê. Mostrar o nome numa coluna "Área" (só no desktop) é preferência do usuário |
| 5 | Progresso | **Barra fina, sem número, na cor da área** (aprovado, padrão). Só em objetivos e tarefas com subtarefas; no celular vai numa linha abaixo do título. Estilo, número e cor são preferências do usuário. Barra tingida tem a mesma altura da fina (4 px). Segmentada: um segmento por item até 6; acima disso, 6 segmentos com os preenchidos arredondados, nunca cheia antes de 100% nem vazia depois do primeiro item (7/18 → 2 de 6). Descartados: contagem sozinha, anel, onda animada e fio na linha |
| 6 | Linha de tarefa | **Aprovado**. A tabela lista só tarefas; objetivos mensais ficam na tela Mês. Tarefa de objetivo = ícone da área num círculo no tom suave da área, objetivo na dica (escolhida a variante B, aplicada à tarefa e não a uma linha de objetivo). Subtarefas expansíveis, fechadas ao abrir; status da tarefa-mãe derivado das subtarefas, sem edição direta. Novas preferências: ícone da área em contorno (padrão) ou preenchido; fundo de Concluída nenhum, neutro (padrão) ou verde. Tipografia sem ligaduras comuns (o "fi" da Plus Jakarta Sans colava o pingo do i no f). Ajustes finais: dica rica da área (nome na cor da área, objetivo estilizado), hover no tom da área, status compacto opcionalmente depois da prioridade. **Tabela aprovada "exatamente assim" para o app**; referência em `prototipos/tarefas/` |
| 7 | Controles (visualização, busca, filtros, ordem, modo) | **Aprovado.** Aparência A (abas + ferramentas no desktop; no celular, título com a **visualização em folha inferior**, com ícone e contagem de cada uma). **filtro em etapas** (Só prioritárias no topo; depois Área, Objetivo, Prioridade, Status com resumo do que está escolhido; ao entrar, as opções com o visual de cada uma) · **Ordenar** sempre com o texto "Ordenar" no desktop, em todas as visualizações, abrindo um menu com ordem, modo (em árvore · lista plana) e, em Principais, "O que entra" (prioridades e prazo em 3, 7 ou 14 dias; atrasadas sempre entram), em vez de um botão Ajustar ao lado das abas · hover das opções discreto, igual ao da tabela: tom suave da própria cor (área, objetivo pela área, prioridade, Fazendo) a 38% no claro e 30% no escuro; a marcação continua só no ✓ · animação: painéis crescem a partir do botão (140 ms), com preferência para desligar todas · raio das linhas concêntrico com o painel (raio do painel − margem) · no celular, filtro e ordem em folha inferior, título alinhado ao ícone da primeira coluna, lápis ao lado de Principais · busca por cima da barra sem mover os ícones · abrir menu, painel ou folha nunca rola a tela (o foco vai para a opção sem rolar) · no celular, a referência "em {mãe}" fica na largura do título, com reticências · filtros ativos como chips com o visual de cada um · tarefa-mãe de contexto mostra "2 de 5 subtarefas" · sem animação com movimento reduzido. · **em avaliação**: controles no celular em cima (padrão) ou embaixo, e opções junto do botão como no computador (padrão) ou em folha embaixo (§6). Regras: Prazos agrupa em atrasadas · hoje · próximos 7 dias · depois e Concluídas em hoje · ontem · esta semana · antes, com coluna de data; lista plana mostra só folhas, com a mãe como referência e a prioridade herdada para ordenar; concluída fica na lista até trocar de visualização |
| 8 | Tela completa (mobile, desktop, claro, escuro) | Por partes (decisão do usuário): **8a** detalhe · **8b** criação rápida · **8c** ações na linha (subtarefa, duplicar, abrir, excluir) · **8d** seleção em lote (sem reordenar: decisão do usuário) · **8e** tela montada na navegação do app. Decidido: a criação rápida **herda os filtros e a visualização ativos** (área, objetivo e prioridade filtrados viram propriedades; em Rápidas nasce rápida; em Prazos pede o prazo); ações secundárias num **menu de contexto** (botão direito; pressionar e segurar no celular) e no detalhe, nada visível na linha |
| 8a | Detalhe da tarefa | **Aprovado (rodada 3).** Decisões do usuário: no computador, **painel ao lado** (padrão) ou **janela central**, como preferência; no celular, **tela cheia**, com as opções de cada propriedade em folha (folha dentro de folha não acontece); propriedades em **blocos** (agora · quando · onde). Saem na linha, junto da linha, embaixo, folha e na linha no celular, e os estilos lista, etiquetas e frase (o código fica no protótipo como histórico). Regra de interface: **nada cortado**: painéis, menus e dicas viram para o lado com mais espaço, limitam a altura e deslizam para dentro da área visível (`encaixe.ts`); o destaque do item de menu acompanha o raio do menu. Valor que não se edita ali (área e objetivo da subtarefa, status de quem tem subtarefas): **cadeado**, com o motivo na dica. Valor herdado da mãe (prioridade e prazo vazios): **ramo pequeno** ao lado do valor. **"Ideal até" fica separado do prazo** (não deixa a tarefa atrasada). **Notas com modelo** aprovadas como estão (nota, lembrete, ideia, dúvida, link). O código das variantes descartadas saiu do protótipo (fica no histórico do git). Rodada 2: O usuário achou a rodada 1 parecida demais com o Notion e as propriedades "tacadas", muita coisa de uma vez. Mantidas: **painel ao lado** e **janela central** (sai o painel por cima). Novas formas: **na linha** (a tarefa se abre no lugar, empurrando as de baixo), **junto da linha** (cartão preso à linha, sem véu) e **embaixo** (painel largo com propriedades à esquerda e subtarefas e notas à direita); no celular, folha, tela cheia ou na linha. Estilos de propriedades em comparação: **lista** (a anterior, ajustada), **etiquetas** (só o que está definido; o que falta vira "+"), **blocos** (agora · quando · onde) e **frase** (texto corrido com valores tocáveis). Ajustes pedidos: sem o texto "da tarefa-mãe"; valor que não se edita ali (área e objetivo da subtarefa, status de quem tem subtarefas) com **cadeado**, **ramo** ou **só a dica**, e o motivo na dica; valor herdado da mãe (prioridade e prazo vazios) com **ramo pequeno**, **atenuado** ou **sem marca**; status derivado sem o "vem das subtarefas" solto; "Data alvo" passa a **"Ideal até"** (com explicação no painel); estimativa vira **Tempo**; "Criada" vai para o rodapé. **Notas com modelo** (proposta): nota, lembrete, ideia, dúvida e link, cada um com ícone e tom. **Decidido depois**: trocar a área da tarefa-mãe leva as subtarefas; a área pode ficar vazia; Tempo aceita número + unidade (min, h, dias, semanas, meses), guardado como foi escrito, e só até 15 min (em min/h) conta como rápida |
| 8b | Criação rápida | **Aprovado (rodada 2).** Decisões do usuário: **botão de adicionar** no computador = **linha "+ Nova tarefa" no fim da lista** (padrão) ou **"+ Nova" na barra** (preferência), com o atalho **N**; no celular = **botão discreto** no canto (padrão), **linha no fim da lista** ou **"+" na barra** (preferências). Na barra, a criação **segue a configuração das opções**: "junto do botão" abre um painel preso a ele (para baixo com a barra em cima, para cima com ela embaixo); "folha embaixo" abre a folha. **Criar várias** (interruptor no painel e na folha): desligado, fecha depois de criar; ligado, continua aberto para a próxima; na linha da lista o campo sempre continua aberto. No painel e na folha: botões de propriedade que **quebram linha** (ajuste pedido na 8d: a linha que rolava para o lado saiu; o incômodo da rodada 1 era a posição do "Criar várias", agora no rodapé), vazios só com o ícone, e **rodapé** com "Criar várias" à esquerda e "Criar" à direita; na linha da lista, "Criar" fica ao lado do campo. O campo tem **botões compactos** (área, prioridade, prazo, planejada, tempo, objetivo) já preenchidos com o que veio da visualização e dos filtros, sem texto "do filtro" nem cor especial; **Enter ou o botão "Criar"** cria. A linha fechada e o campo aberto têm a mesma fonte e altura (o texto não pula); o "+" fica na coluna dos ícones de área e acende para a cor da marca com transição suave; a caixa aberta tem raio igual em cima e embaixo. Herança: um único valor filtrado vira propriedade; em Rápidas nasce rápida; em Prazos só cria com prazo (aviso se faltar); em Principais, sem prioridade filtrada, nasce com o nível mais brando configurado; em Concluídas não há criação. A tarefa criada ganha um **destaque suave na cor da área** (na intensidade do hover da linha, entrando e saindo devagar) e fica visível até trocar de visualização. No painel e na folha, as opções de um botão trocam o conteúdo no lugar (com voltar), nunca um painel ou folha por cima. Ajustes junto: o painel do lápis (Principais) não abre mais a dica da prioridade sozinho (o foco vai para o painel) e os níveis fora da seleção ficam esmaecidos, sem a borda branca nos escolhidos; painéis reencaixam ao rolar |
| 8c | Ações na linha | **Aprovado (rodada 2).** Menu da tarefa sem nada novo visível na linha: **botão direito** (ou Shift+F10) no computador e **segurar** (~0,45 s) no celular; o toque que segue não abre o detalhe. Itens: **selecionar** (8d), **adicionar subtarefa** (só em tarefa de primeiro nível), **duplicar**, **abrir** e **excluir**. O objetivo não entra no menu (muda no detalhe e, depois, na tela de objetivos). **Planejar saiu do menu** (decisão do usuário, depois da 8d): fica no detalhe e na barra de seleção em lote. Duplicar e excluir mostram um aviso com **Desfazer** por 5 s; duplicar cria uma cópia logo abaixo, em "a fazer", com as subtarefas. No celular o menu abre **junto da tarefa** (abaixo dela, acima se não couber), com a tarefa **destacada sobre um véu**. (Nas rodadas 1 e 2, Planejar ficava no menu, como submenu no computador; saiu porque não aparece na tabela nem decide Principais: serve a Hoje e Semana.) **"+ Adicionar subtarefa" no fim da lista de subtarefas** (como no Notion) é **preferência, desligada por padrão**; sem ela, o campo aparece pelo menu. **Colunas no computador**: as de hoje são o padrão (título, progresso, prioridade, status; prazo quando a visualização ou a ordem pedem); em Ordenar → **Colunas** o usuário liga Área, Objetivo, Tempo, Planejada (com ícone de sol, para não confundir com o prazo) e Prazo sempre, ou desliga o Progresso. A preferência "nome da área em coluna" passou a ser a coluna Área |
| 8d | Seleção em lote | **Aprovado (rodada 2).** Modos escolhidos pelo usuário: no computador, **"Selecionar" no menu do botão direito e um botão "Selecionar" na barra** (padrão); a **caixa ao passar o mouse** (o ícone da área vira caixa na cor da área) é **preferência, desligada por padrão**; Ctrl/⌘+clique marca, Shift marca o intervalo, Esc sai. No celular, **segurar → Selecionar** no menu (o ✓ na barra saiu); depois, cada toque marca. Linha marcada ganha fundo na cor da área. **Barra de ações** flutuante embaixo (contagem, "Todas", sair): **Planejar**, **Status**, **Prioridade**, **Área**, **Mover** (para outra tarefa-mãe ou para o primeiro nível) e **Excluir**, todas com aviso e **Desfazer** por 5 s; no computador cada ação abre um painel acima do botão, no celular uma folha. Regras: tarefa-mãe mantém o status derivado (é ignorada ao mudar status); área só muda no primeiro nível (subtarefas seguem a mãe); mover leva as subtarefas junto, para qualquer nível menos para dentro dela mesma (níveis ilimitados desde 2026-12-22; antes eram dois), e todas assumem a área da nova mãe; excluir e mover ignoram as que estão dentro de outra marcada. **Sem reordenação manual** (decisão do usuário): a ordem vem do critério da lista. A criação some enquanto há seleção |
| 8e | Tela montada na navegação | **Aprovado (rodada 2).** Rodada 2 (pedidos do usuário): a engrenagem do DS parecia um sol e não dava para saber que era configurações; agora é uma **engrenagem com dentes**, com a dica "Configurações". Nas Configurações, **tudo começa fechado** (cada linha mostra o nome e o valor atual; abrir mostra a explicação e os cartões) e as preferências ficam **agrupadas por títulos**, sem caixas em volta: Aparência · Prioridade e status · Área e progresso · Colunas da tabela (computador) · Criar tarefas · Abrir e selecionar (computador) · Barra de controles (celular). A **barra de rolagem** é fina e no tom neutro do app, e acende um pouco ao passar o mouse. Rodada 1: A tela Tarefas dentro do app: navegação de cinco destinos (Início · Tarefas · Mês · Hábitos · Revisão; PROPOSTA_PLANEJAMENTO §2) na **lateral** do DS no computador e na **barra inferior** no celular; os outros destinos mostram um estado vazio por enquanto. Todas as escolhas aprovadas são o padrão. **Engrenagem** no fim da barra de controles abre **Configurações** no lugar da lista (com voltar), fora da navegação. Decisão do usuário: as preferências ficam lá como uma **tabela com prévia de cada opção** (para ver a diferença), não como seletores soltos: cada linha tem nome e explicação à esquerda e, à direita, cartões de opção com a prévia (a própria linha da tabela quando dá; um esquema quando é posição na tela) e a marca "Padrão". Seções: Aparência (tema, animações); Tarefas · tabela (prioridade, cor e destaque de Fazendo, fundo de Concluída, ícone da área, barra, número e cor do progresso, títulos das colunas e colunas visíveis, estas só no computador); Tarefas · interação (detalhe e adicionar no computador; adicionar, barra de controles e opções no celular; subtarefa no fim; caixa ao passar o mouse). As preferências valem para o celular e o computador ao mesmo tempo (são da conta); no celular só aparecem as que valem para ele. O status compacto não entra (a pílula foi aprovada) |
| 9 | Áreas (no app web) | **Aprovado por enquanto** (2026-12-16): uma linha recolhível por área com nome, cor da paleta, ícone, arquivar e excluir. Desde 2026-12-21 fica nas **Configurações gerais** |
| 9b | Configurações gerais × da tabela | **Em validação (2026-12-21, análise do usuário).** Duas páginas: **gerais** (Aparência: tema, **cor principal** — sete cores, salva na conta em `accentColor` —, animações; Áreas; Conta), pela engrenagem no pé da lateral; e **da tabela** (o resto do 8e), pela engrenagem de Tarefas ("Configurações da tabela"). Uma leva à outra por um link no topo; o **voltar diz para onde leva** e desfaz um passo por vez, e o link some quando a outra página é a de onde se veio (2026-12-22). As opções das gerais também mostram **prévias** (cor em miniatura do app; animações e troca de tela em movimento). No celular, as gerais se abrem por **"Ajustes"**, no fim da barra de baixo (2026-12-22; antes, só pelo link na página da tabela, que sumia em telas estreitas porque os controles passavam da borda). Aparência ganhou também **"Ao trocar de tela"** (Suave, padrão · Cobrinha; `navTransition`). Navegação decidida: destaque só pela cor e logo que acompanha a cor principal; **"Destaque da tela atual"** (Só a cor, padrão · Cor e fundo, para quem distingue mal as cores; `navHighlight`) Um botão no alto das gerais abre a **Ajuda**, página própria (2026-12-26): perguntas agrupadas por tela, com os gestos do aparelho (`ajuda.tsx`); mudou um rótulo ou gesto, muda lá. Com janela abaixo de 1200 px, o detalhe da tarefa ocupa a tela em vez de ficar ao lado |
| 10 | Repetir (recorrência) | **Aprovado (rodada 4, 2026-12-17)**: tocar em Repetir (detalhe e chip da criação) abre direto uma **janela** (caixa central no computador, folha de altura cheia no celular) que edita um rascunho; Salvar aplica, Cancelar descarta, "Não repetir mais" fica no rodapé. Corpo em **lista de ajustes** (escolhida entre blocos, calendário ao lado e lista): cada linha mostra o valor atual e abre no lugar; **frequência e dias começam abertos**, várias podem ficar abertas. Linhas: Como conta (em datas fixas · depois de feita), Frequência (seletor de duas colunas, número e unidade), dias (semana, dia do mês com "Último dia", ou mês + dia), Cada vez tem (prazo · dia planejado), Até quando (sempre · até um dia · um número de vezes) e Título de cada vez (botões + Mês, + Data, + Ano, + Semana, com prévia). Resumo no topo ("Todo dia 5 · Prazo · Sempre · próxima 5 jan"). **Escolha marcada com fundo laranja suave**, o padrão do DS (menu lateral, paginação); os cartões com borda laranja saíram. **Ícone próprio de repetir** (duas setas em laço), distinto do `refresh` de Hábitos. **Toda escolha de data usa o calendário do app** (`CampoData`), nunca o seletor nativo |
| 11 | Rodada 3 da análise (2026-12-22) | **Aprovado, no app.** Fundo dos cartões do detalhe: **cinza neutro** (K1, escolhido entre só contorno e a cor principal bem leve). Linha aberta no detalhe com a intensidade do hover. Explicação do "Ideal até" em texto normal, fora do título em caixa alta. **Subtarefas em qualquer nível**: "Adicionar subtarefa" em toda tarefa que não repete; no detalhe, a subtarefa que tem as suas mostra "1 de 3" e o status derivado. **Áreas**: o nome se edita no lugar; o ícone abre um painel com 12 cores próprias (não as do Notion), cor livre e 49 ícones; Arquivar e Excluir no "⋯". A mudança aparece na hora e as gravações são juntadas (300 ms), o que acaba com o travamento ao escolher a cor |

## 9. Mudanças de modelo (implementadas)

Implementadas em `packages/domain` (E11–E17 do DOMAIN §6), `packages/schemas` (`preferences.ts`) e na migração
`apps/api/migrations/0001_task_screen_model.sql`. A área é `category_id` no código (PROPOSTA §6); não há
`goal_items.sort_order` (sem ordem manual, decisão do usuário). A tarefa-mãe concluída pelas subtarefas conta
como concluída no dia da última (decisão do usuário).

| Mudança | Modelo |
|---|---|
| `tasks.status` | `todo` / `doing` / `paused` / `done` / `cancelled`. Qualquer pendente → `done` ou `cancelled`; reabrir → `todo`. Substitui `open` e o "em andamento" derivado. Em tarefa com subtarefas, é derivado delas e não se edita (DOMAIN §8) |
| `tasks.priority`, `goals.priority` | inteiro 0–4 ou nulo |
| `tasks.estimate_value?`, `tasks.estimate_unit?`, `tasks.is_quick` | novos. Estimativa como foi escrita: número + `minute`/`hour`/`day`/`week`/`month`, sem conversão |
| `tasks.category_id?` (área) | opcional ("Sem área"); subtarefa sempre na área da mãe, e trocar a da mãe leva as subtarefas |
| `tasks.planned_week?` | domingo da semana (ver PROPOSTA_PLANEJAMENTO) |
| `task_notes` (aprovada no 8a) | notas da tarefa em blocos com tipo (`note`/`reminder`/`idea`/`question`/`link`), texto e ordem; substitui `tasks.description` |
| GoalItem | no máximo um objetivo mensal por tarefa, por período |
| Preferências do usuário | `users.preferences` (JSON). Chaves e padrões em `packages/schemas/src/preferences.ts`: aparência, prioridade e status, área e progresso, colunas visíveis (o nome da área em coluna é a coluna `area`), títulos das colunas, criar (computador e celular, subtarefa no fim), detalhe e caixa ao passar o mouse, barra e opções no celular, níveis e N de Principais, limite de rápida |

**Regras de progresso**: não mudam. Só `done` conta como concluída; `cancelled` sai do denominador. `doing`
e `paused` são pendentes.

**Exemplo**: um objetivo com 4 tarefas (`done`, `doing`, `paused`, `cancelled`) tem progresso 1 de 3 = 33%. O
mesmo vale para a barra de uma tarefa com subtarefas.

## 10. Futuro da tela

- visualizações personalizadas e salvas, com colunas por visualização;
- filtros compostos;
- sugestões de tarefas e revisão assistida de prioridades;
- calendário, time blocking e capacidade semanal (ROADMAP, "Futuro: planejamento e tempo");
- sugestões pela disponibilidade e pelo ritmo dos objetivos.
