# Análise do usuário (2026-12-21) e rodadas planejadas

Lista enviada pelo usuário depois de revisar o que estava no ar, agrupada por tela, com as decisões dele no fim.
Cada rodada: demo com versões em `prototipos/demos/`, artifact e deploy. Marque aqui o que for entregue.

**Entregue**: rodada 1 (2026-12-21) — cor principal, destaque/transição da navegação (padrão D1 + T1, versões em
`prototipos/demos/navegacao`), logo L1 × L2, Configurações gerais × da tabela. Escolha do usuário (rodada 2 da navegação):
destaque só pela cor, troca suave, a cobrinha como preferência "Ao trocar de tela", logo acompanha a cor; o fundo
neutro virou preferência de acessibilidade ("Destaque da tela atual").

## Contexto
O usuário revisou o que foi feito e mandou uma análise geral. Os dois primeiros pontos:

1. **Cor principal configurável**: poder trocar a cor do app, além do laranja.
2. **Destaque da navegação**: ele não gosta da pílula laranja-clara atrás do item ativo na lateral. Quer opções
   de destaque novo e uma **transição suave** quando o item muda, algumas com **cobrinhas**.

Pela regra da sessão, escolha visual vira versões na demo, não pergunta. A rodada 2 do Mês (abaixo, já
aprovada) fica depois disso.

O que achei no código:
- O DS monta o tema inteiro a partir de `perfil.marca.primaria` em tempo de execução (`GegProvider` →
  `criarTemas`), então trocar a cor é trocar o perfil passado ao provider.
  - O perfil está em `apps/web/src/tela/perfil.json` e é montado em `Raiz.tsx`.
  - O laranja tem ajustes em `sobrescrever` para o tema claro.
- As preferências ficam em `users.preferences` (JSON). Uma chave nova não precisa de migração:
  - entra em `packages/schemas/src/preferences.ts` (padrão e leitura tolerante);
  - passa por `dados/preferencias.ts`.
- A lateral e a barra de baixo são `Lateral`/`NavegacaoInferior` do DS. O destaque vem do CSS do DS
  (`.geg-lateral [aria-current=page]` com `--geg-primaria-suave`). Sobrescrevo localmente, sem tocar no
  geg-design, e registro uma proposta no DESIGN_FEEDBACK.

## 1. Cor principal
- **Preferência** `accentColor` em `preferences.ts`. A paleta tem uns 7 tons escolhidos para funcionar nos
  temas claro e escuro:
  - laranja (atual, padrão);
  - terracota;
  - verde;
  - petróleo;
  - azul;
  - roxo;
  - rosa.

  Cada tom tem os ajustes de contraste do tema claro, como o laranja tem hoje; confiro o contraste do texto
  primário com o validador do DS (`validarPerfil` avisa).
- **Mapa de cores**: novo `apps/web/src/marca/cores.ts` com o mapa cor → `marca` do perfil. Função
  `perfilCom(cor)` usada em `Raiz.tsx` e nas demos.
- **Configurações → Aparência**: linha "Cor principal" com amostras redondas, no padrão das outras escolhas
  (`Escolhas`/`Linha` em `configuracoes.tsx`), salva na conta e aplicada na hora.
- **A logo acompanha a cor?** Duas versões na demo:
  - **L1**: a logo fica sempre laranja (é a marca);
  - **L2**: a logo segue a cor, com o PNG tingido via CSS e o glifo em branco.
- **Testes**: schemas (chave nova, padrão e valor inválido caindo no padrão) e e2e (trocar a cor e recarregar
  mantém).

## 2. Destaque do item ativo e transição
Vale na lateral do computador e na barra de baixo do celular. Arquivos:
- `tela/app-shell.tsx`: um indicador absoluto medido pelo item ativo, que dá a posição para as transições;
- novo `tela/nav.css`.

Sem biblioteca: CSS e um `useLayoutEffect` que mede o item.

**Destaque (D)**, versões:
- **D1 · Barra lateral**: traço vertical fino na cor principal à esquerda do item; texto e ícone na cor
  principal; sem fundo.
- **D2 · Fundo neutro**: pílula em cinza da superfície (sem laranja); só o ícone na cor principal.
- **D3 · Cobrinha sob o item**: um traço curto e ondulado da cobrinha sob o texto (no celular, sob o ícone);
  texto em negrito.
- **D4 · Ponto**: ponto pequeno na cor principal antes do texto (no celular, acima do ícone); texto em
  negrito.

**Transição (T)**, versões:
- **T1 · Deslizar**: o indicador escorrega do item antigo ao novo (posição e altura, ~260 ms, easing suave).
- **T2 · Esmaecer**: o antigo some e o novo aparece no lugar, cruzados.
- **T3 · Cobrinha que rasteja**: o indicador vira um traço ondulado que se estica do item antigo até o novo e
  recolhe na ponta, como uma cobra indo.
- **T4 · Cobrinha desenhada**: o destaque do novo item é riscado na hora (`stroke-dashoffset`, como a entrada
  do login).

Com "menos movimento" no sistema ou Animações desligadas nas Configurações, a troca é instantânea.

## 3. Demo e entrega
- Demo nova `prototipos/demos/navegacao`:
  - eixos D1–D4, T1–T4, Cor (a paleta) e L1/L2;
  - app em celular e computador;
  - clicar nos destinos mostra a transição.
- O app real fica com:
  - **D1 + T1** como padrão até a escolha (sai a pílula, de que ele não gosta);
  - a cor principal já configurável nas Configurações.
- Docs:
  - TAREFAS §6 / Configurações (cor principal);
  - DESIGN_FEEDBACK (proposta: indicador animado e cor por preferência no `Lateral`/`NavegacaoInferior`);
  - ROADMAP;
  - PROMPT_CODEX "Onde paramos";
  - README de demos.
- Checagens: `pnpm typecheck && pnpm lint && pnpm format:check && pnpm test`, e2e em segundo plano.
- Commit e push no branch; criar o artifact da demo; deploy para `main`, conferindo o run.
- Mando ao usuário só a gravação/captura das transições de cobrinha (T3/T4), que vale ver em movimento.

## 3b. Login, rodada 4 (pontos da análise)
Arquivos: `Login.tsx`, `login.css`, demo `prototipos/demos/login`.

- **Logo "jogada", pouco harmoniosa**:
  - no celular, o ícone 48 está solto sobre o título;
  - no painel, o glifo está solto sobre o nome.

  Versões:
  - **G1**: ícone e nome lado a lado, numa linha (lockup);
  - **G2**: ícone maior com o nome logo abaixo, como um bloco único;
  - **G3**: só o nome com o glifo pequeno embutido antes, no lugar do ícone.
- **Autocomplete azul**: neutralizar o fundo do autofill do navegador. Usar `:-webkit-autofill` /
  `:autofill`, com `box-shadow` inset na cor do campo e `-webkit-text-fill-color` do texto, nos dois temas.
  Sem versões, é correção.
- **Mostrar/Ocultar**: versões
  - **O1**: ícone de olho (olho / olho riscado; desenhar no traço do DS se não houver) com `aria-label`;
  - **O2**: texto, como hoje.
- **Frase "Entre para ver o seu dia"**: o usuário não gosta. Versões de texto:
  - **F1**: sem frase;
  - **F2**: "Tarefas, hábitos e objetivos num lugar só.";
  - **F3**: "Bom te ver de novo.".
- **Botão Entrar**:
  - hover refinado;
  - uma cobrinha também por baixo (versões: **B1** cobrinha só no hover × **B2** cobrinha sempre visível,
    discreta, por baixo);
  - a cobrinha mexe enquanto o botão está pressionado (`:active`), não só depois do clique;
  - a saída do hover deixa de sumir de repente: transição de opacidade e o movimento desacelera até parar,
    em vez de cortar a animação.
- **Entrada**: o usuário gostou, mas quer mais rápida. Encurtar de 1000 ms para ~650 ms (traço mais rápido,
  engrossar mais cedo) e começar a carregar os dados do app em paralelo com a animação. Versões **V1** ~650 ms
  × **V2** ~800 ms.

## 3c. Início, rodada 2 (pontos da análise)
Arquivos: `tela/inicio/*` e `grupos.ts`; demo `prototipos/demos/inicio`.

**Geral**
- O seletor Hoje/Semana destoa da estética do app. Versões:
  - **S1**: abas com sublinhado (mesma linguagem do destaque da navegação escolhido);
  - **S2**: título grande clicável ("Hoje ▾" / "Semana") no cabeçalho;
  - **S3**: duas palavras soltas, a ativa em negrito com cobrinha curta sob ela.

**Hoje**
- O placar "0 de 0" solto e o "+1" extra não se explicam:
  - esconder o placar quando não há nada para hoje;
  - o "+N" ganha rótulo ("+1 feita fora do plano") ou sai. Versões: **P1** sem +N × **P2** com rótulo.
- **Vazio**: tirar a frase longa. Versões:
  - **V1**: a seção "Para hoje" some;
  - **V2**: a seção fica com "Vazio" discreto.
- **Nomes das seções**: renomear "Próximos prazos" e "Se sobrar tempo". Candidatos, como versões de texto:
  - "Vence em breve" / "Prazos chegando";
  - "Sugestões" / "Pode adiantar".
- **"Todas as tarefas"**:
  - vira um link com seta que mostra claramente que leva a Tarefas;
  - ao voltar para Início, ele abre em Hoje. Hoje volta em Semana: o estado da aba precisa ser corrigido, e a
    aba deve lembrar a última escolha só dentro do Início, sem vazar.
- **Linha de tarefa verbosa** ("sem data nem prioridade"): tirar o texto de ausência, mostrar só o que existe
  (área, prazo, prioridade).
- **Abrir os detalhes da tarefa a partir do Início**: reutilizar o painel ou página de detalhe da tela Tarefas
  (`tela/detalhe.tsx`), como já acontece lá.
- **Agenda do dia**: depende da conexão com o calendário (abaixo). Até lá, um bloco "Agenda" com os
  compromissos que já existem no app (tarefas com horário, se houver).

**Semana**
- **Calendário**: o usuário gostou do calendário pequeno, mas os símbolos não se explicam (losango etc.).
  - Símbolos mais claros: prazo obrigatório × data alvo × planejado.
  - Uma legenda curta e uma dica ao passar o mouse ou tocar.
- **"Foco da semana"**: não ficou claro o que é. Explicar com um subtítulo ("o que você marcou como foco")
  ou trocar o nome. Versões de nome.
- **"Prazos da semana"**:
  - está jogado e o nome é ruim;
  - reorganizar em blocos: prazos (agrupados por dia), próximos prazos (depois da semana), tarefas demoradas
    (estimativa alta);
  - formatação no padrão das listas do app.

**Calendário externo**
- Mostrar no Hoje (agenda) e na Semana só os eventos "do topo" (dia inteiro), não todos.
- Isso é uma integração nova (OAuth com Google Agenda ou um link ICS), que fica para depois desta rodada e
  pede decisão: qual calendário e como conectar. Entra como pergunta ao usuário e item do ROADMAP, não nesta
  rodada visual.

