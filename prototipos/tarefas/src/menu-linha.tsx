/* Componente 8c: ações na linha (rodada 2). Menu de contexto da tarefa: botão direito (ou Shift+F10) no
computador, segurar no celular. Nada novo aparece visível na linha.
Itens: Planejar ▸ (uma linha só: Hoje, Amanhã, Esta semana, Próxima semana, Outro dia, Sem plano), adicionar
subtarefa, duplicar, abrir e excluir (com desfazer). O objetivo fica no detalhe e na tela de objetivos.
Decisões da rodada 1: computador com **submenu**; celular com o menu **junto da tarefa** (perto dela, abaixo ou
acima se não couber), com a tarefa **destacada sobre um véu**. */
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as KE } from 'react';
import { createPortal } from 'react-dom';
import { Icone } from '@geg-labs/react';
import type { NomeIcone } from '@geg-labs/core';
import type { Plano, Tarefa } from './dados';
import { Op } from './controles';
import { dataCurta, deIso, iso } from './detalhe';
import { rotuloPrazo } from './visoes';
import { encaixar, observarEncaixe } from './encaixe';

/** Onde o menu abre: no ponteiro (computador) ou junto da tarefa destacada (celular). */
export type ModoMenu = 'cursor' | 'junto';
/** Alvo do menu: tarefa e ponto (relativo à moldura) onde abrir. */
export interface AlvoMenu { id: string; x: number; y: number; linha: HTMLElement; /** Aberto pelo teclado: o foco vai ao primeiro item. */ teclado?: boolean; /** Celular: menu abaixo ou acima da tarefa. */ lado?: 'cima' | 'baixo' }
export interface AcoesMenu {
  planejar: (id: string, plano: Plano | undefined) => void;
  addSub: (id: string) => void;
  duplicar: (id: string) => void;
  abrir: (id: string) => void;
  excluir: (id: string) => void;
  /** 8d: entrar na seleção em lote com esta tarefa marcada (quando o modo de seleção usa o menu). */
  selecionar?: (id: string) => void;
}

const RAPIDOS: { r: string; i: NomeIcone; p: Plano }[] = [
  { r: 'Hoje', i: 'sun', p: { dia: 0 } },
  { r: 'Amanhã', i: 'chev', p: { dia: 1 } },
  { r: 'Esta semana', i: 'box', p: { semana: 0 } },
  { r: 'Próxima semana', i: 'play', p: { semana: 1 } },
];
const igual = (a?: Plano, b?: Plano) => !!a && !!b && JSON.stringify(a) === JSON.stringify(b);
export const rotuloPlanoAcao = (p?: Plano) => (!p ? 'Sem plano' : 'dia' in p ? `Planejada para ${rotuloPrazo(p.dia).toLowerCase()}` : p.semana === 0 ? 'Planejada para esta semana' : 'Planejada para a próxima semana');
const valorPlano = (p?: Plano) => (p ? rotuloPlanoAcao(p).replace('Planejada para ', '') : undefined);

/** Escolher um dia: campo de data. */
function OutroDia({ valor, aoEscolher }: { valor?: Plano; aoEscolher: (d: number) => void }) {
  return (
    <label className="dp-campo-data cm-data">
      <Icone nome="cal" tamanho={16} />
      <input type="date" value={valor && 'dia' in valor ? iso(valor.dia) : ''} aria-label="Escolher dia" onChange={(e) => { if (e.target.value) aoEscolher(deIso(e.target.value)); }} />
    </label>
  );
}

/** Opções de planejar (submenu, no lugar do menu no celular, e na barra de lote). */
export function OpcoesPlano({ valor, escolher, fechar, semPlano }: { valor?: Plano; escolher: (p: Plano | undefined) => void; fechar: () => void; /** mostra "Sem plano" mesmo sem valor (lote) */ semPlano?: boolean }) {
  const feito = (p: Plano | undefined) => () => { escolher(p); fechar(); };
  return (
    <>
      <div className="grp">
        {RAPIDOS.map((x) => <Op key={x.r} radio inicio={<Icone nome={x.i} tamanho={16} />} rotulo={x.r} marcado={igual(valor, x.p)} extra={'dia' in x.p ? <span className="op-n">{dataCurta(x.p.dia)}</span> : undefined} aoPressionar={feito(x.p)} />)}
      </div>
      <div className="grp"><span className="grp-tit">Outro dia</span><OutroDia valor={valor} aoEscolher={(d) => { escolher({ dia: d }); fechar(); }} /></div>
      {(valor || semPlano) && <div className="grp"><Op inicio={<Icone nome="x" tamanho={16} />} rotulo="Sem plano" aoPressionar={feito(undefined)} /></div>}
    </>
  );
}

