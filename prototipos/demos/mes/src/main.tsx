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
import type { FormaMedida } from './medida';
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

function Aparelho({ larg, cfg, mudar, medida, habitos }: { larg: 'celular' | 'desktop'; cfg: Config; mudar: (m: Partial<Config>) => void; medida: FormaMedida; habitos: FormaHabitos }) {
  const [principais, setPrincipais] = useState<ConfigPrincipais>(principaisDe(DEFAULT_PREFERENCES));
  // Fica acima das telas: marcar um hábito aqui muda o Mês, e vice-versa.
  const [objs, setObjs] = useState(DEZEMBRO);
  const [soltos, setSoltos] = useState(SOLTOS);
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
        <MesNovo larg={larg} medida={medida} objs={objs} setObjs={setObjs} />
      }
      telas={{ habitos: (ir) => <Habitos larg={larg} forma={habitos} medida={medida} dados={dados} evoluir={() => ir('revisao')} /> }}
      destinoInicial="habitos"
    />
  );
}

function Pagina() {
  const [cfg, setCfg] = useState<Config>(() => ({ ...configDe(DEFAULT_PREFERENCES), tema: 'claro' }));
  const mudar = (m: Partial<Config>) => setCfg((c) => ({ ...c, ...m }));
  const [medida, setMedida] = useState<FormaMedida>('icone');
  const [habitos, setHabitos] = useState<FormaHabitos>('linha');
  return (
    <GegProvider perfil={PERFIL} tema={cfg.tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · Hábitos (rodada 1) e Mês (rodada 6)</p>
        <h1>Hábitos e Mês, com os mesmos dados</h1>
        <p>
          Hoje é quarta, 16 de dezembro nesta amostra. Os objetivos são de exemplo: nada aqui é salvo. Troque de tela
          pelo menu do aparelho: o que você marca em Hábitos aparece no Mês.
        </p>
      </header>
      <div className="controles">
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
          rotulo="Aparência de Concluir ou Com progresso"
          valor={medida}
          aoMudar={(x) => setMedida(x as FormaMedida)}
          opcoes={[
            { valor: 'icone', rotulo: 'Com ícone (recomendo)' },
            { valor: 'fundo', rotulo: 'Fundo suave' },
            { valor: 'menu', rotulo: 'Menu' },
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
          <p><b>Mês</b>: a aparência de Concluir e Com progresso ao criar uma tarefa. Para ver, toque em Editar, abra um objetivo e toque em Tarefa.</p>
        </div>
        <div className="molduras">
          <figure>
            <figcaption>Celular · 375 × 720</figcaption>
            <Aparelho larg="celular" cfg={cfg} mudar={mudar} medida={medida} habitos={habitos} />
          </figure>
          <figure>
            <figcaption>Computador</figcaption>
            <Aparelho larg="desktop" cfg={cfg} mudar={mudar} medida={medida} habitos={habitos} />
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
