import type { Window } from '../period';
import type { Day, EntryFacts, SubtaskFacts, TaskFacts } from '../types';
import { itemProgress, sumEntries, type ItemProgress } from './item';
import type { GoalItemInput } from '../types';

export interface GoalProgress {
  /** Média ponderada dos itens aplicáveis; nulo se nenhum item é aplicável. */
  value: number | null;
  items: { id: string; weight: number; progress: ItemProgress }[];
}

/** Progresso do objetivo no período (DOMAIN.md §5.3). */
export function goalPeriodProgress(items: GoalItemInput[], w: Window): GoalProgress {
  let sum = 0;
  let weights = 0;
  const out: GoalProgress['items'] = [];
  for (const item of items) {
    const weight = item.weight ?? 1;
    const progress = itemProgress(item, w);
    out.push({ id: item.id, weight, progress });
    if (progress.status === 'applicable' && weight > 0) {
      sum += progress.value * weight;
      weights += weight;
    }
  }
  return { value: weights === 0 ? null : sum / weights, items: out };
}

export interface CumulativeTaskInput {
  task: TaskFacts;
  subtasks?: SubtaskFacts[];
  entries?: EntryFacts[];
}

function doneAsOf(day: Day | null | undefined, asOf: Day): boolean {
  return day != null && day <= asOf;
}

/**
 * Progresso acumulado de uma tarefa até `asOf` (DOMAIN.md §5.4). Nulo = excluída da média
 * (cancelada, sem subtarefas válidas ou quantitativa sem meta).
 */
export function taskCumulativeProgress(input: CumulativeTaskInput, asOf: Day): number | null {
  const { task } = input;
  if (doneAsOf(task.cancelledDay, asOf) && task.status === 'cancelled') return null;

  if (task.kind === 'quantity') {
    if (task.target == null || task.target <= 0) return null;
    return Math.min(sumEntries(input.entries ?? [], null, asOf) / task.target, 1);
  }

  const subtasks = (input.subtasks ?? []).filter((s) => s.createdDay <= asOf);
  if (subtasks.length > 0) {
    const valid = subtasks.filter(
      (s) => !(s.status === 'cancelled' && doneAsOf(s.cancelledDay, asOf)),
    );
    if (valid.length === 0) return null;
    return valid.filter((s) => doneAsOf(s.completedDay, asOf)).length / valid.length;
  }

  return doneAsOf(task.completedDay, asOf) ? 1 : 0;
}

/**
 * Acumulado da cadeia de objetivos: média simples sobre a união das tarefas de todos os elos
 * (deduplicadas por id). Trackers não entram (são contínuos).
 */
export function chainCumulativeProgress(tasks: CumulativeTaskInput[], asOf: Day): number | null {
  const seen = new Set<string>();
  const values: number[] = [];
  for (const t of tasks) {
    if (seen.has(t.task.id)) continue;
    seen.add(t.task.id);
    const v = taskCumulativeProgress(t, asOf);
    if (v != null) values.push(v);
  }
  return values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length;
}
