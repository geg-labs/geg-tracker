# PRODUCT — geg-tracker

## 1. Visão

O geg-tracker é um sistema pessoal especializado em **planejamento, execução, acompanhamento e revisão de
objetivos**. Ele reúne o que funcionava no Notion (tabelas, filtros, relações) e no Google Sheets
(estatísticas, heatmaps, densidade de informação), mas é desenhado para uma metodologia específica:

- tarefas e trackers são **persistentes**;
- objetivos são **compromissos assumidos para um período**;
- a virada de mês é um momento de **revisão e decisão**, não de reorganização manual de dados.

Não é um clone do Notion nem um gerenciador genérico de produtividade. Uso inicial: uma pessoa.
A arquitetura deve permitir expansão (multiusuário) sem implementá-la agora.

## 2. Princípios

1. **Tarefas e trackers existem independentemente de períodos.** Mudar de mês não interrompe nada.
2. **Objetivos são compromissos de um período.** Um objetivo pode referenciar atividades existentes.
3. **Tudo que acumula é um registro datado.** Nenhum "valor atual" é armazenado; ele é calculado.
   Isso garante que realizações de um período nunca sejam contadas em outro (ver [DOMAIN.md](DOMAIN.md)).
4. **O histórico é preservado.** Períodos revisados geram snapshots congelados.
5. **O sistema ajuda a decidir.** Mostra ritmo, previsão e pendências; sugere, mas não decide sozinho.
6. **Os dados são do usuário.** Backup completo restaurável, JSON versionado, cópia automática diária.
7. **Sem burocracia.** Um objetivo simples ("ler 200 páginas no mês") se cria em um passo; a interface
   esconde a separação interna entre objetivo e atividade.
8. **Sem pontuação única da vida.** Estatísticas respeitam o contexto de cada categoria e tipo de atividade.

## 3. Tipos de atividade

| Tipo | Natureza | Exemplos | Entidade |
|---|---|---|---|
| **Conclusão** | Finita, binária ou por subtarefas | Organizar portfólio, comprar equipamento | `Task` (kind `binary`) |
| **Progresso quantitativo** | Finita, acumula até uma meta | Assistir 20 aulas, ler 200 páginas | `Task` (kind `quantity`) |
| **Registro recorrente** | Contínua, medida por janelas de tempo | Fio dental, 3 frutas/dia, horas de sono | `Tracker` |
| **Tarefa recorrente** | Obrigação que se repete, com data | Pagar fatura todo dia 5 | `Task` com regra de recorrência |

A distinção entre progresso quantitativo e registro recorrente é **finito × contínuo**: "estudar 50 horas"
é uma tarefa (termina); "registrar tempo de estudo" é um tracker (não termina). Por baixo, ambos usam o mesmo
mecanismo de registros (`Entry`), então gráficos e ritmo são compartilhados.

### Funcionalidades por tipo

**Tarefas (conclusão e quantitativas)**
- Título, descrição, categoria/subcategoria, prioridade, status (aberta / concluída / cancelada), arquivamento.
- Três datas opcionais e distintas:
  - **data planejada** — quando pretendo fazer (alimenta a página Hoje);
  - **data alvo** — estimativa flexível de término;
  - **prazo obrigatório** — limite rígido, compromisso externo.
- Subtarefas (níveis ilimitados); progresso binário ou calculado pelas subtarefas.
- Quantitativas: unidade personalizável, meta opcional, registro de incrementos, histórico, ritmo e previsão.
- Recorrência (diária, semanal em dias específicos, mensal, anual), em datas fixas ou **depois de feita** (ex.: trocar a escova 3 meses depois da última troca), com a data de cada vez como prazo ou como dia planejado, término por data ou número de vezes e **título automático** por vez ("Pagar aluguel {Mês}" → "Pagar aluguel dezembro"). As vezes são calculadas da regra; só as feitas e puladas são gravadas.
- Lembretes.
- Vínculo opcional com um ou mais objetivos.

**Trackers**
- Tipos de valor: booleano, número, duração (h:mm), escala 1–5; nota de texto opcional em qualquer registro.
- Frequência: diária, N vezes por semana, dias específicos, meta acumulada no período.
- Agregação diária configurável: soma (tempo de estudo, frutas) ou último valor (sono, peso).
- Metas versionadas por vigência — mudam sem recriar o tracker nem perder histórico.
- Estados de um dia: **valor**, **zero explícito**, **pulado** (descanso/doença; não conta na aderência)
  e **sem registro**.
- Registro retroativo, heatmaps, médias, tendências, taxa de aderência, lembretes.

## 4. Categorias

Hierárquicas (a interface trabalha com dois níveis: categoria e subcategoria), criadas pelo usuário,
sem categorias impostas. Servem para organização, filtros e estatísticas. Exemplo inicial sugerido:
Espiritual, Profissional, Acadêmico, Saúde, Relacionamento, Financeiro.

## 5. Objetivos

- **Anuais**: direções e resultados do ano. Podem originar mensais, sem obrigação de gerar um por mês.
- **Plano do ano**: o que se pretende em cada mês para cada anual. Nada entra no mês sozinho: chegando a hora, a pessoa aceita, ajusta ou
  descarta, e compara o ano com o plano inicial.
