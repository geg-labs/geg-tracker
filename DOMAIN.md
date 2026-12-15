# DOMAIN — geg-tracker

Modelo de domínio e regras de negócio. Este documento é a **fonte de verdade** para o motor de progresso
(`packages/domain`). Cada exemplo numérico da seção 6 deve existir como teste unitário.

## 1. Princípios de modelagem

1. **Log de eventos, não estado acumulado.** Quantidades são a soma de `Entry`s; conclusões são um evento
   com data (`completed_day`). Nenhum "valor atual" é persistido; tudo é derivado.
2. **Definições permanentes × compromissos temporários.** `Task` e `Tracker` são permanentes;
   `Goal` e `GoalItem` representam compromissos de um período.
3. **Janela de período.** O progresso de um período conta apenas eventos cujo **dia lógico** está dentro
   da janela do período. Isso elimina a dupla contagem sem precisar de baseline armazenado.
4. **Compromisso no vínculo.** Cada `GoalItem` guarda quanto foi assumido para aquele período.
5. **Snapshots imutáveis.** A revisão de um período congela seus resultados.
6. **Cancelar ≠ arquivar ≠ excluir.**
   - *Cancelar* é um status de negócio: foi decidido não fazer; aparece no histórico.
   - *Arquivar* tira de vista, sem mudar o significado.
   - *Excluir* é um soft delete (`deleted_at`), reservado para erros de cadastro.
7. Toda tabela tem `user_id` (multiusuário futuro), `id` UUIDv7 gerado no cliente, `created_at` e `updated_at`.

## 2. Tempo

- **Instantes** (`*_at`): ms UTC.
- **Dias lógicos** (`*_day`, `day`): texto `YYYY-MM-DD`, calculado com o fuso do usuário e a **hora de
  virada do dia** (`day_start`, padrão `04:00`). Um registro às 01:30 de 03/mar pertence a 02/mar.
- O dia lógico é definido no momento do registro e **não é recalculado** se o fuso ou a virada mudarem depois.
- Todo evento que conta progresso tem dia lógico editável (registro retroativo).
- **Período**: `month` (`2026-01`, janela 01–31/jan), `year` (`2026`) e, futuramente, `custom` (início/fim).
  Janelas são inclusivas em dias lógicos.
- "Hoje", para cálculos, é o dia lógico atual.

## 3. Entidades

### User
`id`, `name`, `timezone` (IANA), `day_start` (`HH:MM`), `password_hash`, `password_salt`, `password_iterations`, preferências.

### Category
`id`, `parent_id?`, `name`, `color?`, `icon?`, `sort_order`, `archived_at?`.
Árvore (adjacency list). A interface usa dois níveis. Estatísticas de uma categoria incluem as subcategorias.

### Task
| Campo | Notas |
|---|---|
| `title`, `description?` | |
| `category_id?`, `priority` | prioridade: `none`/`low`/`medium`/`high` |
| `kind` | `binary` (conclusão) ou `quantity` |
| `unit?`, `target?` | apenas `quantity`; meta pode ser nula (só acompanhar) |
| `parent_task_id?` | subtarefa; **um nível só**; subtarefas são `binary` |
| `status` | `open` / `done` / `cancelled` |
| `completed_at?`, `completed_day?` | preenchidos ao concluir; `completed_day` editável (retroativo) |
| `cancelled_at?`, `cancelled_day?` | |
| `planned_date?` | quando pretendo fazer |
| `target_date?` | "ideal até": data flexível, separada do prazo; nunca deixa a tarefa atrasada |
| `deadline?` | prazo obrigatório |
| `recurrence?` | regra (ver abaixo) |
| `archived_at?`, `deleted_at?` | |

- Uma tarefa `quantity` com meta é concluída automaticamente quando `soma(entries) ≥ target`
  (`completed_day` = dia do registro que atingiu a meta). Ela pode ser reaberta se a meta subir.
- "Em andamento" é **derivado**: tarefa aberta com pelo menos uma subtarefa concluída ou um registro.
- Alterar o `target` não reescreve o passado; os compromissos já assumidos em `GoalItem` não mudam.

