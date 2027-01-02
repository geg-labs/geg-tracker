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
`id`, `name`, `timezone` (IANA), `day_start` (`HH:MM`), `week_start` (0 = domingo, padrão), `password_hash`,
`password_salt`, `password_iterations`, `preferences` (JSON de exibição; chaves e padrões em
`packages/schemas/src/preferences.ts`; ausente = padrão).

### Category
`id`, `parent_id?`, `name`, `color?`, `icon?`, `sort_order`, `archived_at?`. Nome de produto: **área** (o código
continua `category`).
Árvore (adjacency list). A interface usa dois níveis. Estatísticas de uma categoria incluem as subcategorias.

### Task
| Campo | Notas |
|---|---|
| `title` | as notas ficam em `TaskNote` |
| `category_id?` | área; opcional ("Sem área"). Subtarefa sempre na área da mãe: trocar a da mãe leva as subtarefas |
| `priority?` | `0` Máxima · `1` Muito alta · `2` Alta · `3` Moderada · `4` Baixa; vazia = sem prioridade (ordenada depois do 4); na subtarefa, vazia = a da mãe (E34). Independente da prioridade do objetivo |
| `estimate_value?`, `estimate_unit?` | estimativa como foi escrita: número + `minute`/`hour`/`day`/`week`/`month`, sem conversão; os dois juntos ou nenhum. Vazia numa mãe = a soma das subtarefas (E35) |
| `leisure` | marcada para aparecer também em Pra mim (§5.14) |
| `sort_order?` | lugar da subtarefa entre as irmãs de mesma prioridade (E36); nulo = o da criação |
| `is_quick` | rápida marcada à mão (ver "Rápida" abaixo) |
| `kind` | `binary` (conclusão) ou `quantity` |
| `unit?`, `target?` | apenas `quantity`; meta pode ser nula (só acompanhar) |
| `parent_task_id?` | subtarefa, em **qualquer número de níveis**, sem ciclo; subtarefas são `binary` |
| `status` | `todo` / `doing` / `paused` / `done` / `cancelled` (pendente = os três primeiros). Com subtarefas, derivado delas (§4) |
| `completed_at?`, `completed_day?` | preenchidos ao concluir; `completed_day` editável (retroativo) |
| `cancelled_at?`, `cancelled_day?` | |
| `planned_date?` | dia em que pretendo fazer |
| `planned_week?` | semana em que pretendo fazer (dia em que ela começa), só quando não há `planned_date`; com dia, a semana é derivada |
| `target_date?` | "ideal até": data flexível, separada do prazo; nunca deixa a tarefa atrasada |
| `deadline?` | prazo obrigatório |
| `recurrence?` | regra (ver abaixo) |
| `archived_at?`, `deleted_at?` | |

- Uma tarefa `quantity` com meta é concluída automaticamente quando `soma(entries) ≥ target`
  (`completed_day` = dia do registro que atingiu a meta). Ela pode ser reaberta se a meta subir.
- "Fazendo" e "Parada" são status escolhidos pelo usuário (antes, "em andamento" era derivado). Na tarefa com
  subtarefas, o status é derivado delas (§4).
- **Rápida** = `is_quick` **ou** estimativa em minutos/horas até o limite do usuário (padrão 15 min); dia, semana e
  mês nunca contam (E12).
- **Planejar**: definir `planned_date` limpa `planned_week`; "só na semana" limpa `planned_date` (E16).
- **Hierarquia**: níveis ilimitados (decisão do usuário, 2026-12-21; antes eram dois). Mover uma tarefa leva as
  subtarefas dela, e todas assumem a área da nova mãe; ela só não entra em si mesma nem numa descendente (E15).
- **Herança e soma** (decisões do usuário, 2026-12-29), calculadas ao mostrar, nunca gravadas:
  - a subtarefa sem prioridade usa a da mãe mais próxima que tenha uma; escolher outra vale só para ela (E34);
  - a mãe sem estimativa mostra a soma das subtarefas, sem as canceladas; a que se escreve nela vale no lugar (E35).
- **Ordem das subtarefas** (2026-12-29): pela prioridade e, entre as de mesma prioridade, pelo lugar em que o usuário as arrastou; sem
  arrastar, pela criação (E36). Tarefas de primeiro nível não guardam posição: a ordem vem do critério da lista.
- Alterar o `target` não reescreve o passado; os compromissos já assumidos em `GoalItem` não mudam.

**Recorrência** (decisões do usuário, 2026-12-16 e 2026-12-17; E18–E25). `recurrence` =
`{ mode, freq, interval, weekdays?, monthDay?, dateRole, start, until?, count? }`:
- `mode`: `calendar` (dias fixos da regra) ou `after_done` (N unidades **depois da última vez feita**).
- `freq`: `day` / `week` / `month` / `year`, a cada `interval` (≥ 1). Semanal usa `weekdays` (padrão: o dia da
  semana de `start`), contando as semanas a partir da semana de `start`. Mensal usa `monthDay` (padrão: o dia de
  `start`); dia maior que o mês cai no último dia (31 → 28/29 em fevereiro). Anual em 29/fev cai em 28/fev nos
  anos comuns.
