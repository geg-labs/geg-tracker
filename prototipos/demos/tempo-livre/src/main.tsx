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
import type { Config } from '../../src/tela/configuracoes';
import { definirAreas, type Tarefa } from '../../src/tela/dados';
import perfil from '../../src/tela/perfil.json';
import { definirHoje, type ConfigPrincipais } from '../../src/tela/visoes';
import { TempoLivre, type Versao } from './tempo';

definirHoje('2026-12-30', 0);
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
const VERSOES: Record<Versao, [string, string]> = {
  A: ['Uma embaixo da outra', 'Primeiro três coisas de que você gosta, depois as tarefas. Tudo à vista, sem trocar nada.'],
  B: ['Lado a lado', 'No computador, uma coluna para cada. No celular, uma embaixo da outra.'],
  C: ['Troca no título', 'Uma parte por vez: o título da lista é o que troca.'],
};

function Aparelho({ larg, cfg, mudar, v, vazio, nome }: { nome: string; larg: 'celular' | 'desktop'; cfg: Config; mudar: (m: Partial<Config>) => void; v: Versao; vazio: boolean }) {
  const [principais, setPrincipais] = useState<ConfigPrincipais>(principaisDe(DEFAULT_PREFERENCES));
  const [tarefas, setTarefas] = useState(TAREFAS);
  return (
    <App larg={larg} tarefas={tarefas} setTarefas={setTarefas} cfg={cfg} mudar={mudar} principais={principais} mudarPrincipais={setPrincipais}
      sair={() => {}} areas={null} comInicio destinoInicial="inicio"
      telas={{ inicio: () => <TempoLivre nome={nome} versao={v} vazio={vazio} celular={larg === 'celular'} /> }} />
  );
}
function Pagina() {
  const [cfg, setCfg] = useState<Config>(() => ({ ...configDe(DEFAULT_PREFERENCES), tema: 'claro' }));
  const mudar = (m: Partial<Config>) => setCfg((c) => ({ ...c, ...m }));
  const [v, setV] = useState<Versao>('A'), [vazio, setVazio] = useState(false), [nome, setNome] = useState('Pra mim');
  const k = `${v}${vazio}`;
  return (
    <GegProvider perfil={PERFIL} tema={cfg.tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · rodada 3</p>
        <h1>Tempo livre: o que é por gosto e as tarefas</h1>
        <p>{VERSOES[v][1]}</p>
      </header>
      <div className="controles">
        <Segmentado rotulo="Versão" valor={v} aoMudar={(x) => setV(x as Versao)} opcoes={(['A', 'B', 'C'] as Versao[]).map((x) => ({ valor: x, rotulo: `${x} · ${{ A: 'Embaixo', B: 'Ao lado', C: 'Troca' }[x]}` }))} />
        <Segmentado rotulo="Nome" valor={nome} aoMudar={setNome} opcoes={['Pra mim', 'Meu momento', 'Me faz bem', 'Respiro', 'Só porque sim'].map((x) => ({ valor: x, rotulo: x }))} />
        <Segmentado rotulo="Momento" valor={vazio ? 'novo' : 'uso'} aoMudar={(x) => setVazio(x === 'novo')} opcoes={[{ valor: 'uso', rotulo: 'Em uso' }, { valor: 'novo', rotulo: 'Primeira vez' }]} />
        <Segmentado rotulo="Tema" valor={cfg.tema} aoMudar={(x) => mudar({ tema: x as Config['tema'] })} opcoes={[{ valor: 'claro', rotulo: 'Claro' }, { valor: 'escuro', rotulo: 'Escuro' }]} />
      </div>
      <section className="variante">
        <div className="molduras">
          <figure><figcaption>Celular</figcaption><Aparelho larg="celular" cfg={cfg} mudar={mudar} v={v} vazio={vazio} nome={nome} key={k} /></figure>
          <figure><figcaption>Computador</figcaption><Aparelho larg="desktop" cfg={cfg} mudar={mudar} v={v} vazio={vazio} nome={nome} key={k} /></figure>
        </div>
      </section>
    </GegProvider>
  );
}
createRoot(document.getElementById('raiz')!).render(<StrictMode><Pagina /></StrictMode>);