**Recorrência.** `recurrence` = `{ freq: daily|weekly|monthly|yearly, interval, by_weekday?, by_monthday?, until? }`.
Ocorrências são **virtuais**: calculadas a partir da regra. Só são persistidas em `TaskOccurrence` quando o
usuário age sobre elas.
- `TaskOccurrence`: `task_id`, `occurrence_day`, `status` (`done` / `skipped`), `completed_day?`.
- Uma ocorrência passada sem registro é exibida como **perdida** (derivado).
- Tarefas recorrentes não têm subtarefas no MVP.

### Entry (registro)
`id`, `task_id?` **ou** `tracker_id?` (exatamente um), `day`, `value?`, `state`, `note?`, `created_at`.
- `state`: `value` | `zero` | `skipped`. A ausência de entry significa **sem registro**.
- `value`: número. Para booleano, `1`. Para duração, minutos. Para escala, 1–5.
- Vários registros no mesmo dia são permitidos. A agregação diária depende do tracker; para tarefas, sempre soma.
- Entries de tarefas `quantity` são incrementos (podem ser negativos para corrigir).

### Tracker
| Campo | Notas |
|---|---|
| `name`, `description?`, `category_id?`, `unit?` | |
| `value_type` | `boolean` / `number` / `duration` / `scale` |
| `aggregation` | `sum` / `last` (valor diário = soma dos registros ou o último) |
| `archived_at?`, `deleted_at?` | trackers são permanentes; arquivar pausa |

### TrackerTarget (meta versionada)
`tracker_id`, `effective_from` (dia), `frequency`, `daily_goal?`, `period_goal?`.
- `frequency`:
  - `daily`;
  - `weekly_count` (N dias por semana);
  - `weekdays` (lista de dias);
  - `period_total` (meta acumulada no mês, ex.: 20 h).
- **Dia cumprido**: valor diário agregado ≥ `daily_goal`. Sem `daily_goal`, basta qualquer registro `value`.
- A meta vigente num dia é a de maior `effective_from` ≤ dia. Mudar a meta cria uma nova versão; dias
  anteriores continuam avaliados pela meta antiga.
- Tracker sem `TrackerTarget` = só acompanhamento (médias e tendências, sem aderência).

### Goal
| Campo | Notas |
|---|---|
| `title`, `description?`, `motivation?` | |
| `period_type`, `period_key` | `month` + `2026-01`, ou `year` + `2026` |
| `category_id?`, `priority` | |
| `parent_goal_id?` | mensal derivado de anual |
| `continued_from_id?` | objetivo do período anterior que este continua (cadeia) |
| `status` | `planned` / `active` / `closed` |
| `outcome?`, `outcome_note?` | ao fechar: `achieved` / `partial` / `not_achieved` / `abandoned` |

- `planned` → `active` quando o período começa (derivado da data; o status persistido serve para rascunhos).
- `closed` acontece na revisão do período ou, para anuais, no fechamento do ano.
- **Objetivo simples**: a interface cria o `Goal` e um `Task`/`GoalItem` juntos, em um passo só.

### GoalItem
`goal_id`, `task_id?` **ou** `tracker_id?`, `commitment`, `weight` (padrão 1), `linked_at`, `removed_at?`.
- `commitment`:
  - **tarefa binária**: `1`;
  - **tarefa binária com subtarefas**: nulo; o denominador é calculado pela regra de subtarefas (§5.2);
  - **tarefa quantitativa**: a quantidade assumida no período; padrão = `target − soma(entries antes do período)`;
  - **tracker**: dias cumpridos (ou o total, para `period_total`) assumidos; o padrão vem da meta vigente
    × dias elegíveis do período.
- O compromisso é **editável** enquanto o período não foi revisado.
- Uma tarefa pode estar em vários objetivos (inclusive do mesmo período). Estatísticas globais e por
  categoria contam cada tarefa uma vez.

### PeriodReview
`period_type`, `period_key`, `status` (`draft` / `completed`), `current_step`, `draft_data` (JSON das decisões
ainda não aplicadas), `notes?`, `completed_at?`, `auto_closed` (bool).

