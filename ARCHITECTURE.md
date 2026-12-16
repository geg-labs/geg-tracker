# ARCHITECTURE — geg-tracker

Decisões técnicas. Regras de negócio ficam em [DOMAIN.md](DOMAIN.md). Decisões novas entram como ADR na seção 10.

## 1. Visão geral

```
┌──────────────────────────────┐        ┌───────────────────────────────────────────┐
│ apps/app (Expo)              │        │ apps/api (Cloudflare Worker)              │
│  • Android (APK via EAS)     │ HTTPS  │  • Hono: /api/v1/*                         │
│  • Web (export estático) ────┼───────▶│  • Static assets: serve o build web        │
│  TanStack Query, Expo Router │        │  • Cron: lembretes (5 min), backup (diário)│
└──────────────┬───────────────┘        │  • D1 (Drizzle)   • R2 (backups)           │
               │                        └──────────────────┬────────────────────────┘
               └──────── packages/domain, packages/schemas ─┘
```

O **mesmo Worker** serve o site estático e a API, na mesma origem (`*.workers.dev`). Isso evita CORS e
cookies de terceiros. Se o web e a API ficassem em `pages.dev` e `workers.dev` separados, o cookie de
sessão seria cross-site, e os navegadores o bloqueiam.

## 2. Monorepo (pnpm workspaces)

```
apps/
  app/          Expo + Expo Router + NativeWind (Android + web)
  api/          Hono + Drizzle + Wrangler (Worker, D1, R2, cron)
packages/
  domain/       Motor de progresso e regras puras (TS puro, sem React/IO) + testes
  schemas/      Schemas Zod compartilhados (entidades, DTOs da API, formato de backup)
  api-client/   Cliente tipado da API + hooks TanStack Query (opcional; pode nascer dentro de apps/app)
scripts/
  import/       Importador pontual CSV (Notion/Sheets) → JSON de backup
```

Fronteiras:
- `packages/domain` não importa nada de `apps/*`, nem React, nem Drizzle. Recebe dados simples e devolve
  resultados. É usado pela API (snapshots, fechamento, validações) e pelo app (exibição otimista).
- `packages/schemas` é a fonte dos tipos da API. O schema Drizzle (em `apps/api`) é a fonte do banco.
  Os dois devem ser mantidos coerentes (testes de contrato).
- **Não adicionar bibliotecas sem necessidade clara.** Zustand só se surgir estado de cliente que não caiba
  em TanStack Query + estado local.

## 3. Frontend (`apps/app`)

- **Expo + Expo Router** (rotas por arquivo, compartilhadas entre Android e web).
- **NativeWind** para estilos, consumindo tokens do design system do geg-labs (ver [DESIGN.md](DESIGN.md)).
- **Telas densas** do desktop (tabela de tarefas, estatísticas, fechamento) ganham variantes `.web.tsx`
  com componentes DOM. A tabela usa **TanStack Table**. O mobile tem variantes otimizadas para toque.
- **Gráficos e heatmaps**: componentes próprios em `react-native-svg` (heatmap, barras, linha de ritmo,
  sparkline). Nenhuma biblioteca de gráficos.
- **Dados**: TanStack Query, com mutações otimistas para registros rápidos (hábitos, concluir tarefa).
- **Datas**: o cliente calcula o dia lógico com o fuso e o `day_start` do usuário (ver DOMAIN §2) e o envia
  junto do registro.

## 4. API (`apps/api`)

- Hono em Cloudflare Workers. REST em `/api/v1`. Entrada e saída validadas com `packages/schemas`
  (`@hono/zod-validator`).
- Recursos:
  - `auth`, `categories`, `tasks` (+ subtarefas, ocorrências), `entries`, `trackers` (+ targets);
  - `goals` (+ items), `reviews`, `stats`, `reminders`, `devices`, `backup`.
- Cálculos de progresso: via `packages/domain`, a partir de consultas por janela. Sem colunas de
  "progresso" persistidas, exceto nos snapshots.
