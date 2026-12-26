/* Agendar: transforma metas em dias, com a quantidade de cada dia. É plano: só o registro conta como feito. */
import { createContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Botao, BotaoIcone, Icone } from '@geg-labs/react';
import { IcArea, Op, Painel } from '../controles';
import { observarEncaixe } from '../encaixe';
import { DIAS, HOJE, INICIO_SEMANA } from '../visoes';
import { janelaMes } from './ritmo';
import { fmt, um, unidade } from './contas';
import { somaValor, type Item, type Obj } from './dados';
import { diasDoMes, mesMin } from './historico';
import { Num } from './medida';
import { areaDe, Marca, Par, useTom } from './pecas';

/** Item → dia → quanto. O dia é do mês ou da semana, 0 = domingo (mês seguinte). Hábito e tarefa valem 1. */
export type Plano = Record<string, Record<number, number>>;
export const Agenda = createContext<Plano>({});
export const diasDe = (p: Plano, id: string) =>
  Object.keys(p[id] ?? {})
    .map(Number)
    .sort((a, b) => a - b);
const semana = (d: number) => new Date(HOJE.getFullYear(), HOJE.getMonth(), d).getDay();
export const nomeDia = (d: number) => `${DIAS[semana(d)]}, ${d}`;

/** Dias agendados que passaram sem registro. Registrar num dia fora da agenda repõe o mais antigo.
Ex.: agendado 11, 13 e 15; registro só no 13 → faltaram 11 e 15. Com mais um registro no 14 → falta o 15. */
export function faltas(i: Item, plano: Plano): number[] {
  const passados = diasDe(plano, i.id).filter((d) => d < janelaMes().dia && !i.pulos?.includes(d));
  if (!passados.length || i.feito >= i.compromisso) return [];
  const feitos = new Set(i.log.map((x) => x[0]).filter((d) => d >= passados[0]!));
  return passados
    .filter((d) => !feitos.has(d))
    .slice([...feitos].filter((d) => !passados.includes(d)).length);
}
export const textoFaltas = (ds: number[]) =>
  `faltou dia ${ds.length > 1 ? `${ds.slice(0, -1).join(', ')} e ${ds.at(-1)}` : ds[0]}`;

export interface LinhaAgenda {
  o: Obj;
  i: Item;
  /** O que falta. */ total: number;
}
interface Coluna {
  k: number;
  dow: number;
  n: string;
  nome: string;
  semana?: boolean;
}
export function colunasDoMes(): Coluna[] {
  const { dia, dias } = janelaMes();
  return Array.from({ length: dias - dia }, (_, x) => dia + 1 + x).map((d) => ({
    k: d,
    dow: semana(d),
    n: String(d),
    nome: nomeDia(d),
    semana: semana(d) === INICIO_SEMANA,
  }));
}
const DA_SEMANA = Array.from({ length: 7 }, (_, x) => (x + INICIO_SEMANA) % 7);
export const colunasDaSemana = (): Coluna[] =>
  DA_SEMANA.map((w) => ({ k: w, dow: w, n: DIAS[w]!, nome: DIAS[w]! }));

