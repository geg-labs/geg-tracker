/* Componente 8c: ações na linha (em avaliação, rodada 1). Menu de contexto da tarefa: botão direito (ou tecla de
menu / Shift+F10) no computador, segurar no celular. Nada novo aparece visível na linha.
Itens: planejar (Hoje, Amanhã, Esta semana, Próxima semana, Outro dia, Sem plano), adicionar subtarefa, duplicar,
abrir e excluir (com desfazer). O objetivo fica no detalhe e na tela Mês (decisão do usuário).
Formas em comparação: computador `secoes` (atalhos de planejar no topo; "Outro dia" troca o conteúdo no lugar) ou
`submenu` (Planejar abre um submenu ao lado); celular `opcoes` (segue as opções: junto da linha ou folha) ou
`compacto` (a tarefa se destaca e um menu pequeno abre logo acima dela). */
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as KE, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Botao, Icone } from '@geg-labs/react';
import type { NomeIcone } from '@geg-labs/core';
import type { Plano, Tarefa } from './dados';
import { Op } from './controles';
import { dataCurta, deIso, iso } from './detalhe';
import { rotuloPrazo } from './visoes';
import { encaixar, observarEncaixe } from './encaixe';

export type FormaMenuD = 'secoes' | 'submenu';
export type FormaMenuC = 'opcoes' | 'compacto';
/** Onde o menu abre: no ponteiro (computador), preso à linha, numa folha ou compacto sobre a tarefa. */
export type ModoMenu = 'cursor' | 'linha' | 'folha' | 'compacto';
/** Alvo do menu: tarefa e ponto (relativo à moldura) onde abrir. */
export interface AlvoMenu { id: string; x: number; y: number; linha: HTMLElement; /** Aberto pelo teclado: o foco vai ao primeiro item. */ teclado?: boolean; /** Compacto: menu acima ou abaixo da tarefa. */ lado?: 'cima' | 'baixo' }
export interface AcoesMenu {
  planejar: (id: string, plano: Plano | undefined) => void;
  addSub: (id: string) => void;
  duplicar: (id: string) => void;
  abrir: (id: string) => void;
  excluir: (id: string) => void;
}

const RAPIDOS: { r: string; curto: string; mini: string; i: NomeIcone; p: Plano }[] = [
  { r: 'Hoje', curto: 'Hoje', mini: 'Hoje', i: 'sun', p: { dia: 0 } },
  { r: 'Amanhã', curto: 'Amanhã', mini: 'Amanhã', i: 'chev', p: { dia: 1 } },
  { r: 'Esta semana', curto: 'Esta semana', mini: 'Semana', i: 'box', p: { semana: 0 } },
  { r: 'Próxima semana', curto: 'Próx. semana', mini: 'Próxima', i: 'play', p: { semana: 1 } },
];
const igual = (a?: Plano, b?: Plano) => !!a && !!b && JSON.stringify(a) === JSON.stringify(b);
export const rotuloPlanoAcao = (p?: Plano) => (!p ? 'Sem plano' : 'dia' in p ? `Planejada para ${rotuloPrazo(p.dia).toLowerCase()}` : p.semana === 0 ? 'Planejada para esta semana' : 'Planejada para a próxima semana');

/** Escolher um dia: campo de data. */
function OutroDia({ valor, aoEscolher }: { valor?: Plano; aoEscolher: (d: number) => void }) {
  return (
    <label className="dp-campo-data cm-data">
      <Icone nome="cal" tamanho={16} />
      <input type="date" value={valor && 'dia' in valor ? iso(valor.dia) : ''} aria-label="Escolher dia" onChange={(e) => { if (e.target.value) aoEscolher(deIso(e.target.value)); }} />
    </label>
  );
}