- `dateRole`: a data de cada vez é **prazo** (`deadline`: passou, fica atrasada) ou **dia planejado**
  (`planned`: passou, segue pendente sem atraso). Escolhida por tarefa.
- `start`: primeira vez possível e âncora do intervalo; `until`: última vez possível (inclusive).
- `count`: no máximo N vezes desde `start` (≥ 1). No calendário, só as N primeiras datas da regra; depois de feita,
  para quando houver N registros (feitas + puladas) desde `start`. Com `until`, vale o que acabar primeiro.
- **Título de cada vez**: o título da série é um modelo. `{Mês}` (nome do mês, minúsculo), `{Data}` (`dd/mm`),
  `{Ano}` (`yyyy`) e `{Semana}` ("semana N", semana ISO 8601) viram o valor da **data da vez**; variável
  desconhecida fica como está.

As vezes (ocorrências) são **virtuais**: calculadas da regra. Só o que o usuário faz com elas é gravado em
`TaskOccurrence` (`task_id`, `occurrence_day`, `status` `done`/`skipped`, `completed_day?`); desfazer apaga o
registro.
- **Pendentes** (o que a lista mostra): no calendário, as vezes que já passaram sem registro — elas **ficam
  atrasadas até o usuário concluir ou pular**, nunca viram "perdidas" sozinhas — mais a **vez atual** (a primeira
  em hoje ou depois sem registro). Depois de feita, só existe uma: a primeira é `start`; cada seguinte =
  `completed_day` da última feita (ou o dia da última pulada) + intervalo.
- A série nunca fica concluída: termina por `until` ou `count` ("Encerrar repetição" grava `until` = hoje), arquivando ou
  excluindo.
- **Mudar a regra** recomeça em hoje (`start` = hoje): as atrasadas da regra antiga deixam de aparecer (a
  interface avisa antes); os registros gravados ficam no histórico.
- Com recorrência, `deadline`, `planned_date` e `planned_week` da própria tarefa ficam vazios (a data vem de cada
  vez); a tarefa não tem mãe nem subtarefas (MVP). Status de uma vez: pendente, feita ou pulada; prioridade, área,
  estimativa e notas são da série.

### TaskNote
`task_id`, `type` (`note` / `reminder` / `idea` / `question` / `link`), `body`, `sort_order`, `deleted_at?`.
Notas da tarefa em blocos, na ordem em que o usuário as deixou. Substituem o antigo `tasks.description`.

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
| `kind` | `habit` (tela Hábitos) / `progress` (a contagem de um item de objetivo, ex.: "10 aulas") |
| `icon?`, `step?` | ícone próprio (vazio = o da área) e quanto cada toque registra |
| `color_scale?` | só no hábito com quantidade: cores dos dias, do menor para o maior valor (vazio = a da área). Cada dia cai num dos cinco quintos da meta do dia ou, sem meta, do dia mais forte. Meta de 10: 2 → 1ª cor, 3 → 2ª, 10 ou mais → 5ª. Não muda nenhuma conta |
| `archived_at?`, `deleted_at?` | trackers são permanentes; arquivar pausa |

### TrackerTarget (meta versionada)
`tracker_id`, `effective_from` (dia), `frequency`, `daily_goal?`, `period_goal?`.
- `frequency`:
  - `daily`;
  - `weekly_count` (N dias por semana);
  - `weekdays` (lista de dias);
  - `period_days` (N dias cumpridos no mês, em qualquer dia; é a meta dos hábitos no app);
  - `period_total` (meta acumulada no mês, ex.: 20 h).
- **Dia cumprido**: valor diário agregado ≥ `daily_goal`. Sem `daily_goal`, basta qualquer registro `value`.
- A meta vigente num dia é a de maior `effective_from` ≤ dia. Mudar a meta cria uma nova versão; dias
  anteriores continuam avaliados pela meta antiga.
- Tracker sem `TrackerTarget` = só acompanhamento (médias e tendências, sem aderência).
- **Pular um dia** não quebra a sequência, e a meta do mês continua a mesma (decisão do usuário, 2026-12-25).
- **Hábito "só anotar"** dentro de um objetivo só entra no progresso se tiver um total no mês; sem total, só aparece (idem, E30).
- **Primeiro mês**: criado no meio do mês, a meta vale para os dias que restam. No mês seguinte ela cresce para o mês inteiro (E29).

### Goal
| Campo | Notas |
|---|---|
| `title`, `description?`, `motivation?` | |
| `period_type`, `period_key` | `month` + `2026-01`, ou `year` + `2026` |
| `category_id?`, `priority?` | prioridade como a da tarefa (0–4 ou vazia), independente dela: não sobrescreve a das tarefas |
| `parent_goal_id?` | mensal derivado de anual |
| `sort_order?` | só no anual: lugar na ordem manual; vazio vai para o fim, na ordem em que nasceu. A lista é por prioridade ou manual (preferência `yearGoalOrder`) |
| `track_mode?` | só no anual: `number` (número a alcançar), `steps` (etapas em `goal_steps`) ou `direction` (rumo, sem conta) |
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
- **Meta para depois** (2026-12-31): a quantidade pode entrar sem número (`commitment` 0). Ela já aceita registros, mas só entra na média
  quando a meta for definida, e definir pela primeira vez não conta como ajuste. Ex.: hábito em 2 de 10 (20%) e "Livro 1" sem meta →
  objetivo em 20%; definida em 300 páginas, com 120 lidas (40%) → 30%.
