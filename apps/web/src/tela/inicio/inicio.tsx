/* Início (proposta Z, aprovada em 2026-12-22): a data, abas como as de Tarefas e uma parte de cada vez. As linhas, o
menu, a criação, o calendário e o detalhe são os da tela Tarefas; aqui fica só o que ela não tem (progresso do plano,
replanejar, semana e tempo livre). Eventos e hábitos entram quando tiverem dados na API. */
import {
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type DragEvent,
  type ReactNode,
} from 'react';
import { Abas, Botao, Icone, useGeg } from '@geg-labs/react';
import { useAcoesLinha, useTeclaNova, type AcoesTela } from '../acoes-linha';
import { COLUNAS_PADRAO, IcArea, Painel } from '../controles';
import { Criar } from '../criar';
import { areaPorId, ehRapida, type Plano, type Tarefa } from '../dados';
import {
  acharTarefa,
  Detalhe,
  RecipienteDetalhe,
  type Acoes,
  type FormaDetalhe,
  type FormaDetalheCel,
} from '../detalhe';
import { tonsDaArea } from '../areas';
import { No, type Ctx, type Largura, type Mudar, type Prefs } from '../linhas';
import { OpcoesPlano } from '../menu-linha';
import { GlifoStatus, pendente } from '../status';
import { DIAS } from '../visoes';
import { diaAbs, diaRel } from '../repeticao';
import { eventosDe, useAgenda, type EventoAgenda } from '../../dados/agenda';
import { pegarTarefa } from '../../nativo/nativo';
import { curto, dataLonga, diaDe, nomeDia } from './datas';
import {
  achatar,
  carga,
  diaEscolhido,
  duracao,
  montarInicio,
  nomePlano,
  origem,
  paraEscolher,
  sugerirDias,
  type Escolha,
  type Inicio as Dados,
  type Item,
} from './grupos';
import { PraMim, type LigarGostos } from './pra-mim';
import './inicio.css';

export interface PropsInicio {
  larg: Largura;
  /** Linhas da tela Tarefas (séries já expandidas). */
  linhas: Tarefa[];
  acoes: Acoes;
  extras: AcoesTela;
  forma: FormaDetalhe | FormaDetalheCel;
  prefs: Prefs;
  /** No alto de Hoje, quando houver. */ noTopo?: ReactNode;
  /** A seção Pra mim, quando ligada. */ gostos?: LigarGostos;
}

type Parte = 'hoje' | 'semana' | 'replanejar' | 'tempo' | 'feitas';
const PARTES = [
  ['hoje', 'Hoje', 'sun'],
  ['semana', 'Semana', 'cal'],
  ['replanejar', 'Replanejar', 'refresh'],
  ['tempo', 'Tempo livre', 'timer'],
  ['feitas', 'Feitas', 'check'],
] as const;

/** O que as partes usam em comum. */
interface P {
  d: Dados;
  c: Ctx;
  linhas: Tarefa[];
  celular: boolean;
  ancora: HTMLElement | null;
  criar: (t: Tarefa) => void;
  /** Concluídas agora há pouco: a linha fica um instante antes de sair. */
  saindo: Set<string>;
  planejar: (id: string, p: Plano | undefined) => void;
  /** Planeja e avisa, com desfazer. */
  mover: (t: Tarefa, dia: number) => void;
  avisar: (txt: string, desfazer?: () => void) => void;
}

/** Tempo que a linha concluída fica na tela antes de ir para Feitas. */
const SAIDA = 420;

/* ------------------------------------------------------------------ peças */
/** A lista de Tarefas. `fim`: um botão no fim de cada linha. */
function Linhas({
  xs,
  p,
  rotulo,
  fim,
  semData,
}: {
  xs: Item[];
  p: P;
  rotulo: string;
  fim?: (t: Tarefa) => ReactNode;
  semData?: boolean;
}) {
  const { prefs } = p.c;
  return (
    <div
      className="lista"
      role="list"
      aria-label={rotulo}
      data-larg={p.c.larg}
      data-cor={prefs.fazendo}
      data-num={prefs.numero}
      data-destaque={prefs.destaque}
      data-fok={prefs.fundoOk}
      data-status={prefs.status}
    >
      {xs.map(({ t, mae }) => {
        const x: Tarefa = p.saindo.has(t.id) ? { ...t, status: 'done' } : t;
        const vazia = semData || !!t.vez || t.prazo == null || !pendente(t.status);
        // No computador a coluna da data continua ocupada, para o resto da linha ficar alinhado.
        const c = p.celular && vazia ? { ...p.c, data: undefined } : p.c;
        return (
          <div
            key={t.id}
            role="listitem"
            className="in-li"
            data-fim={fim ? '' : undefined}
            data-semdata={vazia ? '' : undefined}
            data-saindo={p.saindo.has(t.id) ? '' : undefined}
          >
            <ul role="presentation">
              <No l={{ t: x, mae }} nivel={0} c={c} />
            </ul>
            {fim && <span className="in-fim">{fim(t)}</span>}
          </div>
        );
      })}
    </div>
  );
}

