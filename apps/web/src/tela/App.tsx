import {
  cloneElement,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Botao, Caixa, Dica, Icone, useGeg } from '@geg-labs/react';
import { createPortal } from 'react-dom';
import {
  COLUNAS_PADRAO,
  Controles,
  type Anim,
  type Coluna,
  type EstadoControles,
  type OpcoesInteracao,
} from './controles';
import {
  SEM_FILTRO,
  VISOES,
  herdar,
  montar,
  nFiltros,
  rotuloFechada,
  MESES,
  rotuloPrazo,
  type Bloco,
  type ConfigPrincipais,
  type Linha,
  type Visao,
} from './visoes';
import { BotaoNova, Criar, type FormaAdd, type ModoCriar } from './criar';
import {
  areaPorId,
  maeDe,
  percorrer,
  progDe,
  rotuloTempo,
  statusDe,
  type Area,
  type Prioridade,
  type Status,
  type Tarefa,
} from './dados';
import { tonsDaArea } from './areas';
import {
  AtalhosStatus,
  SeletorStatus,
  StatusDerivado,
  pendente,
  rotuloStatus,
  type EstiloStatus,
} from './status';
import { SeletorPrio, type EstiloPrio } from './prioridade';
import { IndicadorProg, type CorProg, type EstiloBarra, type NumProg } from './progresso';
import { Ic, IconeDeArea, IconeEngrenagem, type EstiloIcone } from './icones';
import {
  Detalhe,
  RecipienteDetalhe,
  acharTarefa,
  adicionarSub,
  aplicar,
  remover,
  type Acoes,
  type FormaDetalhe,
  type FormaDetalheCel,
} from './detalhe';
import { BarraLote, escolhidas, mover, type AplicarLote } from './lote';
import { Aparelho, type Destino } from './app-shell';
import { Inicio, type PropsInicio } from './inicio/inicio';
import { diaRel, expandir, hojeIso, recolher, rotuloRegra } from './repeticao';
import { Configuracoes, type Config, type PropsAmostra } from './configuracoes';
import {
  MenuLinha,
  NovaSub,
  clonar,
  inserirApos,
  localizar,
  reinserir,
  rotuloPlanoAcao,
  useSegurar,
  type AcoesMenu,
  type AlvoMenu,
  type Local,
  type ModoMenu,
} from './menu-linha';

export type Largura = 'celular' | 'desktop';

type CorFazendo = 'marca' | 'ambar' | 'neutro';
type Destaque = 'nenhum' | 'fundo';
type Cabecalhos = 'ocultos' | 'visiveis';
type FundoConcluida = 'nenhum' | 'neutro' | 'verde';
type PosCompacto = 'inicio' | 'fim';

type Prefs = {
  prio: EstiloPrio;
  status: EstiloStatus;
  destaque: Destaque;
  fazendo: CorFazendo;
  icone: EstiloIcone;
  posCompacto: PosCompacto;
  barra: EstiloBarra;
  numero: NumProg;
  corProg: CorProg;
  fundoOk: FundoConcluida;
  cabecalhos: Cabecalhos;
  anim: Anim;
  /** Ao trocar de tela na navegação. */
  nav?: 'suave' | 'cobrinha';
  /** Destaque da tela atual na navegação (acessibilidade). */
  navFundo?: 'cor' | 'fundo';
};

/** Dica rica da área (a Dica do DS só aceita texto): nome na cor da área e, se houver, o objetivo do mês.
Abre ao passar o mouse ou focar; Esc fecha. Proposta ao DS: Dica com conteúdo (DESIGN_FEEDBACK). */
function DicaArea({
  a,
  cor,
  objetivo,
  estilo,
  children,
}: {
  a: Area;
  cor: { texto: string; forte: string; suave: string };
  objetivo?: string;
  estilo: EstiloIcone;
  children: ReactElement<Record<string, unknown>>;
}) {
  const [v, setV] = useState(false);
  const id = useId();
  useEffect(() => {
    if (!v) return;
    const t = (e: KeyboardEvent) => e.key === 'Escape' && setV(false);
    document.addEventListener('keydown', t);
    return () => document.removeEventListener('keydown', t);
  }, [v]);
  return (
    <span
      className="dica-area-ancora"
      onMouseEnter={() => setV(true)}
      onMouseLeave={() => setV(false)}
      onFocus={() => setV(true)}
      onBlur={() => setV(false)}
    >
      {cloneElement(children, { 'aria-describedby': v ? id : undefined })}
      {v && (
        <span
          role="tooltip"
          id={id}
          className="dica-area"
          data-objetivo={objetivo ? '' : undefined}
        >
          <span className="dica-area-nome" style={{ color: cor.texto }}>
            <span className="dica-area-icone" style={{ color: cor.forte }}>
              <IconeDeArea nome={a.icone} tamanho={14} estilo={estilo} />
            </span>
            {a.nome}
          </span>
          {objetivo && (
            <span className="dica-area-obj">
              <span className="dica-area-rotulo">Objetivo do mês</span>
              <b>{objetivo}</b>
            </span>
          )}
        </span>
      )}
    </span>
  );
}

/** Ícone da área. Tarefa de um objetivo mensal: ícone menor num círculo no tom suave da área; a dica diz qual. */
function IconeArea({ a, objetivo, estilo }: { a?: Area; objetivo?: string; estilo: EstiloIcone }) {
  const { modo, tema } = useGeg();
  if (!a) return <span className="ln-area" />;
  const t = tonsDaArea(a.cor, modo, tema.cores.superficie);
  const texto = objetivo ? `${a.nome} · objetivo do mês: ${objetivo}` : a.nome;
  const estiloSpan = {
    color: t.forte,
    background: objetivo ? t.suave : undefined,
    '--recorte': objetivo ? t.suave : undefined,
  } as CSSProperties;
  return (
    <DicaArea a={a} cor={t} objetivo={objetivo} estilo={estilo}>
      <span className="ln-area" data-circulo={objetivo ? '' : undefined} style={estiloSpan}>
        <IconeDeArea nome={a.icone} tamanho={objetivo ? 13 : 17} estilo={estilo} />
        <span className="geg-oculto">{texto}</span>
      </span>
    </DicaArea>
  );
}

