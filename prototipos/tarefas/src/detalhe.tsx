/* Componente 8a: detalhe da tarefa. Mesmo conteúdo em todas as formas (painel ao lado, janela central, na linha,
junto da linha, embaixo; folha, tela cheia ou na linha no celular) e quatro estilos de propriedades (lista,
etiquetas, blocos, frase). Cada propriedade abre um painel (folha no celular) com as opções. */
import { forwardRef, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as KE, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { BotaoIcone, Dica, Icone, Menu, Segmentado, useGeg } from '@geg-labs/react';
import type { NomeIcone } from '@geg-labs/core';
import { AREAS, progDe, statusDe, type Nota, type Plano, type Prioridade, type Status, type Tarefa, type TipoNota } from './dados';
import { tonsDaArea } from './areas';
import { GlifoStatus, Pilula, STATUS, SeletorStatus, pendente } from './status';
import { IndicadorPrio, NIVEIS, tonsPrio } from './prioridade';
import { IndicadorProg } from './progresso';
import { Glifo, Grupo, IcArea, Op, Painel, useTons } from './controles';
import { DIAS, HOJE, MESES, rotuloPrazo } from './visoes';

export type FormaDetalhe = 'lateral' | 'dialogo' | 'linha' | 'ancorado' | 'inferior';
export type FormaDetalheCel = 'folha' | 'pagina' | 'linha';
/** Estilo das propriedades · como mostrar um valor que não se edita aqui · como mostrar um valor herdado da mãe. */
export type EstiloDetalhe = 'lista' | 'etiquetas' | 'blocos' | 'frase';
export type Bloqueio = 'cadeado' | 'ramo' | 'dica';
export type Heranca = 'icone' | 'atenuado' | 'nada';
export type VisualDetalhe = { estilo: EstiloDetalhe; bloqueio: Bloqueio; heranca: Heranca };
export type Acoes = {
  mudar: (id: string, campo: Partial<Tarefa>) => void;
  addSub: (paiId: string, titulo: string) => void;
  excluir: (id: string) => void;
};

/* ------------------------------------------------------------------ dados */
export function acharTarefa(ts: Tarefa[], id: string): { t: Tarefa; mae?: Tarefa } | undefined {
  for (const t of ts) {
    if (t.id === id) return { t };
    const f = t.filhos?.find((x) => x.id === id);
    if (f) return { t: f, mae: t };
  }
  return undefined;
}
/** Muda uma tarefa. Trocar a área da tarefa-mãe leva as subtarefas junto (elas não têm área própria na tela). */
export const aplicar = (ts: Tarefa[], id: string, campo: Partial<Tarefa>): Tarefa[] =>
  ts.map((t) => (t.id === id
    ? { ...t, ...campo, ...(campo.area && t.filhos ? { filhos: t.filhos.map((f) => ({ ...f, area: campo.area! })) } : {}) }
    : t.filhos ? { ...t, filhos: aplicar(t.filhos, id, campo) } : t));
export const remover = (ts: Tarefa[], id: string): Tarefa[] =>
  ts.filter((t) => t.id !== id).map((t) => (t.filhos ? { ...t, filhos: remover(t.filhos, id) } : t));
let seq = 0;
export const adicionarSub = (ts: Tarefa[], paiId: string, titulo: string): Tarefa[] =>
  ts.map((t) => (t.id === paiId ? { ...t, filhos: [...(t.filhos ?? []), { id: `n${++seq}`, titulo, area: t.area, prio: null, status: 'todo' as Status, criada: 0 }] } : t));

/* ------------------------------------------------------------------ datas (relativas a hoje, 14/12/2026) */
const pad = (n: number) => String(n).padStart(2, '0');
const diaDe = (d: number) => { const x = new Date(HOJE); x.setDate(x.getDate() + d); return x; };
const iso = (d: number) => { const x = diaDe(d); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; };
const deIso = (s: string) => Math.round((new Date(`${s}T00:00`).getTime() - HOJE.getTime()) / 864e5);
const dataCurta = (d: number) => { const x = diaDe(d); return `${DIAS[x.getDay()]}, ${x.getDate()} ${MESES[x.getMonth()]}`; };
/** Rótulo relativo e, quando ele não diz o dia, a data ao lado. */
function Dia({ d, tom }: { d: number; tom?: boolean }) {
  const r = rotuloPrazo(d);
  const completa = d <= 1;
  return (
    <span className="dp-dia" data-tom={tom ? (d < 0 ? 'atraso' : d === 0 ? 'hoje' : undefined) : undefined}>
      {r}{completa && <small>{dataCurta(d)}</small>}
    </span>
  );
}
const rotuloPlano = (p: Plano) => ('dia' in p ? null : p.semana === 0 ? 'Esta semana' : 'Próxima semana');

/* ------------------------------------------------------------------ peças comuns */
/** Opções de dia: atalhos, um campo de data e "sem". */
function OpsDia({ atalhos, valor, aoMudar, rotuloSem, fechar }: { atalhos: { r: string; d: number; i: NomeIcone }[]; valor?: number; aoMudar: (d: number | undefined) => void; rotuloSem: string; fechar: () => void }) {
  return (
    <>
      <Grupo>
        {atalhos.map((a) => <Op key={a.r} radio inicio={<Icone nome={a.i} tamanho={16} />} rotulo={a.r} extra={<span className="op-n">{dataCurta(a.d)}</span>} marcado={valor === a.d} aoPressionar={() => { aoMudar(a.d); fechar(); }} />)}
      </Grupo>
      <Grupo titulo="Outro dia">
        <label className="dp-campo-data">
          <Icone nome="cal" tamanho={16} />
          <input type="date" value={valor != null ? iso(valor) : ''} onChange={(e) => { if (e.target.value) { aoMudar(deIso(e.target.value)); fechar(); } }} aria-label="Escolher data" />
        </label>
      </Grupo>
      {valor != null && <Grupo><Op radio inicio={<Icone nome="x" tamanho={16} />} rotulo={rotuloSem} aoPressionar={() => { aoMudar(undefined); fechar(); }} /></Grupo>}
    </>
  );
}

/** Título que cresce com o texto; Enter confirma. */
function Titulo({ valor, aoMudar }: { valor: string; aoMudar: (v: string) => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [v, setV] = useState(valor);
  useEffect(() => setV(valor), [valor]);
  useLayoutEffect(() => { const el = ref.current; if (el) { el.style.height = '0'; el.style.height = `${el.scrollHeight}px`; } }, [v]);
  const salvar = () => { const x = v.trim(); if (x && x !== valor) aoMudar(x); else setV(valor); };
  return (
    <textarea ref={ref} className="dt-titulo" rows={1} value={v} aria-label="Título da tarefa"
      onChange={(e) => setV(e.target.value.replace(/\n/g, ''))} onBlur={salvar}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLTextAreaElement).blur(); } if (e.key === 'Escape') { setV(valor); e.stopPropagation(); (e.target as HTMLTextAreaElement).blur(); } }} />
  );
}