function Secao({
  titulo,
  n,
  junto,
  lado,
  children,
}: {
  titulo: string;
  /** Ao lado do título. */
  junto?: ReactNode;
  n?: number;
  lado?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="in-sec" aria-label={titulo}>
      <header>
        <h3>
          {titulo}
          {n != null && <small>{n}</small>}
        </h3>
        {junto}
        {lado}
      </header>
      {children}
    </section>
  );
}
const Nada = ({ children }: { children: ReactNode }) => <p className="in-nada">{children}</p>;
/** Põe a tarefa no plano de hoje. */
const MaisHoje = ({ t, p }: { t: Tarefa; p: P }) => (
  <button
    type="button"
    className="in-mais"
    aria-label={`Pôr ${t.titulo} no plano de hoje`}
    title="Pôr no plano de hoje"
    onClick={() => p.mover(t, 0)}
  >
    <Icone nome="plus" tamanho={16} />
  </button>
);

/** Eventos de dia inteiro do Google Agenda: só para saber, sem nada para marcar. */
const Eventos = ({
  xs,
  ate,
}: {
  xs: EventoAgenda[];
  /** Diz até quando vai o de vários dias. */ ate?: boolean;
}) =>
  xs.length > 0 && (
    <ul className="in-eventos" aria-label="Na agenda" lang="pt-BR">
      {xs.map((e) => (
        <li key={e.id}>
          <Icone nome="cal" tamanho={14} />
          <span>
            {e.title}
            {ate && e.end > diaAbs(0) && <small> até {curto(diaRel(e.end))}</small>}
          </span>
        </li>
      ))}
    </ul>
  );

/** Criar uma tarefa já planejada para hoje. */
function NovaHoje({ p }: { p: P }) {
  const [criando, setCriando] = useState(false);
  const [varias, setVarias] = useState(false);
  useTeclaNova(p.c.larg, () => setCriando(true));
  return (
    <Criar
      celular={p.celular}
      her={{ campos: { plano: { dia: 0 } }, pedePrazo: false, origem: [] }}
      tarefas={p.linhas}
      criar={p.criar}
      ancora={p.ancora}
      forma="linha-fim"
      modo={p.celular ? 'folha' : 'linha'}
      aberto={criando}
      setAberto={setCriando}
      varias={varias}
      setVarias={setVarias}
    />
  );
}

/* ------------------------------------------------------------------ escolher o dia */
/** Fechou a escolha hoje: ela só volta a abrir sozinha no dia seguinte. É conforto deste aparelho, não um registro. */
const CHAVE_ESCOLHA = 'geg-escolha-dia';
const escolhaVista = () => {
  try {
    return localStorage.getItem(CHAVE_ESCOLHA) === diaAbs(0);
  } catch {
    return false;
  }
};
const guardarEscolhaVista = () => {
  try {
    localStorage.setItem(CHAVE_ESCOLHA, diaAbs(0));
  } catch {
    // Sem armazenamento, a escolha só reabre ao voltar ao Início.
  }
};
const opcoesDe = (e: Escolha) => [
  ...e.vence,
  ...e.atras,
  ...e.ideias,
  ...e.amanha,
  ...e.proximos,
  ...e.depois,
];
const temOpcoes = (e: Escolha) => opcoesDe(e).length > 0;

