# PROPOSTA — planejamento, Hoje, Semana, Tarefas e áreas

> **Status: em validação com o usuário.** Nada daqui está implementado no schema, no domínio ou na API.
> Depois de validado, o conteúdo vai para PRODUCT.md, DOMAIN.md e ARCHITECTURE.md, e este arquivo sai.
>
> **Início decidido e no app (2026-12-22)**: as §§3 e 4 abaixo são o histórico. Valem o DOMAIN §5.9 (regras) e o
> ANALISE_USUARIO "Rodada 6" (tela). A ordem da navegação é Início, Tarefas, Hábitos, Mês, Revisão.
>
> Protótipo interativo com os componentes reais do geg-design:
> <https://claude.ai/artifact/9nW5o63XCwciNy4dq5Cjrd> (abas Hoje, Semana, Tarefas e "Áreas e cores").

## 1. Ideia central

Um app que ajuda a planejar a vida **sem exigir que toda a vida esteja planejada**.

- **Tarefas** é a fonte permanente: toda tarefa vive lá.
- **Hoje** e **Semana** são recortes dela, nunca cópias.
- Uma tarefa pode estar em qualquer **nível de planejamento**:
  1. sem plano;
  2. semana (`planned_week`);
  3. dia (`planned_date`);
  4. horário (futuro, `TimeBlock`; ver ROADMAP, "Futuro: planejamento e tempo").

  Ela pode entrar direto em qualquer nível, sem passar pelos anteriores.
- **Prioridade**, **prazo** e **planejamento** são independentes:
  - prioridade diz o que importa;
  - prazo diz a data limite real;
  - planejamento diz quando pretendo fazer.

## 2. Navegação

Cinco destinos, iguais no celular (`NavegacaoInferior`) e no desktop (`Lateral`):

| Destino | Responsabilidade |
|---|---|
| **Início** | `Segmentado` **Hoje / Semana**: executar o dia e distribuir a semana |
| **Tarefas** | Repositório permanente: busca, filtros, edição, planejar |
| **Mês** | Objetivos do mês, ritmo, rascunho do próximo mês |
| **Hábitos** | Consistência, histórico, heatmaps |
| **Revisão** | Fechamento mensal, estatísticas e comparações |

- **Configurações e Áreas** abrem pelo ícone de engrenagem no cabeçalho, fora da navegação.
- **Hoje e Semana dividem um destino** porque respondem à mesma pergunta ("o que faço agora / nesta semana")
  em escalas diferentes.
- **Tarefas fica separado** porque é a fonte, não um recorte.
- **No desktop**, Início abre direto a Semana em colunas, com o dia de hoje destacado.

Isso consolida as páginas do PRODUCT §9: Objetivos e Planejamento mensal vão para Mês, Trackers para Hábitos,
Estatísticas e Fechamento para Revisão.

## 3. Hoje

### 3.1 Grupos e deduplicação

Cada tarefa aparece **uma vez**, no primeiro grupo cuja regra casar, em ordem:

| # | Grupo | Regra | Conta no dia? |
|---|---|---|---|
| 1 | Atrasadas | aberta e `deadline < hoje` | não* |
| 2 | Tem prazo hoje | `deadline = hoje` | sim |
| 3 | Planejei para hoje | `planned_date = hoje` | sim |
| 4 | Próximos prazos | `deadline` em 1–7 dias | não |
| 5 | Aviso "ficaram de dias anteriores" | aberta e `planned_date < hoje` | não |
| 6 | Se sobrar tempo | sugestões entre as candidatas (§3.3) | não |

\* Uma atrasada que também está planejada para hoje conta, porque o plano do dia a inclui.

- **Candidatas a sugestão**: abertas, sem dia, e sem semana ou com a semana atual.
- **Próximos prazos** é uma lista compacta, recolhível:
  - rótulos "amanhã", "em 2 dias", "em 3 dias", depois "qui, 17";
  - mostra 3, com "Mais N";
  - o protótipo testa duas posições: **depois dos compromissos do dia** ou **em pílulas no topo**.
- **O aviso "N tarefas ficaram de dias anteriores"** abre uma folha para replanejar cada uma (Hoje / Esta
  semana / Sem plano). Elas não voltam para o Hoje sozinhas.

### 3.2 Contagem do dia

```
contadas = tarefas com deadline = hoje ∪ tarefas com planned_date = hoje   (cada uma uma vez)
placar   = (contadas feitas + hábitos feitos) de (contadas + hábitos do dia)
extras   = tarefas concluídas hoje que não estão em contadas
```

