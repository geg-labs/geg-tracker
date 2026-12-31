# ARCHITECTURE — geg-tracker

Decisões técnicas. Regras de negócio ficam em [DOMAIN.md](DOMAIN.md). Decisões novas entram como ADR na seção 10.

## 1. Visão geral

```
┌──────────────────────────────┐        ┌───────────────────────────────────────────┐
│ apps/web (Vite + React)      │        │ apps/api (Cloudflare Worker)              │
│  • @geg-labs/react (DS)      │ HTTPS  │  • Hono: /api/v1/*                         │
│  • build estático (dist) ────┼───────▶│  • Static assets: serve o apps/web/dist    │
│  • Android: o mesmo build    │        │  • Cron: backup (diário, a fazer)          │
│    num APK (Capacitor)       │        │  • D1 (Drizzle)   • R2 (backups)           │
└──────────────┬───────────────┘        └──────────────────┬────────────────────────┘
               └──────── packages/domain, packages/schemas ─┘
```

O **mesmo Worker** serve o site estático e a API, na mesma origem (`*.workers.dev`). Isso evita CORS e
cookies de terceiros. Se o web e a API ficassem em `pages.dev` e `workers.dev` separados, o cookie de
sessão seria cross-site, e os navegadores o bloqueiam.

## 2. Monorepo (pnpm workspaces)

```
apps/
  web/          Vite + React 19 + @geg-labs/react (app web; o Android empacota este build depois)
  api/          Hono + Drizzle + Wrangler (Worker, D1, R2, cron)
packages/
  domain/       Motor de progresso e regras puras (TS puro, sem React/IO) + testes
  schemas/      Schemas Zod compartilhados (entidades, DTOs da API, formato de backup)
scripts/
  import/       Importador pontual CSV (Notion/Sheets) → JSON de backup
```

Fronteiras:
- `packages/domain` não importa nada de `apps/*`, nem React, nem Drizzle. Recebe dados simples e devolve
  resultados. É usado pela API (snapshots, fechamento, validações) e pelo app (exibição otimista).
- `packages/schemas` é a fonte dos tipos da API. O schema Drizzle (em `apps/api`) é a fonte do banco.
  Os dois devem ser mantidos coerentes (testes de contrato).
- **Não adicionar bibliotecas sem necessidade clara.** Roteador, TanStack Query ou Zustand só entram com
  ADR, quando o estado local + a sincronização própria (§3) não derem conta.

## 3. Frontend (`apps/web`)

- **Web primeiro** (ADR 21): Vite + React 19 + `@geg-labs/react`, `@geg-labs/core` e `@geg-labs/fonts`
  (tarballs fixos da release, ADR 22). Sem roteador: navegação por estado (lateral no computador, barra
  embaixo no celular, pelo container query do DS).
- **Código da tela** (`src/tela/`): o protótipo aprovado da tela Tarefas (`prototipos/tarefas`), quase
  como está. Saíram só os andaimes (molduras lado a lado, dados fixos, data fixa de "hoje"). Os
  objetivos ficam ocultos (`COM_OBJETIVOS`) até a etapa 5.
- **Fronteira com a API** (`src/dados/`, puro e testado):
  - `api.ts`: `fetch` na mesma origem (cookie `__Host-`); um 401 volta ao login.
  - `adaptar.ts`: `TaskDto`/`CategoryDto` ⇄ modelo da tela. A tela guarda datas como **dias relativos a
    hoje**; a conversão usa o dia lógico (`logicalDay` com o fuso e o `dayStart` do `/me`) e o início da
    semana do usuário. Virando o dia com o app aberto, a lista é recarregada.
  - `diferencas.ts` + `sincronizar.ts`: **sincronização otimista por diferença** (ADR 23). Cada ação da
    tela só troca o estado local; o `Sincronizador` compara a última versão confirmada com a atual e
    manda as operações (criar, mudar, lote, notas, excluir, restaurar), uma rodada por vez. Depois de
    cada rodada recarrega a lista (o servidor recalcula a mãe e as datas), mantendo a ordem local. Em
    erro, volta ao que está no servidor e avisa.
  - `preferencias.ts`: `UserPreferences` ⇄ configuração da tela; salva só o que mudou
    (`PATCH /me/preferences`), um instante depois da última mudança.
  - `plano.ts` (puro) e `conta.ts`: Hábitos, Objetivos e Revisão (ADR 26). `ver` monta a tela a partir das linhas e das tarefas;
    `fonteDe` calcula os meses e anos passados; `mudancas` traduz o que mudou de volta em linhas. `Conta` guarda a fila, junta as
    mudanças por 400 ms, tenta de novo sem internet e recarrega quando o servidor recusa.
    `lerAntigas` traz, depois da tela, o que fechou há mais de 30 dias (`/tasks/history`), para os meses fechados ficarem completos.
