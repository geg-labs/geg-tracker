/* Agendar: transforma metas em dias, com a quantidade de cada dia. No app, cada dia vira uma tarefa planejada. */
import { createContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Botao, Icone } from '@geg-labs/react';
import { Op, Painel } from '../../src/tela/controles';
import { DIAS, HOJE, INICIO_SEMANA } from '../../src/tela/visoes';
import { janelaMes } from '../../src/tela/mes/ritmo';
import { fmt, unidade } from './contas';
import type { Item, Obj } from './dados';
import { Num } from './medida';
import { Chev, Gat, MaisAcoes, Marca, useTom } from './pecas';

/** Item → dia → quanto. O dia é do mês (dezembro) ou da semana, 0 = domingo (mês seguinte). Hábito e tarefa valem 1. */
export type Plano = Record<string, Record<number, number>>;
export const Agenda = createContext<Plano>({});
export const diasDe = (p: Plano, id: string) => Object.keys(p[id] ?? {}).map(Number).sort((a, b) => a - b);
const semana = (d: number) => new Date(HOJE.getFullYear(), HOJE.getMonth(), d).getDay();
export const nomeDia = (d: number) => `${DIAS[semana(d)]}, ${d}`;

/** Dias agendados que já passaram e não foram repostos. Registrar em outro dia repõe.
Ex.: agendado 11, 13 e 15; registros em 13 → atraso de 2. Com mais um registro no dia 14 → atraso de 1. */
export function atraso(i: Item, plano: Plano): number {
  const passados = diasDe(plano, i.id).filter((d) => d < janelaMes().dia && !i.pulos?.includes(d));
  if (!passados.length || i.feito >= i.compromisso) return 0;
  const feitos = new Set(i.log.map((x) => x[0]).filter((d) => d >= Math.min(...passados))).size;
  return Math.max(0, passados.length - feitos);
}
export const textoAtraso = (n: number) => `${n} ${n === 1 ? 'dia de atraso' : 'dias de atraso'}`;

export interface LinhaAgenda { o: Obj; i: Item; /** O que falta. */ total: number }
interface Coluna { k: number; dow: number; n: string; nome: string; semana?: boolean }
export function colunasDoMes(): Coluna[] {
  const { dia, dias } = janelaMes();
  return Array.from({ length: dias - dia }, (_, x) => dia + 1 + x).map((d) => ({ k: d, dow: semana(d), n: String(d), nome: nomeDia(d), semana: semana(d) === INICIO_SEMANA }));
}
const DA_SEMANA = Array.from({ length: 7 }, (_, x) => (x + INICIO_SEMANA) % 7);
export const colunasDaSemana = (): Coluna[] => DA_SEMANA.map((w) => ({ k: w, dow: w, n: DIAS[w]!, nome: DIAS[w]! }));