- Toda query filtra por `user_id` da sessão. Id de outro usuário responde `404 not_found`.
- Erros: `{ error: código }`, com `invalid_request` (400), `unauthorized` (401), `not_found` (404) e regras de
  negócio em 409 (`derived_status`, `invalid_parent`, `subtask_category`, `invalid_category`, `category_in_use`,
  `id_conflict`).

**Rotas implementadas** (todas exigem sessão, exceto `health` e `auth/login`):

| Rota | O que faz |
|---|---|
| `GET /me` (e `GET /auth/me`) | usuário, fuso, `dayStart`, `weekStart` e preferências completas |
| `PATCH /me/preferences` | salva só as chaves enviadas (`PreferencesPatch`, estrito); devolve as preferências completas |
| `GET/POST /categories`, `PATCH/DELETE /categories/:id` | áreas em dois níveis; excluir é lógico e recusado com subáreas ou tarefas pendentes |
| `GET /tasks` (`?archived=1`) | pendentes + concluídas/canceladas nos últimos 30 dias lógicos, com as subtarefas das mães e as notas |
| `GET /tasks/history?from&to` | concluídas/canceladas na janela (até 366 dias) |
| `POST /tasks` | cria tarefa ou subtarefa (idempotente pelo id do cliente) |
| `PATCH /tasks/:id` | campos parciais, status, conclusão retroativa, planejar, mover, arquivar |
| `POST /tasks/batch` | `{ ids, patch }` (status, prioridade, área, planejar, prazo ou excluir), tudo ou nada |
| `DELETE /tasks/:id`, `POST /tasks/:id/restore` | exclusão lógica com as subtarefas e as notas; desfazer |
| `POST /tasks/:id/duplicate` | cópia em `todo` com subtarefas e notas |
| `PUT /tasks/:id/notes` | substitui os blocos de nota, na ordem enviada |

**Escrita de tarefas** (`src/tasks/workset.ts`): carrega as famílias envolvidas (tarefa, mãe, subtarefas), aplica
as mudanças em memória, recalcula as mães com `deriveParentStatus` e grava as linhas alteradas e o `activity_log`
num único `batch()`. Consultas `IN (...)` vão em blocos de 90 ids e cada INSERT leva uma linha (limite de 100
parâmetros por consulta da D1).

## 5. Dados (D1 + Drizzle)

- Migrações geradas pelo `drizzle-kit` e versionadas no repo; aplicadas com `wrangler d1 migrations apply`.
- IDs: UUIDv7 (texto) gerados no cliente. Isso facilita criação otimista e um eventual offline.
- Instantes: `INTEGER` (ms UTC). Dias lógicos: `TEXT` `YYYY-MM-DD`. Índices em `(user_id, day)` para
  entries e em `(user_id, completed_day)` para tarefas.
- **Atomicidade**: a D1 não oferece transações interativas. Operações compostas (fechamento mensal,
  restauração, criar objetivo + tarefa + item) são montadas como lista de statements e executadas com
  `db.batch()`, que é atômico. Ler → decidir → escrever sem transação exige verificação otimista
  (`updated_at`), ou que toda a decisão aconteça antes do batch.
- Soft delete (`deleted_at`) em entidades do usuário. Exclusão física apenas via restauração de backup.

## 6. Autenticação e segurança

- Um usuário, criado por script (`pnpm --filter api create-user`), que pede a senha no terminal e grava o hash.
  Não existe cadastro pela interface.
- Senha: **PBKDF2-SHA256 via WebCrypto**, salt aleatório de 16 bytes, iterações registradas junto do hash
  (o limite prático do Workers é 100 000). bcrypt e argon2 não rodam nativamente no Workers.
  A comparação é feita em tempo constante.