function NovaSub({ aoCriar }: { aoCriar: (t: string) => void }) {
  const [v, setV] = useState('');
  return (
    <label className="dt-nova">
      <Icone nome="plus" tamanho={16} />
      <input value={v} placeholder="Adicionar subtarefa" aria-label="Adicionar subtarefa" onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && v.trim()) { aoCriar(v.trim()); setV(''); } if (e.key === 'Escape' && v) { setV(''); e.stopPropagation(); } }} />
    </label>
  );
}

/* ------------------------------------------------------------------ peças */
type Ops = ReactNode | ((fechar: () => void) => ReactNode);
type IdProp = 'status' | 'prio' | 'area' | 'objetivo' | 'plano' | 'prazo' | 'tempo' | 'alvo';
/** Uma propriedade, descrita uma vez e desenhada por cada estilo. `fixo`: motivo de não se editar aqui.
`herdado`: o valor mostrado vem da tarefa-mãe (a subtarefa não tem um próprio). */
interface D { id: IdProp; icone: NomeIcone; rotulo: string; vazio: boolean; valor: ReactNode; curto?: ReactNode; texto: string; fixo?: string; herdado?: boolean; ops?: Ops; largura?: number }
type Ctx = { celular: boolean; v: VisualDetalhe };

/** Gatilho de uma propriedade: a aparência vem da classe de cada estilo. */
const Gat = forwardRef<HTMLButtonElement, { classe: string; rotulo: string; vazio?: boolean; aoPressionar?: () => void; children: ReactNode; titulo?: string }>(
  function Gat({ classe, rotulo, vazio, aoPressionar, children, titulo, ...r }, ref) {
    return <button ref={ref} type="button" className={classe} data-vazio={vazio ? '' : undefined} aria-label={rotulo} title={titulo} onClick={aoPressionar} {...r}>{children}</button>;
  },
);

/** Valor que não se edita aqui: cadeado (ou ramo) com a explicação na dica; ou só a dica, sem ícone. */
function Travado({ motivo, bloqueio, classe, children }: { motivo: string; bloqueio: Bloqueio; classe: string; children: ReactNode }) {
  if (bloqueio === 'dica') {
    return <Dica texto={motivo}><span className={`${classe} trav trav--dica`} tabIndex={0}>{children}</span></Dica>;
  }
  return (
    <span className={`${classe} trav`}>
      {children}
      <Dica texto={motivo}>
        <span className="trav-ic" tabIndex={0} role="img" aria-label="Não editável aqui"><Icone nome={bloqueio === 'cadeado' ? 'lock' : 'branch'} tamanho={12} /></span>
      </Dica>
    </span>
  );
}

