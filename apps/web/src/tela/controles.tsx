/* Componente 7: controles da tela Tarefas (variante A escolhida; rodada de interação com opções). */
import {
  createContext,
  cloneElement,
  forwardRef,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as KE,
  type ReactElement,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { useAtender } from './teclas';
import { Abas, Botao, BotaoIcone, Dica, Icone, Segmentado, useGeg } from '@geg-labs/react';
import type { NomeIcone } from '@geg-labs/core';
import {
  AREAS,
  COM_OBJETIVOS,
  SEM_AREA,
  areaPorId,
  type Area,
  type Status,
  type Tarefa,
} from './dados';
import { tonsDaArea } from './areas';
import { GlifoStatus, rotuloStatus } from './status';
import { IndicadorPrio, NIVEIS, tonsPrio } from './prioridade';
import { IconeDeArea } from './icones';
import { observarEncaixe } from './encaixe';
import {
  ORDENS,
  VISOES,
  SEM_FILTRO,
  nFiltros,
  type ConfigPrincipais,
  type Filtros,
  type Modo,
  type Ordem,
  type PrioFiltro,
  type Visao,
} from './visoes';

/** Colunas opcionais da tabela no computador (8c, decisão do usuário): as de hoje ficam por padrão (progresso;
prazo só quando a visualização ou a ordem pedem), as outras o usuário liga em Ordenar → Colunas. */
export type Coluna = 'area' | 'objetivo' | 'progresso' | 'tempo' | 'plano' | 'prazo';
export const COLUNAS: { c: Coluna; r: string; i: NomeIcone; nota?: string }[] = [
  { c: 'area', r: 'Área', i: 'tag' },
  ...(COM_OBJETIVOS ? [{ c: 'objetivo' as const, r: 'Objetivo', i: 'star' as const }] : []),
  { c: 'progresso', r: 'Progresso', i: 'chart' },
  { c: 'tempo', r: 'Tempo', i: 'timer' },
  { c: 'plano', r: 'Planejada', i: 'sun' },
  { c: 'prazo', r: 'Prazo', i: 'cal', nota: 'sempre' },
];
export const COLUNAS_PADRAO: Coluna[] = ['progresso'];
export interface PropsColunas {
  sel: Set<Coluna>;
  alternar: (c: Coluna) => void;
}

export interface EstadoControles {
  visao: Visao;
  filtros: Filtros;
  ordem: Ordem;
  modo: Modo;
  cfg: ConfigPrincipais;
}
export type MudarControles = (m: Partial<EstadoControles>) => void;

/** Opções de interação em avaliação. */
export type Anim = 'origem' | 'nenhuma';
export type FormaSeletor = 'menu' | 'abas' | 'folha';
export type FormaFiltro = 'lista' | 'grade' | 'etapas';
export type FormaOrdem = 'menu' | 'barra' | 'segmentos';
export type PosControles = 'topo' | 'base';
export type LadoFolhas = 'junto' | 'folha';
export interface OpcoesInteracao {
  seletor: FormaSeletor;
  filtro: FormaFiltro;
  ordem: FormaOrdem;
  pos?: PosControles;
  folhas?: LadoFolhas;
}

const alternar = <T,>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);
const rotuloVisao = (v: Visao) => VISOES.find((x) => x.valor === v)!.rotulo;
const rotuloOrdem = (o: Ordem) => ORDENS.find((x) => x.valor === o)!.rotulo;
export const ICONE_VISAO: Record<Visao, NomeIcone> = {
  principais: 'star',
  todas: 'box',
  rapidas: 'timer',
  prazos: 'cal',
  concluidas: 'check',
};
const ICONE_ORDEM: Record<Ordem, NomeIcone> = {
  prioridade: 'flame',
  prazo: 'cal',
  pendencia: 'timer',
};
const STATUS_PEND: Status[] = ['todo', 'doing', 'paused'];
const PRIOS: PrioFiltro[] = ['0', '1', '2', '3', '4', 'vazia'];
const prioDe = (p: PrioFiltro) => (p === 'vazia' ? null : (Number(p) as 0 | 1 | 2 | 3 | 4));
const rotuloPrioF = (p: PrioFiltro) =>
  p === 'vazia' ? 'Sem prioridade' : NIVEIS[Number(p) as 0 | 1 | 2 | 3 | 4].rotulo;