- `sort_order?`: lugar do item no objetivo, para onde a pessoa arrastou; nulo = no fim, na ordem em que entrou. Objetivos (`goals`) e
  hábitos (`trackers`) guardam o seu do mesmo jeito.
- O compromisso é **editável** enquanto o período não foi revisado. `original_commitment` guarda o do começo ("ajustado de 10 para 6").
- `plan?`: os dias combinados para o item (`{ "2027-01-05": 2 }`). É intenção, não registro: nunca entra no progresso.
- Uma tarefa está em **no máximo um objetivo mensal por período** (decisão do usuário, E14), para a hierarquia da
  tela Tarefas nunca duplicar uma tarefa. Objetivos anuais não entram nessa regra.
- Uma tarefa pode estar em vários objetivos de períodos diferentes. Estatísticas globais e por
  categoria contam cada tarefa uma vez.

### PeriodReview
`period_type`, `period_key`, `status` (`draft` / `completed`), `current_step`, `draft_data` (JSON das decisões
ainda não aplicadas), `notes?`, `completed_at?`, `auto_closed` (bool).

`draft_data`, hoje: `areas` (como foi cada área: 1 mal, 2 normal, 3 bem), `ended` (objetivos que não seguem), `carried` (o que veio do
mês anterior: `rest`, só o que faltava, ou `same`, tudo de novo) e `decided` (o mês seguinte já foi decidido).
Na revisão do ano, `yearPlan` guarda o dia do plano inicial e a meta de cada objetivo naquele dia (§5.13).

### GoalSnapshot
`goal_id`, `review_id`, `period_progress`, `cumulative_progress`, `items` (JSON com o progresso por item:
numerador, denominador e valor), `outcome`, `created_at`. **Imutável**; só é substituído quando o período é
reaberto e revisado de novo.

### Lembrete
Um por tarefa (`tasks.reminder`) ou hábito (`trackers.reminder`), guardado nela; nulo = sem lembrete. Regras em §5.12.
- Tarefa: `{ on: planned | target | deadline, before, at }` (dias antes de uma data dela) ou `{ on: date, day, at }`.
- Hábito: `{ at, weekdays? }`.

### ActivityLog
`entity`, `entity_id`, `action`, `changes` (JSON), `at`. Registra alterações relevantes:
- mudanças de status;
- alterações de meta e de compromisso;
- datas retroativas;
- plano da tarefa (dia ou semana, antes e depois), base de §5.10;
- decisões de fechamento.

### Sessões e segurança
`Session` (`token_hash`, `expires_at`, `client`), `LoginAttempt` (`ip`, `at`, `success`).
Detalhes em [ARCHITECTURE.md](ARCHITECTURE.md).

## 4. Estados e transições

**Task**
```
todo ⇄ doing ⇄ paused          (livre entre os pendentes)
pendente ──concluir──▶ done ──reabrir──▶ todo
pendente ──cancelar──▶ cancelled ──reabrir──▶ todo
(qualquer) ──arquivar/desarquivar── (ortogonal ao status)
```
- Concluir grava `completed_at`/`completed_day`; cancelar grava `cancelled_at`/`cancelled_day`; reabrir limpa os
  dois.
- **Tarefa com subtarefas**: o status é **derivado** das subtarefas **diretas** e não se edita direto (E11). Com
  vários níveis, a mudança sobe nível a nível até o primeiro (E26). Ignorando as canceladas:
  todas canceladas → `cancelled`; todas as demais `done` → `done`; alguma `doing` → `doing`; alguma `paused` →
  `paused`; alguma `done` e o resto `todo` → `doing`; senão → `todo`.
  - O status derivado é **gravado** na mãe no mesmo `batch()` de toda mudança de subtarefa (criar, mudar status,
    mover, excluir), para filtrar e indexar.
  - Quando a mãe fica `done`, `completed_day` = dia da **última** subtarefa concluída, e ela **conta como uma tarefa
    concluída** nesse dia (decisão do usuário). Reabrir uma subtarefa volta a mãe a pendente e limpa a conclusão.
  - Para concluir ou cancelar tudo de uma vez, o usuário age nas subtarefas (seleção em lote).
  - Excluir ou mover uma subtarefa também recalcula a mãe. Ex.: subtarefas (`done` em 10/dez, `todo`) → excluir a
    `todo` deixa a mãe `done` em 10/dez; desfazer a exclusão volta a mãe a `doing`.
  - A área da subtarefa não muda sozinha: muda pela mãe. Numa ação em lote, a subtarefa cuja mãe também está
    selecionada segue a mãe.

**Goal**
```
planned ──início do período──▶ active ──revisão──▶ closed(outcome)
active/closed ──reabrir período──▶ active (snapshot será refeito)
```
Destinos de itens pendentes na revisão (independentes do outcome):
- **continuar no próximo mês**: cria (ou completa) o objetivo do mês seguinte com `continued_from_id`
  e novos `GoalItem`s, com compromisso padrão = restante;
