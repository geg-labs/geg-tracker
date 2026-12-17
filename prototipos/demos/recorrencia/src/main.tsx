import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@geg-labs/react/styles.css';
import '../../src/tela/app.css';
import './extra.css';
import { GegProvider, Segmentado } from '@geg-labs/react';
import { DEFAULT_PREFERENCES } from '@geg/schemas';
import { configDe, principaisDe } from '../../src/dados/preferencias';
import { App } from '../../src/tela/App';
import type { Config } from '../../src/tela/configuracoes';
import { definirAreas, type Area, type Tarefa } from '../../src/tela/dados';
import perfil from '../../src/tela/perfil.json';
import { definirHoje, type ConfigPrincipais } from '../../src/tela/visoes';

const HOJE = '2026-12-16';
definirHoje(HOJE, 0);

const AREAS: Area[] = [
  { id: 'pessoas', nome: 'Pessoas', cor: 'red', icone: 'heart' },
  { id: 'carreira', nome: 'Carreira', cor: 'yellow', icone: 'folder' },
  { id: 'casa', nome: 'Casa', cor: 'orange', icone: 'flask' },
  { id: 'financas', nome: 'Finanças', cor: 'green', icone: 'globe' },
  { id: 'saude', nome: 'Saúde', cor: 'blue', icone: 'leaf' },
  { id: 'estudos', nome: 'Estudos', cor: 'purple', icone: 'book' },
];
definirAreas(AREAS);

let n = 0;
const T = (titulo: string, area: string, prio: Tarefa['prio'], extra: Partial<Tarefa> = {}): Tarefa => ({
  id: `t${++n}`,
  titulo,
  area,
  prio,
  status: 'todo',
  criada: 5,
  ...extra,
});
const feita = (day: string, completedDay = day) => ({ day, status: 'done' as const, completedDay });

const TAREFAS: Tarefa[] = [
  // Séries (o estado guarda a série; a tela mostra uma linha por vez pendente).
  T('Pagar aluguel {Mês}', 'financas', 0, {
    repete: { mode: 'calendar', freq: 'month', interval: 1, monthDay: 5, dateRole: 'deadline', start: '2026-10-05', until: null },
    registros: [feita('2026-10-05', '2026-10-04')],
    tempo: { n: 10, un: 'min' },
  }),
  T('Tomar vitamina D', 'saude', 2, {
    repete: { mode: 'calendar', freq: 'day', interval: 1, dateRole: 'planned', start: '2026-12-10', until: null },
    registros: ['10', '11', '12', '13', '14', '15'].map((d) => feita(`2026-12-${d}`)),
    rapida: true,
  }),
  T('Regar plantas', 'casa', 3, {
    repete: { mode: 'calendar', freq: 'week', interval: 1, weekdays: [1, 4], dateRole: 'planned', start: '2026-11-30', until: null },
    registros: [
      feita('2026-11-30'),
      feita('2026-12-03'),
      feita('2026-12-07', '2026-12-08'),
      feita('2026-12-10'),
      { day: '2026-12-14', status: 'skipped', completedDay: null },
    ],
  }),
  T('Trocar escova de dentes', 'saude', 4, {
    repete: { mode: 'after_done', freq: 'month', interval: 3, dateRole: 'deadline', start: '2026-09-10', until: null },
    registros: [feita('2026-09-10', '2026-09-20')],
  }),
  T('Revisão semanal', 'carreira', 1, {
    repete: { mode: 'calendar', freq: 'week', interval: 1, weekdays: [5], dateRole: 'deadline', start: '2026-12-04', until: null },
    registros: [feita('2026-12-04'), feita('2026-12-11', '2026-12-12')],
  }),
  T('Sessão de fisioterapia', 'saude', 1, {
    repete: { mode: 'calendar', freq: 'week', interval: 1, weekdays: [3], dateRole: 'planned', start: '2026-12-09', until: null, count: 3 },
    registros: [feita('2026-12-09')],
  }),
  // Tarefas comuns.
  T('Escolher fornecedor das flores', 'pessoas', 0, { prazo: 5 }),
  T('Revisar gastos fixos e cortar assinaturas', 'financas', 1, { prazo: -2, plano: { dia: 0 } }),
  T('Conversar com gestor sobre plano de carreira', 'carreira', 2, { prazo: 8 }),
  T('Agendar check-up anual', 'saude', 3, { plano: { semana: 0 } }),
  T('Ler capítulo 4 de Clean Architecture', 'estudos', 3, { tempo: { n: 40, un: 'min' } }),
  T('Atualizar currículo', 'carreira', 1, { status: 'done', fechada: 1 }),
  T('Limpar armazenamento do computador', 'casa', 4),
];

const PERFIL = { ...perfil, cabecalho: { estilo: 'neutro' }, cobrinha: { ...perfil.cobrinha, posicao: 'nenhuma' } };

function Aparelho({ larg, cfg, mudar }: { larg: 'celular' | 'desktop'; cfg: Config; mudar: (m: Partial<Config>) => void }) {
  const [tarefas, setTarefas] = useState(TAREFAS);
  const [principais, setPrincipais] = useState<ConfigPrincipais>(principaisDe(DEFAULT_PREFERENCES));
  return (
    <App
      larg={larg}
      tarefas={tarefas}
      setTarefas={(f) => setTarefas(f)}
      cfg={cfg}
      mudar={mudar}
      principais={principais}
      mudarPrincipais={setPrincipais}
      sair={() => {}}
      areas={null}
    />
  );
}

function Pagina() {
  const [cfg, setCfg] = useState<Config>(() => configDe(DEFAULT_PREFERENCES));
  const mudar = (m: Partial<Config>) => setCfg((c) => ({ ...c, ...m }));
  return (
    <GegProvider perfil={PERFIL} tema={cfg.tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · tela Tarefas · recorrência · rodada 4</p>
        <h1>Tarefas que se repetem</h1>
        <p>
          Cada tarefa que repete mostra a vez atual e, como linhas próprias, as vezes passadas que ficaram pendentes.
          Hoje é qua, 16/12/2026 nesta amostra. Tudo é clicável: abra uma tarefa com <b>↻</b>, mude o status, use o menu
          (botão direito ou segurar) e o editor <b>Repetir</b> no detalhe.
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
      </div>
      <section className="variante">
        <div className="variante-texto">
          <h2>Editor Repetir em lista</h2>
          <p>Ficou a alternativa C. Mudanças desta rodada:</p>
          <ul>
            <li><b>Frequência e dias já abrem abertos</b>; o resto mostra o valor e abre ao tocar. Dá para deixar várias linhas abertas ao mesmo tempo.</li>
            <li><b>Um só jeito de marcar a escolha</b>: fundo laranja suave, como no menu lateral (o padrão do design system). Os cartões com borda laranja saíram.</li>
            <li><b>Ícone próprio para repetir</b> (duas setas em laço), diferente do de Hábitos.</li>
            <li>Toda escolha de data usa o calendário do app, no lugar do seletor do sistema.</li>
          </ul>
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
    </GegProvider>
  );
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <Pagina />
  </StrictMode>,
);
