import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@geg-labs/react/styles.css';
import '../../src/tela/app.css';
import './extra.css';
import { GegProvider, Segmentado } from '@geg-labs/react';
import { DEFAULT_PREFERENCES } from '@geg/schemas';
import { configDe, principaisDe } from '../../src/dados/preferencias';
import { App } from '../../src/tela/App';
import { MesNovo } from '../../src/tela/mes/mes';
import { Habitos, type Dados } from '../../src/tela/mes/habitos';
import { definirFonte } from '../../src/tela/mes/historico';
import type { Item, Obj } from '../../src/tela/mes/dados';
import { IrRevisao } from '../../src/tela/mes/pecas';
import { JeitoDoNumero, type JeitoNumero } from '../../src/tela/mes/numero';
import { REV, Revisao, type Ligar, type Rev } from '../../src/tela/mes/revisao';
import type { Anos } from '../../src/tela/mes/anual';
import type { Plano } from '../../src/tela/mes/agenda';
import { AMOSTRA, ANOS, DEZEMBRO, JANEIRO, NOTAS, PLANO, SOLTOS } from './amostra';
import type { Config } from '../../src/tela/configuracoes';
import { definirAreas, type Area, type Tarefa } from '../../src/tela/dados';
import perfil from '../../src/tela/perfil.json';
import type { Destino } from '../../src/tela/app-shell';
import { definirHoje, type ConfigPrincipais } from '../../src/tela/visoes';

definirHoje('2026-12-16', 0);
definirFonte(AMOSTRA);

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
  const [objs, setObjs] = useState<Obj[]>(DEZEMBRO);
  const [jan, setJan] = useState<Obj[]>(JANEIRO);
  const [plano, setPlano] = useState<Plano | null>(PLANO), [planoJan, setPlanoJan] = useState<Plano | null>(null);
  const [notas, setNotas] = useState(NOTAS), [fora, setFora] = useState<string[]>([]), [decidido, setDecidido] = useState(false);
  const [arquivados, setArquivados] = useState<Item[]>([]);
  const [soltos, setSoltos] = useState(SOLTOS);
  const [tarefas, setTarefas] = useState(TAREFAS);
  /** A Revisão guarda aba, mês, medida e filtro: os atalhos chegam na parte certa. */
  const [rev, setRev] = useState<Rev>(REV);
  const [anos, setAnos] = useState<Anos>(ANOS);
  const dados: Dados = {
    objs, setObjs, soltos, setSoltos, jan, setJan, anos, setAnos, plano, setPlano, planoJan, setPlanoJan, notas, setNotas, fora, setFora, decidido, setDecidido, arquivados,
    tirar: (i, como) => { if (como === 'arquivar') setArquivados((xs) => [...xs, i]); },
    voltar: (i) => { setArquivados((xs) => xs.filter((x) => x.id !== i.id)); setSoltos((xs) => [...xs.filter((x) => x.id !== i.id), i]); },
  };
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
        mes: (ir) => <MesNovo larg={larg} medida="icone" ligar={ligar(ir)} />,
        habitos: (ir) => <Habitos larg={larg} medida="icone" ligar={ligar(ir)} />,
        revisao: (ir) => <Revisao larg={larg} {...ligar(ir)} />,
      }}
      destinoInicial="mes"
    />
  );
}

function Pagina() {
  const [cfg, setCfg] = useState<Config>(() => ({ ...configDe(DEFAULT_PREFERENCES), tema: 'claro' }));
  const [numero, setNumero] = useState<JeitoNumero>('antes');
  const mudar = (m: Partial<Config>) => setCfg((c) => ({ ...c, ...m }));
  return (
    <GegProvider perfil={PERFIL} tema={cfg.tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · Hábitos (rodada 8), Objetivos (rodada 16), Revisão (rodada 12)</p>
        <h1>Hábitos, Objetivos e Revisão, com os mesmos dados</h1>
        <p>
          Hoje é quarta, 16 de dezembro nesta amostra. Os objetivos são de exemplo: nada aqui é salvo. Troque de tela
          pelo menu do aparelho: o que você marca em Hábitos aparece em Objetivos e na Revisão.
        </p>
      </header>
      <div className="controles">
        <Segmentado
          rotulo="Tema"
          valor={cfg.tema}
          aoMudar={(x) => mudar({ tema: x as Config['tema'] })}
          opcoes={[
            { valor: 'claro', rotulo: 'Claro' },
            { valor: 'escuro', rotulo: 'Escuro' },
          ]}
        />
        <Segmentado
          rotulo="Explicação dos números da Revisão"
          valor={numero}
          aoMudar={(x) => setNumero(x as JeitoNumero)}
          opcoes={[
            { valor: 'antes', rotulo: 'A · Frase antes' },
            { valor: 'curto', rotulo: 'B · Rótulo curto' },
            { valor: 'site', rotulo: 'Como está' },
          ]}
        />
      </div>
      <JeitoDoNumero.Provider value={numero}>
      <section className="variante">
        <div className="variante-texto">
          <h2>Onde olhar</h2>
          <p><b>Controles do gráfico</b>: em Revisão, toque em um número para trocar o gráfico. A lista de áreas muda só o gráfico.</p>
          <p><b>Áreas</b>: em Revisão, a lista mostra os números de cada área; toque em uma para ver o que há dentro.</p>
          <p><b>Mês e ano</b>: à direita do título; toque no nome para escolher Mensal ou Anual e ir direto a um período.</p>
          <p><b>Como foi o mês</b>: em Objetivos, aba Mês seguinte, botão Decidir janeiro. A resposta aparece em Revisão › Áreas, ao abrir uma área.</p>
        </div>
        <div className="molduras">
          <figure>
            <figcaption>Celular · 375 × 720</figcaption>
            <Aparelho larg="celular" cfg={cfg} mudar={mudar} />
          </figure>
          <figure>
            <figcaption>Computador</figcaption>
            <Aparelho larg="desktop" cfg={cfg} mudar={mudar} />
          </figure>
        </div>
      </section>
      </JeitoDoNumero.Provider>
    </GegProvider>
  );
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <Pagina />
  </StrictMode>,
);
