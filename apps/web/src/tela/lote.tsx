/* Componente 8d: seleção em lote (em avaliação, rodada 1). Sem reordenar subtarefas (decisão do usuário: as
subtarefas seguem a ordem da lista).
Formas de entrar na seleção, em comparação: computador `hover` (a caixa aparece no lugar do ícone da área ao passar o
mouse; Shift seleciona um intervalo; Ctrl/⌘+clique também marca) ou `botao` ("Selecionar" na barra); celular `menu`
(segurar → Selecionar) ou `botao` (✓ na barra). Com algo selecionado, tocar numa linha marca ou desmarca.
Ações: planejar, status, prioridade, área, mover para outra tarefa-mãe e excluir, todas com desfazer. */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Botao, BotaoIcone, Icone, useGeg } from '@geg-labs/react';
import type { NomeIcone } from '@geg-labs/core';
import {
  AREAS,
  SEM_AREA,
  areaPorId,
  percorrer,
  type Area,
  type Plano,
  type Prioridade,
  type Status,
  type Tarefa,
} from './dados';
import { comArea } from './detalhe';
import { Op } from './controles';
import { OpcoesPlano } from './menu-linha';
import { GlifoStatus, STATUS } from './status';
import { IndicadorPrio, NIVEIS } from './prioridade';
import { IconeDeArea } from './icones';
import { tonsDaArea } from './areas';
import { observarEncaixe } from './encaixe';

export type AcaoLote = 'plano' | 'status' | 'prio' | 'area' | 'mover';

/** O que a barra faz com as tarefas selecionadas (a tela aplica e mostra o aviso com desfazer). */
export interface AplicarLote {
  plano: (p: Plano | undefined) => void;
  status: (s: Status) => void;
  prio: (p: Prioridade) => void;
  area: (id: string) => void;
  mover: (maeId: string | null) => void;
  excluir: () => void;
}

/* ------------------------------------------------------------------ regras do lote (puras) */
/** Mover, com as subtarefas, para debaixo de `maeId` em qualquer nível (ou para o primeiro nível, com null). Não
pode ir para dentro dela mesma; as que repetem não têm mãe nem subtarefas. A selecionada que está dentro de outra que
também vai segue junto, sem sair do lugar. Tudo o que se move passa a ter a área da nova tarefa-mãe. */
export function mover(
  ts: Tarefa[],
  ids: string[],
  maeId: string | null,
): { ts: Tarefa[]; movidas: number; puladas: number } {
  const alvo = maeId ? percorrer(ts).find((x) => x.t.id === maeId) : undefined;
  if (maeId && !alvo) return { ts, movidas: 0, puladas: ids.length };
  const pedidas = new Set(ids);
  const dentroDe = new Set([maeId, ...(alvo?.maes ?? []).map((m) => m.id)]);
  const vao = new Map<string, Tarefa>();
  let puladas = 0;
  for (const { t, maes } of percorrer(ts)) {
    if (!pedidas.has(t.id) || maes.some((m) => vao.has(m.id))) continue;
    const repete = !!maeId && !!(t.vez || t.repete || alvo!.t.vez || alvo!.t.repete);
    if (repete || (maeId && dentroDe.has(t.id)) || (maes.at(-1)?.id ?? null) === maeId) puladas++;
    else vao.set(t.id, t);
  }
  const pega = [...vao.values()];
  const levar = (xs: Tarefa[]): Tarefa[] =>
    xs
      .filter((t) => !vao.has(t.id))
      .map((t) => {
        if (!t.filhos && t.id !== maeId) return t;
        const filhos = levar(t.filhos ?? []);
        return {
          ...t,
          filhos:
            t.id === maeId
              ? [
                  ...filhos,
                  ...pega.map((x, i) => ({ ...comArea(x, t.area), ordem: Date.now() + i })),
                ]
              : filhos,
        };
      });
  const r = levar(ts);
  return { ts: maeId ? r : [...pega, ...r], movidas: pega.length, puladas };
}

/** Tarefas selecionadas, com as mães de cada uma (do primeiro nível até a direta). */
export function escolhidas(
  ts: Tarefa[],
  sel: Set<string>,
): { t: Tarefa; mae?: Tarefa; maes: Tarefa[] }[] {
  return percorrer(ts)
    .filter(({ t }) => sel.has(t.id))
    .map(({ t, maes }) => ({ t, mae: maes.at(-1), maes }));
}
const comum = <T,>(xs: T[]): T | undefined =>
  xs.length && xs.every((x) => JSON.stringify(x) === JSON.stringify(xs[0])) ? xs[0] : undefined;

