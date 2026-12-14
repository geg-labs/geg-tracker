# TAREFAS — especificação da tela Tarefas

> **Status: em construção, componente a componente.** Cada componente é refinado com o usuário até ser
> aprovado, depois entra na lista montada, até chegar à tela final. Página de trabalho:
> <https://claude.ai/artifact/9axmRP6tkQMPhmajGRRF72>. Nada daqui está implementado no app; as mudanças de modelo (§9) esperam a
> tela validada.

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

Áreas da vida, objetivos anuais, objetivos mensais, tarefas e subtarefas (um nível), conforme o DOMAIN.

- **Objetivo mensal**: o que escolhi focar no mês para avançar nos objetivos anuais. É formado por um conjunto
  de tarefas.
- **Tarefas**: podem ser independentes, sem objetivo.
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
- **Independentes entre si**: prioridade, prazo real (`deadline`), data planejada (`planned_date`), semana
  planejada (`planned_week`) e data alvo (`target_date`).
- **Rápida**: marcada manualmente (`is_quick`) ou com estimativa (`estimate_minutes`, opcional) abaixo de um
  limite.
- **Tempo de pendência**: dias desde a criação, sempre derivado.

## 4. Visualizações

Todas mostram os mesmos dados, e cada item aparece uma vez.

| Visualização | Regra de inclusão |
|---|---|
| **Principais** (padrão) | pendente **e** (prioridade ∈ níveis escolhidos **ou** atrasada **ou** prazo em ≤ N dias). Inicial: níveis {0, 1}, N = 7. Configurável. Objetivos entram pela própria prioridade |
| **Todas** | todas as tarefas e objetivos pendentes |
| **Objetivos** | objetivos mensais do mês, expansíveis, com as tarefas na ordem manual. Feita para escolher em qual avançar |
| **Prioritárias** | só por prioridade (níveis escolhidos), sem a regra de prazo. Candidata a filtro rápido em vez de visualização própria (decidir na etapa de controles) |
| **Rápidas** | `is_quick` **ou** `estimate_minutes` ≤ limite (inicial 15 min) |
| **Prazos** | só com prazo, cronológica, em blocos: atrasadas · hoje · próximos 7 dias · depois |
| **Concluídas** | concluídas, pela data de conclusão; as canceladas ficam atrás de "Mostrar canceladas" |

- **Navegação**: as visualizações não precisam estar todas visíveis ao mesmo tempo; no mobile, um seletor
  compacto.
- **Por enquanto**: visualizações predefinidas, com filtros ajustáveis.
- **Futuro**: visualizações salvas e personalizadas (§10).

## 5. Hierarquia e lista plana

- **Modo hierárquico**:
  - objetivos expansíveis, com as tarefas dentro na ordem manual;
  - tarefas independentes no nível principal;
  - subtarefas expansíveis;
  - indentação discreta.
- **Ordenação global** (prioridade, prazo, pendência): age só no nível principal, nunca reordena o interior
  de um objetivo.
- **Filtro que encontra uma tarefa dentro de um objetivo**: o objetivo aparece **como contexto** (atenuado e
  marcado como tal), mesmo que ele próprio não passe no filtro.
- **Modo lista plana**:
  - todas as tarefas num nível só, ordenáveis por prioridade, prazo ou tempo de pendência;
  - o objetivo aparece como referência discreta;
  - sem duplicação.
- **Visualização Objetivos**: continua hierárquica em qualquer modo.

## 6. Propriedades

- **Sempre identificáveis na linha**: ícone da área, nome, prioridade, status, progresso (quando houver).
- **Consultáveis** (colunas opcionais no desktop, divulgação progressiva no mobile): prazo, data planejada,
  semana planejada, tempo de pendência, duração estimada, objetivo, marca de rápida.
- **Nome da área**: aparece em filtros, detalhes e tooltips, não em cada linha.

### Preferências de exibição

O usuário escolhe, nas configurações do app, como a lista mostra:

- **Prioridade**: número no quadrado tingido (padrão) ou pílula com número e nome do nível.
- **Status**: pílula com texto à direita (padrão) ou círculo compacto à esquerda, sem texto. No compacto,
  Parada usa um cinza mais claro no tema claro.
- **Destaque de "Fazendo"**: nenhum (padrão) ou fundo na linha.
- **Cor de "Fazendo"**: marca (padrão), âmbar ou neutro.
- **Nome da área**: só na dica ao passar o mouse (padrão) ou numa coluna "Área" no desktop.
- **Barra de progresso**: fina (padrão), tingida (trilho no tom suave), segmentada ou onda suave (parada, metade da
  amplitude, reta em 100%).
- **Número do progresso**: nenhum (padrão), porcentagem ou fração (`2/5`).
- **Cor do progresso**: da área (padrão) ou neutra clara.

As duas opções editam pelo mesmo menu e têm o mesmo nome acessível; só muda a aparência. No status compacto,
a coluna de status sai da direita e o círculo vai para o início da linha.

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
  - abrir o detalhe de tarefa ou objetivo;
  - expandir e recolher objetivos e subtarefas.
- **Propriedades direto na lista**:
  - prioridade e status (concluir = status Concluída);
  - as mesmas propriedades editáveis também no detalhe.