/** Uma propriedade no estilo dado por `classe`: abre as opções, ou fica travada. */
function Campo({ d, c, classe, children, alinhar = 'direita' }: { d: D; c: Ctx; classe: string; children: ReactNode; alinhar?: 'direita' | 'esquerda' }) {
  if (d.fixo) return <Travado motivo={d.fixo} bloqueio={c.v.bloqueio} classe={classe}>{children}</Travado>;
  const rotulo = `${d.rotulo}: ${d.vazio ? 'vazio' : d.texto}${d.herdado ? ', herdada da tarefa-mãe' : ''}`;
  return (
    <Painel rotulo={d.rotulo} titulo={c.celular ? d.rotulo : undefined} folha={c.celular} alinhar={alinhar} largura={d.largura ?? 280}
      gatilho={<Gat classe={classe} rotulo={rotulo} vazio={d.vazio} titulo={d.herdado && c.v.heranca !== 'nada' ? 'Herdada da tarefa-mãe' : undefined}>{children}</Gat>}>
      {d.ops}
    </Painel>
  );
}

/** Valor herdado: com um ramo pequeno, atenuado, ou igual a um valor próprio. */
function Mostrar({ d, c, n }: { d: D; c: Ctx; n?: ReactNode }) {
  const x = n ?? d.valor;
  if (!d.herdado || c.v.heranca === 'nada') return <>{x}</>;
  if (c.v.heranca === 'atenuado') return <span className="hd hd--at">{x}</span>;
  return <span className="hd">{x}<Icone nome="branch" tamanho={12} className="hd-ic" /></span>;
}

const ADICIONAR: Record<IdProp, string> = { status: 'Status', prio: 'Prioridade', area: 'Área', objetivo: 'Objetivo', plano: 'Planejar', prazo: 'Prazo', tempo: 'Tempo', alvo: 'Ideal até' };

/* ------------------------------------------------------------------ estilos das propriedades */
/** Lista: rótulo à esquerda, valor à direita (a forma anterior, com os ajustes). */
function EstiloLista({ ds, alvo, criada, c }: { ds: D[]; alvo: D; criada: ReactNode; c: Ctx }) {
  const [mais, setMais] = useState(false);
  const linha = (d: D) => (
    <div className="dp" key={d.id}>
      <span className="dp-rot"><Icone nome={d.icone} tamanho={15} />{d.rotulo}</span>
      <span className="dp-val"><Campo d={d} c={c} classe="dp-btn">{d.vazio ? <span className="dp-vazio">{d.fixo ? 'Nenhum' : 'Vazio'}</span> : <Mostrar d={d} c={c} />}</Campo></span>
    </div>
  );
  return (
    <div className="dt-props">
      {ds.map(linha)}
      {mais && <>{linha(alvo)}<div className="dp"><span className="dp-rot"><Icone nome="plus" tamanho={15} />Criada</span><span className="dp-val dp-criada">{criada}</span></div></>}
      <button type="button" className="dt-mais" aria-expanded={mais} onClick={() => setMais((x) => !x)}>
        <Icone nome={mais ? 'chevd' : 'chev'} tamanho={14} />{mais ? 'Menos' : 'Mais propriedades'}
      </button>
    </div>
  );
}

/** Etiquetas: só o que está definido, em etiquetas sem rótulo; o que falta vira um "+" discreto. */
function EstiloEtiquetas({ ds, alvo, s, c }: { ds: D[]; alvo: D; s: Status; c: Ctx }) {
  const todos = [...ds, alvo];
  const conteudo = (d: D) => {
    if (d.id === 'status') return <><GlifoStatus s={s} tam={14} /><span>{d.texto}</span></>;
    if (d.id === 'prio' || d.id === 'area' || d.id === 'objetivo') return <Mostrar d={d} c={c} n={d.curto} />;
    const pre = d.id === 'prazo' ? 'prazo' : d.id === 'alvo' ? 'ideal até' : null;
    return <><Icone nome={d.icone} tamanho={14} className="de-ic" />{pre && <small>{pre}</small>}<Mostrar d={d} c={c} /></>;
  };
  const vazios = todos.filter((d) => d.vazio && !d.fixo);
  return (
    <div className="de-props">
      <div className="de">{todos.filter((d) => !d.vazio).map((d) => <Campo key={d.id} d={d} c={c} classe="de-chip" alinhar="esquerda">{conteudo(d)}</Campo>)}</div>
      {vazios.length > 0 && (
        <div className="de-add">
          {vazios.map((d) => <Campo key={d.id} d={d} c={c} classe="de-add-btn" alinhar="esquerda"><Icone nome="plus" tamanho={12} />{ADICIONAR[d.id]}</Campo>)}
        </div>
      )}
    </div>
  );
}

