/* Rodada 3: o que as cinco evoluções da L têm em comum. A linha é a da tela Tarefas (`No`), não uma imitação. */
import { useContext, useState, type DragEvent, type ReactNode } from 'react';
import { Icone } from '@geg-labs/react';
// @ts-expect-error `No` só é exportado no build da demonstração (ver vite.config.ts)
import { No } from '../../src/tela/App';
import { Grupo, Op, Painel } from '../../src/tela/controles';
import type { Coluna } from '../../src/tela/controles';
import { ehRapida, type Tarefa } from '../../src/tela/dados';
import { curto, diaDe, fechar } from '../../src/tela/inicio/pecas';
import { OpcoesPlano } from '../../src/tela/menu-linha';
import { AtalhosStatus, GlifoStatus, pendente } from '../../src/tela/status';
import { DIAS, HOJE } from '../../src/tela/visoes';
import { carga, COSTUMA, duracao, FOLGA, Mai, nomeDia, Trecho, useCombinado } from './combinado';
import { coisa, Ctx, Txt, type Coisa, type Densidade, type Dia } from './dia';
import { Gat, useHabitos } from './habitos3';

export type Foco = 'plano' | 'vencem' | 'replanejar' | 'feitas';
const noDia = (x: Coisa) => !!x.obj || (!!x.t?.plano && 'dia' in x.t.plano && x.t.plano.dia === 0);

export function useR3(d: Dia, verSemana: () => void) {
  const c = useContext(Ctx);
  const m = useCombinado(d);
  const hs = useHabitos();
  const [ordem, setOrdem] = useState<string[]>([]);
  const [foco, setFoco] = useState<Foco | null>(null);
  const [sel, setSel] = useState(0);
  const [abertos, setAbertos] = useState<Set<string>>(() => new Set());
  /** Estado que o app ainda não guarda para um item de objetivo (fazendo, prioridade no dia). */
  const [extra, setExtra] = useState<Record<string, Partial<Tarefa>>>({});
  const pos = (x: Coisa) => { const i = ordem.indexOf(x.id); return i < 0 ? 999 : i; };
  const plano = m.hoje.filter(noDia).sort((a, b) => pos(a) - pos(b));
  const vencem = m.hoje.filter((x) => !noDia(x));
  const tudo = new Map([...plano, ...vencem, ...m.decidir, ...m.futuro.map((f) => f.x), ...d.feitas, ...d.proximos, ...d.sugestoes.map((s) => coisa(s))].map((x) => [x.id, x]));
  const feita = (x: Coisa) => d.feitas.some((f) => f.id === x.id);

  const tarefa = (x: Coisa): Tarefa => {
    const base: Tarefa = x.t ?? {
      id: x.id, titulo: x.titulo, area: x.area.id, prio: x.prio as Tarefa['prio'], status: 'todo', objetivo: x.obj!.o.titulo,
      vez: { serie: x.id, dia: '2026-12-16', modelo: x.titulo },
    };
    return { ...base, ...extra[x.id], ...(d.saindo.has(x.id) || feita(x) ? { status: base.status === 'cancelled' ? 'cancelled' : 'done' } : {}) };
  };
  const mudar = (id: string, campo: Partial<Tarefa>) => {
    const x = tudo.get(id);
    if (!x) return d.p.acoes.mudar(id, campo.status ? { ...campo, ...fechar(campo.status) } : campo);
    const s = campo.status;
    if (s === 'done') return void (feita(x) || d.concluir(x));
    if (s && x.obj && feita(x)) return d.reabrir(x);
    if (x.obj) {
      if (s !== 'cancelled') return setExtra((e) => ({ ...e, [id]: { ...e[id], ...campo } }));
      m.mover(x, 1);
      return;
    }
    d.p.acoes.mudar(id, s ? { ...campo, ...fechar(s) } : campo);
    if (s === 'cancelled') d.avisar(x.t?.vez ? 'Pulada' : 'Cancelada', () => d.reabrir(x));
  };
  /** Põe `x` antes de `y` (ou no fim). Só muda a ordem em que aparecem. */
  const ordenar = (x: Coisa, y?: Coisa) => {
    const ids = plano.map((p) => p.id).filter((i) => i !== x.id);
    ids.splice(y ? ids.indexOf(y.id) : ids.length, 0, x.id);
    setOrdem(ids);
    if (!plano.some((p) => p.id === x.id)) m.mover(x, 0);
  };
  const andar = (x: Coisa, n: number) => {
    const i = plano.findIndex((p) => p.id === x.id);
    const ids = plano.map((p) => p.id);
    ids.splice(i, 1);
    ids.splice(Math.max(0, i + n), 0, x.id);
    setOrdem(ids);
  };
  const usarSugestoes = () => m.dar(m.decidir.map((x) => [x, m.sugestao.get(x.id) ?? 0]), 'Replanejadas nos dias sugeridos');
  return {
    d, m, hs, c, plano, vencem, replanejar: m.decidir, feitas: d.feitas, tarefa, mudar, ordenar, andar, usarSugestoes, verSemana,
    foco, setFoco, sel, setSel, celular: d.celular,
    fazendo: plano.filter((x) => tarefa(x).status === 'doing'),
    fim: !plano.length && !vencem.length && d.feitas.length > 0,
    mostra: (f: Foco) => foco == null || foco === f,
    abertos, alternar: (id: string) => setAbertos((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; }),
  };
}
export type R3 = ReturnType<typeof useR3>;

