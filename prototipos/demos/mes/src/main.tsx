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
import { Habitos, type Dados } from './habitos';
import { IrRevisao } from './pecas';
import { REV, Revisao, type Ligar, type Rev } from './revisao';
import { ANOS, comAnual, type Anos } from './anual';
import { DesenhoStatus, GlifoStatus, STATUS } from '../../src/tela/status';
import { BOLINHAS } from './bolinhas';
import { PADRAO, Versao, type Versoes } from './versoes';
import type { Config } from '../../src/tela/configuracoes';
import { definirAreas, type Area, type Tarefa } from '../../src/tela/dados';
import perfil from '../../src/tela/perfil.json';
import type { Destino } from '../../src/tela/app-shell';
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
  const [objs, setObjs] = useState(() => comAnual(DEZEMBRO));
  const [soltos, setSoltos] = useState(SOLTOS);
  const [tarefas, setTarefas] = useState(TAREFAS);
  /** A Revisão guarda aba, mês, medida e filtro: os atalhos chegam na parte certa. */
  const [rev, setRev] = useState<Rev>(REV);
  const [anos, setAnos] = useState<Anos>(ANOS);
  const dados: Dados = { objs, setObjs, soltos, setSoltos };
  const mudarRev = (m: Partial<Rev>) => setRev((r) => ({ ...r, ...m }));
  const ligar = (ir: (d: Destino) => void): Ligar => ({ dados, rev, mudar: mudarRev, ir, abrir: (aba, ver) => { setRev((r) => ({ ...r, aba, ver: ver ? { ...r.ver, [aba]: ver } : r.ver })); ir('revisao'); } });
  return (
    <App
      larg={larg}
      tarefas={tarefas}
      setTarefas={setTarefas}
      noTitulo={(ir) => <IrRevisao de="das tarefas" ir={() => { mudarRev({ mes: 0 }); ligar(ir).abrir('tarefas'); }} />}
      cfg={cfg}
      mudar={mudar}
      principais={principais}
      mudarPrincipais={setPrincipais}
      sair={() => {}}
      areas={null}
      comInicio
      telas={{
        mes: (ir) => <MesNovo larg={larg} medida="icone" objs={objs} setObjs={setObjs} ligar={ligar(ir)} anos={anos} setAnos={setAnos} />,
        habitos: (ir) => <Habitos larg={larg} medida="icone" ligar={ligar(ir)} />,
        revisao: (ir) => <Revisao larg={larg} {...ligar(ir)} />,
      }}
      destinoInicial="mes"
    />
  );
}

const DESENHOS = [['volta', 'Dá a volta'], ['cobrinha', 'Cobrinha dentro'], ['quadrado', 'Quadradinho'], ['pizza', 'Pizza'], ['atual', 'Como está hoje']] as const;
/** Os cinco estados em cada versão, no tamanho real. */
const Amostra = () => <div className="amostra" role="table" aria-label="Status em cada versão"><div role="row"><span />{STATUS.map((s) => <span key={s.v} role="columnheader">{s.rotulo}</span>)}</div>{DESENHOS.map(([k, nome]) => <div key={k} role="row"><b role="rowheader">{nome}</b>{STATUS.map((s) => <span key={s.v} role="cell"><DesenhoStatus value={k === 'atual' ? null : BOLINHAS[k]}><GlifoStatus s={s.v} tam={20} /></DesenhoStatus></span>)}</div>)}</div>;

function Pagina() {
  const [cfg, setCfg] = useState<Config>(() => ({ ...configDe(DEFAULT_PREFERENCES), tema: 'claro' }));
  const mudar = (m: Partial<Config>) => setCfg((c) => ({ ...c, ...m }));
  const [v, setV] = useState<Versoes>(PADRAO);
  const escolha = <K extends keyof Versoes>(k: K, nome: string, ops: [Versoes[K], string][]) => <div className="escolha"><span>{nome}</span><Segmentado rotulo={nome} valor={v[k]} aoMudar={(x) => setV((y) => ({ ...y, [k]: x }))} opcoes={ops.map(([valor, rotulo], n) => ({ valor, rotulo: n ? rotulo : `${rotulo} (recomendo)` }))} /></div>;
  return (
    <GegProvider perfil={PERFIL} tema={cfg.tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · Hábitos (rodada 7), Objetivos (rodada 12), Revisão (rodada 6)</p>
        <h1>Hábitos, Objetivos e Revisão, com os mesmos dados</h1>
        <p>
          Hoje é quarta, 16 de dezembro nesta amostra. Os objetivos são de exemplo: nada aqui é salvo. Troque de tela
          pelo menu do aparelho: o que você marca em Hábitos aparece em Objetivos e na Revisão.
        </p>
      </header>
      <div className="controles">
        {escolha('bolinha', 'Status da tarefa', [['volta', 'Dá a volta'], ['cobrinha', 'Cobrinha dentro'], ['quadrado', 'Quadradinho'], ['pizza', 'Pizza'], ['atual', 'Como está hoje']])}
        <Amostra />
        {escolha('vinculo', 'Objetivo do ano, no mensal', [['barra', 'Fecha a lista, com barra'], ['nome', 'Sob o nome']])}
        {escolha('impacto', 'Impacto, em Revisão › Áreas', [['nota', 'Sua nota do mês'], ['resposta', 'Pergunta ao fechar'], ['registros', 'Só pelos registros']])}
        {escolha('topo', 'Mensal ou Anual, no celular', [['linha', 'Na linha do título'], ['periodo', 'Tocando no mês'], ['dentro', 'Abrindo a página']])}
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
          <p><b>Status da tarefa</b>: aparece em Tarefas, no Início e dentro dos objetivos. Para comparar os cinco estados, use a tabela acima.</p>
          <p><b>Objetivo do ano</b>: em Objetivos, abra um mensal. Em Editar dá para trocar a qual ele se liga.</p>
          <p><b>Impacto</b>: em Revisão, na aba Áreas, abaixo do gráfico. Toque numa área para dar a nota ou responder.</p>
        </div>
        <Versao value={v}><DesenhoStatus value={v.bolinha === 'atual' ? null : BOLINHAS[v.bolinha]}><div className="molduras">
          <figure>
            <figcaption>Celular · 375 × 720</figcaption>
            <Aparelho larg="celular" cfg={cfg} mudar={mudar} />
          </figure>
          <figure>
            <figcaption>Computador</figcaption>
            <Aparelho larg="desktop" cfg={cfg} mudar={mudar} />
          </figure>
        </div></DesenhoStatus></Versao>
      </section>
    </GegProvider>
  );
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <Pagina />
  </StrictMode>,
);