- **Organização**:
  - reordenar manualmente dentro do objetivo;
  - criar tarefa rapidamente;
  - planejar para hoje, outro dia ou uma semana;
  - associar ou mover para um objetivo;
  - buscar, filtrar, ordenar.
- **Desktop**: seleção múltipla e edição em lote.
- **Menus**: ações secundárias ficam em menus e no detalhe, não na superfície de cada linha.

## 8. Componentes e decisões

Ordem de trabalho; cada um é aprovado antes do próximo:

| # | Componente | Decisão |
|---|---|---|
| 1 | Status | **A · Pílula** (aprovado; o usuário preferiu a pílula ao Compacto, escolhido antes): ponto + texto numa coluna à direita, depois da prioridade; toque abre o menu com os 5 estados. Não iniciada = cinza ("A fazer" no celular); Fazendo = cor da marca; Parada = neutra com anel; Concluída = check neutro, sem fundo; Cancelada = texto riscado, sem fundo. Concluir = escolher "Concluída" no menu |
| 2 | Prioridade 0–4 | **Número no quadrado tingido** (aprovado, padrão): número na cor do nível sobre fundo suave da mesma cor, 20 px, coluna fixa antes do status; toque abre o menu com os 5 níveis e "Sem prioridade". Alternativa por preferência: **pílula** com número + nome do nível ("1 Muito alta") |
| 3 | Destaque de "Fazendo" | **Nenhum** (aprovado, padrão): só a pílula. "Fundo na linha" é preferência do usuário e usa o tom suave da cor de Fazendo |
| 3b | Cor de "Fazendo" | **Marca** (aprovado, padrão). Âmbar (`aviso`) e neutro forte ficam como preferência do usuário. O azul (`info`) foi descartado por ficar fora da paleta quente do app |
| 4 | Área | **Só o ícone** (aprovado, padrão), na cor da área e sem fundo. O nome aparece numa dica ao passar o mouse ou focar, e o leitor de tela sempre o lê. Mostrar o nome numa coluna "Área" (só no desktop) é preferência do usuário |
| 5 | Progresso | **Barra fina, sem número, na cor da área** (aprovado, padrão). Só em objetivos e tarefas com subtarefas; no celular vai numa linha abaixo do título. Estilo, número e cor são preferências do usuário. Barra tingida tem a mesma altura da fina (4 px). Segmentada: um segmento por item até 6; acima disso, 6 segmentos com os preenchidos arredondados, nunca cheia antes de 100% nem vazia depois do primeiro item (7/18 → 2 de 6). Descartados: contagem sozinha, anel, onda animada e fio na linha |
| 6 | Linha de tarefa e de objetivo | *em avaliação*: hierarquia expansível (objetivo → tarefas na ordem manual → subtarefas), com chevron à esquerda só quando há filhos, recuo de 22 px por nível no desktop e 16 px no celular, e progresso derivado dos filhos. Diferenciar objetivo de tarefa sem etiqueta: A · tipografia (objetivo em negrito), B · ícone da área em círculo suave, C · faixa de grupo. Em aberto: status do objetivo persistido ou derivado dos filhos |
| 7 | Controles (visualização, busca, filtros, ordem, modo) | — |
| 8 | Tela completa (mobile, desktop, claro, escuro) | — |

## 9. Mudanças de modelo propostas (implementar após a tela validada)

| Mudança | Proposta |
|---|---|
| `tasks.status` | `todo` / `doing` / `paused` / `done` / `cancelled`. Qualquer pendente → `done` ou `cancelled`; reabrir → `todo`. Substitui `open` e o "em andamento" derivado |
| `tasks.priority`, `goals.priority` | inteiro 0–4 ou nulo |
| `tasks.estimate_minutes?`, `tasks.is_quick` | novos |
| `tasks.planned_week?` | domingo da semana (ver PROPOSTA_PLANEJAMENTO) |
| `goal_items.sort_order` | ordem manual da tarefa dentro do objetivo |
| GoalItem | no máximo um objetivo mensal por tarefa, por período |
| Preferências do usuário | níveis e N da visualização Principais; limite de "rápida"; exibição da prioridade (`number` padrão ou `pill`), do status (`pill` padrão ou `compact`) do destaque de Fazendo (`none` padrão ou `row`) da cor de Fazendo (`brand` padrão, `amber` ou `neutral`) do nome da área (`tooltip` padrão ou `column`) e do progresso: estilo (`thin` padrão, `tinted`, `segmented`, `wave`), número (`none` padrão, `percent`, `fraction`) e cor (`area` padrão ou `neutral`) |

**Regras de progresso**: não mudam. Só `done` conta como concluída; `cancelled` sai do denominador. `doing`
e `paused` são pendentes.

**Exemplo**: um objetivo com 4 tarefas (`done`, `doing`, `paused`, `cancelled`) tem progresso 1 de 3 = 33%.

## 10. Futuro da tela

- visualizações personalizadas e salvas, com colunas por visualização;
- filtros compostos;
- sugestões de tarefas e revisão assistida de prioridades;
- calendário, time blocking e capacidade semanal (ROADMAP, "Futuro: planejamento e tempo");
- sugestões pela disponibilidade e pelo ritmo dos objetivos.