- **Telas do plano** (`src/tela/mes/`): Objetivos, Hábitos e Revisão. O passado chega por `definirFonte` (`historico.ts`): no app,
  os registros da conta; na demonstração, a amostra de `prototipos/demos/mes/src/amostra.ts`.
- **Dev**: `pnpm --filter @geg/web dev` (Vite) com proxy de `/api` para o `wrangler dev` em :8787.
- **Gráficos e heatmaps** (etapas seguintes): componentes do DS ou SVG próprio. Nenhuma biblioteca de
  gráficos.
- **Android**: o mesmo código web num build próprio (`build:android`, modo `android` do Vite, `.env.android`), empacotado num
  APK com Capacitor (ADRs 21 e 27). O que só existe lá fica em `src/nativo/nativo.ts` (`NATIVO` é falso no site, e o build
  descarta o resto) e no plugin `Geg` (`apps/web/android/…/GegPlugin.java`): sessão cifrada, abertura e barras do sistema.
  O **Voltar** do Android fecha um passo por vez (menu ou janela, página, Início) e só então sai do app.
- **Toque** (`tela/toque.ts` e `toque.css`): sem a caixa de realce que o Android põe por padrão; o que foi tocado clareia na forma
  dele e volta. O `:hover` do CSS (nosso e do DS) só vale com mouse: o build prende cada um a `html[data-mouse]` (`so-com-mouse.ts`),
  porque no toque ele ficava preso no último item. Escreva `:hover` normalmente.
- **Abertura** (`src/abertura/`): no app Android e no site instalado, toca durante a carga, na última cor principal usada no
  aparelho. O Android 12+ mostra antes a abertura dele, que usa a mesma cor (um tema por cor, em `values-v31/abertura.xml`);
  antes do 12, a tela do sistema só aceita cor fixa, então fica desligada e a `MainActivity` desenha a abertura. **Cor nova em `cores.ts` pede um tema lá e em `GegPlugin`.**
- **Widgets do Android** (ADR 28): `GET /api/v1/widgets` dá um resumo pronto do dia e `POST /api/v1/widgets/tap` registra um toque e
  devolve o novo. O Android (`android/…/Widgets.java`) desenha com o app fechado: `WidgetDesenho` faz a imagem e diz onde cada toque
  cai; `WidgetDados` guarda o resumo, mostra o toque na hora e o desfaz se a rede falhar; `WidgetEscolha` é a tela do fundo (neutro,
  cobrinha leve, cor cheia) e do hábito. Cores, ícones e cobrinha vêm das telas (`src/nativo/widgets.ts`); até o app abrir, valem os de
  `assets/widgets.json`. Atualizam ao sair do app, a cada toque e de meia em meia hora. **Widget novo**: subclasse em `Widgets`, um
  xml em `res/xml`, um `receiver` no manifesto, os nomes em `strings.xml` e uma prévia em `res/drawable-nodpi`.

## 4. API (`apps/api`)

- Hono em Cloudflare Workers. REST em `/api/v1`. Entrada e saída validadas com `packages/schemas`
  (`@hono/zod-validator`).
- Recursos:
  - `auth`, `categories`, `tasks` (+ subtarefas, ocorrências), `entries`, `trackers` (+ targets);
  - `goals` (+ items), `reviews`, `stats`, `widgets` (resumo, toque e lembretes), `calendar`, `backup`.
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
| `GET /tasks` (`?archived=1`) | pendentes + concluídas/canceladas nos últimos 30 dias lógicos, com as subtarefas das mães, as notas e todos os registros das séries (`occurrences`) |
| `GET /tasks/history?from&to` | concluídas/canceladas na janela (até 366 dias) |
| `POST /tasks` | cria tarefa ou subtarefa (idempotente pelo id do cliente) |
| `PATCH /tasks/:id` | campos parciais, status, conclusão retroativa, planejar, mover, arquivar |
| `POST /tasks/batch` | `{ ids, patch }` (status, prioridade, área, planejar, prazo ou excluir), tudo ou nada |
| `DELETE /tasks/:id`, `POST /tasks/:id/restore` | exclusão lógica com as subtarefas e as notas; desfazer |
| `POST /tasks/:id/duplicate` | cópia em `todo` com subtarefas e notas |
| `PUT /tasks/:id/notes` | substitui os blocos de nota, na ordem enviada |
| `PUT /tasks/:id/occurrences/:day` | marca a vez da série como feita (`completedDay`, padrão hoje) ou pulada; `409 not_recurring` se a tarefa não repete |
| `DELETE /tasks/:id/occurrences/:day` | desfaz o registro: a vez volta a ficar pendente (ou atrasada) |
| `POST /tasks/occurrences/batch` | `{ items: [{ taskId, day, status \| null }] }`, até 200, tudo ou nada |
| `GET /plan` | tudo o que está vivo em hábitos, metas, registros, objetivos, itens, etapas e revisões, mais as mudanças de plano das tarefas (`PlanDto`) |
| `POST /plan/batch` | grava até 200 linhas inteiras (upsert pelo id do cliente; excluir é `deleted: true`), tudo ou nada |