### GoalSnapshot
`goal_id`, `review_id`, `period_progress`, `cumulative_progress`, `items` (JSON com o progresso por item:
numerador, denominador e valor), `outcome`, `created_at`. **Imutável**; só é substituído quando o período é
reaberto e revisado de novo.

### Reminder
`target_type` (`task` / `tracker`), `target_id`, `rule` (horário diário, ou X antes de `planned_date`/`deadline`),
`enabled`, `last_sent_at?`. Mais `PushDevice` (`expo_push_token`, `platform`, `last_seen_at`).

### ActivityLog
`entity`, `entity_id`, `action`, `changes` (JSON), `at`. Registra alterações relevantes:
- mudanças de status;
- alterações de meta e de compromisso;
- datas retroativas;
- decisões de fechamento.

### Sessões e segurança
`Session` (`token_hash`, `expires_at`, `client`), `LoginAttempt` (`ip`, `at`, `success`).
Detalhes em [ARCHITECTURE.md](ARCHITECTURE.md).

## 4. Estados e transições

**Task**
```
open ──concluir──▶ done ──reabrir──▶ open
open ──cancelar──▶ cancelled ──reabrir──▶ open
(qualquer) ──arquivar/desarquivar── (ortogonal ao status)
```
- Cancelar uma tarefa-mãe pergunta o que fazer com as subtarefas abertas (padrão: cancelar junto).
- Concluir uma tarefa-mãe com subtarefas abertas pergunta se deve concluí-las.

**Goal**
```
planned ──início do período──▶ active ──revisão──▶ closed(outcome)
active/closed ──reabrir período──▶ active (snapshot será refeito)
```
Destinos de itens pendentes na revisão (independentes do outcome):
- **continuar no próximo mês**: cria (ou completa) o objetivo do mês seguinte com `continued_from_id`
  e novos `GoalItem`s, com compromisso padrão = restante;
- **adiar para o mês X**: o mesmo, mas como `planned` no mês X;
- **voltar à base geral**: nada é criado; a tarefa continua `open`, sem objetivo;
- **cancelar**: a tarefa passa a `cancelled`.

## 5. Regras de progresso

### 5.1 Progresso de um item no período
Seja `W` a janela do período do objetivo.

| Item | Numerador | Denominador |
|---|---|---|
| Tarefa binária sem subtarefas | 1 se `completed_day ∈ W` | 1 |
| Tarefa com subtarefas | subtarefas com `completed_day ∈ W` | regra 5.2 |
| Tarefa quantitativa | soma de entries com `day ∈ W` | `commitment` |
| Tracker (`daily`/`weekly_count`/`weekdays`) | dias cumpridos em W | `commitment` |
| Tracker (`period_total`) | soma dos valores diários em W | `commitment` |

- Progresso do item = `min(numerador / denominador, 1)`. O valor bruto (ex.: 6/5 = 120%) é exibido,
  mas o limite vale na agregação.
- Denominador 0 → item **não aplicável**, excluído da média.
- **Item cancelado** (tarefa `cancelled` com `cancelled_day` ≤ fim de `W`) → **não aplicável**, excluído da
  média. Uma tarefa cancelada depois da janela continua contando normalmente naquele período.
- **Item resolvido antes do período**: se o evento que conclui o item (`completed_day`) for anterior a `W`
  (por exemplo, por um registro retroativo), o item é marcado como "concluído antes do período" e excluído
  da média do período.

### 5.2 Denominador de subtarefas no período
Entram no denominador as subtarefas que, durante a janela `W`, estavam pendentes ou foram concluídas:
- criadas até o fim de `W`;
- **não** concluídas antes do início de `W`;
- **não** canceladas até o fim de `W`.

O numerador conta as concluídas dentro de `W`. Equivale a "abertas no início de W + criadas durante W −
canceladas durante W". Uma subtarefa cancelada **depois** de `W` continua no denominador daquele período.
A janela é sempre a do período inteiro, mesmo que o item tenha sido vinculado no meio dele (ver §8).