/** Blocos: propriedades agrupadas pelo que respondem (agora · quando · onde), em blocos tocáveis. */
function EstiloBlocos({ por, alvo, c }: { por: Record<IdProp, D>; alvo: D; c: Ctx }) {
  const grupos: [string, D[]][] = [
    ['Agora', [por.status, por.prio]],
    ['Quando', [por.plano, por.prazo, por.tempo, ...(alvo.vazio ? [] : [alvo])]],
    ['Onde', [por.area, por.objetivo]],
  ];
  return (
    <div className="db">
      {grupos.map(([nome, ds]) => (
        <section key={nome} className="db-grupo" aria-label={nome}>
          <h4 className="db-tit">{nome}{nome === 'Quando' && alvo.vazio && <Campo d={alvo} c={c} classe="db-mais"><Icone nome="plus" tamanho={12} />Ideal até</Campo>}</h4>
          <div className="db-grade">
            {ds.map((d) => (
              <Campo key={d.id} d={d} c={c} classe="db-bloco" alinhar="esquerda">
                <span className="db-rot"><Icone nome={d.icone} tamanho={13} />{d.rotulo}</span>
                <span className="db-val">{d.vazio ? <span className="db-def">{d.fixo ? 'Nenhum' : 'Definir'}</span> : <Mostrar d={d} c={c} />}</span>
              </Campo>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/** Frase: as propriedades lidas como texto corrido; cada valor é tocável. */
function EstiloFrase({ por, alvo, t, c }: { por: Record<IdProp, D>; alvo: D; t: Tarefa; c: Ctx }) {
  const tok = (d: D, conteudo?: ReactNode) => <Campo d={d} c={c} classe="df-tok" alinhar="esquerda">{conteudo ?? <Mostrar d={d} c={c} />}</Campo>;
  const { status, prio, area, objetivo, plano, prazo, tempo } = por;
  const quando: [string, D, ReactNode?][] = [];
  if (!plano.vazio) quando.push(['planejada para', plano, t.plano && ('dia' in t.plano ? <DiaFrase d={t.plano.dia} /> : t.plano.semana === 0 ? 'esta semana' : 'a próxima semana')]);
  if (!prazo.vazio) quando.push(['prazo', prazo]);
  if (!tempo.vazio) quando.push([t.min != null ? 'leva' : 'é', tempo, t.min != null ? `${t.min} min${t.rapida ? ' · rápida' : ''}` : 'rápida']);
  if (!alvo.vazio) quando.push(['idealmente até', alvo]);
  const faltam = [plano, prazo, tempo, alvo].filter((d) => d.vazio);
  return (
    <div className="df">
      <p>{tok(status)}{prio.vazio ? <>, {tok(prio, 'sem prioridade')}</> : <>, prioridade {tok(prio)}</>}.</p>
      <p>Em {tok(area)}{objetivo.vazio ? (objetivo.fixo ? null : <>, {tok(objetivo, 'sem objetivo do mês')}</>) : <>, para {tok(objetivo)}</>}.</p>
      {quando.length > 0 && (
        <p>{quando.map(([pre, d, conteudo], i) => <span key={d.id}>{i > 0 && ', '}{i === 0 ? pre[0].toUpperCase() + pre.slice(1) : pre} {tok(d, conteudo)}</span>)}.</p>
      )}
      {faltam.length > 0 && <p className="df-add">{faltam.map((d) => <Campo key={d.id} d={d} c={c} classe="df-add-btn" alinhar="esquerda"><Icone nome="plus" tamanho={12} />{ADICIONAR[d.id]}</Campo>)}</p>}
    </div>
  );
}
function DiaFrase({ d }: { d: number }) {
  const r = rotuloPrazo(d);
  return <>{d <= 1 && d >= 0 ? r.toLowerCase() : r}{d <= 1 && <small className="df-data">{dataCurta(d)}</small>}</>;
}

/* ------------------------------------------------------------------ notas com modelo */
const TIPOS: { tipo: TipoNota; rotulo: string; icone: NomeIcone; dica: string }[] = [
  { tipo: 'nota', rotulo: 'Nota', icone: 'note', dica: 'Escrever uma nota…' },
  { tipo: 'lembrete', rotulo: 'Lembrete', icone: 'bell', dica: 'Do que lembrar…' },
  { tipo: 'ideia', rotulo: 'Ideia', icone: 'flask', dica: 'Uma ideia…' },
  { tipo: 'duvida', rotulo: 'Dúvida', icone: 'info', dica: 'O que falta saber…' },
  { tipo: 'link', rotulo: 'Link', icone: 'ext', dica: 'Cole um link e diga do que se trata…' },
];
const tipoDe = (t: TipoNota) => TIPOS.find((x) => x.tipo === t)!;
let seqNota = 0;

function BlocoNota({ n, focar, mudar, remover }: { n: Nota; focar: boolean; mudar: (x: Partial<Nota>) => void; remover: () => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [v, setV] = useState(n.texto);
  useEffect(() => setV(n.texto), [n.texto]);
  useEffect(() => { if (focar) ref.current?.focus({ preventScroll: true }); }, [focar]);
  useLayoutEffect(() => { const el = ref.current; if (el) { el.style.height = '0'; el.style.height = `${el.scrollHeight}px`; } }, [v]);
  const tp = tipoDe(n.tipo);
  return (
    <div className="nt" data-tipo={n.tipo}>
      <Menu gatilho={<BotaoIcone icone={tp.icone} rotulo={`${tp.rotulo}: mudar tipo ou remover`} tamanhoIcone={15} className="nt-ic" />} alinhar="esquerda" itens={[
        ...TIPOS.map((x) => ({ rotulo: x.rotulo, icone: x.icone, aoPressionar: () => mudar({ tipo: x.tipo }) })),
        { rotulo: 'Remover', icone: 'trash' as NomeIcone, perigo: true, aoPressionar: remover },
      ]} />
      <div className="nt-corpo">
        {n.tipo !== 'nota' && <span className="nt-tipo">{tp.rotulo}</span>}
        <textarea ref={ref} rows={1} className="nt-txt" value={v} placeholder={tp.dica} aria-label={tp.rotulo}
          onChange={(e) => setV(e.target.value)} onBlur={() => { if (!v.trim()) remover(); else if (v !== n.texto) mudar({ texto: v }); }} />
      </div>
    </div>
  );
}

function Notas({ notas, aoMudar }: { notas: Nota[]; aoMudar: (n: Nota[]) => void }) {
  const [foco, setFoco] = useState<string | null>(null);
  const add = (tipo: TipoNota) => { const id = `nota${++seqNota}`; aoMudar([...notas, { id, tipo, texto: '' }]); setFoco(id); };
  return (
    <div className="nts">
      {notas.map((n) => (
        <BlocoNota key={n.id} n={n} focar={foco === n.id}
          mudar={(x) => aoMudar(notas.map((y) => (y.id === n.id ? { ...y, ...x } : y)))}
          remover={() => aoMudar(notas.filter((y) => y.id !== n.id))} />
      ))}
      <div className="nts-add" role="group" aria-label="Adicionar nota">
        {TIPOS.map((x) => <button key={x.tipo} type="button" className="nts-tipo" data-tipo={x.tipo} onClick={() => add(x.tipo)}><Icone nome={x.icone} tamanho={14} />{x.rotulo}</button>)}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ conteúdo do detalhe */
export function Detalhe({ t, mae, tarefas, acoes, abrir, fechar, celular, forma, v, cor }: {
  t: Tarefa; mae?: Tarefa; tarefas: Tarefa[]; acoes: Acoes; abrir: (id: string) => void; fechar: () => void; celular: boolean; forma: string; v: VisualDetalhe; cor: string;
}) {
  const { modo, tema } = useGeg();
  const tons = useTons();
  const sup = tema.cores.superficie;
  const area = AREAS.find((a) => a.id === t.area)!;
  const ta = tonsDaArea(area.cor, modo, sup);
  const s = statusDe(t);
  const temFilhos = !!t.filhos?.length;
  const prog = progDe(t);
  const m = (campo: Partial<Tarefa>) => acoes.mudar(t.id, campo);
  const objetivos = [...new Map(tarefas.filter((x) => x.objetivo).map((x) => [x.objetivo!, { titulo: x.objetivo!, area: AREAS.find((a) => a.id === x.area)! }])).values()];
  const objetivo = t.objetivo ?? mae?.objetivo;
  const objArea = objetivos.find((o) => o.titulo === objetivo)?.area ?? area;
  const c: Ctx = { celular, v };
  const rapida = !!t.rapida || (t.min != null && t.min <= 15);
  const prio = t.prio ?? mae?.prio ?? null;
  const prazo = t.prazo ?? mae?.prazo;
  const rotStatus = STATUS.find((x) => x.v === s)!.rotulo;

  const ds: D[] = [
    {
      id: 'status', icone: 'check', rotulo: 'Status', vazio: false, valor: <Pilula s={s} />, texto: rotStatus,
      fixo: temFilhos ? `Vem das subtarefas: ${prog!.feitas} de ${prog!.total} concluídas. Muda sozinho conforme elas avançam.` : undefined,
      ops: (f) => <Grupo>{STATUS.map((x) => <Op key={x.v} radio tom={tons.status(x.v)} inicio={<Glifo s={x.v} />} rotulo={x.rotulo} marcado={s === x.v} aoPressionar={() => { m({ status: x.v, ...(pendente(x.v) ? { fechada: undefined } : { fechada: 0 }) }); f(); }} />)}</Grupo>,
    },
    {
      id: 'prio', icone: 'flame', rotulo: 'Prioridade', vazio: prio == null, herdado: t.prio == null && prio != null,
      valor: prio != null && <IndicadorPrio p={prio} estilo="pilula" />, curto: prio != null && <><IndicadorPrio p={prio} /><span>{NIVEIS[prio].rotulo}</span></>, texto: prio != null ? `${prio} ${NIVEIS[prio].rotulo}` : '',
      ops: (f) => <Grupo>{[...NIVEIS.map((n) => n.p as Prioridade), null].map((p) => <Op key={String(p)} radio tom={p == null ? undefined : tonsPrio(p, modo, sup).suave} inicio={<IndicadorPrio p={p} />} rotulo={p == null ? 'Sem prioridade' : NIVEIS[p].rotulo} marcado={t.prio === p} aoPressionar={() => { m({ prio: p }); f(); }} />)}</Grupo>,
    },
    {
      id: 'plano', icone: 'sun', rotulo: 'Planejada', vazio: !t.plano, texto: t.plano ? ('dia' in t.plano ? rotuloPrazo(t.plano.dia) : rotuloPlano(t.plano)!) : '',
      valor: t.plano && ('dia' in t.plano ? <Dia d={t.plano.dia} /> : <span>{rotuloPlano(t.plano)}</span>),
      ops: (f) => (
        <>
          <Grupo>
            <Op radio inicio={<Icone nome="sun" tamanho={16} />} rotulo="Hoje" extra={<span className="op-n">{dataCurta(0)}</span>} marcado={!!t.plano && 'dia' in t.plano && t.plano.dia === 0} aoPressionar={() => { m({ plano: { dia: 0 } }); f(); }} />
            <Op radio inicio={<Icone nome="chev" tamanho={16} />} rotulo="Amanhã" extra={<span className="op-n">{dataCurta(1)}</span>} marcado={!!t.plano && 'dia' in t.plano && t.plano.dia === 1} aoPressionar={() => { m({ plano: { dia: 1 } }); f(); }} />
          </Grupo>
          <Grupo titulo="Sem dia definido">
            <Op radio inicio={<Icone nome="box" tamanho={16} />} rotulo="Esta semana" extra={<span className="op-n">até sáb, 19</span>} marcado={!!t.plano && 'semana' in t.plano && t.plano.semana === 0} aoPressionar={() => { m({ plano: { semana: 0 } }); f(); }} />
            <Op radio inicio={<Icone nome="box" tamanho={16} />} rotulo="Próxima semana" extra={<span className="op-n">20–26 dez</span>} marcado={!!t.plano && 'semana' in t.plano && t.plano.semana === 1} aoPressionar={() => { m({ plano: { semana: 1 } }); f(); }} />
          </Grupo>
          <Grupo titulo="Outro dia">
            <label className="dp-campo-data">
              <Icone nome="cal" tamanho={16} />
              <input type="date" value={t.plano && 'dia' in t.plano ? iso(t.plano.dia) : ''} aria-label="Escolher dia" onChange={(e) => { if (e.target.value) { m({ plano: { dia: deIso(e.target.value) } }); f(); } }} />
            </label>
          </Grupo>
          {t.plano && <Grupo><Op radio inicio={<Icone nome="x" tamanho={16} />} rotulo="Sem plano" aoPressionar={() => { m({ plano: undefined }); f(); }} /></Grupo>}
        </>
      ),
    },
    {
      id: 'prazo', icone: 'cal', rotulo: 'Prazo', vazio: prazo == null, herdado: t.prazo == null && prazo != null,
      valor: prazo != null && <Dia d={prazo} tom />, texto: prazo != null ? rotuloPrazo(prazo) : '',
      ops: (f) => <OpsDia valor={t.prazo} fechar={f} rotuloSem="Sem prazo" aoMudar={(d) => m({ prazo: d })} atalhos={[{ r: 'Hoje', d: 0, i: 'sun' }, { r: 'Amanhã', d: 1, i: 'chev' }, { r: 'Sexta', d: 4, i: 'cal' }, { r: 'Em uma semana', d: 7, i: 'cal' }]} />,
    },
    {
      id: 'tempo', icone: 'timer', rotulo: 'Tempo', vazio: !t.rapida && t.min == null, texto: [rapida && 'Rápida', t.min != null && `${t.min} min`].filter(Boolean).join(', '),
      valor: <span className="dp-tempo">{t.min != null && <span>{t.min} min</span>}{rapida && <span className="dp-rapida">Rápida</span>}</span>,
      ops: (
        <>
          <Grupo><Op inicio={<Icone nome="timer" tamanho={16} />} rotulo="Marcar como rápida" marcado={!!t.rapida} aoPressionar={() => m({ rapida: !t.rapida })} /></Grupo>
          <Grupo titulo="Quanto tempo leva">
            <div className="dp-seg">
              <Segmentado rotulo="Estimativa" valor={t.min == null ? '–' : String(t.min)} aoMudar={(x) => m({ min: x === '–' ? undefined : Number(x) })}
                opcoes={['–', '5', '10', '15', '30', '60'].map((x) => ({ valor: x, rotulo: x }))} />
            </div>
            <span className="grp-nota">Minutos. Até 15 entra em Rápidas.</span>
          </Grupo>
        </>
      ),
    },
    {
      id: 'area', icone: 'tag', rotulo: 'Área', vazio: false, texto: area.nome,
      valor: <><IcArea a={area} /><span style={{ color: ta.texto }}>{area.nome}</span></>,
      fixo: mae ? 'Subtarefas ficam na área da tarefa-mãe. Para trocar, mude a área dela.' : undefined,
      ops: (f) => <Grupo>{AREAS.map((a) => <Op key={a.id} radio tom={tons.area(a)} inicio={<IcArea a={a} />} rotulo={a.nome} marcado={t.area === a.id} aoPressionar={() => { m({ area: a.id }); f(); }} />)}</Grupo>,
    },
    {
      id: 'objetivo', icone: 'star', rotulo: 'Objetivo do mês', vazio: !objetivo, texto: objetivo ?? '', largura: 300,
      valor: <><IcArea a={objArea} circulo /><span className="dp-quebra">{objetivo}</span></>,
      fixo: mae ? 'O objetivo vem da tarefa-mãe: a subtarefa conta para o mesmo objetivo.' : undefined,
      ops: (f) => (
        <>
          <Grupo>{objetivos.map((o) => <Op key={o.titulo} radio tom={tons.area(o.area)} inicio={<IcArea a={o.area} circulo />} rotulo={o.titulo} marcado={objetivo === o.titulo} aoPressionar={() => { m({ objetivo: o.titulo }); f(); }} />)}</Grupo>
          <Grupo><Op radio inicio={<span className="ic-vazio" />} rotulo="Sem objetivo" marcado={!objetivo} aoPressionar={() => { m({ objetivo: undefined }); f(); }} /></Grupo>
        </>
      ),
    },
  ];
  const por = Object.fromEntries(ds.map((d) => [d.id, d])) as Record<IdProp, D>;
  const alvo: D = {
    id: 'alvo', icone: 'ruler', rotulo: 'Ideal até', vazio: t.alvo == null, valor: t.alvo != null && <Dia d={t.alvo} />, texto: t.alvo != null ? rotuloPrazo(t.alvo) : '',
    ops: (f) => (
      <>
        <p className="grp-nota grp-nota--topo">Quando você gostaria de terminar. Diferente do prazo, não fica atrasada.</p>
        <OpsDia valor={t.alvo} fechar={f} rotuloSem="Sem data ideal" aoMudar={(d) => m({ alvo: d })} atalhos={[{ r: 'Fim desta semana', d: 5, i: 'cal' }, { r: 'Fim do mês', d: 17, i: 'cal' }]} />
      </>
    ),
  };
  const criada = <>{t.criada ? `Há ${t.criada} dias` : 'Hoje'} <small>{dataCurta(-(t.criada ?? 0))}</small></>;
  const notas = t.notas ?? (t.descricao ? [{ id: `${t.id}-d`, tipo: 'nota' as TipoNota, texto: t.descricao }] : []);
  const fechavel = forma !== 'folha' && forma !== 'pagina';

  return (
    <div className="dt" data-estilo={v.estilo} data-cor={cor} style={{ '--dt-tom': ta.suave } as CSSProperties}>
      <div className="dt-barra">
        {mae ? (
          <button type="button" className="dt-mae" onClick={() => abrir(mae.id)} title={mae.titulo}>
            <Icone nome="chev" tamanho={14} /><span>{mae.titulo}</span>
          </button>
        ) : <span className="dt-local"><IcArea a={area} circulo={!!t.objetivo} /><span className="dt-local-txt">{area.nome}{t.objetivo && ` · ${t.objetivo}`}</span></span>}
        <span className="dt-acoes">
          <Menu gatilho={<BotaoIcone icone="more" rotulo="Mais ações" tamanhoIcone={18} />} itens={[
            { rotulo: 'Excluir tarefa', icone: 'trash', perigo: true, aoPressionar: () => { acoes.excluir(t.id); fechar(); } },
          ]} />
          {fechavel && <BotaoIcone icone="x" rotulo="Fechar detalhe" tamanhoIcone={18} aoPressionar={fechar} />}
        </span>
      </div>

      <Titulo valor={t.titulo} aoMudar={(titulo) => m({ titulo })} />

      <div className="dt-props-box">
        {v.estilo === 'lista' && <EstiloLista ds={ds} alvo={alvo} criada={criada} c={c} />}
        {v.estilo === 'etiquetas' && <EstiloEtiquetas ds={ds} alvo={alvo} s={s} c={c} />}
        {v.estilo === 'blocos' && <EstiloBlocos por={por} alvo={alvo} c={c} />}
        {v.estilo === 'frase' && <EstiloFrase por={por} alvo={alvo} t={t} c={c} />}
      </div>

      {!mae && (
        <section className="dt-sec dt-sec--subs" aria-label="Subtarefas">
          <h3 className="dt-sec-tit">
            Subtarefas
            {prog && <><span className="dt-sec-n">{prog.feitas} de {prog.total}</span><IndicadorProg p={prog} v="fina" num="nenhum" cor="area" titulo={t.titulo} tons={ta} /></>}
          </h3>
          {temFilhos && (
            <ul className="dt-subs">
              {t.filhos!.map((f) => (
                <li key={f.id} className="dt-sub" data-s={f.status}>
                  <SeletorStatus estilo="compacto" valor={f.status} titulo={f.titulo} aoMudar={(x: Status) => acoes.mudar(f.id, { status: x, ...(pendente(x) ? { fechada: undefined } : { fechada: 0 }) })} />
                  <button type="button" className="dt-sub-tit" onClick={() => abrir(f.id)}>{f.titulo}</button>
                  {f.prio != null && <IndicadorPrio p={f.prio} />}
                  <Icone nome="chev" tamanho={14} className="dt-sub-ir" />
                </li>
              ))}
            </ul>
          )}
          <NovaSub aoCriar={(titulo) => acoes.addSub(t.id, titulo)} />
        </section>
      )}

      <section className="dt-sec dt-sec--notas" aria-label="Notas">
        <h3 className="dt-sec-tit">Notas</h3>
        <Notas notas={notas} aoMudar={(n) => m({ notas: n, descricao: undefined })} />
      </section>

      {v.estilo !== 'lista' && <p className="dt-rodape">Criada {t.criada ? `há ${t.criada} dias` : 'hoje'} · {dataCurta(-(t.criada ?? 0))}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ recipientes */
/** Ao lado, embaixo e na linha: dentro da tela. Janela central, junto da linha, folha e tela cheia: por cima, na moldura. */
const NO_FLUXO = ['lateral', 'inferior', 'linha'];
export function RecipienteDetalhe({ forma, aberto, fechar, rotulo, ancora, id, children }: {
  forma: FormaDetalhe | FormaDetalheCel; aberto: boolean; fechar: () => void; rotulo: string; ancora: HTMLElement | null; id?: string | null; children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ estilo: CSSProperties; lado: 'baixo' | 'cima' } | null>(null);
  useEffect(() => {
    if (!aberto) return;
    ref.current?.focus({ preventScroll: true });
    if (forma === 'linha') ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [aberto, rotulo, ancora, forma, !!pos]);
  // junto da linha: cartão ancorado na linha aberta, abaixo dela (ou acima, se faltar espaço); segue a rolagem
  useLayoutEffect(() => {
    if (!aberto || forma !== 'ancorado' || !ancora) return;
    const calc = () => {
      const ln = ancora.querySelector<HTMLElement>(`.ln[data-id="${id}"]`);
      if (!ln) { setPos(null); return; }
      const mm = ancora.getBoundingClientRect(); const r = ln.getBoundingClientRect();
      const tit = ln.querySelector('.ln-abrir')?.getBoundingClientRect() ?? r;
      const larg = Math.min(460, mm.width - 24);
      const left = Math.max(12, Math.min(tit.left - mm.left - 14, mm.width - larg - 12));
      const baixo = mm.bottom - r.bottom - 14; const cima = r.top - mm.top - 14;
      const seta = `${Math.max(16, tit.left - mm.left + 10 - left)}px`;
      if (baixo >= 380 || baixo >= cima) setPos({ lado: 'baixo', estilo: { left, width: larg, top: Math.max(8, r.bottom - mm.top + 8), maxHeight: Math.max(220, baixo - 6), '--seta': seta } as CSSProperties });
      else setPos({ lado: 'cima', estilo: { left, width: larg, bottom: mm.bottom - r.top + 8, maxHeight: cima - 6, '--seta': seta } as CSSProperties });
    };
    calc();
    const lista = ancora.querySelector('.tela-lista');
    lista?.addEventListener('scroll', calc);
    return () => lista?.removeEventListener('scroll', calc);
  }, [aberto, forma, ancora, id]);
  // junto da linha: clicar fora fecha (clicar em outra linha troca a tarefa)
  const fecharRef = useRef(fechar); fecharRef.current = fechar;
  useEffect(() => {
    if (!aberto || forma !== 'ancorado') return;
    const fora = (e: MouseEvent) => { const t = e.target as Element; if (ref.current?.contains(t) || t.closest?.('.ln, .geg-dica, .geg-menu')) return; fecharRef.current(); };
    document.addEventListener('mousedown', fora);
    return () => document.removeEventListener('mousedown', fora);
  }, [aberto, forma]);
  if (!aberto) return null;
  const tecla = (e: KE) => { if (e.key === 'Escape') { e.stopPropagation(); fechar(); } };
  const caixa = (
    <div ref={ref} tabIndex={-1} role={NO_FLUXO.includes(forma) ? 'region' : 'dialog'} aria-modal={forma === 'dialogo' || forma === 'folha' || forma === 'pagina' ? true : undefined}
      aria-label={`Detalhe: ${rotulo}`} className={`dtc dtc--${forma}`} data-lado={pos?.lado} style={forma === 'ancorado' ? pos?.estilo : undefined} onKeyDown={tecla}>
      {forma === 'folha' && (
        <div className="dtc-topo">
          <div className="folha-alca" aria-hidden="true" />
          <button type="button" className="dtc-pronto" onClick={fechar}>Pronto</button>
        </div>
      )}
      {forma === 'pagina' && (
        <div className="dtc-topo dtc-topo--pagina">
          <button type="button" className="dtc-voltar" onClick={fechar}><Icone nome="chev" tamanho={18} />Tarefas</button>
        </div>
      )}
      <div className="dtc-corpo">{children}</div>
    </div>
  );
  if (NO_FLUXO.includes(forma)) return caixa;
  if (!ancora || (forma === 'ancorado' && !pos)) return null;
  return createPortal(
    <>
      {(forma === 'dialogo' || forma === 'folha') && <div className={`dtc-veu dtc-veu--${forma}`} aria-hidden="true" onMouseDown={fechar} />}
      {caixa}
    </>,
    ancora,
  );
}