/** Quantas vezes no período. Contado (aulas, dias): uma por unidade. Dinheiro: uma por semana. O resto: três por semana.
Ex.: 28 km em 15 dias → 6 vezes. */
export function vezes(i: Item, total: number, dias: number): number {
  const n = i.tipo === 'tarefa' ? (i.subs ? total : 1) : i.tipo === 'habito' || i.passo === 1 ? Math.ceil(total) : i.unidade === 'reais' ? dias / 7 : (dias / 7) * 3;
  return Math.max(1, Math.min(dias, Math.round(n)));
}
/** Divide o que falta pelos dias, em números redondos; a sobra vai para os primeiros.
Ex.: 1.200 reais em 2 dias → 600 e 600; 28 km em 5 dias → 6, 5,5, 5,5, 5,5 e 5,5. */
export function dividir(i: Item, total: number, dias: number[]): Record<number, number> {
  if (i.tipo !== 'quantidade') return Object.fromEntries(dias.map((d) => [d, 1]));
  const n = dias.length, passo = i.passo === 1 ? 1 : total / n >= 20 ? 5 : 0.5, base = Math.floor(total / n / passo) * passo;
  let resta = total - base * n;
  return Object.fromEntries(dias.map((d) => { const mais = Math.min(passo, Math.max(0, resta)); resta -= mais; return [d, Math.max(passo === 1 ? 1 : 0.5, Math.round((base + mais) * 100) / 100)]; }));
}
/** Espalha cada item pelo período e, em cada trecho, cai no dia mais vazio. */
export function sugerir(linhas: LinhaAgenda[], colunas: Coluna[], quantas: (l: LinhaAgenda) => number, porMes = 1): Plano {
  const carga = colunas.map(() => 0), plano: Plano = {};
  for (const l of [...linhas].sort((a, b) => quantas(b) - quantas(a))) {
    const n = quantas(l);
    const dias = Array.from({ length: n }, (_, k) => {
      const a = Math.floor((k * colunas.length) / n), b = Math.max(a + 1, Math.floor(((k + 1) * colunas.length) / n));
      const meio = (a + b - 1) / 2, nota = (c: number) => carga[c]! + Math.abs(c - meio) / 100;
      let melhor = a;
      for (let c = a; c < b; c++) if (nota(c) < nota(melhor)) melhor = c;
      carga[melhor]!++;
      return colunas[melhor]!.k;
    });
    plano[l.i.id] = dividir(l.i, l.total / porMes, dias);
  }
  return plano;
}
export const quantasNoMes = ({ i, total }: LinhaAgenda) => vezes(i, total, janelaMes().dias - janelaMes().dia);
/** Sugestão do mês, em dias da semana inteiros: os que somam as vezes que faltam, sem emendar e longe dos dias cheios.
Ex.: 8 treinos do dia 17 ao 31 → 4 dias da semana, 2 vezes cada; 1.200 reais → toda sexta, 600 e 600. */
export function sugerirMes(linhas: LinhaAgenda[], colunas: Coluna[]): Plano {
  const carga: Record<number, number> = {}, plano: Plano = {};
  const levar = (l: LinhaAgenda, dias: number[]) => { dias.forEach((d) => { carga[d] = (carga[d] ?? 0) + 1; }); plano[l.i.id] = dividir(l.i, l.total, dias); };
  for (const l of [...linhas].sort((a, b) => quantasNoMes(b) - quantasNoMes(a))) {
    const n = quantasNoMes(l);
    if (n === 1) { levar(l, [[...colunas].sort((a, b) => (carga[a.k] ?? 0) - (carga[b.k] ?? 0))[0]!.k]); continue; }
    let melhor: number[] = [], nota = Infinity;
    for (let m = 1; m < 128; m++) {
      const ds = colunas.filter((c) => m & (1 << c.dow)).map((c) => c.k);
      if (ds.length < n) continue;
      const emenda = DA_SEMANA.filter((w) => m & (1 << w) && m & (1 << ((w + 1) % 7))).length;
      const x = (ds.length - n) * 10 + emenda * 2 + ds.reduce((s, d) => s + (carga[d] ?? 0), 0) / ds.length;
      if (x < nota) { nota = x; melhor = ds; }
    }
    levar(l, melhor);
  }
  return plano;
}
export const soma = (p: Plano, id: string) => Object.values(p[id] ?? {}).reduce((s, x) => s + x, 0);
/** Só os dias que ainda vêm. */
export const daqui = (p: Plano): Plano => Object.fromEntries(Object.entries(p).map(([k, ds]) => [k, Object.fromEntries(Object.entries(ds).filter(([d]) => Number(d) > janelaMes().dia))]));

/** Caixa presa a um dia: some ao tocar fora, Enter ou Esc. */
export function Balao({ em, rotulo, fechar, children }: { /** 0 a 1 na largura. */ em: number; rotulo: string; fechar: () => void; children: ReactNode }) {
  const eu = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const fora = (e: PointerEvent) => { if (!eu.current?.parentElement?.contains(e.target as Node)) fechar(); };
    document.addEventListener('pointerdown', fora);
    return () => document.removeEventListener('pointerdown', fora);
  });
  return <span ref={eu} className="ag-balao" role="dialog" aria-label={rotulo} style={{ left: `${em * 100}%`, translate: `${-em * 100}%` }} onClick={(e) => e.stopPropagation()} onKeyDown={(e) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') fechar(); if (e.key === 'Escape') { e.stopPropagation(); fechar(); } }}>{children}</span>;
}

