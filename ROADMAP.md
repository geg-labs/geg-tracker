# ROADMAP — geg-tracker

Desenvolvimento por etapas pequenas e utilizáveis. Cada etapa só termina quando o **critério de pronto** é
atendido e a documentação foi atualizada.

**Meta do MVP:** usar o app (no lugar do Notion) a partir do próximo mês, com o fechamento mensal pronto
antes do fim do primeiro mês de uso.

> ⚠️ **Dependência**: as etapas com interface (3+) dependem do design system do geg-labs (ver
> [DESIGN.md](DESIGN.md)). Até ele existir, avançar nas etapas 1–2 e nas partes de domínio/API das seguintes.
> Se o DS atrasar a ponto de ameaçar a meta do MVP, decidir com o usuário se vale a pena uma interface neutra
> provisória.

| # | Etapa | Escopo | Critério de pronto |
|---|---|---|---|
| 0 | **Refinamento e docs** ✅ | PRODUCT, DOMAIN, ARCHITECTURE, DESIGN, ROADMAP, AGENTS | Docs revisados pelo usuário |
| 1 | **Fundação** ✅ | Monorepo pnpm, TS strict, lint, CI; Worker Hono + D1 + Drizzle; schema inicial; auth (script de usuário, login, sessão, rate limit); D1 remoto provisionado; workflow de deploy | Login via API testado (testes + `wrangler dev`); CI verde. *Tela de login e Worker servindo assets ficam para a etapa 3* |
| 2 | **Motor de domínio** ✅ | `packages/domain`: dia lógico, janelas, progresso de itens/objetivos/acumulado, aderência, ritmo, snapshot | Todos os exemplos E1–E10 do DOMAIN §6 como testes passando |
| 3 | **Tarefas e categorias** | App web (`apps/web`, Vite + `@geg-labs/react`) servido pelo Worker; tela de login; áreas (2 níveis) e tarefas; subtarefas; três datas; status; arquivar; recorrência com ocorrências virtuais; tabela no computador + lista no celular. *Feito: modelo da tela Tarefas (TAREFAS §9); API de tarefas, áreas e preferências (ARCHITECTURE §4); **primeira entrega do app web** — login, tela Tarefas 1–8e com dados reais e sincronização otimista, Configurações com preferências salvas na conta, áreas nas Configurações (aprovadas por enquanto; talvez migrem para configurações gerais), demais destinos "Em breve"; **recorrência** (domínio E18–E25, editor Repetir aprovado, API com registros das vezes — ADR 24 —, sincronização e e2e, 2026-12-17). Falta: subáreas na interface; refinar a tela de login (pedido do usuário, 2026-12-17; rodadas 1–2 decididas: caixa no celular, dividida no computador com a cobrinha, só o glifo, botão pílula, erro de campo no campo, texto direto; rodada 3: celular centralizado, cobrinhas no botão (hover discreto, mexidinha no clique) e entrada A2 — as cobrinhas engrossam até cobrir a tela — decididos e no ar; em aberto em `prototipos/demos/login/` só o lugar dos erros sem campo, com N1, faixa acima do botão, como padrão; ícones do app em `apps/web/android-icons/`, favicon e manifest na web; Início e Mês no ar como provisórios — o Mês com dados de exemplo até a etapa 5; análise do usuário de 2026-12-21 em rodadas, ver ANALISE_USUARIO.md — rodada 1: cor principal, destaque e transição da navegação, Configurações gerais; rodada 2: login decidido; rodada 3: subtarefas em níveis ilimitados, áreas editadas no lugar com cor livre, detalhe mais neutro; rodada 4: Início com detalhe, lista única do dia, tempo livre e feito hoje; configurações gerais com prévias e voltar que diz o destino)* | Cadastro e conclusão de tarefas reais no web (navegador do computador e do celular) |
| 3b | **Android** | O mesmo build web num APK com Capacitor (ADR 21); sessão por Bearer no armazenamento seguro; base para os lembretes da etapa 6. **Abertura (splash) personalizada**, com a cara do GEG, no APK e no site instalado: decidida na demo `abertura`. *App montado pelo GitHub Actions (2026-12-26); instalado e assinado no mesmo dia. Dez widgets para a tela inicial (2026-12-27)* | APK instalado no celular, com login e a tela Tarefas funcionando |
| 4 | **Registros e trackers** ✅ | Entries; trackers com tipos/agregação/metas versionadas; pulado/zero; registro retroativo; heatmap SVG. *No ar em 2026-12-25: tela Hábitos (mês e ano), meta por dias ou total no mês, pular, dias passados, arquivar* | Hábitos atuais registrados diariamente; heatmap correto para E6–E8 |
| 5 | **Objetivos** ✅ | Mensais e anuais; itens com compromisso; objetivo simples em um passo; progresso do período e acumulado; objetivos planejados de meses futuros. *No ar em 2026-12-25: tela Objetivos (Progresso, Análise, Mês seguinte e Anual) e Revisão, com os dados da conta. Plano do ano em 2026-12-31: montar, guardar, acompanhar e decidir o mês (DOMAIN §5.13). Falta o filtro por objetivo em Tarefas (`COM_OBJETIVOS`)* | Objetivos do mês configurados e progresso batendo com o domínio |
| 6 | **Hoje + lembretes** | Página Hoje; registro rápido; lembretes tocados pelo app Android (ADR 29). *Tela Início no app (2026-12-22): plano de hoje, vence hoje, replanejar, tempo livre e feitas (DOMAIN §5.9). Lembretes feitos em 2026-12-27 (DOMAIN §5.12). Pra mim, opcional, em Tempo livre (2026-12-31, DOMAIN §5.14). Faltam hábitos e os dias combinados dos objetivos* | Uso diário só pelo celular; lembrete chegando |
| 6b | **Semana** *(no app: aba do Início, com arrastar entre dias)* | Início com Hoje/Semana; foco da semana; prazos da semana; distribuição nos dias; objetivos abaixo do ritmo; colunas no desktop | Semana real planejada no app e distribuída nos dias |
| 7 | **Backup e importação** | Download/restauração JSON; ativar R2 + bucket `geg-tracker-backups`; backup diário no R2; script de importação CSV | Restauração testada num banco vazio; dados do Notion/Sheets importados |
| — | **🎯 MVP em uso** | — | Notion deixa de ser a ferramenta principal |
| 8 | **Fechamento mensal** | PeriodReview (rascunho/etapas); outcomes e destinos; snapshots; aviso de divergência; reabertura; fechamento automático após N dias. *Já no app: decidir o mês seguinte e como foi cada área. Faltam os snapshots* | Primeiro mês real fechado no app |
| 9 | **Estatísticas e previsão** | Página de estatísticas; ritmo e previsão linear; comparação entre meses; prazos (alvo × obrigatório) | Indicadores do PRODUCT §8 disponíveis |
| 10 | **Pós-MVP** | Revisão semanal, fechamento anual, pesos na UI, períodos personalizados, visualizações salvas, CSV/Markdown, previsões não lineares, offline | Priorizar conforme o uso real |