/* ------------------------------------------------------------------ painel: ancorado (desktop) ou folha (celular) */
type Conteudo = ReactNode | ((fechar: () => void) => ReactNode);
export function Painel({
  rotulo,
  gatilho,
  children,
  alinhar = 'direita',
  largura = 300,
  folha,
  titulo,
}: {
  rotulo: string;
  gatilho: ReactElement<Record<string, unknown>>;
  children: Conteudo;
  alinhar?: 'direita' | 'esquerda';
  largura?: number;
  folha?: boolean;
  titulo?: ReactNode;
}) {
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const gat = useRef<HTMLElement>(null);
  const id = useId();
  const fechar = (devolver = true) => {
    setAberto(false);
    if (devolver) gat.current?.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (!aberto) return;
    // Foco inicial numa opção de lista ou campo; senão, no próprio painel (focar um botão com dica abriria a dica sozinha).
    const alvoFoco =
      caixa.current?.querySelector<HTMLElement>(
        // Na folha, focar a busca abriria o teclado por cima das opções.
        `.op[aria-pressed=true], .op[aria-current], .op, input:not([type=hidden], [type=color]${folha ? ', [type=search]' : ''})`,
      ) ?? caixa.current;
    alvoFoco?.focus({ preventScroll: true });
    const fora = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!caixa.current?.contains(t) && !gat.current?.contains(t)) setAberto(false);
    };
    document.addEventListener('mousedown', fora);
    return () => document.removeEventListener('mousedown', fora);
  }, [aberto]);
  useLayoutEffect(
    () => (aberto && !folha ? observarEncaixe(caixa.current) : undefined),
    [aberto, folha],
  );
  const tecla = (e: KE) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      fechar();
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const f = [...(caixa.current?.querySelectorAll<HTMLElement>('.op') ?? [])];
    const i = f.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    e.preventDefault();
    f[(i + (e.key === 'ArrowDown' ? 1 : f.length - 1)) % f.length]?.focus({ preventScroll: true });
  };
  const corpo = typeof children === 'function' ? children(() => fechar()) : children;
  const alvo = folha && aberto ? (gat.current?.closest('.moldura') as HTMLElement | null) : null;
  return (
    <span className="geg-menu-ancora">
      {cloneElement(gatilho, {
        ref: gat,
        'aria-haspopup': 'dialog',
        'aria-expanded': aberto,
        'aria-controls': aberto ? id : undefined,
        aoPressionar: () => setAberto((a) => !a),
      })}
      {aberto && !folha && (
        <div
          ref={caixa}
          id={id}
          role="dialog"
          aria-label={rotulo}
          tabIndex={-1}
          className={`painel${alinhar === 'esquerda' ? ' painel--esq' : ''}`}
          style={{ width: largura }}
          onKeyDown={tecla}
        >
          {titulo && <div className="painel-cab">{titulo}</div>}
          {corpo}
        </div>
      )}
      {aberto &&
        folha &&
        alvo &&
        createPortal(
          <>
            <div className="folha-veu" aria-hidden="true" />
            <div
              ref={caixa}
              id={id}
              role="dialog"
              aria-modal="true"
              aria-label={rotulo}
              tabIndex={-1}
              className="folha"
              onKeyDown={tecla}
            >
              <div className="folha-alca" aria-hidden="true" />
              <div className="folha-cab">
                <b>{titulo ?? rotulo}</b>
                <Botao variante="fantasma" tamanho="pequeno" aoPressionar={() => fechar()}>
                  Pronto
                </Botao>
              </div>
              <div className="folha-corpo">{corpo}</div>
            </div>
          </>,
          alvo,
        )}
    </span>
  );
}

/**
 * Janela grande (configuração com várias partes): diálogo no centro do aparelho no computador, folha de altura
 * cheia no celular. Fica dentro do aparelho (não da página), como as folhas.
 */
export function Janela({
  titulo,
  celular,
  aoFechar,
  rodape,
  children,
  classe,
}: {
  titulo: ReactNode;
  celular: boolean;
  aoFechar: () => void;
  rodape: ReactNode;
  children: ReactNode;
  classe?: string;
}) {
  const ancora = useRef<HTMLSpanElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const [alvo, setAlvo] = useState<HTMLElement | null>(null);
  /** De onde a janela foi aberta: o foco volta para lá. */
  const antes = useRef<HTMLElement | null>(null);
  const id = useId();
  useLayoutEffect(() => {
    antes.current = document.activeElement as HTMLElement | null;
    const a = ancora.current;
    setAlvo((a?.closest('.aparelho') ?? a?.closest('.moldura')) as HTMLElement | null);
  }, []);
  useEffect(() => {
    if (!alvo) return;
    // Um campo com `autoFocus` já ficou com o foco.
    if (!caixa.current?.contains(document.activeElement))
      caixa.current?.focus({ preventScroll: true });
    return () => antes.current?.focus({ preventScroll: true });
  }, [alvo]);
  const tecla = (e: KE) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      aoFechar();
    }
  };
  return (
    <span ref={ancora} hidden>
      {alvo &&
        createPortal(
          <div
            className="janela-veu"
            data-larg={celular ? 'celular' : 'desktop'}
            onMouseDown={(e) => e.target === e.currentTarget && aoFechar()}
          >
            <div
              ref={caixa}
              className={`janela${classe ? ` ${classe}` : ''}`}
              role="dialog"
              aria-modal="true"
              aria-labelledby={id}
              tabIndex={-1}
              onKeyDown={tecla}
            >
              <div className="janela-cab">
                <h2 id={id}>{titulo}</h2>
                <BotaoIcone icone="x" rotulo="Fechar" aoPressionar={aoFechar} />
              </div>
              <div className="janela-corpo">{children}</div>
              <div className="janela-rodape">{rodape}</div>
            </div>
          </div>,
          alvo,
        )}
    </span>
  );
}

/** Abre uma janela a partir de um gatilho (bloco do detalhe ou chip da criação). */
export function ComJanela({
  gatilho,
  janela,
}: {
  gatilho: ReactElement<Record<string, unknown>>;
  janela: (fechar: () => void) => ReactNode;
}) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      {cloneElement(gatilho, {
        'aria-haspopup': 'dialog',
        'aria-expanded': aberta,
        aoPressionar: () => setAberta(true),
      })}
      {aberta && janela(() => setAberta(false))}
    </>
  );
}

/** A seção Pra mim (Tempo livre) está ligada: as tarefas podem ser marcadas. */
export const ComPraMim = createContext(false);

