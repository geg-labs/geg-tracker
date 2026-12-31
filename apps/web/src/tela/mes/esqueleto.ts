/* O plano do ano (DOMAIN §5.13): o que se pretende em cada mês. É intenção, não registro: o feito vem dos registros e dos passos. */
import { plannedYear } from '@geg/domain';
import { ANO, diasDoMes } from './historico';
import { donoDe, porMes, type ObjAno } from './anual';
import { fmt, unidade } from './contas';
import { HOJE } from '../visoes';
import { id, type Item, type Obj } from './dados';

/** O que se pretende num mês: uma parte do número do objetivo (`n`) ou uma frase (`txt`). */
export interface Int {
  id: string;
  /** O objetivo do ano; `null`: só daquele mês. */ o: string | null;
  /** Só sem objetivo. */ area?: string;
  /** 0 é janeiro; `null` é passo ainda sem mês. */ m: number | null;
  n?: number;
  txt: string;
  /** Só na frase: marcada, ou cumprida pelo objetivo do mês (`viaMes`). */ feito: boolean;
  viaMes?: boolean;
  /** Como estava no plano inicial. */ ini?: { m: number; n?: number; txt: string } | null;
  /** Saiu do plano, mas continua no inicial. */ fora?: boolean;
  /** O que faltou no mês fechado já foi decidido. */ visto?: boolean;
  /** O objetivo do mês que nasceu dele. */ obj?: string;
}
export interface Esqueleto {
  /** O plano inicial: o dia em que foi guardado e as metas daquele dia. */
  guardado: { dia: string; metas: Record<string, number> } | null;
  ints: Int[];
}
/** Este ano e o próximo. */
export type Esqueletos = [Esqueleto, Esqueleto];
export const semPlano = (): Esqueleto => ({ guardado: null, ints: [] });
export const hojeIso = () =>
  `${HOJE.getFullYear()}-${String(HOJE.getMonth() + 1).padStart(2, '0')}-${String(HOJE.getDate()).padStart(2, '0')}`;

/** O que a tela mostra de um ano: o plano de agora ou o inicial. */
export interface PlanoVisto {
  objs: ObjAno[];
  ints: Int[];
  guardado: boolean;
  /** Mês de hoje; −1 antes de o ano começar, e também no plano inicial. */ hoje: number;
  /** Quanto do mês de hoje já passou. */ parte: number;
  /** O feito de cada mês, por objetivo de quantidade. */ feitos: Map<string, number[]>;
}
const ZEROS = Array<number>(12).fill(0);
export function planoVisto(k: 0 | 1, objs: ObjAno[], esq: Esqueleto, mensais: Obj[]): PlanoVisto {
  const { dia, dias } = diasDoMes(0);
  return {
    objs,
    ints: esq.ints,
    guardado: !!esq.guardado,
    hoje: k ? -1 : ANO,
    parte: dia / dias,
    feitos: new Map(objs.map((o) => [o.id, k ? ZEROS : porMes(o, mensais)])),
  };
}
/** Como estava quando foi guardado. */
export const inicial = (p: PlanoVisto, esq: Esqueleto): PlanoVisto => ({
  ...p,
  hoje: -1,
  objs: p.objs.map((o) => ({ ...o, meta: esq.guardado?.metas[o.id] ?? o.meta })),
  ints: p.ints.flatMap((i) =>
    i.ini ? [{ ...i, m: i.ini.m, n: i.ini.n, txt: i.ini.txt, fora: false, feito: false }] : [],
  ),
});

export const temNumero = (o: ObjAno | null | undefined): o is ObjAno => o?.como === 'numero';
/** Os vivos de um objetivo; sem ele, os que são só de um mês. */
export const intsDe = (p: PlanoVisto, o: ObjAno | null) =>
  p.ints.filter((i) => i.o === (o?.id ?? null) && !i.fora);