Uma sugestão concluída aparece como "+1 extra" e não muda o denominador. Atrasadas, próximos prazos e
sugestões não pesam no dia.

**Exemplo** (dados do protótipo):

- "Tem prazo hoje": Rocha, que também está planejada hoje, e resenha.
- Planejadas hoje: PR, Sapiens, reserva (feita) e vó.
- `contadas` = 6 tarefas; com 4 hábitos (1 feito), o placar é **2 de 10**.
- Concluir "Revisar PR" leva o placar a 3 de 10.
- Concluir a sugestão "Atualizar portfólio" deixa 3 de 10 com **+1 extra**.

### 3.3 Sugestões "Se sobrar tempo"

São deterministas e explicáveis:

```
pontos = peso(prioridade) × 2                     (alta 3 · média 2 · baixa 1 · nenhuma 0)
       + (deadline em ≤ 14 dias ? (14 − dias) / 2 : 0)
       + min(dias desde a criação / 14, 3)
       + (no foco da semana ? 2 : 0)
desempate: mais antiga primeiro
```

- **Exibição**: 3 por vez. "Outras sugestões" avança para as próximas 3 e volta ao início no fim.
- **Explicação**: cada linha mostra os dois fatores que mais pesaram ("prioridade alta · parada há 6
  semanas").
- **"Todas as tarefas · N"** leva ao repositório.

**Exemplo**: a tarefa "Atualizar portfólio" tem prioridade alta, foi criada há 45 dias, está no foco da semana
e não tem prazo.

- Os pontos somam 6 + 3 + 2 = **11**: prioridade 3 × 2 = 6, idade min(45/14, 3) = 3, foco 2.
- Motivo: "prioridade alta · parada há 6 semanas".

### 3.4 Prioridade

- **Marcador antes do título**: `!!` para alta e `!` para média; baixa e nenhuma não têm marcador.
- **Leitores de tela** recebem o texto "prioridade alta" ou "prioridade média".
- **Ordenação**: dentro de cada grupo, por prioridade, depois por data.
- **Sem grupo próprio** no Hoje.

### 3.5 Hierarquia visual (duas alternativas no protótipo)

- **A · Ícone e peso**:
  - cada grupo tem um ícone num círculo (alert, timer, calendário, folha);
  - o peso do título cai de prazo (800) para "se sobrar tempo" (600, `texto-2`);
  - há um fio semântico de 2 px só nos grupos de prazo.
- **B · Fundo discreto**:
  - prazo e atrasadas ficam em faixas `aviso-suave` / `erro-suave`, misturadas ao fundo;
  - "se sobrar tempo" fica numa bandeja `neutro-tonal`, com linhas mais baixas.

Nenhuma das duas usa cartão com sombra.

## 4. Semana

Na Semana o foco é **selecionar e distribuir**, não executar. A semana começa no **domingo**; a chave é o
domingo (`YYYY-MM-DD`), e o rótulo é o intervalo ("13–19 dez").

1. **Cabeçalho**: setas para semana anterior e próxima, placar "X de Y planejadas feitas", onda e número de
   prazos.
2. **Faixa de 7 dias** (D S T Q Q S S):
   - pontos para as planejadas e losango para prazo;
   - hoje marcado;
   - tocar num dia filtra a distribuição.
3. **Foco da semana**:
   - tarefas com `planned_week` e sem dia;
   - cada uma tem um menu para escolher o dia;
   - **"Escolher do repositório"** abre uma folha com busca e os filtros Prioritárias e Com prazo.
4. **Prazos da semana**:
   - cronológica e independente do planejamento;
   - inclui atrasadas;
   - cada prazo diz onde está planejado ou "sem plano".
5. **Por dia**: tarefas distribuídas, recolhíveis por dia.
6. **Objetivos que pedem atenção**:
   - objetivos abaixo do ritmo esperado;
   - mostram quantas tarefas ligadas a eles estão na semana, ou "nenhuma tarefa na semana";
   - só leitura: não reorganiza nada.

**Desktop**:

- coluna da esquerda com foco, prazos e objetivos;
- 7 colunas de dias, cada uma com os prazos (losango) e os cartões planejados;
- abaixo, "Planejadas por área" (contagem; vira horas quando houver estimativas).

Mover de dia é por menu; arrastar fica para o time blocking.

## 5. Tarefas (repositório)

> **Substituída por [TAREFAS.md](TAREFAS.md)**, que redefine a tela componente a componente. O texto abaixo
> fica como histórico.

- **Mobile**:
  - busca;
  - chips de visão com contagem: Todas · Prioritárias · Com prazo · Sem plano;
  - menu de ordem (prioridade, prazo, antigas, recentes) e de agrupar por área;
  - linhas com caixa, prioridade, título em até 2 linhas, meta (prazo relativo · plano) e menu com o
    planejamento relativo e "Detalhes e propriedades".
- **Desktop**:
  - tabela tipo database agrupada por área, com ordenação nas colunas e o mesmo filtro;
  - colunas: concluir, tarefa, (área sem agrupamento), prioridade, prazo, planejamento, objetivo, criada, e
    data alvo oculta;
  - painel lateral de detalhe editável. Com o painel aberto, as colunas Objetivo e Criada saem para o título
    ter espaço.
- **Detalhe**:
  - título, área, prioridade, prazo, planejamento;
  - "Mais propriedades": data alvo e objetivo.
- **Data alvo** continua no modelo, discreta: só no detalhe e como coluna oculta. Não aparece em Hoje nem na
  Semana.

## 6. Áreas e os três sistemas de cor

"Área" é o nome de produto para `category`. O código continua `category`.

| Sistema | Cores | Onde aparece |
|---|---|---|
| 1. App | primária `#A36031` / marca `#D98242` | ações, progresso, onda, "feito" |
| 2. Áreas | paleta do Notion ou `#hex` livre | ícone em círculo suave, tag tingida, série de gráfico, fio do cartão na Semana |
| 3. Estados | `erro`, `aviso` do DS | atrasada, prazo hoje; sempre com texto e ícone |

**Regras de convivência**:

- área nunca é fundo de linha nem cor de texto de estado;
- concluir usa a marca, não verde;
- o vermelho de área (círculo com ícone) tem forma diferente do vermelho de atraso (texto + ícone `alert`).

**Tons das áreas**:

- O app usa só o **matiz** (OKLCH) da cor escolhida, com croma limitado a 0,13, e gera três tons por tema:
  - `suave`, para o fundo do círculo e da tag;
  - `forte` (ícone), ≥ 3:1 sobre a superfície e sobre o suave;
  - `texto`, ≥ 4,5:1.
- A luminosidade é ajustada até passar.
- No protótipo, as 7 áreas passam nos dois temas:
  - claro: ícone 3,2–3,6 e texto 5,4–5,9;
  - escuro: ícone 3,9–4,2 e texto 5,7–6,0.

Paleta do Notion usada como base:

| Cor | Hex |
|---|---|
| padrão | `#787774` |
| cinza | `#9B9A97` |
| marrom | `#9F6B53` |
| laranja | `#D9730D` |
| amarelo | `#CB912F` |
| verde | `#448361` |
| azul | `#337EA9` |
| roxo | `#9065B0` |
| rosa | `#C14C8A` |
| vermelho | `#D44C47` |

Hábitos e objetivos herdam a área pelo `category_id` que já têm.

## 7. Mudanças no modelo de dados

`tasks.planned_week`, a regra de planejar e `users.week_start` estão implementados (DOMAIN E16, `packages/domain/src/week.ts`).
O resto da tabela segue com a validação desta proposta.

| Mudança | Detalhe |
|---|---|
| `tasks.planned_week?` | `YYYY-MM-DD` do **domingo** da semana. Preenchido só quando não há `planned_date`; com dia, a semana é derivada. Índice `(user_id, planned_week)` |
| Planejar | Definir `planned_date` limpa `planned_week`; "só na semana" limpa `planned_date` |
| `users.week_start` | Padrão domingo (`0`). Guardado para não fixar a regra no código |
| `categories.color` | Chave da paleta Notion (`default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`) ou `#RRGGBB`; tons derivados no cliente |
| `categories.icon` | Nome de ícone do DS (`folder`, `book`, `heart`…) |
| `tasks.target_date` | Mantida, sem mudança de regra |
| Domínio (`packages/domain`) | `weekOf(day, weekStart)`, `todayBuckets(tasks, today)` (grupos e contagem do §3), `suggestTasks(tasks, today, n, page)` com motivo; cada regra com exemplo no DOMAIN §6 e teste |
| Futuro, não agora | `TimeBlock`, `tasks.estimate_minutes?`, disponibilidade semanal, `CalendarLink` (ROADMAP, "Futuro") |

Nenhuma dessas mudanças cria coluna de progresso. O placar do dia e da semana continua derivado.

## 8. Questões em aberto

> **Rodada 1 no app (2026-12-17)**: a tela Início foi montada com o código real do app
> (`apps/web/src/tela/inicio/`, regras em `grupos.ts` com testes) e as alternativas das questões 1 e 2 lado a
> lado em `prototipos/demos/inicio/`. Adaptações: a prioridade é 0–4 (peso na sugestão = 4 − nível);
> no computador as sete colunas de dias ficam no topo e foco, prazos e objetivos embaixo (em vez de uma coluna à
> esquerda), porque com a lateral do app as colunas ficavam estreitas demais; o placar ainda não tem hábitos
> (etapa 4) nem objetivos (etapa 5).
>
> As questões 4 e 5 também ficaram comparáveis na página, como interruptores (`montarHoje(linhas,
> { atrasadasContam, pesoFoco })`, testados nos dois sentidos). O padrão segue a proposta: atrasada sem plano fora
> do placar e foco +2.

> **Rodada 2 (2026-12-22)**, a partir da análise do usuário (ANALISE_USUARIO §3c). O que mudou, e vale sobre as
> seções 3 e 4:
> - o Início abre sempre em **Hoje**; tocar no nome da tarefa abre o detalhe da tela Tarefas;
> - o **placar** some sem nada planejado; as concluídas fora do plano ganham rótulo ("+1 feita fora do plano");
> - a sugestão não repete a prioridade no motivo e, sem o que dizer, fica sem motivo;
> - "Vence em breve" (1 a 7 dias) vem **por data**: em 2 dias antes de em 6 dias, qualquer que seja a prioridade;
> - Semana: marcas com legenda (ponto = planejada, bandeira = prazo, anel = ideal até, barra = agenda); **Prazos**
>   agrupados por dia, com "Depois desta semana" (14 dias depois do fim dela); **Demoradas**: estimativa de 2 h ou
>   mais e sem dia (90 min → não; 120 min → sim); "Separar tarefas" põe na semana o que não tem plano;
> - objetivos (itens abaixo do ritmo, até 3) e agenda só na demonstração, até existirem na API. Eles não entram no
>   placar.
>
> **Rodada 3 (2026-12-22)**, depois da resposta do usuário ("tacar tudo em listas" não serve; título com menu e
> palavras com cobrinha descartados; nomes ruins; objetivos misturados, mas não só somados; mostrar o que foi cumprido):
> - **O dia é um só**: vencidas, vencem hoje, planejadas e itens de objetivo na mesma lista, sem títulos de grupo. O
>   motivo fica na linha ("Venceu há 2 dias", "Vence hoje"). Ordem: primeiro o que tem prazo vencido ou de hoje; depois
>   planejadas e objetivos pela prioridade. Ex.: objetivo de prioridade 1 vem antes de uma planejada de prioridade 2; no
>   empate, a tarefa vem antes;
> - objetivos no dia: só itens abaixo do ritmo, no máximo 3; registrar leva o item para "Feito hoje";
> - **Feito hoje**: tudo o que foi concluído no dia, planejado ou não. O placar conta só o planejado. Substitui o "+1";
> - **Tenho um tempo livre**: filtra as sugestões pela estimativa (15 min, 30 min, 1 h, qualquer). Ex.: com 30 min, uma
>   tarefa de 30 min aparece e uma de 45 min não; sem estimativa, só em "Qualquer" (ou se marcada como rápida). "Fazer
>   hoje" planeja para hoje;
> - **Nos próximos dias**: prazos de 1 a 7 dias, agrupados por dia. A agenda do dia fica ao lado da data;
> - Semana: "Falta escolher o dia" junta o que foi separado e as demoradas (2 h ou mais);
> - sem nada para hoje, uma frase: "Nada planejado para hoje." ou "Tudo feito por hoje.".
>
> Em aberto na demonstração: o dia (D1 lista única, no app × D2 uma de cada vez × D3 dois níveis) e a navegação (S1 abas
> na altura das de Tarefas, no app × S2 os dias da semana são a navegação). As questões 4 e 5 seguem no padrão.

1. **Hierarquia do Hoje**: A (ícone e peso) ou B (fundo discreto)?
2. **Próximos prazos**: depois dos compromissos do dia ou no topo?
3. **Etapa "Semana" no MVP** (ROADMAP): entra antes do MVP em uso ou logo depois?
4. **Atrasada não planejada para hoje**: fica fora da contagem (proposta atual) ou conta?
5. **Sugestões**: os pesos da fórmula estão bons, ou o "foco da semana" deve pesar mais que +2?
6. **Hábitos no placar do dia**: continuam somando ao denominador junto com as tarefas?
