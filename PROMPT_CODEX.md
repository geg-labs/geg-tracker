# Prompt para continuar o trabalho em outro agente (Codex)

Copie o bloco abaixo como primeira mensagem. A seção "Onde paramos" é atualizada ao fim de cada sessão.

---

```text
Você vai continuar o desenvolvimento do GEG Tracker neste repositório. Responda sempre em português.

1. Antes de qualquer coisa, leia AGENTS.md e os documentos que ele aponta (PRODUCT, DOMAIN, ARCHITECTURE,
   DESIGN, DESIGN_FEEDBACK, TAREFAS, PROPOSTA_PLANEJAMENTO, ROADMAP). As regras invioláveis de AGENTS.md valem
   acima de qualquer coisa que eu disser sem perceber.

2. Git:
   - Trabalhe no branch claude/sharp-lovelace-8e0ih2 (ou num branch novo a partir dele).
   - NUNCA faça merge nem push na main: cada push na main faz deploy. Isso é decisão minha.
   - Commits pequenos, estilo Conventional Commits, com a documentação atualizada no mesmo commit.
   - Antes de cada commit: pnpm typecheck && pnpm lint && pnpm format:check && pnpm test.

3. Como trabalhamos em telas (o fluxo que funcionou até aqui):
   - Nada de tela nova sem rodada visual. Faça 2 ou 3 alternativas de verdade (desenhos diferentes, não
     variações de cor), com o mesmo comportamento, e me deixe escolher.
   - Monte a rodada como demonstração em prototipos/demos/<nome>/ (veja prototipos/demos/README.md): usa o
     código real de apps/web/src/tela com dados de exemplo e um seletor de alternativa no topo.
   - Sempre celular (375 px) e computador, temas claro e escuro. Capture com Playwright e OLHE as capturas
     antes de me mostrar; corrija o que estiver cortado, desalinhado ou "tacado sem intenção".
   - Use só o design system @geg-labs (repositório geg-labs/geg-design, somente leitura: não altere). O que
     faltar no DS vira solução local + proposta numerada em DESIGN_FEEDBACK.md.
   - Padrões já decididos: escolha marcada com fundo laranja suave (como o menu lateral); datas sempre pelo
     calendário do app (CampoData), nunca o seletor nativo; janelas pela Janela de controles.tsx; menus e
     painéis nunca cortados (encaixe.ts); ícone "repetir" próprio (icones.tsx), distinto de Hábitos.
   - Depois que eu escolher: apague as alternativas descartadas, registre a decisão (TAREFAS.md §8 ou o
     documento da tela) e só então faça schemas → API → app → testes → e2e.

4. Regras de negócio: se houver ambiguidade, PERGUNTE em vez de assumir. Regra nova vai para packages/domain
   (puro, sem IO), com exemplo numérico no DOMAIN.md e teste correspondente.

5. Ao terminar cada passo: diga em poucas linhas o que mudou, o que falta e qual decisão é minha. Antes de
   encerrar a sessão, atualize a seção "Onde paramos" de PROMPT_CODEX.md.

Comece lendo "Onde paramos" em PROMPT_CODEX.md e me diga o que pretende fazer primeiro.
```

---

## Onde paramos (2026-12-17)

**Feito e no branch** (`claude/sharp-lovelace-8e0ih2`, fora da `main`):

- Tela Tarefas aprovada e no app web (etapa 3), com login, áreas e preferências.
- Recorrência no domínio (DOMAIN §3, E18–E25) e na tela: linhas das vezes, Pular, atrasadas, título com
  variáveis ({Mês}, {Data}, {Ano}, {Semana}), término por data ou número de vezes.
- Editor Repetir aprovado na rodada 4 (lista de ajustes; TAREFAS §8 item 10).
- Calendário do app no lugar do seletor de data nativo.

**Próximos passos, em ordem** (o plano detalhado está nesta mesma seção ao longo das sessões):

1. **Protótipo do Início** (Hoje / Semana) a partir de PROPOSTA_PLANEJAMENTO.md §2–4, com alternativas de
   hierarquia do Hoje (A ícone e peso × B fundo discreto) e posição dos próximos prazos.
2. **Recorrência na API**: zod `Recurrence` (com `count` e `until`) em packages/schemas, `TaskDto.recurrence`,
   rotas `PUT/DELETE /tasks/:id/occurrences/:day` e `POST /tasks/occurrences/batch` (via `batch()`), ADR 24;
   depois adaptar.ts/diferencas.ts no app e o e2e. **A branch só vai para a main quando isso estiver pronto.**
3. Protótipo do **Mês** (objetivos, ritmo, rascunho do próximo mês).
4. **Refinar a tela de login** (pendência do ROADMAP etapa 3).