/** Linha de opção (filtro, ordem, visualização): visual à esquerda, texto, extra, marca à direita. */
export function Op({
  inicio,
  rotulo,
  extra,
  marcado,
  aoPressionar,
  radio,
  tom,
}: {
  inicio?: ReactNode;
  rotulo: ReactNode;
  extra?: ReactNode;
  marcado?: boolean;
  aoPressionar: () => void;
  radio?: boolean;
  tom?: string;
}) {
  return (
    <button
      type="button"
      className="op"
      style={tom ? ({ '--op-hover': tom } as CSSProperties) : undefined}
      aria-pressed={radio ? undefined : !!marcado}
      aria-current={radio && marcado ? 'true' : undefined}
      data-marcado={marcado ? '' : undefined}
      onClick={aoPressionar}
    >
      {inicio !== undefined && <span className="op-ini">{inicio}</span>}
      <span className="op-txt">{rotulo}</span>
      {extra}
      <span className="op-marca">{marcado && <Icone nome="check" tamanho={16} />}</span>
    </button>
  );
}
export const Grupo = ({
  titulo,
  children,
  classe,
}: {
  titulo?: string;
  children: ReactNode;
  classe?: string;
}) => (
  <div className={`grp${classe ? ` ${classe}` : ''}`} role="group" aria-label={titulo}>
    {titulo && <span className="grp-tit">{titulo}</span>}
    {children}
  </div>
);

/* ------------------------------------------------------------------ visuais pequenos */
export function IcArea({ a, circulo, tam = 15 }: { a: Area; circulo?: boolean; tam?: number }) {
  const { modo, tema } = useGeg();
  const t = tonsDaArea(a.cor, modo, tema.cores.superficie);
  return (
    <span
      className="ic-area"
      data-circulo={circulo ? '' : undefined}
      style={
        {
          color: t.forte,
          background: circulo ? t.suave : undefined,
          '--recorte': t.suave,
        } as CSSProperties
      }
    >
      <IconeDeArea
        nome={a.icone}
        tamanho={circulo ? Math.round(tam * 0.8) : tam}
        estilo="contorno"
      />
    </span>
  );
}
export const Glifo = ({ s }: { s: Status }) => (
  <span className="ic-status">
    <GlifoStatus s={s} tam={15} />
  </span>
);
const Quadros = ({ niveis }: { niveis: number[] }) => (
  <span className="quadros">
    {[...niveis].sort().map((n) => (
      <IndicadorPrio key={n} p={n as 0} />
    ))}
  </span>
);

/** Tons suaves para o hover de cada opção: área, prioridade, status. */
export function useTons() {
  const { modo, tema } = useGeg();
  const sup = tema.cores.superficie;
  return {
    area: (a: Area) => tonsDaArea(a.cor, modo, sup).suave,
    prio: (p: PrioFiltro) =>
      p === 'vazia' ? undefined : tonsPrio(Number(p) as 0, modo, sup).suave,
    status: (s: Status) => (s === 'doing' ? 'var(--geg-primaria-suave)' : undefined),
  };
}

/* ------------------------------------------------------------------ filtros */
interface PropsFiltro {
  f: Filtros;
  mudar: (f: Filtros) => void;
  objetivos: { titulo: string; area: Area }[];
  cfg: ConfigPrincipais;
  visao: Visao;
}

function SoPrioritarias({ f, mudar, cfg }: PropsFiltro) {
  return (
    <Op
      inicio={<Quadros niveis={cfg.niveis} />}
      rotulo="Só prioritárias"
      marcado={f.prioritarias}
      aoPressionar={() => mudar({ ...f, prioritarias: !f.prioritarias })}
    />
  );
}
function Canceladas({ f, mudar, visao }: PropsFiltro) {
  return visao === 'concluidas' ? (
    <Op
      inicio={<Glifo s="cancelled" />}
      rotulo="Incluir canceladas"
      marcado={f.canceladas}
      aoPressionar={() => mudar({ ...f, canceladas: !f.canceladas })}
    />
  ) : null;
}
const OpsArea = ({ f, mudar }: PropsFiltro) => {
  const t = useTons();
  return (
    <>
      {AREAS.map((a) => (
        <Op
          key={a.id}
          tom={t.area(a)}
          inicio={<IcArea a={a} />}
          rotulo={a.nome}
          marcado={f.areas.includes(a.id)}
          aoPressionar={() => mudar({ ...f, areas: alternar(f.areas, a.id) })}
        />
      ))}
    </>
  );
};
const OpsObjetivo = ({ f, mudar, objetivos }: PropsFiltro) => {
  const t = useTons();
  return (
    <>
      {objetivos.map((o) => (
        <Op
          key={o.titulo}
          tom={t.area(o.area)}
          inicio={<IcArea a={o.area} circulo />}
          rotulo={o.titulo}
          marcado={f.objetivos.includes(o.titulo)}
          aoPressionar={() => mudar({ ...f, objetivos: alternar(f.objetivos, o.titulo) })}
        />
      ))}
      <Op
        inicio={<span className="ic-vazio" />}
        rotulo="Sem objetivo"
        marcado={f.objetivos.includes('')}
        aoPressionar={() => mudar({ ...f, objetivos: alternar(f.objetivos, '') })}
      />
    </>
  );
};
const OpsPrio = ({ f, mudar }: PropsFiltro) => {
  const t = useTons();
  return (
    <>
      {PRIOS.map((p) => (
        <Op
          key={p}
          tom={t.prio(p)}
          inicio={<IndicadorPrio p={prioDe(p)} />}
          rotulo={rotuloPrioF(p)}
          marcado={f.prios.includes(p)}
          aoPressionar={() => mudar({ ...f, prios: alternar(f.prios, p) })}
        />
      ))}
    </>
  );
};
const OpsStatus = ({ f, mudar }: PropsFiltro) => {
  const t = useTons();
  return (
    <>
      {STATUS_PEND.map((s) => (
        <Op
          key={s}
          tom={t.status(s)}
          inicio={<Glifo s={s} />}
          rotulo={rotuloStatus(s)}
          marcado={f.status.includes(s)}
          aoPressionar={() => mudar({ ...f, status: alternar(f.status, s) })}
        />
      ))}
    </>
  );
};

