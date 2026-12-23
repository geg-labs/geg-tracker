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
import type { Barra, Forma } from './pecas';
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

function Aparelho({ larg, cfg, mudar, barra, forma }: { larg: 'celular' | 'desktop'; cfg: Config; mudar: (m: Partial<Config>) => void; barra: Barra; forma: Forma }) {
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
        <MesNovo larg={larg} barra={barra} forma={forma} />
      }
      destinoInicial="mes"
    />
  );
}

function Pagina() {
  const [cfg, setCfg] = useState<Config>(() => ({ ...configDe(DEFAULT_PREFERENCES), tema: 'claro' }));
  const mudar = (m: Partial<Config>) => setCfg((c) => ({ ...c, ...m }));
  const [barra, setBarra] = useState<Barra>('linha');
  const [forma, setForma] = useState<Forma>('linha');
  return (
    <GegProvider perfil={PERFIL} tema={cfg.tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · tela Mês · rodada 3</p>
        <h1>Mês: progresso, registro, análise e mês seguinte</h1>
        <p>
          Hoje é quarta, 16 de dezembro nesta amostra. Os objetivos são de exemplo: nada aqui é salvo. Toque nas abas,
          marque dias, crie um objetivo e edite as metas.
        </p>
      </header>
      <div className="controles">
        <Segmentado
          rotulo="Topo de Progresso"
          valor={forma}
          aoMudar={(x) => setForma(x as Forma)}
          opcoes={[
            { valor: 'linha', rotulo: 'Uma linha (recomendo)' },
            { valor: 'anel', rotulo: 'Anel' },
            { valor: 'curva', rotulo: 'Curva' },
            { valor: 'texto', rotulo: 'Só texto' },
          ]}
        />
        <Segmentado
          rotulo="Marca na barra"
          valor={barra}
          aoMudar={(x) => setBarra(x as Barra)}
          opcoes={[
            { valor: 'linha', rotulo: 'Linha reta' },
            { valor: 'listrado', rotulo: 'Listrado' },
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
            <li><b>Topo de Progresso</b> · quatro jeitos menores de mostrar o mês e os objetivos juntos. No Anel e em Uma linha, o risco é o dia de hoje.</li>
            <li><b>Marca na barra</b> · a linha reta mostra onde você devia estar hoje; o listrado pinta o pedaço que falta para chegar lá.</li>
          </ul>
        </div>
        <div className="molduras">
          <figure>
            <figcaption>Celular · 375 × 720</figcaption>
            <Aparelho larg="celular" cfg={cfg} mudar={mudar} barra={barra} forma={forma} />
          </figure>
          <figure>
            <figcaption>Computador</figcaption>
            <Aparelho larg="desktop" cfg={cfg} mudar={mudar} barra={barra} forma={forma} />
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
