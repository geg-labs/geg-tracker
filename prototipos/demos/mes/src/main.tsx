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

function Pagina() {
  const [cfg, setCfg] = useState<Config>(() => ({ ...configDe(DEFAULT_PREFERENCES), tema: 'claro' }));
  const mudar = (m: Partial<Config>) => setCfg((c) => ({ ...c, ...m }));
  const [v, setV] = useState<Versoes>(PADRAO);
  const escolha = <K extends keyof Versoes>(k: K, nome: string, ops: [Versoes[K], string][]) => <div className="escolha"><span>{nome}</span><Segmentado rotulo={nome} valor={v[k]} aoMudar={(x) => setV((y) => ({ ...y, [k]: x }))} opcoes={ops.map(([valor, rotulo], n) => ({ valor, rotulo: n ? rotulo : `${rotulo} (recomendo)` }))} /></div>;
  return (
    <GegProvider perfil={PERFIL} tema={cfg.tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · Hábitos (rodada 7), Objetivos (rodada 13), Revisão (rodada 7)</p>
        <h1>Hábitos, Objetivos e Revisão, com os mesmos dados</h1>
        <p>
          Hoje é quarta, 16 de dezembro nesta amostra. Os objetivos são de exemplo: nada aqui é salvo. Troque de tela
          pelo menu do aparelho: o que você marca em Hábitos aparece em Objetivos e na Revisão.
        </p>
      </header>
      <div className="controles">
        {escolha('topo', 'Trocar entre mês e ano', [['nomes', 'Nos próprios nomes'], ['icone', 'Um ícone'], ['letras', 'M e A']])}
        {escolha('vinculo', 'Objetivo do ano, no mensal', [['icone', 'Alvo ao lado do nome'], ['trilho', 'Fio embaixo da barra'], ['motivo', 'Na linha do motivo']])}
        {escolha('cor', 'Cor do status', [['padrao', 'Como está hoje'], ['area', 'Cor da área']])}
        {escolha('impacto', 'Impacto, em Revisão › Áreas', [['nota', 'Sua nota do mês'], ['resposta', 'Pergunta ao fechar'], ['registros', 'Só pelos registros']])}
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
          <p><b>Mês e ano</b>: em Objetivos e na Revisão, à direita do título. Na primeira versão, toque no ano para ver o ano e no mês para voltar.</p>
          <p><b>Objetivo do ano</b>: em Objetivos, no nome de cada mensal, na barra ou ao abrir, conforme a versão.</p>
          <p><b>Cor do status</b>: em Tarefas, no Início e dentro dos objetivos.</p>
          <p><b>Impacto</b>: em Revisão, na aba Áreas, abaixo do gráfico. Toque numa área para dar a nota ou responder.</p>
        </div>
        <Versao value={v}><div className="molduras" data-status={v.cor}>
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
