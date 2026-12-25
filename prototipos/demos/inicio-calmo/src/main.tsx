import { StrictMode, useCallback, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@geg-labs/react/styles.css';
import '../../src/tela/app.css';
import './pagina.css';
import './propostas.css';
import './rodada3.css';
import './rodada4.css';
import './rodada5.css';
import './rodada6.css';
import { GegProvider, Segmentado } from '@geg-labs/react';
import { DEFAULT_PREFERENCES } from '@geg/schemas';
import { configDe, principaisDe } from '../../src/dados/preferencias';
import { perfilCom } from '../../src/marca/cores';
import { App } from '../../src/tela/App';
import type { Config } from '../../src/tela/configuracoes';
import { OBJETIVOS_EXEMPLO } from '../../src/tela/mes/exemplo';
import type { ConfigPrincipais } from '../../src/tela/visoes';
import { AGENDA, HABITOS, montarCena, type Cena } from './dados';
import { Ctx, type Densidade, type LugarHab, type HabCel, type AbasCel, type Proposta } from './dia';

const PROPOSTAS: { k: Proposta; nome: string; ideia: string; ganha: string; custa: string; meses?: string; onde: [string, string][] }[] = [
  {
    k: 'atual', nome: 'Hoje no app',
    ideia: 'A tela como está, para comparar. Não mostra hábitos, porque eles ainda não existem no Início.',
    ganha: 'Tudo está a um olhar.', custa: 'Tudo pede o mesmo olhar.', onde: [],
  },
  {
    k: 'a', nome: 'A · Enxuta',
    ideia: 'A mesma tela, dizendo cada coisa uma vez. A linha fica com marcar, título e um fato; o resto está no detalhe.',
    ganha: 'Nada para reaprender, e é a mais barata de construir.', custa: 'Continua sendo uma lista longa quando o dia está cheio.',
    onde: [['Área', 'é a própria caixa de marcar'], ['Prioridade', 'define a ordem; o nível fica no detalhe'], ['Replanejar', 'uma frase no fim da lista'], ['Semana', 'sete números na margem; ponto nos dias com prazo'], ['Tempo livre', 'pergunta na margem, resposta só ao escolher']],
  },
  {
    k: 'b', nome: 'B · Palco',
    ideia: 'Uma tarefa ocupa a tela. A fila vira uma lista de nomes ao lado, e o secundário entra no lugar dela, um assunto por vez.',
    ganha: 'Responde "o que eu faço agora?" sem ler lista nenhuma.', custa: 'Ver o dia todo exige olhar para o lado, e a ordem precisa acertar.',
    onde: [['Subtarefas', 'viram os passos, no próprio palco'], ['Adiar', '"Depois" manda para o fim; "Outro dia" abre cinco datas'], ['Hábitos, próximos dias, tempo livre', 'palavras no rodapé do palco'], ['Atraso', 'só o fato, acima do título']],
  },
  {
    k: 'c', nome: 'C · Em palavras',
    ideia: 'O dia é um parágrafo. Cada parte sublinhada abre a lista dela ali mesmo; tocar num hábito marca.',
    ganha: 'É a mais tranquila, e o texto encolhe sozinho quando há pouco.', custa: 'Uma lista por vez. Para quem conclui muita coisa seguida, são mais toques.',
    onde: [['Seções', 'viram trechos da frase'], ['Contadores', 'são números por extenso'], ['Hábitos', 'só os que faltam, dentro do texto'], ['Replanejar e tempo livre', 'última frase']],
  },
  {
    k: 'd', nome: 'D · Linha dos dias',
    ideia: 'Não há mais Hoje, Semana e Próximos dias: é um só rolo de dias. Hoje vem grande, os outros recuam, e arrastar uma tarefa para outro dia é replanejar.',
    ganha: 'Junta três telas em uma, e o tempo organiza tudo sem título de seção.', custa: 'É a mais longa no celular. No toque, mudar de dia é por botões, não arrastando.',
    onde: [['Calendário semanal', 'é a própria tela'], ['Atrasos e replanejar', 'uma linha antes de hoje'], ['Ações', 'aparecem na tarefa tocada'], ['Tempo livre', 'no fim, em "sem dia"']],
  },
  {
    k: 'e', nome: 'E · Combinado do dia',
    ideia: 'De manhã você escolhe umas cinco. Depois a tela mostra só o que você combinou, em letra grande.',
    ganha: 'O limite é seu, não do layout. O dia cheio deixa de parecer dívida.', custa: 'Pede um passo antes de começar, todo dia. Em dia leve ela pula esse passo.',
    onde: [['O que não coube', '"Fora do combinado", com número'], ['Vence hoje e ficou de fora', 'um aviso antes de começar'], ['Hábitos, próximos dias, tempo livre', 'palavras abaixo da lista'], ['Semana', 'a mesma de hoje, em outra tela']],
  },
];

function Aparelho({ proposta, larg, cfg, cena, mudar, densidade, lugarHab, habCel, abasCel }: { habCel: HabCel; abasCel: AbasCel; densidade: Densidade; lugarHab: LugarHab; proposta: Proposta; larg: 'celular' | 'desktop'; cfg: Config; cena: Cena; mudar: (m: Partial<Config>) => void }) {
  const [inicial] = useState(() => montarCena(cena));
  const [tarefas, setTarefas] = useState(inicial.tarefas);
  const [principais, setPrincipais] = useState<ConfigPrincipais>(principaisDe(DEFAULT_PREFERENCES));
  const [feitos, setFeitos] = useState<Set<string>>(() => new Set(inicial.feitos));
  const alternar = useCallback((id: string) => setFeitos((s) => {
    const n = new Set(s);
    if (!n.delete(id)) n.add(id);
    return n;
  }), []);
  const ctx = useMemo(() => ({ proposta, habitos: HABITOS, feitos, alternar, planos: inicial.planos, cena, densidade, lugarHab, habCel, abasCel, prefs: cfg.prefs as never }), [proposta, feitos, alternar, inicial, cena, densidade, lugarHab, habCel, abasCel, cfg.prefs]);
  return (
    <Ctx.Provider value={ctx}>
      <App
        larg={larg} tarefas={tarefas} setTarefas={(f) => setTarefas(f)} cfg={cfg} mudar={mudar}
        principais={principais} mudarPrincipais={setPrincipais} sair={() => {}} areas={null}
        comInicio destinoInicial="inicio"
        exemploInicio={{ objetivos: cena === 'leve' || cena === 'nada' ? [] : OBJETIVOS_EXEMPLO, agenda: cena === 'nada' ? [] : AGENDA }}
      />
    </Ctx.Provider>
  );
}

const RODADA2: typeof PROPOSTAS = [
  {
    k: 'f', nome: 'F · Frase e lista',
    ideia: 'A frase conta como está o dia; a lista fica sempre inteira embaixo. "Duas vencem" traz essas para cima; "sete pedem um dia" mostra os dias sugeridos, para aceitar de uma vez.',
    ganha: 'Quem não quiser ler a frase não perde nada.', custa: 'Continua sendo uma lista, com um título melhor.',
    meses: 'Envelhece bem. A frase tem sempre a mesma ordem, então vira um número que se lê de relance.', onde: [],
  },
  {
    k: 'g', nome: 'G · Frase em linhas',
    ideia: 'A frase quebrada em linhas fixas: número na frente, sempre no mesmo lugar, com uma prévia do que há dentro. O que você deixa aberto continua aberto amanhã.',
    ganha: 'A mão decora a posição; não é preciso interpretar texto.', custa: 'Perde parte da voz da frase e volta a lembrar seções.',
    meses: 'É a mais previsível. O risco é deixar tudo aberto e voltar à tela cheia.', onde: [],
  },
  {
    k: 'h', nome: 'H · Até aqui',
    ideia: 'Uma lista e uma linha que você arrasta. Acima dela é hoje; abaixo espera, sem mudar de data. A linha já vem onde costuma caber.',
    ganha: 'Planejar e executar são a mesma tela. O tempo aparece onde a decisão acontece.', custa: 'A ordem importa mais, e estimativas ruins deixam a linha no lugar errado.',
    meses: 'Um gesto por dia, ou nenhum. É a forma mais leve do combinado.', onde: [],
  },
  {
    k: 'i', nome: 'I · Só o que falta decidir',
    ideia: 'Só pergunta sobre o que ficou sem dia: vencidas, deixadas para trás e objetivos sem ritmo. A resposta já vem pronta, agrupada por dia; tocar num nome troca.',
    ganha: 'Vinte atrasos viram poucas linhas e um toque. Sem pendência, a pergunta não existe.', custa: 'Aceitar sem ler fica fácil demais.',
    meses: 'Só aparece quando há motivo. Se a sugestão errar muito, vira um botão que se aperta no automático.', onde: [],
  },
  {
    k: 'j', nome: 'J · Dias em uma linha',
    ideia: 'Cada dia ocupa uma linha, e só um fica aberto. Dias livres seguidos se juntam. Arrastar para qualquer dia não exige rolar.',
    ganha: 'A semana quase inteira cabe junto com hoje.', custa: 'Nomes cortados: para ver tudo de um dia, é preciso abrir.',
    meses: 'Boa de varrer, porque cada dia está sempre no mesmo lugar em relação a hoje.', onde: [],
  },
  {
    k: 'k', nome: 'K · Dias e combinado',
    ideia: 'A tela é sempre a linha dos dias. Planejar é esvaziar o "antes": aberto de manhã, some quando tudo tem um dia. A frase é só o título de hoje. Com tudo feito, hoje encolhe e amanhã abre.',
    ganha: 'Cada ideia aparece na sua hora, e nunca as três juntas. Uma tela só para aprender.', custa: 'O que está aberto muda com o momento; é preciso confiar nisso.',
    meses: 'Nos dias em dia, é só a lista de hoje. O planejamento aparece se algo escapou.',
    onde: [['Combinado', 'é o plano para hoje que a tarefa já tem; nada novo para gerenciar'], ['Atrasos e replanejar', 'a linha "antes", com os dias sugeridos'], ['O que vence hoje', 'já entra; para sair, precisa ganhar outro dia'], ['Pular', '"Agora não" fecha, e a linha continua ali'], ['Mudanças no meio do dia', 'tocar na tarefa, arrastar ou acrescentar']],
  },
  {
    k: 'l', nome: 'L · Três momentos',
    ideia: 'Três telas quase vazias. De manhã, a linha do que cabe. Durante o dia, só o que ficou, em letra grande. No fim, um fecho e o que há amanhã.',
    ganha: 'É a que dá mais sensação de compromisso e de dia terminado.', custa: 'A tela muda de cara ao longo do dia, e o futuro fica num rodapé.',
    meses: 'O fecho é o que tende a cansar primeiro. A manhã some sozinha quando não há nada pendente.',
    onde: [['Começar', 'opcional: concluir qualquer tarefa também começa'], ['Próximos dias', 'sete números no rodapé, que recebem tarefas arrastadas'], ['O que ficou de fora', 'uma linha que volta para a escolha']],
  },
];
const RODADA3: typeof PROPOSTAS = [
  {
    k: 'm', nome: 'M · Uma coluna',
    ideia: 'A evolução mais direta da L. A semana sobe para o cabeçalho e vira a forma de consultar outros dias: tocar em sexta troca a lista por sexta. O tempo livre passa a ser outro jeito de acrescentar algo ao dia.',
    ganha: 'Uma leitura só, de cima para baixo, e nada depois das feitas de hoje.', custa: 'Num dia cheio ainda rola, e ver outro dia esconde o de hoje.',
    meses: 'É a mais previsível: tudo fica sempre no mesmo lugar.',
    onde: [['Calendário', 'no cabeçalho; recebe tarefas arrastadas'], ['Hábitos', 'linhas com a mesma forma da tarefa: anel, nome, últimos dias e valor'], ['Tempo livre', 'ao lado de "Acrescentar tarefa"'], ['Replanejar', 'aberto de manhã, em uma linha depois que o dia anda']],
  },
  {
    k: 'n', nome: 'N · Margem viva',
    ideia: 'A lista de hoje à esquerda. À direita, uma margem em que semana e hábitos usam as mesmas sete colunas: dias seguidos viram um fio contínuo, e o dia escolhido abre logo abaixo.',
    ganha: 'Tarefas, hábitos e tempo se leem juntos, sem quadro nem cartão. O desktop fica bem usado.', custa: 'A margem é a parte mais densa da tela, e no celular ela vai para baixo.',
    meses: 'O fio ganha sentido com o uso: é o único que mostra constância sem número.',
    onde: [['Calendário', 'cabeçalho da margem'], ['Próximos dias', 'começa em amanhã; tocar em um dia troca'], ['Hábitos', 'fio da semana, com registro no anel de hoje'], ['Tempo livre', 'ao lado de "Acrescentar tarefa"']],
  },
  {
    k: 'o', nome: 'O · Gaveta',
    ideia: 'Planejar abre uma gaveta ao lado da lista: replanejar, próximos dias ou tempo livre, um por vez. Quando não falta decidir nada, ela fecha sozinha e a lista ocupa a largura toda.',
    ganha: 'A passagem de planejar para fazer é visível, e a tela de execução é a mais limpa das cinco.', custa: 'Com a gaveta fechada, o futuro fica a um clique.',
    meses: 'Quem planeja pouco quase não a vê. Quem planeja muito pode deixá-la aberta.',
    onde: [['Calendário', 'na gaveta, como lista dos próximos cinco dias'], ['Hábitos', 'anéis no topo, com progresso em volta do ícone'], ['Tempo livre', 'na gaveta'], ['Replanejar', 'na gaveta, aberto de manhã']],
  },
  {
    k: 'p', nome: 'P · Em andamento',
    ideia: 'O que você está fazendo sobe e ganha a cor principal. Sem nada em andamento, há uma sugestão que dá para dispensar. À esquerda, a frase vira uma lista fixa de filtros.',
    ganha: 'Iniciar uma tarefa passa a ter efeito na tela, em qualquer ordem.', custa: 'Só compensa para quem marca "Fazendo". A frase perde a forma de frase.',
    meses: 'Os filtros ficam no mesmo lugar, e a mão decora. A sugestão pode cansar se errar muito.',
    onde: [['Calendário', 'setas ao lado da data, um dia por vez'], ['Hábitos', 'níveis que enchem; dá para arrastar até o valor'], ['Tempo livre', 'ao lado de "Acrescentar tarefa"'], ['Resumo', 'filtros com contagem']],
  },
  {
    k: 'q', nome: 'Q · Dias lado a lado',
    ideia: 'O tempo corre da esquerda para a direita: o que ficou para trás, hoje, os próximos dias. Replanejar é arrastar para o lado. Sem pendência, a primeira coluna some e hoje cresce.',
    ganha: 'A melhor para distribuir a carga, porque origem e destino estão na mesma tela.', custa: 'É a mais cheia. No celular vira abas e perde a vantagem.',
    meses: 'Boa para quem reorganiza todo dia; excessiva para quem só executa.',
    onde: [['Calendário', 'a própria direção da tela'], ['Hábitos', 'sete dias em colunas, com a de hoje maior'], ['Tempo livre', 'ao lado de "Acrescentar tarefa"'], ['Replanejar', 'coluna da esquerda, só quando existe']],
  },
];
const RODADA4: typeof PROPOSTAS = [
  {
    k: 'r', nome: 'R · Hábitos no topo',
    ideia: 'Uma coluna com o que é de hoje: eventos, hábitos e plano. O resto mora numa lateral que abre um assunto por vez, e os botões dela nunca saem do lugar.',
    ganha: 'Os hábitos entram logo no começo do dia, sem disputar com a lista.', custa: 'A primeira tarefa desce uma faixa.',
    meses: 'O topo fica igual todo dia, então o registro vira gesto automático.',
    onde: [['Replanejar', 'na lateral: de onde a tarefa veio e sete dias para escolher; ao escolher, abre a próxima'], ['Eventos', 'folhinha com o dia, hoje e a semana seguinte'], ['Barra do plano', 'só tarefas feitas sobre o total'], ['Tempo livre', 'na lateral, com "Qualquer" e outro tempo (+)'], ['Feitas hoje', 'na lateral']],
  },
  {
    k: 's', nome: 'S · Hábitos na lateral',
    ideia: 'A mesma tela, com os hábitos separados num botão próprio da lateral. O número mostra quantos já foram registrados.',
    ganha: 'A coluna fica só com eventos e tarefas.', custa: 'Registrar um hábito pede um clique a mais, e é mais fácil esquecer.',
    meses: 'Funciona se você registra tudo de uma vez, no fim do dia.',
    onde: [['Hábitos', 'na lateral, com os últimos dias ao lado'], ['Todo o resto', 'igual à R']],
  },
];
const RODADA5: typeof PROPOSTAS = [
  { k: 't', nome: 'T · Faixa que abre', ideia: 'Uma faixa de botões logo abaixo da data. O botão escolhido se abre numa seção presa a ele, e o plano de hoje desce, sem sumir.',
    ganha: 'Dá para replanejar vendo o plano de hoje.', custa: 'Com a seção aberta, o plano fica mais embaixo.', onde: [['Hábitos', 'um dos botões da faixa'], ['Semana', 'abre grande, na largura toda']] },
  { k: 'u', nome: 'U · Abas', ideia: 'As mesmas abas da tela Tarefas, no topo. Cada aba troca a página inteira; Hoje é a primeira.',
    ganha: 'É o jeito que o app já tem, então não há nada novo para aprender.', custa: 'Replanejar tira o plano de hoje da vista.', onde: [['Hábitos', 'na aba Hoje, acima do plano']] },
  { k: 'v', nome: 'V · Frase que abre', ideia: 'A frase é o menu. Cada trecho sublinhado abre a seção correspondente logo abaixo dela.',
    ganha: 'Nenhum botão a mais na tela, e a frase passa a servir para algo.', custa: 'É a menos óbvia na primeira vez.', onde: [['Hábitos', 'um trecho da frase']] },
  { k: 'w', nome: 'W · Blocos com prévia', ideia: 'Quatro blocos lado a lado que já mostram um pouco do que têm dentro. Tocar em um abre a seção inteira.',
    ganha: 'Dá para decidir se vale abrir sem abrir.', custa: 'É a que mais ocupa o topo.', onde: [['Hábitos', 'um bloco com os círculos, que já registram ali']] },
  { k: 'x', nome: 'X · Dias no topo', ideia: 'O topo é o tempo: para trás, hoje e os próximos dias. Tocar em um dia mostra aquele dia; arrastar uma tarefa até ele muda o plano.',
    ganha: 'Planejar e consultar viram o mesmo gesto.', custa: 'Tempo livre e feitas hoje ficam no fim da página.', onde: [['Hábitos', 'no fim da lista de hoje, como linhas'], ['Replanejar', 'é o "Para trás"']] },
  { k: 'y', nome: 'Y · Linhas que abrem', ideia: 'Linhas fechadas acima do plano, com a setinha à esquerda e um resumo. Várias podem ficar abertas.',
    ganha: 'A mais simples, e cada um deixa aberto o que usa.', custa: 'Com várias abertas, a página fica longa.', onde: [['Hábitos', 'uma linha, com os círculos já à vista']] },
];
const RODADA6: typeof PROPOSTAS = [
  { k: 'z', nome: 'Z · A escolhida', ideia: 'As abas da U, com a barra de hábitos fixa embaixo. Título, abas e nada mais no topo. Abas, linhas, menu e calendário são os da tela Tarefas, sem ajuste.',
    ganha: 'Início e Tarefas funcionam do mesmo jeito, e os hábitos estão sempre à mão, em qualquer aba.', custa: 'No computador, a barra ocupa um pedaço fixo da tela. No celular, os ícones das abas pedem um pouco de costume.',
    onde: [['Hábitos', 'no computador, na barra, no mesmo lugar em todas as abas; no celular, junto das tarefas'], ['Eventos', 'três por vez; as setas avançam e voltam'], ['Replanejar', 'aba com a contagem'], ['Mais ações da tarefa', 'botão direito, ou segurar no celular, como em Tarefas']] },
];
const LUGARES: [LugarHab, string][] = [['layout', 'Como na estrutura'], ['aneis', '1 · Círculos no topo'], ['pilulas', '2 · Pílulas que enchem'], ['lista', '3 · Junto das tarefas'], ['faltam', '4 · Só os que faltam'], ['barra', '5 · Barra embaixo'], ['titulo', '6 · Botão na data'], ['grade', '7 · Grade da semana']];
const HAB_CEL: [HabCel, string][] = [['encaixada', '1 · Encaixados embaixo'], ['topo', '2 · No topo da lista'], ['linha', '3 · Recolhidos numa linha'], ['junto', '4 · Junto das tarefas (escolhido)'], ['data', '5 · Botão na data'], ['aba', '6 · Aba própria'], ['solta', '7 · Barra solta']];
const ABAS_CEL: [AbasCel, string][] = [['so', 'Só ícones (escolhido)'], ['curtas', 'A · Nomes curtos'], ['icone', 'B · Ícones, nome só na aberta'], ['dois', 'C · Ícone e nome']];
const MOMENTOS: [Cena, string][] = [['cheio', 'Abrindo o dia'], ['combinado', 'Dia combinado'], ['meio', 'No meio do dia'], ['atrasos', 'Muitos atrasos'], ['feito', 'Tudo feito'], ['leve', 'Dia leve'], ['nada', 'Sem nada']];
const FAMILIAS: [string, Proposta[]][] = [['Rodada 6', ['z']], ['Rodada 5, abre por cima', ['t', 'u', 'v', 'w', 'x', 'y']], ['Rodada 4, coluna e lateral', ['r', 's']], ['Rodada 3, a partir da L', ['m', 'n', 'o', 'p', 'q']], ['Juntas', ['k', 'l']], ['Frase', ['f', 'g']], ['Combinado', ['h', 'i']], ['Dias', ['j']], ['Rodada 1', ['a', 'b', 'c', 'd', 'e', 'atual']]];
/** Contados por passeio2.cjs, no dia cheio. */
const TOQUES: Partial<Record<Proposta, number>> = { f: 9, g: 10, h: 7, i: 8, j: 9, k: 8, l: 8 };
const TODAS = [...RODADA6, ...RODADA5, ...RODADA4, ...RODADA3, ...RODADA2, ...PROPOSTAS];

const CRITICA: [string, string][] = [
  ['Tudo tem o mesmo volume', 'Num dia cheio, a tela no computador mostra perto de 50 controles, 50 ícones e 16 cores de uma vez, antes de rolar. A tarefa de agora e uma sugestão qualquer têm quase o mesmo peso.'],
  ['A linha mostra tudo com a mesma força', 'Status, área, repetição, motivo, prioridade, barra e contagem de objetivo disputam a mesma linha. A informação é útil; falta ordem entre ela e lugar para as ações, que podem esperar o ponteiro ou o toque.'],
  ['O mesmo dado aparece duas ou três vezes', 'O atraso está no título da seção, no texto vermelho e na ordem. O prazo está na lista, nos próximos dias e nas marcas do calendário.'],
  ['Duas colunas iguais dividem a atenção', 'Hoje e o que não é hoje ocupam larguras parecidas. O segundo grupo deveria recuar para a margem, ou esperar ser chamado.'],
  ['O calendário semanal pede legenda', 'Quatro tipos de marca por dia são um gráfico, não uma orientação. Uma pergunta basta aqui: em que dia algo vence?'],
  ['Replanejar chega cedo e soa como cobrança', 'A faixa aparece antes da primeira tarefa. É um assunto de um minuto, melhor depois do dia ou no fim da lista.'],
  ['Tempo livre mostra a resposta antes da pergunta', 'Filtros e sugestões ficam abertos o dia inteiro, mas só servem quando sobra tempo.'],
];

function Pagina() {
  const [cfg, setCfg] = useState<Config>(() => configDe(DEFAULT_PREFERENCES));
  const mudar = (m: Partial<Config>) => setCfg((c) => ({ ...c, ...m }));
  const [k, setK] = useState<Proposta>('z');
  const [dens, setDens] = useState<Densidade>('normal');
  const [lugar, setLugar] = useState<LugarHab>('layout');
  const [habCel, setHabCel] = useState<HabCel>('junto');
  const [abasCel, setAbasCel] = useState<AbasCel>('so');
  const r5 = RODADA5.some((q) => q.k === k), r6 = k === 'z', r4 = r5 || r6 || RODADA4.some((q) => q.k === k), r3 = r4 || RODADA3.some((q) => q.k === k);
  const [vista, setVista] = useState(() => (window.innerWidth < 900 ? 'celular' : 'desktop'));
  const [cena, setCena] = useState<Cena>('cheio');
  const [vez, setVez] = useState(0);
  const perfil = useMemo(() => perfilCom(cfg.cor), [cfg.cor]);
  const x = TODAS.find((q) => q.k === k)!;
  const lado = r6 ? RODADA6 : r5 ? RODADA5 : r4 ? RODADA4 : r3 ? RODADA3 : RODADA2.some((q) => q.k === k) ? RODADA2 : PROPOSTAS;
  return (
    <GegProvider perfil={perfil} tema={cfg.tema} className="pz">
      <header>
        <h1>Início mais calmo</h1>
        <p>Vinte e seis jeitos de mostrar o mesmo dia, com os mesmos dados de exemplo. Escolha a proposta e o momento do dia, e use como usaria o app.</p>
      </header>
      <nav className="pz-props" aria-label="Propostas">
        {FAMILIAS.map(([f, ks]) => (
          <div key={f}>
            <small>{f}</small>
            {ks.map((c) => (
              <button key={c} type="button" aria-pressed={k === c} onClick={() => (setK(c), vista === 'todas' && setVista(window.innerWidth < 900 ? 'celular' : 'desktop'))}>{TODAS.find((q) => q.k === c)!.nome}</button>
            ))}
          </div>
        ))}
      </nav>
      <div className="pz-ctl">
        <Segmentado rotulo="Ver em" valor={vista} aoMudar={setVista} opcoes={[{ valor: 'desktop', rotulo: 'Computador' }, { valor: 'celular', rotulo: 'Celular' }, { valor: 'todas', rotulo: 'Lado a lado' }]} />
        <Segmentado rotulo="Tema" valor={cfg.tema} aoMudar={(v) => mudar({ tema: v as Config['tema'] })} opcoes={[{ valor: 'claro', rotulo: 'Claro' }, { valor: 'escuro', rotulo: 'Escuro' }]} />
        {r3 && !r5 && !r6 && <Segmentado rotulo="Densidade" valor={dens} aoMudar={(v) => setDens(v as Densidade)} opcoes={[{ valor: 'compacta', rotulo: 'Compacta' }, { valor: 'normal', rotulo: 'Normal' }, { valor: 'detalhada', rotulo: 'Detalhada' }]} />}
        <button type="button" className="k-txt" onClick={() => setVez((n) => n + 1)}>Recomeçar</button>
      </div>
      {r5 && (
        <div className="pz-momentos" role="group" aria-label="Hábitos">
          {LUGARES.map(([v, t]) => <button key={v} type="button" aria-pressed={lugar === v} onClick={() => setLugar(v)}>{v === 'layout' ? `Hábitos: ${t.toLowerCase()}` : t}</button>)}
        </div>
      )}
      {r6 && vista !== 'desktop' && (
        <>
          {vista === 'celular' && <div className="pz-momentos" role="group" aria-label="Hábitos no celular"><small>Hábitos</small>{HAB_CEL.map(([v, t]) => <button key={v} type="button" aria-pressed={habCel === v} onClick={() => setHabCel(v)}>{t}</button>)}</div>}
          <div className="pz-momentos" role="group" aria-label="Abas no celular"><small>Abas</small>{ABAS_CEL.map(([v, t]) => <button key={v} type="button" aria-pressed={abasCel === v} onClick={() => setAbasCel(v)}>{t}</button>)}</div>
        </>
      )}
      <div className="pz-momentos" role="group" aria-label="Momento do dia">
        {MOMENTOS.map(([v, t]) => <button key={v} type="button" aria-pressed={cena === v} onClick={() => setCena(v)}>{t}</button>)}
      </div>
      {vista === 'todas' ? (
        <div className="pz-palco pz-todas">
          {r6 && HAB_CEL.map(([v, t]) => (
            <figure key={v}>
              <figcaption>{t}</figcaption>
              <Aparelho key={`${cena}${vez}`} proposta="z" larg="celular" cfg={cfg} cena={cena} mudar={mudar} densidade={dens} lugarHab={lugar} habCel={v} abasCel={abasCel} />
            </figure>
          ))}
          {!r6 && lado.map((q) => (
            <figure key={q.k}>
              <figcaption>{q.nome}</figcaption>
              <Aparelho key={`${cena}${vez}`} proposta={q.k} larg="celular" cfg={cfg} cena={cena} mudar={mudar} densidade={dens} lugarHab={lugar} habCel={habCel} abasCel={abasCel} />
            </figure>
          ))}
        </div>
      ) : (
        <>
          <p className="pz-ideia">{x.ideia}</p>
          <div className="pz-palco" data-vista={vista}>
            <Aparelho key={`${k}${cena}${vista}${vez}`} proposta={k} larg={vista as 'celular' | 'desktop'} cfg={cfg} cena={cena} mudar={mudar} densidade={dens} lugarHab={lugar} habCel={habCel} abasCel={abasCel} />
          </div>
          <section className="pz-notas">
            <div><h2>Ganha</h2><p>{x.ganha}</p><h2>Custa</h2><p>{x.custa}</p>{x.meses && <><h2>Depois de meses</h2><p>{x.meses}</p>{TOQUES[x.k] && <><h2>Um dia comum</h2><p>{TOQUES[x.k]} toques no celular: planejar, concluir três, adiar uma e marcar dois hábitos.</p></>}</>}</div>
            {x.onde.length > 0 && <div><h2>Onde foi parar</h2><dl>{x.onde.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></div>}
          </section>
        </>
      )}
      <section className="pz-critica">
        <h2>O que pesa na tela de hoje</h2>
        <ol>{CRITICA.map(([a, b]) => <li key={a}><h3>{a}</h3><p>{b}</p></li>)}</ol>
      </section>
    </GegProvider>
  );
}
createRoot(document.getElementById('raiz')!).render(<StrictMode><Pagina /></StrictMode>);