/* ------------------------------------------------------------------ barra */
const ACOES: { a: AcaoLote; r: string; i: NomeIcone }[] = [
  { a: 'plano', r: 'Planejar', i: 'sun' },
  { a: 'status', r: 'Status', i: 'check' },
  { a: 'prio', r: 'Prioridade', i: 'flame' },
  { a: 'area', r: 'Área', i: 'tag' },
  { a: 'mover', r: 'Mover', i: 'branch' },
];

function Nota({ children }: { children: ReactNode }) {
  return <p className="grp-nota lt-nota">{children}</p>;
}

function Conteudo({
  acao,
  sel,
  tarefas,
  ap,
  fechar,
}: {
  acao: AcaoLote;
  sel: { t: Tarefa; mae?: Tarefa }[];
  tarefas: Tarefa[];
  ap: AplicarLote;
  fechar: () => void;
}) {
  const { modo, tema } = useGeg();
  const feito = (f: () => void) => () => {
    f();
    fechar();
  };
  const maes = sel.filter((x) => x.t.filhos?.length).length;
  const subs = sel.filter((x) => x.mae).length;
  if (acao === 'plano')
    return (
      <OpcoesPlano
        valor={comum(sel.map((x) => x.t.plano))}
        escolher={ap.plano}
        fechar={fechar}
        semPlano
      />
    );
  if (acao === 'status') {
    const atual = comum(sel.filter((x) => !x.t.filhos?.length).map((x) => x.t.status));
    return (
      <>
        <div className="grp">
          {STATUS.map((x) => (
            <Op
              key={x.v}
              radio
              inicio={<GlifoStatus s={x.v} />}
              rotulo={x.rotulo}
              marcado={atual === x.v}
              aoPressionar={feito(() => ap.status(x.v))}
            />
          ))}
        </div>
        {maes > 0 && (
          <Nota>
            {maes === 1
              ? '1 tarefa com subtarefas segue as subtarefas'
              : `${maes} tarefas com subtarefas seguem as subtarefas`}{' '}
            e fica como está.
          </Nota>
        )}
      </>
    );
  }
  if (acao === 'prio') {
    const atual = comum(sel.map((x) => x.t.prio));
    return (
      <div className="grp">
        {NIVEIS.map((n) => (
          <Op
            key={n.p}
            radio
            inicio={<IndicadorPrio p={n.p} />}
            rotulo={n.rotulo}
            marcado={atual === n.p}
            aoPressionar={feito(() => ap.prio(n.p))}
          />
        ))}
        <Op
          radio
          inicio={<IndicadorPrio p={null} />}
          rotulo="Sem prioridade"
          marcado={sel.length > 0 && atual === null}
          aoPressionar={feito(() => ap.prio(null))}
        />
      </div>
    );
  }
  if (acao === 'area') {
    const atual = comum(sel.filter((x) => !x.mae).map((x) => x.t.area));
    const op = (a: Area) => {
      const cor = tonsDaArea(a.cor, modo, tema.cores.superficie);
      return (
        <Op
          key={a.id || 'sem'}
          radio
          tom={a.id ? cor.suave : undefined}
          inicio={
            <span style={{ color: cor.forte, display: 'inline-grid' }}>
              <IconeDeArea nome={a.icone} tamanho={16} estilo="contorno" />
            </span>
          }
          rotulo={a.nome}
          marcado={atual === a.id}
          aoPressionar={feito(() => ap.area(a.id))}
        />
      );
    };
    return (
      <>
        <div className="grp">{[...AREAS, SEM_AREA].map(op)}</div>
        {subs > 0 && (
          <Nota>
            {subs === 1 ? '1 subtarefa segue' : `${subs} subtarefas seguem`} a área da tarefa-mãe e
            fica{subs === 1 ? '' : 'm'} como está{subs === 1 ? '' : 'o'}.
          </Nota>
        )}
      </>
    );
  }
  // mover
  const ids = new Set(sel.map((x) => x.t.id));
  // Fora as próprias selecionadas, o que está dentro delas e as que repetem (não têm subtarefas).
  const destinos = percorrer(tarefas).filter(
    ({ t, maes }) => !ids.has(t.id) && !maes.some((m) => ids.has(m.id)) && !t.vez && !t.repete,
  );
  return (
    <>
      <div className="grp">
        <Op
          inicio={<Icone nome="menu" tamanho={16} />}
          rotulo="Primeiro nível (sem tarefa-mãe)"
          aoPressionar={feito(() => ap.mover(null))}
        />
      </div>
      <div className="grp lt-destinos">
        <span className="grp-tit">Subtarefa de</span>
        {destinos.map(({ t, maes }) => {
          const a = areaPorId(t.area);
          const cor = a ? tonsDaArea(a.cor, modo, tema.cores.superficie) : undefined;
          return (
            <Op
              key={t.id}
              inicio={
                a ? (
                  <span style={{ color: cor!.forte, display: 'inline-grid' }}>
                    <IconeDeArea nome={a.icone} tamanho={16} estilo="contorno" />
                  </span>
                ) : (
                  <span className="ic-vazio" />
                )
              }
              rotulo={t.titulo}
              extra={
                maes.length ? (
                  <span className="op-n lt-em">em {maes.at(-1)!.titulo}</span>
                ) : undefined
              }
              aoPressionar={feito(() => ap.mover(t.id))}
            />
          );
        })}
      </div>
    </>
  );
}