/* ------------------------------------------------------------------ a linha */
function Menu({ x, r, i, n }: { x: Coisa; r: R3; i?: number; n?: number }) {
  const t = r.tarefa(x);
  const s = t.status;
  return (
    <Painel rotulo={`Ações: ${x.titulo}`} titulo={x.titulo} largura={252} folha={r.celular} gatilho={<Gat className="r-bt" aria-label={`Mais ações de ${x.titulo}`} title="Planejar e mais"><b aria-hidden="true">⋯</b></Gat>}>
      {(fecha) => {
        const f = (g: () => void) => () => { g(); fecha(); };
        return (
          <>
            <Grupo>
              {pendente(s) && !t.filhos?.length && <Op inicio={<GlifoStatus s={s === 'doing' ? 'paused' : 'doing'} />} rotulo={s === 'doing' ? 'Parar' : 'Começar'} aoPressionar={f(() => r.mudar(x.id, { status: s === 'doing' ? 'paused' : 'doing' }))} />}
              {x.t && <Op inicio={<Icone nome="edit" tamanho={16} />} rotulo="Abrir detalhes" aoPressionar={f(() => r.d.abrir(x))} />}
              {i != null && i > 0 && <Op inicio="↑" rotulo="Subir" aoPressionar={f(() => r.andar(x, -1))} />}
              {i != null && i < n! - 1 && <Op inicio="↓" rotulo="Descer" aoPressionar={f(() => r.andar(x, 1))} />}
            </Grupo>
            {pendente(s) && (
              <OpcoesPlano valor={x.obj ? r.d.planos[x.id] : x.t?.plano} fechar={fecha}
                escolher={(p) => (p && 'dia' in p ? r.m.mover(x, p.dia) : (r.d.planejar(x, p), r.d.avisar(p ? 'Mudou de semana' : 'Saiu do plano', () => r.d.planejar(x, x.t?.plano))))} />
            )}
          </>
        );
      }}
    </Painel>
  );
}
const COLS: Record<Densidade, Coluna[]> = { compacta: [], normal: ['progresso'], detalhada: ['area', 'progresso', 'tempo'] };
/** Lista com a linha real. `estreita`: colunas auxiliares (sem progresso nem data à direita). */
export function Tarefas({ xs, r, rotulo, ordena, estreita, fim, densidade, novo, embaixo }: { /** Rodada 4: atalhos do próprio app e menu no fundo do hover. */ novo?: boolean; embaixo?: (x: Coisa) => ReactNode; xs: Coisa[]; r: R3; rotulo: string; ordena?: boolean; estreita?: boolean; fim?: (x: Coisa) => ReactNode; densidade?: Densidade }) {
  const [alvo, setAlvo] = useState<string | null>(null);
  const dens = densidade ?? (estreita ? 'compacta' : r.c.densidade);
  const detalhada = dens === 'detalhada' && !estreita;
  const larg = r.celular ? 'celular' : 'desktop';
  const prefs = { ...r.c.prefs, status: detalhada ? 'pilula' : 'compacto', posCompacto: 'inicio', destaque: 'nenhum' };
  const nada = () => {};
  const c = {
    larg, prefs, mudar: r.mudar, abertos: r.abertos, alternar: r.alternar, data: estreita && !r.celular ? undefined : 'prazo',
    abrir: (id: string) => { const x = xs.find((y) => y.id === id); if (x?.t || !x) r.d.p.linhas && r.d.abrir(x ?? ({ id, t: {} } as Coisa)); },
    aberta: null, cols: new Set(COLS[dens]), sel: new Set(), selecionando: false, selHover: false, alternarSel: nada,
    abrirMenu: (_: string, el: HTMLElement) => el.closest('.r-li')?.querySelector<HTMLElement>('.r-acoes [aria-haspopup]')?.click(),
    atalhos: false, subEm: null, subFim: false, addSub: r.d.p.acoes.addSub, fecharSub: nada,
  };
  return (
    <div className="lista r-lista" role="list" aria-label={rotulo} data-larg={larg} data-dens={dens} data-estreita={estreita ? '' : undefined}
      data-cor={prefs.fazendo} data-num={prefs.numero} data-destaque="nenhum" data-fok="nenhum" data-status={prefs.status} data-novo={novo ? '' : undefined}>
      {xs.map((x, i) => {
        const t = r.tarefa(x);
        const aberta = pendente(t.status);
        const semData = !!t.vez || t.prazo == null || !aberta;
        const fato = x.obj ? x.fato : !x.t?.prazo && x.fato?.startsWith('era') ? x.fato : undefined;
        return (
          <div key={x.id} role="listitem" className="r-li" data-id={x.id} data-s={t.status} data-semdata={semData ? '' : undefined} data-saindo={r.d.saindo.has(x.id) ? '' : undefined} data-alvo={alvo === x.id ? '' : undefined}
            {...(aberta && !r.celular ? r.m.pegar(x) : {})}
            {...(ordena ? {
              onDragOver: (e: DragEvent) => { if (r.m.levando && r.m.levando.id !== x.id) { e.preventDefault(); e.stopPropagation(); setAlvo(x.id); } },
              onDragLeave: () => setAlvo(null),
              onDrop: (e: DragEvent) => { e.preventDefault(); e.stopPropagation(); if (r.m.levando) r.ordenar(r.m.levando, x); setAlvo(null); },
            } : {})}>
            <ul role="presentation"><No l={{ t, mae: x.mae }} nivel={0} c={r.celular && semData ? { ...c, data: undefined } : c} /></ul>
            {fato && <span className="r-fato">{fato}</span>}
            <span className="r-acoes">
              {novo && aberta && !t.filhos?.length && !r.celular && <AtalhosStatus s={t.status} titulo={x.titulo} vez={!!t.vez && !x.obj} aoMudar={(s) => r.mudar(x.id, { status: s })} />}
              {!novo && aberta && !t.filhos?.length && !r.celular && (
                <>
                  <button type="button" className="r-bt" title="Concluir" aria-label={`Concluir ${x.titulo}`} onClick={() => r.mudar(x.id, { status: 'done' })}><Icone nome="check" tamanho={15} /></button>
                  {!estreita && <button type="button" className="r-bt" title={t.status === 'doing' ? 'Parar' : 'Começar'} aria-label={`${t.status === 'doing' ? 'Parar' : 'Começar'} ${x.titulo}`} onClick={() => r.mudar(x.id, { status: t.status === 'doing' ? 'paused' : 'doing' })}>{t.status === 'doing' ? <b aria-hidden="true">❙❙</b> : <Icone nome="play" tamanho={14} />}</button>}
                </>
              )}
              <Menu x={x} r={r} i={ordena ? i : undefined} n={xs.length} />
            </span>
            {fim && <span className="r-fim">{fim(x)}</span>}
            {embaixo?.(x)}
          </div>
        );
      })}
    </div>
  );
}
export const Secao = ({ titulo, n, lado, children, classe = '', ...r }: { titulo: string; n?: number; lado?: ReactNode; children: ReactNode; classe?: string } & Record<string, unknown>) => (
  <section className={`r-sec ${classe}`} aria-label={titulo} {...r}>
    <header><h3>{titulo}{n != null && <small>{n}</small>}</h3>{lado}</header>
    {children}
  </section>
);