/** Conteúdo em seções: atalhos de planejar no topo, depois as ações. "Outro dia" troca o conteúdo, com voltar. */
function Secoes({ t, mae, a, fechar, compacto }: { t: Tarefa; mae?: Tarefa; a: AcoesMenu; fechar: () => void; compacto?: boolean }) {
  const [dia, setDia] = useState(false);
  const feito = (f: () => void) => () => { f(); fechar(); };
  if (dia) {
    return (
      <>
        <button type="button" className="cr-voltar cm-voltar" onClick={() => setDia(false)}><Icone nome="chev" tamanho={16} />Outro dia</button>
        <OutroDia valor={t.plano} aoEscolher={(d) => { a.planejar(t.id, { dia: d }); fechar(); }} />
      </>
    );
  }
  return (
    <>
      <div className="cm-plano" role="group" aria-label="Planejar">
        {RAPIDOS.map((x) => (
          <button key={x.r} type="button" className="cm-rapido" aria-pressed={igual(t.plano, x.p)} aria-label={`Planejar: ${x.r}`} onClick={feito(() => a.planejar(t.id, x.p))}>
            <Icone nome={x.i} tamanho={16} /><span>{compacto ? x.mini : x.curto}</span>
          </button>
        ))}
      </div>
      <div className="grp">
        <Op inicio={<Icone nome="cal" tamanho={16} />} rotulo="Outro dia…" extra={t.plano && 'dia' in t.plano && t.plano.dia > 1 ? <span className="op-n">{dataCurta(t.plano.dia)}</span> : undefined} aoPressionar={() => setDia(true)} />
        {t.plano && <Op inicio={<Icone nome="x" tamanho={16} />} rotulo="Sem plano" aoPressionar={feito(() => a.planejar(t.id, undefined))} />}
      </div>
      {compacto ? (
        <div className="cm-plano cm-acoes" role="group" aria-label="Ações">
          {!mae && <button type="button" className="cm-rapido" onClick={feito(() => a.addSub(t.id))}><Icone nome="branch" tamanho={16} /><span>Subtarefa</span></button>}
          <button type="button" className="cm-rapido" onClick={feito(() => a.duplicar(t.id))}><Icone nome="copy" tamanho={16} /><span>Duplicar</span></button>
          <button type="button" className="cm-rapido" onClick={feito(() => a.abrir(t.id))}><Icone nome="ext" tamanho={16} /><span>Abrir</span></button>
          <button type="button" className="cm-rapido cm-perigo" onClick={feito(() => a.excluir(t.id))}><Icone nome="trash" tamanho={16} /><span>Excluir</span></button>
        </div>
      ) : <Acoes t={t} mae={mae} a={a} feito={feito} />}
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
      </div>
      <div className="grp">
        <button type="button" className="op cm-perigo" onClick={feito(() => a.excluir(t.id))}>
          <span className="op-ini"><Icone nome="trash" tamanho={16} /></span><span className="op-txt">Excluir</span>
        </button>
      </div>
    </>
  );
}

/** Menu clássico: "Planejar" abre um submenu ao lado (passar o mouse, Enter ou seta para a direita). */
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
          <button type="button" className="op" aria-haspopup="menu" aria-expanded={sub} onClick={() => setSub(true)}
            onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); setSub(true); requestAnimationFrame(() => caixa.current?.querySelector<HTMLElement>('.op')?.focus()); } }}>
            <span className="op-ini"><Icone nome="sun" tamanho={16} /></span><span className="op-txt">Planejar</span>
            {t.plano && <span className="op-n">{rotuloPlanoAcao(t.plano).replace('Planejada para ', '')}</span>}
            <span className="cm-seta"><Icone nome="chev" tamanho={14} /></span>
          </button>
          {sub && (
            <div ref={caixa} className="painel cm-sub" role="menu" aria-label="Planejar" onKeyDown={(e) => { if (e.key === 'ArrowLeft' || e.key === 'Escape') { e.stopPropagation(); setSub(false); } }}>
              <div className="grp">
                {RAPIDOS.map((x) => <Op key={x.r} radio inicio={<Icone nome={x.i} tamanho={16} />} rotulo={x.r} marcado={igual(t.plano, x.p)} extra={'dia' in x.p ? <span className="op-n">{dataCurta(x.p.dia)}</span> : undefined} aoPressionar={feito(() => a.planejar(t.id, x.p))} />)}
              </div>
              <div className="grp"><span className="grp-tit">Outro dia</span><OutroDia valor={t.plano} aoEscolher={(d) => { a.planejar(t.id, { dia: d }); fechar(); }} /></div>
              {t.plano && <div className="grp"><Op inicio={<Icone nome="x" tamanho={16} />} rotulo="Sem plano" aoPressionar={feito(() => a.planejar(t.id, undefined))} /></div>}
            </div>
          )}
        </div>
      </div>
      <Acoes t={t} mae={mae} a={a} feito={feito} />
    </>
  );
}

