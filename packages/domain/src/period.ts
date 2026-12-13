import { diffDays, minDay, addDays } from './time';
import type { Day } from './types';

export type PeriodType = 'month' | 'year';

/** Janela inclusiva de dias lógicos. */
export interface Window {
  start: Day;
  end: Day;
}

function lastDayOfMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** `month` + `2026-01` → 2026-01-01..2026-01-31; `year` + `2026` → 2026-01-01..2026-12-31. */
export function periodWindow(type: PeriodType, key: string): Window {
  if (type === 'year') {
    if (!/^\d{4}$/.test(key)) throw new Error(`Chave de ano inválida: ${key}`);
    return { start: `${key}-01-01`, end: `${key}-12-31` };
  }
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(key);
  if (!m) throw new Error(`Chave de mês inválida: ${key}`);
  const last = lastDayOfMonth(Number(m[1]), Number(m[2]));
  return { start: `${key}-01`, end: `${key}-${String(last).padStart(2, '0')}` };
}

export function periodKeyOf(type: PeriodType, day: Day): string {
  return type === 'year' ? day.slice(0, 4) : day.slice(0, 7);
}

export function nextPeriodKey(type: PeriodType, key: string): string {
  return periodKeyOf(type, addDays(periodWindow(type, key).end, 1));
}

export function inWindow(day: Day | null | undefined, w: Window): boolean {
  return day != null && day >= w.start && day <= w.end;
}

export function windowLength(w: Window): number {
  return diffDays(w.start, w.end) + 1;
}

/** Recorta a janela até `until` (ex.: hoje). Nulo se nada da janela já passou. */
export function clipWindow(w: Window, until: Day): Window | null {
  const end = minDay(w.end, until);
  return end < w.start ? null : { start: w.start, end };
}
