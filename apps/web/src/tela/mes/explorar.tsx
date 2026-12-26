/* O explorador da Revisão: escolhe-se o que ver (medida e período), e a lista embaixo é a legenda e o filtro. Sem ninguém marcado,
a linha é de todos juntos; marcados, cada um ganha a sua, na cor da área. */
import { useContext, useMemo, type ReactNode } from 'react';
import { IcArea } from '../controles';
import { AREAS } from '../dados';
import { IconeDeArea } from '../icones';
import { HOJE, INICIO_SEMANA } from '../visoes';
import { fmt, media, pct, um } from './contas';
import { metaDia, noDiaD, type Item, type Obj } from './dados';
import type { Hab } from './habitos';
import {
  ANO,
  ANO_ATUAL,
  ANTES,
  diasDoMes,
  FONTE,
  MESES,
  noMes,
  nomeMes,
  type Feita,
} from './historico';
import { JeitoDoNumero } from './numero';
import { Fio, Linhas, type Serie } from './linhas';
import { objetivosDe } from './objetivos-resumo';
import { iconeDe, useTom } from './pecas';
import { anual, fimDoMes, janelasDeAno, mesesDe, noUltimoMes } from './anos';
import { NOMES_MES } from './anual';

/** Um mês ou uma semana. `dias` só vai até hoje; `total` conta o período inteiro. */
export interface Janela {
  rot: string;
  nome: string;
  mes: number;
  dias: [mes: number, dia: number][];
  total: number;
  corre: boolean;
  /** Quando é um ano inteiro: 0 é o atual. */ ano?: number;
}
export type Per = 'mes' | 'semana' | 'ano';
/** Os últimos seis meses, ou as 12 semanas que terminam no fim do mês em foco. */
const mesInteiro = (m: number): Janela => {
  const { dia, dias } = diasDoMes(m);
  return {
    rot: nomeMes(m, true),
    nome: nomeMes(m),
    mes: m,
    dias: Array.from({ length: dia }, (_, d): [number, number] => [m, d + 1]),
    total: dias,
    corre: !m,
  };
};
/** Os meses de um ano, até o de hoje: 0 é o atual, -1 o anterior. */
export const mesesDoAno = (a = 0) =>
  Array.from({ length: a ? 12 : ANO + 1 }, (_, k) => mesInteiro(k - ANO + 12 * a));
export function janelas(per: Per, mes: number): Janela[] {
  if (per === 'mes') return Array.from({ length: MESES + 1 }, (_, k) => k - MESES).map(mesInteiro);
  const fim = new Date(HOJE.getFullYear(), HOJE.getMonth() + mes, diasDoMes(mes).dia),
    comeco = new Date(HOJE.getFullYear(), HOJE.getMonth() - MESES, 1);
  const seg = fim.getDate() - ((fim.getDay() - INICIO_SEMANA + 7) % 7);
  return Array.from(
    { length: 12 },
    (_, k) => new Date(fim.getFullYear(), fim.getMonth(), seg - 7 * (11 - k)),
  )
    .filter((d) => d >= comeco)
    .map((d) => {
      const ds = Array.from(
          { length: 7 },
          (_, k) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + k),
        ),
        ult = ds[6]!,
        ate = ds.filter((x) => x <= HOJE);
      const curto = (x: Date) => x.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
      return {
        rot: `${d.getDate()}/${d.getMonth() + 1}`,
        nome: `${d.getDate()}${d.getMonth() === ult.getMonth() ? '' : ` de ${curto(d)}`} a ${ult.getDate()} de ${curto(ult)}`,
        mes,
        dias: ate.map((x): [number, number] => [
          (x.getFullYear() - HOJE.getFullYear()) * 12 + x.getMonth() - HOJE.getMonth(),
          x.getDate(),
        ]),
        total: 7,
        corre: ate.length < 7,
      };
    });
}