## 3d. Tarefas (pontos da análise)
Arquivos: `tela/detalhe.tsx`, `tela/*` da tabela, `Areas.tsx`, `tela/configuracoes.tsx`, `tela/icones.tsx`.

- **Subtarefa de subtarefa**: hoje é bloqueado de propósito, porque a regra decidida é de **dois níveis**
  (DOMAIN §3 Hierarquia, TAREFAS 8d).
  - Mudar isso mexe no domínio: progresso derivado em cascata, status derivado da mãe, mover e seleção em
    lote, recorrência de subtarefa.
  - É **regra de negócio: perguntar ao usuário** quantos níveis (3? ilimitado?) antes de implementar.
  - Depois: DOMAIN (exemplo numérico) + teste + API + tela.
- **Laranja nos cartões do detalhe** (fundo laranja-claro dos cartões Status, Prioridade, Quando…). Versões
  do fundo dos cartões:
  - **K1**: superfície neutra (cinza quente);
  - **K2**: sem fundo, só contorno fino;
  - **K3**: tom da cor principal bem mais leve (o atual, suavizado).

  Segue a cor principal escolhida (item 1).
- **Texto agressivo**: a explicação no menu "Ideal até" está em caixa alta. Mudar para texto normal, menor, em
  cor secundária. Rever todas as explicações em caixa alta dos menus (é o cabeçalho de seção sendo usado como
  explicação).
- **Linha aberta no detalhe forte demais**: a linha da tarefa com o detalhe aberto deve ter a mesma intensidade
  suave do hover.
- **Criar e editar área** (`Areas.tsx`):
  - clicar no nome edita no lugar;
  - clicar no ícone abre um mini menu com os ícones, as cores atuais e uma **cor personalizada** (seletor de
    cor);
  - consertar o travamento ao escolher a cor;
  - paleta de cores da área com tons próprios, levemente deslocados, para não copiar a do Notion. O modelo da
    área precisa aceitar cor personalizada (hex): confirmar no schema da área/categoria; se for enum, ampliar
    com `#rrggbb` validado (zod), sem migração se a coluna já for texto.
- **Mais ícones de área**: ampliar o conjunto em `tela/icones.tsx` (casa, trabalho, saúde, estudo, dinheiro,
  viagem, pessoas, lazer, esporte, música, pets, carro, comida, compras, espiritualidade, projeto…), no traço
  do DS.
- **Configurações gerais × configurações da tabela**:
  - uma página "Configurações" geral (destino ou acesso pela engrenagem da lateral) com aparência (tema, cor
    principal, animações), áreas e conta (sair);
  - as configurações da tela Tarefas ficam só com o que é da tabela (colunas, prioridade, status, progresso,
    criação, detalhe).

## 4. Mês, rodada 2 (refeita com a análise)
A análise muda a ideia da tela.

**Duas partes separadas**, como no Notion do usuário:
- **Progresso**: os objetivos para acompanhar, sem poluição.
- **Registrar**: todos os itens de todos os objetivos juntos, ordenados pela prioridade do objetivo, para
  registrar rápido.

Isso substitui o "abrir o objetivo e registrar dentro" da rodada 1. A preocupação dele é que os objetivos
compitam com as tarefas comuns. Por isso o equilíbrio objetivo × tarefa vem no Hoje e na Semana (ponto aberto
abaixo).

**Cabeçalho**
- Sai a linha verbosa "6 objetivos 1 cumprido…" e sai o "Dia 19 de 31 · faltam 12 dias".
- Entram dois números grandes, legíveis de relance: **"X% do mês passou"** e **"Y% dos objetivos
  concluídos"**.
- A situação vira indicador compacto (pontos coloridos com número, clicáveis para filtrar).

**Progresso (lista de objetivos)**
- O ícone vira o **da área do objetivo**. No exemplo aparecia a etiqueta genérica porque as áreas não estão
  configuradas no app. No app, os exemplos passam a usar as áreas reais do usuário quando existirem.
- **Barra**: o traço preto não se explica. Versões:
  - **B1**: cor por situação (verde no ritmo, amarelo abaixo, vermelho muito abaixo);
  - **B2**: cor da área, com a marca do esperado como uma cobrinha curta;
  - **B3**: cor da área, com a parte que falta para o esperado hachurada.

  Em todas, legenda curta "a marca é onde você deveria estar hoje" (dica ao passar o mouse ou tocar).
- **Aberto menos poluído**: motivação + lista enxuta dos itens com progresso, sem botões de registro (eles
  ficam na parte Registrar).

**Registrar**
- Cada item aparece como o que ele é:
  - **tarefa**: caixa de concluir, como uma tarefa da tela Tarefas;
  - **quantidade** ("10 aulas"): contador com **+ menor**;
  - **hábito**: grade dos dias do mês. O usuário perguntou se a grade fica boa nos objetivos ou só em Hábitos.
    Minha recomendação: mostrar no Registrar a grade compacta dos dias do mês (marcar hoje com um toque) e
    deixar a grade completa e o histórico para Hábitos. Versões:
    - **H1**: grade compacta aqui;
    - **H2**: só "hoje ✓" aqui, grade só em Hábitos.
- Ordenado pela prioridade do objetivo, com o nome do objetivo como rótulo pequeno.

**Rascunho do próximo mês**
- Deixa de ocupar uma coluna. Versões:
  - **J1**: botão discreto "Rascunho de janeiro · 3" no cabeçalho, que abre uma janela;
  - **J2**: linha recolhida no fim da página;
  - **J3**: ícone com contador ao lado do título do mês.

**Editar objetivo**
- **Modo de edição** (botão "Editar objetivos"), com aviso sobre editar ao longo do mês: mudar compromisso no
  meio do mês muda o ritmo, e a mudança fica registrada para o fechamento.
- Nele: editar título, motivação, área, prioridade e itens; criar objetivo (formulário único, compromisso
  padrão = restante).
- A regra do aviso é sugestão de texto. Se "editar no meio do mês" precisar de regra de domínio (ex.: guardar o
  compromisso original), **perguntar ao usuário**.

**Ritmo em números (PRODUCT §7)**
- `detalheRitmo` em `ritmo.ts`, com teste, mostrado no detalhe do item: esperado até hoje, diferença,
  necessário por semana, previsão, data estimada (estimativa).

**Ponto aberto: objetivo no Hoje e na Semana**
Como os itens de objetivo aparecem ao lado das tarefas comuns sem competir.

Proposta em versões na demo do Início (item 3c), para avaliar junto:
- **E1**: bloco próprio "Objetivos hoje", com os itens que pedem algo hoje (abaixo do ritmo ou hábito de hoje);
- **E2**: misturados na lista do dia, com marca do objetivo, dentro do limite de foco.

**Entrega**: demo `prototipos/demos/mes` com os eixos B, H e J; artifact `50f0992b-…`; o app fica com B1, H1
e J1.

## 5. Hábitos, rodada 1 (protótipo)
O usuário diz que é essencial ver os dias do mês. A tela Hábitos é nova (hoje "Em breve"). Os hábitos ainda não
estão na API (etapa 4, `tracker` já está no domínio), então ela começa como protótipo com dados de exemplo, como
o Mês.

Conteúdo:
- lista de hábitos com a **grade dos dias do mês** (feito, pulado, vazio, hoje), marcar hoje com um toque e
  registrar retroativo tocando no dia;
- sequência atual e % do mês;
- meta do hábito (ex.: 20 dias).

Versões:
- **G1**: grade em linha (31 quadradinhos por hábito, compacta);
- **G2**: calendário do mês por hábito (7 colunas, como um mês de agenda).

Um gráfico de evolução por mês fica na Revisão (abaixo), com um atalho a partir do hábito.

O mesmo componente de grade é usado no Registrar do Mês (H1).

## 6. Revisão, rodada 1 (protótipo)
Também é uma tela nova. Estatísticas (PRODUCT §8), com o mês atual e a comparação com os anteriores.

Blocos:
- **Objetivos**: cumpridos, parciais, não alcançados; taxa por mês.
- **Tarefas**: concluídas, atrasadas, prazos cumpridos (alvo × obrigatório separados).
- **Hábitos**: evolução por mês por hábito (gráfico de linha ou barras, % de dias cumpridos), com heatmap.
- **Por área**: onde o tempo foi.

Tarefas já têm dados reais na API: concluídas, atrasadas e prazos podem ser reais desde já; objetivos e
hábitos ficam com exemplo até as etapas 4 e 5.

Ler a skill de dataviz antes dos gráficos. Usar os componentes de gráfico do DS (`GraficoMeta`,
`CalendarioMes`…) onde servirem; registrar no DESIGN_FEEDBACK o que faltar.

Versões:
- **Q1**: painel de cartões com números grandes e um gráfico por bloco;
- **Q2**: relatório em rolagem, como uma revisão narrada ("Em dezembro você…").

## Ordem das rodadas (uma demo e um deploy por rodada)
1. ✅ **Base visual**: cor principal + destaque e transição da navegação + página de Configurações gerais (§1, §2,
   parte de §3d).
2. ✅ **Login** (§3b), que é rápido: decidido G2, O1, F2, B1, V2, N2 e L1 (2026-12-21).
3. ✅ **Tarefas** (§3d): no app (2026-12-22), com subtarefas em níveis ilimitados e cartões em cinza (K1).
4. **Início** (§3c): no app (2026-12-22) com as versões padrão; escolhas em aberto na demonstração, com E1/E2 de
   objetivos no dia.
5. **Mês** (§4) e **Hábitos** (§5) juntos, porque compartilham a grade e o Registrar.
6. **Revisão** (§6).

7. **Google Agenda** (rodada própria, depois da 4).

Lista do usuário completa ("cabou", 2026-12-21).

## Decisões do usuário (2026-12-21)

**Subtarefas: níveis ilimitados.** Muda DOMAIN §3 e TAREFAS 8d, na rodada 3.
- Domínio:
  - progresso e status derivados em cascata (folhas contam; a mãe deriva das filhas, recursivo);
  - mover impede ciclo (não pode mover para dentro de um descendente);
  - a área segue a raiz;
  - a recorrência continua só no primeiro nível. Se surgir dúvida, pergunto.
- Exemplos numéricos no DOMAIN + testes.
- API: `parent_id` já é lista de adjacência; validar ciclo.
- Tela:
  - recuo por nível com limite visual (a partir do 4º nível o recuo para de crescer e aparece "↳ n");
  - "Adicionar subtarefa" em qualquer nível;
  - seleção em lote ignora descendentes de marcados.
- e2e: criar neto e concluir em cascata.

**Calendário: Google Agenda.** Só leitura, só eventos de dia inteiro.
- Precisa de um cliente OAuth do Google (o usuário cria no Google Cloud; passo a passo no doc).
- Segredos via `wrangler secret`, nunca no chat.
- Tabela nova para o token, com migração gerada por `db:generate`, filtrada por `user_id`.
- Rota de conexão e de leitura com cache curto.
- ADR em ARCHITECTURE §10.
- Botão "Conectar Google Agenda" nas Configurações gerais.
- Na rodada 4 o Início já reserva o bloco Agenda com dados de exemplo; a integração real é a rodada 7.