### 5.3 Progresso do objetivo no período
Média ponderada (`weight`) do progresso dos itens aplicáveis. Pesos iguais por padrão.
Objetivo sem itens: progresso indefinido (exibido como "—").

### 5.4 Progresso acumulado
Calculado sobre a **cadeia** (`continued_from_id`), considerando a união dos itens de todos os elos e o
histórico completo de cada atividade, sem janela:
- tarefa binária: 0 ou 1;
- tarefa com subtarefas: concluídas ÷ não canceladas;
- tarefa quantitativa: `min(soma total / target, 1)`;
- trackers não entram no acumulado: são contínuos e não têm "conclusão".

### 5.5 Objetivos anuais
Se o anual tem itens próprios, o progresso dele é calculado pelos itens, com a janela do ano. Os mensais
derivados (`parent_goal_id`) são exibidos como resumo: N alcançados de M, por outcome. *Questão em aberto:
avaliar se o anual deve agregar o progresso dos mensais.*

### 5.6 Aderência de trackers
- **Dias elegíveis**:
  - `daily`: todos os dias do período até hoje;
  - `weekdays`: apenas os dias listados;
  - `weekly_count`: a unidade é a **semana** (segunda a domingo) ∩ período.
    - Meta proporcional da semana = `ceil(N × dias não pulados da semana dentro do período / 7)`.
    - A semana é cumprida se os dias cumpridos ≥ essa meta.
    - Uma semana em andamento só entra na conta quando já foi cumprida, para não aparecer como falha antes
      de terminar.
    - Aderência = semanas cumpridas ÷ semanas elegíveis.
  - `period_total`: não tem aderência diária; o progresso é o total do período ÷ a meta.
- Dias **pulados** saem dos elegíveis.
- Dias **sem registro** e com **zero** contam como não cumpridos. A diferença entre eles aparece no heatmap
  e na taxa de registro.
- `aderência = dias cumpridos ÷ dias elegíveis`.
- `taxa de registro = dias com qualquer entry (inclusive skipped) ÷ dias do período até hoje`.
- **Médias** de trackers numéricos excluem dias sem registro e pulados, e incluem zeros.

### 5.7 Ritmo e previsão (lineares)
Para um compromisso/meta `T` com início `S` e fim `E` (dias lógicos, inclusivos), realizado `R` até hoje:
- `dias_decorridos = hoje − S + 1`, `dias_totais = E − S + 1`, `dias_restantes = dias_totais − dias_decorridos`
- `esperado = T × dias_decorridos / dias_totais`
- `ritmo_atual = R / dias_decorridos`
- `ritmo_necessário = (T − R) / dias_restantes`
- `previsão = R + ritmo_atual × dias_restantes`
- `data_estimada = hoje + ceil((T − R) / ritmo_atual)`. Indefinida se `ritmo_atual = 0`.

São sempre exibidos como estimativas.

### 5.8 Snapshots e retroativos
- Concluir a revisão de um período grava um `GoalSnapshot` por objetivo do período.
- Telas de períodos revisados exibem o **snapshot**. Se o cálculo ao vivo divergir (por registros
  retroativos), a tela exibe um aviso "há N alterações posteriores à revisão", com a opção de **reabrir o
  período** e refazer o snapshot.
- Se a revisão não for concluída em `N` dias após o fim do período (padrão 7), o snapshot é gerado
  automaticamente (`auto_closed = true`) com outcome derivado do progresso:
  - 100% → `achieved`;
  - acima de 0 → `partial`;
  - 0 → `not_achieved`.

  O fechamento automático **não decide destinos**: os itens pendentes continuam nas tarefas.

## 6. Exemplos de referência (viram testes)

**E1 — Continuação com tarefas.** Objetivo de dez com 4 tarefas binárias. Em dez, concluo "Selecionar
projetos" e "Definir identidade".
- Dez: (1+1+0+0)/4 = **50%**.
- Na revisão, os 2 itens pendentes recebem o destino "continuar". Jan nasce com `continued_from_id`
  e 2 `GoalItem`s. Nenhuma tarefa é duplicada.