**Escrita de tarefas** (`src/tasks/workset.ts`): carrega a árvore inteira das tarefas envolvidas
(`WITH RECURSIVE`: mães até o primeiro nível e tudo abaixo), aplica
as mudanças em memória, recalcula as mães com `deriveParentStatus`, da mais funda para a
mais alta, e grava as linhas alteradas e o `activity_log`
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
  - Android: `Authorization: Bearer`, com o token cifrado por uma chave do Android Keystore (`Sessao.java`), fora do backup do
    aparelho. A API libera por CORS só a origem das telas do APK (`https://localhost`), sem `credentials`: o cookie do site
    não é aceito de outra origem.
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

## 8. Lembretes

- **Quem toca é o celular** (ADR 29), com um alarme do próprio Android: funciona com o app fechado e sem internet. O site só marca.
- A regra fica na tarefa (`tasks.reminder`) ou no hábito (`trackers.reminder`): a hora e de que data ela conta (DOMAIN §5.12). A lista dos
  próximos 14 dias é conta do servidor (`upcomingReminders`) e vai pronta em `GET /widgets` → `reminders`: `key`, instante, título,
  frase, o que o botão registra (`tap`) e aonde o toque leva (`go`).
- `android/…/Lembretes.java` guarda a última lista e um alarme para o próximo aviso. Na hora, pergunta à API se ainda vale e espera até
  3,5 s; sem resposta, toca o que tem. Quando chega uma lista sem uma `key`, o aviso dela some da tela: a tarefa foi feita ou mudou.
- A lista vem de novo quando o app grava algo, ao sair dele, a cada toque num widget ou num aviso, ao ligar o celular e de hora em hora
  (`JobScheduler`, com internet). Um lembrete marcado no site para daqui a poucos minutos pode chegar atrasado, no máximo por
  volta de uma hora.
- Botões do aviso: "Concluir" ou "Feito" (`POST /widgets/tap` com `reminder: true`) e "Em 1 hora", que só vale naquele aparelho.
- Permissões: avisar (perguntada ao marcar o primeiro lembrete), alarme na hora exata e aviso de que o celular ligou.
- As tabelas `reminders` e `push_devices`, da ideia antiga com FCM, seguem sem uso.

### Google Agenda (ADR 30 e 31)

- Dois jeitos de ligar, um de cada vez (`calendar_links.source`): `google`, abaixo, ou `device`, em que o app Android lê a agenda do
  próprio celular (`Agenda.java`, permissão `READ_CALENDAR`) e a manda em `PUT /calendar/device`. Manda ao conectar, ao abrir e ao sair do
  app e de hora em hora, só se algo mudou (ou a cada 6 h, para saber se a ligação ainda é dele). Sem `connect: true` nunca toma o lugar de outra
  ligação. As agendas marcadas ficam no celular. Não precisa de nada no Google nem no Cloudflare.

- Rotas em `/calendar` (`routes/calendar.ts`; conversa com o Google em `calendar/google.ts`, cifra em `calendar/secrets.ts`): `GET /` (estado e
  eventos), `POST /connect` (endereço do Google), `GET /callback` (a volta, sem sessão, não grava nada), `POST /finish` (termina, com a
  sessão que pediu), `GET` e `PUT /calendars` (quais agendas), `DELETE /` (apaga aqui e retira a autorização no Google).
- Só eventos de dia inteiro, de 7 dias atrás a 120 à frente, em `calendar_links.cache` por até 10 min. Ficam de fora os recusados, os
  cancelados, o local de trabalho e o horário de foco. Com o Google fora do ar, vale o último que se leu.
