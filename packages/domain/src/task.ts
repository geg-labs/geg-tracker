/**
 * Regras da tarefa que não são progresso (DOMAIN.md §3 Task, §4 e §6, E11–E15).
 */
import type { Day, EstimateUnit, Priority, TaskStatus } from './types';

/** Pendente = ainda pode ser feita: `todo`, `doing`, `paused`. */
export function isPending(status: TaskStatus): boolean {
  return status === 'todo' || status === 'doing' || status === 'paused';
}

export interface SubtaskStatusFacts {
  status: TaskStatus;
  completedDay?: Day | null;
  cancelledDay?: Day | null;
}

export interface DerivedStatus {
  status: TaskStatus;
  /** Preenchido quando o status derivado é `done`: o dia da última subtarefa concluída. */
  completedDay: Day | null;
  /** Preenchido quando o status derivado é `cancelled`: o dia da última subtarefa cancelada. */
  cancelledDay: Day | null;
}

function maxOf(days: (Day | null | undefined)[]): Day | null {
  let max: Day | null = null;
  for (const d of days) if (d != null && (max == null || d > max)) max = d;
  return max;
}

/**
 * Status da tarefa-mãe, derivado das subtarefas (DOMAIN.md §4, E11). Ignorando as canceladas:
 * todas canceladas → `cancelled`; todas as demais `done` → `done`; alguma `doing` → `doing`;
 * alguma `paused` → `paused`; alguma `done` e o resto `todo` → `doing`; senão → `todo`.
 * Sem subtarefas → `null` (o status da tarefa é o dela mesma).
 */
export function deriveParentStatus(subtasks: SubtaskStatusFacts[]): DerivedStatus | null {
  if (subtasks.length === 0) return null;
  const live = subtasks.filter((s) => s.status !== 'cancelled');
  const none = { completedDay: null, cancelledDay: null };
  if (live.length === 0) {
    return {
      status: 'cancelled',
      completedDay: null,
      cancelledDay: maxOf(subtasks.map((s) => s.cancelledDay)),
    };
  }
  if (live.every((s) => s.status === 'done')) {
    return {
      status: 'done',
      completedDay: maxOf(live.map((s) => s.completedDay)),
      cancelledDay: null,
    };
  }
  if (live.some((s) => s.status === 'doing')) return { status: 'doing', ...none };
  if (live.some((s) => s.status === 'paused')) return { status: 'paused', ...none };
  if (live.some((s) => s.status === 'done')) return { status: 'doing', ...none };
  return { status: 'todo', ...none };
}

export interface QuickFacts {
  isQuick: boolean;
  estimateValue?: number | null;
  estimateUnit?: EstimateUnit | null;
}

/** Limite inicial de "rápida", em minutos (preferência do usuário). */
export const DEFAULT_QUICK_LIMIT_MINUTES = 15;

/**
 * Rápida = marcada à mão **ou** estimativa em minutos/horas até o limite (E12).
 * Dia, semana e mês nunca contam como rápida: não há conversão.
 */
export function isQuick(task: QuickFacts, limitMinutes = DEFAULT_QUICK_LIMIT_MINUTES): boolean {
  if (task.isQuick) return true;
  const { estimateValue: v, estimateUnit: u } = task;
  if (v == null || u == null) return false;
  if (u === 'minute') return v <= limitMinutes;
  if (u === 'hour') return v * 60 <= limitMinutes;
  return false;
}

/** Ordem de prioridade: 0 primeiro, 4 por último entre as definidas, vazia depois de todas (E13). */
export function comparePriority(
  a: Priority | null | undefined,
  b: Priority | null | undefined,
): number {
  return (a ?? 5) - (b ?? 5);
}

export interface GoalLinkFacts {
  taskId: string;
  goalId: string;
  periodType: 'month' | 'year';
  periodKey: string;
}

/**
 * No máximo um objetivo **mensal** por tarefa em cada período (E14). Devolve o vínculo ativo que
 * impede o novo, ou `null`. Objetivos anuais não entram na regra.
 */
export function monthlyGoalConflict(
  active: GoalLinkFacts[],
  candidate: GoalLinkFacts,
): GoalLinkFacts | null {
  if (candidate.periodType !== 'month') return null;
  return (
    active.find(
      (l) =>
        l.taskId === candidate.taskId &&
        l.periodType === 'month' &&
        l.periodKey === candidate.periodKey &&
        l.goalId !== candidate.goalId,
    ) ?? null
  );
}

export interface HierarchyFacts {
  id: string;
  parentTaskId: string | null;
  categoryId: string | null;
  hasSubtasks: boolean;
}

export type MoveResult =
  | { ok: true; categoryId: string | null }
  | { ok: false; reason: 'self' | 'parent_is_subtask' | 'has_subtasks' };

/**
 * Mover uma tarefa para dentro de outra (E15). Só há dois níveis: a nova mãe não pode ser subtarefa,
 * e tarefa com subtarefas não entra em outra. A subtarefa assume a área da nova mãe.
 */
export function moveUnder(task: HierarchyFacts, parent: HierarchyFacts): MoveResult {
  if (task.id === parent.id) return { ok: false, reason: 'self' };
  if (parent.parentTaskId != null) return { ok: false, reason: 'parent_is_subtask' };
  if (task.hasSubtasks) return { ok: false, reason: 'has_subtasks' };
  return { ok: true, categoryId: parent.categoryId };
}
