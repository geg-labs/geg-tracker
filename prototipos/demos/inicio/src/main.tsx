import { StrictMode, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@geg-labs/react/styles.css';
import '../../src/tela/app.css';
import './extra.css';
import { GegProvider, Segmentado } from '@geg-labs/react';
import { DEFAULT_PREFERENCES } from '@geg/schemas';
import { configDe, principaisDe } from '../../src/dados/preferencias';
import { App } from '../../src/tela/App';
import {
  definirVarianteInicio,
  VARIANTE_INICIAL,
  type Evento,
  type VarianteInicio,
} from '../../src/tela/inicio/inicio';
import { OBJETIVOS_EXEMPLO } from '../../src/tela/mes/exemplo';
import { perfilCom } from '../../src/marca/cores';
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
  T('Pesquisar curso de inglês', 'estudos', 2, { criada: 30, alvo: 2 }),
  T('Gravar o curso em vídeo', 'carreira', 2, { criada: 12, tempo: { n: 6, un: 'h' } }),
  T('Digitalizar os documentos', 'financas', 3, { criada: 25, tempo: { n: 2, un: 'h' } }),
  T('Renovar o passaporte', 'pessoas', 1, { prazo: 9 }),
  T('Pagar a segunda parcela do curso', 'estudos', 2, { prazo: 14 }),
  T('Limpar armazenamento do computador', 'casa', 4, { criada: 60 }),
  T('Trocar lâmpada da varanda', 'casa', 3, { criada: 10, rapida: true }),
  T('Atualizar currículo', 'carreira', 1, { status: 'done', fechada: 1 }),
];

const DIA_VAZIO = TAREFAS.filter((t) => !t.repete && t.prazo == null && !t.plano);
const AGENDA: Evento[] = [
  { id: 'e1', titulo: 'Aniversário da Ana', dia: 0 },
  { id: 'e2', titulo: 'Feira de Natal', dia: 2 },
  { id: 'e3', titulo: 'Feira de Natal', dia: 3 },
];
const EXEMPLO = { objetivos: OBJETIVOS_EXEMPLO, agenda: AGENDA };
const SO_AGENDA = { agenda: [] as Evento[] };

function Aparelho({ larg, cfg, vazio, mudar }: { larg: 'celular' | 'desktop'; cfg: Config; vazio: boolean; mudar: (m: Partial<Config>) => void }) {
  const [tarefas, setTarefas] = useState(vazio ? DIA_VAZIO : TAREFAS);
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
      exemploInicio={vazio ? SO_AGENDA : EXEMPLO}
      destinoInicial="inicio"
    />
  );
}

const EIXOS: { k: keyof VarianteInicio; rotulo: string; opcoes: [string, string][] }[] = [
  { k: 'seletor', rotulo: 'Hoje / Semana', opcoes: [['abas', 'S1 · Abas'], ['titulo', 'S2 · Título com menu'], ['cobrinha', 'S3 · Palavras e cobrinha']] },
  { k: 'nomes', rotulo: 'Nomes das seções', opcoes: [['N1', 'N1 · Vence em breve, Sugestões'], ['N2', 'N2 · Prazos chegando, Pode adiantar']] },
  { k: 'objetivos', rotulo: 'Objetivos no dia', opcoes: [['bloco', 'E1 · Bloco próprio'], ['misturado', 'E2 · Na lista do dia']] },
  { k: 'extra', rotulo: 'Feitas fora do plano', opcoes: [['rotulo', 'P2 · Com rótulo'], ['sem', 'P1 · Não mostrar']] },
  { k: 'vazio', rotulo: 'Seção sem tarefas', opcoes: [['some', 'V1 · Some'], ['vazio', 'V2 · Mostra "Vazio"']] },
];

function Pagina() {
  const [cfg, setCfg] = useState<Config>(() => configDe(DEFAULT_PREFERENCES));
  const mudar = (m: Partial<Config>) => setCfg((c) => ({ ...c, ...m }));
  const [vari, setVari] = useState<VarianteInicio>(VARIANTE_INICIAL);
  const [dia, setDia] = useState('cheio');
  const perfil = useMemo(() => perfilCom(cfg.cor), [cfg.cor]);
  definirVarianteInicio(vari);
  return (
    <GegProvider perfil={perfil} tema={cfg.tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · Início · rodada 2</p>
        <h1>Início: Hoje e Semana</h1>
        <p>
          Hoje é quarta, 16 de dezembro, nesta amostra. Toque no nome de uma tarefa para abrir o detalhe, conclua
          algumas e passe para Semana. Objetivos e agenda são exemplos: ainda não aparecem no app.
        </p>
      </header>
      <div className="controles">
        {EIXOS.map((e) => (
          <Segmentado
            key={e.k}
            rotulo={e.rotulo}
            valor={vari[e.k]}
            aoMudar={(x) => setVari((v) => ({ ...v, [e.k]: x }) as VarianteInicio)}
            opcoes={e.opcoes.map(([valor, rotulo]) => ({ valor, rotulo }))}
          />
        ))}
        <Segmentado
          rotulo="Amostra"
          valor={dia}
          aoMudar={setDia}
          opcoes={[
            { valor: 'cheio', rotulo: 'Dia cheio' },
            { valor: 'vazio', rotulo: 'Dia sem nada' },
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
        <div className="molduras">
          <figure>
            <figcaption>Celular · 375 × 720</figcaption>
            <Aparelho key={dia} larg="celular" cfg={cfg} vazio={dia === 'vazio'} mudar={mudar} />
          </figure>
          <figure>
            <figcaption>Computador</figcaption>
            <Aparelho key={dia} larg="desktop" cfg={cfg} vazio={dia === 'vazio'} mudar={mudar} />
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