function NomeArea({ a }: { a?: Area }) {
  const { modo, tema } = useGeg();
  if (!a) return <span className="ln-area-nome" />;
  return (
    <span
      className="ln-area-nome"
      aria-hidden="true"
      style={{ color: tonsDaArea(a.cor, modo, tema.cores.superficie).texto }}
    >
      {a.nome}
    </span>
  );
}

type Mudar = (id: string, campo: Partial<Tarefa>) => void;
type Ctx = {
  larg: Largura;
  prefs: Prefs;
  mudar: Mudar;
  abertos: Set<string>;
  alternar: (id: string) => void;
  data?: 'prazo' | 'fechada';
  abrir: (id: string) => void;
  aberta: string | null;
  nova?: string | null;
  /** 8c: menu da linha e subtarefa no fim da lista. */
  /** Colunas visíveis no computador. */ cols: Set<Coluna>;
  /** 8d: seleção em lote. */ sel: Set<string>;
  selecionando: boolean;
  selHover: boolean;
  alternarSel: (id: string, intervalo: boolean) => void;
  abrirMenu: (id: string, linha: HTMLElement, x?: number, y?: number, teclado?: boolean) => void;
  menuEm?: string;
  /** Atalhos da linha ao apontar; `false` tira (a linha tem outros). */ atalhos?: false;
  subEm: string | null;
  subFim: boolean;
  addSub: (paiId: string, titulo: string) => void;
  fecharSub: () => void;
};

/** Data da linha: prazo (visualização Prazos ou ordem por prazo) ou conclusão (Concluídas). */
function DataLinha({ t, mae, tipo }: { t: Tarefa; mae?: Tarefa; tipo: 'prazo' | 'fechada' }) {
  const d = tipo === 'prazo' ? (t.prazo ?? mae?.prazo) : t.fechada;
  if (d == null) return <span className="ln-data" />;
  const txt = tipo === 'prazo' ? rotuloPrazo(d) : rotuloFechada(d);
  return (
    <span
      className="ln-data"
      data-tom={
        tipo === 'prazo' && d < 0 ? 'atraso' : tipo === 'prazo' && d === 0 ? 'hoje' : undefined
      }
    >
      {txt}
    </span>
  );
}

/** Tarefa que repete: ícone de repetição e o dia desta vez (vermelho se atrasada). */
/** Marca de tarefa que repete: ícone + o dia desta vez (vermelho se for prazo e já passou). */
function MarcaVez({ t }: { t: Tarefa }) {
  const r = t.repete!;
  const v = t.vez;
  const d = v ? diaRel(v.dia) : undefined;
  const atrasada = d != null && d < 0 && t.status === 'todo' && r.dateRole === 'deadline';
  const texto = !v
    ? ''
    : t.status === 'todo'
      ? rotuloPrazo(d!)
      : `vez de ${Number(v.dia.slice(8))} ${MESES[Number(v.dia.slice(5, 7)) - 1]}`;
  return (
    <span
      className="ln-vez"
      data-atrasada={atrasada ? '' : undefined}
      title={rotuloRegra(r)}
      aria-label={`Repete: ${rotuloRegra(r)}${texto ? `; esta vez: ${texto}` : ''}`}
    >
      <Ic nome="repetir" tamanho={12} />
      {texto && <span>{texto}</span>}
    </span>
  );
}

/** O recuo para de crescer no 4º nível; daí em diante a linha diz em que nível está. */
const RECUO_MAX = 3;
const recuo = (nivel: number) => Math.min(nivel, RECUO_MAX);

