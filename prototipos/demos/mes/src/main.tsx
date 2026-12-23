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
import type { FormaAgenda } from './agenda';
import type { FormaMedida } from './medida';
import type { FormaSeguinte } from './seguinte';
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

function Aparelho({ larg, cfg, mudar, medida, agenda, seguinte }: { larg: 'celular' | 'desktop'; cfg: Config; mudar: (m: Partial<Config>) => void; medida: FormaMedida; agenda: FormaAgenda; seguinte: FormaSeguinte }) {
  const [principais, setPrincipais] = useState<ConfigPrincipais>(principaisDe(DEFAULT_PREFERENCES));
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
        <MesNovo larg={larg} medida={medida} agenda={agenda} seguinte={seguinte} />
      }
      destinoInicial="mes"
    />
  );
}

function Pagina() {
  const [cfg, setCfg] = useState<Config>(() => ({ ...configDe(DEFAULT_PREFERENCES), tema: 'claro' }));
  const mudar = (m: Partial<Config>) => setCfg((c) => ({ ...c, ...m }));
  const [medida, setMedida] = useState<FormaMedida>('escolha');
  const [agenda, setAgenda] = useState<FormaAgenda>('item');
  const [seguinte, setSeguinte] = useState<FormaSeguinte>('etapas');
  return (
    <GegProvider perfil={PERFIL} tema={cfg.tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · tela Mês · rodada 5</p>
        <h1>Mês: progresso na tarefa, agendar o cenário e planejar janeiro</h1>
        <p>
          Hoje é quarta, 16 de dezembro nesta amostra. Os objetivos são de exemplo: nada aqui é salvo. Toque nas abas,
          marque dias, crie um objetivo e edite as metas.
        </p>
      </header>
      <div className="controles">
        <Segmentado
          rotulo="Tarefa com progresso"
          valor={medida}
          aoMudar={(x) => setMedida(x as FormaMedida)}
          opcoes={[
            { valor: 'escolha', rotulo: 'A Abaixo do nome (recomendo)' },
            { valor: 'comeco', rotulo: 'B Começo próprio' },
            { valor: 'escrito', rotulo: 'C Só escrever' },
          ]}
        />
        <Segmentado
          rotulo="Agendar"
          valor={agenda}
          aoMudar={(x) => setAgenda(x as FormaAgenda)}
          opcoes={[
            { valor: 'item', rotulo: 'Por item (recomendo)' },
            { valor: 'dia', rotulo: 'Por dia' },
          ]}
        />
        <Segmentado
          rotulo="Mês seguinte"
          valor={seguinte}
          aoMudar={(x) => setSeguinte(x as FormaSeguinte)}
          opcoes={[
            { valor: 'etapas', rotulo: 'Em etapas (recomendo)' },
            { valor: 'pagina', rotulo: 'Numa página' },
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
          <ul>
            <li><b>Tarefa com progresso, A a C</b> · em Progresso, toque em Editar, abra um objetivo e toque em Tarefa.</li>
            <li><b>Agendar, por item ou por dia</b> · em Análise, escolha o cenário e desça até Agendar o que falta. Vale também para janeiro.</li>
            <li><b>Mês seguinte, em etapas ou numa página</b> · o que levar de dezembro, as metas e a semana de janeiro.</li>
          </ul>
        </div>
        <div className="molduras">
          <figure>
            <figcaption>Celular · 375 × 720</figcaption>
            <Aparelho larg="celular" cfg={cfg} mudar={mudar} medida={medida} agenda={agenda} seguinte={seguinte} />
          </figure>
          <figure>
            <figcaption>Computador</figcaption>
            <Aparelho larg="desktop" cfg={cfg} mudar={mudar} medida={medida} agenda={agenda} seguinte={seguinte} />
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
