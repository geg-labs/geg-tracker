import { StrictMode, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@geg-labs/react/styles.css';
import '../../src/tela/app.css';
import './extra.css';
import { GegProvider, Segmentado } from '@geg-labs/react';
import { DEFAULT_PREFERENCES } from '@geg/schemas';
import { configDe, principaisDe } from '../../src/dados/preferencias';
import { App } from '../../src/tela/App';
import { definirVarianteNav, type VarianteNav } from '../../src/tela/app-shell';
import { CORES, perfilCom } from '../../src/marca/cores';
import { definirVarianteLogo, type VarianteLogo } from '../../src/marca/logo';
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
  const [nav, setNav] = useState<VarianteNav>({ destaque: 'barra', transicao: 'desliza' });
  const [logo, setLogo] = useState<VarianteLogo>('fixa');
  definirVarianteNav(nav);
  definirVarianteLogo(logo);
  const perfil = useMemo(() => perfilCom(cfg.cor), [cfg.cor]);
  const chave = `${nav.destaque}-${nav.transicao}-${logo}`;
  return (
    <GegProvider perfil={perfil} tema={cfg.tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · navegação e cor · rodada 1</p>
        <h1>Destaque da navegação, transições e cor principal</h1>
        <p>
          A pílula laranja-clara atrás do item ativo saiu. Escolha um destaque e uma transição e troque de tela
          na lateral (computador) ou na barra de baixo (celular) para ver o movimento. A cor principal também
          está nas Configurações gerais (engrenagem no pé da lateral).
        </p>
      </header>
      <div className="controles">
        <Segmentado
          rotulo="Destaque"
          valor={nav.destaque}
          aoMudar={(x) => setNav((v) => ({ ...v, destaque: x as VarianteNav['destaque'] }))}
          opcoes={[
            { valor: 'barra', rotulo: 'D1 · Barra' },
            { valor: 'neutro', rotulo: 'D2 · Fundo neutro' },
            { valor: 'cobra', rotulo: 'D3 · Cobrinha' },
            { valor: 'ponto', rotulo: 'D4 · Ponto' },
          ]}
        />
        <Segmentado
          rotulo="Transição"
          valor={nav.transicao}
          aoMudar={(x) => setNav((v) => ({ ...v, transicao: x as VarianteNav['transicao'] }))}
          opcoes={[
            { valor: 'desliza', rotulo: 'T1 · Desliza' },
            { valor: 'esmaece', rotulo: 'T2 · Esmaece' },
            { valor: 'rasteja', rotulo: 'T3 · Cobrinha rasteja' },
            { valor: 'risca', rotulo: 'T4 · Riscado' },
          ]}
        />
        <Segmentado
          rotulo="Cor principal"
          valor={cfg.cor}
          aoMudar={(x) => mudar({ cor: x as Config['cor'] })}
          opcoes={(Object.keys(CORES) as Config['cor'][]).map((c) => ({ valor: c, rotulo: CORES[c].nome }))}
        />
        <Segmentado
          rotulo="Logo"
          valor={logo}
          aoMudar={(x) => setLogo(x as VarianteLogo)}
          opcoes={[
            { valor: 'fixa', rotulo: 'L1 · Sempre laranja' },
            { valor: 'cor', rotulo: 'L2 · Segue a cor' },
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
          <h2>O que dá para comparar</h2>
          <ul>
            <li><b>Destaque</b> · D1: traço fino na cor principal ao lado do item (no celular, em cima do ícone), texto na cor. D2: fundo cinza suave, só o ícone na cor. D3: uma cobrinha ondulada sob o nome. D4: um ponto na cor (no fim da linha no computador, em cima do ícone no celular).</li>
            <li><b>Transição</b> · T1: o destaque escorrega até o item novo. T2: o antigo some enquanto o novo aparece. T3: um trecho de cobrinha percorre o caminho do item antigo ao novo, e o destaque surge no fim. T4: o destaque é riscado no item novo (a cobrinha é desenhada). Com as animações desligadas ou com “menos movimento” no sistema, a troca é instantânea.</li>
            <li><b>Cor principal</b> · sete cores, cada uma com um tom mais escuro no tema claro para o texto e os botões passarem no contraste. Fica salva na conta (Configurações gerais → Aparência).</li>
            <li><b>Logo</b> · L1 fica sempre laranja, como o ícone do app no celular. L2 acompanha a cor: o pattern e a sombra mantêm o desenho e ganham o tom da cor escolhida.</li>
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