/* ------------------------------------------------------------------ frase: resumo e filtro */
export function Resumo({ r }: { r: R3 }) {
  const { plano, vencem, replanejar, feitas } = r;
  const T = (f: Foco, txt: string) => <Trecho classe="r-trecho" ativo={r.foco === f} rotulo={`${r.foco === f ? 'Mostrar tudo' : 'Mostrar só'}: ${txt}`} aoClicar={() => { r.setSel(0); r.setFoco(r.foco === f ? null : f); }}>{txt}</Trecho>;
  const total = plano.length + feitas.length;
  const v = vencem.length, q = replanejar.length;
  return (
    <p className="r-resumo">
      {plano.length ? (
        <>{feitas.length ? <>{plano.length === 1 ? 'Falta ' : 'Faltam '}{T('plano', `${plano.length} de ${total}`)}</> : T('plano', `${plano.length} ${plano.length === 1 ? 'tarefa' : 'tarefas'} no plano`)}. </>
      ) : feitas.length ? <>Tudo feito por hoje: {T('feitas', `${feitas.length} ${feitas.length === 1 ? 'tarefa' : 'tarefas'}`)}. </> : <>Nada no plano de hoje. </>}
      {v > 0 && <>{T('vencem', `${v} ${v === 1 ? 'vence' : 'vencem'} hoje`)} e {v === 1 ? 'está' : 'estão'} fora do plano. </>}
      {q > 0 && <>{T('replanejar', `${q} para replanejar`)}.</>}
      {r.foco && <button type="button" className="k-txt r-limpar" onClick={() => r.setFoco(null)}>Mostrar tudo</button>}
    </p>
  );
}
/** Quanto do dia já está ocupado. A cor principal marca o que foi assumido. */
export function Cabe({ r }: { r: R3 }) {
  const feito = carga(r.feitas), falta = carga(r.plano), max = Math.max(COSTUMA, feito + falta);
  if (!feito && !falta) return null;
  const passa = feito + falta > COSTUMA + FOLGA;
  return (
    <span className="r-cabe" title={passa ? `Costumam caber ${duracao(COSTUMA)} num dia` : `Costuma caber ${duracao(COSTUMA)} num dia`}>
      <span aria-hidden="true"><i style={{ width: `${(feito / max) * 100}%` }} /><b style={{ width: `${(falta / max) * 100}%` }} />{passa && <u style={{ left: `${(COSTUMA / max) * 100}%` }} />}</span>
      {passa ? `${duracao(feito + falta - COSTUMA)} a mais` : `${duracao(feito + falta)} de ${duracao(COSTUMA)}`}
    </span>
  );
}