function No({ l, nivel, c }: { l: Linha; nivel: number; c: Ctx }) {
  const { t, mae, contexto } = l;
  const { larg, prefs, mudar, abertos, alternar } = c;
  const area = areaPorId(t.area);
  const { modo, tema } = useGeg();
  const tons = area ? tonsDaArea(area.cor, modo, tema.cores.superficie) : undefined;
  const prog = progDe(t);
  const temFilhos = !!t.filhos?.length;
  const aberto = temFilhos && abertos.has(t.id) !== !!contexto;
  const filhos: Linha[] = l.filhos ?? (t.filhos ?? []).map((f) => ({ t: f, mae: maeDe(t, mae) }));
  const data = c.data && <DataLinha t={t} mae={mae} tipo={c.data} />;
  const ctx = contexto ? (
    <span className="ln-ctx">
      {l.filhos!.length} de {t.filhos!.length} subtarefas
    </span>
  ) : null;
  const refMae =
    mae && nivel === 0 ? (
      <span className="ln-mae" title={mae.titulo}>
        em {mae.titulo}
      </span>
    ) : null;
  const s = statusDe(t);
  const vez = t.repete && <MarcaVez t={t} />;
  const fundo = nivel > RECUO_MAX && (
    <span className="ln-nivel" title={`${nivel + 1}º nível`} aria-label={`${nivel + 1}º nível`}>
      ↳{nivel + 1}
    </span>
  );
  const status = temFilhos ? (
    <StatusDerivado s={s} titulo={t.titulo} curta={larg === 'celular'} estilo={prefs.status} />
  ) : (
    <SeletorStatus
      estilo={prefs.status}
      valor={s}
      titulo={t.titulo}
      curta={larg === 'celular'}
      vez={!!t.vez}
      aoMudar={(x: Status) => mudar(t.id, { status: x })}
    />
  );
  const seg = useSegurar((el) => c.abrirMenu(t.id, el));
  const celular = larg === 'celular';
  /** Mostra a lista de subtarefas: aberta, ou com o campo de nova subtarefa pedido pelo menu. */
  // Na lista plana (subtarefa no nível 0) e nas que repetem não se criam subtarefas.
  const podeSub = !(mae && nivel === 0) && !contexto && !t.repete;
  const lista = aberto || (c.subEm === t.id && podeSub);
  const indicador = (
    <IndicadorProg
      p={prog}
      v={prefs.barra}
      num={prefs.numero}
      cor={prefs.corProg}
      titulo={t.titulo}
      tons={tons}
    />
  );
  return (
    <li className="no">
      <div
        className="ln"
        data-id={t.id}
        data-s={s}
        data-nivel={nivel}
        data-contexto={contexto ? '' : undefined}
        data-aberta={c.aberta === t.id ? '' : undefined}
        data-nova={c.nova === t.id ? '' : undefined}
        data-menu={c.menuEm === t.id ? '' : undefined}
        data-sel={c.sel.has(t.id) ? '' : undefined}
        style={
          {
            '--nivel': recuo(nivel),
            '--ln-hover': tons?.suave,
            '--ln-forte': tons?.forte,
          } as CSSProperties
        }
        data-fechada={!pendente(s) || undefined}
        onClickCapture={(ev) => {
          if (celular && seg.segurou()) {
            ev.stopPropagation();
            ev.preventDefault();
          }
        }}
        onClick={(ev) => {
          const x = ev.target as HTMLElement;
          if (x.closest('input, label, [role=menu], [role=dialog]')) return;
          // selecionando, tocar na linha (ou no título) marca; Ctrl/⌘+clique também, no computador
          if (c.selecionando || (larg === 'desktop' && (ev.metaKey || ev.ctrlKey))) {
            if (!x.closest('.ln-exp, .st-ancora, .ln-prio, .ln-status, .ln-status-c')) {
              ev.preventDefault();
              c.alternarSel(t.id, ev.shiftKey);
            }
            return;
          }
          if (!x.closest('button, [tabindex]')) c.abrir(t.id);
        }}
        onContextMenu={(ev) => {
          ev.preventDefault();
          const tecl = ev.clientX === 0 && ev.clientY === 0;
          c.abrirMenu(
            t.id,
            ev.currentTarget,
            tecl ? undefined : ev.clientX,
            tecl ? undefined : ev.clientY,
            tecl,
          );
        }}
        onKeyDown={(ev) => {
          if (ev.shiftKey && ev.key === 'F10') {
            ev.preventDefault();
            c.abrirMenu(t.id, ev.currentTarget, undefined, undefined, true);
          }
        }}
        {...(celular
          ? {
              onPointerDown: seg.onPointerDown,
              onPointerMove: seg.onPointerMove,
              onPointerUp: seg.onPointerUp,
              onPointerCancel: seg.onPointerCancel,
            }
          : {})}
      >
        {temFilhos ? (
          <button
            type="button"
            className="ln-exp"
            aria-expanded={aberto}
            aria-label={`${aberto ? 'Recolher' : 'Expandir'} subtarefas de ${t.titulo}`}
            onClick={() => alternar(t.id)}
          >
            <Icone nome="chev" tamanho={14} />
          </button>
        ) : (
          <span className="ln-exp" />
        )}
        {prefs.status === 'compacto' && prefs.posCompacto === 'inicio' && (
          <span className="ln-status-c">{status}</span>
        )}
        <span className="ln-marca">
          <IconeArea a={area} objetivo={t.objetivo} estilo={prefs.icone} />
          {(c.selecionando || c.selHover) && (
            <span
              className="ln-caixa"
              onClickCapture={(ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                c.alternarSel(t.id, ev.shiftKey);
              }}
            >
              <Caixa rotulo={`Selecionar ${t.titulo}`} rotuloOculto marcado={c.sel.has(t.id)} />
            </span>
          )}
        </span>
        {larg === 'celular' ? (
          <span className="ln-corpo">
            <span className="ln-titulo">
              {fundo}
              <button
                type="button"
                className="ln-abrir"
                onClick={(ev) => {
                  if (!c.selecionando && !ev.metaKey && !ev.ctrlKey) {
                    ev.stopPropagation();
                    c.abrir(t.id);
                  }
                }}
              >
                {t.titulo}
              </button>
              {ctx}
            </span>
            {(prog || data || refMae || vez) && (
              <span className="ln-meta">
                {vez}
                {prog && indicador}
                {data}
                {refMae}
              </span>
            )}
          </span>
        ) : (
          <span className="ln-titulo">
            {fundo}
            <button
              type="button"
              className="ln-titulo-txt ln-abrir"
              onClick={(ev) => {
                if (!c.selecionando && !ev.metaKey && !ev.ctrlKey) {
                  ev.stopPropagation();
                  c.abrir(t.id);
                }
              }}
            >
              {t.titulo}
            </button>
            {vez}
            {ctx}
            {refMae}
          </span>
        )}
        {larg === 'desktop' && c.cols.has('area') && <NomeArea a={area} />}
        {larg === 'desktop' && c.cols.has('objetivo') && (
          <span className="ln-obj" title={t.objetivo ?? mae?.objetivo}>
            {t.objetivo ?? mae?.objetivo}
          </span>
        )}
        {larg === 'desktop' && c.cols.has('progresso') && (
          <span className="ln-prog">{indicador}</span>
        )}
        {larg === 'desktop' && c.cols.has('tempo') && (
          <span className="ln-tempo">
            {t.tempo ? rotuloTempo(t.tempo) : t.rapida ? 'Rápida' : ''}
          </span>
        )}
        {larg === 'desktop' && c.cols.has('plano') && (
          <span
            className="ln-plano"
            data-tom={t.plano && 'dia' in t.plano && t.plano.dia === 0 ? 'hoje' : undefined}
          >
            {t.plano && <Icone nome="sun" tamanho={12} />}
            {!t.plano
              ? ''
              : 'dia' in t.plano
                ? rotuloPrazo(t.plano.dia)
                : t.plano.semana === 0
                  ? 'Esta semana'
                  : 'Próx. semana'}
          </span>
        )}
        {larg === 'desktop' && data}
        {larg === 'desktop' &&
          c.atalhos !== false &&
          !c.selecionando &&
          !temFilhos &&
          pendente(s) && (
            <AtalhosStatus
              s={s}
              titulo={t.titulo}
              vez={!!t.vez}
              aoMudar={(x) => mudar(t.id, { status: x })}
            />
          )}
        <span className="ln-prio" data-e={prefs.prio}>
          <SeletorPrio
            estilo={prefs.prio}
            valor={t.prio}
            titulo={t.titulo}
            aoMudar={(p: Prioridade) => mudar(t.id, { prio: p })}
          />
        </span>
        {prefs.status === 'pilula' && <span className="ln-status">{status}</span>}
        {prefs.status === 'compacto' && prefs.posCompacto === 'fim' && (
          <span className="ln-status-c ln-status-c--fim">{status}</span>
        )}
      </div>
      {lista && (
        <ul aria-label={`Subtarefas de ${t.titulo}`}>
          {aberto && filhos.map((f) => <No key={f.t.id} l={f} nivel={nivel + 1} c={c} />)}
          {podeSub && (
            <NovaSub
              mae={t}
              nivel={recuo(nivel + 1)}
              abrirJa={c.subEm === t.id}
              fixa={c.subFim && aberto}
              adicionar={(x) => c.addSub(t.id, x)}
              aoFechar={c.fecharSub}
            />
          )}
        </ul>
      )}
    </li>
  );
}

