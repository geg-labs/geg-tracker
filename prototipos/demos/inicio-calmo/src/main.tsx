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
import { AGENDA, CHEIO, HABITOS, LEVE } from './dados';
import { Ctx, type Proposta } from './dia';

type Cena = 'cheio' | 'leve' | 'nada';
const PROPOSTAS: { k: Proposta; nome: string; ideia: string; ganha: string; custa: string; onde: [string, string][] }[] = [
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
  const [tarefas, setTarefas] = useState(cena === 'cheio' ? CHEIO : cena === 'leve' ? LEVE : []);
  const [principais, setPrincipais] = useState<ConfigPrincipais>(principaisDe(DEFAULT_PREFERENCES));
  const [feitos, setFeitos] = useState<Set<string>>(() => new Set(cena === 'cheio' ? ['h1'] : []));
  const alternar = useCallback((id: string) => setFeitos((s) => {
    const n = new Set(s);
    if (!n.delete(id)) n.add(id);
    return n;
  }), []);
  const ctx = useMemo(() => ({ proposta, habitos: HABITOS, feitos, alternar }), [proposta, feitos, alternar]);
  return (
    <Ctx.Provider value={ctx}>
      <App
        larg={larg} tarefas={tarefas} setTarefas={(f) => setTarefas(f)} cfg={cfg} mudar={mudar}
        principais={principais} mudarPrincipais={setPrincipais} sair={() => {}} areas={null}
        comInicio destinoInicial="inicio"
        exemploInicio={{ objetivos: cena === 'cheio' ? OBJETIVOS_EXEMPLO : [], agenda: cena === 'nada' ? [] : AGENDA }}
      />
    </Ctx.Provider>
  );
}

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
  const [k, setK] = useState<Proposta>('a');
  const [vista, setVista] = useState(() => (window.innerWidth < 900 ? 'celular' : 'desktop'));
  const [cena, setCena] = useState<Cena>('cheio');
  const [vez, setVez] = useState(0);
  const perfil = useMemo(() => perfilCom(cfg.cor), [cfg.cor]);
  const x = PROPOSTAS.find((q) => q.k === k)!;
  return (
    <GegProvider perfil={perfil} tema={cfg.tema} className="pz">
      <header>
        <h1>Início mais calmo</h1>
        <p>Cinco jeitos de mostrar o mesmo dia, com os mesmos dados de exemplo. Tudo funciona: conclua, adie, abra detalhes, marque hábitos.</p>
      </header>
      <nav className="pz-props" aria-label="Propostas">
        {PROPOSTAS.map((q) => (
          <button key={q.k} type="button" aria-pressed={vista !== 'todas' && k === q.k} onClick={() => (setK(q.k), vista === 'todas' && setVista('celular'))}>{q.nome}</button>
        ))}
      </nav>
      <div className="pz-ctl">
        <Segmentado rotulo="Ver em" valor={vista} aoMudar={setVista} opcoes={[{ valor: 'desktop', rotulo: 'Computador' }, { valor: 'celular', rotulo: 'Celular' }, { valor: 'todas', rotulo: 'Todas juntas' }]} />
        <Segmentado rotulo="O dia" valor={cena} aoMudar={(v) => setCena(v as Cena)} opcoes={[{ valor: 'cheio', rotulo: 'Cheio' }, { valor: 'leve', rotulo: 'Leve' }, { valor: 'nada', rotulo: 'Sem nada' }]} />
        <Segmentado rotulo="Tema" valor={cfg.tema} aoMudar={(v) => mudar({ tema: v as Config['tema'] })} opcoes={[{ valor: 'claro', rotulo: 'Claro' }, { valor: 'escuro', rotulo: 'Escuro' }]} />
        <button type="button" className="k-txt" onClick={() => setVez((n) => n + 1)}>Recomeçar</button>
      </div>
      {vista === 'todas' ? (
        <div className="pz-palco pz-todas">
          {PROPOSTAS.map((q) => (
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
            <div><h2>Ganha</h2><p>{x.ganha}</p><h2>Custa</h2><p>{x.custa}</p></div>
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