- Em 01/jan, jan = (0+0)/2 = **0%**. O acumulado da cadeia = 2/4 = **50%**.
- Concluo "Desenvolver site" em 10/jan: jan = 1/2 = **50%**, acumulado = 3/4 = **75%**.
- Snapshot de dez continua 50%.

**E2 — Quantitativo.** Tarefa "Assistir 20 aulas". Entries em dez somam 12.
- Ao continuar em jan, o compromisso padrão é 20 − 12 = 8.
- 3 aulas em jan: acumulado = 15/20 = **75%**; jan = 3/8 = **37,5%**.

**E3 — Compromisso editado.** Mesmo caso de E2, com compromisso de jan editado para 5.
- 3 aulas: 3/5 = **60%**.
- 6 aulas: bruto 120%, agregado **100%**. A tarefa continua aberta (acumulado 18/20).

**E4 — Subtarefas no meio do mês.** Tarefa com subtarefas A, B (concluídas em dez), C e D (abertas).
Vinculada a jan.
- Denominador inicial = 2.
- 10/jan, crio E: denominador 3.
- 15/jan, cancelo D: denominador 2.
- 20/jan, concluo C: progresso = 1/2 = **50%**.

**E5 — Retroativo em mês revisado** (alternativa a E1, sem a conclusão de 10/jan).
- Situação: dez revisado com snapshot 50% (E1). Em 05/jan marco "Desenvolver site" como concluída com
  `completed_day = 28/dez`.
- Dez ao vivo = 75%, mas a tela mostra o snapshot de 50% e um aviso de divergência.
- Em jan, o item é "concluído antes do período" e excluído: jan = 0/1 = **0%** (só resta "Publicar site").
- Acumulado = 3/4 = 75%.

**E6 — Meta de tracker alterada.** Tracker "Frutas" (`number`, `sum`).
- Meta `daily_goal = 3` desde 01/jan. Nova versão com `daily_goal = 2` desde 16/jan.
- 10/jan, valor 2 → **não cumprido** (meta 3).
- 20/jan, valor 2 → **cumprido** (meta 2).
- O dia 10 não é reavaliado.

**E7 — Pulado × zero × sem registro.** Tracker diário booleano, semana de 7 dias:
- 4 dias `value`, 1 dia `zero`, 1 dia `skipped`, 1 dia sem registro.
- Elegíveis = 7 − 1 = 6; aderência = 4/6 = **66,7%**; taxa de registro = 6/7 = **85,7%**.
- Para "Frutas" (numérico) com 3, 2, 0, (vazio), 3: média = (3+2+0+3)/4 = **2,0**.

**E8 — Virada do dia.** `day_start = 04:00`, fuso `America/Sao_Paulo`.
- Registro às 01:30 de 03/mar → `day = 2026-03-02`.
- Registro às 04:00 de 03/mar → `day = 2026-03-03`.

**E9 — Ritmo.** Meta 30 aulas, período de 30 dias. No dia 15 (decorridos = 15), realizei 9.
- Esperado = **15 (50%)**; real = **30%**.
- Ritmo atual = **0,6/dia**; necessário = 21/15 = **1,4/dia**.
- Previsão = 9 + 0,6 × 15 = **18 aulas**.
- Data estimada = hoje + ceil(21/0,6) = hoje + 35 dias.

**E10 — Objetivo misto.** "Desenvolver conversação" (jan, 31 dias):
- "Encontrar parceiro" concluído → 1.
- "10 aulas", com 6 em jan → 0,6.
- "Praticar diariamente", com compromisso de 25 dias e 20 cumpridos → 0,8.
- Objetivo = (1 + 0,6 + 0,8)/3 = **80%**.

## 7. Fluxo de fechamento (dados)

1. `PeriodReview` criado como `draft` na primeira abertura. As decisões ficam em `draft_data` e
   **nada é aplicado** até a conclusão.
2. Na conclusão, uma única operação atômica (D1 `batch`):
   - grava outcomes;
   - aplica destinos: cria/atualiza `Goal`s planejados, `GoalItem`s com compromisso padrão e cancela tarefas;
   - grava os `GoalSnapshot`s;
   - grava o `ActivityLog`;
   - marca a revisão como `completed`.
