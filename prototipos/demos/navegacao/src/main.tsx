import { StrictMode, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@geg-labs/react/styles.css';
import '../../src/tela/app.css';
import './extra.css';
import { GegProvider, Segmentado } from '@geg-labs/react';
import { DEFAULT_PREFERENCES } from '@geg/schemas';
import { configDe, principaisDe } from '../../src/dados/preferencias';
import { App } from '../../src/tela/App';
import { CORES, perfilCom } from '../../src/marca/cores';
import type { Config } from '../../src/tela/configuracoes';
import { definirAreas, type Area, type Tarefa } from '../../src/tela/dados';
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
      comInicio
      destinoInicial="inicio"
    />
  );
}

function Pagina() {
  const [cfg, setCfg] = useState<Config>(() => configDe(DEFAULT_PREFERENCES));
  const mudar = (m: Partial<Config>) => setCfg((c) => ({ ...c, ...m }));
  const perfil = useMemo(() => perfilCom(cfg.cor), [cfg.cor]);
  const chave = 'nav';
  return (
    <GegProvider perfil={perfil} tema={cfg.tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · navegação e cor · rodada 2</p>
        <h1>Destaque da navegação, transições e cor principal</h1>
        <p>
          Escolhido: o item ativo fica só com o texto e o ícone na cor principal, trocando de cor com suavidade; a
          logo acompanha a cor. A cobrinha que corre até a tela nova virou preferência (Configurações gerais →
          Ao trocar de tela). Para quem distingue mal as cores, “Cor e fundo” acrescenta um fundo cinza suave (também preferência).
        </p>
      </header>
      <div className="controles">
        <Segmentado
          rotulo="Destaque (preferência)"
          valor={cfg.prefs.navFundo ?? 'cor'}
          aoMudar={(x) => mudar({ prefs: { ...cfg.prefs, navFundo: x } })}
          opcoes={[
            { valor: 'cor', rotulo: 'Só a cor (padrão)' },
            { valor: 'fundo', rotulo: 'Cor e fundo (acessibilidade)' },
          ]}
        />
        <Segmentado
          rotulo="Ao trocar de tela (preferência)"
          valor={cfg.prefs.nav ?? 'suave'}
          aoMudar={(x) => mudar({ prefs: { ...cfg.prefs, nav: x } })}
          opcoes={[
            { valor: 'suave', rotulo: 'Suave (padrão)' },
            { valor: 'cobrinha', rotulo: 'Cobrinha' },
          ]}
        />
        <Segmentado
          rotulo="Cor principal"
          valor={cfg.cor}
          aoMudar={(x) => mudar({ cor: x as Config['cor'] })}
          opcoes={(Object.keys(CORES) as Config['cor'][]).map((c) => ({ valor: c, rotulo: CORES[c].nome }))}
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
          <h2>O que dá para comparar</h2>
          <ul>
            <li><b>Destaque</b> · Só a cor: texto e ícone do item ativo na cor principal, sem fundo nem marca (escolhido). Cor e fundo: além da cor, um cinza bem suave atrás do item, que desliza de um item ao outro; é preferência de acessibilidade (Configurações gerais → Destaque da tela atual).</li>
            <li><b>Ao trocar de tela</b> · Suave: a cor passa de um item ao outro em um quarto de segundo. Cobrinha: um trecho de cobrinha corre pela margem da lateral (ou pela borda de cima da barra, no celular) até o item novo, e a cor chega com ela. Com as animações desligadas ou com “menos movimento” no sistema, a troca é instantânea.</li>
            <li><b>Cor principal e logo</b> · sete cores, salvas na conta; a logo acompanha a cor (no laranja, fica como a original).</li>
            <li><b>Configurações</b> · agora são duas páginas: as gerais (tema, cor, animações, áreas, conta), pela engrenagem no pé da lateral, e as da tabela, pela engrenagem de Tarefas. Uma leva à outra.</li>
          </ul>
        </div>
        <div className="molduras">
          <figure>
            <figcaption>Celular · 375 × 720</figcaption>
            <Aparelho key={`c${chave}`} larg="celular" cfg={cfg} mudar={mudar} />
          </figure>
          <figure>
            <figcaption>Computador</figcaption>
            <Aparelho key={`d${chave}`} larg="desktop" cfg={cfg} mudar={mudar} />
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