- **adiar para o mês X**: o mesmo, mas como `planned` no mês X;
- **voltar à base geral**: nada é criado; a tarefa continua pendente, sem objetivo;
- **cancelar**: a tarefa passa a `cancelled`.

## 5. Regras de progresso

### 5.1 Progresso de um item no período
Só `done` conta como concluída; `cancelled` sai do denominador; `todo`, `doing` e `paused` são pendentes (E17).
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
Contam as **folhas**: as subtarefas, em qualquer nível, que não têm subtarefas. A que tem conta pelas dela, para
nada entrar duas vezes (E26). Entram no denominador as que, durante a janela `W`, estavam pendentes ou foram concluídas:
- criadas até o fim de `W`;
- **não** concluídas antes do início de `W`;
- **não** canceladas até o fim de `W`.

O numerador conta as concluídas dentro de `W`. Equivale a "pendentes no início de W + criadas durante W −
canceladas durante W". Uma subtarefa cancelada **depois** de `W` continua no denominador daquele período.
A janela é sempre a do período inteiro, mesmo que o item tenha sido vinculado no meio dele (ver §8).

### 5.3 Progresso do objetivo no período
Média ponderada (`weight`) do progresso dos itens aplicáveis. Pesos iguais por padrão.
Objetivo sem itens: progresso indefinido (exibido como "—").

### 5.4 Progresso acumulado
Calculado sobre a **cadeia** (`continued_from_id`), considerando a união dos itens de todos os elos e o
histórico completo de cada atividade, sem janela:
- tarefa binária: 0 ou 1;
- tarefa com subtarefas: folhas concluídas ÷ folhas não canceladas;
- tarefa quantitativa: `min(soma total / target, 1)`;
- trackers não entram no acumulado: são contínuos e não têm "conclusão".

### 5.5 Objetivos anuais
Se o anual tem itens próprios, o progresso dele é calculado pelos itens, com a janela do ano. Os mensais
derivados (`parent_goal_id`) são exibidos como resumo: N alcançados de M, por outcome. *Questão em aberto:
avaliar se o anual deve agregar o progresso dos mensais.* O protótipo da aba Ano (2026-12-24) segue a regra atual, sem agregar.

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

### 5.9 Onde a tarefa aparece no Início
Regra pura em `packages/domain/src/dayplan.ts` (`placeInDay`). Cada tarefa **aberta** entra em um lugar só, o
primeiro que casar:

| # | Lugar | Regra |
|---|---|---|
| 1 | Num dia à frente | `planned_date > hoje` (o plano manda: adiada, sai de hoje mesmo vencida) |
| 2 | Plano de hoje | `planned_date = hoje` |
| 3 | Vence hoje, fora do plano | `deadline = hoje` |
| 4 | Replanejar | `planned_date < hoje` |
| 5 | Semana, sem dia | `planned_week` ≥ semana atual; se o prazo é à frente, aparece no dia do prazo |
| 6 | Replanejar | `planned_week` passada, ou `deadline < hoje` sem plano |
| 7 | Num dia à frente | `deadline > hoje` |
| 8 | Nenhum | sem datas |

- **Tarefa que repete**: o dia da vez vem da regra. A vez de hoje está no plano de hoje, seja a data prazo ou dia
  planejado. A atrasada aparece em Replanejar e só pode ser feita ou pulada.
- **Progresso do dia** = concluídas do plano de hoje ÷ (abertas do plano + concluídas do plano). O que foi feito fora
  do plano aparece em Feitas e não muda a conta; canceladas e puladas não contam.
- **Dia sugerido** ao replanejar (`suggestDays`): na ordem da lista, o primeiro dia em que os minutos cabem. Hoje até
  4 h; os sete dias seguintes só até a metade, 2 h, para sobrar espaço. Não coube em nenhum: o último. Sem estimativa
  conta 15 min; rápida, 5; dias, semanas e meses contam 2 h.
- **Escolher o que fazer hoje** (`paraEscolher`, `diaEscolhido` em `tela/inicio/grupos.ts`): mostra **todas** as abertas, cada uma num
  grupo só: já em hoje, vence hoje, ficou para trás, "Se couber" (as da semana sem dia e as sem dia planejado, por pontos), amanhã,
  próximos dias (2 a 7) e mais para a frente. As que repetem só aparecem em hoje. Escolher é planejar para hoje, na hora;
  desmarcar devolve o dia que a tarefa tinha. Nada novo é gravado.
  - Os três primeiros grupos vêm abertos; os outros ficam recolhidos em "Outras tarefas", que já abre se nada vence hoje nem ficou para trás.
  - Abre sozinha enquanto nenhuma tarefa foi posta em hoje, aberta ou feita, e há algo nos grupos até "Se couber". As que repetem
    entram sozinhas e não contam.
  - Fechada, só volta a abrir sozinha no dia seguinte (lembrado no aparelho).
  - **E37.** Remédio que repete hoje, 1 que vence hoje, 1 vencida, 1 de ontem, 1 na semana, 8 sem dia, 1 mãe com 1 filha, 1 com prazo no
    sábado, 1 para amanhã, 1 para daqui a 5 dias, 1 para daqui a 20 e 1 para a semana que vem → 1 em hoje, 1 vence hoje, 2 para trás,
    12 em "Se couber" (a da semana primeiro), 1 amanhã, 1 nos próximos dias e 2 mais para a frente.