/* ------------------------------------------------------------------ blocos */
export const Plano = ({ r, titulo = 'No plano de hoje', children, sem }: { r: R3; titulo?: string; children?: ReactNode; sem?: Coisa[] }) => {
  const xs = r.plano.filter((x) => !sem?.includes(x));
  if (!r.mostra('plano')) return null;
  if (r.fim) return <div className="r-sec r-plano" {...r.m.soltar(0)}>{children}</div>;
  return (
    <Secao titulo={titulo} n={xs.length || undefined} lado={<Cabe r={r} />} classe="r-plano" {...r.m.soltar(0)}>
      {xs.length ? <Tarefas xs={xs} r={r} rotulo={titulo} ordena /> : !sem?.length && <p className="k-nada">{r.replanejar.length || r.vencem.length ? 'Escolha o que cabe hoje, ou escreva uma tarefa.' : 'Dia livre. Escreva uma tarefa, ou veja o que cabe no seu tempo.'}</p>}
      {children}
    </Secao>
  );
};
export const Vencem = ({ r }: { r: R3 }) =>
  r.vencem.length && r.mostra('vencem') ? (
    <Secao titulo="Vence hoje, fora do plano" n={r.vencem.length} classe="r-vencem">
      <Tarefas xs={r.vencem} r={r} rotulo="Vence hoje, fora do plano" fim={(x) => <button type="button" className="r-dia" onClick={() => r.m.mover(x, 0)}>Incluir</button>} />
    </Secao>
  ) : null;