export type FormaAgenda = 'semana' | 'dias' | 'calendario';
interface Comum { linhas: LinhaAgenda[]; colunas: Coluna[]; plano: Plano; mudar: (p: Plano) => void; porMes: number; celular: boolean }
function useAcoes({ plano, mudar, porMes, colunas, linhas }: Comum) {
  const por = (l: LinhaAgenda, ds: number[]) => mudar({ ...plano, [l.i.id]: ds.length ? dividir(l.i, l.total / porMes, [...ds].sort((a, b) => a - b)) : {} });
  const auto = (l: LinhaAgenda) => { const ds = diasDe(plano, l.i.id); return !ds.length || JSON.stringify(plano[l.i.id]) === JSON.stringify(dividir(l.i, l.total / porMes, ds)); };
  const valor = (l: LinhaAgenda, d: number, q: number) => mudar({ ...plano, [l.i.id]: { ...plano[l.i.id], [d]: q } });
  return {
    por, valor,
    /** Tirar ou pôr um dia redivide o que falta, a não ser que a pessoa já tenha escrito valores. */
    tocar: (l: LinhaAgenda, d: number) => {
      const ds = diasDe(plano, l.i.id), tem = ds.includes(d);
      if (auto(l)) return por(l, tem ? ds.filter((x) => x !== d) : [...ds, d]);
      const { [d]: _, ...resto } = plano[l.i.id]!;
      mudar({ ...plano, [l.i.id]: tem ? resto : { ...resto, [d]: Math.max(1, l.total / porMes - soma(plano, l.i.id)) } });
    },
    /** Jeitos prontos de preencher. */
    prontos: (l: LinhaAgenda) => {
      const se = (rotulo: string, f: (c: Coluna, k: number) => boolean) => ({ rotulo, aoPressionar: () => por(l, colunas.filter(f).map((c) => c.k)) });
      return [
        { rotulo: 'Sugerir dias', aoPressionar: () => mudar({ ...plano, [l.i.id]: (porMes > 1 ? sugerir([l], colunas, naSemana, porMes) : sugerirMes([l], colunas))[l.i.id]! }) },
        se('Todo dia', () => true), se('Dia sim, dia não', (_, k) => k % 2 === 0), se('Dias úteis', (c) => c.dow > 0 && c.dow < 6), se('Fim de semana', (c) => c.dow === 0 || c.dow === 6),
        { rotulo: 'Tirar da agenda', perigo: true, aoPressionar: () => por(l, []) },
      ];
    },
    linhas,
  };
}
export const SEMANAS = 31 / 7;
export const naSemana = ({ i, total }: LinhaAgenda) => Math.max(1, Math.min(7, Math.ceil(vezes(i, total, 31) / SEMANAS - 0.15)));

/** Aonde o item chega com o que está agendado. */
function Chega({ l, plano, porMes }: { l: LinhaAgenda; plano: Plano; porMes: number }) {
  const n = diasDe(plano, l.i.id).length, chega = Math.min(l.i.compromisso, l.i.compromisso - l.total + soma(plano, l.i.id) * porMes), falta = l.i.compromisso - chega;
  if (!n) return <span className="ag-qt">fora da agenda</span>;
  const u = l.i.tipo === 'tarefa' ? (l.i.subs ? 'subtarefas' : '') : (l.i.unidade ?? '');
  const f = porMes > 1 ? Math.floor(falta + 0.01) : falta;
  return <span className="ag-qt" data-ok={f <= 0 ? '' : undefined}>{f <= 0 ? <><Icone nome="check" tamanho={13} />{u ? `${fmt(l.i.compromisso)} ${unidade(l.i.compromisso, u)}` : 'cumpre'}</> : `faltam ${fmt(Math.round(f * 10) / 10)} ${unidade(f, u)}`}</span>;
}
const Quanto = ({ l, d, nome, plano, a }: { l: LinhaAgenda; d: number; nome: string; plano: Plano; a: ReturnType<typeof useAcoes> }) => (
  <><small>{nome}</small><span><Num foco v={plano[l.i.id]?.[d] ?? 0} rotulo={`Quanto em ${nome}`} por={(q) => a.valor(l, d, q)} /> {l.i.unidade}</span><button type="button" className="in-txt" onClick={() => a.tocar(l, d)}>Tirar o dia</button></>
);

