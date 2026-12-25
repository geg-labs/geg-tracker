import { addDays, eachDay, maxDay, weekday } from './time';
import type { Window } from './period';
import type { Day, EntryFacts, EntryState, TrackerFacts, TrackerTargetFacts } from './types';

/** Registro consolidado de um dia. Ausência no mapa = "sem registro". */
export interface DayRecord {
  state: EntryState;
  /** Valor diário agregado (`zero` → 0; `skipped` → null). */
  value: number | null;
}

/**
 * Consolida as entries por dia (DOMAIN.md §3 Tracker/Entry, §5.6).
 * - Entries `value`/`zero` têm precedência sobre `skipped` no mesmo dia.
 * - `sum`: soma os valores; `last`: usa o último registro (por `createdAt`).
 */
export function dailyRecords(
  tracker: Pick<TrackerFacts, 'aggregation'>,
  entries: EntryFacts[],
): Map<Day, DayRecord> {
  const byDay = new Map<Day, EntryFacts[]>();
  for (const e of entries) {
    const list = byDay.get(e.day);
    if (list) list.push(e);
    else byDay.set(e.day, [e]);
  }
  const out = new Map<Day, DayRecord>();
  for (const [day, list] of byDay) {
    const measured = list.filter((e) => e.state !== 'skipped');
    if (measured.length === 0) {
      out.set(day, { state: 'skipped', value: null });
      continue;
    }
    let value: number;
    if (tracker.aggregation === 'last') {
      const last = [...measured].sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0)).at(-1)!;
      value = last.state === 'zero' ? 0 : (last.value ?? 0);
    } else {
      value = measured.reduce((s, e) => s + (e.state === 'zero' ? 0 : (e.value ?? 0)), 0);
    }
    const anyValue = measured.some((e) => e.state === 'value');
    out.set(day, { state: anyValue && value !== 0 ? 'value' : 'zero', value });
  }
  return out;
}

/** Meta vigente num dia: a de maior `effectiveFrom` ≤ dia (DOMAIN.md §3 TrackerTarget). */
export function targetOn(targets: TrackerTargetFacts[], day: Day): TrackerTargetFacts | null {
  let best: TrackerTargetFacts | null = null;
  for (const t of targets) {
    if (t.effectiveFrom <= day && (!best || t.effectiveFrom > best.effectiveFrom)) best = t;
  }
  return best;
}

/** Dia cumprido: valor ≥ `dailyGoal`; sem `dailyGoal`, basta um registro `value`. */
export function isFulfilled(
  record: DayRecord | undefined,
  target: TrackerTargetFacts | null,
): boolean {
  if (!record || record.state !== 'value' || record.value == null) return false;
  const goal = target?.dailyGoal;
  return goal == null ? true : record.value >= goal;
}

export interface Adherence {
  /** Unidades cumpridas (dias, ou semanas para `weekly_count`). */
  fulfilled: number;
  /** Unidades elegíveis. */
  eligible: number;
  /** `fulfilled / eligible`; nulo se nada é elegível. */
  rate: number | null;
}

function ratio(n: number, d: number): number | null {
  return d === 0 ? null : n / d;
}

/** Segunda-feira da semana do dia. */
function weekStart(day: Day): Day {
  return addDays(day, -((weekday(day) + 6) % 7));
}

/**
 * Aderência na janela `w` (normalmente já recortada até hoje), DOMAIN.md §5.6.
 * - `daily`: todo dia é elegível; `weekdays`: só os dias listados.
 * - Dias pulados saem dos elegíveis; vazio e zero contam como não cumpridos.
 * - `weekly_count`: unidade = semana (seg–dom) ∩ janela; meta proporcional
 *   `ceil(N × dias não pulados da semana na janela / 7)`; a semana é elegível quando
 *   termina dentro da janela ou já foi cumprida.
 * - `period_days` e `period_total`: não têm aderência diária (use `fulfilledDays` e `periodTotal`).
 */