/** Quantas vezes no período. Contado (aulas, dias): uma por unidade. Dinheiro: uma por semana. O resto: três por semana.
Ex.: 28 km em 15 dias → 6 vezes. */
export function vezes(i: Item, total: number, dias: number): number {
  const n =
    i.tipo === 'tarefa'
      ? i.subs
        ? total
        : 1
      : (i.tipo === 'habito' && !i.livre) || i.passo === 1
        ? Math.ceil(total)
        : i.unidade === 'reais'
          ? dias / 7
          : (dias / 7) * 3;
  return Math.max(1, Math.min(dias, Math.round(n)));
}
/** Divide o que falta pelos dias, em números redondos; a sobra vai para os primeiros.
Ex.: 1.200 reais em 2 dias → 600 e 600; 28 km em 5 dias → 6, 5,5, 5,5, 5,5 e 5,5. */
export function dividir(i: Item, total: number, dias: number[]): Record<number, number> {
  if (!somaValor(i)) return Object.fromEntries(dias.map((d) => [d, 1]));
  const n = dias.length,
    passo = i.passo === 1 ? 1 : total / n >= 20 ? 5 : 0.5,
    base = Math.floor(total / n / passo) * passo;
  let resta = total - base * n;
  return Object.fromEntries(
    dias.map((d) => {
      const mais = Math.min(passo, Math.max(0, resta));
      resta -= mais;
      return [d, Math.max(passo === 1 ? 1 : 0.5, Math.round((base + mais) * 100) / 100)];
    }),
  );
}
/** Espalha cada item pelo período e, em cada trecho, cai no dia mais vazio. */
export function sugerir(
  linhas: LinhaAgenda[],
  colunas: Coluna[],
  quantas: (l: LinhaAgenda) => number,
  porMes = 1,
): Plano {
  const carga = colunas.map(() => 0),
    plano: Plano = {};
  for (const l of [...linhas].sort((a, b) => quantas(b) - quantas(a))) {
    const n = quantas(l);
    const dias = Array.from({ length: n }, (_, k) => {
      const a = Math.floor((k * colunas.length) / n),
        b = Math.max(a + 1, Math.floor(((k + 1) * colunas.length) / n));
      const meio = (a + b - 1) / 2,
        nota = (c: number) => carga[c]! + Math.abs(c - meio) / 100;
      let melhor = a;
      for (let c = a; c < b; c++) if (nota(c) < nota(melhor)) melhor = c;
      carga[melhor]!++;
      return colunas[melhor]!.k;
    });
    plano[l.i.id] = dividir(l.i, l.total / porMes, dias);
  }
  return plano;
}
export const quantasNoMes = ({ i, total }: LinhaAgenda) =>
  vezes(i, total, janelaMes().dias - janelaMes().dia);
/** Sugestão do mês, em dias da semana inteiros: os que somam as vezes que faltam, sem emendar e longe dos dias cheios.
Ex.: 8 treinos do dia 17 ao 31 → 4 dias da semana, 2 vezes cada; 1.200 reais → toda sexta, 600 e 600. */
export function sugerirMes(linhas: LinhaAgenda[], colunas: Coluna[]): Plano {
  const carga: Record<number, number> = {},
    plano: Plano = {};
  const levar = (l: LinhaAgenda, dias: number[]) => {
    dias.forEach((d) => {
      carga[d] = (carga[d] ?? 0) + 1;
    });
    plano[l.i.id] = dividir(l.i, l.total, dias);
  };
  for (const l of [...linhas].sort((a, b) => quantasNoMes(b) - quantasNoMes(a))) {
    const n = quantasNoMes(l);
    if (n === 1) {
      levar(l, [[...colunas].sort((a, b) => (carga[a.k] ?? 0) - (carga[b.k] ?? 0))[0]!.k]);
      continue;
    }
    let melhor: number[] = [],
      nota = Infinity;
    for (let m = 1; m < 128; m++) {
      const ds = colunas.filter((c) => m & (1 << c.dow)).map((c) => c.k);
      if (ds.length < n) continue;
      const emenda = DA_SEMANA.filter((w) => m & (1 << w) && m & (1 << ((w + 1) % 7))).length;
      const x =
        (ds.length - n) * 10 + emenda * 2 + ds.reduce((s, d) => s + (carga[d] ?? 0), 0) / ds.length;
      if (x < nota) {
        nota = x;
        melhor = ds;
      }
    }
    levar(l, melhor);
  }
  return plano;
}
export const soma = (p: Plano, id: string) => Object.values(p[id] ?? {}).reduce((s, x) => s + x, 0);
/** Só os dias que ainda vêm. */
export const daqui = (p: Plano): Plano =>
  Object.fromEntries(
    Object.entries(p).map(([k, ds]) => [
      k,
      Object.fromEntries(Object.entries(ds).filter(([d]) => Number(d) > janelaMes().dia)),
    ]),
  );

/** Caixa presa a um dia: some ao tocar fora, Enter ou Esc. */
export function Balao({
  em,
  rotulo,
  fechar,
  painel,
  children,
}: {
  /** 0 a 1 na largura. */ em: number;
  /** Com a cara dos painéis do app. */ painel?: boolean;
  rotulo: string;
  fechar: () => void;
  children: ReactNode;
}) {
  const eu = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const fora = (e: PointerEvent) => {
      if (!eu.current?.parentElement?.contains(e.target as Node)) fechar();
    };
    document.addEventListener('pointerdown', fora);
    return () => document.removeEventListener('pointerdown', fora);
  });
  useLayoutEffect(() => (painel ? observarEncaixe(eu.current) : undefined), [painel]);
  return (
    <span
      ref={eu}
      className={painel ? 'ag-balao painel' : 'ag-balao'}
      role="dialog"
      aria-label={rotulo}
      style={
        painel
          ? { left: `calc(${em * 100}% - ${Math.round(em * 236)}px)` }
          : { left: `${em * 100}%`, translate: `${-em * 100}%` }
      }
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') fechar();
        if (e.key === 'Escape') {
          e.stopPropagation();
          fechar();
        }
      }}
    >
      {children}
    </span>
  );
}

