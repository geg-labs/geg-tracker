/* A lista de tarefas do app: a linha (`No`), com subtarefas, status, atalhos e menu, e a lista em blocos. É a mesma em
Tarefas e no Início; quem usa passa o que cada ação faz (`Ctx`). */
import {
  cloneElement,
  useEffect,
  useId,
  useState,
  type CSSProperties,
  type ReactElement,
} from 'react';
import { Caixa, Icone, useGeg } from '@geg-labs/react';
import { type Anim, type Coluna } from './controles';
import { rotuloFechada, MESES, rotuloPrazo, type Bloco, type Linha } from './visoes';
import {
  areaPorId,
  filhosDe,
  maeDe,
  progDe,
  rotuloTempoDe,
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
  type EstiloStatus,
} from './status';
import { SeletorPrio, type EstiloPrio } from './prioridade';
import { IndicadorProg, type CorProg, type EstiloBarra, type NumProg } from './progresso';
import { Ic, IconeDeArea, type EstiloIcone } from './icones';
import { diaRel, rotuloRegra } from './repeticao';
import { arrastavel, Pega } from './arrastar';
import { NovaSub, useSegurar } from './menu-linha';

export type Largura = 'celular' | 'desktop';

type CorFazendo = 'marca' | 'ambar' | 'neutro';
type Destaque = 'nenhum' | 'fundo';
type Cabecalhos = 'ocultos' | 'visiveis';
type FundoConcluida = 'nenhum' | 'neutro' | 'verde';
type PosCompacto = 'inicio' | 'fim';

export type Prefs = {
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

export type Mudar = (id: string, campo: Partial<Tarefa>) => void;
export type Ctx = {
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
  /** Arrastar a subtarefa entre as irmãs de mesma prioridade; sem isto, não arrasta. */
  mover?: (id: string, para: { vizinha: string }) => void;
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

export function No({
  l,
  nivel,
  c,
  movel,
}: {
  l: Linha;
  nivel: number;
  c: Ctx;
  /** Tem irmãs de mesma prioridade entre as quais mudar de lugar. */ movel?: boolean;
}) {
  const { t, mae, contexto } = l;
  const { larg, prefs, mudar, abertos, alternar } = c;
  const area = areaPorId(t.area);
  const { modo, tema } = useGeg();
  // Uma subtarefa sem área própria usa a cor da área da mãe.
  const daCor = area ?? areaPorId(mae?.area);
  const tons = daCor ? tonsDaArea(daCor.cor, modo, tema.cores.superficie) : undefined;
  const prog = progDe(t);
  const temFilhos = !!t.filhos?.length;
  const aberto = temFilhos && abertos.has(t.id) !== !!contexto;
  const filhos: Linha[] =
    l.filhos ?? filhosDe(maeDe(t, mae)).map((f) => ({ t: f, mae: maeDe(t, mae) }));
  const prioDe = (f: Linha) => f.t.prio ?? f.mae?.prio;
  const prio = t.prio ?? mae?.prio ?? null;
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
  const arrasta = movel && !!c.mover && !c.selecionando;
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
    <li
      className="no"
      {...(arrasta &&
        arrastavel(
          t.id,
          prio,
          larg === 'celular',
          (vizinha) => c.mover!(t.id, { vizinha }),
          (el) => c.abrirMenu(t.id, el.querySelector<HTMLElement>('.ln')!),
        ))}
    >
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
          if (celular && arrasta) return; // segurar é do arrasto, que abre o menu ao soltar no lugar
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
        {...(celular && !arrasta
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
          <span className="ln-exp">{arrasta && !celular && <Pega />}</span>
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
          <span className="ln-tempo">{rotuloTempoDe(t) || (t.rapida ? 'Rápida' : '')}</span>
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
            daMae={mae?.prio}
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
          {aberto &&
            filhos.map((f) => (
              <No
                key={f.t.id}
                l={f}
                nivel={nivel + 1}
                c={c}
                movel={filhos.some((x) => x !== f && prioDe(x) === prioDe(f))}
              />
            ))}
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

export function Lista({ blocos, c }: { blocos: Bloco[]; c: Ctx }) {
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