export function BarraLote({
  sel,
  tarefas,
  total,
  celular,
  base,
  ancora,
  ap,
  todas,
  sair,
}: {
  sel: { t: Tarefa; mae?: Tarefa }[];
  tarefas: Tarefa[];
  total: number;
  celular: boolean;
  base: boolean;
  ancora: HTMLElement;
  ap: AplicarLote;
  todas: () => void;
  sair: () => void;
}) {
  const [aberta, setAberta] = useState<AcaoLote | null>(null);
  const painel = useRef<HTMLDivElement>(null);
  const barra = useRef<HTMLDivElement>(null);
  useLayoutEffect(
    () => (aberta && !celular ? observarEncaixe(painel.current) : undefined),
    [aberta, celular],
  );
  useEffect(() => {
    if (!aberta) return;
    painel.current?.focus({ preventScroll: true });
    const fora = (e: Event) => {
      const x = e.target as Node;
      if (!painel.current?.contains(x) && !barra.current?.contains(x)) setAberta(null);
    };
    const t0 = setTimeout(() => document.addEventListener('mousedown', fora), 0);
    return () => {
      clearTimeout(t0);
      document.removeEventListener('mousedown', fora);
    };
  }, [aberta]);
  const n = sel.length;
  const fechar = () => setAberta(null);
  const titulo = ACOES.find((x) => x.a === aberta)?.r;
  const conteudo = aberta && n > 0 && (
    <Conteudo acao={aberta} sel={sel} tarefas={tarefas} ap={ap} fechar={fechar} />
  );
  return createPortal(
    <>
      {celular && aberta && (
        <>
          <div className="folha-veu" aria-hidden="true" onClick={fechar} />
          <div
            ref={painel}
            tabIndex={-1}
            className="folha lt-folha"
            role="dialog"
            aria-modal="true"
            aria-label={`${titulo}: ${n} selecionadas`}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation();
                fechar();
              }
            }}
          >
            <div className="folha-alca" aria-hidden="true" />
            <div className="folha-cab">
              <b>
                {titulo} · {n} {n === 1 ? 'tarefa' : 'tarefas'}
              </b>
              <Botao variante="fantasma" tamanho="pequeno" aoPressionar={fechar}>
                Fechar
              </Botao>
            </div>
            <div className="folha-corpo">{conteudo}</div>
          </div>
        </>
      )}
      <div
        ref={barra}
        className="lt"
        data-celular={celular ? '' : undefined}
        data-base={base ? '' : undefined}
        role="toolbar"
        aria-label={`${n} selecionadas`}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            if (aberta) fechar();
            else sair();
          }
        }}
      >
        <div className="lt-cont">
          <BotaoIcone icone="x" rotulo="Sair da seleção" tamanhoIcone={16} aoPressionar={sair} />
          <b aria-live="polite">
            {n === 0 ? 'Nenhuma' : n} {n === 1 ? 'selecionada' : 'selecionadas'}
          </b>
          {n < total && (
            <button type="button" className="lt-todas" onClick={todas}>
              Todas
            </button>
          )}
        </div>
        <div className="lt-acoes">
          {ACOES.map((x) => (
            <span key={x.a} className="lt-ancora">
              <button
                type="button"
                className="lt-acao"
                aria-haspopup="menu"
                aria-expanded={aberta === x.a}
                disabled={n === 0}
                onClick={() => setAberta(aberta === x.a ? null : x.a)}
              >
                <Icone nome={x.i} tamanho={celular ? 18 : 16} />
                <span>{x.r}</span>
              </button>
              {!celular && aberta === x.a && (
                <div
                  ref={painel}
                  tabIndex={-1}
                  className={`painel lt-painel${x.a === 'mover' ? ' lt-painel--largo' : ''}`}
                  role="menu"
                  aria-label={`${x.r}: ${n} selecionadas`}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.stopPropagation();
                      fechar();
                    }
                  }}
                >
                  {conteudo}
                </div>
              )}
            </span>
          ))}
          <button
            type="button"
            className="lt-acao lt-perigo"
            disabled={n === 0}
            onClick={ap.excluir}
          >
            <Icone nome="trash" tamanho={celular ? 18 : 16} />
            <span>Excluir</span>
          </button>
        </div>
      </div>
    </>,
    ancora,
  );
}