interface Comum {
  linhas: LinhaAgenda[];
  colunas: Coluna[];
  plano: Plano;
  mudar: (p: Plano) => void;
  porMes: number;
  celular: boolean;
}
function useAcoes({ plano, mudar, porMes, colunas, linhas }: Comum) {
  const por = (l: LinhaAgenda, ds: number[]) =>
    mudar({
      ...plano,
      [l.i.id]: ds.length
        ? dividir(
            l.i,
            l.total / porMes,
            [...ds].sort((a, b) => a - b),
          )
        : {},
    });
  const auto = (l: LinhaAgenda) => {
    const ds = diasDe(plano, l.i.id);
    return (
      !ds.length ||
      JSON.stringify(plano[l.i.id]) === JSON.stringify(dividir(l.i, l.total / porMes, ds))
    );
  };
  const valor = (l: LinhaAgenda, d: number, q: number) =>
    mudar({ ...plano, [l.i.id]: { ...plano[l.i.id], [d]: q } });
  return {
    por,
    valor,
    /** Tirar ou pôr um dia redivide o que falta, a não ser que a pessoa já tenha escrito valores. */
    tocar: (l: LinhaAgenda, d: number) => {
      const ds = diasDe(plano, l.i.id),
        tem = ds.includes(d);
      if (l.i.tipo === 'tarefa' && !l.i.subs) return por(l, tem ? [] : [d]);
      if (auto(l)) return por(l, tem ? ds.filter((x) => x !== d) : [...ds, d]);
      const resto = { ...plano[l.i.id] };
      delete resto[d];
      mudar({
        ...plano,
        [l.i.id]: tem
          ? resto
          : { ...resto, [d]: Math.max(1, l.total / porMes - soma(plano, l.i.id)) },
      });
    },
    /** Jeitos prontos de preencher, com os dias que cada um dá. O que se conta (aulas, subtarefas) nunca passa do que falta.
    Ex.: 4 aulas em dias úteis, com 11 pela frente → 4 dias espalhados; "Todo dia" daria 15 e não aparece. */
    prontos: (l: LinhaAgenda) => {
      const conta = l.i.tipo === 'tarefa' || (somaValor(l.i) && l.i.passo === 1),
        alvo = porMes > 1 ? naSemana(l) : Math.ceil(l.total);
      const so = (f: (c: Coluna, k: number) => boolean) => colunas.filter(f).map((c) => c.k);
      const ate = (ds: number[]) =>
        conta && ds.length > alvo
          ? Array.from({ length: alvo }, (_, k) => ds[Math.floor(((k + 0.5) * ds.length) / alvo)]!)
          : ds;
      const sug = (porMes > 1 ? sugerir([l], colunas, naSemana, porMes) : sugerirMes([l], colunas))[
        l.i.id
      ]!;
      const r = [
        {
          rotulo: 'Sugestão',
          ds: Object.keys(sug)
            .map(Number)
            .sort((x, y) => x - y),
        },
      ];
      if (l.i.tipo === 'tarefa' && !l.i.subs) return r;
      for (const x of [
        { rotulo: 'Todo dia', ds: so(() => true) },
        { rotulo: 'Dia sim, dia não', ds: so((_, k) => k % 2 === 0) },
      ])
        if (!conta || x.ds.length <= alvo) r.push(x);
      return [
        ...r,
        { rotulo: 'Dias úteis', ds: ate(so((c) => c.dow > 0 && c.dow < 6)) },
        { rotulo: 'Fim de semana', ds: ate(so((c) => c.dow === 0 || c.dow === 6)) },
      ];
    },
    linhas,
  };
}
/** Semanas do mês seguinte. Ex.: janeiro → 4,4. */
export const semanas = () => diasDoMes(1).dias / 7;
export const naSemana = ({ i, total }: LinhaAgenda) =>
  Math.max(1, Math.min(7, Math.ceil(vezes(i, total, diasDoMes(1).dias) / semanas() - 0.15)));

