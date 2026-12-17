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
   - Escolha visual que surgir no meio do trabalho: NÃO pare para perguntar. Faça as versões, selecionáveis
     no topo da demo, registre a escolha como aberta e siga; eu comparo depois. Regra de negócio ambígua:
     pergunte, mas, quando der, monte também as duas leituras como interruptor na demo.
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

## Onde paramos (2026-12-17, fim da sessão)

**Feito e no branch** (`claude/sharp-lovelace-8e0ih2`, fora da `main`):

- Tela Tarefas aprovada e no app web (etapa 3), com login, áreas e preferências.
- **Recorrência completa**: domínio (DOMAIN §3, E18–E25), tela (linhas das vezes, Pular, atrasadas, título com
  {Mês}/{Data}/{Ano}/{Semana}, término por data ou número de vezes), editor Repetir aprovado (rodada 4, lista
  de ajustes; TAREFAS §8 item 10), API (ADR 24: `tasks.recurrence` + `task_occurrences`, rotas
  `PUT/DELETE /tasks/:id/occurrences/:day` e `POST /tasks/occurrences/batch`), sincronização no app e e2e.
- Calendário do app (`CampoData`) no lugar do seletor de data nativo; ícone próprio de repetir.
- **Protótipo do Início, rodada 1** (`apps/web/src/tela/inicio/`, demo em `prototipos/demos/inicio/`,
  página <https://claude.ai/artifact/HLrFF6YXSXTub45cqifQF8>): Hoje com grupos sem duplicação, placar,
  sugestões e Replanejar; Semana com faixa de dias, foco, prazos e colunas no computador. Só aparece nas
  demonstrações (`comInicio`); no app real o Início segue "Em breve" até a aprovação.

**Decisões que esperam o usuário**:

1. Merge do branch na `main` (= deploy). A recorrência já está ligada à API, então o bloqueio que existia saiu.
2. Início: hierarquia do Hoje (A ícone e peso × B fundo discreto) e próximos prazos (depois do dia × pílulas no
   topo); demais questões em PROPOSTA_PLANEJAMENTO §8.

**Próximos passos, em ordem**:

1. Depois da escolha do Início: apagar a alternativa descartada, levar as regras de `inicio/grupos.ts` para
   `packages/domain` (com exemplos no DOMAIN.md), ligar o Início no app real (tirar `comInicio`) e e2e.
2. Protótipo do **Mês** (objetivos, ritmo, rascunho do próximo mês), rodada 1 com alternativas.
3. **Refinar a tela de login** (pendência do ROADMAP etapa 3), em alternativas.
4. Subáreas na interface (ROADMAP etapa 3).
