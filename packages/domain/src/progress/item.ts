import { inWindow, type Window } from '../period';
import { dailyRecords, fulfilledDays, periodTotal, trackerMeasure } from '../tracker';
import type { Day, EntryFacts, GoalItemInput, TaskFacts } from '../types';
import { subtaskCounts } from './subtasks';

export type ItemProgress =
  | {
      status: 'applicable';
      numerator: number;
      denominator: number;
      /** `numerator / denominator`, sem limite (ex.: 1,2 = 120%). */
      raw: number;
      /** `min(raw, 1)`: valor usado na agregação. */
      value: number;
    }
  | {
      status: 'not_applicable';
      reason: 'zero_denominator' | 'resolved_before_period' | 'cancelled';
    };

function applicable(numerator: number, denominator: number): ItemProgress {
  if (denominator <= 0) return { status: 'not_applicable', reason: 'zero_denominator' };
  const raw = numerator / denominator;
  return { status: 'applicable', numerator, denominator, raw, value: Math.min(raw, 1) };
}

/** Soma dos incrementos de uma tarefa quantitativa entre os dias dados (inclusive). */
export function sumEntries(entries: EntryFacts[], from: Day | null, to: Day | null): number {
  let total = 0;
  for (const e of entries) {
    if (e.state !== 'value' || e.value == null) continue;
    if (from != null && e.day < from) continue;
    if (to != null && e.day > to) continue;
    total += e.value;
  }
  return total;
}

/** Compromisso padrão de tarefa quantitativa: `target − soma antes da janela` (mínimo 0). */
export function defaultQuantityCommitment(
  task: Pick<TaskFacts, 'target'>,
  entries: EntryFacts[],
  windowStart: Day,
): number | null {
  if (task.target == null) return null;
  const before = entries
    .filter((e) => e.day < windowStart)
    .reduce((s, e) => s + (e.state === 'value' ? (e.value ?? 0) : 0), 0);
  return Math.max(task.target - before, 0);
}

/**
 * Dia em que uma tarefa quantitativa atinge a meta (primeiro dia em que o acumulado ≥ target).
 * Usado para concluí-la automaticamente (DOMAIN.md §3 Task).
 */
export function quantityCompletionDay(
  task: Pick<TaskFacts, 'target'>,
  entries: EntryFacts[],
): Day | null {
  if (task.target == null) return null;
  const sorted = [...entries].sort((a, b) =>
    a.day === b.day ? (a.createdAt ?? 0) - (b.createdAt ?? 0) : a.day < b.day ? -1 : 1,
  );
  let total = 0;
  for (const e of sorted) {
    if (e.state === 'value') total += e.value ?? 0;
    if (total >= task.target) return e.day;
  }
  return null;
}

/**
 * Progresso de um GoalItem na janela do período (DOMAIN.md §5.1).
 * - Item cancelado até o fim da janela → não aplicável.
 * - Item concluído antes da janela → não aplicável ("concluído antes do período").
 */
export function itemProgress(item: GoalItemInput, w: Window): ItemProgress {
  if (item.kind === 'tracker') {
    const records = dailyRecords(item.tracker, item.entries);
    const numerator =
      trackerMeasure(item.targets, w) === 'total'
        ? periodTotal(records, w)
        : fulfilledDays(records, item.targets, w);
    return applicable(numerator, item.commitment);
  }

  const { task } = item;
  if (task.cancelledDay != null && task.cancelledDay <= w.end && task.status === 'cancelled') {
    return { status: 'not_applicable', reason: 'cancelled' };
  }
  if (task.completedDay != null && task.completedDay < w.start) {
    return { status: 'not_applicable', reason: 'resolved_before_period' };
  }

  if (task.kind === 'quantity') {
    const entries = item.entries ?? [];
    const commitment = item.commitment ?? defaultQuantityCommitment(task, entries, w.start) ?? 0;
    return applicable(sumEntries(entries, w.start, w.end), commitment);
  }

  if (item.subtasks && item.subtasks.length > 0) {
    const { numerator, denominator } = subtaskCounts(item.subtasks, w);
    return applicable(numerator, denominator);
  }

  return applicable(inWindow(task.completedDay, w) ? 1 : 0, item.commitment ?? 1);
}