### 5.10 Como se planeja (Revisão)
Tudo sai das datas e do `ActivityLog` (ação `plan`: o dia ou a semana de antes e o de depois). Nenhum contador é salvo.
- **Adiada**: o plano foi para depois do dia que tinha, ou do fim da semana que tinha. Várias mudanças no mesmo dia valem uma, do plano que o
  dia encontrou ao que ele deixou. Não é adiar: antecipar, tirar a data, planejar pela primeira vez, trocar o dia pela mesma semana.
- **No plano do dia**: a tarefa planejada para o dia, mais a que saiu dele no próprio dia ou depois. Mudar antes de o dia chegar não conta. A vez
  de uma série conta no dia dela. Canceladas, puladas e as feitas antes ficam fora. **Feita** é só a que saiu no próprio dia. Hoje não entra.
- As mudanças são guardadas desde 26/12/2026; o plano dos dias anteriores não é conhecido.
- **Saldo da lista** no mês = criadas − concluídas − canceladas, contando as folhas (subtarefas, ou a tarefa sem elas) e sem as séries.
  Ex.: 40 criadas, 32 concluídas (80%), 2 canceladas → +6.
- **Parte adiada** = tarefas adiadas no mês ÷ tarefas com dia ou semana nele (o plano de agora ou um anterior), sem as séries. Ex.: 6 de 44 → 14%.
- **Passa de mês**: a cadeia `continued_from_id`. Ex.: outubro → novembro → dezembro = 3 meses.

### 5.11 Widgets do Android
Regra pura em `packages/domain/src/widgets.ts` (`widgetSummary`), com as mesmas contas das telas (um teste compara as duas).
- **Hoje**: as abertas planejadas para hoje ou que vencem hoje (§5.9, lugares 2 e 3), primeiro as que vencem hoje, depois
  as vencidas e o resto por prioridade. As feitas hoje que estavam nesse plano vêm no fim e entram em "x de y". As que
  ficaram para trás não aparecem.
- **Toque**: na tarefa, conclui ou reabre; com subtarefas, abre o app, porque o status vem delas. No hábito, fecha o dia
  ou soma o passo dele; com o dia já fechado, limpa. Na quantidade, soma o passo. Sem passo para somar, abre o app.
- Um toque dado num widget que ainda mostrava o dia anterior **não registra nada**: só atualiza o widget.

### 5.12 Lembretes
Regra pura em `packages/domain/src/reminders.ts` (`upcomingReminders`). Nada sobre o aviso é gravado: a lista é calculada das
datas e dos registros, então mudar o prazo leva o aviso junto e concluir o tira.
- **Tarefa**: toca só enquanto pendente. Se a data de que ele conta sai da tarefa, o lembrete fica guardado e não toca.
- **Tarefa que repete**: vale para cada vez, contando da data dela; a vez feita ou pulada não toca.
- **Hábito**: toca nos dias escolhidos (padrão: todos), menos no dia já cumprido ou pulado. Com meta, o dia incompleto toca.
- A hora é a do fuso da pessoa, no **dia lógico**: 01:00 do dia 12 toca na madrugada do dia 13.
- **Botão do aviso** (Concluir, Feito): conta para o dia de que o aviso fala, mesmo que ele já tenha virado, e nunca registra o
  mesmo dia duas vezes. "Em 1 hora" só adia aquele aviso, no aparelho.
- Quem avisa é o app Android (ARCHITECTURE §8); o site só marca.

### 5.13 Plano do ano
O que se pretende em cada mês. É intenção, não registro: nunca entra no progresso. Regra pura em `packages/domain/src/yearplan.ts`.
- Cada linha de `goal_steps` é um **passo** (`title`) ou uma **parte do número** do objetivo (`amount`), com o mês em `month` (vazio: ainda
  sem mês). Pode não ter objetivo do ano: é só daquele mês, e aí tem área própria (`category_id`).
- **Vários meses de uma vez**: ao adicionar, o mesmo passo ou valor entra em cada mês marcado, um item por mês, que muda ou sai sozinho. O
  valor vale para cada mês, sem dividir, e soma ao que o mês já tem. Ex.: 20 km em jan e mar, com mar já em 10 → jan 20, mar 30.
- **Plano inicial**: ao guardar, cada linha com mês copia mês, valor e texto para `initial`, e a revisão do ano guarda o dia e as metas.
  Acontece uma vez e não muda mais. O que sai do plano depois fica marcado (`dropped`) e continua no inicial; o que entra depois é "novo".
- **Quanto já tem mês**: mês fechado conta o feito; os seguintes, o planejado; o de hoje, o maior dos dois (E38).
- **O que faltou num mês** aparece no mês seguinte, para passar para ele, dividir até dezembro (soma aos meses já planejados), diminuir a
  meta ou deixar como está (`settled`). O passo pode também ser marcado como feito.