function Lista({ blocos, c }: { blocos: Bloco[]; c: Ctx }) {
  const { larg, prefs } = c;
  return (
    <div
      className="lista"
      data-selecao={c.selecionando ? 'ativa' : c.selHover ? 'hover' : undefined}
      data-larg={larg}
      data-cor={prefs.fazendo}
      data-num={prefs.numero}
      data-destaque={prefs.destaque}
      data-fok={prefs.fundoOk}
      data-status={prefs.status}
    >
      {larg === 'desktop' && prefs.cabecalhos === 'visiveis' && (
        <div className="lista-cab" aria-hidden="true">
          <span className="c-exp" />
          {prefs.status === 'compacto' && prefs.posCompacto === 'inicio' && (
            <span className="c-status-c" />
          )}
          <span className="c-area" />
          <span className="c-titulo">Tarefa</span>
          {c.cols.has('area') && <span className="c-area-nome">Área</span>}
          {c.cols.has('objetivo') && <span className="c-obj">Objetivo</span>}
          {c.cols.has('progresso') && <span className="c-prog">Progresso</span>}
          {c.cols.has('tempo') && <span className="c-tempo">Tempo</span>}
          {c.cols.has('plano') && <span className="c-plano">Planejada</span>}
          {c.data && <span className="c-data">{c.data === 'prazo' ? 'Prazo' : 'Concluída'}</span>}
          <span className="c-prio" data-e={prefs.prio}>
            Prior.
          </span>
          {prefs.status === 'pilula' && <span className="c-status">Status</span>}
          {prefs.status === 'compacto' && prefs.posCompacto === 'fim' && (
            <span className="c-status-c ln-status-c--fim" />
          )}
        </div>
      )}
      {blocos.map((b, i) => (
        <section key={b.titulo ?? i} className="bloco" aria-label={b.titulo}>
          {b.titulo && (
            <h3 className="bloco-tit" data-tom={b.tom}>
              {b.titulo}
              <span>{b.linhas.length}</span>
            </h3>
          )}
          <ul aria-label={b.titulo ?? 'Tarefas'}>
            {b.linhas.map((l) => (
              <No key={l.t.id} l={l} nivel={0} c={c} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Tela: controles + lista, com estado próprio (cada moldura é independente). */
/** Ações a mais da tela (8c): duplicar devolve o id da cópia; restaurar desfaz a exclusão. */
type AcoesTela = {
  duplicar: (id: string) => string | undefined;
  restaurar: (l: Local) => void;
  /** lote: troca a lista inteira (aplicar e desfazer) */ substituir: (
    f: (ts: Tarefa[]) => Tarefa[],
  ) => void;
};
type Aviso = { texto: string; desfazer?: () => void; n: number };

function Tela({
  larg,
  opc,
  prefs,
  tarefas,
  acoes,
  extras,
  forma,
  inicial,
  add,
  subFim,
  caixaHover,
  cols,
  alternarCol,
  abrirConfig,
  principais,
  mudarPrincipais,
}: {
  larg: Largura;
  opc: OpcoesInteracao;
  prefs: Prefs;
  tarefas: Tarefa[];
  acoes: Acoes;
  extras: AcoesTela;
  forma: FormaDetalhe | FormaDetalheCel;
  inicial?: string;
  add: FormaAdd;
  subFim: boolean;
  caixaHover: boolean;
  /** 8e: colunas e engrenagem vêm do app (preferências da conta). */ cols: Set<Coluna>;
  alternarCol: (c: Coluna) => void;
  abrirConfig: () => void;
  /** O que entra em Principais (preferência da conta). */ principais: ConfigPrincipais;
  mudarPrincipais: (c: ConfigPrincipais) => void;
}) {
  const mudar = acoes.mudar;
  const [aberta, setAberta] = useState<string | null>(inicial ?? null);
  const raiz = useRef<HTMLDivElement>(null);
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  useEffect(() => setAncora(raiz.current?.closest<HTMLElement>('.moldura') ?? null), []);
  const fechar = () => {
    const id = aberta;
    setAberta(null);
    if (id)
      requestAnimationFrame(() =>
        raiz.current
          ?.querySelector<HTMLElement>(`[data-id="${id}"] .ln-abrir`)
          ?.focus({ preventScroll: true }),
      );
  };
  const achada = aberta ? acharTarefa(tarefas, aberta) : undefined;
  /** Abrir uma subtarefa mostra a linha dela na lista. */
  const abrir = (id: string) => {
    const a = acharTarefa(tarefas, id);
    if (a?.maes.length) setAbertos((x) => new Set([...x, ...a.maes.map((m) => m.id)]));
    setAberta(id);
  };
  const [e0, setE] = useState<Omit<EstadoControles, 'cfg'>>({
    visao: 'principais',
    filtros: SEM_FILTRO,
    ordem: 'prioridade',
    modo: 'arvore',
  });
  const e: EstadoControles = { ...e0, cfg: principais };
  const [recentes, setRecentes] = useState<Set<string>>(() => new Set());
  const [novas, setNovas] = useState<Set<string>>(() => new Set());
  const [nova, setNova] = useState<string | null>(null);
  const [criando, setCriando] = useState(false);
  const [varias, setVarias] = useState(false);
  // Atalho no computador: N abre a criação (fora de campos de texto).
  useEffect(() => {
    if (larg !== 'desktop') return;
    const k = (ev: KeyboardEvent) => {
      const x = ev.target as HTMLElement;
      if (
        ev.key.toLowerCase() !== 'n' ||
        ev.metaKey ||
        ev.ctrlKey ||
        ev.altKey ||
        x.closest('input, textarea, [contenteditable], [role=dialog]')
      )
        return;
      ev.preventDefault();
      setCriando(true);
    };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [larg]);
  useEffect(() => {
    if (!nova) return;
    const x = setTimeout(() => setNova(null), 1600);
    return () => clearTimeout(x);
  }, [nova]);
  const criar = (t: Tarefa) => {
    acoes.criar(t);
    setNovas((n) => new Set(n).add(t.id));
    setNova(t.id);
    requestAnimationFrame(() =>
      raiz.current?.querySelector(`[data-id="${t.id}"]`)?.scrollIntoView({ block: 'nearest' }),
    );
  };
  const [abertos, setAbertos] = useState<Set<string>>(() => new Set());
  // 8c: menu da linha, campo de subtarefa pedido pelo menu e aviso com desfazer
  const [menu, setMenu] = useState<AlvoMenu | null>(null);
  const [subEm, setSubEm] = useState<string | null>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  useEffect(() => {
    if (!aviso) return;
    const x = setTimeout(() => setAviso(null), 5000);
    return () => clearTimeout(x);
  }, [aviso]);
  const avisar = (texto: string, desfazer?: () => void) =>
    setAviso((a) => ({ texto, desfazer, n: (a?.n ?? 0) + 1 }));
  const modoMenu: ModoMenu = larg === 'desktop' ? 'cursor' : 'junto';
  const abrirMenu = (
    id: string,
    linha: HTMLElement,
    cx?: number,
    cy?: number,
    teclado?: boolean,
  ) => {
    if (!ancora) return;
    const m = ancora.getBoundingClientRect();
    const lr = linha.getBoundingClientRect();
    const ox = m.left + ancora.clientLeft,
      oy = m.top + ancora.clientTop;
    // celular: abaixo da tarefa; acima se embaixo não couber o menu (~300 px)
    const lado =
      m.bottom - lr.bottom < 300 && lr.top - m.top > m.bottom - lr.bottom ? 'cima' : 'baixo';
    const x = modoMenu === 'cursor' ? (cx ?? lr.left + 48) - ox : lr.left + 6 - ox;
    const y =
      modoMenu === 'cursor'
        ? (cy ?? lr.bottom) - oy
        : lado === 'cima'
          ? lr.top - oy
          : lr.bottom - oy;
    setMenu({ id, x, y, linha, teclado, lado: modoMenu === 'junto' ? lado : undefined });
  };
  const fecharMenu = () => {
    const id = menu?.id;
    setMenu(null);
    if (id)
      requestAnimationFrame(() => {
        if (
          !raiz.current?.contains(document.activeElement) ||
          document.activeElement === document.body
        )
          raiz.current
            ?.querySelector<HTMLElement>(`[data-id="${id}"] .ln-abrir`)
            ?.focus({ preventScroll: true });
      });
  };
  const acoesMenu: AcoesMenu = {
    addSub: (id) => {
      setAbertos((x) => new Set(x).add(id));
      setSubEm(id);
    },
    duplicar: (id) => {
      const nid = extras.duplicar(id);
      if (!nid) return;
      setNovas((n) => new Set(n).add(nid));
      setNova(nid);
      requestAnimationFrame(() =>
        raiz.current?.querySelector(`[data-id="${nid}"]`)?.scrollIntoView({ block: 'nearest' }),
      );
      avisar('Tarefa duplicada', () => acoes.excluir(nid));
    },
    abrir: (id) => abrir(id),
    pular: (id) => {
      acoes.mudar(id, { status: 'cancelled', fechada: 0 });
      avisar('Vez pulada', () => acoes.mudar(id, { status: 'todo', fechada: undefined }));
    },
    encerrar: (id) => {
      const r = acharTarefa(tarefas, id)?.t.repete;
      if (!r) return;
      acoes.mudar(id, { repete: { ...r, until: hojeIso() } });
      avisar('Repetição encerrada', () => acoes.mudar(id, { repete: r }));
    },
    excluir: (id) => {
      const l = localizar(tarefas, id);
      if (!l) return;
      if (aberta === id || achada?.maes.some((m) => m.id === id)) setAberta(null);
      acoes.excluir(id);
      const dentro = percorrer(l.t.filhos ?? []).length;
      avisar(
        dentro
          ? `Tarefa e ${dentro} subtarefa${dentro === 1 ? '' : 's'} excluídas`
          : 'Tarefa excluída',
        () => extras.restaurar(l),
      );
    },
  };
  const alvoMenu = menu ? acharTarefa(tarefas, menu.id) : undefined;

  // 8d: seleção em lote
  const [sel, setSel] = useState<Set<string>>(() => new Set());
  const [selAtiva, setSelAtiva] = useState(false);
  const ancoraSel = useRef<string | null>(null);
  const selecionando = selAtiva || sel.size > 0;
  const selHover = larg === 'desktop' && caixaHover;
  const sairSel = () => {
    setSel(new Set());
    setSelAtiva(false);
    ancoraSel.current = null;
  };
  const visiveis = () =>
    [...(raiz.current?.querySelectorAll<HTMLElement>('.lista .ln[data-id]') ?? [])].map(
      (x) => x.dataset.id!,
    );
  const alternarSel = (id: string, intervalo: boolean) => {
    setSelAtiva(true);
    const v = visiveis(),
      i = v.indexOf(ancoraSel.current ?? ''),
      j = v.indexOf(id);
    setSel((a) => {
      const n = new Set(a);
      if (intervalo && i >= 0 && j >= 0)
        for (const x of v.slice(Math.min(i, j), Math.max(i, j) + 1)) n.add(x);
      else if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
    ancoraSel.current = id;
  };
  useEffect(() => {
    if (!selecionando) return;
    const k = (ev: KeyboardEvent) => {
      if (
        ev.key === 'Escape' &&
        !menu &&
        !(ev.target as HTMLElement).closest('[role=dialog], .painel, input')
      )
        sairSel();
    };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  });
  const lote = escolhidas(tarefas, sel);
  /** Aplica a mudança às selecionadas e avisa, com desfazer (volta a lista de antes). */
  const emLote = (texto: string, f: (ts: Tarefa[]) => Tarefa[]) => {
    const antes = tarefas;
    extras.substituir(f);
    avisar(texto, () => extras.substituir(() => antes));
  };
  const nSel = (n: number) => (n === 1 ? '1 tarefa' : `${n} tarefas`);
  const ap: AplicarLote = {
    plano: (p) => {
      // A data de uma vez vem da repetição: planejar em lote não mexe nelas.
      const ps = lote.filter((x) => !x.t.vez);
      const fora = lote.length - ps.length;
      emLote(
        `${nSel(ps.length)} · ${rotuloPlanoAcao(p).toLowerCase()}${fora ? ` · ${fora} repetida${fora === 1 ? '' : 's'} ficou como estava` : ''}`,
        (ts) => ps.reduce((r, x) => aplicar(r, x.t.id, { plano: p }), ts),
      );
    },
    status: (st) => {
      const fs = lote.filter((x) => !x.t.filhos?.length);
      if (!pendente(st)) setRecentes((r) => new Set([...r, ...fs.map((x) => x.t.id)]));
      emLote(`${nSel(fs.length)} · ${rotuloStatus(st).toLowerCase()}`, (ts) =>
        fs.reduce((r, x) => aplicar(r, x.t.id, { status: st }), ts),
      );
    },
    prio: (pr) =>
      emLote(`${nSel(lote.length)} · ${pr == null ? 'sem prioridade' : `prioridade ${pr}`}`, (ts) =>
        lote.reduce((r, x) => aplicar(r, x.t.id, { prio: pr }), ts),
      ),
    area: (a) => {
      const tp = lote.filter((x) => !x.mae);
      emLote(`${nSel(tp.length)} · ${a ? areaPorId(a)?.nome : 'sem área'}`, (ts) =>
        tp.reduce((r, x) => aplicar(r, x.t.id, { area: a }), ts),
      );
    },
    mover: (maeId) => {
      const r = mover(
        tarefas,
        lote.map((x) => x.t.id),
        maeId,
      );
      if (maeId) setAbertos((x) => new Set(x).add(maeId));
      const destino = maeId ? `em ${acharTarefa(tarefas, maeId)?.t.titulo}` : 'no primeiro nível';
      emLote(
        `${nSel(r.movidas)} ${destino}${r.puladas ? ` · ${r.puladas} ficou como estava` : ''}`,
        () => r.ts,
      );
    },
    excluir: () => {
      const ids = new Set(
        lote.filter((x) => !x.maes.some((m) => sel.has(m.id))).map((x) => x.t.id),
      );
      if (aberta && (ids.has(aberta) || achada?.maes.some((m) => ids.has(m.id)))) setAberta(null);
      emLote(`${nSel(ids.size)} excluída${ids.size === 1 ? '' : 's'}`, (ts) =>
        [...ids].reduce((r, id) => remover(r, id), ts),
      );
      sairSel();
    },
  };
  acoesMenu.selecionar = (id) => {
    setSelAtiva(true);
    setSel(new Set([id]));
    ancoraSel.current = id;
  };
  const alternar = (id: string) =>
    setAbertos((a) => {
      const n = new Set(a);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const mudarE = (m: Partial<EstadoControles>) => {
    if (m.visao && m.visao !== e.visao) {
      setRecentes(new Set());
      setNovas(new Set());
      setAbertos(new Set());
    }
    const { cfg, ...resto } = m;
    if (cfg) mudarPrincipais(cfg);
    setE((x) => ({ ...x, ...resto }));
  };
  const mudarT: Mudar = (id, campo) => {
    if (campo.status && !pendente(campo.status)) setRecentes((r) => new Set(r).add(id));
    mudar(id, campo);
  };
  const { blocos, total } = montar(tarefas, { ...e, recentes, novas });
  const her = herdar(e);
  const podeCriar = e.visao !== 'concluidas';
  const celular = larg === 'celular';
  /** Onde a criação abre. Na barra, segue a configuração das opções (junto do botão ou folha). */
  const modo: ModoCriar =
    add === 'barra'
      ? celular && opc.folhas === 'folha'
        ? 'folha'
        : 'pop'
      : celular
        ? 'folha'
        : 'linha';
  const criacao = podeCriar && (
    <Criar
      key={`${e.visao}|${JSON.stringify(e.filtros)}`}
      celular={celular}
      her={her}
      tarefas={tarefas}
      criar={criar}
      ancora={ancora}
      base={celular && opc.pos === 'base'}
      forma={add}
      modo={modo}
      aberto={criando}
      setAberto={setCriando}
      varias={varias}
      setVarias={setVarias}
    />
  );
  const fim = add === 'linha-fim';
  const data =
    e.visao === 'concluidas'
      ? 'fechada'
      : e.visao === 'prazos' || e.ordem === 'prazo' || (larg === 'desktop' && cols.has('prazo'))
        ? 'prazo'
        : undefined;
  const filtrado = nFiltros(e.filtros) > 0 || !!e.filtros.busca;
  const contagens = Object.fromEntries(
    VISOES.map((v) => [
      v.valor,
      montar(tarefas, { ...e, visao: v.valor, filtros: SEM_FILTRO, recentes: new Set() }).total,
    ]),
  ) as Record<Visao, number>;
  const base = larg === 'celular' && opc.pos === 'base';
  const botaoSel = !celular && (
    <Botao
      variante="fantasma"
      neutro
      tamanho="pequeno"
      icone="check"
      className="lt-gatilho"
      aria-pressed={selecionando}
      aoPressionar={() => (selecionando ? sairSel() : setSelAtiva(true))}
    >
      {selecionando ? 'Cancelar' : 'Selecionar'}
    </Botao>
  );
  const controles = (
    <Controles
      larg={larg}
      e={e}
      mudar={mudarE}
      contagens={contagens}
      tarefas={tarefas}
      opc={opc}
      colunas={{ sel: cols, alternar: alternarCol }}
      extra={
        <>
          {botaoSel}
          {add === 'barra' && podeCriar && (
            <span className="geg-menu-ancora cr-ancora">
              <BotaoNova
                celular={larg === 'celular'}
                aberto={criando}
                aoPressionar={() => setCriando(!criando)}
              />
              {modo === 'pop' && criacao}
            </span>
          )}
          <Dica texto="Configurações da tabela">
            <button
              type="button"
              className="geg-botao-icone tela-config"
              aria-label="Configurações da tabela"
              onClick={abrirConfig}
            >
              <IconeEngrenagem />
            </button>
          </Dica>
        </>
      }
    />
  );
  const detalhe = (
    <RecipienteDetalhe
      forma={forma}
      aberto={!!achada}
      fechar={fechar}
      rotulo={achada?.t.titulo ?? ''}
      ancora={ancora}
    >
      {achada && (
        <Detalhe
          t={achada.t}
          mae={achada.mae}
          tarefas={tarefas}
          acoes={{ ...acoes, mudar: mudarT }}
          abrir={abrir}
          fechar={fechar}
          celular={larg === 'celular'}
          forma={forma}
          cor={prefs.fazendo}
        />
      )}
    </RecipienteDetalhe>
  );
  const recuo = prefs.status === 'compacto' && prefs.posCompacto === 'inicio' ? 52 : 22;
  return (
    <div
      ref={raiz}
      className="tela"
      data-lote={selecionando ? '' : undefined}
      data-detalhe={achada ? forma : undefined}
      style={{ '--recuo-titulo': `${recuo}px` } as CSSProperties}
    >
      <div className="tela-princ" data-pos={base ? 'base' : undefined}>
        {!base && controles}
        <div className="tela-lista">
          {total === 0 ? (
            <p className="vazio">
              {filtrado ? 'Nenhuma tarefa com esses filtros.' : 'Nenhuma tarefa aqui.'}
              {filtrado && (
                <button type="button" onClick={() => mudarE({ filtros: SEM_FILTRO })}>
                  Limpar filtros
                </button>
              )}
            </p>
          ) : (
            <Lista
              blocos={blocos}
              c={{
                larg,
                prefs,
                mudar: mudarT,
                abertos,
                alternar,
                data,
                abrir,
                aberta,
                nova,
                cols,
                sel,
                selecionando,
                selHover,
                alternarSel,
                abrirMenu,
                menuEm: menu?.id,
                subEm,
                subFim,
                addSub: acoes.addSub,
                fecharSub: () => setSubEm(null),
              }}
            />
          )}
          {fim && !selecionando && criacao}
        </div>
        {base && controles}
      </div>
      {celular && !fim && modo === 'folha' && !achada && !selecionando && criacao}
      {detalhe}
      {menu && alvoMenu && ancora && (
        <MenuLinha
          alvo={menu}
          t={alvoMenu.t}
          modo={modoMenu}
          ancora={ancora}
          acoes={acoesMenu}
          fechar={fecharMenu}
        />
      )}
      {selecionando && ancora && (
        <BarraLote
          sel={lote}
          tarefas={tarefas}
          total={visiveis().length || total}
          celular={celular}
          base={base}
          ancora={ancora}
          ap={ap}
          todas={() => setSel(new Set(visiveis()))}
          sair={sairSel}
        />
      )}
      {aviso &&
        ancora &&
        createPortal(
          <div
            key={aviso.n}
            className="aviso-acao"
            role="status"
            data-base={base ? '' : undefined}
            data-lote={selecionando ? '' : undefined}
          >
            <span>{aviso.texto}</span>
            {aviso.desfazer && (
              <Botao
                variante="fantasma"
                tamanho="pequeno"
                aoPressionar={() => {
                  aviso.desfazer!();
                  setAviso(null);
                }}
              >
                Desfazer
              </Botao>
            )}
          </div>,
          ancora,
        )}
    </div>
  );
}

/* ------------------------------------------------------------------ 8e: amostras das Configurações */
const sub = (id: string, titulo: string, status: Status): Tarefa => ({
  id,
  titulo,
  area: 'amostra-organizacao',
  prio: null,
  status,
});
const AMOSTRAS: Record<PropsAmostra['tipo'], Tarefa> = {
  prio: {
    id: 'am-prio',
    titulo: 'Orçamento do mês',
    area: 'amostra-financas',
    prio: 1,
    status: 'todo',
  },
  fazendo: {
    id: 'am-faz',
    titulo: 'Gravar aula 3',
    area: 'amostra-projetos',
    prio: 2,
    status: 'doing',
  },
  feita: {
    id: 'am-ok',
    titulo: 'Marcar dentista',
    area: 'amostra-saude',
    prio: 3,
    status: 'done',
    fechada: 0,
  },
  area: {
    id: 'am-area',
    titulo: 'Ligar para a avó',
    area: 'amostra-pessoas',
    prio: 2,
    status: 'todo',
  },
  prog: {
    id: 'am-prog',
    titulo: 'Mudança',
    area: 'amostra-organizacao',
    prio: 1,
    status: 'todo',
    filhos: [
      sub('am-p1', 'Caixas', 'done'),
      sub('am-p2', 'Transportadora', 'done'),
      sub('am-p3', 'Endereço novo', 'todo'),
      sub('am-p4', 'Internet', 'todo'),
      sub('am-p5', 'Limpeza', 'todo'),
    ],
  },
  mae: {
    id: 'am-mae',
    titulo: 'Mudança',
    area: 'amostra-organizacao',
    prio: 1,
    status: 'todo',
    filhos: [sub('am-m1', 'Transportadora', 'done'), sub('am-m2', 'Endereço novo', 'todo')],
  },
  colunas: {
    id: 'am-col',
    titulo: 'Estudar para a prova',
    area: 'amostra-estudos',
    prio: 1,
    status: 'doing',
    objetivo: 'Passar em cálculo',
    tempo: { n: 2, un: 'h' },
    plano: { dia: 0 },
    prazo: 3,
    filhos: [sub('am-c1', 'Lista 1', 'done'), sub('am-c2', 'Lista 2', 'todo')],
  },
};
const nada = () => {};
/** A própria linha da tabela, sem interação, com as preferências da opção. */
function Amostra({ tipo, prefs, subFim = false, hover = false, cols }: PropsAmostra) {
  const t = AMOSTRAS[tipo];
  const desktop = tipo === 'colunas';
  const c: Ctx = {
    larg: desktop ? 'desktop' : 'celular',
    prefs: prefs as Prefs,
    mudar: nada,
    abertos: new Set(tipo === 'mae' ? [t.id] : []),
    alternar: nada,
    data: desktop && cols?.has('prazo') ? 'prazo' : undefined,
    abrir: nada,
    aberta: null,
    cols: cols ?? new Set(COLUNAS_PADRAO),
    sel: new Set(),
    selecionando: hover,
    selHover: false,
    alternarSel: nada,
    abrirMenu: nada,
    subEm: null,
    subFim,
    addSub: nada,
    fecharSub: nada,
  };
  return (
    <div className="amostra" data-tipo={tipo} inert>
      <Lista blocos={[{ linhas: [{ t }] }]} c={c} />
    </div>
  );
}

/** Tela Tarefas + Configurações dentro da navegação, com os dados e as preferências da conta. */
export function App({
  larg,
  tarefas,
  setTarefas,
  cfg,
  mudar,
  principais,
  mudarPrincipais,
  sair,
  areas,
  comInicio,
  exemploInicio,
  mes,
  destinoInicial,
}: {
  larg: Largura;
  tarefas: Tarefa[];
  setTarefas: (f: (ts: Tarefa[]) => Tarefa[]) => void;
  cfg: Config;
  mudar: (m: Partial<Config>) => void;
  principais: ConfigPrincipais;
  mudarPrincipais: (c: ConfigPrincipais) => void;
  sair: () => void;
  /** Gestão das áreas, mostrada nas Configurações. */
  areas: ReactNode;
  /** Início (Hoje e Semana), provisório: as escolhas da rodada seguem em validação na demonstração. */
  comInicio?: boolean;
  /** Só na demonstração: objetivos e agenda de exemplo no Início, até virem da API. */
  exemploInicio?: Pick<PropsInicio, 'objetivos' | 'agenda'>;
  /** Mês, provisório (no app, com dados de exemplo até os objetivos chegarem à API). */
  mes?: ReactNode;
  destinoInicial?: Destino;
}) {
  const prefs = cfg.prefs as Prefs;
  const alternarCol = (x: Coluna) => {
    const n = new Set(cfg.cols);
    if (n.has(x)) n.delete(x);
    else n.add(x);
    mudar({ cols: n });
  };
  // A tela trabalha sobre as linhas (cada tarefa que repete vira as suas vezes); o estado guarda as séries.
  const linhas = useMemo(() => expandir(tarefas), [tarefas]);
  const setLinhas = (f: (ls: Tarefa[]) => Tarefa[]) =>
    setTarefas((ts) => {
      const ls = expandir(ts);
      const n = f(ls);
      return n === ls ? ts : recolher(ts, n);
    });
  const acoes: Acoes = {
    mudar: (id, campo) => setLinhas((ts) => aplicar(ts, id, campo)),
    addSub: (paiId, titulo) => setLinhas((ts) => adicionarSub(ts, paiId, titulo)),
    excluir: (id) => setLinhas((ts) => remover(ts, id)),
    criar: (t) => setLinhas((ts) => [t, ...ts]),
  };
  const extras: AcoesTela = {
    duplicar: (id) => {
      const a = acharTarefa(linhas, id);
      if (!a) return undefined;
      const c = clonar(a.t);
      setLinhas((ts) => inserirApos(ts, id, c));
      return c.id;
    },
    restaurar: (l) => setLinhas((ts) => reinserir(ts, l)),
    substituir: (f) => setLinhas(f),
  };
  const celular = larg === 'celular';
  const opc: OpcoesInteracao = {
    seletor: 'folha',
    filtro: 'etapas',
    ordem: 'menu',
    ...(celular ? { pos: cfg.posC, folhas: cfg.folhasC } : {}),
  };
  const forma: FormaDetalhe | FormaDetalheCel = celular ? 'pagina' : cfg.formaD;
  return (
    <div className="app-raiz" data-anim={prefs.anim}>
      <Aparelho
        larg={larg}
        destinoInicial={destinoInicial}
        transicao={prefs.nav === 'cobrinha' ? 'cobrinha' : 'suave'}
        destaque={prefs.navFundo === 'fundo' ? 'neutro' : 'cor'}
        mes={mes}
        inicio={
          comInicio
            ? (irTarefas) => (
                <Inicio
                  larg={larg}
                  linhas={linhas}
                  acoes={acoes}
                  forma={forma}
                  cor={prefs.fazendo}
                  irTarefas={irTarefas}
                  {...exemploInicio}
                />
              )
            : undefined
        }
        configuracoes={(voltar, escopo, outra, origem) => (
          <Configuracoes
            cfg={cfg}
            mudar={mudar}
            voltar={voltar}
            Amostra={Amostra}
            celular={celular}
            extra={areas}
            sair={sair}
            escopo={escopo}
            outra={outra}
            origem={origem}
          />
        )}
        tarefas={(abrirConfig) => (
          <Tela
            key={`${larg}|${forma}`}
            larg={larg}
            opc={opc}
            forma={forma}
            add={celular ? cfg.addC : cfg.addD}
            abrirConfig={abrirConfig}
            prefs={prefs}
            tarefas={linhas}
            acoes={acoes}
            extras={extras}
            subFim={cfg.subFim}
            caixaHover={cfg.caixaHover}
            cols={cfg.cols}
            alternarCol={alternarCol}
            principais={principais}
            mudarPrincipais={mudarPrincipais}
          />
        )}
      />
    </div>
  );
}
