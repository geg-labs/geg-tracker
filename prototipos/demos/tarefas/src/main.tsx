import { StrictMode, useCallback, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@geg-labs/react/styles.css';
import '../../src/app.css';
import '../../src/tela/app.css';
import './extra.css';
import { GegProvider, Segmentado } from '@geg-labs/react';
import { DEFAULT_PREFERENCES, type CategoryDto } from '@geg/schemas';
import { GrupoAreas, type ServicoAreas } from '../../src/Areas';
import { areaDe } from '../../src/dados/adaptar';
import { definirCartoes, type Cartoes } from '../../src/tela/detalhe';
import { configDe, principaisDe } from '../../src/dados/preferencias';
import { App } from '../../src/tela/App';
import { perfilCom } from '../../src/marca/cores';
import type { Config } from '../../src/tela/configuracoes';
import { definirAreas, type Tarefa } from '../../src/tela/dados';
import { definirHoje, type ConfigPrincipais } from '../../src/tela/visoes';

const HOJE = '2026-12-16';
definirHoje(HOJE, 0);

const area = (id: string, name: string, color: string, icon: string, sortOrder: number): CategoryDto => ({
  id, name, color, icon, sortOrder, parentId: null, archivedAt: null,
});
const AREAS: CategoryDto[] = [
  area('pessoas', 'Pessoas', 'red', 'heart', 0),
  area('carreira', 'Carreira', 'yellow', 'trabalho', 1),
  area('casa', 'Casa', 'orange', 'home', 2),
  area('financas', 'Finanças', 'green', 'carteira', 3),
  area('saude', 'Saúde', 'blue', 'saude', 4),
  area('estudos', 'Estudos', 'purple', 'estudo', 5),
];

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
const sub = (titulo: string, area: string, status: Tarefa['status'] = 'todo', extra: Partial<Tarefa> = {}) =>
  T(titulo, area, null, { status, ...(status === 'done' ? { fechada: 1 } : {}), ...extra });
const feita = (day: string, completedDay = day) => ({ day, status: 'done' as const, completedDay });

const TAREFAS: Tarefa[] = [
  T('Planejar a viagem de férias', 'pessoas', 1, {
    prazo: 9,
    plano: { dia: 0 },
    tempo: { n: 3, un: 'h' },
    filhos: [
      sub('Escolher o destino', 'pessoas', 'done'),
      sub('Comprar passagens', 'pessoas', 'todo'),
      sub('Reservar hospedagem', 'pessoas', 'todo', {
        filhos: [
          sub('Comparar hotéis', 'pessoas', 'done'),
          sub('Falar com o grupo', 'pessoas', 'todo', {
            filhos: [
              sub('Fechar as datas', 'pessoas', 'doing', {
                filhos: [sub('Pedir folga', 'pessoas', 'todo'), sub('Confirmar o voo de volta', 'pessoas', 'todo')],
              }),
            ],
          }),
        ],
      }),
    ],
  }),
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
  // Tarefas comuns: hoje é quarta, 16/12 (semana de 13 a 19).
  T('Escolher fornecedor das flores', 'pessoas', 0, { prazo: 0, plano: { dia: 0 } }),
  T('Mandar proposta para o cliente', 'carreira', 1, { prazo: 0 }),
  T('Revisar gastos fixos e cortar assinaturas', 'financas', 1, { prazo: -2, plano: { dia: 0 } }),
  T('Enviar nota fiscal de novembro', 'financas', 2, { prazo: -1 }),
  T('Revisar PR do módulo de pagamentos', 'carreira', 2, { plano: { dia: 0 }, tempo: { n: 40, un: 'min' } }),
  T('Reservar restaurante do aniversário', 'pessoas', 3, { plano: { dia: 0 }, status: 'done', fechada: 0 }),
  T('Ligar para a vó', 'pessoas', null, { plano: { dia: 0 } }),
  T('Conversar com gestor sobre plano de carreira', 'carreira', 2, { prazo: 2 }),
  T('Renovar seguro do carro', 'financas', 1, { prazo: 3, plano: { dia: 1 } }),
  T('Entregar relatório trimestral', 'carreira', 0, { prazo: 6 }),
  T('Comprar presente do amigo secreto', 'pessoas', 2, { prazo: 5, plano: { semana: 0 } }),
  T('Organizar fotos da viagem', 'casa', 4, { plano: { dia: -1 } }),
  T('Responder e-mail do condomínio', 'casa', 3, { plano: { dia: -2 } }),
  T('Agendar check-up anual', 'saude', 3, { plano: { semana: 0 }, criada: 20 }),
  T('Atualizar portfólio', 'carreira', 1, { plano: { semana: 0 }, criada: 45 }),
  T('Ler capítulo 4 de Clean Architecture', 'estudos', 3, { plano: { dia: 2 }, tempo: { n: 40, un: 'min' } }),
  T('Montar estante do escritório', 'casa', 2, { plano: { dia: 3 } }),
  T('Treino de corrida longa', 'saude', 2, { plano: { dia: -3 }, status: 'done', fechada: 3 }),
  T('Pesquisar curso de inglês', 'estudos', 2, { criada: 30 }),
  T('Limpar armazenamento do computador', 'casa', 4, { criada: 60 }),
  T('Trocar lâmpada da varanda', 'casa', 3, { criada: 10, rapida: true }),
  T('Atualizar currículo', 'carreira', 1, { status: 'done', fechada: 1 }),
];

function Aparelho({ larg, cfg, mudar }: { larg: 'celular' | 'desktop'; cfg: Config; mudar: (m: Partial<Config>) => void }) {
  const [tarefas, setTarefas] = useState(TAREFAS);
  const [principais, setPrincipais] = useState<ConfigPrincipais>(principaisDe(DEFAULT_PREFERENCES));
  const [areas, setAreas] = useState(AREAS);
  const servidor = useRef(AREAS);
  // API falsa, com a demora de uma rede comum.
  const servico = useMemo<ServicoAreas>(() => {
    const espera = () => new Promise((r) => setTimeout(r, 250));
    return {
      criarArea: async (c) => {
        await espera();
        const nova = area(c.id, c.name, c.color ?? 'gray', c.icon ?? 'folder', c.sortOrder ?? 0);
        servidor.current = [...servidor.current, nova];
        return nova;
      },
      mudarArea: async (id, { archived, ...m }) => {
        await espera();
        servidor.current = servidor.current.map((a) =>
          a.id === id ? { ...a, ...m, ...(archived === undefined ? {} : { archivedAt: archived ? 1 : null }) } : a,
        );
        return servidor.current.find((a) => a.id === id)!;
      },
      excluirArea: async (id) => {
        await espera();
        servidor.current = servidor.current.filter((a) => a.id !== id);
      },
    };
  }, []);
  const mudou = useCallback(async () => setAreas(servidor.current), []);
  definirAreas(areas.filter((a) => a.archivedAt == null).map(areaDe), areas.map(areaDe));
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
      areas={<GrupoAreas areas={areas} mudou={mudou} celular={larg === 'celular'} servico={servico} />}
      comInicio
      destinoInicial="tarefas"
    />
  );
}