export const notaDe = (m: Medidor, p: Per) => (typeof m.nota === 'string' ? m.nota : m.nota(p));
const PARA: Record<Per, string> = {
  semana: 'para a semana',
  mes: 'para o mês',
  ano: 'para cada mês, em média',
};
/** O que se pode ver. `ids` vazio é tudo junto. `soma`: o período em andamento ainda cresce, então ganha previsão. */
export interface Medidor {
  id: string;
  nome: string;
  /** Diz do que é o número, sozinho; muda com o período quando a conta é feita sobre ele. */
  nota: string | ((p: Per) => string);
  /** Explica o número por inteiro, antes dele. */ frase: string;
  /** Lê-se com o número: "53% cumprido". */ curto: string;
  texto: (n: number) => string;
  max?: number;
  soma?: boolean;
  soMes?: boolean;
  /** Onde o período termina, quando somar tudo antes erraria. */ fim?: (
    ids: string[],
    j: Janela,
  ) => number | null;
  valor: (ids: string[], j: Janela) => number | null;
}
export interface LinhaVer {
  id: string;
  nome: string;
  area: string;
  icone: ReactNode;
}

const horasT = (n: number) => `${fmt(Math.round(n))} h`;
/** Ex.: 26 tarefas em 16 de 31 dias → 50 no fim do mês. */
const previsao = (m: Medidor, v: number, j: Janela) =>
  Math.min(m.max ?? Infinity, (v / j.dias.length) * j.total);
const tarefasEm = (ids: string[], j: Janela) => {
  const ds = new Set(j.dias.map(([m, d]) => m * 100 + d));
  return FONTE.feitas().filter(
    (f) => ds.has(f.mes * 100 + f.dia) && (!ids.length || ids.includes(f.area)),
  );
};
const parte = (xs: (boolean | null)[]) => {
  const ys = xs.filter((x) => x != null);
  return ys.length ? ys.filter(Boolean).length / ys.length : null;
};
const dasTarefas = (f: (xs: Feita[]) => number | null) => (ids: string[], j: Janela) =>
  f(tarefasEm(ids, j));
export const M_TAREFAS: Medidor[] = [
  {
    id: 'feitas',
    nome: 'Concluídas',
    frase: 'Tarefas que você concluiu',
    curto: 'concluídas',
    nota: 'tarefas concluídas',
    texto: (n) => fmt(Math.round(n)),
    soma: true,
    valor: dasTarefas((xs) => xs.length),
  },
  {
    id: 'espera',
    nome: 'Dias até concluir',
    frase: 'Dias entre criar e concluir uma tarefa, em média',
    curto: 'dias até concluir',
    nota: 'dias, em média, entre criar e concluir a tarefa',
    texto: um,
    valor: dasTarefas((xs) => (xs.length ? media(xs.map((x) => x.espera)) : null)),
  },
  {
    id: 'horas',
    nome: 'Horas',
    frase: 'Horas estimadas das tarefas que você concluiu',
    curto: 'em tarefas concluídas',
    nota: 'estimadas nas tarefas que você concluiu',
    texto: horasT,
    soma: true,
    valor: dasTarefas((xs) => xs.reduce((s, x) => s + x.horas, 0)),
  },
  {
    id: 'prazo',
    nome: 'Prazo cumprido',
    frase: 'Quantas tarefas com prazo você concluiu a tempo',
    curto: 'no prazo',
    nota: 'das tarefas com prazo foram concluídas a tempo',
    texto: pct,
    max: 1,
    valor: dasTarefas((xs) => parte(xs.map((x) => x.prazo))),
  },
  {
    id: 'alvo',
    nome: 'Data alvo cumprida',
    frase: 'Quantas tarefas com data alvo você concluiu até ela',
    curto: 'até a data alvo',
    nota: 'das tarefas com data alvo foram concluídas até ela',
    texto: pct,
    max: 1,
    valor: dasTarefas((xs) => parte(xs.map((x) => x.alvo))),
  },
];
export const L_AREAS = (): LinhaVer[] =>
  AREAS.map((a) => ({ id: a.id, nome: a.nome, area: a.id, icone: <IcArea a={a} tam={16} /> }));

