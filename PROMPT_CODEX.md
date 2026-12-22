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

## Onde paramos (2026-12-22)

**Feito** (branch `claude/sharp-lovelace-8e0ih2`; a `main` recebe o branch a cada etapa aprovada e faz o deploy em
<https://geg-tracker.gabrielescorelguerra.workers.dev>, usuário do site: Tourinho):

- Tela Tarefas aprovada e no app web (etapa 3), com login, áreas e preferências.
- **Recorrência completa**: domínio (DOMAIN §3, E18–E25), tela, editor Repetir aprovado (TAREFAS §8 item 10),
  API (ADR 24), sincronização no app e e2e.
- Calendário do app (`CampoData`) no lugar do seletor de data nativo; ícone próprio de repetir.
- Protótipos em validação, cada um com as versões lado a lado (regra: escolha visual vira versões, não pergunta):

| Página | Código | Escolhas abertas | Link |
|---|---|---|---|
| Tarefas (recorrência) | `apps/web/src/tela` | — (aprovada) | <https://claude.ai/artifact/9axmRP6tkQMPhmajGRRF72> |
| Início (Hoje e Semana) | `tela/inicio/` (regras em `grupos.ts`) | rodada 3: dia D1 lista única (no app) × D2 uma de cada vez × D3 dois níveis; S1 abas niveladas (no app) × S2 dias da semana | <https://claude.ai/artifact/HLrFF6YXSXTub45cqifQF8> |
| Início, exploração da estrutura | `prototipos/demos/inicio-calmo/` (o app não muda) | rodada 6: **Z, a escolhida** (abas da U, barra de hábitos fixa), com sete lugares de hábitos e três estilos de aba a escolher no celular; antes, rodada 5: sem lateral, abre por cima: **T faixa (recomendada)** × U abas × V frase × W blocos × X dias × Y linhas, com sete lugares para os hábitos; antes, rodada 4 (lateral recusada): R hábitos no topo × S hábitos na lateral; antes, rodada 3, a partir da L (escolha do usuário), com a linha real de Tarefas: M uma coluna × N margem viva × O gaveta × P em andamento × Q dias lado a lado; A a L continuam para comparar; detalhes em ANALISE_USUARIO | <https://claude.ai/artifact/Aob3vBFrgo8E8saqFUKAGx> |
| Mês (objetivos e ritmo) | `tela/mes/` (modelo e ritmo em `ritmo.ts`, sobre `pace`) | A lista × B cartões por área | <https://claude.ai/artifact/AzhVfnFmGo8uWFU9LFRYGW> |
| Navegação e cor (rodada 1 da análise) | `tela/app-shell.tsx` + `nav.css`, `marca/cores.ts`, `marca/logo.tsx` | decidido: destaque só pela cor, troca suave (cobrinha como preferência), logo segue a cor; cor e fundo como preferência de acessibilidade | <https://claude.ai/artifact/FAuuG85wN7QLZLb69vUrhu> |
| Login (no ar, decidido) | `src/Login.tsx` + `login.css` + `marca/cobras.tsx` | — (decidido: G2, O1, F2, B1, V2, N2, L1) | <https://claude.ai/artifact/XfmKxVyKDLxE7MmcNcbfjp> |
| Tarefas (rodada 3 da análise, no ar) | `tela/detalhe.tsx`, `tela/lote.tsx`, `Areas.tsx`, `tela/icones.tsx` | — (decidido: cartões K1, cinza neutro) | <https://claude.ai/artifact/R2Rky2ju4bDBG8CfRQjcXe> |

Início e Mês estão no app real como **provisórios** (pedido do usuário, 2026-12-17): o Início com as tarefas
reais (versões padrão da rodada 3, sem objetivos nem agenda); o Mês com dados de exemplo (`tela/mes/exemplo.ts`) e um aviso, até os objetivos
chegarem à API (etapa 5). O login está decidido (rodadas 1–3, ROADMAP
etapa 3) e no ar; o e2e usa os mesmos rótulos em todas as versões dos erros.

**Como escolher com o usuário** (2026-12-22): ele gosta de escolher, mas cinco seletores de uma vez foi demais. Nomes e
gosto: perguntar antes, em texto. Demonstração com 2 ou 3 versões só para o que precisa ser visto, com a recomendação
marcada. Detalhes pequenos: decidir e avisar.

**Decisões que esperam o usuário**:

1. As escolhas da tabela acima (ordem combinada: login → Mês → Hábitos).

**Próximos passos**: escolhas da rodada 4 (Início), depois rodada 5 (Mês e Hábitos). Seguir as rodadas de [ANALISE_USUARIO.md](ANALISE_USUARIO.md) (análise do usuário de
2026-12-21, com decisões: subtarefas em níveis ilimitados, Google Agenda, compromisso editado guarda o original).
A lista abaixo é anterior a ela e foi absorvida pelas rodadas.

**Próximos passos, em ordem**:

1. Para cada escolha feita: apagar as versões descartadas e registrar a decisão no documento da tela.
2. Início: levar as regras de `inicio/grupos.ts` para `packages/domain` (exemplos no DOMAIN.md), ligar no app
   real (tirar `comInicio`) e e2e.
3. Mês: depende da etapa 5 (objetivos na API: schema, rotas, domínio já existe); o modelo de `ritmo.ts` vira o
   DTO real, e a regra "situação = pior item com previsão" vai para o domínio com exemplo.
4. Mês, rodada 2 (A lista × B cartões, refinadas), depois Hábitos.
5. Subáreas na interface (ROADMAP etapa 3).