/** Os dias que restam, um a um; com quantidade, o valor fica no dia. */
function Dias({ l, c, a }: { l: LinhaAgenda; c: Comum; a: ReturnType<typeof useAcoes> }) {
  const [sel, setSel] = useState<number | null>(null);
  const conta = l.i.tipo === 'quantidade', p = c.plano[l.i.id] ?? {}, ns = c.colunas.findIndex((x) => x.k === sel);
  return (
    <span className="ag-dias" role="group" aria-label={`Dias de ${l.i.titulo}`}>
      {c.colunas.map((x) => { const q = p[x.k]; return <button key={x.k} type="button" data-semana={x.semana ? '' : undefined} aria-pressed={q != null} aria-label={`${l.i.titulo}, ${x.nome}${conta && q ? `: ${fmt(q)} ${l.i.unidade}` : ''}`} title={x.nome} onClick={() => { if (conta && q != null) setSel(sel === x.k ? null : x.k); else { a.tocar(l, x.k); setSel(conta ? x.k : null); } }}><i>{conta && q && !c.celular ? fmt(q) : ''}</i></button>; })}
      {sel != null && p[sel] != null && ns >= 0 && <Balao em={(ns + 0.5) / c.colunas.length} rotulo={`${l.i.titulo}, ${c.colunas[ns]!.nome}`} fechar={() => setSel(null)}><Quanto l={l} d={sel} nome={c.colunas[ns]!.nome} plano={c.plano} a={a} /></Balao>}
    </span>
  );
}
const Cabeca = ({ colunas }: Pick<Comum, 'colunas'>) => <div className="ag-lin ag-cab" aria-hidden="true"><span /><span /><span className="ag-dias">{colunas.map((c) => <span key={c.k} data-semana={c.semana ? '' : undefined}><small>{DIAS[c.dow]!.slice(0, 1)}</small>{c.n}</span>)}</span><span /></div>;