- Sem os segredos `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` no Worker, `available` é falso e só se oferece a agenda do celular.
- No site a volta vem depois do `#`; no Android, por `intent://` com o pacote do app (`MainActivity.ondeIr`).

## 9. Deploy, ambientes e qualidade

- **Hospedagem**: um Worker em `*.workers.dev` (API + assets estáticos do `apps/web/dist`). Em
  `wrangler.jsonc`: `assets.directory = ../web/dist`, `not_found_handling = single-page-application` e
  `run_worker_first = ["/api/*"]` (só a API passa pelo Worker; o resto é arquivo ou cai no `index.html`).
  Domínio próprio pode ser adicionado depois, sem mudança de arquitetura.
- **Android**: `.github/workflows/android.yml` monta o APK a cada push que mexe no app web, abre-o em emuladores (Android 10 e
  14, `android/abre.sh`), confere os widgets neles (`android/widgets.sh`) e o deixa como artefato do run; a instalação é manual. Sem Play Store no MVP. As telas vão dentro do
  APK: uma mudança no site só chega ao app com um APK novo. O app pede WebView 111 ou mais novo (`minWebViewVersion`); num mais antigo, abre
  `webview-antigo.html`, que diz o que atualizar. **Assinatura**: com os secrets `ANDROID_CHAVE` (keystore em base64,
  alias `geg`) e `ANDROID_CHAVE_SENHA`, uma versão atualiza a outra; sem eles, a chave é de teste e muda a cada run (é preciso
  desinstalar antes). O repositório é público: a chave nunca entra nele.
- **Ambientes**: `dev` local (`wrangler dev` + D1 local) e `prod`. Um ambiente de staging só se fizer falta.
- **Recursos Cloudflare**:
  - D1 `geg-tracker`, provisionado via conector MCP (id em `apps/api/wrangler.jsonc`);
  - R2 `geg-tracker-backups`, a criar na etapa 7. O R2 precisa ser ativado no dashboard da conta.
- **Deploy**: `.github/workflows/deploy.yml`, disparado por push na `main` ou manualmente. Faz o build do
  app web, aplica as migrações no D1 remoto e roda `wrangler deploy`.
  - Secrets necessários: `CLOUDFLARE_API_TOKEN` (Workers Scripts: Edit + D1: Edit) e `CLOUDFLARE_ACCOUNT_ID`.
  - Alternativa local: `pnpm --filter @geg/api deploy`, após `wrangler login`.
- **Compatibility date**: `2026-08-01`. O workerd embutido no Miniflare dos testes não aceita datas posteriores
  a 2026-08-22. Avançar só quando as ferramentas locais suportarem.
- **Testes**:
  - `packages/domain`: Vitest, cobrindo todos os exemplos de DOMAIN §6;
  - `apps/api`: Vitest com `@cloudflare/vitest-plugin` (workerd + D1 em memória, migrações aplicadas no setup);
  - `apps/web`: Vitest na camada `src/dados` (adaptação, diferenças, preferências, sincronizador);
  - `apps/web/e2e/fluxo.mjs`: Playwright ponta a ponta contra o Worker local (login, áreas, tarefa com
    subtarefas, lote, recarga, excluir/desfazer, preferência, celular e computador, claro e escuro). Fora
    do CI para não instalar navegador lá; roda antes de cada entrega.
- **Qualidade**: TypeScript `strict`, ESLint, Prettier. CI no GitHub Actions (typecheck, lint, testes).
- **Custos**: os planos gratuitos de Workers, D1 e R2 bastam para uso pessoal.

## 10. Registro de decisões (ADR)