function Acoes({ t, mae, a, feito }: { t: Tarefa; mae?: Tarefa; a: AcoesMenu; feito: (f: () => void) => () => void }) {
  return (
    <>
      <div className="grp">
        {!mae && <Op inicio={<Icone nome="branch" tamanho={16} />} rotulo="Adicionar subtarefa" aoPressionar={feito(() => a.addSub(t.id))} />}
        <Op inicio={<Icone nome="copy" tamanho={16} />} rotulo="Duplicar" aoPressionar={feito(() => a.duplicar(t.id))} />
        <Op inicio={<Icone nome="ext" tamanho={16} />} rotulo="Abrir" aoPressionar={feito(() => a.abrir(t.id))} />
        {a.selecionar && <Op inicio={<Icone nome="check" tamanho={16} />} rotulo="Selecionar" aoPressionar={feito(() => a.selecionar!(t.id))} />}
      </div>
      <div className="grp">
        <button type="button" className="op cm-perigo" onClick={feito(() => a.excluir(t.id))}>
          <span className="op-ini"><Icone nome="trash" tamanho={16} /></span><span className="op-txt">Excluir</span>
        </button>
      </div>
    </>
  );
}

/** Linha "Planejar ▸", com o plano atual à direita. */
function LinhaPlanejar({ t, aberto, ...p }: { t: Tarefa; aberto: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className="op" aria-haspopup="menu" aria-expanded={aberto} {...p}>
      <span className="op-ini"><Icone nome="sun" tamanho={16} /></span><span className="op-txt">Planejar</span>
      {t.plano && <span className="op-n">{valorPlano(t.plano)}</span>}
      <span className="cm-seta"><Icone nome="chev" tamanho={14} /></span>
    </button>
  );
}

/** Computador: "Planejar" abre um submenu ao lado (passar o mouse, clique ou seta para a direita). */
function ComSubmenu({ t, mae, a, fechar }: { t: Tarefa; mae?: Tarefa; a: AcoesMenu; fechar: () => void }) {
  const [sub, setSub] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const feito = (f: () => void) => () => { f(); fechar(); };
  // Submenu vira para a esquerda quando não cabe à direita.
  useLayoutEffect(() => {
    const el = caixa.current; if (!sub || !el) return;
    el.classList.remove('cm-sub--esq');
    const lim = el.closest('.moldura')?.getBoundingClientRect();
    if (lim && el.getBoundingClientRect().right > lim.right - 8) el.classList.add('cm-sub--esq');
    encaixar(el, 8, false);
  }, [sub]);
  return (
    <>
      <div className="grp">
        <div className="cm-item-sub" onMouseEnter={() => setSub(true)} onMouseLeave={() => setSub(false)}>
          <LinhaPlanejar t={t} aberto={sub} onClick={() => setSub(true)}
            onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); setSub(true); requestAnimationFrame(() => caixa.current?.querySelector<HTMLElement>('.op')?.focus()); } }} />
          {sub && (
            <div ref={caixa} className="painel cm-sub" role="menu" aria-label="Planejar" onKeyDown={(e) => { if (e.key === 'ArrowLeft' || e.key === 'Escape') { e.stopPropagation(); setSub(false); } }}>
              <OpcoesPlano valor={t.plano} escolher={(p) => a.planejar(t.id, p)} fechar={fechar} />
            </div>
          )}
        </div>
      </div>
      <Acoes t={t} mae={mae} a={a} feito={feito} />
    </>
  );
}

