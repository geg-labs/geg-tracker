import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@geg-labs/react/styles.css';
import '../../src/tela/app.css';
import './extra.css';
import { GegProvider, Segmentado } from '@geg-labs/react';
import { DEFAULT_PREFERENCES } from '@geg/schemas';
import { configDe, principaisDe } from '../../src/dados/preferencias';
import { App } from '../../src/tela/App';
import { MesNovo } from './mes';
import { DEZEMBRO, SOLTOS } from './dados';
import { Andamento, Habitos, type Dados, type FormaAndamento } from './habitos';
import { Revisao, type Rev } from './revisao';
import type { Config } from '../../src/tela/configuracoes';
import { definirAreas, type Area, type Tarefa } from '../../src/tela/dados';
import perfil from '../../src/tela/perfil.json';
import { definirHoje, type ConfigPrincipais } from '../../src/tela/visoes';

definirHoje('2026-12-16', 0);

const AREAS: Area[] = [
  { id: 'pessoas', nome: 'Pessoas', cor: 'red', icone: 'heart' },
  { id: 'carreira', nome: 'Carreira', cor: 'yellow', icone: 'folder' },
  { id: 'casa', nome: 'Casa', cor: 'orange', icone: 'flask' },
  { id: 'financas', nome: 'Finanças', cor: 'green', icone: 'globe' },
  { id: 'saude', nome: 'Saúde', cor: 'blue', icone: 'leaf' },
  { id: 'estudos', nome: 'Estudos', cor: 'purple', icone: 'book' },
];
definirAreas(AREAS);
const TAREFAS: Tarefa[] = [
  { id: 't1', titulo: 'Enviar o relatório do trimestre', area: 'carreira', prio: 1, status: 'doing', prazo: 1 },
  { id: 't2', titulo: 'Marcar o dentista', area: 'saude', prio: 2, status: 'todo', plano: { dia: 0 } },
  { id: 't3', titulo: 'Comprar os presentes', area: 'pessoas', prio: 1, status: 'todo', prazo: 6, filhos: [{ id: 't3a', titulo: 'Avós', area: 'pessoas', prio: null, status: 'done', fechada: 1 }, { id: 't3b', titulo: 'Sobrinhos', area: 'pessoas', prio: null, status: 'todo' }] },
  { id: 't4', titulo: 'Trocar a lâmpada da cozinha', area: 'casa', prio: 3, status: 'todo' },
  { id: 't5', titulo: 'Rever os gastos do cartão', area: 'financas', prio: 2, status: 'todo', prazo: 3 },
];

const PERFIL = { ...perfil, cabecalho: { estilo: 'neutro' }, cobrinha: { ...perfil.cobrinha, posicao: 'nenhuma' } };

function Aparelho({ larg, cfg, mudar }: { larg: 'celular' | 'desktop'; cfg: Config; mudar: (m: Partial<Config>) => void }) {
  const [principais, setPrincipais] = useState<ConfigPrincipais>(principaisDe(DEFAULT_PREFERENCES));
  // Fica acima das telas: marcar um hábito aqui muda o Mês, e vice-versa.
  const [objs, setObjs] = useState(DEZEMBRO);
  const [soltos, setSoltos] = useState(SOLTOS);
  const [tarefas, setTarefas] = useState(TAREFAS);
  /** A Revisão guarda a aba e o mês: os atalhos chegam na parte certa. */
  const [rev, setRev] = useState<Rev>({ aba: 'geral', mes: 0 });
  const dados: Dados = { objs, setObjs, soltos, setSoltos };
  return (
    <App
      larg={larg}
      tarefas={tarefas}
      setTarefas={setTarefas}
      aoRevisar={() => setRev({ aba: 'tarefas', mes: 0 })}
      cfg={cfg}
      mudar={mudar}
      principais={principais}
      mudarPrincipais={setPrincipais}
      sair={() => {}}
      areas={null}
      comInicio
      telas={{
        mes: (ir) => <MesNovo larg={larg} medida="icone" objs={objs} setObjs={setObjs} revisar={() => { setRev({ aba: 'objetivos', mes: 0 }); ir('revisao'); }} />,
        habitos: (ir) => <Habitos larg={larg} medida="icone" dados={dados} revisar={(mes) => { setRev({ aba: 'habitos', mes }); ir('revisao'); }} />,
        revisao: () => <Revisao larg={larg} dados={dados} rev={rev} mudar={(m) => setRev((r) => ({ ...r, ...m }))} />,
      }}
      destinoInicial="habitos"
    />
  );
}

function Pagina() {
  const [cfg, setCfg] = useState<Config>(() => ({ ...configDe(DEFAULT_PREFERENCES), tema: 'claro' }));
  const mudar = (m: Partial<Config>) => setCfg((c) => ({ ...c, ...m }));
  const [andamento, setAndamento] = useState<FormaAndamento>('barra');
  return (
    <GegProvider perfil={PERFIL} tema={cfg.tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · Hábitos (rodada 3), Mês (rodada 9), Revisão (rodada 2)</p>
        <h1>Hábitos, Mês e Revisão, com os mesmos dados</h1>
        <p>
          Hoje é quarta, 16 de dezembro nesta amostra. Os objetivos são de exemplo: nada aqui é salvo. Troque de tela
          pelo menu do aparelho: o que você marca em Hábitos aparece no Mês e na Revisão.
        </p>
      </header>
      <div className="controles">
        <Segmentado
          rotulo="Hábitos: o andamento da meta"
          valor={andamento}
          aoMudar={(x) => setAndamento(x as FormaAndamento)}
          opcoes={[
            { valor: 'barra', rotulo: 'Andamento em barrinha (recomendo)' },
            { valor: 'texto', rotulo: 'Andamento em palavras' },
          ]}
        />
        <Segmentado
          rotulo="Tema"
          valor={cfg.tema}
          aoMudar={(x) => mudar({ tema: x as Config['tema'] })}
          opcoes={[
            { valor: 'claro', rotulo: 'Claro' },
            { valor: 'escuro', rotulo: 'Escuro' },
          ]}
        />
      </div>
      <section className="variante">
        <div className="variante-texto">
          <h2>O que comparar</h2>
          <p><b>Hábitos</b>: o que foi contado vem primeiro, e o andamento da meta fica embaixo, em barrinha ou em palavras. Volte um mês para ver “Mês atual”; toque no anel de “Ler” para anotar.</p>
          <p><b>Revisão</b>: abas Geral, Hábitos, Tarefas e Objetivos. Toque numa coluna para ir ao mês. Em Hábitos, Tarefas e Mês, o ícone de gráfico no cabeçalho leva à aba da Revisão que fala daquela tela.</p>
          <p><b>Mês</b>: no Progresso, abra um objetivo para registrar. Na Análise, toque nos dias e veja o gráfico mudar.</p>
        </div>
        <Andamento value={andamento}><div className="molduras">
          <figure>
            <figcaption>Celular · 375 × 720</figcaption>
            <Aparelho larg="celular" cfg={cfg} mudar={mudar} />
          </figure>
          <figure>
            <figcaption>Computador</figcaption>
            <Aparelho larg="desktop" cfg={cfg} mudar={mudar} />
          </figure>
        </div></Andamento>
      </section>
    </GegProvider>
  );
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <Pagina />
  </StrictMode>,
);