| # | Decisão | Motivo |
|---|---|---|
| 1 | Progresso derivado de log de eventos + janela de período + compromisso no `GoalItem` | Elimina dupla contagem e o baseline frágil; o histórico fica imutável por construção |
| 2 | Objetivos mensais em cadeia (`continued_from_id`) | Cada mês tem resultado próprio; o acumulado vem das atividades |
| 3 | Snapshot congelado na revisão; retroativos geram aviso | Fechamentos são fotos estáveis sem perder os dados reais |
| 4 | ~~Expo universal + variantes `.web.tsx` para telas densas~~ — substituído pelo ADR 21 | Uma base de rotas/auth/dados; o desktop não fica refém dos limites do RN Web |
| 5 | Gráficos em SVG próprio | Visual único do geg-labs, sem dependências pesadas e igual nas duas plataformas |
| 6 | Mesmo Worker para web + API | Mesma origem: cookies first-party, sem CORS |
| 7 | PBKDF2 (WebCrypto) + sessões no D1 | Roda nativamente no Workers; sessões revogáveis |
| 8 | Só Android no mobile (hoje: APK com Capacitor do mesmo build web, ADR 21) | Sem custo de conta Apple; push gratuito via FCM |
| 9 | Backup JSON versionado + R2 diário + Time Travel | Portabilidade e recuperação sem depender de um único mecanismo |
| 10 | UI aguarda o design system do geg-labs | Evita retrabalho visual; domínio e API avançam antes |
| 11 | `packages/domain` recebe "fatos" simples (`TaskFacts`, `EntryFacts`, `GoalItemInput`…), não linhas do ORM | Domínio testável sem banco; a API converte linhas em fatos |
| 12 | `node-linker=hoisted` no pnpm | Era exigido pelo Expo/Metro; sem Expo (ADR 21) deixou de ser necessário, mas fica até haver motivo para mudar (o DS também é resolvido da raiz) |
| 13 | Recursos Cloudflare provisionados pelo conector MCP; deploy de código via GitHub Actions | O conector não faz bundle nem upload de assets; o Actions dá deploy reproduzível |
| 14 | Testes da API com `@cloudflare/vitest-plugin` (sucessor do `vitest-pool-workers`) | Testa no runtime real (workerd) com D1 |
| 15 | Sessão em cookie `__Host-geg_session` (web) ou Bearer (app); o banco guarda só o SHA-256 do token | O prefixo `__Host-` impede sobrescrita por subdomínios; um vazamento do banco não expõe sessões válidas |
| 16 | R2 adiado até a etapa 7 | O R2 exige ativação na conta; até lá, o D1 Time Travel (30 dias) cobre a recuperação |
| 17 | Preferências do usuário num JSON em `users.preferences`, validado por `UserPreferences` (`@geg/schemas`), cada chave caindo no padrão | São preferências de exibição, lidas inteiras e nunca consultadas por campo; adicionar ou renomear uma não exige migração e um valor velho nunca quebra a leitura |
| 18 | O status da tarefa-mãe com subtarefas é **gravado** (derivado por `deriveParentStatus` em todo `batch()` que mexe numa subtarefa), não calculado na leitura | Filtros e índices por status funcionam igual para todas as tarefas; status não é progresso, então a regra 1 do AGENTS não se aplica |
| 19 | Migração gerada pelo drizzle-kit pode ser corrigida à mão **antes** de ser aplicada em qualquer banco (nunca depois); reconstrução de tabela no D1 usa `PRAGMA defer_foreign_keys = on` | O drizzle-kit 0001 lia colunas novas da tabela antiga e não converte valores; o D1 ignora `PRAGMA foreign_keys` |
| 20 | A lista de tarefas devolve pendentes + concluídas/canceladas dos últimos 30 dias (decisão do usuário); busca, filtros e visualizações rodam no cliente; histórico por janela. Notas são substituídas inteiras (`PUT`) | Filtros instantâneos e sem rede para um usuário com centenas de tarefas; o editor de blocos manda o estado todo, sem diffs |
| 21 | **Web primeiro, sem Expo**: `apps/web` com Vite + React + `@geg-labs/react`; o Android vem depois empacotando o mesmo build (Capacitor) | O protótipo aprovado "exatamente assim" é React DOM com o DS web; portar para React Native seria refazer a tela. Decisão do usuário: usar o web até acabar tudo, depois o APK |
| 22 | Pacotes do DS (`@geg-labs/react`, `core`, `fonts`) por URL do tarball da release `v1.0.0` no GitHub, versão fixada no lockfile | O DS não está num registro npm; a release é imutável e o lockfile garante o mesmo código no CI e no deploy |
| 23 | Sincronização otimista **por diferença**: a tela só muda o estado local e o `Sincronizador` traduz "antes × depois" em chamadas, uma rodada por vez, recarregando a lista no fim | Todas as ações do protótipo (inclusive Desfazer) viram chamadas sem código por ação; a tela continua idêntica à aprovada; o servidor segue como fonte da mãe derivada |
| 24 | **Recorrência com vezes virtuais**: a regra fica em `tasks.recurrence` (JSON validado pelo zod `Recurrence`) e só os registros (feita/pulada) são gravados em `task_occurrences`, um por tarefa + dia (upsert). A série não tem datas próprias e não tem mãe nem subtarefas (`409 recurring_task`). `GET /tasks` devolve todos os registros das séries; as vezes pendentes e atrasadas são calculadas no cliente pelo domínio (`pendingOccurrences`) | Gravar cada vez futura exigiria um job e edição em massa a cada mudança de regra; o cálculo é puro e testado (E18–E25), e os registros de uma série diária somam ~365 por ano, leves para a lista |
| 25 | **Subtarefas em níveis ilimitados** sobre o mesmo `parent_task_id` (lista de adjacência), lidas com `WITH RECURSIVE` | Sem migração nem coluna de caminho para manter; toda escrita já carrega a árvore para recalcular o status, então a checagem de ciclo (`moveUnder`) sai da memória. As consultas recursivas usam `UNION`, que termina mesmo com dado inválido |
| 26 | **Plano em linhas inteiras, tela derivada no cliente**: `GET /plan` devolve as linhas de hábitos, objetivos e revisão, e `POST /plan/batch` grava as que mudaram, inteiras, num `batch()` | A tela muda na hora e gravar de novo a mesma linha não altera nada, então repetir depois de cair a internet é seguro. O progresso nunca é gravado: sai dos registros e das datas, no cliente, com o domínio. Uma rota por ação daria dezenas de chamadas para o mesmo resultado |
| 27 | **Telas dentro do APK**, com plugin próprio pequeno (sessão no Keystore, abertura, barras) em vez de carregar o site remoto ou somar plugins de terceiros | Abre rápido e sem depender da rede para desenhar; a sessão não fica em cookie de WebView; três arquivos Java cobrem o que o app precisa. Custo: mudança de tela pede APK novo |
| 28 | **Widgets nativos desenhados numa imagem**, com áreas de toque invisíveis por cima; a conta fica no servidor (`widgetSummary`, a mesma das telas) e as cores vêm das telas | Um widget do Android só aceita poucas peças prontas, sem a fonte do app, os anéis nem a cobrinha. Fazer as contas em Java seria repetir o domínio. Preço: precisam de rede para registrar, e cada um tem uma descrição curta para o leitor de tela |
| 29 | **Lembretes por alarme do próprio Android**, com a lista calculada no servidor e buscada junto com o resumo dos widgets; sem Firebase | Um push exigiria um projeto no Google, tokens de aparelho e um cron a cada 5 min, e falharia sem internet na hora. O alarme toca na hora exata e a conta fica num lugar só. Preço: o que é marcado no site depende da próxima busca do celular (até cerca de 1 h). `USE_EXACT_ALARM` tem regra própria na Play Store: rever se um dia o app for para lá |
| 30 | **Google Agenda só para ler, direto do servidor**, com um cliente OAuth do próprio usuário e sem biblioteca do Google | São quatro chamadas HTTP simples. A autorização duradoura fica no D1 cifrada (AES-GCM) com uma chave derivada do segredo do cliente, e o `state` assinado amarra a volta à sessão que pediu. O app Android autoriza pelo navegador, porque o Google recusa WebViews. Preço: o usuário cria o cliente no Google Cloud uma vez ([GOOGLE_AGENDA.md](GOOGLE_AGENDA.md)) |
| 31 | **Agenda do celular como segundo jeito de ligar**, lida pelo app Android e mandada para a conta | Pedido do usuário (2026-12-27), que é o único que usa: basta uma permissão, sem cliente OAuth, e vale para qualquer agenda do aparelho. O site mostra o mesmo, porque os eventos ficam na conta. Preço: depende do Android e atualiza em até cerca de 1 h |
| 32 | **Plano do ano nas mesmas linhas de `goal_steps`**, com o plano inicial copiado em cada linha (`initial`) | O passo planejado e o passo do objetivo são a mesma coisa: em tabelas separadas, mudar um pediria mudar o outro. A cópia por linha dispensa uma versão inteira do plano, e comparar é olhar a própria linha. Preço: `goal_id` passou a aceitar vazio, e a migração 0007 reconstruiu a tabela (ADR 19). Campos novos são opcionais em `POST /plan/batch`: um APK antigo que não os manda deixa tudo como estava |
| 33 | **Pra mim nas linhas do plano** (`leisure_items` em `GET /plan` e `POST /plan/batch`), e a marca da tarefa numa coluna de `tasks` | Aproveita a gravação que já existe, segura para repetir. Só o último dia é guardado, não um registro por vez: serve para variar as sugestões e não conta progresso (regra 1 do AGENTS). Um APK antigo não manda os campos novos e não muda nada |