/** Escolher é pôr no plano de hoje; desmarcar devolve o dia que a tarefa tinha. */
function Escolher({ p, e, fechar }: { p: P; e: Escolha; fechar: () => void }) {
  const todas = [...e.ja, ...opcoesDe(e)];
  const antes = new Map(todas.map(({ t }) => [t.id, t.plano]));
  const noPlano = new Set(p.d.plano.map(({ t }) => t.id));
  const alternar = (t: Tarefa) => {
    const de = antes.get(t.id);
    const eraHoje = de && 'dia' in de && de.dia === 0;
    p.planejar(t.id, !noPlano.has(t.id) ? { dia: 0 } : eraHoje ? undefined : de);
  };
  // Como cada uma está agora; sai da lista a que foi concluída ou excluída.
  const vivas = new Map(achatar(p.linhas).map((x) => [x.t.id, x]));
  const agora = (xs: Item[]) =>
    xs.flatMap(({ t }) => {
      const x = vivas.get(t.id);
      return x && pendente(x.t.status) ? [x] : [];
    });
  const pendentes: [string, Item[]][] = [
    ['Já está em hoje', [...agora(e.ja), ...p.d.plano.filter(({ t }) => !antes.has(t.id))]],
    ['Vence hoje', agora(e.vence)],
    ['Ficou para trás', agora(e.atras)],
  ];
  // O que está pendente vem aberto; o resto fica recolhido, para não disputar atenção com ele.
  const outras: [string, Item[]][] = [
    ['Se couber', agora(e.ideias)],
    ['Amanhã', agora(e.amanha)],
    ['Nos próximos dias', agora(e.proximos)],
    ['Mais para a frente', agora(e.depois)],
  ];
  const [aberto, setAberto] = useState(() => !e.vence.length && !e.atras.length);
  const dasOutras = outras.flatMap(([, xs]) => xs);
  const nOutras = dasOutras.length;
  const postas = dasOutras.filter(({ t }) => noPlano.has(t.id)).length;
  const n = p.d.plano.length;
  const mexeu = opcoesDe(e).some(({ t }) => noPlano.has(t.id));
  const grupo = ([titulo, xs]: [string, Item[]]) =>
    xs.length > 0 && (
      <Secao key={titulo} titulo={titulo}>
        <Linhas
          xs={xs}
          p={p}
          rotulo={titulo}
          fim={(t) =>
            !t.vez && (
              <button
                type="button"
                className="in-mais in-marca"
                aria-pressed={noPlano.has(t.id)}
                aria-label={`Fazer ${t.titulo} hoje`}
                title={noPlano.has(t.id) ? 'Tirar de hoje' : 'Fazer hoje'}
                onClick={() => alternar(t)}
              >
                <Icone nome={noPlano.has(t.id) ? 'check' : 'plus'} tamanho={15} />
              </button>
            )
          }
        />
        {titulo === 'Já está em hoje' && <NovaHoje p={p} />}
      </Secao>
    );
  return (
    <>
      <h3 className="in-pergunta">O que você quer fazer hoje?</h3>
      {!pendentes[0]![1].length && <NovaHoje p={p} />}
      {pendentes.map(grupo)}
      {nOutras > 0 && (
        <button
          type="button"
          className="in-outras"
          aria-expanded={aberto}
          onClick={() => setAberto(!aberto)}
        >
          <Icone nome="chev" tamanho={14} />
          Outras tarefas <small>{nOutras}</small>
          {!aberto && postas > 0 && (
            <small>
              {postas} {postas === 1 ? 'escolhida' : 'escolhidas'}
            </small>
          )}
        </button>
      )}
      {aberto && outras.map(grupo)}
      <footer className="in-pe">
        <p aria-live="polite">
          {n > 0 ? (
            <>
              <b>
                {n} {n === 1 ? 'tarefa' : 'tarefas'}
              </b>{' '}
              cerca de {duracao(carga(p.d.plano))}
            </>
          ) : (
            'Nenhuma escolhida'
          )}
        </p>
        {!mexeu && (
          <button type="button" className="in-txt" onClick={fechar}>
            Agora não
          </button>
        )}
        <Botao variante="primario" aoPressionar={fechar}>
          Pronto
        </Botao>
      </footer>
    </>
  );
}