export const planejado = (p: PlanoVisto, o: ObjAno): (number | null)[] => {
  const r = Array<number | null>(12).fill(null);
  for (const i of intsDe(p, o))
    if (i.m != null && i.n != null) r[i.m] = Math.round(((r[i.m] ?? 0) + i.n) * 100) / 100;
  return r;
};
export const feitoEm = (p: PlanoVisto, i: Int) =>
  i.o && i.m != null ? (p.feitos.get(i.o)?.[i.m] ?? 0) : 0;
export const cumprido = (p: PlanoVisto, i: Int) => (i.n != null ? feitoEm(p, i) >= i.n : i.feito);
/** Quanto do objetivo ainda não tem mês. Ex.: 103 km até abril e 285 de maio em diante → faltam 12 de 400. */
export const semMes = (p: PlanoVisto, o: ObjAno) =>
  Math.round(
    (o.meta -
      plannedYear(
        planejado(p, o).map((planned, m) => ({ planned, done: p.feitos.get(o.id)?.[m] ?? 0 })),
        p.hoje,
      )) *
      100,
  ) / 100;

/** Põe o planejado de cada mês de volta nas linhas: muda as que existem e cria as que faltam. */
export function comPlanejado(ints: Int[], o: string, novo: (number | null)[]): Int[] {
  const falta = new Map(novo.flatMap((n, m) => (n == null ? [] : [[m, n] as const])));
  const r = ints.map((i) => {
    if (i.o !== o || i.fora || i.m == null || i.n == null || !falta.has(i.m)) return i;
    const n = falta.get(i.m)!;
    falta.delete(i.m);
    return n === i.n ? i : { ...i, n };
  });
  return [
    ...r,
    ...[...falta]
      .filter(([, n]) => n > 0)
      .map(([m, n]): Int => ({ id: id(), o, m, n, txt: '', feito: false, ini: null })),
  ];
}
/** O que estava no plano inicial só sai do atual; o que entrou depois some. */
export const tirarInt = (ints: Int[], i: Int): Int[] =>
  i.ini
    ? ints.map((x) => (x.id === i.id ? { ...x, fora: true } : x))
    : ints.filter((x) => x.id !== i.id);
export const guardarInicial = (esq: Esqueleto, objs: ObjAno[]): Esqueleto => ({
  guardado: {
    dia: hojeIso(),
    metas: Object.fromEntries(objs.filter(temNumero).map((o) => [o.id, o.meta])),
  },
  ints: esq.ints.map((i) =>
    i.m == null || i.fora
      ? i
      : { ...i, ini: { m: i.m, txt: i.txt, ...(i.n != null ? { n: i.n } : {}) } },
  ),
});

const comUn = (n: number, un: string) => `${fmt(n)} ${unidade(n, un)}`.trim();
/** Troca o número da meta dentro do nome. Ex.: "Guardar 12.000 reais" com 11.700 → "Guardar 11.700 reais". */
export function comNumero(titulo: string, de: number, para: number, un = ''): string | null {
  for (const s of [fmt(de), String(de)]) {
    const x = new RegExp(`(^|\\s)${s.replace(/\./g, '\\.')}(?=\\s|$)`).exec(titulo);
    if (!x) continue;
    const antes = titulo.slice(0, x.index) + x[1],
      depois = titulo.slice(x.index + x[0].length);
    return depois.toLowerCase().startsWith(` ${un.toLowerCase()}`) && un
      ? `${antes}${comUn(para, un)}${depois.slice(un.length + 1)}`
      : `${antes}${fmt(para)}${depois}`;
  }
  return null;
}
/** A parte de um mês com o nome do objetivo. Ex.: "Correr 400 km" e 30 → "Correr 30 km"; sem o número no nome, "Leitura: 3 livros". */
export const parteDe = (o: ObjAno, n: number) =>
  comNumero(o.titulo, o.meta, n, o.un) ?? `${o.titulo}: ${comUn(n, o.un)}`;
