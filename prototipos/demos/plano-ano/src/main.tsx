import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@geg-labs/react/styles.css';
import '../../src/tela/app.css';
import '../../src/tela/mes/mes.css';
import '../../src/tela/mes/ano-pagina.css';
import './extra.css';
import { GegProvider, Segmentado } from '@geg-labs/react';
import { DEFAULT_PREFERENCES } from '@geg/schemas';
import { configDe, principaisDe } from '../../src/dados/preferencias';
import { App } from '../../src/tela/App';
import { definirFonte, FONTE } from '../../src/tela/mes/historico';
import type { Config } from '../../src/tela/configuracoes';
import { definirAreas, type Tarefa } from '../../src/tela/dados';
import perfil from '../../src/tela/perfil.json';
import { definirHoje, type ConfigPrincipais } from '../../src/tela/visoes';
import { ANDAMENTO, MONTAR, type Plano } from './dados';
import { DecidirMes, PlanoAno, type Versao } from './plano';

definirHoje('2026-12-30', 0);
definirFonte(FONTE);
definirAreas([
  { id: 'pessoas', nome: 'Pessoas', cor: 'red', icone: 'heart' },
  { id: 'carreira', nome: 'Carreira', cor: 'yellow', icone: 'folder' },
  { id: 'casa', nome: 'Casa', cor: 'orange', icone: 'flask' },
  { id: 'financas', nome: 'Finanças', cor: 'green', icone: 'globe' },
  { id: 'saude', nome: 'Saúde', cor: 'blue', icone: 'leaf' },
  { id: 'estudos', nome: 'Estudos', cor: 'purple', icone: 'book' },
]);
const TAREFAS: Tarefa[] = [{ id: 't1', titulo: 'Marcar o dentista', area: 'saude', prio: 2, status: 'todo', plano: { dia: 0 } }];
const PERFIL = { ...perfil, cabecalho: { estilo: 'neutro' }, cobrinha: { ...perfil.cobrinha, posicao: 'nenhuma' } };
type Momento = 'montar' | 'ano' | 'mes';
const SOBRE: Record<Versao, [string, string]> = {
  A: ['Por objetivo', 'Cada objetivo mostra os doze meses numa tira. Abra para pôr quanto ou o que fazer em cada um.'],
  B: ['Por mês', 'Os objetivos ficam em cima e o ano embaixo, mês a mês, com o que você pretende em cada um. No computador, dá para arrastar para outro mês.'],
  C: ['Linha do tempo', 'Uma faixa por objetivo, com os meses lado a lado. No celular, desliza para o lado. Ocuparia o lugar da linha do tempo atual.'],
};
const QUANDO: Record<Momento, string> = {
  montar: 'Dezembro: você distribui o ano e guarda como plano inicial.',
  ano: 'Dia 20 de maio: o feito contra o planejado, o que faltou em abril e o que mudou desde o começo.',
  mes: 'Fim de maio: o que você tinha planejado para junho aparece para aceitar, ajustar ou descartar. É igual nas três versões.',
};

function Aparelho({ larg, cfg, mudar, v, mo }: { larg: 'celular' | 'desktop'; cfg: Config; mudar: (m: Partial<Config>) => void; v: Versao; mo: Momento }) {
  const [principais, setPrincipais] = useState<ConfigPrincipais>(principaisDe(DEFAULT_PREFERENCES));
  const [tarefas, setTarefas] = useState(TAREFAS);
  const [a, setA] = useState<Plano>(MONTAR), [b, setB] = useState<Plano>(ANDAMENTO);
  const celular = larg === 'celular';
  return (
    <App larg={larg} tarefas={tarefas} setTarefas={setTarefas} cfg={cfg} mudar={mudar} principais={principais} mudarPrincipais={setPrincipais}
      sair={() => {}} areas={null} comInicio destinoInicial="mes"
      telas={{ mes: () => mo === 'mes' ? <DecidirMes p={b} mudar={setB} celular={celular} /> : <PlanoAno key={mo + v} versao={v} p={mo === 'montar' ? a : b} mudar={mo === 'montar' ? setA : setB} celular={celular} /> }} />
  );
}
function Pagina() {
  const [cfg, setCfg] = useState<Config>(() => ({ ...configDe(DEFAULT_PREFERENCES), tema: 'claro' }));
  const mudar = (m: Partial<Config>) => setCfg((c) => ({ ...c, ...m }));
  const [v, setV] = useState<Versao>('B'), [mo, setMo] = useState<Momento>('montar');
  return (
    <GegProvider perfil={PERFIL} tema={cfg.tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · Plano do ano, rodada 1</p>
        <h1>O esqueleto do ano, em três versões</h1>
        <p>Os objetivos são de exemplo e nada é salvo. Dá para mexer em tudo.</p>
      </header>
      <div className="controles">
        <Segmentado rotulo="Versão" valor={v} aoMudar={(x) => setV(x as Versao)} opcoes={[{ valor: 'A', rotulo: 'A · Objetivo' }, { valor: 'B', rotulo: 'B · Mês' }, { valor: 'C', rotulo: 'C · Linha' }]} />
        <Segmentado rotulo="Momento" valor={mo} aoMudar={(x) => setMo(x as Momento)} opcoes={[{ valor: 'montar', rotulo: 'Montar' }, { valor: 'ano', rotulo: 'Acompanhar' }, { valor: 'mes', rotulo: 'Decidir o mês' }]} />
        <Segmentado rotulo="Tema" valor={cfg.tema} aoMudar={(x) => mudar({ tema: x as Config['tema'] })} opcoes={[{ valor: 'claro', rotulo: 'Claro' }, { valor: 'escuro', rotulo: 'Escuro' }]} />
      </div>
      <section className="variante">
        <div className="variante-texto">
          <h2>{mo === 'mes' ? 'Decidir junho' : `${v} · ${SOBRE[v][0]}`}</h2>
          {mo !== 'mes' && <p>{SOBRE[v][1]}{v === 'B' ? ' É a que eu recomendo.' : ''}</p>}
          <p>{QUANDO[mo]}</p>
        </div>
        <div className="molduras">
          <figure><figcaption>Celular</figcaption><Aparelho larg="celular" cfg={cfg} mudar={mudar} v={v} mo={mo} /></figure>
          <figure><figcaption>Computador</figcaption><Aparelho larg="desktop" cfg={cfg} mudar={mudar} v={v} mo={mo} /></figure>
        </div>
      </section>
    </GegProvider>
  );
}
createRoot(document.getElementById('raiz')!).render(<StrictMode><Pagina /></StrictMode>);