/** Vencidas, deixadas para trás e objetivos sem ritmo: cada uma com um dia sugerido, aceito num toque. */
export function Replanejar({ r, estreita, recolhe, max = 7 }: { r: R3; estreita?: boolean; recolhe?: boolean; max?: number }) {
  const [aberto, setAberto] = useState(!recolhe);
  const [todas, setTodas] = useState(false);
  const xs = r.replanejar;
  if (!xs.length || !r.mostra('replanejar')) return null;
  const ver = aberto || r.foco === 'replanejar';
  const hoje = xs.filter((x) => r.m.sugestao.get(x.id) === 0);
  return (
    <Secao titulo="Para replanejar" n={xs.length} classe="r-replanejar" lado={
      <span className="k-opcoes">
        {ver && <Txt aoClicar={r.usarSugestoes}>Usar os dias sugeridos</Txt>}
        {recolhe && r.foco == null && <Txt aoClicar={() => setAberto(!aberto)}>{aberto ? 'Recolher' : 'Ver'}</Txt>}
      </span>}>
      {ver ? (
        <>
          <Tarefas xs={todas ? xs : xs.slice(0, max)} r={r} rotulo="Para replanejar" estreita={estreita} fim={(x) => {
            const dia = r.m.sugestao.get(x.id) ?? 0;
            return <button type="button" className="r-dia" title="Aceitar o dia sugerido" aria-label={`Levar ${x.titulo} para ${nomeDia(dia)}`} onClick={() => r.m.mover(x, dia)}>{nomeDia(dia)}</button>;
          }} />
          <p className="r-nota">
            {xs.length > max && <Txt aoClicar={() => setTodas(!todas)}>{todas ? 'Ver menos' : `Ver mais ${xs.length - max}`}</Txt>}
            {hoje.length > 0 && <span>Com as sugestões, hoje fica em {duracao(carga([...r.feitas, ...r.plano, ...hoje]))}.</span>}
          </p>
        </>
      ) : <p className="r-previa">{xs.map((x) => x.titulo).join(', ')}</p>}
    </Secao>
  );
}
export function Feitas({ r, aberto: a = r.fim }: { r: R3; aberto?: boolean }) {
  const [clicou, setClicou] = useState<boolean | null>(null);
  if (!r.feitas.length || !(r.foco == null || r.foco === 'feitas')) return null;
  const ver = clicou ?? (a || r.foco === 'feitas');
  return (
    <Secao titulo="Feitas hoje" n={r.feitas.length} classe="r-feitas" lado={<Txt aoClicar={() => setClicou(!ver)}>{ver ? 'Recolher' : 'Ver'}</Txt>}>
      {ver && <Tarefas xs={r.feitas} r={r} rotulo="Feitas hoje" densidade="compacta" />}
    </Secao>
  );
}
/** Sugestões que cabem no tempo escolhido. */
export function Encaixe({ r, min, estreita }: { r: R3; min: number; estreita?: boolean }) {
  const cabem = r.d.sugestoes.filter(({ t }) => ehRapida(t, min)).slice(0, 4).map((s) => coisa(s));
  return cabem.length ? (
    <Tarefas xs={cabem} r={r} rotulo={`Cabem em ${duracao(min)}`} estreita={estreita} fim={(x) => <button type="button" className="r-dia" onClick={() => r.m.mover(x, 0)}>Incluir</button>} />
  ) : <p className="k-nada">Nenhuma tarefa estimada cabe em {duracao(min)}.</p>;
}
export const Tempos = ({ min, setMin }: { min: number | null; setMin: (m: number | null) => void }) => (
  <span className="r-tempos" role="group" aria-label="Encaixar algo no tempo livre">
    {[15, 30, 60].map((v) => <Txt key={v} ativo={min === v} rotulo={`Encaixar algo de ${duracao(v)}`} aoClicar={() => setMin(min === v ? null : v)}>{duracao(v)}</Txt>)}
  </span>
);
/** Acrescentar ao dia: escrevendo, ou encaixando algo no tempo que sobrou. */
export function Entrada({ r, tempo = true }: { r: R3; tempo?: boolean }) {
  const [v, setV] = useState('');
  const [min, setMin] = useState<number | null>(null);
  return (
    <div className="r-entrada">
      <div>
        <form onSubmit={(e) => { e.preventDefault(); if (v.trim()) r.m.acrescentar(v.trim()); setV(''); }}>
          <Icone nome="plus" tamanho={15} />
          <input value={v} onChange={(e) => setV(e.target.value)} placeholder="Acrescentar tarefa" aria-label="Acrescentar tarefa ao plano de hoje" />
        </form>
        {tempo && <span className="r-livre"><span>Tempo livre?</span><Tempos min={min} setMin={setMin} /></span>}
      </div>
      {min != null && <Encaixe r={r} min={min} />}
    </div>
  );
}