/* ------------------------------------------------------------------ Hoje */
function Hoje({ p }: { p: P }) {
  const { plano, vencem, progresso } = p.d;
  const agenda = useAgenda();
  // As listas ficam como estavam ao abrir: quem entra no dia não pula de lugar.
  const [escolha, setEscolha] = useState<Escolha | null>(() => {
    const e = paraEscolher(p.d);
    return !diaEscolhido(p.d) &&
      !escolhaVista() &&
      e.vence.length + e.atras.length + e.ideias.length > 0
      ? e
      : null;
  });
  const eventos = <Eventos xs={eventosDe(agenda, diaAbs(0))} ate />;
  if (escolha)
    return (
      <>
        {eventos}
        <Escolher
          p={p}
          e={escolha}
          fechar={() => {
            guardarEscolhaVista();
            setEscolha(null);
          }}
        />
      </>
    );
  const opcoes = paraEscolher(p.d);
  return (
    <>
      {eventos}
      <Secao
        titulo="Plano de hoje"
        junto={
          temOpcoes(opcoes) && (
            <button type="button" className="in-txt in-rever" onClick={() => setEscolha(opcoes)}>
              {p.celular ? 'Escolher' : 'Escolher tarefas'}
            </button>
          )
        }
        lado={
          progresso.total > 0 && (
            <span
              className="in-prog"
              role="img"
              aria-label={`${progresso.feitas} de ${progresso.total} tarefas do plano feitas`}
            >
              <span>
                <i style={{ width: `${(progresso.feitas / progresso.total) * 100}%` }} />
              </span>
              {progresso.feitas} de {progresso.total} {progresso.total === 1 ? 'feita' : 'feitas'}
            </span>
          )
        }
      >
        {plano.length > 0 ? (
          <Linhas xs={plano} p={p} rotulo="Plano de hoje" />
        ) : (
          <Nada>{progresso.total ? 'Tudo feito por hoje.' : 'Nada planejado ainda.'}</Nada>
        )}
        <NovaHoje p={p} />
      </Secao>
      {vencem.length > 0 && (
        <Secao titulo="Vence hoje, fora do plano" n={vencem.length}>
          <Linhas
            xs={vencem}
            p={p}
            rotulo="Vence hoje, fora do plano"
            semData
            fim={(t) => <MaisHoje t={t} p={p} />}
          />
        </Secao>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ Replanejar */
/** Abre o Painel com o novo dia (o Painel entrega a referência e o `aoPressionar`). */
function BotaoDia({
  aoPressionar,
  ...r
}: ComponentProps<'button'> & { aoPressionar?: () => void }) {
  return <button type="button" className="in-dia" {...r} onClick={aoPressionar} />;
}
const igual = (a?: Plano, b?: Plano) => JSON.stringify(a) === JSON.stringify(b);

function LinhaReplanejar({ x, p }: { x: Item; p: P }) {
  const achada = acharTarefa(p.linhas, x.t.id);
  if (!achada) return null; // excluída
  const { t } = achada;
  const de = x.t.plano;
  const mudou = !igual(t.plano, de);
  const nome = nomePlano(t.plano, nomeDia);
  const pulada = t.status === 'cancelled';
  const certo = (texto: string, desfazer: () => void) => (
    <span key={texto} className="in-mudou">
      <Icone nome="check" tamanho={14} />
      {texto}
      <button type="button" className="in-txt" onClick={desfazer}>
        Desfazer
      </button>
    </span>
  );
  return (
    <div className="in-rep" data-mudou={mudou || pulada ? '' : undefined}>
      <Linhas
        xs={[{ ...x, t: { ...t, status: t.filhos?.length ? x.t.status : t.status } }]}
        p={p}
        rotulo={t.titulo}
        semData
      />
      <p aria-live="polite">
        {pulada
          ? certo(t.vez ? 'Esta vez foi pulada' : 'Cancelada', () =>
              p.c.mudar(t.id, { status: 'todo' }),
            )
          : mudou
            ? certo(
                !t.plano
                  ? 'Ficou sem dia'
                  : 'semana' in t.plano && t.plano.semana > 0
                    ? 'Foi para a próxima semana'
                    : `Foi para ${nome.toLowerCase()}`,
                () => p.planejar(t.id, de),
              )
            : origem(x.t)}
      </p>
      {!pendente(t.status) ? null : t.vez ? (
        <button
          type="button"
          className="in-dia"
          onClick={() => p.c.mudar(t.id, { status: 'cancelled' })}
        >
          Pular esta vez
        </button>
      ) : (
        <Painel
          rotulo={`Novo dia para ${t.titulo}`}
          titulo="Novo dia"
          largura={264}
          folha={p.celular}
          gatilho={
            <BotaoDia aria-label={`Novo dia para ${t.titulo}: ${mudou ? nome : 'escolher'}`}>
              {mudou ? nome : 'Escolher dia'}
              <Icone nome="chevd" tamanho={14} />
            </BotaoDia>
          }
        >
          {(fechar) => (
            <OpcoesPlano
              valor={mudou ? t.plano : undefined}
              fechar={fechar}
              escolher={(q) => p.planejar(t.id, q)}
              semPlano={!!de}
            />
          )}
        </Painel>
      )}
    </div>
  );
}

function Replanejar({ p }: { p: P }) {
  // A lista e os dias sugeridos são os de quando a aba abriu: quem mudou de dia só sai na próxima vez.
  const [xs] = useState(() => p.d.replanejar);
  const [sug] = useState(() =>
    sugerirDias(
      p.d,
      xs.filter(({ t }) => !t.vez),
    ),
  );
  if (!xs.length) return <Nada>Nenhuma tarefa ficou para trás.</Nada>;
  const faltam = p.d.replanejar.filter(({ t }) => sug.has(t.id));
  return (
    <>
      <div>
        {xs.map((x) => (
          <LinhaReplanejar key={x.t.id} x={x} p={p} />
        ))}
      </div>
      {faltam.length > 0 && (
        <button
          type="button"
          className="in-txt in-sugerir"
          onClick={() => faltam.forEach(({ t }) => p.planejar(t.id, { dia: sug.get(t.id)! }))}
        >
          {faltam.length === 1
            ? 'Sugerir um dia'
            : faltam.length === sug.size
              ? 'Sugerir um dia para todas'
              : `Sugerir um dia para as ${faltam.length} que faltam`}
        </button>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ Semana */
function Semana({ p }: { p: P }) {
  const { modo, tema } = useGeg();
  const [de, setDe] = useState(0);
  const [alvo, setAlvo] = useState<number | null>(null);
  const levando = useRef<Tarefa | null>(null);
  const agenda = useAgenda();
  const { d } = p;
  const doDia = (n: number) =>
    n === 0 ? [...d.plano, ...d.vencem] : d.futuro.filter((f) => f.dia === n).map((f) => f.it);
  const largar = () => {
    levando.current = null;
    setAlvo(null);
  };
  const soltar = (n: number) => ({
    'data-alvo': alvo === n ? '' : undefined,
    onDragOver: (e: DragEvent) => {
      if (!levando.current) return;
      e.preventDefault();
      setAlvo(n);
    },
    onDragLeave: () => setAlvo((a) => (a === n ? null : a)),
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      if (levando.current) p.mover(levando.current, n);
      largar();
    },
  });
  /** O dia de uma vez vem da repetição: não se arrasta. */
  const pegar = (t: Tarefa) =>
    !t.vez && {
      draggable: true,
      onDragStart: (e: DragEvent) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', t.titulo);
        levando.current = t;
      },
      onDragEnd: largar,
    };
  return (
    <>
      <nav className="in-nav" aria-label="Trocar de semana">
        <button
          type="button"
          className="geg-botao-icone in-ant"
          aria-label="Sete dias antes"
          disabled={de === 0}
          onClick={() => setDe(de - 7)}
        >
          <Icone nome="chev" tamanho={16} />
        </button>
        <span>
          {curto(de)} a {curto(de + 6)}
        </span>
        <button
          type="button"
          className="geg-botao-icone"
          aria-label="Sete dias depois"
          onClick={() => setDe(de + 7)}
        >
          <Icone nome="chev" tamanho={16} />
        </button>
      </nav>
      <div className="in-dias lista" data-cor={p.c.prefs.fazendo}>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const n = de + i;
          const xs = doDia(n);
          const eventos = eventosDe(agenda, diaAbs(n));
          return (
            <section
              key={n}
              aria-label={nomeDia(n)}
              data-hoje={n === 0 ? '' : undefined}
              {...soltar(n)}
            >
              <header>
                <small>{n === 0 ? 'hoje' : DIAS[diaDe(n).getDay()]}</small>
                <b>{diaDe(n).getDate()}</b>
                {xs.length > 0 && <small>{duracao(carga(xs))}</small>}
              </header>
              <Eventos xs={eventos} />
              {xs.length > 0 ? (
                <ul>
                  {xs.map(({ t, mae }) => {
                    const area = areaPorId(t.area || mae?.area);
                    return (
                      <li
                        key={t.id}
                        data-id={t.id}
                        data-saindo={p.saindo.has(t.id) ? '' : undefined}
                        style={
                          area &&
                          ({
                            '--ln-forte': tonsDaArea(area.cor, modo, tema.cores.superficie).forte,
                          } as CSSProperties)
                        }
                        {...pegar(t)}
                      >
                        {t.filhos?.length ? (
                          <GlifoStatus s={t.status} />
                        ) : (
                          <button
                            type="button"
                            aria-label={`Concluir ${t.titulo}`}
                            onClick={() => p.c.mudar(t.id, { status: 'done' })}
                          >
                            <GlifoStatus s={p.saindo.has(t.id) ? 'done' : t.status} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="ln-abrir"
                          lang="pt-BR"
                          onClick={() => p.c.abrir(t.id)}
                        >
                          {t.titulo} {area && <IcArea a={area} tam={13} />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                !eventos.length && <span className="in-livre">livre</span>
              )}
            </section>
          );
        })}
      </div>
      {de === 0 && d.semDia.length > 0 && (
        <Secao titulo="Nesta semana, sem dia" n={d.semDia.length}>
          <Linhas xs={d.semDia} p={p} rotulo="Nesta semana, sem dia" />
        </Secao>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ Tempo livre */
const MAX_TEMPO = 8;
function Tempo({ p, gostos }: { p: P; gostos?: LigarGostos }) {
  const [min, setMin] = useState<number | null>(null);
  const [outro, setOutro] = useState(false);
  const cabem = p.d.sugestoes
    .filter(({ t }) => min == null || ehRapida(t, min))
    .slice(0, MAX_TEMPO);
  const tarefas = cabem.length ? (
    <Linhas xs={cabem} p={p} rotulo="Tarefas que cabem" fim={(t) => <MaisHoje t={t} p={p} />} />
  ) : (
    <Nada>
      {min == null
        ? 'Todas as tarefas abertas já têm um dia.'
        : 'Nenhuma tarefa com estimativa cabe nesse tempo.'}
    </Nada>
  );
  const opcao = (v: number | null, texto: string) => (
    <button
      key={texto}
      type="button"
      aria-pressed={min === v && !outro}
      onClick={() => {
        setOutro(false);
        setMin(min === v ? null : v);
      }}
    >
      {texto}
    </button>
  );
  return (
    <>
      <div className="in-tempos" role="group" aria-label="Quanto tempo você tem">
        {opcao(null, 'Qualquer')}
        {[15, 30, 60].map((v) => opcao(v, duracao(v)))}
        {outro ? (
          <label>
            <input
              autoFocus
              inputMode="numeric"
              aria-label="Minutos"
              placeholder="45"
              onChange={(e) => {
                const n = parseInt(e.target.value, 10);
                setMin(n > 0 ? n : null);
              }}
            />
            min
          </label>
        ) : (
          <button
            type="button"
            aria-label="Outro tempo"
            title="Outro tempo"
            onClick={() => {
              setOutro(true);
              setMin(null);
            }}
          >
            <Icone nome="plus" tamanho={15} />
          </button>
        )}
      </div>
      {gostos ? (
        <div className="pm-lado-a-lado">
          <div className="pm-duas">
            <PraMim
              {...gostos}
              celular={p.celular}
              min={min}
              linhas={p.linhas}
              avisar={p.avisar}
              tarefa={(t) => <Linhas xs={[{ t }]} p={p} rotulo={t.titulo} />}
            />
            <Secao titulo="Tarefas">{tarefas}</Secao>
          </div>
        </div>
      ) : (
        tarefas
      )}
    </>
  );
}

/* ------------------------------------------------------------------ a tela */
export function Inicio({ larg, linhas, acoes, extras, forma, prefs, noTopo, gostos }: PropsInicio) {
  // Ao entrar no Início, sempre em Hoje.
  const [parte, setParte] = useState<Parte>('hoje');
  // Aberto pelo aviso de uma tarefa: já com ela.
  const [inicial] = useState(() => pegarTarefa() ?? undefined);
  const a = useAcoesLinha({ larg, tarefas: linhas, acoes, extras, inicial });
  const celular = larg === 'celular';
  const d = useMemo(() => montarInicio(linhas), [linhas]);

  const [saindo, setSaindo] = useState<Set<string>>(() => new Set());
  const mudar: Mudar = (id, campo) => {
    // Em Replanejar e em Feitas a linha não sai da lista: muda na hora.
    if (campo.status !== 'done' || parte === 'replanejar' || parte === 'feitas')
      return acoes.mudar(id, campo);
    setSaindo((s) => new Set(s).add(id));
    setTimeout(() => {
      acoes.mudar(id, campo);
      setSaindo((s) => {
        const n = new Set(s);
        n.delete(id);
        return n;
      });
    }, SAIDA);
    const antes = acharTarefa(linhas, id)?.t.status ?? 'todo';
    a.avisar('Concluída', () => acoes.mudar(id, { status: antes }));
  };
  a.useTeclasDaLista(mudar);
  const planejar = (id: string, plano: Plano | undefined) => acoes.mudar(id, { plano });
  const c: Ctx = {
    larg,
    prefs,
    mudar,
    abertos: a.abertos,
    alternar: a.alternar,
    data: 'prazo',
    abrir: a.abrir,
    aberta: a.aberta,
    cols: new Set(COLUNAS_PADRAO),
    sel: new Set(),
    selecionando: false,
    selHover: false,
    alternarSel: () => {},
    abrirMenu: a.abrirMenu,
    menuEm: a.menu?.id,
    subEm: a.subEm,
    subFim: false,
    addSub: acoes.addSub,
    mover: acoes.mover,
    fecharSub: () => a.setSubEm(null),
  };
  const p: P = {
    d,
    c,
    linhas,
    celular,
    ancora: a.ancora,
    criar: acoes.criar,
    saindo,
    planejar,
    avisar: a.avisar,
    mover: (t, dia) => {
      planejar(t.id, { dia });
      a.avisar(dia === 0 ? 'Entrou no plano de hoje' : `Foi para ${nomeDia(dia)}`, () =>
        planejar(t.id, t.plano),
      );
    },
  };
  const n = d.replanejar.length;
  const rotulo = ([v, nome, icone]: (typeof PARTES)[number]) => {
    const conta = v === 'replanejar' && n > 0 && n;
    return celular ? (
      <span className="in-aba">
        <Icone nome={icone} tamanho={18} />
        {conta && <small>{conta}</small>}
        <span className={v === parte ? 'in-aba-nome' : 'geg-oculto'}>{nome}</span>
      </span>
    ) : (
      <span className="in-aba">
        {nome}
        {conta && <span className="seletor-n">{conta}</span>}
      </span>
    );
  };
  const recuo = prefs.status === 'compacto' && prefs.posCompacto === 'inicio' ? 52 : 22;
  return (
    <div
      ref={a.raiz}
      className="tela in"
      data-larg={larg}
      data-detalhe={a.achada ? forma : undefined}
      style={{ '--recuo-titulo': `${recuo}px` } as CSSProperties}
    >
      <div className="tela-princ">
        <header className="in-topo">
          <h2>{dataLonga(0)}</h2>
          <Abas
            rotulo="Partes do Início"
            valor={parte}
            aoMudar={(v) => setParte(v as Parte)}
            // O DS tipa o rótulo como texto, mas aceita conteúdo (DESIGN_FEEDBACK).
            abas={PARTES.map((x) => ({ valor: x[0], rotulo: rotulo(x) as unknown as string }))}
          />
        </header>
        <div className="tela-lista in-corpo" key={parte}>
          {parte === 'hoje' && noTopo}
          {parte === 'hoje' && <Hoje key={diaAbs(0)} p={p} />}
          {parte === 'semana' && <Semana p={p} />}
          {parte === 'replanejar' && <Replanejar p={p} />}
          {parte === 'tempo' && <Tempo p={p} gostos={gostos} />}
          {parte === 'feitas' &&
            (d.feitas.length ? (
              <Linhas xs={d.feitas} p={p} rotulo="Feitas hoje" />
            ) : (
              <Nada>Nada concluído ainda.</Nada>
            ))}
        </div>
      </div>
      <RecipienteDetalhe
        forma={forma}
        aberto={!!a.achada}
        fechar={a.fechar}
        rotulo={a.achada?.t.titulo ?? ''}
        ancora={a.ancora}
        voltar="Início"
      >
        {a.achada && (
          <Detalhe
            t={a.achada.t}
            mae={a.achada.mae}
            tarefas={linhas}
            acoes={acoes}
            abrir={a.abrir}
            fechar={a.fechar}
            celular={celular}
            forma={forma}
            cor={prefs.fazendo}
          />
        )}
      </RecipienteDetalhe>
      {a.camadas()}
    </div>
  );
}