- Sessão: token aleatório de 32 bytes; no banco fica apenas o `SHA-256(token)`. Expiração deslizante de
  30 dias, com logout e revogação.
  - Web: cookie `HttpOnly; Secure; SameSite=Lax`, mesma origem.
  - Android: `Authorization: Bearer`, com o token guardado no `expo-secure-store`.
- Limite de tentativas: tabela `login_attempts`. Mais de 5 falhas em 15 min por IP, ou 20 por conta,
  bloqueiam o login temporariamente. Mensagens de erro genéricas.
- Todas as rotas, exceto `POST /auth/login` e o site estático, exigem sessão válida.
- Segredos (se surgirem) via `wrangler secret`. Nada sensível no bundle do cliente.

## 7. Backups e portabilidade

- **Formato**: JSON `{ schema_version, exported_at, user, data: { <tabela>: [...] } }`, com todas as tabelas
  e relações (IDs preservados).
- **Download**: `GET /api/v1/backup`.
- **Restauração**: `POST /api/v1/backup/restore`.
  - Valida com Zod e checa a integridade referencial.
  - Se a `schema_version` for antiga, aplica as migrações de formato em sequência.
  - Substitui os dados do usuário em `batch` atômico (em lotes, se o volume exigir).
  - Antes de restaurar, gera automaticamente um backup do estado atual.
- **Automático**: cron diário grava o JSON no **R2** (`backups/YYYY-MM-DD.json`), com retenção de 90 dias.
  A D1 **Time Travel** (30 dias) é a rede de segurança adicional.
- **Importação inicial**: script em `scripts/import` converte CSVs exportados do Notion/Sheets para o formato
  de backup. Não é funcionalidade do app.
- Exportação CSV e Markdown: pós-MVP.

## 8. Notificações (lembretes)

- Android via `expo-notifications`. O app registra o Expo push token em `/devices`.
- Cron do Worker a cada 5 min seleciona os lembretes devidos (considerando o fuso do usuário) e envia pela
  Expo Push API, que usa o FCM. `last_sent_at` evita envio duplicado.
- Web: sem push no MVP.

## 9. Deploy, ambientes e qualidade

- **Hospedagem**: um Worker em `*.workers.dev` (API + assets estáticos do `expo export --platform web`).
  Domínio próprio pode ser adicionado depois, sem mudança de arquitetura.
- **Android**: APK gerado pelo EAS Build (perfil `preview`) e instalado manualmente. Sem Play Store no MVP.
- **Ambientes**: `dev` local (`wrangler dev` + D1 local) e `prod`. Um ambiente de staging só se fizer falta.
- **Recursos Cloudflare**:
  - D1 `geg-tracker`, provisionado via conector MCP (id em `apps/api/wrangler.jsonc`);
  - R2 `geg-tracker-backups`, a criar na etapa 7. O R2 precisa ser ativado no dashboard da conta.
- **Deploy**: `.github/workflows/deploy.yml`, disparado por push na `main` ou manualmente. Aplica as
  migrações no D1 remoto e roda `wrangler deploy`.
  - Secrets necessários: `CLOUDFLARE_API_TOKEN` (Workers Scripts: Edit + D1: Edit) e `CLOUDFLARE_ACCOUNT_ID`.
  - Alternativa local: `pnpm --filter @geg/api deploy`, após `wrangler login`.
- **Compatibility date**: `2026-08-01`. O workerd embutido no Miniflare dos testes não aceita datas posteriores
  a 2026-08-22. Avançar só quando as ferramentas locais suportarem.
- **Testes**:
  - `packages/domain`: Vitest, cobrindo todos os exemplos de DOMAIN §6;
  - `apps/api`: Vitest com `@cloudflare/vitest-plugin` (workerd + D1 em memória, migrações aplicadas no setup).
- **Qualidade**: TypeScript `strict`, ESLint, Prettier. CI no GitHub Actions (typecheck, lint, testes).
- **Custos**: os planos gratuitos de Workers, D1 e R2 bastam para uso pessoal. O EAS Build gratuito basta
  para builds ocasionais.