/** A parte da meta cumprida no período. A meta do mês é repartida por igual pelos dias.
Ex.: 20 dias em 31 pedem 4,5 por semana; 4 feitos na semana → 89%. */
function parteDaMeta(i: Item, j: Janela, ver: (i: Item, m: number) => Item | null): number | null {
  const ms = [...new Set(j.dias.map(([m]) => m))],
    xs = new Map(ms.map((m) => [m, ver(i, m)]));
  if (!i.compromisso || ms.some((m) => !xs.get(m))) return null;
  const feito = j.dias.reduce((s, [m, d]) => {
    const x = xs.get(m)!,
      q = noDiaD(x, d);
    return s + (i.livre ? q : q >= metaDia(x) ? 1 : 0);
  }, 0);
  const alvo =
    j.total === 7 ? (i.compromisso * 7) / diasDoMes(ms[0]!).dias : xs.get(ms[0]!)!.compromisso;
  return Math.min(1, feito / alvo);
}
export function medidoresHab(habs: Hab[]): Medidor[] {
  const guarda = new Map<string, Item | null>(),
    ver = (i: Item, m: number) => {
      const k = `${i.id}/${m}`;
      if (!guarda.has(k)) guarda.set(k, noMes(i, m));
      return guarda.get(k)!;
    };
  const de = (ids: string[]) => (ids.length ? habs.filter((h) => ids.includes(h.i.id)) : habs);
  const junta = (xs: (number | null)[]) => {
    const ys = xs.filter((x) => x != null);
    return ys.length ? media(ys) : null;
  };
  return [
    {
      id: 'meta',
      nome: 'Cumprido',
      frase: 'Quanto você cumpriu do que combinou nos hábitos',
      curto: 'cumprido',
      nota: (p) => `do que você combinou nos hábitos ${PARA[p]}`,
      texto: pct,
      max: 1,
      soma: true,
      valor: (ids, j) => junta(de(ids).map((h) => parteDaMeta(h.i, j, ver))),
      /* cada um para nos 100%, e só depois vem a média: 30% e 90% no dia 16 de 31 → 58% e 100% → 79% */ fim: (
        ids,
        j,
      ) =>
        junta(
          de(ids).map((h) => {
            const v = parteDaMeta(h.i, j, ver);
            return v == null ? null : Math.min(1, (v / j.dias.length) * j.total);
          }),
        ),
    },
    {
      id: 'dias',
      nome: 'Dias feitos',
      frase: 'Dias feitos em cada hábito, em média',
      curto: 'dias por hábito',
      nota: 'dias feitos por hábito, em média',
      texto: um,
      soma: true,
      valor: (ids, j) =>
        junta(
          de(ids).map((h) => {
            const xs = j.dias.map(([m, d]) => {
              const x = ver(h.i, m);
              return x && (h.i.livre ? noDiaD(x, d) > 0 : noDiaD(x, d) >= metaDia(x));
            });
            return xs.some((x) => x == null) ? null : xs.filter(Boolean).length;
          }),
        ),
    },
  ];
}
export const linhasHab = (habs: Hab[]): LinhaVer[] =>
  habs.map(({ i, area }) => ({
    id: i.id,
    nome: i.titulo,
    area,
    icone: <IconeDeArea nome={iconeDe(i)} tamanho={16} estilo="contorno" />,
  }));
