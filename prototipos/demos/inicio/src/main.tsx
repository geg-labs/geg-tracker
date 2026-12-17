import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@geg-labs/react/styles.css';
import '../../src/tela/app.css';
import './extra.css';
import { GegProvider, Segmentado } from '@geg-labs/react';
import { DEFAULT_PREFERENCES } from '@geg/schemas';
import { configDe, principaisDe } from '../../src/dados/preferencias';
import { App } from '../../src/tela/App';
import { definirVarianteInicio, type VarianteInicio } from '../../src/tela/inicio/inicio';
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
      comInicio
      destinoInicial="inicio"
    />
  );
}

function Pagina() {
  const [cfg, setCfg] = useState<Config>(() => configDe(DEFAULT_PREFERENCES));
  const mudar = (m: Partial<Config>) => setCfg((c) => ({ ...c, ...m }));
  const [vari, setVari] = useState<VarianteInicio>({ hier: 'icone', prazos: 'depois' });
  definirVarianteInicio(vari);
  return (
    <GegProvider perfil={PERFIL} tema={cfg.tema} className="pagina">
      <header className="topo">
        <p className="sobre">GEG Tracker · tela Início · rodada 1</p>
        <h1>Início: Hoje e Semana</h1>
        <p>
          Primeira rodada da tela inicial, a partir da proposta de planejamento. Hoje é qua, 16/12/2026 nesta
          amostra. Tudo é clicável: marque tarefas como feitas (o placar muda), replaneje o que ficou para trás,
          peça outras sugestões e troque para Semana. As tarefas são as mesmas da tela Tarefas.
        </p>
      </header>
      <div className="controles">
        <Segmentado
          rotulo="Hierarquia do Hoje"
          valor={vari.hier}
          aoMudar={(x) => setVari((v) => ({ ...v, hier: x as VarianteInicio['hier'] }))}
          opcoes={[
            { valor: 'icone', rotulo: 'A · Ícone e peso' },
            { valor: 'fundo', rotulo: 'B · Fundo discreto' },
          ]}
        />
        <Segmentado
          rotulo="Próximos prazos"
          valor={vari.prazos}
          aoMudar={(x) => setVari((v) => ({ ...v, prazos: x as VarianteInicio['prazos'] }))}
          opcoes={[
            { valor: 'depois', rotulo: 'Prazos depois do dia' },
            { valor: 'pilulas', rotulo: 'Prazos em pílulas no topo' },
          ]}
        />
        <Segmentado
          rotulo="Placar: atrasada sem plano (questão 4)"
          valor={vari.atrasadasContam ? 'conta' : 'fora'}
          aoMudar={(x) => setVari((v) => ({ ...v, atrasadasContam: x === 'conta' }))}
          opcoes={[
            { valor: 'fora', rotulo: 'Fica fora (proposta)' },
            { valor: 'conta', rotulo: 'Conta' },
          ]}
        />
        <Segmentado
          rotulo="Peso do foco nas sugestões (questão 5)"
          valor={String(vari.pesoFoco ?? 2)}
          aoMudar={(x) => setVari((v) => ({ ...v, pesoFoco: Number(x) }))}
          opcoes={[
            { valor: '2', rotulo: '+2 (proposta)' },
            { valor: '4', rotulo: '+4' },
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
            <li><b>Hierarquia do Hoje</b> · A: cada grupo tem um ícone num círculo, e o peso cai dos prazos para as sugestões (com um fio na lateral dos grupos de prazo). B: prazos e atrasadas em faixas tingidas e as sugestões numa bandeja neutra.</li>
            <li><b>Próximos prazos</b> · numa lista curta depois do que é do dia (3, com “Mais N”), ou em pílulas roláveis no topo.</li>
            <li><b>Regras</b> · cada tarefa aparece uma vez, no primeiro grupo que casar: atrasadas, prazo hoje, planejei para hoje, próximos prazos. O placar conta o que tem prazo ou está planejado para hoje; concluir uma sugestão vira “+1 extra”. O que ficou planejado para dias anteriores não volta sozinho: o aviso abre “Replanejar”.</li>
            <li><b>Questão 4 · atrasada sem plano no placar</b> · “Fica fora”: só conta o que tem prazo hoje ou foi planejado para hoje (“Revisar gastos fixos” está atrasada mas planejada para hoje, então conta nos dois casos). “Conta”: “Enviar nota fiscal”, atrasada desde ontem e sem plano, também entra; o total do placar sobe de 8 para 11 (as vezes atrasadas do aluguel também contam).</li>
            <li><b>Questão 5 · peso do foco</b> · com +4, o que está no foco da semana (Atualizar portfólio, Agendar check-up) sobe nas sugestões e o motivo passa a citar o foco.</li>
            <li><b>Se sobrar tempo</b> · três sugestões por vez, com os dois motivos que mais pesaram (prioridade, prazo, tempo parada, foco da semana).</li>
            <li><b>Semana</b> · no celular, faixa de 7 dias (pontos = planejadas, losango = prazo; tocar filtra), foco da semana com “Escolher dia”, prazos da semana e por dia. No computador abre direto a Semana, com foco, prazos e objetivos ao lado e sete colunas de dias.</li>
            <li><b>Ainda fora</b> · hábitos no placar (etapa 4) e objetivos abaixo do ritmo (etapa 5).</li>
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
