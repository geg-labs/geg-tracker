/**
 * Recorrência de tarefas (DOMAIN.md §3 "Recorrência"; exemplos E18–E23).
 * As vezes ("ocorrências") são virtuais: calculadas da regra. Só os registros (feita/pulada) são gravados.
 */
import { addDays, dayToEpochDays, diffDays, epochDaysToDay, weekday } from './time';
import type { Day } from './types';
import { weekOf } from './week';

export type RecurrenceMode = 'calendar' | 'after_done';
export type RecurrenceFreq = 'day' | 'week' | 'month' | 'year';
/** A data da vez é prazo (fica atrasada) ou dia planejado. */
export type RecurrenceDateRole = 'deadline' | 'planned';

export interface Recurrence {
  mode: RecurrenceMode;
  freq: RecurrenceFreq;
  /** A cada N (≥ 1). */
  interval: number;
  /** Semanal: dias da semana (0 = domingo). Padrão: o dia da semana de `start`. */
  weekdays?: number[];
  /** Mensal: dia do mês (1–31; maior que o mês = último dia). Padrão: o dia de `start`. */
  monthDay?: number;
  dateRole: RecurrenceDateRole;
  /** Primeira vez possível (e âncora do intervalo). Mudar a regra recomeça daqui (hoje). */
  start: Day;
  /** Última vez possível (inclusive). */
  until?: Day | null;
}

export interface OccurrenceRecord {
  day: Day;
  status: 'done' | 'skipped';
  completedDay: Day | null;
}

export interface PendingOccurrence {
  day: Day;
  /** Só com a data como prazo: a vez já passou. */
  overdue: boolean;
}

const partes = (d: Day) => d.split('-').map(Number) as [number, number, number];
const diasNoMes = (a: number, m: number) => new Date(Date.UTC(a, m, 0)).getUTCDate();
const dia = (a: number, m: number, d: number): Day =>
  `${a}-${String(m).padStart(2, '0')}-${String(Math.min(d, diasNoMes(a, m))).padStart(2, '0')}`;

/** Soma meses mantendo o dia, limitado ao fim do mês (31 de jan + 1 mês = 28/29 de fev). */
function addMonths(d: Day, n: number, diaDoMes?: number): Day {
  const [a, m, dd] = partes(d);
  const t = a * 12 + (m - 1) + n;
  return dia(Math.floor(t / 12), (t % 12) + 1, diaDoMes ?? dd);
}

/** `d` + `interval` unidades de `freq`. */
export function addInterval(d: Day, freq: RecurrenceFreq, interval: number): Day {
  if (freq === 'day') return addDays(d, interval);
  if (freq === 'week') return addDays(d, 7 * interval);
  return addMonths(d, freq === 'month' ? interval : 12 * interval);
}

/** A vez cai em `d` (regra de calendário, sem olhar `start`/`until`)? */
function caiEm(r: Recurrence, d: Day, weekStart: number): boolean {
  const [a, m] = partes(d);
  const [a0, m0, d0] = partes(r.start);
  switch (r.freq) {
    case 'day':
      return diffDays(r.start, d) % r.interval === 0;
    case 'week': {
      const dias = r.weekdays?.length ? r.weekdays : [weekday(r.start)];
      if (!dias.includes(weekday(d))) return false;
      const semanas = diffDays(weekOf(r.start, weekStart), weekOf(d, weekStart)) / 7;
      return semanas % r.interval === 0;
    }
    case 'month': {
      const meses = (a - a0) * 12 + (m - m0);
      return meses % r.interval === 0 && d === dia(a, m, r.monthDay ?? d0);
    }
    case 'year':
      return m === m0 && (a - a0) % r.interval === 0 && d === dia(a, m, d0);
  }
}

/** Vezes de uma regra de calendário entre `from` e `to` (inclusive), dentro de `start`…`until`. */
export function occurrencesBetween(r: Recurrence, from: Day, to: Day, weekStart = 0): Day[] {
  const ini = from > r.start ? from : r.start;
  const fim = r.until && r.until < to ? r.until : to;
  const out: Day[] = [];
  for (let n = dayToEpochDays(ini), last = dayToEpochDays(fim); n <= last; n++) {
    const d = epochDaysToDay(n);
    if (caiEm(r, d, weekStart)) out.push(d);
  }
  return out;
}

/** Primeira vez de calendário em `from` ou depois (até 10 anos à frente), ou null se a regra acabou. */
export function nextOccurrence(r: Recurrence, from: Day, weekStart = 0): Day | null {
  let ini = from > r.start ? from : r.start;
  for (let ano = 0; ano < 10; ano++) {
    const fim = addDays(ini, 366);
    const [d] = occurrencesBetween(r, ini, fim, weekStart);
    if (d) return d;
    if (r.until && fim >= r.until) return null;
    ini = addDays(fim, 1);
  }
  return null;
}

/** "Depois de feita": a única vez pendente vem da última registrada (feita: dia em que foi feita). */
function proximaDepoisDeFeita(r: Recurrence, records: OccurrenceRecord[]): Day | null {
  const ultima = [...records].sort((x, y) => (x.day < y.day ? -1 : 1)).at(-1);
  const d = !ultima
    ? r.start
    : addInterval(
        ultima.status === 'done' ? (ultima.completedDay ?? ultima.day) : ultima.day,
        r.freq,
        r.interval,
      );
  return r.until && d > r.until ? null : d;
}

export const isOverdue = (r: Recurrence, d: Day, today: Day) =>
  r.dateRole === 'deadline' && d < today;

/**
 * Vezes pendentes, em ordem: as que já passaram sem registro (ficam até o usuário concluir ou pular) e a
 * vez atual (a primeira em hoje ou depois). "Depois de feita" tem no máximo uma.
 */
export function pendingOccurrences(
  r: Recurrence,
  records: OccurrenceRecord[],
  today: Day,
  weekStart = 0,
): PendingOccurrence[] {
  const marca = (d: Day): PendingOccurrence => ({ day: d, overdue: isOverdue(r, d, today) });
  if (r.mode === 'after_done') {
    const d = proximaDepoisDeFeita(r, records);
    return d ? [marca(d)] : [];
  }
  const feitas = new Set(records.map((x) => x.day));
  const passadas = occurrencesBetween(r, r.start, addDays(today, -1), weekStart).filter(
    (d) => !feitas.has(d),
  );
  let atual = nextOccurrence(r, today, weekStart);
  while (atual && feitas.has(atual)) atual = nextOccurrence(r, addDays(atual, 1), weekStart);
  return [...passadas, ...(atual ? [atual] : [])].map(marca);
}
