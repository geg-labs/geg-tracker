import { StrictMode, useCallback, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@geg-labs/react/styles.css';
import '../../src/tela/app.css';
import './pagina.css';
import './propostas.css';
import { GegProvider, Segmentado } from '@geg-labs/react';
import { DEFAULT_PREFERENCES } from '@geg/schemas';
import { configDe, principaisDe } from '../../src/dados/preferencias';
import { perfilCom } from '../../src/marca/cores';
import { App } from '../../src/tela/App';
import type { Config } from '../../src/tela/configuracoes';
import { OBJETIVOS_EXEMPLO } from '../../src/tela/mes/exemplo';
import type { ConfigPrincipais } from '../../src/tela/visoes';
import { AGENDA, HABITOS, montarCena, type Cena } from './dados';
import { Ctx, type Proposta } from './dia';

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

function Aparelho({ proposta, larg, cfg, cena, mudar }: { proposta: Proposta; larg: 'celular' | 'desktop'; cfg: Config; cena: Cena; mudar: (m: Partial<Config>) => void }) {
  const [inicial] = useState(() => montarCena(cena));
  const [tarefas, setTarefas] = useState(inicial.tarefas);
  const [principais, setPrincipais] = useState<ConfigPrincipais>(principaisDe(DEFAULT_PREFERENCES));
  const [feitos, setFeitos] = useState<Set<string>>(() => new Set(inicial.feitos));
  const alternar = useCallback((id: string) => setFeitos((s) => {
    const n = new Set(s);
    if (!n.delete(id)) n.add(id);
    return n;
  }), []);
  const ctx = useMemo(() => ({ proposta, habitos: HABITOS, feitos, alternar, planos: inicial.planos }), [proposta, feitos, alternar, inicial]);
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
const MOMENTOS: [Cena, string][] = [['cheio', 'Abrindo o dia'], ['combinado', 'Dia combinado'], ['meio', 'No meio do dia'], ['atrasos', 'Muitos atrasos'], ['feito', 'Tudo feito'], ['leve', 'Dia leve'], ['nada', 'Sem nada']];
const FAMILIAS: [string, Proposta[]][] = [['Juntas', ['k', 'l']], ['Frase', ['f', 'g']], ['Combinado', ['h', 'i']], ['Dias', ['j']], ['Rodada 1', ['a', 'b', 'c', 'd', 'e', 'atual']]];
/** Contados por passeio2.cjs, no dia cheio. */
const TOQUES: Partial<Record<Proposta, number>> = { f: 9, g: 10, h: 7, i: 8, j: 9, k: 8, l: 8 };
const TODAS = [...RODADA2, ...PROPOSTAS];

const CRITICA: [string, string][] = [
  ['Tudo tem o mesmo volume', 'Num dia cheio, a tela no computador mostra perto de 50 controles, 50 ícones e 16 cores de uma vez, antes de rolar. A tarefa de agora e uma sugestão qualquer têm quase o mesmo peso.'],
  ['A linha responde perguntas que ninguém fez', 'Status, área, repetição, motivo, etiqueta de prioridade, barra e contagem de objetivo cabem numa linha só. Para decidir, bastam o título e um motivo. A prioridade já aparece na ordem.'],
  ['O mesmo dado aparece duas ou três vezes', 'O atraso está no título da seção, no texto vermelho e na ordem. O prazo está na lista, nos próximos dias e nas marcas do calendário.'],
  ['Duas colunas iguais dividem a atenção', 'Hoje e o que não é hoje ocupam larguras parecidas. O segundo grupo deveria recuar para a margem, ou esperar ser chamado.'],
  ['O calendário semanal pede legenda', 'Quatro tipos de marca por dia são um gráfico, não uma orientação. Uma pergunta basta aqui: em que dia algo vence?'],
  ['Replanejar chega cedo e soa como cobrança', 'A faixa aparece antes da primeira tarefa. É um assunto de um minuto, melhor depois do dia ou no fim da lista.'],
  ['Tempo livre mostra a resposta antes da pergunta', 'Filtros e sugestões ficam abertos o dia inteiro, mas só servem quando sobra tempo.'],
];

function Pagina() {
  const [cfg, setCfg] = useState<Config>(() => configDe(DEFAULT_PREFERENCES));
  const mudar = (m: Partial<Config>) => setCfg((c) => ({ ...c, ...m }));
  const [k, setK] = useState<Proposta>('k');
  const [vista, setVista] = useState(() => (window.innerWidth < 900 ? 'celular' : 'desktop'));
  const [cena, setCena] = useState<Cena>('cheio');
  const [vez, setVez] = useState(0);
  const perfil = useMemo(() => perfilCom(cfg.cor), [cfg.cor]);
  const x = TODAS.find((q) => q.k === k)!;
  const lado = RODADA2.some((q) => q.k === k) ? RODADA2 : PROPOSTAS;
  return (
    <GegProvider perfil={perfil} tema={cfg.tema} className="pz">
      <header>
        <h1>Início mais calmo</h1>
        <p>Doze jeitos de mostrar o mesmo dia, com os mesmos dados de exemplo. Escolha a proposta e o momento do dia, e use como usaria o app.</p>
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
        <button type="button" className="k-txt" onClick={() => setVez((n) => n + 1)}>Recomeçar</button>
      </div>
      <div className="pz-momentos" role="group" aria-label="Momento do dia">
        {MOMENTOS.map(([v, t]) => <button key={v} type="button" aria-pressed={cena === v} onClick={() => setCena(v)}>{t}</button>)}
      </div>
      {vista === 'todas' ? (
        <div className="pz-palco pz-todas">
          {lado.map((q) => (
            <figure key={q.k}>
              <figcaption>{q.nome}</figcaption>
              <Aparelho key={`${cena}${vez}`} proposta={q.k} larg="celular" cfg={cfg} cena={cena} mudar={mudar} />
            </figure>
          ))}
        </div>
      ) : (
        <>
          <p className="pz-ideia">{x.ideia}</p>
          <div className="pz-palco" data-vista={vista}>
            <Aparelho key={`${k}${cena}${vista}${vez}`} proposta={k} larg={vista as 'celular' | 'desktop'} cfg={cfg} cena={cena} mudar={mudar} />
          </div>
          <section className="pz-notas">
            <div><h2>Ganha</h2><p>{x.ganha}</p><h2>Custa</h2><p>{x.custa}</p>{x.meses && <><h2>Depois de meses</h2><p>{x.meses}</p><h2>Um dia comum</h2><p>{TOQUES[x.k]} toques no celular: planejar, concluir três, adiar uma e marcar dois hábitos.</p></>}</div>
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