/* ------------------------------------------------------------------ dias */
export const semanaDe = (r: R3, desloc = 0) =>
  Array.from({ length: 7 }, (_, i) => {
    const rel = i - HOJE.getDay() + desloc * 7;
    return { rel, n: rel === 0 ? r.plano.length + r.vencem.length : rel > 0 ? r.m.doDia(rel).length : r.m.passado.filter((x) => x.t?.fechada === -rel).length, ev: r.d.agenda.some((e) => e.dia === rel) };
  });
export function Faixa({ r }: { r: R3 }) {
  const [s, setS] = useState(0);
  return (
    <div className="r-faixa" role="group" aria-label="Semana">
      <button type="button" className="r-bt" aria-label="Semana anterior" disabled={s === 0} onClick={() => setS(s - 1)}>‹</button>
      {semanaDe(r, s).map((x) => (
        <button key={x.rel} type="button" className="r-fd" aria-pressed={r.sel === x.rel} data-hoje={x.rel === 0 ? '' : undefined} data-passado={x.rel < 0 ? '' : undefined}
          aria-label={`${DIAS[diaDe(x.rel).getDay()]} ${diaDe(x.rel).getDate()}, ${x.n} tarefas${x.ev ? ', com evento' : ''}`} onClick={() => { r.setFoco(null); r.setSel(r.sel === x.rel ? 0 : x.rel); }} {...r.m.soltar(x.rel)}>
          <small>{DIAS[diaDe(x.rel).getDay()]}</small><b>{diaDe(x.rel).getDate()}</b><small>{x.n || (x.ev ? '·' : '')}</small>
        </button>
      ))}
      <button type="button" className="r-bt" aria-label="Próxima semana" onClick={() => setS(s + 1)}>›</button>
    </div>
  );
}
export function DoDia({ r, rel, estreita, titulo, lado }: { r: R3; rel: number; estreita?: boolean; titulo?: string; lado?: ReactNode }) {
  const xs = rel > 0 ? r.m.doDia(rel) : r.m.passado.filter((x) => x.t?.fechada === -rel);
  const ev = r.d.agenda.filter((e) => e.dia === rel);
  const t = titulo ?? (rel === -1 ? 'Ontem' : rel < 0 ? Mai(curto(rel)) : Mai(nomeDia(rel)));
  return (
    <Secao titulo={t} n={xs.length || undefined} classe="r-dodia" lado={lado ?? (xs.length > 0 && rel > 0 ? <small className="r-cabe">{duracao(carga(xs))}</small> : undefined)} {...(rel > 0 ? r.m.soltar(rel) : {})}>
      {ev.map((e) => <p key={e.id} className="r-ev">{e.titulo}</p>)}
      {xs.length ? <Tarefas xs={xs} r={r} rotulo={t} estreita={estreita} /> : <p className="k-nada">{rel > 0 ? (r.celular ? 'Nada planejado.' : 'Nada planejado. Arraste uma tarefa para cá.') : 'Nada concluído.'}</p>}
    </Secao>
  );
}