/** Quanto do que falta já tem dia. */
function Agendado({ l, plano, porMes }: { l: LinhaAgenda; plano: Plano; porMes: number }) {
  const q = soma(plano, l.i.id) * porMes,
    tem = porMes > 1 ? Math.min(l.total, Math.floor(q + 0.01)) : Math.round(q * 10) / 10,
    ok = tem >= l.total;
  const u = l.i.tipo === 'tarefa' ? 'subtarefas' : (l.i.unidade ?? '');
  return (
    <span className="ag-qt" data-ok={ok ? '' : undefined}>
      {ok && <Icone nome="check" tamanho={13} />}
      {l.i.tipo === 'tarefa' && !l.i.subs
        ? ok
          ? nomeDia(diasDe(plano, l.i.id)[0]!)
          : 'sem dia'
        : `${fmt(tem)} de ${fmt(l.total)} ${unidade(l.total, u)}`}
    </span>
  );
}
/** O "…" da linha: cada jeito de preencher já mostra em que dias cai. */
function Preencher({ l, c, a }: { l: LinhaAgenda; c: Comum; a: ReturnType<typeof useAcoes> }) {
  const tom = useTom(),
    agora = diasDe(c.plano, l.i.id).join();
  return (
    <Painel
      rotulo={`Preencher ${l.i.titulo}`}
      titulo={`Preencher ${l.i.titulo}`}
      largura={300}
      folha={c.celular}
      gatilho={
        <BotaoIcone
          className="mn-mais"
          icone="more"
          rotulo={`Preencher ${l.i.titulo}`}
          tamanhoIcone={17}
        />
      }
    >
      {(fechar) => (
        <>
          <div className="grp ag-prontos" style={tom(l.o)}>
            {a.prontos(l).map(({ rotulo, ds }) => (
              <Op
                key={rotulo}
                radio
                rotulo={rotulo}
                marcado={ds.join() === agora}
                extra={
                  <>
                    <span className="ag-previa" aria-hidden="true">
                      {c.colunas.map((x) => (
                        <i
                          key={x.k}
                          data-semana={x.semana ? '' : undefined}
                          data-sim={ds.includes(x.k) ? '' : undefined}
                        />
                      ))}
                    </span>
                    <span className="op-n">
                      {ds.length} {ds.length === 1 ? 'dia' : 'dias'}
                    </span>
                  </>
                }
                aoPressionar={() => {
                  a.por(l, ds);
                  fechar();
                }}
              />
            ))}
          </div>
          {agora && (
            <div className="grp">
              <button
                type="button"
                className="op cm-perigo"
                onClick={() => {
                  a.por(l, []);
                  fechar();
                }}
              >
                <span className="op-txt">Tirar da agenda</span>
              </button>
            </div>
          )}
        </>
      )}
    </Painel>
  );
}
/** Quanto naquele dia, com a mesma cara de registrar uma quantidade. */
function Quanto({
  l,
  d,
  nome,
  c,
  a,
  fechar,
}: {
  l: LinhaAgenda;
  d: number;
  nome: string;
  c: Comum;
  a: ReturnType<typeof useAcoes>;
  fechar: () => void;
}) {
  const falta = Math.round((l.total / c.porMes - soma(c.plano, l.i.id)) * 10) / 10,
    u = (n: number) => `${fmt(n)} ${unidade(n, l.i.unidade)}`;
  return (
    <>
      <div className="painel-cab">
        {l.i.titulo} · {nome}
      </div>
      <div className="mn-quanto">
        <label>
          <Num
            foco
            v={c.plano[l.i.id]?.[d] ?? 0}
            rotulo={`Quanto em ${nome}`}
            por={(q) => a.valor(l, d, q)}
          />
          <span>{l.i.unidade}</span>
        </label>
        <p>
          {falta > 0
            ? `${falta === 1 ? 'Falta' : 'Faltam'} ${u(falta)} para agendar`
            : falta < 0
              ? `${u(-falta)} além da meta`
              : 'Fecha a meta do mês'}
        </p>
      </div>
      <div className="grp">
        <Op
          inicio={<Icone nome="x" tamanho={16} />}
          rotulo="Tirar este dia"
          aoPressionar={() => {
            a.tocar(l, d);
            fechar();
          }}
        />
      </div>
    </>
  );
}