## 10. Registro de decisões (ADR)

| # | Decisão | Motivo |
|---|---|---|
| 1 | Progresso derivado de log de eventos + janela de período + compromisso no `GoalItem` | Elimina dupla contagem e o baseline frágil; o histórico fica imutável por construção |
| 2 | Objetivos mensais em cadeia (`continued_from_id`) | Cada mês tem resultado próprio; o acumulado vem das atividades |
| 3 | Snapshot congelado na revisão; retroativos geram aviso | Fechamentos são fotos estáveis sem perder os dados reais |
| 4 | Expo universal + variantes `.web.tsx` para telas densas | Uma base de rotas/auth/dados; o desktop não fica refém dos limites do RN Web |
| 5 | Gráficos em SVG próprio | Visual único do geg-labs, sem dependências pesadas e igual nas duas plataformas |
| 6 | Mesmo Worker para web + API | Mesma origem: cookies first-party, sem CORS |
| 7 | PBKDF2 (WebCrypto) + sessões no D1 | Roda nativamente no Workers; sessões revogáveis |
| 8 | Só Android no mobile | Sem custo de conta Apple; push gratuito via FCM |
| 9 | Backup JSON versionado + R2 diário + Time Travel | Portabilidade e recuperação sem depender de um único mecanismo |
| 10 | UI aguarda o design system do geg-labs | Evita retrabalho visual; domínio e API avançam antes |
| 11 | `packages/domain` recebe "fatos" simples (`TaskFacts`, `EntryFacts`, `GoalItemInput`…), não linhas do ORM | Domínio testável sem banco; a API converte linhas em fatos |
| 12 | `node-linker=hoisted` no pnpm | Exigido pelo Expo/Metro em monorepos (etapa 3) |
| 13 | Recursos Cloudflare provisionados pelo conector MCP; deploy de código via GitHub Actions | O conector não faz bundle nem upload de assets; o Actions dá deploy reproduzível |
| 14 | Testes da API com `@cloudflare/vitest-plugin` (sucessor do `vitest-pool-workers`) | Testa no runtime real (workerd) com D1 |
| 15 | Sessão em cookie `__Host-geg_session` (web) ou Bearer (app); o banco guarda só o SHA-256 do token | O prefixo `__Host-` impede sobrescrita por subdomínios; um vazamento do banco não expõe sessões válidas |
| 16 | R2 adiado até a etapa 7 | O R2 exige ativação na conta; até lá, o D1 Time Travel (30 dias) cobre a recuperação |
| 17 | Preferências do usuário num JSON em `users.preferences`, validado por `UserPreferences` (`@geg/schemas`), cada chave caindo no padrão | São preferências de exibição, lidas inteiras e nunca consultadas por campo; adicionar ou renomear uma não exige migração e um valor velho nunca quebra a leitura |
| 18 | O status da tarefa-mãe com subtarefas é **gravado** (derivado por `deriveParentStatus` em todo `batch()` que mexe numa subtarefa), não calculado na leitura | Filtros e índices por status funcionam igual para todas as tarefas; status não é progresso, então a regra 1 do AGENTS não se aplica |
| 19 | Migração gerada pelo drizzle-kit pode ser corrigida à mão **antes** de ser aplicada em qualquer banco (nunca depois); reconstrução de tabela no D1 usa `PRAGMA defer_foreign_keys = on` | O drizzle-kit 0001 lia colunas novas da tabela antiga e não converte valores; o D1 ignora `PRAGMA foreign_keys` |
| 20 | A lista de tarefas devolve pendentes + concluídas/canceladas dos últimos 30 dias (decisão do usuário); busca, filtros e visualizações rodam no cliente; histórico por janela. Notas são substituídas inteiras (`PUT`) | Filtros instantâneos e sem rede para um usuário com centenas de tarefas; o editor de blocos manda o estado todo, sem diffs |