/** Lista: linhas com visual e marca; no desktop em duas colunas. */
function FiltroLista(p: PropsFiltro & { celular?: boolean }) {
  return (
    <div className="fl" data-cel={p.celular ? '' : undefined}>
      <Grupo classe="grp--topo">
        <SoPrioritarias {...p} />
        <Canceladas {...p} />
      </Grupo>
      <div className="fl-cols">
        <div>
          <Grupo titulo="Área">
            <OpsArea {...p} />
          </Grupo>
        </div>
        <div>
          <Grupo titulo="Prioridade">
            <OpsPrio {...p} />
          </Grupo>
          {p.visao !== 'concluidas' && (
            <Grupo titulo="Status">
              <OpsStatus {...p} />
            </Grupo>
          )}
        </div>
      </div>
      {COM_OBJETIVOS && (
        <Grupo titulo="Objetivo do mês">
          <OpsObjetivo {...p} />
        </Grupo>
      )}
    </div>
  );
}

/** Grade: áreas em ícones, prioridades em quadrados, status em glifos; objetivos em lista curta. */
function FiltroGrade(p: PropsFiltro) {
  const { f, mudar } = p;
  const t = useTons();
  const tom = (c?: string) => (c ? ({ '--op-hover': c } as CSSProperties) : undefined);
  return (
    <div className="fg">
      <Grupo classe="grp--topo">
        <SoPrioritarias {...p} />
        <Canceladas {...p} />
      </Grupo>
      <Grupo titulo="Área">
        <div className="fg-areas">
          {AREAS.map((a) => (
            <button
              key={a.id}
              type="button"
              className="fg-area"
              style={tom(t.area(a))}
              aria-pressed={f.areas.includes(a.id)}
              onClick={() => mudar({ ...f, areas: alternar(f.areas, a.id) })}
            >
              <IcArea a={a} circulo tam={22} />
              <span>{a.nome}</span>
            </button>
          ))}
        </div>
      </Grupo>
      <Grupo titulo="Prioridade">
        <div className="fg-linha">
          {PRIOS.map((x) => (
            <Dica key={x} texto={rotuloPrioF(x)}>
              <button
                type="button"
                className="fg-quadro"
                style={tom(t.prio(x))}
                aria-label={rotuloPrioF(x)}
                aria-pressed={f.prios.includes(x)}
                onClick={() => mudar({ ...f, prios: alternar(f.prios, x) })}
              >
                <IndicadorPrio p={prioDe(x)} />
              </button>
            </Dica>
          ))}
        </div>
      </Grupo>
      {p.visao !== 'concluidas' && (
        <Grupo titulo="Status">
          <div className="fg-linha">
            {STATUS_PEND.map((s) => (
              <button
                key={s}
                type="button"
                className="fg-status"
                style={tom(t.status(s))}
                aria-pressed={f.status.includes(s)}
                onClick={() => mudar({ ...f, status: alternar(f.status, s) })}
              >
                <Glifo s={s} />
                {rotuloStatus(s)}
              </button>
            ))}
          </div>
        </Grupo>
      )}
      {COM_OBJETIVOS && (
        <Grupo titulo="Objetivo do mês">
          <OpsObjetivo {...p} />
        </Grupo>
      )}
    </div>
  );
}

/** Em duas etapas: categorias com resumo; depois as opções da categoria. */
function FiltroEtapas(p: PropsFiltro) {
  const [cat, setCat] = useState<null | 'area' | 'objetivo' | 'prio' | 'status'>(null);
  const { f } = p;
  const resumo = (xs: string[], nome: (x: string) => string) =>
    xs.length === 0
      ? 'Todas'
      : xs.length <= 2
        ? xs.map(nome).join(', ')
        : `${xs.length} escolhidas`;
  if (cat) {
    const titulo = {
      area: 'Área',
      objetivo: 'Objetivo do mês',
      prio: 'Prioridade',
      status: 'Status',
    }[cat];
    return (
      <div className="fe">
        <button type="button" className="fe-voltar op" onClick={() => setCat(null)}>
          <Icone nome="chev" tamanho={14} />
          {titulo}
        </button>
        <Grupo>
          {cat === 'area' ? (
            <OpsArea {...p} />
          ) : cat === 'objetivo' ? (
            <OpsObjetivo {...p} />
          ) : cat === 'prio' ? (
            <OpsPrio {...p} />
          ) : (
            <OpsStatus {...p} />
          )}
        </Grupo>
      </div>
    );
  }
  const area1 = AREAS.slice(0, 3);
  const cats: {
    k: 'area' | 'objetivo' | 'prio' | 'status';
    r: string;
    ini: ReactNode;
    res: string;
  }[] = [
    {
      k: 'area',
      r: 'Área',
      ini: (
        <span className="pilha">
          {area1.map((a) => (
            <IcArea key={a.id} a={a} circulo tam={18} />
          ))}
        </span>
      ),
      res: resumo(f.areas, (x) => areaPorId(x)!.nome),
    },
    {
      k: 'objetivo',
      r: 'Objetivo',
      ini: <IcArea a={p.objetivos[0]?.area ?? AREAS[0] ?? SEM_AREA} circulo tam={18} />,
      res: resumo(f.objetivos, (x) => x || 'Sem objetivo'),
    },
    {
      k: 'prio',
      r: 'Prioridade',
      ini: <Quadros niveis={[0, 1]} />,
      res: resumo(f.prios, (x) => (x === 'vazia' ? 'Sem' : x)),
    },
  ];
  if (!COM_OBJETIVOS) cats.splice(1, 1);
  if (p.visao !== 'concluidas')
    cats.push({
      k: 'status',
      r: 'Status',
      ini: <Glifo s="doing" />,
      res: resumo(f.status, (x) => rotuloStatus(x as Status)),
    });
  return (
    <div className="fe">
      <Grupo classe="grp--topo">
        <SoPrioritarias {...p} />
        <Canceladas {...p} />
      </Grupo>
      <Grupo>
        {cats.map((c) => (
          <button key={c.k} type="button" className="op op--cat" onClick={() => setCat(c.k)}>
            <span className="op-ini">{c.ini}</span>
            <span className="op-txt">{c.r}</span>
            <span className="op-res" data-ativo={c.res !== 'Todas' ? '' : undefined}>
              {c.res}
            </span>
            <Icone nome="chev" tamanho={14} />
          </button>
        ))}
      </Grupo>
    </div>
  );
}

