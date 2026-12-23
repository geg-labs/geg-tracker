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
import type { FormaAnalise } from './analise';
import type { FormaMedida } from './medida';
import type { FormaObj } from './objetivo';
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

function Aparelho({ larg, cfg, mudar, novo, medida, analise }: { larg: 'celular' | 'desktop'; cfg: Config; mudar: (m: Partial<Config>) => void; novo: FormaObj; medida: FormaMedida; analise: FormaAnalise }) {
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
        <MesNovo larg={larg} novo={novo} medida={medida} analise={analise} />
      }
      destinoInicial="mes"
    />
  );
}

function Pagina() {
  const [cfg, setCfg] = useState<Config>(() => ({ ...configDe(DEFAULT_PREFERENCES), tema: 'claro' }));
  const mudar = (m: Partial<Config>) => setCfg((c) => ({ ...c, ...m }));
  const [novo, setNovo] = useState<FormaObj>('janela');
  const [medida, setMedida] = useState<FormaMedida>('digitado');
  const [analise, setAnalise] = useState<FormaAnalise>('cenarios');
  return (
    <GegProvider perfil={PERFIL} tema={cfg.tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · tela Mês · rodada 4</p>
        <h1>Mês: criar objetivos, tarefas com progresso e cenários</h1>
        <p>
          Hoje é quarta, 16 de dezembro nesta amostra. Os objetivos são de exemplo: nada aqui é salvo. Toque nas abas,
          marque dias, crie um objetivo e edite as metas.
        </p>
      </header>
      <div className="controles">
        <Segmentado
          rotulo="Criar objetivo"
          valor={novo}
          aoMudar={(x) => setNovo(x as FormaObj)}
          opcoes={[
            { valor: 'linha', rotulo: '1 Na linha' },
            { valor: 'janela', rotulo: '2 Janela (recomendo)' },
            { valor: 'passos', rotulo: '3 Passos' },
            { valor: 'pagina', rotulo: '4 Página' },
            { valor: 'modelos', rotulo: '5 Modelos' },
            { valor: 'texto', rotulo: '6 Escrever' },
          ]}
        />
        <Segmentado
          rotulo="Tarefa com progresso"
          valor={medida}
          aoMudar={(x) => setMedida(x as FormaMedida)}
          opcoes={[
            { valor: 'botao', rotulo: 'A Botão' },
            { valor: 'frase', rotulo: 'B Frase' },
            { valor: 'previa', rotulo: 'C Prévia' },
            { valor: 'digitado', rotulo: 'D Digitado (recomendo)' },
          ]}
        />
        <Segmentado
          rotulo="Análise"
          valor={analise}
          aoMudar={(x) => setAnalise(x as FormaAnalise)}
          opcoes={[
            { valor: 'previsao', rotulo: 'Só previsão' },
            { valor: 'cenarios', rotulo: 'Com cenários' },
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
            <li><b>Criar objetivo, 1 a 6</b> · toque em Novo objetivo, no fim da lista de Progresso ou de Mês seguinte.</li>
            <li><b>Tarefa com progresso, A a D</b> · abra um objetivo e toque em Tarefa. Em D, escreva "Ler 300 páginas"; nas outras, toque em Progresso.</li>
            <li><b>Análise</b> · em Com cenários, escolha por objetivo se ele deve cumprir, seguir ou parar e compare as curvas.</li>
          </ul>
        </div>
        <div className="molduras">
          <figure>
            <figcaption>Celular · 375 × 720</figcaption>
            <Aparelho larg="celular" cfg={cfg} mudar={mudar} novo={novo} medida={medida} analise={analise} />
          </figure>
          <figure>
            <figcaption>Computador</figcaption>
            <Aparelho larg="desktop" cfg={cfg} mudar={mudar} novo={novo} medida={medida} analise={analise} />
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
