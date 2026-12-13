import type { Day } from './types';

const MS_PER_DAY = 86_400_000;

/** Dias desde 1970-01-01 (aritmética de calendário pura, sem fuso). */
export function dayToEpochDays(day: Day): number {
  const [y, m, d] = day.split('-').map(Number);
  return Date.UTC(y!, m! - 1, d!) / MS_PER_DAY;
}

export function epochDaysToDay(n: number): Day {
  return new Date(n * MS_PER_DAY).toISOString().slice(0, 10);
}

export function addDays(day: Day, n: number): Day {
  return epochDaysToDay(dayToEpochDays(day) + n);
}

/** `to − from`, em dias. */
export function diffDays(from: Day, to: Day): number {
  return dayToEpochDays(to) - dayToEpochDays(from);
}

/** 0 = domingo … 6 = sábado. */
export function weekday(day: Day): number {
  return new Date(dayToEpochDays(day) * MS_PER_DAY).getUTCDay();
}

export function minDay(a: Day, b: Day): Day {
  return a <= b ? a : b;
}

export function maxDay(a: Day, b: Day): Day {
  return a >= b ? a : b;
}

/** Todos os dias de `start` a `end`, inclusive. */
export function eachDay(start: Day, end: Day): Day[] {
  const out: Day[] = [];
  for (let n = dayToEpochDays(start), last = dayToEpochDays(end); n <= last; n++) {
    out.push(epochDaysToDay(n));
  }
  return out;
}

function parseHHMM(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h! * 60 + m!;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    formatters.set(timeZone, f);
  }
  return f;
}

/**
 * Dia lógico de um instante (DOMAIN.md §2): data local no fuso do usuário, recuando um
 * dia quando a hora local é anterior à virada (`dayStart`, padrão 04:00).
 */
export function logicalDay(instant: number, timeZone: string, dayStart = '04:00'): Day {
  const parts: Record<string, string> = {};
  for (const p of formatterFor(timeZone).formatToParts(new Date(instant))) parts[p.type] = p.value;
  const local = `${parts.year}-${parts.month}-${parts.day}`;
  const minutes = Number(parts.hour) * 60 + Number(parts.minute);
  return minutes < parseHHMM(dayStart) ? addDays(local, -1) : local;
}