export function adherence(
  records: Map<Day, DayRecord>,
  targets: TrackerTargetFacts[],
  w: Window,
): Adherence {
  let fulfilled = 0;
  let eligible = 0;
  const weeks = new Map<Day, Day[]>();

  for (const day of eachDay(w.start, w.end)) {
    const target = targetOn(targets, day);
    if (!target) continue;
    const rec = records.get(day);
    const f = target.frequency;
    if (f.type === 'period_total' || f.type === 'period_days') continue;
    if (f.type === 'weekly_count') {
      const ws = weekStart(day);
      const list = weeks.get(ws);
      if (list) list.push(day);
      else weeks.set(ws, [day]);
      continue;
    }
    if (f.type === 'weekdays' && !f.days.includes(weekday(day))) continue;
    if (rec?.state === 'skipped') continue;
    eligible++;
    if (isFulfilled(rec, target)) fulfilled++;
  }

  for (const [ws, days] of weeks) {
    const target = targetOn(targets, days[0]!);
    if (target?.frequency.type !== 'weekly_count') continue;
    const active = days.filter((d) => records.get(d)?.state !== 'skipped');
    const needed = Math.ceil((target.frequency.count * active.length) / 7);
    const done = days.filter((d) => isFulfilled(records.get(d), targetOn(targets, d))).length;
    const weekEnd = addDays(ws, 6);
    const complete = weekEnd <= w.end;
    if (needed === 0) continue;
    if (done >= needed) {
      fulfilled++;
      eligible++;
    } else if (complete) {
      eligible++;
    }
  }

  return { fulfilled, eligible, rate: ratio(fulfilled, eligible) };
}

/** Dias cumpridos na janela (numerador de GoalItems de tracker por dias). */
export function fulfilledDays(
  records: Map<Day, DayRecord>,
  targets: TrackerTargetFacts[],
  w: Window,
): number {
  return eachDay(w.start, w.end).filter((d) => isFulfilled(records.get(d), targetOn(targets, d)))
    .length;
}

/** Soma dos valores diários na janela (para `period_total`). */
export function periodTotal(records: Map<Day, DayRecord>, w: Window): number {
  let total = 0;
  for (const [day, rec] of records) {
    if (day >= w.start && day <= w.end && rec.value != null) total += rec.value;
  }
  return total;
}

/** Dias com qualquer registro (inclusive pulado) ÷ dias da janela. */
export function recordingRate(records: Map<Day, DayRecord>, w: Window): number {
  const days = eachDay(w.start, w.end);
  return days.filter((d) => records.has(d)).length / days.length;
}

/** Média diária: exclui dias sem registro e pulados; inclui zeros. Nula se não há dados. */
export function dailyMean(records: Map<Day, DayRecord>, w: Window): number | null {
  const values: number[] = [];
  for (const [day, rec] of records) {
    if (day >= w.start && day <= w.end && rec.state !== 'skipped' && rec.value != null) {
      values.push(rec.value);
    }
  }
  return values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length;
}

/**
 * Compromisso padrão de um GoalItem de tracker (DOMAIN.md §3 GoalItem): meta vigente no
 * início da janela × dias elegíveis.
 */
export function defaultTrackerCommitment(targets: TrackerTargetFacts[], w: Window): number {
  const target = targetOn(targets, w.start) ?? targets.find((t) => t.effectiveFrom <= w.end);
  if (!target) return 0;
  const f = target.frequency;
  const days = eachDay(maxDay(w.start, target.effectiveFrom), w.end);
  switch (f.type) {
    case 'daily':
      return days.length;
    case 'weekdays':
      return days.filter((d) => f.days.includes(weekday(d))).length;
    case 'weekly_count':
      return Math.round((f.count * days.length) / 7);
    case 'period_days':
      return Math.min(f.count, days.length);
    case 'period_total':
      return f.total;
  }
}

/** A medida do item é "total" quando a meta vigente é `period_total`; senão, "dias cumpridos". */
export function trackerMeasure(targets: TrackerTargetFacts[], w: Window): 'days' | 'total' {
  const t = targetOn(targets, w.start) ?? targetOn(targets, w.end);
  return t?.frequency.type === 'period_total' ? 'total' : 'days';
}