**Editar objetivo no mês: vale o novo e guarda o antigo.**
- O compromisso alterado guarda o original e a data da mudança: no domínio, um histórico de compromisso do
  `goal_item` (versão), nunca sobrescrever.
- Ritmo e progresso usam o atual.
- O fechamento mostra "ajustado de 10 para 6 em 15/12".
- DOMAIN com exemplo e teste.
- Na rodada 5 (protótipo) o modo de edição já mostra o aviso e o "ajustado de"; o modelo real vem na etapa 5.

**Grade de hábito no Mês**: fica como versões H1 × H2 (a minha recomendação é H1, grade compacta).

## Verificação
- Testes de schemas verdes.
- e2e: login, tarefas e troca de cor que persiste.
- Demo de navegação com as 4×4 combinações funcionando nos dois tamanhos e temas.
- Site com a nova lateral e a cor configurável.

## Respostas durante a rodada 4 (2026-12-22)

- Início: título com menu e palavras com cobrinha descartados; abas só se na mesma altura das de Tarefas; nomes das
  seções ruins; quer algo além de listas; objetivos misturados com critério; frase no dia vazio; mostrar o feito hoje.
- Configurações: a grade de ícones da área não rolava (corrigido: vale para todo painel comprido); prévias também nas
  gerais (feito); a volta entre gerais e tabela parecia uma nova camada (feito: o voltar diz para onde leva).

## Exploração do Início (2026-12-22)

Pedido: tela inicial mais limpa e tranquila, ambiente de execução e não dashboard, com 4 a 6 propostas estruturalmente
diferentes, mesmos dados, dia cheio incluído. **O app não muda até a direção ser escolhida.**
Demonstração: `prototipos/demos/inicio-calmo/`, <https://claude.ai/artifact/Aob3vBFrgo8E8saqFUKAGx>.

Leitura da tela atual: tudo tem o mesmo volume; a linha mostra até oito informações; o mesmo dado aparece duas ou três
vezes; duas colunas de peso igual; o calendário precisa de legenda; replanejar vem antes da primeira tarefa; tempo livre
fica aberto sem ter sido pedido.

Visível sem rolar no computador, dia cheio (a demonstração nova inclui hábitos e um compromisso a mais):

| | Controles | Ícones | Palavras | Cores |
|---|---|---|---|---|
| App hoje (D1 com abas) | 49 | 51 | 189 | 16 |
| A · Enxuta | 47 | 32 | 158 | 8 |
| B · Palco | 16 | 1 | 65 | 3 |
| C · Em palavras | 19 | 4 | 113 | 1 |
| D · Linha dos dias | 25 | 13 | 132 | 2 |
| E · Combinado do dia (escolhendo) | 13 | 0 | 124 | 3 |

Comum a todas: a linha tem marcar, título e um fato; a prioridade é a ordem; vermelho só para o que venceu; feito e
replanejar vêm depois; concluir e adiar têm Desfazer.

Regras que a escolha pode exigir (hoje só na demonstração, a decidir com o usuário antes de ir para o domínio):

- Tarefa vencida ou que vence hoje e foi levada para outro dia sai de hoje. No app ela continuaria aparecendo.
- Mudar o dia de uma vez só de uma tarefa que repete.
- E: guardar o combinado do dia (o que foi escolhido, e se vira parte da Revisão).

### Rodada 2 (2026-12-22): frase, combinado e dias

O usuário escolheu amadurecer C (frase), E (combinado) e D (dias), e pediu combinações, estados do dia e avaliação de
uso por meses. Receios dele: frase virar atrito; combinado virar ritual obrigatório ou camada redundante; juntar tudo e
recriar a sobrecarga. As propostas da rodada 1 continuam na mesma demonstração.

Ideia que sustenta a rodada: **o combinado não é uma entidade nova**. Estar no dia = plano para hoje ou prazo de hoje.
Vencidas, deixadas para trás e itens de objetivo abaixo do ritmo fazem uma pergunta só: em que dia isso entra?

| | O que é | Toques num dia comum (celular) |
|---|---|---|
| F · Frase e lista | frase como título, lista sempre inteira | 9 |
| G · Frase em linhas | linhas fixas com número e prévia; lembra o que ficou aberto | 10 |
| H · Até aqui | uma lista e uma linha que se arrasta: acima é hoje | 7 |
| I · Só o que falta decidir | sugestão agrupada por dia, aceita de uma vez | 8 |
| J · Dias em uma linha | um dia aberto por vez, os outros em uma linha | 9 |
| K · Dias e combinado (recomendada) | J + I dentro do "antes" + frase como título de hoje; no fim, amanhã abre | 8 |
| L · Três momentos | manhã com H, dia em letra grande, fecho | 8 |

Dia comum = planejar, concluir três, adiar uma, marcar dois hábitos, no dia cheio (contado por `passeio2.cjs`).

Regras do protótipo, **a confirmar com o usuário** antes de ir para o domínio (somam-se às da rodada 1):

- Sugestão: hoje enquanto a soma couber no costume (4 h de exemplo, 30 min de folga); depois, o primeiro dos próximos
  dias com até 2 h. Vencidas primeiro, depois as deixadas para trás, depois objetivos; por prioridade.
- Sem estimativa conta 15 min; rápida, 5 min. Ex.: 30 + 35 + 15 (sem estimativa) = 80 min, mostrado como "1 h 30".
- O costume viria do que foi concluído nas últimas semanas.
- O que vence hoje já está no dia; para sair, precisa ganhar outro dia.
- "Agora não" não muda nenhuma data. Em H, o que fica abaixo da linha volta a perguntar no dia seguinte.
- Item de objetivo com dia dado: hoje só existe na demonstração.

### Rodada 3 (2026-12-22): evoluções da L

O usuário escolheu a L como base. Não gostou de: tarefas sem área, prioridade e estado; ordem que parecia obrigatória;
assumidas, com prazo e a replanejar numa lista só; hábitos como caixas de marcar; rodapé desorganizado; "pedem um dia".

O que vale para as cinco:

- **Tarefa**: é a linha da tela Tarefas, com os mesmos seletores de estado e prioridade, na versão compacta que o app já
  tem. Densidades compacta, normal e detalhada (área por extenso, tempo e pílula de estado). As ações (concluir,
  começar, planejar) aparecem ao apontar; no celular, em "⋯".
- **Liberdade**: qualquer tarefa pode ser iniciada, concluída, adiada ou arrastada. A ordem é só visual.
- **Três grupos**: "No plano de hoje" (plano para hoje), "Vence hoje, fora do plano" (prazo de hoje sem plano para
  hoje) e "Para replanejar" (vencidas, deixadas para trás e objetivos sem ritmo), com um dia sugerido por tarefa.
- **Frase**: resumo e filtro, em tamanho de texto comum e com números ("7 para replanejar").
- **Cor principal**: hoje, o quanto do dia foi assumido e o que está em andamento.

| | Estrutura | Hábitos | Calendário e próximos dias | Tempo livre |
|---|---|---|---|---|
| M · Uma coluna | tudo em sequência | linhas com anel e últimos dias | semana no cabeçalho | ao acrescentar tarefa |
| N · Margem viva (recomendada) | lista e margem | fio da semana, nas colunas dos dias | margem | ao acrescentar tarefa |
| O · Gaveta | lista e gaveta que fecha ao terminar de planejar | anéis no topo | gaveta | gaveta |
| P · Em andamento | filtros à esquerda, "Fazendo agora" no topo | níveis que enchem | setas ao lado da data | ao acrescentar tarefa |
| Q · Dias lado a lado | antes, hoje, depois | sete dias em colunas | a própria tela | ao acrescentar tarefa |

Regras do protótipo, **a confirmar com o usuário** (somam-se às da rodada 2):

- O que vence hoje **não** entra sozinho no plano (na rodada 2 entrava): fica num grupo próprio até ser incluído.
- A ordem escolhida ao arrastar vale só para o dia; ainda não existe campo para ela.
- Pular um item de objetivo o leva para amanhã.
- Hábitos na demonstração: sim ou não, quantidade com meta diária, vezes por semana e escala. Todos podem ser pulados.

### Rodada 4 (2026-12-22): uma coluna e lateral

O usuário ficou com a coluna única (M), também no computador, mais a gaveta (O). Não gostou de: hábitos no fim da página,
a frase, eventos numa linha sob a data, fundo na tarefa em andamento, estilo dos botões rápidos, barra "3 h 30 de 4 h",
dia sugerido em etiqueta, "Ver" à direita e seletores da gaveta soltos, que mudavam de lugar ao abrir.

- **Coluna**: data, frase, eventos (folhinha com o dia, hoje e os 7 dias seguintes), "Plano de hoje" e "Vence hoje, fora
  do plano", sempre visível. A barra do plano mostra só tarefas feitas sobre o total.
- **Lateral**: botões fixos, com um assunto por vez: Replanejar, Próximos dias, Tempo livre e Feitas hoje. No celular
  viram uma faixa acima da navegação, e o assunto abre em folha.
- **Replanejar**: cada tarefa diz de onde veio (venceu, estava planejada para tal dia, sem dia, objetivo abaixo do ritmo)
  e abre, pela esquerda, sete dias com o número de tarefas de cada um. Escolher um dia abre a próxima.
- **Tempo livre**: "Qualquer", 15 min, 30 min, 1 h e "+" para outro tempo; tocar de novo desmarca.
- **Hábitos**: ao apontar, "+" nos de quantidade e "✓" nos de concluir. Dois lugares para comparar:
  **R, no topo da coluna (recomendada)** × **S, num botão da lateral**.
- **Tela Tarefas (app)**: círculo de status como padrão e atalhos começar/parar e concluir na linha (TAREFAS §6).

### Rodada 5 (2026-12-22): sem lateral, abre por cima

O usuário não gostou da lateral direita ("nada a ver com a estética") e pediu seis opções preliminares, com algo no topo
que abre uma seção bem indicada, e os hábitos como escolha à parte.

| | Como abre | Hábitos, por padrão |
|---|---|---|
| **T · Faixa que abre (recomendada)** | botões sob a data; a seção fica presa ao botão | um dos botões |
| U · Abas | abas como as de Tarefas; troca a página | círculos na aba Hoje |
| V · Frase que abre | trechos da frase | um trecho |
| W · Blocos com prévia | quatro blocos que já mostram um pouco | bloco com os círculos |
| X · Dias no topo | para trás, hoje e os próximos dias | linhas depois do plano |
| Y · Linhas que abrem | linhas com setinha à esquerda; várias abertas | uma linha com os círculos |