- **Decidir o mês**: o planejado não vira objetivo do mês sozinho. Aceitar cria o objetivo do mês e o liga (`month_goal_id`), ou, se o mês
  já tem um objetivo do mesmo anual na mesma unidade, troca a meta dele e guarda a antiga. Ajustar muda o valor e aceita; descartar tira do
  plano. Excluir o objetivo do mês devolve o item para decidir.
- **Passo cumprido pelo mês**: fica feito quando o objetivo do mês que nasceu dele, ou o que o continuou, chega a 100%. É derivado, não
  gravado; `done_day` é só o que a pessoa marcou.
- A linha "Decidir <mês>" aparece no Início e em Objetivos **do dia 25** até o mês ser decidido, se houver objetivos no mês ou algo no plano.

### 5.14 Pra mim
Opcional (preferência `leisure`, desligada por padrão). Coisas que se quer fazer por gosto, sugeridas em Tempo livre, no Início. Regra pura em
`packages/domain/src/leisure.ts` (`leisureQueue`).

- Um item (`leisure_items`) tem nome, ícone, quanto leva (`minutes`; vazio cabe em qualquer tempo), se é de **uma vez só** (`once`) e o dia da
  última vez (`last_day`). Não tem meta, sequência nem histórico, e não entra em nenhuma conta: o dia só serve para variar as sugestões.
- **Ordem**: primeiro o que não se faz há mais tempo (nunca feito antes de todos); a cada três, um é dos que se fazem uma vez só. Empate: a
  ordem da lista (E39). Aparecem três por vez.
- **Fiz**: grava o dia de hoje e o item vai para o fim; o de uma vez só sai da lista.
- **Tarefa marcada** (`tasks.leisure`): continua uma tarefa como as outras e aparece também aqui enquanto está aberta, como as de uma vez só.
  Marcar a mãe traz as subtarefas abertas, não a mãe. Da que repete, só a vez que já chegou. Com um tempo escolhido, vale a mesma regra das
  tarefas que cabem (sem estimativa, não entra).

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
- 6 aulas: bruto 120%, agregado **100%**. A tarefa continua pendente (acumulado 18/20).

**E4 — Subtarefas no meio do mês.** Tarefa com subtarefas A, B (concluídas em dez), C e D (pendentes).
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

**E11 — Status da tarefa-mãe.** Subtarefas → status derivado da mãe:
- (`done`, `done`, `todo`) → `doing`; (`paused`, `todo`) → `paused`; (`doing`, `paused`) → `doing`;
  (`todo`, `todo`) → `todo`.
- (`done` em 04/jan, `done` em 09/jan, `cancelled`) → `done`, com `completed_day = 2026-01-09`.
- Todas canceladas → `cancelled`. Reabrir a de 09/jan → `doing` (a mãe volta a pendente).

**E12 — Rápida** (limite 15 min). 10 min → rápida; 15 min → rápida; 1 h → não; 0,25 h → rápida; 1 dia → não.
Marcada à mão → rápida, qualquer que seja a estimativa. Com limite 60 min, 1 h → rápida.

**E13 — Ordem de prioridade.** [–, 4, 0, 2] → [0, 2, 4, –].

**E14 — Um objetivo mensal por tarefa.** A tarefa está no objetivo "A" de jan/2026 e num objetivo anual de 2026.
- Vincular ao objetivo "B" de jan/2026 → recusado (conflito com "A").
- Vincular a um objetivo de fev/2026 ou a outro anual → permitido.

**E15 — Mover para dentro de outra tarefa.**
- Subtarefa de Saúde movida para uma mãe em Estudos → fica em Estudos.
- Tarefa com subtarefas → permitido, leva as dela; nova mãe que é subtarefa → permitido.
- Para dentro dela mesma ou de uma descendente (Viagem → Voo, que está em Viagem) → recusado.

**E16 — Semana planejada.** `week_start = 0` (domingo).
- Qua 16/dez/2026, Dom 13/dez e Sáb 19/dez → semana `2026-12-13`.
- Com `week_start = 1` (segunda): Dom 13/dez → `2026-12-07`; Qua 16/dez → `2026-12-14`.
- Planejar para 17/dez → `planned_date = 2026-12-17`, `planned_week` vazio (semana efetiva `2026-12-13`).
  "Só na semana" de 17/dez → `planned_week = 2026-12-13`, `planned_date` vazio.

**E17 — Progresso com os 5 status.** Objetivo de jan com 4 tarefas: `done` (10/jan), `doing`, `paused`,
`cancelled` (12/jan) → 1 de 3 = **33%**. A mesma regra vale para a barra de uma tarefa com subtarefas.

**E18 — Mensal no dia 31.** Início 31/jan, `monthDay = 31` → 31/jan, 28/fev, 31/mar, 30/abr. Anual com início
em 29/fev/2028 → 29/fev/2028, 28/fev/2029, 28/fev/2030.

**E19 — Semanal seg e qui, a cada 2 semanas.** Início seg 05/jan/2026, `week_start = 0` → 05, 08, 19, 22/jan,
02, 05/fev.