/** Celular: "Planejar" troca o conteúdo do menu no lugar, com voltar (sem painel por cima de painel). */
function NoLugar({ t, mae, a, fechar }: { t: Tarefa; mae?: Tarefa; a: AcoesMenu; fechar: () => void }) {
  const [plano, setPlano] = useState(false);
  const raiz = useRef<HTMLSpanElement>(null);
  // ao trocar o conteúdo, o foco vai para o primeiro botão (voltar ou Planejar)
  const trocar = (v: boolean) => { setPlano(v); requestAnimationFrame(() => raiz.current?.parentElement?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true })); };
  const feito = (f: () => void) => () => { f(); fechar(); };
  if (plano) return (
    <>
      <span ref={raiz} hidden />
      <button type="button" className="cr-voltar cm-voltar" onClick={() => trocar(false)}><Icone nome="chev" tamanho={16} />Planejar</button>
      <OpcoesPlano valor={t.plano} escolher={(p) => a.planejar(t.id, p)} fechar={fechar} />
    </>
  );
  return (
    <>
      <span ref={raiz} hidden />
      <div className="grp"><LinhaPlanejar t={t} aberto={false} onClick={() => trocar(true)} /></div>
      <Acoes t={t} mae={mae} a={a} feito={feito} />
    </>
  );
}

export function MenuLinha({ alvo, t, mae, modo, ancora, acoes, fechar }: {
  alvo: AlvoMenu; t: Tarefa; mae?: Tarefa; modo: ModoMenu; ancora: HTMLElement; acoes: AcoesMenu; fechar: () => void;
}) {
  const caixa = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => observarEncaixe(caixa.current), []);
  useEffect(() => {
    const c = caixa.current;
    (alvo.teclado ? c?.querySelector<HTMLElement>('.op') : c)?.focus({ preventScroll: true });
    const fora = (e: Event) => { if (!caixa.current?.contains(e.target as Node)) fechar(); };
    const t0 = setTimeout(() => { document.addEventListener('mousedown', fora); document.addEventListener('touchstart', fora); }, 0);
    const rolou = () => { if (modo === 'cursor') fechar(); };
    window.addEventListener('wheel', rolou, { passive: true });
    // Esc fecha mesmo quando o foco saiu do menu (ex.: o conteúdo trocou no lugar)
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && !caixa.current?.contains(document.activeElement)) fechar(); };
    document.addEventListener('keydown', esc);
    return () => { clearTimeout(t0); document.removeEventListener('keydown', esc); document.removeEventListener('mousedown', fora); document.removeEventListener('touchstart', fora); window.removeEventListener('wheel', rolou); };
  }, [fechar, modo, alvo.teclado]);
  // Celular: a tarefa se destaca acima do véu enquanto o menu está aberto.
  useEffect(() => {
    if (modo !== 'junto') return;
    alvo.linha.classList.add('ln--erguida');
    return () => alvo.linha.classList.remove('ln--erguida');
  }, [modo, alvo.linha]);
  const tecla = (e: KE) => {
    if (e.key === 'Escape') { e.stopPropagation(); fechar(); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const f = [...(caixa.current?.querySelectorAll<HTMLElement>('.op') ?? [])].filter((x) => !x.closest('.cm-sub'));
    const i = f.indexOf(document.activeElement as HTMLElement);
    e.preventDefault();
    if (i < 0) { f[e.key === 'ArrowDown' ? 0 : f.length - 1]?.focus(); return; }
    f[(i + (e.key === 'ArrowDown' ? 1 : f.length - 1)) % f.length]?.focus();
  };
  return createPortal(
    <>
      {modo === 'junto' && <div className="folha-veu cm-veu" aria-hidden="true" />}
      <div className="cm-ponto" data-modo={modo} data-lado={alvo.lado} style={{ left: alvo.x, top: alvo.y }}>
        <div ref={caixa} tabIndex={-1} className={`painel painel--esq cm cm--${modo}`} role="menu" aria-label={`Ações: ${t.titulo}`} onKeyDown={tecla}>
          {modo === 'cursor' && <div className="painel-cab cm-cab">{t.titulo}</div>}
          {modo === 'cursor' ? <ComSubmenu t={t} mae={mae} a={acoes} fechar={fechar} /> : <NoLugar t={t} mae={mae} a={acoes} fechar={fechar} />}
        </div>
      </div>
    </>, ancora);
}