/** Chips dos filtros ativos, com o visual de cada um. */
function FiltrosAtivos({ f, mudar, cfg, objetivos }: PropsFiltro) {
  const chips: { k: string; ini?: ReactNode; r: string; tirar: () => void }[] = [];
  if (f.prioritarias)
    chips.push({
      k: 'pr',
      ini: <Quadros niveis={cfg.niveis} />,
      r: 'Só prioritárias',
      tirar: () => mudar({ ...f, prioritarias: false }),
    });
  if (f.canceladas)
    chips.push({
      k: 'ca',
      ini: <Glifo s="cancelled" />,
      r: 'Com canceladas',
      tirar: () => mudar({ ...f, canceladas: false }),
    });
  for (const id of f.areas) {
    const a = areaPorId(id) ?? SEM_AREA;
    chips.push({
      k: `a${id}`,
      ini: <IcArea a={a} />,
      r: a.nome,
      tirar: () => mudar({ ...f, areas: f.areas.filter((x) => x !== id) }),
    });
  }
  for (const o of f.objetivos) {
    const ob = objetivos.find((x) => x.titulo === o);
    chips.push({
      k: `o${o}`,
      ini: ob ? <IcArea a={ob.area} circulo /> : undefined,
      r: o || 'Sem objetivo',
      tirar: () => mudar({ ...f, objetivos: f.objetivos.filter((x) => x !== o) }),
    });
  }
  for (const p of f.prios)
    chips.push({
      k: `p${p}`,
      ini: <IndicadorPrio p={prioDe(p)} />,
      r: rotuloPrioF(p),
      tirar: () => mudar({ ...f, prios: f.prios.filter((x) => x !== p) }),
    });
  for (const s of f.status)
    chips.push({
      k: `s${s}`,
      ini: <Glifo s={s} />,
      r: rotuloStatus(s),
      tirar: () => mudar({ ...f, status: f.status.filter((x) => x !== s) }),
    });
  if (!chips.length) return null;
  return (
    <div className="ativos" role="group" aria-label="Filtros ativos">
      {chips.map((c) => (
        <span key={c.k} className="ativo">
          {c.ini}
          <span className="ativo-txt">{c.r}</span>
          <button type="button" aria-label={`Tirar filtro ${c.r}`} onClick={c.tirar}>
            <Icone nome="x" tamanho={13} />
          </button>
        </span>
      ))}
      <button
        type="button"
        className="ativos-limpar"
        onClick={() => mudar({ ...SEM_FILTRO, busca: f.busca })}
      >
        Limpar
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ busca sobreposta */
function Busca({
  valor,
  aoMudar,
  celular,
  direita,
}: {
  valor: string;
  aoMudar: (v: string) => void;
  celular?: boolean;
  direita: number;
}) {
  const [aberta, setAberta] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const ativa = aberta || !!valor;
  useAtender('busca', () => {
    setAberta(true);
    ref.current?.select();
    ref.current?.focus({ preventScroll: true });
  });
  useEffect(() => {
    if (aberta) ref.current?.focus({ preventScroll: true });
  }, [aberta]);
  const sair = () => {
    aoMudar('');
    setAberta(false);
    botao.current?.focus({ preventScroll: true });
  };
  return (
    <>
      <BotaoIcone
        ref={botao}
        icone="search"
        rotulo="Buscar tarefas"
        tamanhoIcone={18}
        aoPressionar={() => setAberta(true)}
        aria-hidden={ativa || undefined}
        tabIndex={ativa ? -1 : undefined}
      />
      {ativa && (
        <span
          className="busca"
          style={{ right: celular ? 0 : direita } as CSSProperties}
          data-cel={celular ? '' : undefined}
        >
          <span className="busca-campo">
            <Icone nome="search" tamanho={16} />
            <input
              ref={ref}
              type="search"
              aria-label="Buscar tarefas"
              placeholder="Buscar tarefas"
              value={valor}
              onChange={(e) => aoMudar(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') sair();
              }}
              onBlur={() => {
                if (!valor) setAberta(false);
              }}
            />
            {!celular && valor && (
              <button
                type="button"
                className="busca-x"
                aria-label="Limpar busca"
                onClick={() => {
                  aoMudar('');
                  ref.current?.focus({ preventScroll: true });
                }}
              >
                <Icone nome="x" tamanho={14} />
              </button>
            )}
          </span>
          {celular && (
            <button
              type="button"
              className="busca-cancelar"
              onMouseDown={(e) => e.preventDefault()}
              onClick={sair}
            >
              Cancelar
            </button>
          )}
        </span>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ ordenar e modo */
const BotaoOrdem = forwardRef<
  HTMLButtonElement,
  { ordem: Ordem; modo?: Modo; compacto?: boolean; aoPressionar?: () => void }
>(function BotaoOrdem({ ordem, modo, compacto, ...r }, ref) {
  const nome = `Ordenar: ${rotuloOrdem(ordem)}${modo ? `; ${modo === 'arvore' ? 'em árvore' : 'lista plana'}` : ''}`;
  if (compacto) return <BotaoIcone ref={ref} {...r} icone="sort" rotulo={nome} tamanhoIcone={18} />;
  return (
    <Botao
      ref={ref}
      {...r}
      variante="fantasma"
      neutro
      tamanho="pequeno"
      icone="sort"
      aria-label={nome}
    >
      Ordenar
    </Botao>
  );
});
function OpsOrdem({
  e,
  mudar,
  fechar,
}: {
  e: EstadoControles;
  mudar: MudarControles;
  fechar?: () => void;
}) {
  return (
    <>
      {ORDENS.map((o) => (
        <Op
          key={o.valor}
          radio
          inicio={<Icone nome={ICONE_ORDEM[o.valor]} tamanho={16} />}
          rotulo={o.rotulo}
          marcado={e.ordem === o.valor}
          aoPressionar={() => {
            mudar({ ordem: o.valor });
            fechar?.();
          }}
        />
      ))}
    </>
  );
}
function OpsModo({
  e,
  mudar,
  fechar,
}: {
  e: EstadoControles;
  mudar: MudarControles;
  fechar?: () => void;
}) {
  return (
    <>
      <Op
        radio
        inicio={<Icone nome="branch" tamanho={16} />}
        rotulo="Em árvore"
        marcado={e.modo === 'arvore'}
        aoPressionar={() => {
          mudar({ modo: 'arvore' });
          fechar?.();
        }}
      />
      <Op
        radio
        inicio={<Icone nome="menu" tamanho={16} />}
        rotulo="Lista plana"
        marcado={e.modo === 'plana'}
        aoPressionar={() => {
          mudar({ modo: 'plana' });
          fechar?.();
        }}
      />
    </>
  );
}
/** Segmentado só de ícones (com dica e nome acessível). */
function SegIcones<T extends string>({
  rotulo,
  valor,
  opcoes,
  aoMudar,
}: {
  rotulo: string;
  valor: T;
  opcoes: { v: T; r: string; i: NomeIcone }[];
  aoMudar: (v: T) => void;
}) {
  return (
    <div className="seg-ic" role="radiogroup" aria-label={rotulo}>
      {opcoes.map((o) => (
        <Dica key={o.v} texto={o.r}>
          <button
            type="button"
            role="radio"
            aria-checked={o.v === valor}
            aria-label={o.r}
            onClick={() => aoMudar(o.v)}
          >
            <Icone nome={o.i} tamanho={17} />
          </button>
        </Dica>
      ))}
    </div>
  );
}

/** Seção "Principais" no painel de ordem: abre o ajuste ali mesmo. */
function SecaoAjuste({ e, mudar }: { e: EstadoControles; mudar: MudarControles }) {
  const [aberto, setAberto] = useState(false);
  if (e.visao !== 'principais') return null;
  return (
    <Grupo titulo="Principais">
      <button
        type="button"
        className="op op--cat"
        aria-expanded={aberto}
        onClick={() => setAberto((a) => !a)}
      >
        <span className="op-ini">
          <Quadros niveis={e.cfg.niveis} />
        </span>
        <span className="op-txt">O que entra</span>
        <span className="op-res">até {e.cfg.dias} dias</span>
        <Icone nome={aberto ? 'chevd' : 'chev'} tamanho={14} />
      </button>
      {aberto && <AjustePrincipais cfg={e.cfg} mudar={(cfg) => mudar({ cfg })} />}
    </Grupo>
  );
}

function ControleOrdem({
  forma,
  e,
  mudar,
  celular,
  folha,
  colunas,
}: {
  forma: FormaOrdem;
  e: EstadoControles;
  mudar: MudarControles;
  celular?: boolean;
  folha?: boolean;
  colunas?: PropsColunas;
}) {
  const fixa =
    e.visao === 'prazos'
      ? 'Por prazo, do mais próximo'
      : e.visao === 'concluidas'
        ? 'Mais recentes primeiro'
        : null;
  const ajuste = !celular && <SecaoAjuste e={e} mudar={mudar} />;
  const modoToggle = (
    <Dica
      texto={
        e.modo === 'arvore'
          ? 'Em árvore · trocar para lista plana'
          : 'Lista plana · trocar para árvore'
      }
    >
      <BotaoIcone
        icone={e.modo === 'arvore' ? 'branch' : 'menu'}
        rotulo={
          e.modo === 'arvore'
            ? 'Modo: em árvore. Trocar para lista plana'
            : 'Modo: lista plana. Trocar para em árvore'
        }
        tamanhoIcone={18}
        aoPressionar={() => mudar({ modo: e.modo === 'arvore' ? 'plana' : 'arvore' })}
      />
    </Dica>
  );
  if (forma === 'barra') {
    return (
      <>
        {!(fixa && celular) && (
          <Painel
            rotulo="Ordenar por"
            titulo="Ordenar por"
            largura={240}
            folha={folha}
            gatilho={<BotaoOrdem ordem={e.ordem} compacto={celular} />}
          >
            {(fechar) => (
              <>
                {fixa ? (
                  <Grupo>
                    <span className="grp-nota">{fixa}</span>
                  </Grupo>
                ) : (
                  <Grupo>
                    <OpsOrdem e={e} mudar={mudar} fechar={fechar} />
                  </Grupo>
                )}
                {ajuste}
              </>
            )}
          </Painel>
        )}
        {modoToggle}
      </>
    );
  }
  if (forma === 'segmentos') {
    return (
      <Painel
        rotulo="Ordem e modo"
        titulo="Ordem e modo"
        largura={260}
        folha={folha}
        gatilho={<BotaoOrdem ordem={e.ordem} modo={e.modo} compacto={celular} />}
      >
        <>
          <div className="seg-linhas">
            {fixa ? (
              <span className="seg-rot">{fixa}</span>
            ) : (
              <span className="seg-linha">
                <span className="seg-rot">Ordenar</span>
                <SegIcones
                  rotulo="Ordenar por"
                  valor={e.ordem}
                  aoMudar={(v) => mudar({ ordem: v })}
                  opcoes={ORDENS.map((o) => ({ v: o.valor, r: o.rotulo, i: ICONE_ORDEM[o.valor] }))}
                />
              </span>
            )}
            <span className="seg-linha">
              <span className="seg-rot">Mostrar</span>
              <SegIcones
                rotulo="Modo"
                valor={e.modo}
                aoMudar={(v) => mudar({ modo: v })}
                opcoes={[
                  { v: 'arvore', r: 'Em árvore', i: 'branch' },
                  { v: 'plana', r: 'Lista plana', i: 'menu' },
                ]}
              />
            </span>
          </div>
          {ajuste}
        </>
      </Painel>
    );
  }
  return (
    <Painel
      rotulo={colunas ? 'Ordem, modo e colunas' : 'Ordem e modo'}
      titulo={folha ? 'Ordem e modo' : undefined}
      largura={260}
      folha={folha}
      gatilho={<BotaoOrdem ordem={e.ordem} modo={e.modo} compacto={celular} />}
    >
      {(fechar) => (
        <>
          {fixa ? (
            <Grupo titulo="Ordem">
              <span className="grp-nota">{fixa}</span>
            </Grupo>
          ) : (
            <Grupo titulo="Ordenar por">
              <OpsOrdem e={e} mudar={mudar} fechar={fechar} />
            </Grupo>
          )}
          <Grupo titulo="Mostrar">
            <OpsModo e={e} mudar={mudar} fechar={fechar} />
          </Grupo>
          {colunas && (
            <Grupo titulo="Colunas">
              {COLUNAS.map((x) => (
                <Op
                  key={x.c}
                  inicio={<Icone nome={x.i} tamanho={16} />}
                  rotulo={x.r}
                  extra={x.nota ? <span className="op-dica">{x.nota}</span> : undefined}
                  marcado={colunas.sel.has(x.c)}
                  aoPressionar={() => colunas.alternar(x.c)}
                />
              ))}
            </Grupo>
          )}
          {ajuste}
        </>
      )}
    </Painel>
  );
}

/* ------------------------------------------------------------------ ajuste de Principais */
function AjustePrincipais({
  cfg,
  mudar,
}: {
  cfg: ConfigPrincipais;
  mudar: (c: ConfigPrincipais) => void;
}) {
  return (
    <div className="ajuste">
      <span className="grp-tit">Prioridade</span>
      <div className="fg-linha">
        {([0, 1, 2, 3, 4] as const).map((n) => (
          <Dica key={n} texto={NIVEIS[n].rotulo}>
            <button
              type="button"
              className="fg-quadro"
              aria-label={NIVEIS[n].rotulo}
              aria-pressed={cfg.niveis.includes(n)}
              onClick={() => mudar({ ...cfg, niveis: alternar(cfg.niveis, n).sort() })}
            >
              <IndicadorPrio p={n as 0} />
            </button>
          </Dica>
        ))}
      </div>
      <span className="grp-tit">Prazo nos próximos</span>
      <Segmentado
        rotulo="Prazo nos próximos"
        valor={String(cfg.dias)}
        aoMudar={(v) => mudar({ ...cfg, dias: Number(v) })}
        opcoes={[
          { valor: '3', rotulo: '3 dias' },
          { valor: '7', rotulo: '7 dias' },
          { valor: '14', rotulo: '14 dias' },
        ]}
      />
      <span className="grp-nota">Atrasadas sempre entram.</span>
    </div>
  );
}
const BotaoAjuste = forwardRef<
  HTMLButtonElement,
  { compacto?: boolean; aoPressionar?: () => void }
>(function BotaoAjuste({ compacto, ...r }, ref) {
  if (compacto)
    return (
      <BotaoIcone
        ref={ref}
        {...r}
        icone="edit"
        rotulo="Ajustar o que entra em Principais"
        tamanhoIcone={15}
        className="ajuste-btn"
      />
    );
  return (
    <Botao
      ref={ref}
      {...r}
      variante="fantasma"
      neutro
      tamanho="pequeno"
      icone="edit"
      className="ajuste-btn"
      aria-label="Ajustar o que entra em Principais"
    >
      Ajustar
    </Botao>
  );
});

/* ------------------------------------------------------------------ seletor de visualização (celular) */
const GatilhoVisao = forwardRef<
  HTMLButtonElement,
  { visao: Visao; n: number; aoPressionar?: () => void }
>(function GatilhoVisao({ visao, n, ...r }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      className="seletor-visao"
      onClick={r.aoPressionar}
      aria-label={`Visualização: ${rotuloVisao(visao)}, ${n} tarefas`}
      {...r}
    >
      {rotuloVisao(visao)}
      <span className="seletor-n">{n}</span>
      <Icone nome="chevd" tamanho={16} />
    </button>
  );
});
function OpsVisao({
  e,
  mudar,
  contagens,
  fechar,
}: {
  e: EstadoControles;
  mudar: MudarControles;
  contagens: Record<Visao, number>;
  fechar: () => void;
}) {
  return (
    <>
      <Grupo>
        {VISOES.map((v) => (
          <Op
            key={v.valor}
            radio
            inicio={<Icone nome={ICONE_VISAO[v.valor]} tamanho={16} />}
            rotulo={v.rotulo}
            extra={<span className="op-n">{contagens[v.valor]}</span>}
            marcado={e.visao === v.valor}
            aoPressionar={() => {
              mudar({ visao: v.valor });
              fechar();
            }}
          />
        ))}
      </Grupo>
    </>
  );
}

/* ------------------------------------------------------------------ barra */
export function Controles({
  larg,
  e,
  mudar,
  contagens,
  tarefas,
  opc,
  extra,
  colunas,
}: {
  larg: 'celular' | 'desktop';
  e: EstadoControles;
  mudar: MudarControles;
  contagens: Record<Visao, number>;
  tarefas: Tarefa[];
  opc: OpcoesInteracao;
  extra?: ReactNode;
  colunas?: PropsColunas;
}) {
  const f = e.filtros;
  const mf = (filtros: Filtros) => mudar({ filtros });
  const objetivos = [
    ...new Map(
      tarefas
        .filter((t) => t.objetivo)
        .map((t) => [t.objetivo!, { titulo: t.objetivo!, area: areaPorId(t.area) ?? SEM_AREA }]),
    ).values(),
  ];
  const n = nFiltros(f);
  const celular = larg === 'celular';
  const pos = celular ? (opc.pos ?? 'topo') : 'topo';
  const folha = celular && opc.folhas === 'folha';
  const acoes = useRef<HTMLSpanElement>(null);
  const [direita, setDireita] = useState(0);
  useLayoutEffect(() => {
    const a = acoes.current;
    const lupa = a?.firstElementChild as HTMLElement | null;
    setDireita((a?.offsetWidth ?? 0) - (lupa?.offsetWidth ?? 0));
  });
  const pf: PropsFiltro = { f, mudar: mf, objetivos, cfg: e.cfg, visao: e.visao };

  const gatFiltro = celular ? (
    <BotaoIcone
      icone="filter"
      rotulo={n ? `Filtrar, ${n} ativos` : 'Filtrar'}
      tamanhoIcone={18}
      className={n ? 'com-n' : undefined}
      data-n={n || undefined}
    />
  ) : (
    <BotaoFiltrar n={n} />
  );
  const filtro = (
    <Painel
      rotulo="Filtrar"
      titulo={folha ? 'Filtrar' : undefined}
      folha={folha}
      largura={opc.filtro === 'lista' ? 440 : opc.filtro === 'grade' ? 330 : 300}
      gatilho={gatFiltro}
    >
      {opc.filtro === 'lista' ? (
        <FiltroLista {...pf} celular={celular} />
      ) : opc.filtro === 'grade' ? (
        <FiltroGrade {...pf} />
      ) : (
        <FiltroEtapas {...pf} />
      )}
    </Painel>
  );
  const painelAjuste = (
    <Painel
      rotulo="O que entra em Principais"
      titulo="O que entra em Principais"
      folha={folha}
      largura={260}
      alinhar="esquerda"
      gatilho={<BotaoAjuste compacto={celular} />}
    >
      <AjustePrincipais cfg={e.cfg} mudar={(cfg) => mudar({ cfg })} />
    </Painel>
  );
  const ordem = (
    <ControleOrdem
      forma={opc.ordem}
      e={e}
      mudar={mudar}
      celular={celular}
      folha={folha}
      colunas={celular ? undefined : colunas}
    />
  );

  if (celular) {
    const titulo =
      opc.seletor === 'abas' ? (
        <span className="ctl-titulo">Tarefas</span>
      ) : (
        <Painel
          rotulo="Visualização"
          titulo="Visualização"
          alinhar="esquerda"
          largura={240}
          folha={folha}
          gatilho={<GatilhoVisao visao={e.visao} n={contagens[e.visao]} />}
        >
          {(fechar) => <OpsVisao e={e} mudar={mudar} contagens={contagens} fechar={fechar} />}
        </Painel>
      );
    return (
      <div className="ctl ctl--celular" data-seletor={opc.seletor} data-pos={pos}>
        <div className="ctl-linha">
          {titulo}
          {e.visao === 'principais' && painelAjuste}
          <span className="ctl-acoes" ref={acoes}>
            <Busca valor={f.busca} aoMudar={(busca) => mf({ ...f, busca })} celular direita={0} />
            {filtro}
            {ordem}
            {extra}
          </span>
        </div>
        {opc.seletor === 'abas' && (
          <Abas
            rotulo="Visualização"
            abas={VISOES}
            valor={e.visao}
            aoMudar={(v) => mudar({ visao: v as Visao })}
            className="ctl-abas"
          />
        )}
        {n > 0 && <FiltrosAtivos {...pf} />}
      </div>
    );
  }

  return (
    <div className="ctl ctl--desktop">
      <div className="ctl-linha ctl-linha--abas">
        <Abas
          rotulo="Visualização"
          abas={VISOES}
          valor={e.visao}
          aoMudar={(v) => mudar({ visao: v as Visao })}
        />
        <span className="ctl-acoes" ref={acoes}>
          <Busca valor={f.busca} aoMudar={(busca) => mf({ ...f, busca })} direita={direita} />
          {filtro}
          {ordem}
          {extra}
        </span>
      </div>
      {n > 0 && <FiltrosAtivos {...pf} />}
    </div>
  );
}

const BotaoFiltrar = forwardRef<HTMLButtonElement, { n: number; aoPressionar?: () => void }>(
  function BotaoFiltrar({ n, ...r }, ref) {
    return (
      <Botao
        ref={ref}
        {...r}
        variante="fantasma"
        neutro={!n}
        tamanho="pequeno"
        icone="filter"
        aria-label={n ? `Filtrar, ${n} ativos` : 'Filtrar'}
        className={n ? 'filtrar-ativo' : undefined}
      >
        Filtrar{n > 0 && <span className="ctr">{n}</span>}
      </Botao>
    );
  },
);