- **Hábitos em qualquer uma**: 1 círculos no topo, 2 pílulas que enchem, 3 junto das tarefas, 4 só os que faltam, 5 barra
  embaixo, 6 botão na data, 7 grade da semana (corrige dias anteriores). O toque tem resposta (o círculo cede, sai uma onda
  e, nos de quantidade, sobe o valor somado). Completo e apontado, mostra desfazer, somar ou editar.
- **Replanejar**: campo "Escolher dia" com o menu de plano de Tarefas. Depois da escolha a tarefa continua na lista, com
  "Foi para amanhã" e Desfazer, e pode mudar de novo; sai quando a seção fecha e abre.
- **Semana**: sozinha na tela, sete dias em colunas na largura toda, com arrastar entre dias.
- **Nova tarefa**: o mesmo criador da tela Tarefas, já com o dia preenchido.

### Rodada 6 (2026-12-22): a escolhida

O usuário escolheu as **abas (U)** e a **barra de hábitos embaixo**, fixa e na mesma posição mesmo com a tela vazia. É a
proposta **Z**.

- **Topo**: título e abas, sem a frase de resumo. As abas são o componente da tela Tarefas.
- **Linhas**: as da tela Tarefas sem estilo por cima (seta da subtarefa no canto, hover, atalhos, menu de botão direito).
- **Eventos**: três por vez (dois no celular), com setas para avançar e voltar.
- **Replanejar**: o calendário e a margem do menu estavam tortos porque o estilo base do laboratório vencia o do app. O
  campo e o aviso dizem "Esta semana" ou "Próxima semana", não mais "Na semana".
- **Celular, escolhido**: abas **só com ícone** (o nome da aba abre a página) e hábitos **junto das tarefas**, logo depois do
  plano. As outras versões seguem na página para comparar.
- **Contador de Replanejar**: o mesmo selo do número ao lado de "Principais" em Tarefas; no celular, menor, sobre o ícone.
- **No app** (não só na demonstração): "Ajustes" entra na barra de baixo do celular e abre as Configurações gerais; os
  controles de Tarefas cabem a partir de 320 px (antes, a engrenagem sumia em telas de até uns 380 px).
- **Regra de padronização**: componente que já existe em Tarefas (abas, linha, menu, calendário) é usado como está.
- **No app desde 2026-12-22** (`apps/web/src/tela/inicio/`, regras no DOMAIN §5.9). Fora por enquanto, porque ainda não
  têm dados na API: faixa de eventos e hábitos. Também ficou fora arrastar para ordenar o plano, já que tarefas não têm
  ordem manual (DOMAIN §3). A vez de uma tarefa que repete não muda de dia: em Replanejar, o botão é "Pular esta vez".
- **Navegação**: Início, Tarefas, Hábitos, Mês, Revisão (pedido do usuário).

## Mês, rodada 2 no protótipo (2026-12-22)

O usuário pediu Mês ou Hábitos, o que fosse melhor agora, e deixou as decisões comigo. Escolhi o Mês, porque os objetivos
são a base e a régua de dias dele serve depois à tela Hábitos. **Tudo aqui espera a aprovação dele**; o app não mudou.

- **Abas**: Progresso, Registrar e Janeiro, o mesmo componente de Tarefas e do Início. O rascunho do próximo mês é uma aba
  com contador, em vez de J1, J2 ou J3.
- **Topo de Progresso**: "52% do mês passou" sobre "56% dos objetivos feitos", com barras da mesma largura, para comparar
  de relance. O segundo número é a média do progresso dos objetivos, não a contagem dos cumpridos.
- **Situação**: pontos coloridos com número (Abaixo, No ritmo, Cumpridos, Sem ritmo), que filtram a lista. "Sem ritmo" é o
  objetivo só de tarefas, que não tem previsão.
- **Objetivo**: uma linha, com o ícone da área. Aberto, mostra a motivação e os itens; frase de ritmo só em quem está abaixo.
- **Barra**, para escolher: listrado (o que já devia estar feito; recomendado) × cobrinha × cor da situação. O esperado do
  objetivo é a média do esperado dos itens; tarefa conta só o que está feito.
- **Registrar**: todos os itens numa lista, pela prioridade do objetivo. Quantidade contada em unidades soma 1 no "+"; as
  outras (reais, km) perguntam o valor. Os cumpridos ficam recolhidos no fim, e a linha não pula na hora de marcar.
- **Hábitos em Registrar**, para escolher: dias do mês (recomendado) × só hoje. No celular, tocar no nome abre o calendário.
- **Janeiro**: rascunho e "Continuar de dezembro", que leva só o que falta (32 de 60 km feitos viram 28 km em janeiro).
- **Editar**: título, motivação, área, prioridade, itens e metas, com o aviso de que vale a meta nova. A antiga aparece como
  "era 10" na edição e "ajustado de 10 para 6" no progresso.
- **Ainda fora**: detalhe completo do ritmo (`detalheRitmo`), objetivos anuais e excluir um objetivo pela edição.

## Mês, rodada 3 no protótipo (2026-12-23)

Resposta do usuário à rodada 2: gostou do geral. Pediu outro topo, hover de Tarefas por área, linha reta na barra, ícones
de Tarefas e de hábitos em Registrar, dias só ao apontar, "Mês seguinte" com o título do mês, edição igual ao Progresso
e uma aba de análise. O popup de Guardar rolava para o lado porque o campo era mais largo que ele; corrigido.

**Decidido por ele**

- Hover igual ao de Tarefas, no tom da área. Barras na cor da área; saem a cor por situação e a cobrinha.
- Registrar: bolinha de Tarefas para tarefa, anel com ícone (o dos hábitos do Início) para hábito e progresso. Sai a caixa
  de marcar. Os dias do mês ficam, sem os números em cima; o dia aparece ao apontar o quadrado.
- A aba se chama **Mês seguinte** e o título muda para "Janeiro de 2027".
- **Tipos de item**: hábito ou tarefa; a tarefa é de concluir ou com progresso (meta e unidade).
- **Editar** é a mesma lista de Progresso, com nomes, metas, área e prioridade editáveis no lugar.

**Proposto, espera a aprovação dele**

- **Topo**: uma linha (recomendado) × anel × curva × só texto, sempre ao lado dos filtros de situação.
- **Marca na barra**: linha reta (pedido dele, para ver) × listrado.
- **Criar objetivo**: nome, área e prioridade. Depois de criado, ele abre na própria lista para o motivo (opcional) e os
  itens. "Adicionar item" também fica no objetivo aberto, sem entrar em Editar.
- **Mês seguinte** usa a mesma lista, já editável, sem barras. "Continuar" traz de dezembro só o que falta.
- **Análise**: curva do mês com o feito, a previsão e o ideal; lista com "48% → 90%"; ao abrir um objetivo, a curva passa a
  ser a dele e cada item diz quanto falta por semana e aonde chega. Sem conflito com a Revisão: **Análise é o mês em
  andamento, Revisão são os meses fechados e a comparação entre eles**.
- **Previsão**: linear, a do domínio (`pace`). Tarefa de concluir não tem ritmo e fica como está, então a previsão geral é
  conservadora.

**Em aberto**: objetivo criado no meio do mês nasce "Abaixo", porque o ritmo conta desde o dia 1º. Contar desde a criação
é regra de domínio e precisa da decisão dele. Também faltam ligar uma tarefa ou hábito que já existe e os objetivos anuais.

## Mês, rodada 4 no protótipo (2026-12-23)

Resposta do usuário à rodada 3: gostou do gráfico da Análise. Pediu comparação de cenários, subtarefas marcadas como em
Tarefas, hábito de sim ou não, criação melhor (6 opções), tarefa com progresso em todo lugar por um componente só
(4 opções), criação de hábito parecida com a de tarefa, e itens em porcentagem no Progresso.

**Decidido por ele**

- **Topo**: uma linha. **Marca na barra**: linha reta. Saem os seletores e a legenda "onde você devia estar hoje".
- **Itens em Progresso**: a porcentagem é o número principal; "4 de 12 dias" fica embaixo do nome. No uso dele, o comum é a
  tarefa com progresso ("Correr 60 km").
- **Tarefa entra como tarefa**: mesmas propriedades da tela Tarefas, e pode ter progresso em qualquer lugar do app.
- **Subtarefa** se marca pela bolinha de status, com os atalhos de Tarefas. A mãe deriva das filhas.

**Proposto, espera a aprovação dele**

- **Criador único** (`criador.tsx`): o campo e os botões de "Nova tarefa", para tarefa e hábito. O hábito troca as datas por
  frequência, ícone e "Sim ou não" × "Com quantidade" (um dia conta quando bate a meta do dia, ex.: 2 litros).
- **Tarefa com progresso** (`medida.tsx`: meta, unidade com sugestões e quanto cada toque soma): A botão com painel × B
  frase × C prévia da linha × D digitado, "Ler 300 páginas" (recomendado; o botão de A continua lá).
- **Criar objetivo**: 1 na linha × 2 janela completa (recomendado) × 3 passos × 4 página × 5 modelos × 6 escrever tudo.
- **Dica na barra** ao apontar: feito, onde devia estar e a conta por item.
- **Cenários** na Análise: por objetivo, cumprir, seguir ou parar; três prontos (só os atrasados, cumprir tudo, focar nos 3
  primeiros); curva do cenário ao lado da previsão e o que ele pede em cada semana que resta.
- **Item criado no meio do mês**: o ritmo conta do dia em que entrou, e a frequência do hábito se ajusta aos dias que
  restam (3 por semana em 16 dias → 7 dias).

**Em aberto (regra de domínio)**: o esperado do objetivo é a média do esperado dos itens. Hábito e progresso esperam a parte
do mês que passou (16 de 31 → 52%); tarefa sem data espera só o que já foi feito. Por isso o risco muda de objetivo para
objetivo: 1 tarefa feita + 2 itens com ritmo → (100 + 52 + 52) / 3 = 68%. Alternativa recomendada: tarefa sem data também
espera 52%, e a com prazo espera 100% só depois do prazo.

## Mês, rodada 5 no protótipo (2026-12-23)

Resposta do usuário à rodada 4: em Progresso não se cria nada, a linha de indentação sai, o progresso ainda parecia uma
propriedade da tarefa (muitas pílulas, "cada toque no + soma", "perguntar o valor" e "tirar progresso" confusos), e o
cenário e o mês seguinte precisam servir para algo.

**Decidido por ele**

- **Progresso é só leitura.** Criar, mudar e excluir ficam em Editar (e em Mês seguinte).
- **Criar objetivo**: a janela. As outras cinco formas saíram.
- Sem linha de indentação nos itens abertos.

**Proposto, espera a aprovação dele**

- **Tarefa com progresso**: A escolha "Concluir × Com progresso" logo abaixo do nome, com o número e a unidade ao lado
  (recomendado) × B um começo próprio, "+ Com progresso" × C só escrever "Correr 12 km". Nas três, o número escrito no nome
  é reconhecido. A unidade é uma lista, com campo para outra. Quanto o "+" soma vem da unidade; em km e reais ele pergunta.