export const dizer = (objs: ObjAno[], i: Int) => {
  const o = objs.find((x) => x.id === i.o);
  return i.n != null && o ? parteDe(o, i.n) : i.txt;
};

/** O mês que fechou com algo faltando, e que ainda não foi decidido. */
export const sobras = (p: PlanoVisto) =>
  p.hoje < 1
    ? []
    : p.ints.filter(
        (i) => i.m === p.hoje - 1 && !i.fora && !i.visto && !(i.n === 0) && !cumprido(p, i),
      );
/** O que o plano do ano tem para um mês e ainda não foi aceito nem descartado. */
export const aDecidir = (esq: Esqueleto, m: number) =>
  esq.ints.filter((i) => i.m === m && !i.fora && !i.obj && !i.feito && i.n !== 0);

/** O objetivo do mês que já anda para o mesmo objetivo do ano, na mesma unidade. */
export function mesmoNoMes(lista: Obj[], objs: ObjAno[], i: Int): [Obj, Item] | null {
  const dono = objs.find((o) => o.id === i.o);
  if (!temNumero(dono) || i.n == null) return null;
  for (const o of lista)
    if (donoDe(objs, o.anual) === dono || (o.anual && o.anual === dono.de)) {
      const x = o.itens.find((y) => y.tipo === 'quantidade' && y.unidade === dono.un);
      if (x) return [o, x];
    }
  return null;
}
/** Aceitar: vira um objetivo do mês, ou acerta a meta do que já está lá. Devolve a lista nova e o objetivo. */
export function aceitar(
  lista: Obj[],
  objs: ObjAno[],
  i: Int,
  /** O mês já começou: a meta antiga fica guardada. */ comecou: boolean,
): [Obj[], string] {
  const dono = objs.find((o) => o.id === i.o),
    ja = mesmoNoMes(lista, objs, i);
  if (ja) {
    const [o, x] = ja,
      n = i.n!;
    const nome = (t: string) => comNumero(t, x.compromisso, n, x.unidade) ?? t;
    const item: Item = {
      ...x,
      titulo: nome(x.titulo),
      compromisso: n,
      ...(comecou && n !== x.compromisso ? { antes: x.antes ?? x.compromisso } : {}),
    };
    return [
      lista.map((y) =>
        y === o
          ? { ...o, titulo: nome(o.titulo), itens: o.itens.map((z) => (z === x ? item : z)) }
          : y,
      ),
      o.id,
    ];
  }
  const titulo = dizer(objs, i);
  const novo: Obj = {
    id: id(),
    titulo,
    area: dono?.area ?? i.area ?? '',
    prio: null,
    ...(dono ? { anual: dono.id } : {}),
    itens: [
      i.n != null && dono
        ? {
            id: id(),
            titulo,
            tipo: 'quantidade',
            compromisso: i.n,
            unidade: dono.un,
            feito: 0,
            log: [],
          }
        : {
            id: id(),
            titulo,
            tipo: 'tarefa',
            compromisso: 1,
            feito: 0,
            log: [],
            status: 'todo',
          },
    ],
  };
  return [[...lista, novo], novo.id];
}

/** O mesmo em cada mês escolhido, um item por mês. O número soma ao que o mês já tem: um mês guarda uma parte só. */
export function porNosMeses(
  xs: Int[],
  o: ObjAno | null,
  meses: number[],
  val: { txt: string; n?: number },
): Int[] {
  return [...meses]
    .sort((a, b) => a - b)
    .reduce((ys, m) => {
      const ja =
        val.n != null && ys.find((x) => x.o === o?.id && x.m === m && x.n != null && !x.fora);
      return ja
        ? ys.map((x) => (x === ja ? { ...x, n: x.n! + val.n! } : x))
        : [...ys, { id: id(), o: o?.id ?? null, m, feito: false, ini: null, ...val }];
    }, xs);
}