export function MenuLinha({ alvo, t, mae, modo, forma, ancora, acoes, fechar }: {
  alvo: AlvoMenu; t: Tarefa; mae?: Tarefa; modo: ModoMenu; forma: FormaMenuD; ancora: HTMLElement; acoes: AcoesMenu; fechar: () => void;
}) {
  const caixa = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => (modo === 'folha' ? undefined : observarEncaixe(caixa.current)), [modo]);
  useEffect(() => {
    const c = caixa.current;
    (alvo.teclado ? c?.querySelector<HTMLElement>('.cm-rapido, .op') : c)?.focus({ preventScroll: true });
    const fora = (e: Event) => { if (!caixa.current?.contains(e.target as Node)) fechar(); };
    const t0 = setTimeout(() => { document.addEventListener('mousedown', fora); document.addEventListener('touchstart', fora); }, 0);
    const rolou = () => { if (modo === 'cursor') fechar(); };
    window.addEventListener('wheel', rolou, { passive: true });
    return () => { clearTimeout(t0); document.removeEventListener('mousedown', fora); document.removeEventListener('touchstart', fora); window.removeEventListener('wheel', rolou); };
  }, [fechar, modo, alvo.teclado]);
  // Compacto: a linha se destaca acima do véu enquanto o menu está aberto.
  useEffect(() => {
    if (modo !== 'compacto') return;
    alvo.linha.classList.add('ln--erguida');
    return () => alvo.linha.classList.remove('ln--erguida');
  }, [modo, alvo.linha]);
  const tecla = (e: KE) => {
    if (e.key === 'Escape') { e.stopPropagation(); fechar(); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const f = [...(caixa.current?.querySelectorAll<HTMLElement>(':scope > * .op, :scope > .op, .cm-rapido') ?? [])].filter((x) => !x.closest('.cm-sub'));
    const i = f.indexOf(document.activeElement as HTMLElement);
    e.preventDefault();
    if (i < 0) { f[e.key === 'ArrowDown' ? 0 : f.length - 1]?.focus(); return; }
    f[(i + (e.key === 'ArrowDown' ? 1 : f.length - 1)) % f.length]?.focus();
  };
  const corpo: ReactNode = modo === 'cursor' && forma === 'submenu'
    ? <ComSubmenu t={t} mae={mae} a={acoes} fechar={fechar} />
    : <Secoes t={t} mae={mae} a={acoes} fechar={fechar} compacto={modo === 'compacto'} />;

  if (modo === 'folha') {
    return createPortal(
      <>
        <div className="folha-veu" aria-hidden="true" />
        <div ref={caixa} tabIndex={-1} className="folha cm-folha" role="dialog" aria-modal="true" aria-label={`Ações: ${t.titulo}`} onKeyDown={tecla}>
          <div className="folha-alca" aria-hidden="true" />
          <div className="folha-cab"><b className="cm-folha-tit">{t.titulo}</b><Botao variante="fantasma" tamanho="pequeno" aoPressionar={fechar}>Fechar</Botao></div>
          <div className="folha-corpo">{corpo}</div>
        </div>
      </>, ancora);
  }
  return createPortal(
    <>
      {modo === 'compacto' && <div className="folha-veu cm-veu" aria-hidden="true" />}
      <div className="cm-ponto" data-modo={modo} data-lado={alvo.lado} style={{ left: alvo.x, top: alvo.y }}>
        <div ref={caixa} tabIndex={-1} className={`painel painel--esq cm cm--${modo}${modo === 'cursor' && forma === 'submenu' ? ' cm--com-sub' : ''}`} role="menu" aria-label={`Ações: ${t.titulo}`} onKeyDown={tecla}>
          {modo !== 'compacto' && <div className="painel-cab cm-cab">{t.titulo}</div>}
          {corpo}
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