/** Por área, tudo o que o app sabe dela. */
export function medidoresArea(habs: Hab[], objs: Obj[]): Medidor[] {
  const meta = medidoresHab(habs)[0]!,
    tar = (id: string) => M_TAREFAS.find((m) => m.id === id)!;
  return [
    tar('horas'),
    tar('feitas'),
    tar('espera'),
    {
      ...meta,
      id: 'habitos',
      nome: 'Hábitos',
      fim: (ids, j) =>
        meta.fim!(
          habs.filter((h) => !ids.length || ids.includes(h.area)).map((h) => h.i.id),
          j,
        ),
      valor: (ids, j) => {
        const hs = habs.filter((h) => !ids.length || ids.includes(h.area));
        return hs.length
          ? meta.valor(
              hs.map((h) => h.i.id),
              j,
            )
          : null;
      },
    },
    {
      id: 'objetivos',
      nome: 'Objetivos',
      frase: 'Quanto os objetivos avançaram, em média',
      curto: 'de progresso',
      nota: 'de progresso nos objetivos, em média',
      texto: pct,
      max: 1,
      soma: true,
      soMes: true,
      fim: (ids) => {
        const os = objetivosDe(objs, 0).filter((o) => !ids.length || ids.includes(o.area));
        return os.length ? media(os.map((o) => o.fim!)) : null;
      },
      valor: (ids, j) => {
        const os = objetivosDe(objs, j.mes).filter((o) => !ids.length || ids.includes(o.area));
        return os.length ? media(os.map((o) => o.v)) : null;
      },
    },
  ];
}

/** Uma linha pronta para o gráfico, com a previsão do período em andamento. */
export const serieDe = (
  m: Medidor,
  js: Janela[],
  ids: string[],
  nome: string,
  cor: string,
  id = nome,
): Serie => {
  const vs = js.map((j) => m.valor(ids, j)),
    u = js.at(-1)!,
    v = vs.at(-1);
  return {
    id,
    nome,
    cor,
    vs,
    fim: m.soma && u.corre && v != null ? (m.fim ? m.fim(ids, u) : previsao(m, v, u)) : null,
  };
};
export const PRINCIPAL = 'var(--geg-primaria)';