/** Segurar (celular): ~450 ms sem mover abre o menu; o toque que segue não abre o detalhe. */
export function useSegurar(aoSegurar: (el: HTMLElement) => void) {
  const r = useRef<{ t: number; x: number; y: number; el: HTMLElement | null; disparou: boolean }>({ t: 0, x: 0, y: 0, el: null, disparou: false });
  const parar = () => clearTimeout(r.current.t);
  return {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      const el = e.currentTarget;
      r.current = { ...r.current, x: e.clientX, y: e.clientY, el, disparou: false };
      parar();
      r.current.t = window.setTimeout(() => { r.current.disparou = true; aoSegurar(el); navigator.vibrate?.(8); }, 450);
    },
    onPointerMove: (e: React.PointerEvent) => { if (Math.hypot(e.clientX - r.current.x, e.clientY - r.current.y) > 8) parar(); },
    onPointerUp: parar,
    onPointerCancel: parar,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    /** Depois de segurar, o clique não abre o detalhe. */
    segurou: () => { const d = r.current.disparou; r.current.disparou = false; return d; },
  };
}

/* ------------------------------------------------------------------ dados: duplicar, excluir e desfazer */
let seqDup = 0;
/** Cópia com ids novos, de volta a "a fazer" (o resto vem junto, inclusive as subtarefas). */
export const clonar = (t: Tarefa): Tarefa => ({ ...t, id: `d${++seqDup}`, status: 'todo', fechada: undefined, criada: 0, filhos: t.filhos?.map(clonar) });
/** Insere `nova` logo depois de `id`, no mesmo nível. */
export const inserirApos = (ts: Tarefa[], id: string, nova: Tarefa): Tarefa[] =>
  ts.flatMap((t) => (t.id === id ? [t, nova] : [t.filhos ? { ...t, filhos: inserirApos(t.filhos, id, nova) } : t]));
export interface Local { t: Tarefa; maeId?: string; i: number }
export function localizar(ts: Tarefa[], id: string): Local | undefined {
  for (const [i, t] of ts.entries()) {
    if (t.id === id) return { t, i };
    const j = t.filhos?.findIndex((x) => x.id === id) ?? -1;
    if (j >= 0) return { t: t.filhos![j]!, maeId: t.id, i: j };
  }
  return undefined;
}
/** Devolve a tarefa excluída ao mesmo lugar. */
export function reinserir(ts: Tarefa[], l: Local): Tarefa[] {
  const em = (xs: Tarefa[]) => [...xs.slice(0, l.i), l.t, ...xs.slice(l.i)];
  return l.maeId ? ts.map((t) => (t.id === l.maeId ? { ...t, filhos: em(t.filhos ?? []) } : t)) : em(ts);
}

/** Linha "+ Adicionar subtarefa" no fim das subtarefas (como no Notion). Enter adiciona e o campo continua aberto;
Esc, ou sair com o campo vazio, fecha. `fixa`: a linha aparece sempre que a lista está aberta; sem ela, só o campo
aberto pelo menu. */
export function NovaSub({ mae, nivel, abrirJa, fixa, adicionar, aoFechar }: { mae: Tarefa; nivel: number; abrirJa: boolean; fixa: boolean; adicionar: (titulo: string) => void; aoFechar: () => void }) {
  const [ed, setEd] = useState(abrirJa);
  const [v, setV] = useState('');
  useEffect(() => { if (abrirJa) setEd(true); }, [abrirJa]);
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ed) campo.current?.focus({ preventScroll: false }); }, [ed]);
  const fechar = () => { setEd(false); setV(''); aoFechar(); };
  const estilo = { '--nivel': nivel } as React.CSSProperties;
  if (!ed) return fixa ? (
    <li className="no"><button type="button" className="cm-novasub" style={estilo} onClick={() => setEd(true)}><span className="cr-mais"><Icone nome="plus" tamanho={15} /></span><span>Adicionar subtarefa</span></button></li>
  ) : null;
  return (
    <li className="no">
      <div className="cm-novasub cm-novasub--campo" style={estilo}>
        <span className="cr-mais"><Icone nome="plus" tamanho={15} /></span>
        <input ref={campo} value={v} placeholder="Nova subtarefa" aria-label={`Nova subtarefa em ${mae.titulo}`} onChange={(e) => setV(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') { e.stopPropagation(); fechar(); }
            if (e.key === 'Enter' && v.trim()) { adicionar(v.trim()); setV(''); }
          }}
          onBlur={() => { if (!v.trim()) fechar(); }} />
      </div>
    </li>
  );
}
