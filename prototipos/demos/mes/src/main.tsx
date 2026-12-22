import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@geg-labs/react/styles.css';
import '../../src/tela/app.css';
import './extra.css';
import { GegProvider, Segmentado } from '@geg-labs/react';
import { DEFAULT_PREFERENCES } from '@geg/schemas';
import { configDe, principaisDe } from '../../src/dados/preferencias';
import { App } from '../../src/tela/App';
import { MesNovo, type Barra, type HabNoMes } from './mes-novo';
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

function Aparelho({ larg, cfg, mudar, barra, hab }: { larg: 'celular' | 'desktop'; cfg: Config; mudar: (m: Partial<Config>) => void; barra: Barra; hab: HabNoMes }) {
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
        <MesNovo larg={larg} barra={barra} hab={hab} />
      }
      destinoInicial="mes"
    />
  );
}

function Pagina() {
  const [cfg, setCfg] = useState<Config>(() => ({ ...configDe(DEFAULT_PREFERENCES), tema: 'claro' }));
  const mudar = (m: Partial<Config>) => setCfg((c) => ({ ...c, ...m }));
  const [barra, setBarra] = useState<Barra>('listrado');
  const [hab, setHab] = useState<HabNoMes>('dias');
  return (
    <GegProvider perfil={PERFIL} tema={cfg.tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · tela Mês · rodada 2</p>
        <h1>Mês: acompanhar de um lado, registrar do outro</h1>
        <p>
          Hoje é quarta, 16 de dezembro nesta amostra. Os objetivos são de exemplo: nada aqui é salvo. Toque nas abas,
          marque dias, some aulas e veja os números mudarem.
        </p>
      </header>
      <div className="controles">
        <Segmentado
          rotulo="Barra de progresso"
          valor={barra}
          aoMudar={(x) => setBarra(x as Barra)}
          opcoes={[
            { valor: 'listrado', rotulo: 'Listrado (recomendo)' },
            { valor: 'cobrinha', rotulo: 'Cobrinha' },
            { valor: 'situacao', rotulo: 'Cor da situação' },
          ]}
        />
        <Segmentado
          rotulo="Hábitos em Registrar"
          valor={hab}
          aoMudar={(x) => setHab(x as HabNoMes)}
          opcoes={[
            { valor: 'dias', rotulo: 'Dias do mês (recomendo)' },
            { valor: 'hoje', rotulo: 'Só hoje' },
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
            <li><b>Barra</b> · a marca preta saiu. Listrado mostra o pedaço que já devia estar feito; Cobrinha marca onde você devia estar; Cor da situação troca a cor da área por verde ou amarelo.</li>
            <li><b>Hábitos em Registrar</b> · com os dias do mês dá para corrigir um dia esquecido. No celular, toque no nome do hábito para abrir o calendário.</li>
          </ul>
        </div>
        <div className="molduras">
          <figure>
            <figcaption>Celular · 375 × 720</figcaption>
            <Aparelho larg="celular" cfg={cfg} mudar={mudar} barra={barra} hab={hab} />
          </figure>
          <figure>
            <figcaption>Computador</figcaption>
            <Aparelho larg="desktop" cfg={cfg} mudar={mudar} barra={barra} hab={hab} />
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