- **Mensais**: compromissos do mês, com título, descrição, **motivação** ("por que quero isso?"),
  categoria, prioridade, itens vinculados, progresso, status e resultado.
- Origem de um mensal: derivado de um anual, continuação de um mês anterior, ou espontâneo.
- Um objetivo pode combinar tipos de atividade. Ex.: *Melhorar meu inglês* (anual) →
  *Desenvolver conversação* (mensal) → encontrar parceiro (conclusão) + 10 aulas (quantitativo) +
  praticar diariamente (tracker).
- Para cada atividade vinculada o objetivo registra um **compromisso** do período
  (ex.: "das 8 aulas restantes, me comprometo com 5 este mês"). O padrão é o restante.
- Objetivos de meses futuros podem ser criados a qualquer momento como **planejados**.

**Pra mim** (opcional, desligado por padrão): uma lista do que a pessoa gosta de fazer, sugerida três por vez em Tempo livre, sem meta nem
cobrança. Uma tarefa pode ser marcada e aparecer lá também (DOMAIN §5.14).

## 6. Fechamento mensal (diferencial central)

Experiência guiada, salva como rascunho e retomável. O mês termina pelo calendário — os números ficam
corretos mesmo sem revisão; a revisão é uma pendência que aparece no app e, ao ser concluída, congela os
resultados (snapshot). Se não for feita em N dias, o snapshot é gerado automaticamente.

1. **Revisar o mês** — objetivos concluídos / parciais / não iniciados, tarefas realizadas, hábitos,
   planejado × realizado, conquistas e pendências.
2. **Resolver pendências** — para cada objetivo, registrar o **resultado** (alcançado, parcial,
   não alcançado, abandonado + nota) e, separadamente, o **destino** de cada item pendente
   (continuar no próximo mês, adiar para o mês X, voltar à base geral, cancelar).
   O sistema sugere, mas nada é transferido automaticamente. Encerrar um objetivo nunca exclui tarefas.
3. **Revisitar objetivos anuais** — progresso, negligenciados, a reconsiderar.
4. **Planejar o próximo mês** — partir do rascunho já existente do mês seguinte e adicionar
   continuações, derivações de anuais, novos objetivos, compromissos, prazos e metas de hábitos.

## 7. Ritmo e previsão

Para atividades quantitativas e trackers com meta: progresso atual, esperado até hoje, diferença, ritmo
médio, ritmo necessário, previsão no ritmo atual e data estimada de conclusão. Inicialmente lineares e
sempre apresentadas como **estimativas**. Para tarefas de conclusão, sem previsão no MVP (subtarefas têm
complexidades diferentes).

## 8. Estatísticas e histórico

Taxa de conclusão de objetivos, comparação entre meses/anos, tarefas concluídas, cumprimento de prazos
(separando **data alvo** — acurácia das estimativas — de **prazo obrigatório** — compromissos), tempo médio
de conclusão, transferências entre períodos, evolução por categoria, consistência de hábitos, heatmaps,
médias e tendências, planejado × cumprido, abandonos e cancelamentos.

## 9. Páginas

| Página | Foco |
|---|---|
| **Hoje** | Execução: tarefas planejadas para hoje e atrasadas, prazos próximos, registro rápido de hábitos, atividades em andamento, resumo dos objetivos ativos, criação rápida |
| **Tarefas** | Base geral: tabela, filtros, ordenação, busca, agrupamentos, subtarefas, edição rápida |
| **Objetivos** | Anuais e mensais, motivações, itens, progresso, ritmo, histórico da cadeia |
| **Trackers** | Hábitos e registros, registro rápido, histórico individual, heatmaps e gráficos |
| **Planejamento** | Planejamento anual/mensal, fechamento mensal, rascunhos de meses futuros |
| **Estatísticas** | Análises, comparação entre períodos, evolução |
| **Configurações** | Categorias, preferências (fuso, virada do dia), sessão, backups, importação |

**Desktop/web**: planejamento, tabelas, análises. **Mobile (Android)**: execução cotidiana, registros em
poucos toques. Todas as funcionalidades existem nas duas plataformas; a organização visual pode diferir.

## 10. Escopo

### MVP — objetivo: largar o Notion no próximo mês
- Tarefas (com subtarefas, três datas, recorrência) e categorias.
- Trackers com registros, metas, estado "pulado" e heatmap.
- Objetivos mensais (e anuais básicos) com itens, compromissos e progresso do período/acumulado.
- Página Hoje.
- Lembretes (push no Android).
- Backup JSON (download e restauração) + backup diário automático.
- Script pontual de importação dos dados do Notion/Sheets (CSV → JSON de backup).

### Logo após o MVP (antes do fim do primeiro mês de uso)
- Fechamento mensal completo com snapshots.

### Pós-MVP
- Estatísticas avançadas e previsões não lineares (ritmo recente, dias úteis).
- Revisão semanal leve; fechamento anual.
- Pesos de itens na interface; períodos personalizados.
- Visualizações salvas.
- Exportação CSV e Markdown (Obsidian).
- Suporte offline.
- Multiusuário.
