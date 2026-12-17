/**
 * Recorrência de tarefas (DOMAIN.md §3 "Recorrência"; exemplos E18–E25).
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
  /** No máximo N vezes desde `start` (≥ 1). Com `until`, vale o que acabar primeiro. */
  count?: number | null;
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

/** Vezes de uma regra de calendário entre `from` e `to` (inclusive), dentro de `start`…`until` e de `count`. */
export function occurrencesBetween(r: Recurrence, from: Day, to: Day, weekStart = 0): Day[] {
  const ate = fimDaRegra(r, weekStart);
  const ini = from > r.start ? from : r.start;
  const fim = ate && ate < to ? ate : to;
  const out: Day[] = [];
  for (let n = dayToEpochDays(ini), last = dayToEpochDays(fim); n <= last; n++) {
    const d = epochDaysToDay(n);
    if (caiEm(r, d, weekStart)) out.push(d);
  }
  return out;
}

/** Último dia possível: `until`, ou a N-ésima vez de calendário se `count` acabar antes. */
function fimDaRegra(r: Recurrence, weekStart: number): Day | null {
  const until = r.until ?? null;
  if (!r.count || r.mode !== 'calendar') return until;
  let falta = r.count;
  let ini = r.start;
  // Bem mais que o suficiente para qualquer regra real; evita laço sem fim.
  for (let bloco = 0; bloco < 100; bloco++) {
    const fim = addDays(ini, 366);
    if (until && ini > until) return until;
    const vezes = occurrencesBetween({ ...r, count: null }, ini, fim, weekStart);
    if (vezes.length >= falta) {
      const n = vezes[falta - 1]!;
      return until && until < n ? until : n;
    }
    falta -= vezes.length;
    ini = addDays(fim, 1);
  }
  return until;
}

/** Primeira vez de calendário em `from` ou depois (até 10 anos à frente), ou null se a regra acabou. */
export function nextOccurrence(r: Recurrence, from: Day, weekStart = 0): Day | null {
  const ate = fimDaRegra(r, weekStart);
  let ini = from > r.start ? from : r.start;
  for (let ano = 0; ano < 10; ano++) {
    if (ate && ini > ate) return null;
    const fim = addDays(ini, 366);
    const [d] = occurrencesBetween(r, ini, fim, weekStart);
    if (d) return d;
    if (ate && fim >= ate) return null;
    ini = addDays(fim, 1);
  }
  return null;
}

/** "Depois de feita": a única vez pendente vem da última registrada (feita: dia em que foi feita). */
function proximaDepoisDeFeita(r: Recurrence, records: OccurrenceRecord[]): Day | null {
  const desde = records.filter((x) => x.day >= r.start);
  if (r.count && desde.length >= r.count) return null;
  const ultima = [...desde].sort((x, y) => (x.day < y.day ? -1 : 1)).at(-1);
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

const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

/** Semana ISO 8601 (a semana do ano que tem a quinta-feira). */
export function isoWeek(d: Day): number {
  const quinta = addDays(d, 3 - ((weekday(d) + 6) % 7));
  const [ano] = partes(quinta);
  return Math.floor(diffDays(`${ano}-01-01`, quinta) / 7) + 1;
}

/** Variáveis do título de uma vez; o valor vem da data da vez. */
export const TITLE_VARIABLES = ['Mês', 'Data', 'Ano', 'Semana'] as const;

/**
 * Título de uma vez: o título da série é um modelo, e `{Mês}`, `{Data}`, `{Ano}` e `{Semana}` viram o valor da
 * data da vez ("Pagar aluguel {Mês}" → "Pagar aluguel janeiro"). Variável desconhecida fica como está.
 */
export function occurrenceTitle(template: string, d: Day): string {
  const [a, m, dd] = partes(d);
  const valores: Record<string, string> = {
    Mês: MESES[m - 1]!,
    Data: `${String(dd).padStart(2, '0')}/${String(m).padStart(2, '0')}`,
    Ano: String(a),
    Semana: `semana ${isoWeek(d)}`,
  };
  return template.replace(/\{([^{}]+)\}/g, (x, nome: string) => valores[nome] ?? x);
}