Detalhes das propostas 3, 6 e 6b: [PROPOSTA_PLANEJAMENTO.md](PROPOSTA_PLANEJAMENTO.md).

## Futuro: planejamento e tempo

Registro, não compromisso. Nada aqui entra antes do MVP em uso. Cada item depende dos níveis de planejamento
(sem plano → semana → dia → horário) da proposta e não muda as regras de progresso: um bloco de tempo nunca
conclui uma tarefa nem conta progresso.

### F1. Calendário e time blocking

- **Depende de**: etapa 6b (Semana).
- **Abordagem possível**:
  - entidade `TimeBlock { task_id?, start_at, end_at, origin: 'manual' | 'google', external_event_id? }`, em
    instantes UTC;
  - vários blocos por tarefa;
  - bloco sem tarefa ("foco", "estudo") permitido;
  - duração estimada opcional em `tasks.estimate_minutes`;
  - visão de dia e semana com horas, arrastar e soltar a partir do foco da semana.
- **Decisões pendentes**:
  - bloco passado sem conclusão vira aviso ou some?
  - arrastar no celular ou só no desktop?

### F2. Google Calendar (em 3 fases)

*Antes das três fases, em 2026-12-27: o Início mostra os eventos de dia inteiro, só para ler (ADR 30).*

1. **Leitura**: escopo `calendar.readonly`. Mostrar eventos como ocupação na Semana e no dia, sem copiar para
   o banco além de um cache curto.
2. **Escrita**: escopo `calendar.events`, mexendo só em eventos criados pelo tracker. Eles são marcados com
   `extendedProperties.private.gegTracker = <time_block_id>`.
3. **Sincronização**: mudanças no Google refletem no `TimeBlock` (webhook ou polling incremental com
   `syncToken`).

Princípios:

- **Tokens**: OAuth criptografados no D1 (chave em secret do Worker), com refresh no servidor.
- **Sem duplicatas**: `external_event_id` único por usuário.
- **Exclusão**: apagar no tracker apaga o evento só se ele foi criado pelo tracker.
- **Independência**: o app funciona inteiro sem a integração; desconectar remove tokens e cache.

**Decisões pendentes**: um calendário dedicado ("GEG Tracker") ou o principal? Quais calendários ler?

### F3. Capacidade semanal

- **Depende de**: F1 (estimativas).
- **Abordagem possível**:
  - disponibilidade definida pelo usuário por dia da semana, com margem (ex.: 70% do tempo livre);
  - a Semana compara as horas estimadas planejadas com a capacidade, por dia e por área;
  - sem estimativa, conta tarefas, como hoje.
- **Decisões pendentes**: a capacidade desconta os eventos do Google (F2)?

### F4. Planejamento × ritmo dos objetivos

- **Depende de**: etapa 5 (objetivos) e 6b.
- **Abordagem possível**:
  - destacar objetivos abaixo do ritmo sem tarefas na semana (já no protótipo);
  - sugerir trazer tarefas ligadas a eles;
  - estimar se o planejado da semana cobre o que falta.

  Só avisos: nunca reorganiza sem autorização.

### F5. Sugestões inteligentes

- **Depende de**: etapa 6 (fórmula base).
- **Abordagem possível**:
  - novos fatores na mesma função determinística: ritmo do objetivo, capacidade restante do dia, área pouco
    atendida na semana, tarefas adiadas várias vezes;
  - cada fator com peso fixo e documentado;
  - a linha sempre mostra o motivo.
- **Princípio**: sem modelo opaco; a mesma entrada dá a mesma sugestão.
