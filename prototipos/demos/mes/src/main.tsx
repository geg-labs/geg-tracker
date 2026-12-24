import { StrictMode, useContext, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@geg-labs/react/styles.css';
import '../../src/tela/app.css';
import './extra.css';
import { Abas, GegProvider, Segmentado } from '@geg-labs/react';
import { DEFAULT_PREFERENCES } from '@geg/schemas';
import { configDe, principaisDe } from '../../src/dados/preferencias';
import { App } from '../../src/tela/App';
import { MesNovo } from './mes';
import { DEZEMBRO, SOLTOS } from './dados';
import { Habitos, type Dados } from './habitos';
import { IrRevisao, NavMes } from './pecas';
import { Parte, REV, Revisao, type AbaRevisao, type Ligar, type Rev } from './revisao';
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

/** Na versão com relatório dentro da página, quem recebe cada parte. */
const DONA: Partial<Record<AbaRevisao, Destino>> = { habitos: 'habitos', tarefas: 'tarefas', objetivos: 'mes' };

function Aparelho({ larg, cfg, mudar }: { larg: 'celular' | 'desktop'; cfg: Config; mudar: (m: Partial<Config>) => void }) {
  const [principais, setPrincipais] = useState<ConfigPrincipais>(principaisDe(DEFAULT_PREFERENCES));
  // Fica acima das telas: marcar um hábito aqui muda o Mês, e vice-versa.
  const [objs, setObjs] = useState(DEZEMBRO);
  const [soltos, setSoltos] = useState(SOLTOS);
  const [tarefas, setTarefas] = useState(TAREFAS);
  /** A Revisão guarda aba, mês, medida e filtro: os atalhos chegam na parte certa. */
  const [rev, setRev] = useState<Rev>(REV);
  const [rel, setRel] = useState<Partial<Record<Destino, boolean>>>({});
  const { caminho } = useContext(Versao), celular = larg === 'celular';
  const dados: Dados = { objs, setObjs, soltos, setSoltos };
  const mudarRev = (m: Partial<Rev>) => setRev((r) => ({ ...r, ...m }));
  const relatorio = (d: Destino) => (sim: boolean) => setRel((r) => ({ ...r, [d]: sim }));
  const ligar = (ir: (d: Destino) => void): Ligar => ({
    dados, rev, mudar: mudarRev,
    abrir: (aba, ver) => {
      const dona = DONA[aba];
      setRev((r) => ({ ...r, aba, ver: ver ? { ...r.ver, [aba]: ver } : r.ver }));
      if (caminho === 'aba' && dona) { relatorio(dona)(true); ir(dona); } else ir('revisao');
    },
  });
  const listaRel = <Abas rotulo="Partes das tarefas" valor={rel.tarefas ? 'rel' : 'lista'} aoMudar={(v) => relatorio('tarefas')(v === 'rel')} abas={[{ valor: 'lista', rotulo: 'Lista' }, { valor: 'rel', rotulo: 'Relatório' }]} />;
  return (
    <App
      larg={larg}
      tarefas={tarefas}
      setTarefas={setTarefas}
      noTitulo={(ir) => (caminho === 'aba' ? <span className="tt-abas">{listaRel}</span> : <IrRevisao de="das tarefas" so={caminho === 'icone'} ir={() => { mudarRev({ mes: 0 }); ligar(ir).abrir('tarefas'); }} />)}
      cfg={cfg}
      mudar={mudar}
      principais={principais}
      mudarPrincipais={setPrincipais}
      sair={() => {}}
      areas={null}
      comInicio
      telas={{
        ...(caminho === 'aba' && rel.tarefas && { tarefas: (ir) => <div className="tela in mn hb" data-larg={larg}><div className="tela-princ"><header className="in-topo"><div className="mn-titulo"><h2>Tarefas</h2><NavMes mes={rev.mes} celular={celular} mudar={(mes) => mudarRev({ mes })} />{!celular && <span className="tt-abas">{listaRel}</span>}</div>{celular && listaRel}</header><div className="tela-lista in-corpo"><Parte {...ligar(ir)} aba="tarefas" larg={larg} /></div></div></div> }),
        mes: (ir) => <MesNovo larg={larg} medida="icone" objs={objs} setObjs={setObjs} ligar={ligar(ir)} rel={!!rel.mes} relatorio={relatorio('mes')} />,
        habitos: (ir) => <Habitos larg={larg} medida="icone" ligar={ligar(ir)} rel={!!rel.habitos} relatorio={relatorio('habitos')} />,
        revisao: (ir) => <Revisao larg={larg} {...ligar(ir)} />,
      }}
      destinoInicial="habitos"
    />
  );
}

function Pagina() {
  const [cfg, setCfg] = useState<Config>(() => ({ ...configDe(DEFAULT_PREFERENCES), tema: 'claro' }));
  const mudar = (m: Partial<Config>) => setCfg((c) => ({ ...c, ...m }));
  const [v, setV] = useState<Versoes>(PADRAO);
  const escolha = <K extends keyof Versoes>(k: K, nome: string, ops: [Versoes[K], string][]) => <div className="escolha"><span>{nome}</span><Segmentado rotulo={nome} valor={v[k]} aoMudar={(x) => setV((y) => ({ ...y, [k]: x }))} opcoes={ops.map(([valor, rotulo], n) => ({ valor, rotulo: n ? rotulo : `${rotulo} (recomendo)` }))} /></div>;
  return (
    <GegProvider perfil={PERFIL} tema={cfg.tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · Hábitos (rodada 4), Mês (rodada 9), Revisão (rodada 3)</p>
        <h1>Hábitos, Mês e Revisão, com os mesmos dados</h1>
        <p>
          Hoje é quarta, 16 de dezembro nesta amostra. Os objetivos são de exemplo: nada aqui é salvo. Troque de tela
          pelo menu do aparelho: o que você marca em Hábitos aparece no Mês e na Revisão.
        </p>
      </header>
      <div className="controles">
        {escolha('andamento', 'Andamento em Hábitos', [['risco', 'Fio sob os dias'], ['curta', 'Barrinha curta'], ['ponto', 'Só um ponto']])}
        {escolha('meses', 'Trocar de mês', [['menu', 'O nome abre os meses'], ['faixa', 'Faixa de meses'], ['hoje', 'Botão com o dia de hoje']])}
        {escolha('caminho', 'Da página para a Revisão', [['fim', 'No fim das abas'], ['aba', 'Aba Relatório na página'], ['icone', 'Ícone ao lado do título']])}
        {escolha('objetivos', 'Resumo dos objetivos', [['trajetorias', 'Trajetórias'], ['placar', 'Placar dos meses'], ['anel', 'Anel']])}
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
          <p><b>Hábitos</b>: compare as três versões do andamento, volte um mês para ver as três de trocar de mês, e veja onde fica o caminho para a Revisão.</p>
          <p><b>Revisão</b>: em Tarefas, Hábitos e Áreas, escolha a medida e toque nas linhas da lista para comparar. Os insights levam ao gráfico que os mostra. O resumo dos objetivos está em Geral e em Objetivos.</p>
          <p><b>Mês</b>: no Progresso, abra um objetivo para registrar. Na Análise, toque nos dias e veja o gráfico mudar.</p>
        </div>
        <Versao value={v}><div className="molduras">
          <figure>
            <figcaption>Celular · 375 × 720</figcaption>
            <Aparelho larg="celular" cfg={cfg} mudar={mudar} />
          </figure>
          <figure>
            <figcaption>Computador</figcaption>
            <Aparelho larg="desktop" cfg={cfg} mudar={mudar} />
          </figure>
        </div></Versao>
      </section>
    </GegProvider>
  );
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <Pagina />
  </StrictMode>,
);