/** O que cabe no quadrado: 1.200 → 1,2k. */
const curto = (n: number) => (n >= 1000 ? `${um(n / 1000)}k` : fmt(n));
/** Os dias que restam, um a um; com quantidade, o valor fica no dia. */
function Dias({ l, c, a }: { l: LinhaAgenda; c: Comum; a: ReturnType<typeof useAcoes> }) {
  const [sel, setSel] = useState<number | null>(null);
  const conta = somaValor(l.i),
    p = c.plano[l.i.id] ?? {},
    ns = c.colunas.findIndex((x) => x.k === sel);
  return (
    <span className="ag-dias" role="group" aria-label={`Dias de ${l.i.titulo}`}>
      {c.colunas.map((x) => {
        const q = p[x.k];
        return (
          <button
            key={x.k}
            type="button"
            data-semana={x.semana ? '' : undefined}
            aria-pressed={q != null}
            aria-label={`${l.i.titulo}, ${x.nome}${conta && q ? `: ${fmt(q)} ${l.i.unidade}` : ''}`}
            data-dica={
              sel === x.k
                ? undefined
                : `${x.nome}${conta && q ? `: ${fmt(q)} ${unidade(q, l.i.unidade)}` : ''}`
            }
            onClick={() => {
              if (conta && q != null) setSel(sel === x.k ? null : x.k);
              else {
                a.tocar(l, x.k);
                setSel(conta ? x.k : null);
              }
            }}
          >
            <i data-q={conta && q && !c.celular ? '' : undefined}>
              <em aria-hidden="true">{x.n}</em>
              {conta && q && !c.celular ? curto(q) : ''}
            </i>
          </button>
        );
      })}
      {sel != null && p[sel] != null && ns >= 0 && (
        <Balao
          painel
          key={sel}
          em={(ns + 0.5) / c.colunas.length}
          rotulo={`${l.i.titulo}, ${c.colunas[ns]!.nome}`}
          fechar={() => setSel(null)}
        >
          <Quanto
            l={l}
            d={sel}
            nome={c.colunas[ns]!.nome}
            c={c}
            a={a}
            fechar={() => setSel(null)}
          />
        </Balao>
      )}
    </span>
  );
}
/** A semana: um toque em "sex" vale para todas as sextas. */
function PorSemana(c: Comum) {
  const a = useAcoes(c),
    tom = useTom();
  return (
    <ul className="ag-sem">
      {c.linhas.map((l) => {
        const p = c.plano[l.i.id] ?? {},
          ds = diasDe(c.plano, l.i.id),
          qs = new Set(Object.values(p));
        return (
          <li key={l.i.id} style={tom(l.o)} data-fora={ds.length ? undefined : ''}>
            <div className="ag-ls">
              <Marca i={l.i} />
              <span className="mn-tit">
                <span>{l.i.titulo}</span>
              </span>
              <span
                className="ag-letras"
                role="group"
                aria-label={`Dias da semana de ${l.i.titulo}`}
              >
                {DA_SEMANA.map((w) => (
                  <button
                    key={w}
                    type="button"
                    aria-pressed={p[w] != null}
                    aria-label={`${l.i.titulo}: ${DIAS[w]}`}
                    onClick={() => a.por(l, p[w] != null ? ds.filter((d) => d !== w) : [...ds, w])}
                  >
                    {DIAS[w]!.slice(0, 1).toUpperCase()}
                  </button>
                ))}
              </span>
              <span className="ag-vez">
                {somaValor(l.i) && ds.length > 0 && (
                  <>
                    <Num
                      v={qs.size === 1 ? [...qs][0]! : 0}
                      dica="varia"
                      rotulo={`Quanto por vez em ${l.i.titulo}`}
                      por={(q) =>
                        c.mudar({ ...c.plano, [l.i.id]: Object.fromEntries(ds.map((d) => [d, q])) })
                      }
                    />{' '}
                    por vez
                  </>
                )}
                {!somaValor(l.i) && ds.length > 0 && `${ds.length} por semana`}
              </span>
              <Agendado l={l} plano={c.plano} porMes={c.porMes} />
              <Preencher l={l} c={c} a={a} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
/** Itens por dia: uma pilha com a cor de cada área; ao apontar ou tocar, o que cai no dia. */
function Carga({ linhas, colunas, plano }: Comum) {
  const tom = useTom(),
    n = colunas.length;
  const dias = colunas.map((y) => ({ y, ls: linhas.filter((l) => plano[l.i.id]?.[y.k] != null) })),
    total = dias.reduce((t, x) => t + x.ls.length, 0);
  const cheio = dias.reduce((m, x) => (x.ls.length > m.ls.length ? x : m), dias[0]!);
  return (
    <div className="ag-lin ag-carga">
      <span className="ag-carga-nome">
        <b>Itens por dia</b>
        <small>
          {total
            ? `média de ${um(total / n)}${cheio.ls.length > 1 ? `, mais cheio ${cheio.y.nome}` : ''}`
            : 'nada agendado'}
        </small>
      </span>
      <span className="ag-dias">
        {dias.map(({ y, ls }, k) => (
          <span
            key={y.k}
            tabIndex={0}
            role="img"
            data-semana={y.semana ? '' : undefined}
            data-cheio={ls.length > 1 && ls.length === cheio.ls.length ? '' : undefined}
            aria-label={`${y.nome}: ${ls.length ? ls.map((l) => l.i.titulo).join(', ') : 'nada agendado'}`}
          >
            <b>{ls.length || ''}</b>
            {ls.map((l) => (
              <s key={l.i.id} style={tom(l.o)} />
            ))}
            <em aria-hidden="true">{y.n}</em>
            <span className="mn-dica" style={{ translate: `${(-(k + 0.5) / n) * 100}%` }}>
              <b>{y.nome}</b>
              {ls.length
                ? ls.map((l) => {
                    const q = plano[l.i.id]![y.k]!;
                    return (
                      <span key={l.i.id} className="ag-carga-it" style={tom(l.o)}>
                        <Par
                          a={
                            <>
                              <i />
                              {l.i.titulo}
                            </>
                          }
                          b={somaValor(l.i) ? `${fmt(q)} ${unidade(q, l.i.unidade)}` : ''}
                        />
                      </span>
                    );
                  })
                : 'Nada agendado'}
            </span>
          </span>
        ))}
      </span>
    </div>
  );
}
/** O mês em grade: cada objetivo com a previsão dele e, embaixo, os dias de cada item. */
export function Grade({
  objs,
  foco,
  focar,
  previsao,
  ...x
}: Omit<Comum, 'porMes'> & {
  objs: Obj[];
  foco: string | null;
  focar: (id: string | null) => void;
  previsao: (o: Obj) => ReactNode;
}) {
  const c = { ...x, porMes: 1 },
    a = useAcoes(c),
    tom = useTom();
  return (
    <div className="ag-grade" role="group" aria-label="Agenda do mês">
      {objs.map((o) => (
        <section
          key={o.id}
          style={tom(o)}
          aria-label={o.titulo}
          data-foco={foco === o.id ? '' : undefined}
        >
          <div className="ag-lin ag-obj">
            <IcArea a={areaDe(o)} tam={17} />
            <button
              type="button"
              className="mn-tit"
              aria-pressed={foco === o.id}
              title="Ver só este no gráfico"
              onClick={() => focar(foco === o.id ? null : o.id)}
            >
              {o.titulo}
            </button>
            {previsao(o)}
          </div>
          {c.linhas
            .filter((l) => l.o.id === o.id)
            .map((l) => (
              <div key={l.i.id} className="ag-lin">
                <Marca i={l.i} />
                <span className="mn-tit">{l.i.titulo}</span>
                <Dias l={l} c={c} a={a} />
                <Agendado l={l} plano={c.plano} porMes={1} />
                <Preencher l={l} c={c} a={a} />
              </div>
            ))}
        </section>
      ))}
      <Carga {...c} />
    </div>
  );
}

/** A semana que se repete no mês seguinte. */
export function AgendaSemana({
  linhas,
  inicial,
  celular,
  agendar,
}: {
  linhas: LinhaAgenda[];
  inicial?: Plano;
  celular: boolean;
  agendar: (p: Plano) => void;
}) {
  const colunas = colunasDaSemana(),
    [plano, setPlano] = useState<Plano>(
      () => inicial ?? sugerir(linhas, colunas, naSemana, semanas()),
    );
  return (
    <section className="ag" aria-label={`Semana de ${mesMin(1)}`}>
      <header>
        <h3>Semana de {mesMin(1)}</h3>
        <Botao tamanho="pequeno" aoPressionar={() => agendar(plano)}>
          Agendar e concluir
        </Botao>
      </header>
      <PorSemana
        linhas={linhas}
        colunas={colunas}
        plano={plano}
        mudar={setPlano}
        porMes={semanas()}
        celular={celular}
      />
    </section>
  );
}