3. Reabrir um período: `PeriodReview` volta a `draft` e os snapshots antigos são mantidos até a nova
   conclusão. Destinos já aplicados **não** são desfeitos automaticamente.

## 8. Questões em aberto
- Progresso de objetivos anuais: agregar os mensais ou só os itens próprios (§5.5)?
- Previsão para tarefas de conclusão: mantida fora do MVP.
- Períodos personalizados: modelo previsto (`custom`), sem interface no MVP.
- Recorrência de tarefas com subtarefas (checklists repetidas): fora do MVP.
- **Item vinculado no meio do período**: eventos do período anteriores à vinculação contam?
  *Implementado: sim, a janela é sempre o período inteiro.* Ex.: criar em 15/jan o objetivo "ler 200
  páginas", tendo lido 50 páginas entre 1 e 14/jan, conta as 50. Revisar se isso não refletir o uso real.
- **Tela Tarefas (proposta, TAREFAS.md §9)**: o usuário escolheu 5 status persistidos para tarefas
  (`todo`, `doing`, `paused`, `done`, `cancelled`), prioridade numérica 0–4 ou vazia (tarefas e objetivos,
  independentes) e no máximo um objetivo mensal por tarefa em cada período. Não implementado: entra no modelo
  só depois da tela validada, com exemplos e testes.
- **Status de tarefa com subtarefas (proposta, TAREFAS.md)**: derivado das subtarefas, sem edição direta.
  Regra, ignorando as canceladas: todas canceladas → `cancelled`; todas as demais `done` → `done`; alguma
  `doing` → `doing`; alguma `paused` → `paused`; alguma `done` e o resto `todo` → `doing`; senão → `todo`.
  Exemplos: (`done`, `done`, `todo`) → `doing`; (`done`, `cancelled`) → `done`; (`paused`, `todo`) → `paused`;
  (`todo`, `todo`) → `todo`. Não implementado; ganha teste quando entrar no modelo. Objetivos mensais não
  aparecem como linha na tela Tarefas, então a dúvida sobre o status do objetivo saiu de lá.
- **Área da subtarefa (decisão do usuário, TAREFAS.md)**: a subtarefa fica na área da tarefa-mãe; trocar a área
  da mãe leva as subtarefas junto. A área é opcional ("Sem área"). Ex.: mãe em Finanças com 3 subtarefas → mudar
  para Organização deixa as 4 em Organização. Mover uma tarefa para outra mãe (8d) faz ela assumir a área da nova
  mãe; só há dois níveis, então tarefa com subtarefas não pode ser movida para dentro de outra. Ex.: subtarefa de
  Saúde movida para mãe em Estudos → Estudos. Não implementado; ganha teste quando entrar no modelo.
- **Sem ordem manual (decisão do usuário, TAREFAS.md §8, 8d)**: não existe posição guardada para tarefas nem
  subtarefas; a ordem vem sempre do critério da lista (prioridade, prazo, antiguidade).
- **Estimativa com unidade (decisão do usuário, TAREFAS.md §9)**: número + unidade (minuto, hora, dia, semana,
  mês), guardados como escritos, sem conversão ("1 dia" pode ser de trabalho ou corrido). Rápida = marcada à mão
  **ou** estimativa em minutos/horas que some até o limite (inicial 15 min); dia, semana e mês nunca contam como
  rápida. Ex.: 10 min → rápida; 15 min → rápida; 1 h → não; 0,25 h → rápida; 1 dia → não.
- **Criação rápida herda o contexto (aprovado na tela, TAREFAS.md §8, 8b)**: um único valor filtrado de área,
  objetivo, prioridade ou status pendente vira propriedade da tarefa nova; em Rápidas nasce rápida; em Prazos
  exige prazo; em Principais sem prioridade filtrada nasce com o nível mais brando dos configurados. Ex.:
  Principais com níveis {0, 1} e filtro de área Saúde → área Saúde, prioridade 1. Filtro de área {Saúde,
  Estudos} → área vazia (mais de um valor não herda). A tarefa criada continua visível até trocar de
  visualização, mesmo que os filtros a escondam.
