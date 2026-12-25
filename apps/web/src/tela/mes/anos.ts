/* Comparar anos. Cada ano sai dos meses dele, com a mesma conta do atual. */
import { doAno, mesesDoAno, type Janela, type Medidor } from './explorar';
import { ANO, ANO_ATUAL, ANTES, diasDoMes, FONTE } from './historico';
import { parteDoAno } from './anual';
import { media } from './contas';

/** Um ponto por ano: 0 é o atual, -1 o anterior. */
export const janelasDeAno = (): Janela[] =>
  Array.from({ length: ANTES + 1 }, (_, k) => k - ANTES).map((a) => ({
    rot: String(ANO_ATUAL + a),
    nome: String(ANO_ATUAL + a),
    mes: 0,
    ano: a,
    dias: [],
    total: 365,
    corre: !a,
  }));

/** A mesma medida, com um valor por ano. */
export function anual(m: Medidor, ids: string[]): Medidor {
  const corrido = m.soma && !m.max,
    guarda = new Map<string, number | null>(),
    amostra = FONTE.parteDoAnoAnterior;
  const um = (xs: string[], a: number) => {
    const k = `${a}/${xs.join()}`;
    if (!guarda.has(k)) guarda.set(k, doAno(m, xs, mesesDoAno(a)));
    return guarda.get(k)!;
  };
  const deAmostra = (id: string, a: number) => {
    const v = um([id], 0),
      p = v == null ? null : amostra!(m.id, id, a, !!m.max);
    return v == null || p == null
      ? null
      : Math.min(m.max ?? Infinity, (corrido ? v / parteDoAno() : v) * p);
  };
  const valor = (xs: string[], a: number) => {
    if (!a || !amostra) return um(xs, a);
    const vs = (xs.length ? xs : ids).map((x) => deAmostra(x, a)).filter((v) => v != null);
    return !vs.length
      ? null
      : corrido && m.id !== 'dias'
        ? vs.reduce((s, v) => s + v, 0)
        : media(vs);
  };
  return {
    ...m,
    soma: corrido,
    fim: (xs) => {
      const v = valor(xs, 0);
      return v == null ? null : v / parteDoAno();
    },
    valor: (xs, j) => valor(xs, j.ano ?? 0),
  };
}
/** Os 12 meses de um ano; os que ainda não chegaram ficam vazios. */
export function mesesDe(m: Medidor, am: Medidor, ids: string[], a: number): (number | null)[] {
  if (a && FONTE.parteDoAnoAnterior) {
    const v = am.valor(ids, { ...janelasDeAno()[0]!, ano: a });
    return v == null
      ? Array<null>(12).fill(null)
      : Array.from({ length: 12 }, (_, k) => {
          const p = 0.85 + (((k * 7 + a * 5) % 6) + 6) * 0.025;
          return m.soma && !m.max ? (v * p) / 12 : Math.min(m.max ?? Infinity, v * p);
        });
  }
  const vs: (number | null)[] = mesesDoAno(a).map((j) => m.valor(ids, j));
  return [...vs, ...Array<null>(12 - vs.length).fill(null)];
}
/** Ex.: 26 tarefas até o dia 16 de 31 → 50 no fim do mês. */
export const fimDoMes = (v: number) => (v / diasDoMes(0).dia) * diasDoMes(0).dias;
/** O mês em andamento é o último do gráfico só em dezembro; antes disso, a linha para em hoje, sem previsão. */
export const noUltimoMes = () => ANO === 11;
