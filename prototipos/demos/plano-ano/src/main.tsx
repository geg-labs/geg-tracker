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
import { ANDAMENTO, encher, MONTAR, type Plano } from './dados';
import { DecidirMes, PlanoAno } from './plano';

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
const QUANDO: Record<Momento, [string, string]> = {
  montar: ['Montar o ano', 'Celular: um objetivo de cada vez. Computador: o ano inteiro nas mesmas doze colunas, com barras para os de quantidade e passos para os outros. No computador, se os textos não couberem, a linha mostra um por vez; a seta do objetivo abre a lista inteira.'],
  ano: ['Acompanhar', 'Dia 20 de maio. Tracejado é sempre o plano inicial: o passo adiado deixa um círculo onde estava e um arco até o mês novo; a barra que mudou mostra a altura antiga.'],
  mes: ['Decidir junho', 'Aparece a partir do dia 25, no Início e em Objetivos, e fica até você fechar o mês. O que você aceita vai para junho.'],
};

function Aparelho({ larg, cfg, mudar, mo, cheio }: { larg: 'celular' | 'desktop'; cfg: Config; mudar: (m: Partial<Config>) => void; mo: Momento; cheio: boolean }) {
  const [principais, setPrincipais] = useState<ConfigPrincipais>(principaisDe(DEFAULT_PREFERENCES));
  const [tarefas, setTarefas] = useState(TAREFAS);
  const [a, setA] = useState<Plano>(() => (cheio ? encher(MONTAR()) : MONTAR())), [b, setB] = useState<Plano>(() => (cheio ? encher(ANDAMENTO()) : ANDAMENTO()));
  const celular = larg === 'celular';
  return (
    <App larg={larg} tarefas={tarefas} setTarefas={setTarefas} cfg={cfg} mudar={mudar} principais={principais} mudarPrincipais={setPrincipais}
      sair={() => {}} areas={null} comInicio destinoInicial="mes"
      telas={{ mes: () => mo === 'mes' ? <DecidirMes p={b} mudar={setB} celular={celular} /> : <PlanoAno key={mo} p={mo === 'montar' ? a : b} mudar={mo === 'montar' ? setA : setB} celular={celular} /> }} />
  );
}
function Pagina() {
  const [cfg, setCfg] = useState<Config>(() => ({ ...configDe(DEFAULT_PREFERENCES), tema: 'claro' }));
  const mudar = (m: Partial<Config>) => setCfg((c) => ({ ...c, ...m }));
  const [mo, setMo] = useState<Momento>('montar'), [cheio, setCheio] = useState(false);
  return (
    <GegProvider perfil={PERFIL} tema={cfg.tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · Plano do ano, rodada 3</p>
        <h1>O esqueleto do ano</h1>
        <p>Os objetivos são de exemplo e nada é salvo. Dá para mexer em tudo.</p>
      </header>
      <div className="controles">
        <Segmentado rotulo="Momento" valor={mo} aoMudar={(x) => setMo(x as Momento)} opcoes={[{ valor: 'montar', rotulo: 'Montar' }, { valor: 'ano', rotulo: 'Acompanhar' }, { valor: 'mes', rotulo: 'Decidir o mês' }]} />
        <Segmentado rotulo="Exemplo" valor={cheio ? 'cheio' : 'normal'} aoMudar={(x) => setCheio(x === 'cheio')} opcoes={[{ valor: 'normal', rotulo: 'Ano normal' }, { valor: 'cheio', rotulo: 'Ano cheio' }]} />
        <Segmentado rotulo="Tema" valor={cfg.tema} aoMudar={(x) => mudar({ tema: x as Config['tema'] })} opcoes={[{ valor: 'claro', rotulo: 'Claro' }, { valor: 'escuro', rotulo: 'Escuro' }]} />
      </div>
      <section className="variante">
        <div className="variante-texto">
          <h2>{QUANDO[mo][0]}</h2>
          <p>{QUANDO[mo][1]}</p>
        </div>
        <div className="molduras">
          <figure><figcaption>Celular</figcaption><Aparelho larg="celular" cfg={cfg} mudar={mudar} mo={mo} cheio={cheio} key={`${cheio}`} /></figure>
          <figure><figcaption>Computador</figcaption><Aparelho larg="desktop" cfg={cfg} mudar={mudar} mo={mo} cheio={cheio} key={`${cheio}`} /></figure>
        </div>
      </section>
    </GegProvider>
  );
}
createRoot(document.getElementById('raiz')!).render(<StrictMode><Pagina /></StrictMode>);