/** Escolher os dias da semana: um toque em "sex" agenda todas as sextas. Abrir a linha ajusta dia a dia. */
function PorSemana(c: Comum) {
  const a = useAcoes(c), tom = useTom(), [aberto, setAberto] = useState<string | null>(null), mensal = c.porMes === 1;
  return (
    <ul className="ag-sem">
      {c.linhas.map((l) => {
        const p = c.plano[l.i.id] ?? {}, ds = diasDe(c.plano, l.i.id), qs = new Set(Object.values(p)), ab = aberto === l.i.id;
        // Tarefa que se faz uma vez só: a letra escolhe o próximo dia, e uma troca a outra.
        const uma = mensal && l.i.tipo === 'tarefa' && l.total === 1;
        return (
          <li key={l.i.id} style={tom(l.o)} data-fora={ds.length ? undefined : ''}>
            <div className="ag-ls">
              <Marca i={l.i} />
              {mensal ? <button type="button" className="mn-tit ag-abre" aria-expanded={ab} aria-label={`Dias de ${l.i.titulo}, um a um`} onClick={() => setAberto(ab ? null : l.i.id)}><span>{l.i.titulo}</span><Chev /></button> : <span className="mn-tit"><span>{l.i.titulo}</span></span>}
              <span className="ag-letras" role="group" aria-label={`Dias da semana de ${l.i.titulo}`}>{DA_SEMANA.map((w) => { const cs = c.colunas.filter((x) => x.dow === w).map((x) => x.k), tem = cs.filter((k) => p[k] != null).length; return <button key={w} type="button" disabled={!cs.length} aria-pressed={!tem ? false : uma || tem === cs.length ? true : 'mixed'} title={mensal ? `dia ${(tem ? cs.filter((k) => p[k] != null) : uma ? cs.slice(0, 1) : cs).join(', ')}` : undefined} aria-label={`${l.i.titulo}: ${DIAS[w]}`} onClick={() => a.por(l, uma ? (tem ? [] : cs.slice(0, 1)) : tem === cs.length ? ds.filter((d) => !cs.includes(d)) : [...new Set([...ds, ...cs])])}>{DIAS[w]!.slice(0, 1).toUpperCase()}</button>; })}</span>
              <span className="ag-vez">{l.i.tipo === 'quantidade' && ds.length > 0 && <><Num v={qs.size === 1 ? [...qs][0]! : 0} dica="varia" rotulo={`Quanto por vez em ${l.i.titulo}`} por={(q) => c.mudar({ ...c.plano, [l.i.id]: Object.fromEntries(ds.map((d) => [d, q])) })} /> por vez</>}{l.i.tipo !== 'quantidade' && ds.length > 0 && (mensal && ds.length === 1 ? nomeDia(ds[0]!) : `${ds.length} ${ds.length === 1 ? 'dia' : 'dias'}`)}</span>
              <Chega l={l} plano={c.plano} porMes={c.porMes} />
              <MaisAcoes nome={`agendar ${l.i.titulo}`} acoes={a.prontos(l)} />
            </div>
            {ab && <div className="ag-um"><Cabeca colunas={c.colunas} /><Dias l={l} c={c} a={a} /></div>}
          </li>
        );
      })}
    </ul>
  );
}
function PorDias(c: Comum) {
  const a = useAcoes(c), tom = useTom();
  const conta = (k: number) => c.linhas.filter((l) => c.plano[l.i.id]?.[k] != null).length, alto = Math.max(1, ...c.colunas.map((x) => conta(x.k)));
  return (
    <div className="ag-grade">
      <Cabeca colunas={c.colunas} />
      {c.linhas.map((l) => <div key={l.i.id} className="ag-lin" style={tom(l.o)} data-fora={diasDe(c.plano, l.i.id).length ? undefined : ''}><Marca i={l.i} /><span className="mn-tit">{l.i.titulo}</span><Dias l={l} c={c} a={a} /><Chega l={l} plano={c.plano} porMes={1} /><MaisAcoes nome={`agendar ${l.i.titulo}`} acoes={a.prontos(l)} /></div>)}
      <div className="ag-lin ag-carga"><span /><span>Itens por dia</span><span className="ag-dias">{c.colunas.map((x) => <span key={x.k} data-semana={x.semana ? '' : undefined} style={{ '--h': conta(x.k) / alto } as CSSProperties}>{conta(x.k) || ''}</span>)}</span><span /></div>
    </div>
  );
}
/** Um calendário só: escolhe o item, toca nos dias. As bolinhas são os outros itens do dia. */
function NoCalendario(c: Comum) {
  const a = useAcoes(c), tom = useTom(), [id, setId] = useState(c.linhas[0]!.i.id), [sel, setSel] = useState<number | null>(null);
  const l = c.linhas.find((x) => x.i.id === id) ?? c.linhas[0]!, p = c.plano[l.i.id] ?? {}, conta = l.i.tipo === 'quantidade';
  const { dia, dias } = janelaMes(), vazio = (semana(1) - INICIO_SEMANA + 7) % 7;
  const escolher = (x: string) => { setId(x); setSel(null); };
  const desde = dia + 1 - ((semana(dia + 1) - INICIO_SEMANA + 7) % 7);
  return (
    <div className="ag-cal">
      {c.celular ? (
        <div className="ag-esc" style={tom(l.o)}><Painel rotulo="Item para agendar" titulo="Agendar" folha gatilho={<Gat className="ag-item" aria-label={`Agendando ${l.i.titulo}`}><Marca i={l.i} /><span className="mn-tit">{l.i.titulo}</span><Icone nome="chevd" tamanho={13} /></Gat>}>{(f) => c.linhas.map((x) => <Op key={x.i.id} rotulo={x.i.titulo} inicio={<span style={tom(x.o)}><Marca i={x.i} /></span>} radio marcado={x.i.id === l.i.id} aoPressionar={() => { escolher(x.i.id); f(); }} />)}</Painel><Chega l={l} plano={c.plano} porMes={1} /><MaisAcoes nome={`agendar ${l.i.titulo}`} acoes={a.prontos(l)} /></div>
      ) : (
        <ul>{c.linhas.map((x) => <li key={x.i.id} style={tom(x.o)} data-fora={diasDe(c.plano, x.i.id).length ? undefined : ''} data-sel={x === l ? '' : undefined}><button type="button" className="ag-item" aria-pressed={x === l} onClick={() => escolher(x.i.id)}><Marca i={x.i} /><span className="mn-tit">{x.i.titulo}</span></button><Chega l={x} plano={c.plano} porMes={1} /><MaisAcoes nome={`agendar ${x.i.titulo}`} acoes={a.prontos(x)} /></li>)}</ul>
      )}
      <div className="ag-mes" role="group" aria-label={`Dias de ${l.i.titulo}`} style={tom(l.o)}>
        {DA_SEMANA.map((w) => <small key={w}>{DIAS[w]!.slice(0, 3)}</small>)}
        {Array.from({ length: dias + vazio - (desde > 0 ? desde - 1 + vazio : 0) }, (_, k) => (desde > 0 ? desde : 1 - vazio) + k).map((d) => {
          const q = p[d], outros = c.linhas.filter((x) => x !== l && c.plano[x.i.id]?.[d] != null);
          if (d < 1) return <span key={d} />;
          return <div key={d}><button type="button" disabled={d <= dia} aria-pressed={q != null} aria-label={`${l.i.titulo}, ${nomeDia(d)}`} onClick={() => { if (conta && q != null) setSel(sel === d ? null : d); else { a.tocar(l, d); setSel(conta ? d : null); } }}><b>{d}</b>{conta && q != null && <em>{fmt(q)}</em>}<span className="ag-pts">{outros.slice(0, 5).map((x) => <i key={x.i.id} style={tom(x.o)} title={x.i.titulo} />)}</span></button>{sel === d && q != null && <Balao em={((semana(d) - INICIO_SEMANA + 7) % 7) / 6} rotulo={`${l.i.titulo}, ${nomeDia(d)}`} fechar={() => setSel(null)}><Quanto l={l} d={d} nome={nomeDia(d)} plano={c.plano} a={a} /></Balao>}</div>;
        })}
      </div>
    </div>
  );
}
export const AgendaMes = ({ forma, ...c }: Omit<Comum, 'porMes'> & { forma: FormaAgenda }) => { const p = { ...c, porMes: 1 }; return forma === 'semana' ? <PorSemana {...p} /> : forma === 'dias' ? <PorDias {...p} /> : <NoCalendario {...p} />; };

/** A semana que se repete no mês seguinte. */
export function AgendaSemana({ linhas, inicial, celular, agendar }: { linhas: LinhaAgenda[]; inicial?: Plano; celular: boolean; agendar: (p: Plano) => void }) {
  const colunas = colunasDaSemana(), [plano, setPlano] = useState<Plano>(() => inicial ?? sugerir(linhas, colunas, naSemana, SEMANAS));
  return <section className="ag" aria-label="Semana de janeiro"><header><h3>Semana de janeiro</h3><Botao tamanho="pequeno" aoPressionar={() => agendar(plano)}>Agendar e concluir</Botao></header><PorSemana linhas={linhas} colunas={colunas} plano={plano} mudar={setPlano} porMes={SEMANAS} celular={celular} /></section>;
}