- **Agendar o que falta** (Análise): o cenário vira dias. Sugere a divisão (hábitos e contados, um por unidade; dinheiro,
  1 por semana; km e afins, 3 por semana) nos dias mais vazios, mostra quantos itens cada dia tem e deixa tirar, trocar ou
  sugerir de novo. "Agendar" marca os dias em Registrar e em Progresso, com Desfazer. Por item (recomendado) × por dia.
- **Mês seguinte**, em etapas (recomendado) × numa página: 1 o que vai para janeiro, por objetivo (continuar o que falta,
  repetir igual, encerrar); 2 metas, com o que dezembro teve ao lado e uma meta sugerida quando o ritmo ficou longe (4 de
  12 no dia 16 → "Usar 7"), e quantos itens cada mês tem (a carga por semana saiu em 2026-12-31: era estimativa e não se entendia); 3 os dias da semana de cada item.

**No app, quando aprovado**: cada dia agendado vira uma tarefa planejada (Início e Tarefas); falta decidir o que acontece
quando o dia passa sem registro. Segue em aberto a regra do esperado para tarefa sem data (rodada 4).

## Mês, rodada 6 no protótipo (2026-12-23)

**Decidido por ele**

- **Janeiro** é um rascunho durante o mês ("Anotar um objetivo", Enter). "Decidir janeiro" abre as três etapas da rodada 5;
  no fim, "Agendar e concluir" ou "Concluir sem agendar", e depois "Rever".
- **Agendar** é por item; sai a versão por dia.
- **Escolher Concluir ou Com progresso** abaixo do nome (a A da rodada 5; as letras confundiram). Pediu dica ao parar o
  ponteiro e outra aparência no lugar da linha: com ícone (recomendado) × fundo suave × menu com a explicação dentro.
- **Edição no padrão do site** (Áreas e detalhe da tarefa): nome em texto puro, fundo ao apontar e contorno ao editar;
  números em caixa suave; ações no "…" em vez de "×" e "Excluir objetivo".

**Proposto**

- **Atraso na agenda**: dia agendado que passou sem registro conta como atraso; registrar em outro dia repõe. Agendado 11,
  13 e 15, registro só no 13 → 2 dias de atraso; mais um registro no 14 → 1. Aparece no objetivo, no item, em Registrar (o
  dia fica com contorno amarelo) e em Agendar, com "Redistribuir", que leva os dias perdidos aos mais vazios e zera o
  atraso. É outra medida que o ritmo: dá para estar no ritmo do mês e atrasado na agenda, e o contrário.
- **Análise, a parte clara tem um só significado**: onde o objetivo termina o mês com a escolha ao lado. Sai a bolinha do
  cenário. No gráfico, as linhas têm o nome nelas: "se nada mudar", "com as escolhas" e "ideal".

## Hábitos, rodada 1 no protótipo (2026-12-23)

Pedido por ele "com base no que já definimos". Fica na mesma demonstração do Mês (`prototipos/demos/mes`): é uma lista só de
hábitos, e o que se marca em Hábitos aparece no Mês.

- **Linha**: a de Registrar (anel, nome, régua do mês), com % e "9 de 20". O anel marca hoje ou soma um passo.
- **Dia passado**: tocar no dia gira vazio → feito → pulado, como no Início; com quantidade, abre o valor do dia.
- **Abrir o hábito**: calendário do mês, sequência, melhor sequência, meta, quanto falta por semana e "Ver evolução" (Revisão).
- **Meses anteriores**: pelas setas ao lado do mês, só leitura (mês fechado).
- **Editar**: nome, ícone, metas e objetivo no lugar; "Hábito" cria com o mesmo criador do Mês. Hábito pode ser solto.
- **Versões**: em linha (recomendado: cabem todos na tela e dá para comparar os dias) × um calendário por hábito.

**Regras propostas, a confirmar**

- **Sequência**: hábito de 6 ou 7 dias por semana conta dias; os outros contam semanas que chegaram à meta, porque um treino
  de 3 vezes por semana nunca teria dias seguidos. Pulado não conta nem quebra; hoje ainda vazio não quebra; a semana em
  andamento só entra se já chegou à meta. Ex.: diário feito de 6 a 11, pulado no 12, feito de 13 a 15 e hoje vazio → 9 dias.
- **Pulado e meta do mês**: pular não diminui a meta (9 de 20 continua de 20).

## Revisão, rodada 1 no protótipo (2026-12-23)

Na mesma demonstração de Hábitos e Mês. Os meses de julho a novembro são amostra; dezembro usa os dados das outras telas.

- **Quatro assuntos**: objetivos (progresso médio e cumpridos), tarefas concluídas (prazo e data alvo separados), hábitos (média
  das metas e a evolução de cada um) e tempo por área (duração das tarefas concluídas).
- **Um mês em foco**: setas ou toque na coluna. Mês fechado se compara com o anterior; o atual vai "até hoje", e a parte clara
  é onde ele termina se continuar assim, o mesmo sentido da Análise do Mês.
- **"Ver evolução"** em Hábitos chega com o hábito aberto.
- **Versões**: painel (recomendado: os quatro à vista) × relatório (um embaixo do outro, com a lista dos objetivos).

**Decidido por ele (2026-12-24)**: o mês fecha sozinho quando termina. O DOMAIN já guarda o resultado (snapshot imutável, refeito
só se o período for reaberto). Falta alinhar o DOMAIN §5.8, que hoje espera a revisão por 7 dias, ao levar a tela ao app.

## Mês, rodada 7 no protótipo (2026-12-24)

- **Situação igual à barra**: ele viu "no ritmo" dentro de "sem ritmo", e era erro: a situação vinha do pior item, e a barra
  mostra a média. Agora compara o feito com o ideal de hoje: "Abaixo do ideal", "Em dia" e "Cumpridos". Sai "Sem ritmo". Ex.:
  33% feito com ideal de 52% → abaixo; 55% → em dia. "Devia estar em" vira "Ideal hoje".
- **Regra proposta, a confirmar**: tarefa sem data também espera a fração do mês (dia 16 de 31 → 52%).
- **Marcar um hábito**: depois do toque o anel continua no ✓; não vira X.
- **Registrar**: versões no Progresso, abrindo o objetivo (recomendado: Hábitos, Início e Tarefas já registram), × aba própria.
  Na aba, a tarefa de só marcar mostra o ícone e o nome da área onde as outras têm a barra.
- **Dia com quantidade**: tocar no dia da régua, em Hábitos e no Mês, abre o valor ali mesmo.
- **Gráfico**: os nomes das linhas ficam na margem direita e se afastam quando terminam juntas; no celular, só os números e uma
  legenda. Ele fica fixo no alto e muda a cada toque na agenda; "Agendar" confirma e "Descartar" volta.
- **Agenda com quantidade**: cada dia guarda quanto. Faltam 1.200 reais → "toda sexta" dá 600 no dia 18 e 600 no dia 25. Mudar
  os dias redivide o que falta, a não ser que os valores tenham sido escritos à mão.
- **Agendar, versões**: por dias da semana, com ajuste dia a dia ao abrir (recomendado) × grade do mês × calendário com um item
  por vez. Em todas, o menu do item tem todo dia, dia sim dia não, dias úteis, fim de semana e sugerir dias.
- **Mês seguinte**: o título é "Rascunho de janeiro" até decidir; depois, "Janeiro de 2027".

## Mês, rodada 8 no protótipo (2026-12-24)

- **Decidido por ele**: registrar no Progresso, sem aba própria; agendar em grade "por enquanto"; Revisão em painel.
- **Linhas quebradas no Progresso**: era uma regra do celular que valia no computador. O passeio agora confere que nome, régua
  e conta ficam na mesma linha.
- **Dois cliques no status** concluem a tarefa sem passar pelo menu; numa concluída, reabrem. Vale para o app (`SeletorStatus`).
- **Atraso**: ele não entendeu "3 dias de atraso". Agora diz o que houve: "faltou dia 11 e 15", só no item. Agendado 11, 13 e 15
  com registro só no 13 → faltaram 11 e 15; um registro no 14 repõe o mais antigo → falta o 15. "Remarcar" leva as faltas aos
  dias mais vazios.