**E20 — Atrasadas acumulam.** Mensal no dia 5 (prazo), início 05/jan; janeiro feita; hoje 10/mar → pendentes
05/fev (atrasada), 05/mar (atrasada) e 05/abr (vez atual). Pular fevereiro tira ela da lista. Com a data como dia
planejado, nenhuma fica atrasada.

**E21 — Depois de feita.** A cada 3 meses, início 10/jan. Sem registro: a vez é 10/jan. Feita em 20/jan → próxima
20/abr. Pulada a de 20/abr → próxima 20/jul (conta do dia da vez pulada).

**E22 — Término.** Diária de 01 a 03/jan, nada feito, hoje 10/jan → 01, 02 e 03/jan atrasadas e nenhuma vez
futura.

**E23 — Mudar a regra.** Mensal no dia 5 desde 05/jan, nada feito, hoje 10/mar → 4 pendentes. Mudando a regra
hoje (`start` = 10/mar) → só 05/abr; o registro de janeiro continua no histórico.

**E24 — Número de vezes.** Mensal no dia 5 desde 05/out com `count` 3 → 05/out, 05/nov, 05/dez e nada depois.
Com `until` 30/nov, só 05/out e 05/nov. Depois de feita com `count` 2: uma feita e uma pulada → acabou.

**E25 — Título de cada vez.** "Pagar aluguel {Mês}" na vez de 05/01/2027 → "Pagar aluguel janeiro"; "Revisão
{Semana}" em 18/12/2026 → "Revisão semana 51"; "Fatura {Data}/{Ano}" em 07/03/2026 → "Fatura 07/03/2026";
01/01/2027 (sexta) é a semana 53 de 2026.

**E26 — Subtarefas em vários níveis.** Viagem › Destino (`done` em 04/jan) e Reservas › Voo (`done` em 09/jan),
Hotel (`todo`), Carro (`cancelled`).
- Folhas de Viagem: Destino, Voo, Hotel e Carro. Sem o cancelado, **2 de 3 = 67%** (Reservas não conta por si).
- Status: Reservas `doing`, então Viagem `doing`. Hotel concluído em 12/jan → Reservas e Viagem `done`, com
  `completed_day = 2026-01-12`. Reabrir o Hotel volta as duas a `doing`.

**E27 — Onde a tarefa aparece no Início.** Hoje 16/dez, semana de 13/dez.
- Planejada para 16/dez e vencida em 14/dez → plano de hoje. Planejada para 18/dez e vencida em 14/dez → dia 18.
- Vence em 16/dez, sem dia ou com o dia em 14/dez → vence hoje, fora do plano.
- Planejada para 15/dez, ou para a semana de 06/dez, ou vencida em 14/dez sem plano → replanejar.
- Vencida em 14/dez e levada para a semana de 13/dez → semana, sem dia. Só com prazo em 20/dez → dia 20.

**E28 — Dia sugerido.** Hoje já tem 200 min. Tarefas de 30, 60 e 90 min → hoje (230), amanhã (60) e o dia seguinte
(90 passaria de 120 amanhã). Uma de 300 min não cabe em nenhum dia → o último.

**E29 — Dias no mês (`period_days`).** Meta de 20 dias em dezembro (31 dias), 12 cumpridos → 12/20 = 60%. Meta de 40 num mês de 31 → vale
31. Hábito criado em 30/dez com meta 2 (os 2 dias que restam) → em janeiro, 2 × 31 ÷ 2 = 31 dias. Criado em 25/dez com meta 7 → 31.

**E30 — Hábito sem total num objetivo.** Objetivo com "10 aulas" (5 feitas) e o hábito "Caminhar", só anotar: sem total, 50%. Com total de
300 min e 150 anotados → (50% + 50%) ÷ 2 = 50%; com 300 anotados → 75%.

**E31 — Adiada e planejada no dia.** Planejada para 14/dez; no dia 14 vai para 16; no dia 18 vai para 20.
- Adiada **2 vezes**. Esteve no plano de 14, 16 e 20.
- Se a primeira mudança fosse no dia 12, também adiaria, mas ela não estaria no plano do dia 14.
- 21 tarefas em 3 dias, 12 feitas no próprio dia → 7 por dia no plano, 4 feitas, **57%**.

**E32 — Widgets do Android.** Hoje 26/dez.
- "Fatura" vence hoje, "Proposta" planejada para hoje, "Dentista" planejada e feita hoje, uma vencida em 20/dez sem plano
  → Fatura, Proposta e Dentista (feita): **1 de 3**. A vencida fica em Replanejar.
- Água, 8 copos por dia de 2 em 2, com 8 ontem e 2 + 2 hoje → hoje em **50%**, 1 de 20 dias no mês.
- "Correr 60 km" com 40 + 5 → **75%**; um toque em "+5" → 50 km, 83%.

**E33 — Lembretes.** Hoje segunda, 11/jan, 10:00.
- Prazo 14/jan, "um dia antes, 09:00" → toca 13/jan 09:00. Prazo passa a 20/jan → 19/jan. Concluída ou sem prazo → não toca.
- Num dia fixo, 12/jan às 01:00, com o dia virando às 04:00 → 13/jan 01:00.
- "Pagar" toda sexta, um dia antes → 14 e 21/jan. A vez de 15/jan feita → só 21/jan.
- "Ler", 30 páginas, segundas e quartas às 21:00: com 10 páginas hoje, ainda toca hoje; com 30, ou pulado, só na quarta.

