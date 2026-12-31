# AGENTS — instruções para agentes de programação

Este repositório é documentado para que qualquer agente trabalhe **sem depender de conversas anteriores**.
Leia os documentos antes de propor ou alterar algo.

## Onde está cada coisa

| Preciso saber… | Leia |
|---|---|
| O que o produto é e o que está no escopo | [PRODUCT.md](PRODUCT.md) |
| Entidades, estados e regras de progresso | [DOMAIN.md](DOMAIN.md) |
| Stack, estrutura, API, auth, dados, deploy, ADRs | [ARCHITECTURE.md](ARCHITECTURE.md) |
| Direção visual (e o status do design system) | [DESIGN.md](DESIGN.md) |
| Propostas de evolução do design system (geg-design) | [DESIGN_FEEDBACK.md](DESIGN_FEEDBACK.md) |
| Proposta de planejamento (Hoje, Semana, Tarefas, áreas) — **em validação** | [PROPOSTA_PLANEJAMENTO.md](PROPOSTA_PLANEJAMENTO.md) |
| Especificação da tela Tarefas (visualizações, hierarquia, componentes) — **validada** | [TAREFAS.md](TAREFAS.md) |
| Referência visual aprovada da tabela de tarefas (código do protótipo) | [prototipos/tarefas/](prototipos/tarefas/README.md) |
| Etapa atual e critérios de pronto | [ROADMAP.md](ROADMAP.md) |
| Onde a última sessão parou e o prompt para retomar | [PROMPT_CODEX.md](PROMPT_CODEX.md) |
| Análise do usuário (2026-12-21) e as rodadas planejadas a partir dela | [ANALISE_USUARIO.md](ANALISE_USUARIO.md) |
| Ligar o Google Agenda (cliente do Google e segredos) | [GOOGLE_AGENDA.md](GOOGLE_AGENDA.md) |
| Vídeo de propaganda (roteiro e como refazer) | [prototipos/video/](prototipos/video/README.md) |
| Demonstrações da tela para rodadas visuais (como construir e capturar) | [prototipos/demos/](prototipos/demos/README.md) |

## Regras invioláveis

1. **Log de eventos.** Nunca persista "quantidade atual" ou "progresso" como coluna (a única exceção são os
   `GoalSnapshot`s). Tudo é derivado de entries e de datas de conclusão.
2. **Sem dupla contagem.** Progresso de período usa somente eventos cujo dia lógico está na janela do período.
3. **Snapshots são imutáveis.** Só são refeitos quando o período é reaberto e revisado de novo.
4. **Encerrar objetivo nunca exclui nem cancela tarefas** sem uma decisão explícita do usuário.
5. **Dias lógicos** (`YYYY-MM-DD`, com fuso e `day_start`) para tudo que conta progresso. Instantes em ms UTC.
6. **Domínio puro e testado.** Regras de negócio ficam em `packages/domain`, sem IO e sem React. Toda regra
   nova ganha exemplo numérico no DOMAIN.md e um teste correspondente.
7. **Operações compostas na D1 via `batch()`** (atômico). Nunca dependa de transação interativa.
8. **Toda query filtra por `user_id`.**
9. **Nada de interface visual antes do design system do geg-labs** (ver DESIGN.md), salvo decisão explícita
   do usuário.
10. **Não adicione bibliotecas ou abstrações sem necessidade clara.** Justifique novas dependências no PR.
11. **Cantos, hovers e peças são os do app**: use as variáveis de `apps/web/src/tela/base.css` e as peças compartilhadas (DESIGN.md)
    antes de criar algo novo.

## Convenções

- TypeScript `strict`; pnpm workspaces; Vitest; ESLint + Prettier.
- Documentação e termos de produto em **português**. Código (identificadores, tabelas, rotas) em **inglês**.
  Glossário:
  - tarefa = `task`; objetivo = `goal`; item de objetivo = `goal_item`; compromisso = `commitment`;
  - registro = `entry`; revisão/fechamento = `review`; resultado = `outcome`; pulado = `skipped`.
- IDs UUIDv7 gerados no cliente.
- Commits pequenos e descritivos (estilo Conventional Commits: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`).

## Comandos

```bash
pnpm install                              # dependências (Node 22, pnpm 10)
pnpm typecheck && pnpm lint && pnpm test  # o mesmo que o CI roda
pnpm format                               # Prettier
pnpm --filter @geg/domain test            # só o motor de domínio
pnpm --filter @geg/api dev                # API local (wrangler dev + D1 local) em :8787
pnpm --filter @geg/api db:generate        # gera migração a partir de apps/api/src/db/schema.ts
pnpm --filter @geg/api db:migrate:local   # aplica migrações no D1 local
pnpm --filter @geg/api create-user -- --local   # cria usuário (senha digitada no terminal)
pnpm --filter @geg/web dev                # app web (Vite) com proxy de /api para o wrangler dev em :8787
pnpm --filter @geg/web build              # build do app (apps/web/dist), servido pelo Worker
pnpm --filter @geg/web build:android      # telas do app Android (dist-android); o APK sai do workflow Android
```

- **Ponta a ponta (antes de cada entrega com interface)**: `pnpm --filter @geg/web build`, depois
  `pnpm --filter @geg/api dev` (o Worker serve o build e a API em :8787) e, com um usuário local,
  `E2E_USUARIO=… E2E_SENHA=… pnpm --filter @geg/web e2e`. Usa o Playwright instalado na máquina; fica fora do CI.

- **Mudou o schema?** Edite `apps/api/src/db/schema.ts`, rode `db:generate` e faça o commit da migração
  gerada. Nunca edite migrações já aplicadas.
- O deploy (build do web + migrações remotas + `wrangler deploy`) roda pelo GitHub Actions a cada push na `main`
  (`.github/workflows/deploy.yml`).

## Estrutura

```
apps/api/          Worker Hono: rotas (src/routes), auth (src/auth), schema D1 (src/db), testes (test/)
apps/web/android/  App Android (Capacitor): plugin Geg, temas da abertura, widgets, abre.sh, widgets.sh
apps/web/          App web: telas (src/tela; Objetivos, Hábitos e Revisão em src/tela/mes), ponte com a API (src/dados), login, áreas, e2e/
packages/domain/   Motor de progresso puro: time, period, tracker, pace, snapshot, progress/*
packages/schemas/  Zod compartilhado (primitivos, DTOs, backup) + uuidv7()
prototipos/        Protótipos de referência aprovados e demos/ das rodadas visuais (fora do workspace, do lint e do CI)
```

## Manter a documentação viva

- Toda decisão nova ou alteração de regra **atualiza o documento correspondente no mesmo commit**.
  Decisões técnicas entram como ADR em ARCHITECTURE.md §10.
- Ao concluir uma etapa, marque-a no ROADMAP.md.
- Questões em aberto ficam em DOMAIN.md §8 (ou na seção equivalente) até serem decididas com o usuário.
- Em caso de ambiguidade nas regras de negócio, **pergunte ao usuário** em vez de assumir.