function Pagina() {
  const [cfg, setCfg] = useState<Config>(() => configDe(DEFAULT_PREFERENCES));
  const [cartoes, setCartoes] = useState<Cartoes>('neutro');
  const mudar = (m: Partial<Config>) => setCfg((c) => ({ ...c, ...m }));
  const perfil = useMemo(() => perfilCom(cfg.cor), [cfg.cor]);
  definirCartoes(cartoes);
  return (
    <GegProvider perfil={perfil} tema={cfg.tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · Tarefas · análise</p>
        <h1>Detalhe da tarefa e áreas</h1>
        <p>
          Abra uma tarefa e troque o fundo dos cartões. Para as áreas, abra Configurações: no computador, pelo pé da
          lateral; no celular, pela engrenagem de Tarefas.
        </p>
      </header>
      <div className="controles">
        <Segmentado
          rotulo="Cartões do detalhe"
          valor={cartoes}
          aoMudar={(x) => setCartoes(x as Cartoes)}
          opcoes={[
            { valor: 'neutro', rotulo: 'K1 · Cinza neutro' },
            { valor: 'contorno', rotulo: 'K2 · Só contorno' },
            { valor: 'leve', rotulo: 'K3 · Cor bem leve' },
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
          <h2>O que mudou</h2>
          <ul>
            <li><b>Cartões</b> · K1 cinza neutro, sem laranja; K2 sem fundo, com contorno fino; K3 a cor principal bem fraca.</li>
            <li><b>Tarefa aberta</b> · a linha fica com a mesma intensidade do hover.</li>
            <li><b>Ideal até</b> · a explicação saiu da caixa alta.</li>
            <li><b>Áreas</b> · toque no nome para renomear; toque no ícone para trocar a cor, escolher outra cor e o ícone (49 opções). A mudança aparece na hora.</li>
            <li><b>Cores das áreas</b> · paleta própria, com matizes diferentes dos do Notion.</li>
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