**E34 — Prioridade da subtarefa.** Mudança (1) › Caixas (–), Pintura (3) › Tinta (–).
- Caixas → 1; Pintura → 3; Tinta → 3. A mãe passa a 0 → Caixas vira 0, as outras não mudam.

**E35 — Tempo da mãe.** Subtarefas de 45 min, 1 h, 45 min e uma cancelada de 2 h → 2 h 30 min.
- Com mais uma de 1 dia → 1 dia 2 h 30 min (dia não se converte). Escrever 3 h na mãe → 3 h.
- Rápida pela soma só com todas estimadas: 5 min + 5 min → rápida; 5 min + sem estimativa → não.

**E36 — Mudar de lugar.** Irmãs de mesma prioridade nas posições A 1000, B 2000, C 3000.
- C entre A e B → C 1500, as outras não mudam. A para o fim → A 4000. C para o começo → C 0.
- Sem espaço entre as vizinhas (A 1000, B 1000), C no meio → A 1000, C 2000, B 3000.

**E38 — Plano do ano.** Correr 400 km: 20, 30, 35, 30, 35, 35, 40, 40, 35, 40, 35, 25. Em maio, feitos 22, 31, 32, 18 e 14 até agora.
- Antes do ano: 400 com mês. Em maio: 103 feitos até abril + 285 planejados → 388, faltam 12. Com 41 já feitos em maio → 394.
- Dividir os 12 que faltaram em abril até dezembro: 2 a mais de maio a agosto, 1 a mais de setembro a dezembro.
- Só o primeiro trimestre planejado (85): os 315 restantes, nos 9 meses vazios → 35 em cada.

**E39 — Pra mim.** Hoje é 31/12. Ler (30 min, feito em 28/12), violão (30 min, 18/12), cozinhar (1 h, nunca), quebra-cabeça (livre, 1º/12);
de uma vez só: café novo (1 h) e playlist (15 min).
- Qualquer tempo → cozinhar, quebra-cabeça, **café novo**, violão, ler, **playlist**.
- Com 30 min → quebra-cabeça, violão, **playlist**, ler.
- Cozinhei hoje → quebra-cabeça, violão, **café novo**…; cozinhar vai para depois de ler.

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
- **Impacto de um objetivo na área**: comparação dos registros (hábitos ou horas) nos meses com e sem objetivo, mais uma pergunta ao
  fechar o mês (decidido em 2026-12-25). No app, cada área recebe mal, normal ou bem (`PeriodReview.draft_data.areas`).
- **Mudar o dia de uma vez só** de uma tarefa que repete: hoje só dá para fazer ou pular; mudar o dia muda a série.
- Progresso de objetivos anuais: agregar os mensais ou só os itens próprios (§5.5)? *No app: o mensal pode
  apontar para um anual, e só entra na conta o que tem a mesma unidade (311 km + 32 km = 343 de 400).*
- **Fechamento**: os meses passados são calculados na hora, a partir dos registros; `GoalSnapshot` ainda não é gravado (ROADMAP 8). Mudar um
  registro antigo muda o mês antigo. Confirmar a regra dos dias até fechar (§5.8) com o mês que "fecha sozinho" quando termina.
- **Tarefa sem data num objetivo**: conta no ideal de hoje como as outras, dividida pelo mês. Confirmar com o uso.
- Previsão para tarefas de conclusão: mantida fora do MVP.
- Períodos personalizados: modelo previsto (`custom`), sem interface no MVP.
- Recorrência de tarefas com subtarefas (checklists repetidas): fora do MVP.
- **Tarefa recorrente como item de objetivo** (etapa 5): contar as vezes feitas na janela contra as vezes da
  regra na janela? Decidir com o usuário ao implementar objetivos.
- **Item vinculado no meio do período**: eventos do período anteriores à vinculação contam?
  *Implementado: sim, a janela é sempre o período inteiro.* Ex.: criar em 15/jan o objetivo "ler 200
  páginas", tendo lido 50 páginas entre 1 e 14/jan, conta as 50. Revisar se isso não refletir o uso real.
- **Modelo da tela Tarefas (TAREFAS.md §9)**: implementado. Status de 5 estados, prioridade 0–4, status
  derivado da mãe (§4, E11), estimativa e rápida (E12), um objetivo mensal por tarefa (E14), área da subtarefa
  (E15), semana planejada (E16) e ordem (§3 Task) deixaram de ser questões em aberto.
- **Criação rápida herda o contexto (aprovado na tela, TAREFAS.md §8, 8b)**: um único valor filtrado de área,
  objetivo, prioridade ou status pendente vira propriedade da tarefa nova; em Rápidas nasce rápida; em Prazos
  exige prazo; em Principais sem prioridade filtrada nasce com o nível mais brando dos configurados. Ex.:
  Principais com níveis {0, 1} e filtro de área Saúde → área Saúde, prioridade 1. Filtro de área {Saúde,
  Estudos} → área vazia (mais de um valor não herda). A tarefa criada continua visível até trocar de
  visualização, mesmo que os filtros a escondam.