/** Os anos um sobre o outro, de janeiro a dezembro: dá para ver em que mês um passou o outro. */
function Sobrepostos({
  m,
  am,
  ids,
  nome,
  visto,
}: {
  m: Medidor;
  am: Medidor;
  ids: string[];
  nome: string;
  visto: number;
}) {
  const as = Array.from({ length: ANTES + 1 }, (_, k) => k - ANTES),
    cor = (a: number) =>
      a === visto
        ? PRINCIPAL
        : `color-mix(in srgb, var(--geg-texto) ${64 + a * 15}%, var(--geg-superficie))`;
  const series = as
    .map((a): Serie => {
      const vs = mesesDe(m, am, ids, a),
        v = vs[11];
      return {
        id: String(a),
        nome: String(ANO_ATUAL + a),
        cor: cor(a),
        vs,
        fim:
          a || !noUltimoMes() || v == null
            ? null
            : m.fim
              ? m.fim(ids, mesesDoAno()[11]!)
              : m.soma
                ? Math.min(m.max ?? Infinity, fimDoMes(v))
                : null,
      };
    })
    .filter((s) => s.vs.some((v) => v != null))
    .sort((a, b) => Number(a.id === String(visto)) - Number(b.id === String(visto)));
  return (
    <div className="ex-anos">
      <h3>
        Mês a mês<small>{nome}</small>
      </h3>
      <Linhas
        series={series}
        xs={NOMES_MES.map((n, k) => ({ rot: n, nome: nomeMes(k - ANO) }))}
        foco={visto ? 11 : ANO}
        texto={m.texto}
        max={m.max}
        altura={210}
        rotulo={`${m.nome}, mês a mês, em cada ano`}
      />
      <p className="ex-leg">
        {[...series]
          .sort((a, b) => Number(b.id) - Number(a.id))
          .map((s) => (
            <span key={s.id}>
              <i style={{ background: s.cor }} />
              {s.nome}
            </span>
          ))}
      </p>
    </div>
  );
}
export interface Ver {
  met?: string;
  sel?: string[];
}
/** O ano: soma o que se conta e tira a média do que é por mês. Ex.: 18 tarefas em janeiro e 22 em fevereiro → 40; 60% e 80% da meta → 70%. */
export function doAno(m: Medidor, ids: string[], js: Janela[]): number | null {
  if (m.soma && !m.max) return js.reduce((s, j) => s + (m.valor(ids, j) ?? 0), 0);
  if (!m.soma) return m.valor(ids, { ...js.at(-1)!, dias: js.flatMap((j) => j.dias) });
  const vs = js.map((j) => m.valor(ids, j)).filter((v) => v != null);
  return vs.length ? media(vs) : null;
}
export function Explorar({
  ano,
  anual: soAnos,
  anoVisto = 0,
  medidores: todosM,
  linhas,
  todos,
  mes,
  per,
  ver,
  mudar,
  ir,
  lado,
}: {
  /** Os meses do ano; o número passa a ser o do ano todo. */ ano?: Janela[];
  /** Um ponto por ano, em vez de meses ou semanas. */ anual?: boolean;
  anoVisto?: number;
  medidores: Medidor[];
  linhas: LinhaVer[];
  /** Nome da linha de todos juntos. */ todos: string;
  mes: number;
  per: Per;
  ver: Ver;
  mudar: (v: Ver & { per?: Per }) => void;
  ir: (m: number) => void;
  /** Uma linha só, já escolhida: no lugar da lista vem isto. */ lado?: ReactNode;
}) {
  const tom = useTom(),
    jeito = useContext(JeitoDoNumero),
    emAnos = !!soAnos;
  const medidores = useMemo(
    () =>
      emAnos
        ? todosM.map((x) =>
            anual(
              x,
              linhas.map((l) => l.id),
            ),
          )
        : todosM,
    [emAnos, todosM, linhas],
  );
  const k = Math.max(
      0,
      medidores.findIndex((x) => x.id === ver.met),
    ),
    m = medidores[k]!,
    p: Per = emAnos ? 'ano' : ano || m.soMes ? 'mes' : per,
    sel = ver.sel ?? [];
  const pers = (
    [
      ['mes', 'Meses'],
      ['semana', 'Semanas'],
    ] as const
  ).filter(([x]) => x === 'mes' || !m.soMes);
  const js = useMemo(() => ano ?? (p === 'ano' ? janelasDeAno() : janelas(p, mes)), [ano, p, mes]),
    foco =
      p === 'ano' ? js.length - 1 + anoVisto : !ano && p === 'mes' ? mes + MESES : js.length - 1;
  const num = (ids: string[], vs?: (number | null)[]) =>
    ano ? doAno(m, ids, js) : vs ? vs[foco]! : m.valor(ids, js[foco]!);
  const cor = (area: string) => (tom({ area }) as Record<string, string>)['--cor']!;
  const cada = useMemo(
    () =>
      linhas
        .map((l) => {
          const vs = js.map((j) => m.valor([l.id], j));
          return { l, vs, v: num([l.id], vs) };
        })
        .filter((x) => lado !== undefined || x.vs.some((v) => v != null))
        .sort((a, b) => (b.v ?? -1) - (a.v ?? -1)),
    [linhas, js, m, foco],
  );
  const marcados = lado !== undefined ? cada : cada.filter((x) => sel.includes(x.l.id));
  const series = marcados.length
    ? marcados.map(({ l }) => serieDe(m, js, [l.id], l.nome, cor(l.area), l.id))
    : [serieDe(m, js, [], todos, PRINCIPAL)];
  const texto = (v: number | null) => (v == null ? '–' : m.texto(v));
  const trocar = (id: string) =>
    mudar({ sel: sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id] });
  const valorDe = (x: Medidor) => {
    const js2 = x.soMes && p !== 'mes' && !ano && p !== 'ano' ? janelas('mes', mes) : js,
      v = ano
        ? doAno(
            x,
            marcados.map((y) => y.l.id),
            js,
          )
        : x.valor(
            marcados.map((y) => y.l.id),
            js2 === js ? js[foco]! : js2[mes + MESES]!,
          );
    return v == null ? '–' : x.texto(v);
  };
  const medidas = (
    <div className="ex-mets" role="group" aria-label="O que ver">
      {medidores.map((x) => (
        <button
          key={x.id}
          type="button"
          aria-label={x.nome}
          aria-description={valorDe(x)}
          aria-pressed={x === m}
          onClick={(e) => {
            e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            mudar({ met: x.id });
          }}
        >
          <b>{valorDe(x)}</b>
          <span>{x.nome}</span>
        </button>
      ))}
    </div>
  );
  const periodos = (
    <>
      {!ano && !soAnos && pers.length > 1 && (
        <div className="ex-per" role="group" aria-label="Período">
          {pers.map(([x, n]) => (
            <button key={x} type="button" aria-pressed={x === p} onClick={() => mudar({ per: x })}>
              {n}
            </button>
          ))}
        </div>
      )}
    </>
  );
  return (
    <section
      className="ex"
      aria-label="Explorar"
      style={marcados.length === 1 ? tom(marcados[0]!.l) : undefined}
    >
      <div className="ex-corpo" data-so={lado === null ? '' : undefined}>
        <div className="ex-graf">
          {medidas}
          {jeito === 'site' && (
            <p className="rv-num">
              <span>
                {notaDe(m, ano ? 'ano' : p)}
                {ano ? ' · no ano' : js[foco]!.corre ? ' · até hoje' : ''}
              </span>
            </p>
          )}
          {jeito === 'antes' && <p className="rv-frase">{m.frase}</p>}
          <Linhas
            series={series}
            xs={js.map((j) => ({
              rot: j.rot,
              nome: j.nome,
              ir: !ano && p === 'mes' ? () => ir(j.mes) : undefined,
            }))}
            foco={foco}
            texto={m.texto}
            max={m.max}
            altura={210}
            rotulo={`${m.nome}, ${p === 'ano' ? 'por ano' : p === 'mes' ? 'por mês' : 'por semana'}`}
          />
          <p className="ex-leg">
            {marcados.length > 1
              ? marcados.map(({ l }) => (
                  <span key={l.id}>
                    <i style={{ background: cor(l.area) }} />
                    {l.nome}
                  </span>
                ))
              : null}
            {series.some((s) => s.fim != null) && (
              <span>
                <i data-prev="" />
                se continuar assim
              </span>
            )}
            {periodos}
          </p>
        </div>
        {lado !== undefined ? (
          lado
        ) : (
          <ul className="ex-lin" aria-label="Filtrar">
            <li>
              <button
                type="button"
                aria-pressed={!marcados.length}
                onClick={() => mudar({ sel: [] })}
              >
                <i />
                <span className="nome">{todos}</span>
                <b>{texto(num([]))}</b>
              </button>
            </li>
            {cada.map(({ l, vs, v }) => (
              <li key={l.id} style={tom(l)}>
                <button
                  type="button"
                  aria-pressed={sel.includes(l.id)}
                  onClick={() => trocar(l.id)}
                >
                  <i />
                  {l.icone}
                  <span className="nome" title={l.nome}>
                    {l.nome}
                  </span>
                  <Fio vs={vs} max={m.max} />
                  <b>{texto(v)}</b>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {emAnos && ANTES > 0 && (
        <Sobrepostos
          m={todosM[k]!}
          am={m}
          ids={marcados.map((x) => x.l.id)}
          nome={marcados.length ? marcados.map((x) => x.l.nome).join(', ') : todos}
          visto={soAnos ? anoVisto : 0}
        />
      )}
    </section>
  );
}
