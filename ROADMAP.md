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
| 3 | **Tarefas e categorias** | App Expo (Expo Router, NativeWind) servido pelo Worker; tela de login; CRUD de categorias (2 níveis) e tarefas; subtarefas; três datas; status; arquivar; recorrência com ocorrências virtuais; tabela web + lista mobile | Cadastro e conclusão de tarefas reais no web e no Android |
| 4 | **Registros e trackers** | Entries; trackers com tipos/agregação/metas versionadas; pulado/zero; registro retroativo; heatmap SVG | Hábitos atuais registrados diariamente; heatmap correto para E6–E8 |
| 5 | **Objetivos** | Mensais e anuais; itens com compromisso; objetivo simples em um passo; progresso do período e acumulado; objetivos planejados de meses futuros | Objetivos do mês configurados e progresso batendo com o domínio |
| 6 | **Hoje + lembretes** | Página Hoje; registro rápido; push Android (EAS, devices, cron) | Uso diário só pelo celular; lembrete chegando |
| 7 | **Backup e importação** | Download/restauração JSON; ativar R2 + bucket `geg-tracker-backups`; backup diário no R2; script de importação CSV | Restauração testada num banco vazio; dados do Notion/Sheets importados |
| — | **🎯 MVP em uso** | — | Notion deixa de ser a ferramenta principal |
| 8 | **Fechamento mensal** | PeriodReview (rascunho/etapas); outcomes e destinos; snapshots; aviso de divergência; reabertura; fechamento automático após N dias | Primeiro mês real fechado no app |
| 9 | **Estatísticas e previsão** | Página de estatísticas; ritmo e previsão linear; comparação entre meses; prazos (alvo × obrigatório) | Indicadores do PRODUCT §8 disponíveis |
| 10 | **Pós-MVP** | Revisão semanal, fechamento anual, pesos na UI, períodos personalizados, visualizações salvas, CSV/Markdown, previsões não lineares, offline | Priorizar conforme o uso real |
