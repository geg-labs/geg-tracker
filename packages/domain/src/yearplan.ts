/**
 * O plano do ano (DOMAIN.md §5.13): quanto de um objetivo já tem mês e como repartir o que falta. Os meses vão de 0
 * (janeiro) a 11; `current` é o mês de hoje, −1 antes de o ano começar e 12 depois que ele termina.
 */
export interface YearMonth {
  /** O que se pretende no mês; `null` é nada planejado. */
  planned: number | null;
  done: number;
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Mês fechado conta o feito; os seguintes, o planejado; o de hoje, o maior dos dois. */
export function plannedYear(months: YearMonth[], current: number): number {
  return round(
    months.reduce(
      (sum, { planned, done }, m) =>
        sum + (m < current ? done : m === current ? Math.max(planned ?? 0, done) : (planned ?? 0)),
      0,
    ),
  );
}

/** Partes iguais, inteiras quando o total é inteiro; o que sobra vai para as primeiras. Ex.: 12 em 8 → 2, 2, 2, 2, 1, 1, 1, 1. */
export function splitAmount(total: number, parts: number): number[] {
  if (parts <= 0) return [];
  const unit = Number.isInteger(total) ? 1 : 100;
  const whole = Math.round(total * unit);
  const each = Math.floor(whole / parts);
  const rest = whole - each * parts;
  return Array.from({ length: parts }, (_, k) => (each + (k < rest ? 1 : 0)) / unit);
}

/** Soma as partes ao planejado dos meses escolhidos. */
function add(planned: (number | null)[], amount: number, to: number[]): (number | null)[] {
  const next = [...planned];
  splitAmount(amount, to.length).forEach((n, k) => {
    if (n > 0) next[to[k]!] = round((next[to[k]!] ?? 0) + n);
  });
  return next;
}
const from = (first: number) =>
  Array.from({ length: 12 }, (_, m) => m).filter((m) => m >= Math.max(0, first));

/** O que ainda não tem mês vai para os meses vazios depois do de hoje; sem nenhum vazio, para todos eles. */
export function spreadMissing(planned: (number | null)[], missing: number, current: number) {
  const ahead = from(current + 1);
  const months = ahead.length ? ahead : from(current);
  const empty = months.filter((m) => !planned[m]);
  return add(planned, missing, empty.length ? empty : months);
}

/** O que faltou num mês fechado se soma aos meses já planejados, do de hoje a dezembro. */
export function spreadLeftover(planned: (number | null)[], leftover: number, current: number) {
  const ahead = from(current);
  const used = ahead.filter((m) => planned[m]);
  return add(planned, leftover, used.length ? used : ahead);
}