- **Análise numa grade só**: antes a previsão e a agenda eram duas listas dos mesmos objetivos. Agora cada objetivo mostra a
  previsão e, embaixo, os dias de cada item. As datas ficam presas sob o gráfico, e cada linha diz quanto já tem dia ("600 de
  1.200 reais"). Saem "Cumprir", "Seguir" e "Parar": item sem dias segue no passo de hoje.
- **Mês seguinte**: o título volta a ser "Janeiro de 2027", com "rascunho" ao lado.
- **Abas no celular**: a selecionada mostra o nome junto do ícone.

## Mês, rodada 9 no protótipo (2026-12-24)

- Ele **gostou da nova Análise** (grade única).
- **Os dois popups da agenda** passam a usar o painel do app (folha no celular). O do valor tem a cara de registrar uma
  quantidade e diz quanto falta agendar. O do "…" mostra, em cada jeito de preencher, em que dias cai e quantos são.
- **Preencher não passa do que falta** no que se conta: 4 aulas em dias úteis, com 11 pela frente → 4 dias espalhados (antes
  dava "11 de 4 aulas"). Uma tarefa de concluir tem um dia só: tocar noutro muda o dia.
- **Itens por dia**: uma pilha com a cor de cada área, a média e o dia mais cheio; ao apontar ou tocar, o que cai no dia.
- **Quadradinho**: ao apontar, o dia ("qua, 23") e a quantidade, na hora.
- **Título**: em Início, o título da tela não muda com a aba; no Mês mudava. Na versão recomendada fica "Dezembro de 2026", e
  "Janeiro de 2027 · rascunho" vira o título da seção. O campo de renomear segue o de Áreas, sem encostar no ícone.
- **Decidido, "Decidir janeiro"**: ao lado do título, só texto e seta, com "Rascunho" embaixo do título. As outras duas versões
  saíram da demonstração.
- **Itens em duas linhas** (editar o mês e decidir janeiro): o ícone fica na linha do nome, e a segunda linha é detalhe do nome,
  mais leve. Antes o ícone ficava no meio das duas.

## Hábitos, rodada 2 no protótipo (2026-12-24)

Pedidos: ver o ano, hábito sem meta do dia e um registro do dia mais bonito ("o da água tá muito feio").

- **Só anotar**: terceiro jeito de criar um hábito. Cada dia soma o que foi feito, sem meta do dia, e o total do mês é opcional.
  Os dias ficam em 4 tons, pelo dia mais forte. Exemplo: "Ler", 200 páginas no mês, com dias de 10, 30, 12, 25, 5, 20, 15 e 25 →
  142 de 200 (71%). Escala até 35: 10 páginas ficam no 2º tom, 30 no 4º. "Tocar violão" não tem total: mostra 170 minutos, sem %.
- Num hábito de só anotar não há sequência nem "pular o dia", porque nenhum dia é obrigatório. Aberto, ele mostra total, dias com
  registro, média, maior dia e quanto falta por semana. *A confirmar: a regra e o peso dele num objetivo.*
- **Registro do dia**: número grande para escrever, − e + dos lados e uma barra que se arrasta (recomendada) × o anel do hábito.
  No celular abre em folha.
- **Ano**: aba ao lado do Mês, com o total e o melhor mês de cada hábito. Um quadradinho por dia (recomendado) × uma coluna por
  mês. Tocar leva ao mês. "Ver evolução" virou "Ver o ano" e não sai mais de Hábitos.
- **Revisão**: ele decidiu pelo painel; o relatório saiu da demonstração. As abas Geral, Hábitos, Tarefas e Objetivos são a
  próxima rodada.

## Hábitos, rodada 3 no protótipo (2026-12-24)

- **Decidido**: mês em linha, ano em dias e registro do dia em barra. Saem o calendário, o ano em meses e o anel.
- **A conta é o principal da linha**: "9 de 20 dias", "142 de 200 páginas", "170 minutos em 5 dias". O andamento da meta fica
  embaixo, em barrinha com o risco de hoje (recomendado) × em palavras. Ex.: 9 de 20 no dia 16 de 31 → o ideal é 10,3 → "1
  abaixo do ideal".
- **Registro do dia**: a altura não muda mais. "Limpar" virou um × ao lado do número. Vazio mostra 0 com o cursor depois dele,
  e digitar 5 no 0 dá 5.
- **Mês atual**: noutro mês, o botão aparece no lugar de "Editar".

## Revisão, rodada 2 no protótipo (2026-12-24)

- **Abas**: Geral (os quatro assuntos, e cada título leva à aba dele), Hábitos, Tarefas e Objetivos. Só o painel, já decidido.
- **Hábitos**: média das metas, metas cumpridas, a evolução de cada um e o dia da semana. Ex.: 5 hábitos em 3 segundas, 9 feitos
  e 1 pulado → 9 de 14 → 64%.
- **Tarefas**: concluídas, prazo e data alvo separados, dias até concluir, canceladas, dia da semana e tempo por área.
- **Objetivos**: progresso médio, cumpridos, cada objetivo com o risco do ideal de hoje e os cumpridos por área desde julho.
- **Atalhos**: o ícone de gráfico no cabeçalho de Hábitos, Tarefas e Mês leva à aba daquela tela. Vindo de Hábitos em novembro,
  a Revisão abre em novembro. Noutro mês aparece "Mês atual".
- **Tarefas ganhou título**, igual ao das outras telas. É no app (`App.tsx`); o atalho só aparece onde há Revisão.

## Revisão, rodada 3, e Hábitos, rodada 4, no protótipo (2026-12-24)

Críticas: a barrinha de Hábitos, o lugar do botão da Revisão, "Mês atual" e o resumo dos objetivos. Cada uma tem três versões:

| | Recomendada | Outras |
|---|---|---|
| Andamento em Hábitos | fio sob os dias: na mesma régua, chegar até hoje é estar em dia | barrinha curta × só um ponto |
| Trocar de mês | o nome abre os meses, com o atual no alto | faixa de meses × botão com o dia de hoje |
| Da página para a Revisão | "Revisão ›" no fim das abas | aba Relatório na página × ícone ao lado do título |
| Resumo dos objetivos | trajetórias contra o ideal | placar dos meses × anel |

- **Página ou Revisão (proposta)**: a página mostra e registra o que é dela (o ano de um hábito continua lá). A Revisão compara
  meses, áreas e hábitos entre si. Na versão com aba Relatório, a Revisão fica só com Geral e Áreas.
- **Áreas** é uma aba nova. "Tempo por área" leva a ela, não mais a Tarefas.
- **Explorar** (Tarefas, Hábitos e Áreas): escolhe-se a medida e o período (6 meses ou 12 semanas), e a lista é legenda e filtro
  ao mesmo tempo. Medidas de tarefas: concluídas, dias até concluir, horas, prazo cumprido e data alvo cumprida.
- **Parte da meta por semana**: a meta do mês é repartida pelos dias. Ex.: 20 dias em 31 pedem 4,5 por semana; 4 feitos → 89%.
- **Previsão da média**: cada hábito para nos 100% antes da média. Ex.: 30% e 90% no dia 16 de 31 → 58% e 100% → 79%.
- **Insights** saem dos registros e levam ao gráfico que os mostra. "Andam juntos" é coincidência de dias, não causa.
- **Métricas sugeridas, a escolher** (pedem dado novo ou outra tela): quantas vezes uma tarefa foi adiada; estimado × real; do que
  foi planejado para o dia, quanto saiu; tarefas criadas × concluídas; objetivos que passam de um mês para o outro.
- **geg-design**: a pedido, o que já foi aprovado virou `docs/fundamentos/estilo-geg.md`, no branch de lá.

## Ano, comparação entre anos e insights, no protótipo (2026-12-24)

Escolhido: "Revisão ›" no fim das abas e o resumo dos objetivos em trajetórias. As outras versões saíram.

- **Hábitos**: só o que foi feito ("9 dias"); a meta aparece ao apontar o sinal e ao abrir. Andamento à esquerda do número:
  **anelzinho** (recomendado), pizza, tracinhos ou só ao abrir. Volta ao mês atual: **o dia de hoje num quadradinho**
  (recomendado), uma seta, ou o próprio nome do mês.
- **Ano** (aba do Mês): fala de um ano só. Tem Objetivos, Linha do tempo (meses × áreas; o que continua em meses seguidos é uma
  faixa) e Estatísticas. A seta ao lado do título vai ao ano seguinte: levar o que ficou aberto e criar o mensal de janeiro.
- **Objetivo do ano**, três formas: um número (400 km), passos, ou só a direção, sem porcentagem. Ex.: 311 km até novembro e 32
  em dezembro → 343 de 400 → 86%; no dia 350 de 365, o passo leva a 357.
- **A confirmar (DOMAIN §5.5)**: o protótipo não soma os objetivos mensais na porcentagem do anual, só mostra quantos foram
  cumpridos. O número do ano vem dos mesmos registros do mês, então nada conta duas vezes.
- **Anual, na Revisão**: compara os anos entre si, com um ponto por ano e os anos sobrepostos mês a mês. Duas versões: **Mensal ou
  Anual no topo**, valendo para todas as abas (recomendado), ou "Anos" junto de Meses e Semanas. 2023 a 2025 são de exemplo.
- **Insights**: linguagem de conversa, e cada um diz o que dá para fazer. Ex.: Treinos com 4 de 12 no dia 16 → faltam 8 em 16 dias →
  "um dia sim, outro não". Quatro à vista, o resto em "Mais 6".

## Objetivos (Mensais e Anuais) e passada no celular, no protótipo (2026-12-25)

Escolhido: andamento em **pizza**; volta ao mês atual tocando no **nome do mês** (só ao apontar, sem ponto); **Mensal ou Anual no
topo**; Hábitos Ano, Estatísticas e a tela Revisão aprovados. As outras versões saíram.

- **Objetivos** é o nome novo do destino "Mês", com Mensais e Anuais. O mensal, ligado às tarefas, pode fazer parte de um anual.
  Ex.: 311 km até novembro e 32 em dezembro → 343 de 400. Só soma o que tem a mesma unidade.
- **Linha do tempo**, três versões: por objetivo do ano (recomendado), um mês em foco, ou de cima para baixo.
- **Rascunho**, quatro versões que não mudam nada de lugar: sob o mês (recomendado), junto de "Decidir janeiro", no número da aba, ou
  tracejado.
- **Abas**: no celular são ícones e a ativa mostra o nome, em todas as telas (no app, também no Início). No computador, a cor
  principal aparece ao apontar.
- **Topo do celular**: título, alcance e período numa linha só, com a mesma altura em Hábitos, Objetivos e Revisão. Mensal ou Anual,
  três versões: na linha do título (recomendado), tocando no mês, ou abrindo a página.
- **Editar e Revisão no celular**, três versões: num menu (recomendado), dois ícones, ou no fim da página. No computador ficam lado
  a lado no fim das abas.
- **Análise**: o dia fica dentro de cada quadrado e a faixa de dias saiu; "Sugerir dias" é um seletor; o aviso é curto ("Faltaram 3
  dias · Remarcar"). Ex.: Treinos nos dias 11 e 15 e Correr no dia 15 → 3. No celular, Salvar agenda fica preso embaixo.
- **Linhas**: o sinal fica no meio da linha inteira; o calendário do hábito diminuiu; sequência, melhor e meta têm uma linha clara.

## Impacto, status e objetivo do ano no mensal, no protótipo (2026-12-25)

Escolhido: rascunho **sob o nome do mês**, linha do tempo **pelos objetivos do ano**, Editar e Revisão **num menu** no celular. As
outras versões saíram. Continua aberto só onde ficam Mensal e Anual no celular.

- **Ícone de Objetivos**: o alvo, na navegação (também no app) e nas abas; as abas da Revisão usam os ícones das páginas.
- **Objetivo do ano no mensal**, duas versões: fecha a lista de itens, com barra e quanto o mês somou (recomendado; ex.: 10.400 de
  12.000, 1.800 neste mês), ou uma linha pequena sob o nome.
- **Impacto** (Revisão › Áreas, "O que mudou com os objetivos"), três versões:
  - **sua nota** do mês para cada área, de 1 a 5 (recomendado). Ex.: Carreira, com objetivo 3, 3, 3, 4, 4, 4 → 3,5; sem objetivo 2,
    2, 2, 2, 3 → 2,2 → **+1,3**;
  - **pergunta ao fechar** cada objetivo: mudou, um pouco ou nada. Ex.: 2 de 4;
  - **só pelos registros**: hábitos cumpridos, ou horas quando a área quase não tem hábito.
  - Nas três, abrir a área mostra cada objetivo; na nota e nos registros, antes e depois. Menos de dois meses com ou sem objetivo → "–". O
    mês em andamento só entra quando a pessoa dá a nota. É pista, não prova: outras coisas também mudam uma área.
- **Status da tarefa**, quatro desenhos novos: dá a volta (recomendado), cobrinha dentro, quadradinho e pizza.

## Mês e ano, objetivo do ano e cor do status, no protótipo (2026-12-25)

Escolhido: status **dá a volta** (já no código do app, no branch); mês e ano **na linha do título** no celular. O usuário não gostou das
duas versões do objetivo do ano no mensal, achou "Mensais / Anuais" verboso e não entendeu a "nota do mês".

- **Trocar entre mês e ano** (computador e celular), três versões: **nos próprios nomes** ("Dezembro 2026": o que está à vista fica forte,
  tocar no outro troca; recomendado), **um ícone**, ou **M e A**.
- **Objetivo do ano no mensal**, três versões: um **alvo ao lado do nome**, que abre uma ficha com o andamento do ano (recomendado); um
  **fio embaixo da barra**, com o progresso do ano; ou só o nome dele **na linha do motivo**, ao abrir.
- **Cor do status**: como está hoje ou na **cor da área** (andamento e concluída; pausada e cancelada seguem neutras).
- **Nota do mês**: a tela agora pergunta "Como esteve Saúde em dezembro?", de 1 a 5. A forma de medir continua em aberto.

## Seis formas de trocar entre mês e ano, e como foi o mês (2026-12-25)

Escolhido: status **na cor da área** (já no código do app, no branch), objetivo do ano num **alvo ao lado do nome**, impacto **pelos
registros**, mais uma **pergunta ao fechar o mês**. As outras versões saíram.

- **Trocar entre mês e ano**, pedido pelo usuário, em Objetivos e na Revisão: **A** segmentado discreto; **B** abas abaixo do título; **C** título que
  troca ao tocar (sem menu, para não pedir um clique a mais); **D** período único, com por mês ou por ano, ano e mês (recomendado);
  **E** a palavra "mensal" antes do período; **F** o ano leva aos anuais e cada mês aos mensais. As setas valem em todas. Mês sem dados
  fica apagado.
- **Como foi o mês**: primeira etapa de "Decidir janeiro". Cada área: mal, normal ou bem; dá para pular. Em Revisão › Áreas, ao abrir uma
  área: "Meses que foram bem", com e sem objetivo. Ex.: Carreira, 3 de 6 com e 0 de 5 sem.

## Mês e ano escolhido e passada no celular (2026-12-25)

Escolhida a **A** (Mensal e Anual ao lado do período; no celular, Mês e Ano). As outras cinco saíram do protótipo.

Passada em todas as telas a 375 e 320 px. Corrigido: nome de objetivo cortado (agora vai a duas linhas); em Hábitos, quando não cabe tudo,
o nome do objetivo dá lugar ao feito de hoje e à sequência; áreas de toque pequenas ("…", meses do ano, títulos da Revisão e, no app, a
bolinha da Semana no Início).

## Seletor único de período e telas no site (2026-12-25)

O usuário trocou a **A** por um desenho dele: um controle só, `‹ Dezembro 2026 ⌄ ›`. As setas andam; o nome abre um painel com Mensal e Anual,
o ano e os doze meses. Vale em Objetivos e na Revisão, e em Hábitos sem o Anual. Meses sem dados ficam apagados.

Objetivos, Hábitos e Revisão foram para o site com os dados da conta. Regras confirmadas: pular não quebra a sequência; hábito "só anotar"
só conta no objetivo se tiver total no mês.

Pedido para o Android: abertura (splash) personalizada, com versões para escolher (ROADMAP 3b).

## Fila (2026-12-25)

1. ~~Métricas novas~~ (2026-12-25): criadas e concluídas, planejado e feito no dia, tarefas adiadas (Revisão › Tarefas) e objetivos que passam de
   mês (Revisão › Objetivos). Regras em DOMAIN §5.10. **Estimado × real** ficou para depois: exige anotar o tempo ao concluir. Falta
   confirmar se o mensal conta na porcentagem do anual.
2. ~~Controles do gráfico da Revisão~~ (escolha do usuário, 2026-12-25): as medidas são os próprios números, tocar em um troca o
   gráfico; meses e semanas ficam no pé dele. A lista de áreas muda só o gráfico.
3. ~~Aba Áreas~~ (pedido, 2026-12-25): abre na lista de áreas, com tarefas, horas, hábitos e objetivos do mês ou do ano. Tocar em uma
   abre os números com o gráfico, os objetivos e hábitos dela e "O que mudou com os objetivos", que antes ficava solto na aba.
4. ~~Explicação dos números da Revisão~~ (pedido, 2026-12-26: "uma legenda mais discreta"): ao lado do número só um rótulo curto; a
   explicação e a conta ficam pequenas, entre o número e o gráfico ou a lista (`numero.tsx`). Lugar escolhido entre quatro (embaixo, no título, no gráfico, ao tocar).
5. ~~Grade da Análise em Objetivos~~ (erro visto pelo usuário, 2026-12-26): o dia e a quantidade se sobrepunham; agora ficam empilhados.
6. ~~Revisão geral das telas~~ (pedido, 2026-12-26), no computador, na janela estreita e no celular, com uma conta fictícia cheia e datas
   no começo, no fim e no último dia do mês. Corrigido: na janela estreita o detalhe da tarefa ocupa a tela, e em Hábitos e nos
   objetivos abertos a régua desce para o nome caber; conta comprida não passa mais por cima do nome; com um ano só, a
   Revisão anual mostra os meses dele, e não um ponto solto; nos últimos dias, "2 em 6 dias" no lugar de "por semana";
   rótulos de "hoje" que batiam nos vizinhos; contraste dos dias na Análise.
7. ~~Seção de **Ajuda** em Configurações~~ (pedido, 2026-12-26): página própria, aberta por um botão, com perguntas por tela, em `ajuda.tsx` (o usuário não quis a lista dentro da página). **Ao mudar um rótulo ou
   um gesto do app, atualize o texto lá.**
8. **App Android** (aprovado, 2026-12-26): começa pelas versões da tela de abertura, para o usuário escolher.
   Abertura (demo `abertura`): escolhida a A e, dela, a A3 na variação 1 (cobrinhas claras com a marca e o
   nome), **sem o app se revelando por dentro delas** (o usuário não gostou); no fim, as cobrinhas
   vão embora e a cor esmaece (final 2, decidido). App feito (ARCHITECTURE §3 e §9); o usuário instalou e funcionou (2026-12-26); chave de assinatura guardada nos secrets no mesmo dia: as versões agora instalam por cima. **A abertura segue a cor principal da pessoa**, inclusive
   no primeiro instante, em qualquer versão do Android.
9. ~~Terminar a passada no celular, tela por tela.~~ Feita.
10. ~~**Mini vídeo de propaganda**~~: feito (`prototipos/video`); por enquanto fica como está.
11. **Widgets para o Android** (pedido em 2026-12-24): rodada 1 na demo `widgets`. Escolhidos (2026-12-26): Hoje A e C, Hábitos
    A, B e C, Objetivos A, B e C, Nova tarefa A e B; **o fundo quem escolhe é a pessoa, em cada widget** (cobrinha leve, neutro ou cor
    cheia). Feitos no app (ARCHITECTURE §3, ADR 28); falta o usuário ver no celular.
12. ~~**Azul Tokyo Night** entre as cores principais~~ (pedido, 2026-12-27): feito. Só o realce ficava igual ao Azul, então esta cor
    traz também os fundos azul-marinho e os textos do tema (`FUNDOS` em `marca/cores.ts`).
13. ~~**Toque no Android**~~ (pedido, 2026-12-27: "uma caixona azul meio transparente"): era o realce padrão do navegador, e o hover que
    ficava preso depois do toque. Saíram os dois; cada peça responde ao dedo do jeito dela (`toque.ts`, `toque.css`).
14. **Lembretes** (pedido, 2026-12-27): em tarefas e hábitos, tocando pelo app Android (ARCHITECTURE §8, ADR 29). Falta o usuário ver no celular.
15. **Google Agenda** (pedido, 2026-12-27): só leitura, só eventos de dia inteiro, em Hoje e na Semana. Feito (ADR 30); falta o usuário
    criar o cliente no Google e guardar os dois segredos ([GOOGLE_AGENDA.md](GOOGLE_AGENDA.md)). Ainda não foi testado com o Google de verdade.
    **Os dois jeitos ficam** (decisão, 2026-12-27): pela agenda do celular, sem configurar nada (ADR 31), ou pela conta do Google.
16. ~~**Atalhos do teclado**~~ (pedido, 2026-12-28): os conhecidos de outros apps, com desfazer (TAREFAS §7).
17. ~~**Ajustes de 2026-12-28**~~: a seta da subtarefa e o ícone da área giravam por uma regra de Objetivos que valia no app inteiro;
    criar e excluir área agora aparece na hora; ícones com busca (nome ou assunto), nome ao apontar e 45 desenhos novos, entre eles
    mãos orando, igreja e engrenagem (`tela/seletor-icone.tsx`, também nos hábitos).
18. ~~**Subtarefas**~~ (pedido, 2026-12-29): prioridade da mãe por padrão, tempo da mãe como soma das filhas e arrastar entre as de
    mesma prioridade (DOMAIN E34 a E36).

## Escolher o que fazer hoje (2026-12-29, decidido: A)

O usuário perguntou pela tela de decidir com o que se compromete no dia ("eu pensava que já tinha isso"). Ela só existiu
nas demonstrações do Início (E, I, K, L) e se perdeu quando as abas foram escolhidas. Volta dentro da aba Hoje; a
demonstração `prototipos/demos/escolher-dia` compara:

- **A · Marcar na lista (recomendada)**: já em hoje, vence hoje, ficou para trás e "Se couber"; marca no "+" e o tempo soma.
- **B · Uma de cada vez**: por tarefa, "Fazer hoje", "Outro dia" ou "Pular".
- **C · Plano pronto**: até 5 tarefas que caibam em 4 h; tira, põe e aceita.

**Escolhida a A**, no app desde 2026-12-29 (regras no DOMAIN §5.9). Abre sozinha só enquanto nada foi posto em hoje (as que repetem não
contam), "Agora não" ou "Pronto" fecham até o dia seguinte e "Escolher tarefas", ao lado de "Plano de hoje", reabre. Escolher é o
plano para hoje que já existe; nada novo é guardado sobre a tarefa. As que repetem não mudam de dia e ficam fora da escolha.

Pedido em 2026-12-30: não mostrar só as principais. Saiu o limite de 6 ideias; a lista traz todas as abertas, inclusive as de outros
dias, e "Nova tarefa" subiu para junto de hoje. No mesmo dia ele pediu
para destacar as principais e recolher as outras, como incentivo a resolver o pendente: hoje, vence hoje e para trás ficam abertos; o
resto, em "Outras tarefas".

## Plano do ano, no app (2026-12-31)

Pedido: um esqueleto do ano, com os objetivos e o que se pretende fazer em cada mês, para acompanhar, comparar com o plano inicial e
ajustar. Decidido com o usuário: ao chegar o mês, o planejado **não entra sozinho**; aparece à vista, para aceitar, ajustar ou descartar.

- **Escolhido** (rodada 1): no celular, **por objetivo**; no computador, **linha do tempo**, com barras nos objetivos de quantidade e
  passos nos outros, nas mesmas doze colunas. Sem a fileira de "+": no mês vazio, ele só aparece ao apontar.
- **Adiado tem desenho próprio** (rodada 2): tracejado é sempre o plano inicial. O passo deixa um círculo onde estava; a barra que mudou mostra a altura antiga.
- **Computador: só as bolas** (escolhido nas rodadas 4 e 5), numa linha reta com um pontinho em cada mês vazio.
- **Aberto, em trimestres** (escolhido na rodada 5): quatro colunas no lugar da linha, que não se repete. No celular, a lista.
- **Ver os nomes de uma vez** (escolhido na rodada 6): apontar para a linha mostra todos os passos do objetivo, e um botão mostra os nomes
  de todos. O botão é só um ícone na linha dos meses, depois de Dez (rodada 7): com texto, o canto do alto ficava pesado.
- **Sem arco** (rodada 4): o adiado deixa só o círculo tracejado; apontar para ele ou para o novo acende o trecho entre os dois.
- **Porcentagem no lugar do valor** (rodadas 4 e 7): 117 de 400 km vira **29%**, sozinha à direita da linha do objetivo; o valor exato
  aparece só ao apontar para ela.
- **Decidir sem animação própria** (rodada 4): só as transições que o app já tem.
- **Mesmas peças do app** (rodada 3): linha de objetivo do Progresso, seções, marca de escolher e rodapé do Início.
- **Decidir o mês** (interface aprovada na rodada 2): aceitar, ajustar ou descartar, com o item indo para a lista do mês. Aparece a
  partir do dia 25, no Início e em Objetivos, sem abrir sozinho, e fica até o mês ser fechado.
- **Intenção do mês**: uma parte do número do objetivo (30 km) ou uma frase ("Publicar"); pode não ter objetivo do ano. Não cobra nada.
- **Plano inicial**: guardado uma vez e nunca muda. "Ver o plano inicial" mostra como estava.
- **Mês fechado conta o feito**. Ex. (400 km): 103 feitos até abril e 285 planejados de maio em diante → 388, faltam 12. O que faltou no
  mês pode passar para o atual, ser dividido até dezembro, diminuir a meta ou ficar como está.
- **No app** (2026-12-31, "pode subir"): regras no DOMAIN §5.13; a aba **Plano** ficou no lugar da Linha do tempo. No computador **tudo começa
  recolhido**, também os de quantidade; só o objetivo recém-criado já vem aberto, para distribuir.
- **Decidi ao levar para o app**: passo sem mês aparece em "Sem mês"; em "O que faltou", o passo também pode ser "Já foi feito"; se janeiro já
  tem um objetivo do mesmo anual, aceitar troca a meta dele em vez de criar outro; o mês que já começou também mostra o que falta decidir.

## Lazer (ideia de 2026-12-30; protótipo em 2026-12-31)

Funcionalidade **opcional**, ligada nas Configurações, para ter menos indecisão no tempo livre e evitar ficar rolando o celular.

- Uma lista de atividades de que a pessoa gosta (ex.: ler, tocar violão).
- Uma tarefa pode ser marcada como de tempo livre.
- Uma aba "Tempo livre" junta as duas coisas. Proposta: poucas sugestões por vez, em vez de uma lista comprida.
- O Início já filtra sugestões pela duração ("Tempo livre?", 15 min, 30 min, 1 h); o protótipo precisa decidir se isso vira parte da aba.
- **Rodada 1** (`prototipos/demos/tempo-livre`), na aba "Tempo livre" que já existe no Início:
  - **A, três sugestões** (recomendada): diz quanto tempo tem e vêm três, com "Ver outras"; **B, uma de cada vez**; **C, a lista toda**, com
    "Escolher por mim".
  - Nas três: primeiro o que não se faz há mais tempo; marcar que fez uma atividade só a manda para o fim da fila, uma tarefa sai.
  - A lista começa por ideias comuns para tocar. Uma tarefa entra pelas "Outras tarefas que cabem" (no app, também pelo menu dela).
- **Rodada 2**: o usuário corrigiu a ideia. É **lazer** (o que ele quer fazer para curtir), não tarefa. A aba "Tempo livre" fica como está, com as
  tarefas que cabem; o Lazer é separado e não mistura tarefas. Um item pode ser de sempre ("Ler um livro") ou de uma vez só ("Conhecer o café
  novo"). Duas opções de lugar: **aba própria** no Início (recomendada) ou dentro de Tempo livre, trocando entre as duas.
- **Nome**: o usuário não gosta de "Lazer". Na demonstração, para comparar: **Curtir** (recomendado), Por gosto e Pra mim.
- **Rodada 3**: escolhidos **mesma aba** (Tempo livre) e **três sugestões**. Uma tarefa pode ser marcada; aí aparece como tarefa normal **e** na
  seção, com um coração, e concluir tira das duas. "Ver outras" virou um ícone ao lado do título, e "Minha lista" virou "Ver todas" na mesma
  linha: a própria lista cresce. Três posições para comparar: **uma embaixo da outra** (recomendada), lado a lado no computador, troca no título.
- **Nomes para comparar**: Pra mim (o preferido até aqui), Meu momento, Me faz bem, Respiro, Só porque sim.
- **Decidido (2026-12-31), no app**: **lado a lado** no computador e uma embaixo da outra no celular, com o nome **Pra mim** e a coluna das
  tarefas igual à que já existia. É opcional: Configurações gerais, grupo Início, desligado por padrão. O dia da última vez fica guardado só
  para variar as sugestões. Regras em DOMAIN §5.14; código em `tela/inicio/pra-mim.tsx`.

## Objetivos: ajustes de 2026-12-31

- Na janela de criar, os passos e os itens já adicionados podem ser **corrigidos ali mesmo**, e o cursor já abre no **título** (mês e ano).
- **Mensal e anual trocam tocando no título** ("Objetivos do mês ⇄ Objetivos do ano"), e o painel do período ficou só com ano e meses. A
  Revisão usa o mesmo título.
- O **objetivo do ano tem prioridade**, vista e trocada na própria linha, em Progresso e no Plano.
- **Ordem** por prioridade ou manual (ícone Ordenar; no celular, nos três pontos). Arrastar um objetivo, nas duas abas, passa para a manual,
  com Desfazer. Na ordem por prioridade, os empatados seguem a manual.
- **Sem modo Editar nos anuais**: nome, área, motivo, meta e passos editam ali mesmo em Progresso; excluir e mover ficam no "…". No celular,
  o primeiro toque abre o objetivo, e aí o nome edita. Os mensais seguem o mesmo (confirmado): a meta de um item muda
  ao tocar na conta dele, e "Era X" com Voltar aparece só depois de mudar. Hábitos também: aberto, o nome edita na linha, e meta,
  objetivo, área, lembrete e ícone ficam ao lado do calendário; arquivar e excluir, no "…".
- **Mais de um no mesmo mês, no Plano**: tocar no que já está lá mostra "Outro em abril", que abre um novo com o mês marcado.
- **Novo objetivo do ano** só em Progresso; no Plano aparece apenas quando o ano ainda está vazio.
- **Plano compacto** (pedido do usuário): botão ao lado de Ordenar (no celular, nos três pontos). Uma linha fina por objetivo, só com as bolas e
  o ícone da área, e quantos passos cada mês tem; o nome aparece ao passar o mouse, e tocar no ícone volta com o objetivo aberto. Fica
  lembrado no aparelho.
- A janela não rola nem "puxa" mais além do fim: só a lista rola.

## Padronizar o app (2026-12-31)

Pedido do usuário: o mesmo componente se comporta igual em toda tela (hover, mover, bordas), com variáveis reutilizáveis.

- **Mover**: objetivos do mês e do mês seguinte, itens, passos do ano, hábitos e áreas arrastam como as subtarefas, com a mesma peça
  (`tela/arrastar.tsx`), e têm "Mover para cima" e "Mover para baixo" no "…". Objetivos do mês têm a sua ordem, por prioridade ou manual.
  Tarefas de primeiro nível seguem o critério escolhido na lista.
- **Meta para depois**: o item com progresso pode ser criado só com o nome; a linha mostra "Definir meta" (DOMAIN §3, GoalItem).
- **Hábito usa o ícone da área**, e a criação não pergunta mais. "Usar outro ícone" fica nos ajustes do hábito. Os que tinham a chama, que
  era o padrão antigo, passam para o da área; os que tinham outro ícone escolhido continuam com ele.
- **Variáveis**: cantos (eram 13 valores diferentes) e hovers (eram 8 intensidades) saem de `tela/base.css`. Linhas de Início, Tarefas,
  Hábitos, Objetivos, Revisão e Áreas têm o mesmo hover, na cor da área.
- **Item com progresso**: a marca é o anel de "Com progresso", no lugar do gráfico; a meta fica na mesma linha do nome.
- **Editar a tarefa do objetivo**: a prioridade fica no fim da linha, como nos objetivos; clicar na linha abre o mesmo
  detalhe de Tarefas, ao lado (página no celular), porque é a mesma tarefa. Os botões embaixo da linha, da versão anterior, saíram.
- **O detalhe mostra o objetivo** da tarefa, aberto de Tarefas, Início ou Objetivos; tocar nele leva ao objetivo.
- **Clicar fora** fecha a criação em Objetivos, Hábitos e Tarefas; o que já tem nome é criado.
- **Item com progresso** não oferece mais prioridade, prazo, dia e tempo: só tarefas guardam isso, e a escolha se perdia.
- Página para avaliar tudo junto: <https://claude.ai/artifact/AzhVfnFmGo8uWFU9LFRYGW> (`prototipos/demos/mes`).

### Inconsistências entre as telas (2026-12-31)

Pedido: "a barra de mês/ano em Hábitos, Principais/… em Tarefas parece numa altura diferente em cada".

- **Causa**: cada tela montava o seu cabeçalho, e a altura vinha do conteúdo. Abas no computador: Início 57 px, Hábitos 59, Tarefas 68,
  Objetivos 71 e Revisão 73. Objetivos e Revisão desceram 12 px quando o título virou botão (`b3c0c1b`). Agora o cabeçalho é um só, de altura
  fixa: 58 em todas (52 no celular), e a lista começa em 103 (97).
- **Botões de Objetivos, Hábitos e Revisão**: uma regra geral apagava a cor e o peso das peças compartilhadas. Ficou sem peso.
- **Remover**: havia Tirar, Remover e Descartar para a mesma ação, vermelho no que não apaga e "×" sem reação. Regra no DESIGN.md.
- **"Por que isso importa?"** saiu do objetivo do mês; fica no do ano. O que já estava escrito continua aparecendo.
- **Hover** (pedido seguinte): texto solto ficava branco, laranja, sublinhado ou com a seta andando, e os ícones tinham três fundos. Agora é
  uma reação por tipo, com variável e teste (DESIGN.md).

### Ícones específicos e escalas de cor (2027-01-02)

- Pedido: ícones mais específicos ("tipo ovo", "livro", "espada"). Entraram 148 desenhos: 147 copiados do Lucide (licença ISC, em
  `tela/icones-lucide.ts`, sem a biblioteca) e a pilha de livros, desenhada aqui. Valem em áreas, hábitos, Pra mim e widgets.
- Pedido: escalas de cor definidas nos hábitos, "tipo de verde para vermelho passando por amarelo". Em hábito com quantidade, "Cores dos
  dias" troca a cor da área por uma de quatro escalas, no mês, no calendário e no ano (DOMAIN, Tracker). Um dia de zero ainda não se registra.
- Corrigido: "NaN%" na previsão de Objetivos › Análise quando a data do aparelho volta para antes da criação (relógio ou fuso).
