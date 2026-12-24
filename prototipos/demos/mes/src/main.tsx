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
import { Habitos, type Dados, type FormaHabitos } from './habitos';
import { Revisao, type FormaRevisao } from './revisao';
import type { FormaAgenda } from './agenda';
import type { Config } from '../../src/tela/configuracoes';
import { definirAreas, type Area } from '../../src/tela/dados';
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

const PERFIL = { ...perfil, cabecalho: { estilo: 'neutro' }, cobrinha: { ...perfil.cobrinha, posicao: 'nenhuma' } };

function Aparelho({ larg, cfg, mudar, agenda, registro, habitos, revisao }: { larg: 'celular' | 'desktop'; cfg: Config; mudar: (m: Partial<Config>) => void; agenda: FormaAgenda; registro: 'progresso' | 'aba'; habitos: FormaHabitos; revisao: FormaRevisao }) {
  const [principais, setPrincipais] = useState<ConfigPrincipais>(principaisDe(DEFAULT_PREFERENCES));
  // Fica acima das telas: marcar um hábito aqui muda o Mês, e vice-versa.
  const [objs, setObjs] = useState(DEZEMBRO);
  const [soltos, setSoltos] = useState(SOLTOS);
  /** Hábito aberto na Revisão: “Ver evolução” chega com ele aberto. */
  const [foco, setFoco] = useState<string | null>(null);
  const dados: Dados = { objs, setObjs, soltos, setSoltos };
  return (
    <App
      larg={larg}
      tarefas={[]}
      setTarefas={() => {}}
      cfg={cfg}
      mudar={mudar}
      principais={principais}
      mudarPrincipais={setPrincipais}
      sair={() => {}}
      areas={null}
      comInicio
      mes={
        <MesNovo larg={larg} medida="icone" agenda={agenda} registro={registro} objs={objs} setObjs={setObjs} />
      }
      telas={{ habitos: (ir) => <Habitos larg={larg} forma={habitos} medida="icone" dados={dados} evoluir={(id) => { setFoco(id); ir('revisao'); }} />, revisao: () => <Revisao larg={larg} forma={revisao} dados={dados} foco={foco} focar={setFoco} /> }}
      destinoInicial="habitos"
    />
  );
}

function Pagina() {
  const [cfg, setCfg] = useState<Config>(() => ({ ...configDe(DEFAULT_PREFERENCES), tema: 'claro' }));
  const mudar = (m: Partial<Config>) => setCfg((c) => ({ ...c, ...m }));
  const [agenda, setAgenda] = useState<FormaAgenda>('semana');
  const [registro, setRegistro] = useState<'progresso' | 'aba'>('progresso');
  const [habitos, setHabitos] = useState<FormaHabitos>('linha');
  const [revisao, setRevisao] = useState<FormaRevisao>('painel');
  return (
    <GegProvider perfil={PERFIL} tema={cfg.tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · Hábitos e Revisão (rodada 1), Mês (rodada 7)</p>
        <h1>Hábitos, Mês e Revisão, com os mesmos dados</h1>
        <p>
          Hoje é quarta, 16 de dezembro nesta amostra. Os objetivos são de exemplo: nada aqui é salvo. Troque de tela
          pelo menu do aparelho: o que você marca em Hábitos aparece no Mês e na Revisão.
        </p>
      </header>
      <div className="controles">
        <Segmentado
          rotulo="Mês: como agendar"
          valor={agenda}
          aoMudar={(x) => setAgenda(x as FormaAgenda)}
          opcoes={[
            { valor: 'semana', rotulo: 'Agendar por semana (recomendo)' },
            { valor: 'dias', rotulo: 'Agendar em grade' },
            { valor: 'calendario', rotulo: 'Agendar no calendário' },
          ]}
        />
        <Segmentado
          rotulo="Mês: onde registrar"
          valor={registro}
          aoMudar={(x) => setRegistro(x as 'progresso' | 'aba')}
          opcoes={[
            { valor: 'progresso', rotulo: 'Registrar no Progresso (recomendo)' },
            { valor: 'aba', rotulo: 'Registrar em aba própria' },
          ]}
        />
        <Segmentado
          rotulo="Hábitos: os dias do mês"
          valor={habitos}
          aoMudar={(x) => setHabitos(x as FormaHabitos)}
          opcoes={[
            { valor: 'linha', rotulo: 'Hábitos em linha (recomendo)' },
            { valor: 'calendario', rotulo: 'Hábitos em calendário' },
          ]}
        />
        <Segmentado
          rotulo="Revisão: organização"
          valor={revisao}
          aoMudar={(x) => setRevisao(x as FormaRevisao)}
          opcoes={[
            { valor: 'painel', rotulo: 'Revisão em painel (recomendo)' },
            { valor: 'relatorio', rotulo: 'Revisão em relatório' },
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
          <p><b>Hábitos</b>: em linha, com tudo à vista, ou um calendário por hábito. Toque no anel para marcar hoje, num dia para corrigir e no nome para abrir.</p>
          <p><b>Revisão</b>: em painel, os quatro assuntos juntos, ou em relatório, um embaixo do outro com a lista dos objetivos. Toque numa coluna para ir ao mês e num hábito para ver a evolução.</p>
          <p><b>Mês</b>: na Análise, agende e veja o gráfico mudar: pelos dias da semana, numa grade ou num calendário. No Progresso, abra um objetivo para registrar ali, ou volte para a aba própria.</p>
        </div>
        <div className="molduras">
          <figure>
            <figcaption>Celular · 375 × 720</figcaption>
            <Aparelho larg="celular" cfg={cfg} mudar={mudar} agenda={agenda} registro={registro} habitos={habitos} revisao={revisao} />
          </figure>
          <figure>
            <figcaption>Computador</figcaption>
            <Aparelho larg="desktop" cfg={cfg} mudar={mudar} agenda={agenda} registro={registro} habitos={habitos} revisao={revisao} />
          </figure>
        </div>
      </section>
    </GegProvider>
  );
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <Pagina />
  </StrictMode>,
);
